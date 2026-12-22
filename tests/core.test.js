/* Tests for core/. Run with:  node --test tests/
   These import the real data.json, so a content edit that breaks an invariant fails
   here rather than silently in the browser three weeks later. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { createCatalog, catalogProblem, ROOT } from '../src/core/catalog.js';
import { V3_TO_V4 } from '../src/core/migrations/v3-to-v4.js';
import { stepKeys, progressOf, stages, resourceSteps, noteKey, isProject, nextStep, hashOf } from '../src/core/progress.js';
import { createStore, migrate, validState, notesObj, SCHEMA_VERSION } from '../src/core/state.js';
import { createEconomy } from '../src/core/economy.js';
import { wrapLabel } from '../src/render/layout.js';

const here = dirname(fileURLToPath(import.meta.url));
const DATA = JSON.parse(readFileSync(join(here, '..', 'data.json'), 'utf8'));

/* a localStorage that lives in a variable, so the store is testable outside a browser */
function fakeStorage(seed) {
  const map = new Map(seed ? [[ 'fieldnotes-study-v1', JSON.stringify(seed) ]] : []);
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, v), map };
}
const fresh = seed => {
  const store = createStore({ storage: fakeStorage(seed), root: ROOT });
  const catalog = createCatalog(DATA);
  store.reconcile(catalog);
  return { store, catalog, econ: createEconomy(catalog, store) };
};
/* tick every step of an entry — the only way to earn a skill point */
const complete = (store, entry) => stepKeys(entry).forEach(k => store.setChecked(entry.id, k, true));

// ---------------------------------------------------------------- catalog

test('the real data.json is a valid catalog', () => {
  assert.equal(catalogProblem(DATA), null);
});

test('catalog rejects the mistakes that would actually get made', () => {
  const clone = () => JSON.parse(JSON.stringify(DATA));

  const twice = clone();
  twice.courses[1].modules.push(twice.courses[0].modules[0]);
  assert.match(catalogProblem(twice), /claimed by more than one course/);

  const ghost = clone();
  ghost.courses[2].pre = ['999'];
  assert.match(catalogProblem(ghost), /requires 999/);

  const unbadged = clone();
  delete unbadged.projects[0].badge;
  assert.match(catalogProblem(unbadged), /has no badge/);

  /* strip every reference too, or the dangling-prerequisite check fires first —
     which it should, being the more specific complaint */
  const noRoot = clone();
  noRoot.courses = noRoot.courses.filter(c => c.id !== ROOT);
  noRoot.courses.forEach(c => { c.pre = c.pre.filter(p => p !== ROOT); });
  assert.match(catalogProblem(noRoot), /no 100 course/);

  const danglingPre = clone();
  danglingPre.courses = danglingPre.courses.filter(c => c.id !== ROOT);
  assert.match(catalogProblem(danglingPre), /requires 100, which does not exist/);
});

test('every entry has exactly one home course', () => {
  const catalog = createCatalog(DATA);
  for (const e of catalog.entries) {
    const home = catalog.courseOf(e.id);
    assert.ok(home, `${e.id} belongs to no course`);
    assert.equal(home.id, e.course, `${e.id} home disagrees with its own course field`);
  }
});

// ---------------------------------------------------------------- progress

test('step keys are stable in shape and always end with the mastery gate', () => {
  const catalog = createCatalog(DATA);
  for (const e of catalog.entries) {
    const ks = stepKeys(e);
    assert.ok(ks.length > 0, `${e.id} has nothing to track`);
    assert.equal(ks.at(-1), 'mastery');
    assert.equal(new Set(ks).size, ks.length, `${e.id} has a duplicate step key`);
  }
});

test('progress counts only ticked keys, and 100% needs every one', () => {
  const m1 = DATA.modules.find(m => m.id === 'm1');
  assert.deepEqual(progressOf(m1, {}), { done: 0, total: stepKeys(m1).length, pct: 0 });
  const all = Object.fromEntries(stepKeys(m1).map(k => [k, true]));
  assert.equal(progressOf(m1, all).pct, 100);
  delete all.mastery;
  assert.notEqual(progressOf(m1, all).pct, 100);
});

test('the prerequisite check is a step but never a tick', () => {
  const m1 = DATA.modules.find(m => m.id === 'm1');
  const pre = stages(m1)[0].items[0];
  assert.equal(pre.kind, 'pre');
  assert.equal(pre.tickable, false);
  assert.equal(pre.key, null);
  /* every tickable step in the graph must correspond to a real progress key, or the
     graph and the percentage would disagree */
  const graphKeys = [...stages(m1).flatMap(s => s.items), ...resourceSteps(m1)]
    .filter(s => s.tickable).map(s => s.key);
  assert.deepEqual([...graphKeys].sort(), [...stepKeys(m1)].sort());
});

test('the prereq note does not collide with the entry note', () => {
  const m1 = DATA.modules.find(m => m.id === 'm1');
  assert.equal(noteKey(stages(m1)[0].items[0]), 'pre');
  assert.notEqual(noteKey(stages(m1)[0].items[0]), '_');
});

test('projects have no exercise stages, modules do', () => {
  const p = DATA.projects[0], m = DATA.modules[0];
  assert.ok(isProject(p.id));
  assert.ok(!stages(p).some(s => s.kind === 'work'));
  assert.ok(stages(m).some(s => s.kind === 'work'));
});

// ---------------------------------------------------------------- state

test('a v1 save migrates: ticks and notes survive, dates do not', () => {
  const v1 = {
    version: 1,
    items: { m1: { checked: { 'topics-0': true }, notes: 'keep me', start: '2026-01-01' } },
    settings: { goal: '301', target: '2026-11-01', hours: 12 }
  };
  const out = migrate(v1, ROOT);
  assert.ok(validState(out));
  assert.equal(out.version, SCHEMA_VERSION);
  /* a v1 save now chains v1 -> v3 -> v4, so the tick arrives on a content-derived id */
  assert.deepEqual(Object.values(out.items.m1.checked), [true]);
  const [k] = Object.keys(out.items.m1.checked);
  assert.equal(k, V3_TO_V4.m1.topics[0], 'the tick must land on what used to be topics-0');
  assert.equal(out.items.m1.notes._, 'keep me');
  assert.equal(out.items.m1.start, undefined);
  assert.equal(out.settings.target, undefined);
  assert.equal(out.settings.goal, '301');
  assert.deepEqual(out.unlocked, [ROOT]);
});

test('a v2 save keeps what it had unlocked', () => {
  const out = migrate({
    version: 2,
    items: { m1: { checked: { mastery: true }, notes: 'chapter note' } },
    settings: { goal: '202' }, unlocked: ['100', '101']
  }, ROOT);
  assert.deepEqual(out.unlocked, ['100', '101']);
  assert.equal(out.items.m1.notes._, 'chapter note');
});

test('nonsense is rejected rather than half-loaded', () => {
  assert.equal(migrate(null, ROOT), null);
  assert.equal(migrate({ version: 99 }, ROOT), null);
  assert.equal(validState({ version: 3, items: { m1: { checked: {}, notes: 'string' } }, settings: {}, unlocked: [] }), false);
  assert.deepEqual(notesObj(''), {});
  assert.deepEqual(notesObj('x'), { _: 'x' });
});

test('the store writes the migrated shape back exactly once', () => {
  const storage = fakeStorage({ version: 2, items: {}, settings: { goal: '202' }, unlocked: ['100'] });
  const store = createStore({ storage, root: ROOT });
  store.save();
  assert.equal(JSON.parse(storage.map.get('fieldnotes-study-v1')).version, SCHEMA_VERSION);
});

test('the store notifies subscribers when progress changes', () => {
  const { store } = fresh();
  const seen = [];
  store.subscribe(reason => seen.push(reason));
  store.setChecked('m1', 'topics-0', true);
  store.setNote('m1', 'topics-0', 'note');
  assert.deepEqual(seen, ['checked', 'note']);
});

// ---------------------------------------------------------------- economy

test('a fresh player owns only the root course and no points', () => {
  const { econ, catalog } = fresh();
  assert.equal(econ.spEarned(), 0);
  assert.equal(econ.spFree(), 0);
  assert.equal(econ.courseState(catalog.course(ROOT)), 'open');
  assert.equal(catalog.courses.filter(c => econ.isUnlocked(c)).length, 1);
  assert.equal(catalog.course(ROOT).cost, 0, 'the starting course must be free');
});

test('"nothing to buy" names the course actually in the way', () => {
  const { econ } = fresh();
  assert.deepEqual(econ.buyable(), []);
  assert.deepEqual(econ.blockedBy(), [ROOT]);
});

test('finishing the root course earns its points and opens what it gates', () => {
  const { store, catalog, econ } = fresh();
  const root = catalog.course(ROOT);
  catalog.modulesOf(root).forEach(m => complete(store, m));
  assert.equal(econ.spEarned(), 4);
  assert.ok(econ.isBronze(root));
  assert.equal(econ.courseState(root), 'bronze');
  assert.deepEqual(econ.buyable().map(c => c.id), ['101', '102']);
});

test('a course cannot be bought without the points', () => {
  const { catalog, econ } = fresh();
  const c101 = catalog.course('101');
  assert.ok(!econ.canAfford(c101));
  assert.equal(econ.unlockCourse('101'), null, 'bought a course with no skill points');
  assert.ok(!econ.isUnlocked(c101));
});

test('a course cannot be bought before its prerequisite is mastered', () => {
  const { store, catalog, econ } = fresh();
  catalog.modulesOf(catalog.course(ROOT)).forEach(m => complete(store, m));
  assert.ok(!econ.preMet(catalog.course('201')), '201 should need 102 first');
  assert.equal(econ.unlockCourse('201'), null);
});

test('bronze needs the modules; gold needs the projects too', () => {
  const { store, catalog, econ } = fresh();
  const c = catalog.course('202');
  store.addUnlocked('202');
  catalog.modulesOf(c).forEach(m => complete(store, m));
  assert.ok(econ.isBronze(c), 'modules alone should earn bronze');
  assert.ok(!econ.isGold(c), 'projects are still outstanding');
  catalog.projectsOf(c).forEach(p => complete(store, p));
  assert.ok(econ.isGold(c));
  assert.equal(econ.courseState(c), 'gold');
});

test('prerequisites only ever require bronze, never gold', () => {
  const { store, catalog, econ } = fresh();
  const c302 = catalog.course('302');
  store.addUnlocked('301');
  catalog.modulesOf(catalog.course('301')).forEach(m => complete(store, m));
  assert.ok(econ.isBronze(catalog.course('301')));
  assert.ok(!econ.isGold(catalog.course('301')), '301 still has unfinished projects');
  assert.ok(econ.preMet(c302), 'a long project stretch must not block the tree');
});

test('a course with no modules is taught by its projects', () => {
  const { store, catalog, econ } = fresh();
  const c303 = catalog.course('303');
  assert.equal(c303.modules.length, 0, 'this test exists because 303 has no chapters');
  store.addUnlocked('303');
  assert.ok(!econ.isBronze(c303));
  catalog.projectsOf(c303).forEach(p => complete(store, p));
  assert.ok(econ.isBronze(c303), 'projects must be able to carry a course on their own');
});

// ------------------------------------------------- the two real invariants

test('INVARIANT: every course is reachable — the economy has no dead end', () => {
  const { store, catalog, econ } = fresh();
  let guard = 0;

  while (catalog.courses.some(c => !econ.isUnlocked(c))) {
    if (guard++ > 200) assert.fail('the economy deadlocked before unlocking everything');

    // finish everything available in what you already own
    let worked = false;
    for (const c of catalog.courses.filter(x => econ.isUnlocked(x)))
      for (const e of catalog.entriesOf(c))
        if (!econ.isDone(e)) { complete(store, e); worked = true; }

    // then buy the cheapest thing you can afford
    const affordable = econ.buyable().filter(c => econ.canAfford(c));
    if (affordable.length) { econ.unlockCourse(affordable[0].id); continue; }
    if (!worked) assert.fail(
      `stuck: ${econ.spFree()} SP free, blocked by ${econ.blockedBy().join(', ') || 'nothing'}`);
  }

  assert.equal(catalog.courses.filter(c => econ.isUnlocked(c)).length, catalog.courses.length);
  assert.ok(econ.spFree() >= 0, 'finished the game owing skill points');
  assert.equal(econ.badgesEarned().length, catalog.projects.length);
});

test('INVARIANT: no project badge collides with a master-skill name', () => {
  const finals = new Set(DATA.courses.map(c => c.final.toLowerCase()));
  const seen = new Set();
  for (const p of DATA.projects) {
    const b = p.badge.toLowerCase();
    assert.ok(!finals.has(b), `badge "${p.badge}" collides with a course master skill`);
    assert.ok(!seen.has(b), `badge "${p.badge}" is used by two projects`);
    seen.add(b);
  }
});

test('modules alone are not enough — projects are load-bearing by design', () => {
  const { store, catalog, econ } = fresh();
  let guard = 0;
  // play the same greedy game, but refuse to ever build a project
  for (;;) {
    if (guard++ > 200) assert.fail('loop did not settle');
    let worked = false;
    for (const c of catalog.courses.filter(x => econ.isUnlocked(x)))
      for (const m of catalog.modulesOf(c))
        if (!econ.isDone(m)) { complete(store, m); worked = true; }
    const affordable = econ.buyable().filter(c => econ.canAfford(c));
    if (affordable.length) { econ.unlockCourse(affordable[0].id); continue; }
    if (!worked) break;
  }
  assert.ok(catalog.courses.some(c => !econ.isUnlocked(c)),
    'a modules-only run should stall — if this passes, projects became optional');
});

// ---------------------------------------------------------------- the path to a course

test('a path is the course, everything it depends on, and what is still open there', () => {
  const { store, catalog, econ } = fresh();
  const p = econ.pathTo(catalog.course('202'));
  assert.deepEqual([...p.ids].sort(), ['100', '101', '102', '201', '202']);
  assert.equal(p.modules + p.projects, [...p.ids].flatMap(id => catalog.entriesOf(catalog.course(id))).length);
  complete(store, catalog.byId('m1'));
  assert.equal(econ.pathTo(catalog.course('202')).modules, p.modules - 1);
});

test('the path and the goal line quote the same hours for every course', () => {
  const { store, catalog, econ } = fresh();
  complete(store, catalog.byId('m1'));
  for (const c of catalog.courses) assert.equal(econ.pathTo(c).hours, econ.hoursToReach(c), c.id);
});

// ---------------------------------------------------------------- short names

test('every short name belongs to a real step', () => {
  const known = new Set([...DATA.modules, ...DATA.projects].flatMap(e =>
    stages(e).flatMap(s => s.items).map(i => hashOf(i.text))));
  const lost = Object.entries(DATA.labels).filter(([h]) => !known.has(h));
  assert.deepEqual(lost, [], 'these steps were reworded or removed: rename or delete their labels');
});

test('no step is cut off on the map at the narrowest label width', () => {
  const catalog = createCatalog(DATA), cut = new Map();
  for (const e of catalog.entries) for (const s of stages(e)) for (const i of s.items)
    if (wrapLabel(catalog.labelOf(i.text), 22, 2).at(-1).endsWith('…')) cut.set(hashOf(i.text), i.text);
  assert.deepEqual([...cut], [], 'add a name for each of these hashes to "labels" in data.json');
});

test('rewording a step falls back to its own text, never to a stale name', () => {
  const catalog = createCatalog(DATA), text = DATA.modules[0].coding[0];
  assert.notEqual(catalog.labelOf(text), text);
  assert.equal(catalog.labelOf(text + ' Now twice.'), text + ' Now twice.');
});

test('the next step walks the stages, then the resources, then runs out', () => {
  const e = createCatalog(DATA).byId('m1'), checked = {};
  const order = [];
  for (let s; (s = nextStep(e, checked)); checked[s.key] = true) order.push(s.kind);
  assert.equal(order.length, stepKeys(e).length);
  assert.equal(order[0], 'topic', 'the prerequisite check has no tick, so it is never next');
  assert.equal(order.indexOf('resource'), order.indexOf('gate') + 1);
});

test('what a course opens is the prerequisite list read backward', () => {
  const catalog = createCatalog(DATA);
  assert.deepEqual(catalog.opens(catalog.course('100')).map(c => c.id), ['101', '102']);
  for (const c of catalog.courses) for (const p of c.pre)
    assert.ok(catalog.opens(catalog.course(p)).includes(c), `${p} should open ${c.id}`);
});

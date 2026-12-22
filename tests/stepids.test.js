/* Tests for stable step ids and the v3 -> v4 migration.

   The bug this whole change exists to prevent: inserting one topic at the top of a
   chapter in data.json used to shift every tick in that chapter down by one, silently.
   The first test is that bug, written as an assertion. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { stepKeys, stages, resourceSteps, keysByField, hashOf, progressOf } from '../src/core/progress.js';
import { migrate, migrateV3toV4, remapStepIds, validState, SCHEMA_VERSION } from '../src/core/state.js';
import { V3_TO_V4 } from '../src/core/migrations/v3-to-v4.js';
import { createCatalog, ROOT } from '../src/core/catalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const DATA = JSON.parse(readFileSync(join(here, '..', 'data.json'), 'utf8'));
const CAT = createCatalog(DATA);

const entry = (over = {}) => ({
  id: 'm1', gate: 'pass the test',
  topics: ['Vectors and bases', 'Rank and nullity', 'Inner products'],
  reading: ['MML ch 2'], coding: [], written: [], milestones: [],
  resources: [{ title: 'MML', url: 'https://example.com/mml.pdf', kind: 'Read' }],
  ...over
});

// ------------------------------------------------- the bug, as a test

test('reordering a chapter does not move anyone ticks', () => {
  const before = entry();
  const after = entry({ topics: ['Inner products', 'Vectors and bases', 'Rank and nullity'] });

  const kBefore = keysByField(before).topics;
  const kAfter = keysByField(after).topics;

  /* same three ids, in a different order — which is exactly the property that makes
     a tick survive the edit */
  assert.deepEqual([...kBefore].sort(), [...kAfter].sort());
  assert.equal(kBefore[2], kAfter[0], 'Inner products keeps its id after moving to the top');

  /* and the thing that used to break: a tick on "Inner products" still reads as done */
  const checked = { [kBefore[2]]: true };
  const stillTicked = stages(after)
    .flatMap(s => s.items).find(i => i.text === 'Inner products');
  assert.equal(checked[stillTicked.key], true);
  assert.equal(progressOf(after, checked).done, 1);
});

test('inserting an item at the top does not shift the ones below it', () => {
  const before = entry();
  const after = entry({ topics: ['NEW first topic', ...before.topics] });
  const kBefore = keysByField(before).topics;
  const kAfter = keysByField(after).topics;
  assert.deepEqual(kAfter.slice(1), kBefore, 'the original three must keep their ids');
  assert.equal(kAfter.length, 4);
});

test('rewording an item does drop its tick — the deliberate trade-off', () => {
  const a = keysByField(entry()).topics[0];
  const b = keysByField(entry({ topics: ['Vectors, bases and linear maps', 'Rank and nullity', 'Inner products'] })).topics[0];
  assert.notEqual(a, b);
});

test('whitespace and capitalisation are not meaning', () => {
  assert.equal(hashOf('Rank and  nullity'), hashOf('  rank and nullity '));
  assert.equal(hashOf('Rank\nand nullity'), hashOf('Rank and nullity'));
});

test('identical text in one field still gets distinct ids', () => {
  const k = keysByField(entry({ topics: ['Same', 'Same', 'Same'] })).topics;
  assert.equal(new Set(k).size, 3, 'duplicates must not collapse onto one tick');
  assert.ok(k[1].endsWith('~2') && k[2].endsWith('~3'));
});

test('a resource keeps its id when only its title changes', () => {
  const a = keysByField(entry()).resources[0];
  const b = keysByField(entry({
    resources: [{ title: 'Mathematics for ML (official)', url: 'https://example.com/mml.pdf', kind: 'Read' }]
  })).resources[0];
  assert.equal(a, b, 'same link, same tick');
});

test('ids are stable across runs and namespaced by field', () => {
  assert.equal(keysByField(entry()).topics[0], keysByField(entry()).topics[0]);
  const e = entry({ topics: ['Shared text'], milestones: ['Shared text'] });
  const k = keysByField(e);
  assert.notEqual(k.topics[0], k.milestones[0], 'the same text in two fields is two steps');
});

test('ids are safe to put in JSON and in a URL', () => {
  for (const e of [...DATA.modules, ...DATA.projects]) {
    for (const k of stepKeys(e)) {
      assert.match(k, /^[a-z]+(~[a-z0-9]+)*$/, `unsafe id: ${k}`);
      assert.equal(k, encodeURIComponent(k));
    }
  }
});

test('no two steps in one entry share an id, across the whole catalog', () => {
  for (const e of [...DATA.modules, ...DATA.projects]) {
    const ks = stepKeys(e);
    assert.equal(new Set(ks).size, ks.length, `${e.id} has a duplicate step id`);
  }
});

test('stages, resourceSteps and stepKeys agree on every id', () => {
  for (const e of [...DATA.modules, ...DATA.projects]) {
    const fromStages = stages(e).flatMap(s => s.items).filter(i => i.key).map(i => i.key);
    const fromRes = resourceSteps(e).map(s => s.key);
    assert.deepEqual([...fromStages, ...fromRes].sort(), [...stepKeys(e)].sort(),
      `${e.id}: the three views of an entry have drifted apart`);
  }
});

// ------------------------------------------------- the migration

test('the frozen table maps every v3 position onto an id that still exists', () => {
  for (const [id, row] of Object.entries(V3_TO_V4)) {
    const e = CAT.byId(id);
    assert.ok(e, `the table names ${id}, which is no longer in data.json`);
    const live = new Set(stepKeys(e));
    for (const [field, keys] of Object.entries(row))
      keys.forEach((k, i) => assert.ok(live.has(k),
        `${id}.${field}[${i}] migrates to ${k}, which no step has`));
  }
});

test('a v3 save keeps its ticks, moved onto the new ids', () => {
  const v3 = {
    version: 3,
    items: { m1: { checked: { 'topics-0': true, 'topics-2': true, mastery: true }, notes: { 'topics-2': 'shaky' } } },
    settings: { goal: '202' }, unlocked: ['100']
  };
  const out = migrate(v3, ROOT);
  assert.ok(validState(out));
  assert.equal(out.version, SCHEMA_VERSION);
  assert.equal(out.items.m1.checked[V3_TO_V4.m1.topics[0]], true);
  assert.equal(out.items.m1.checked[V3_TO_V4.m1.topics[2]], true);
  assert.equal(out.items.m1.checked.mastery, true, 'the gate id never moved');
  assert.equal(out.items.m1.notes[V3_TO_V4.m1.topics[2]], 'shaky', 'the note follows its step');
  assert.equal(Object.keys(out.items.m1.checked).length, 3, 'nothing was invented');
  assert.deepEqual(out.unlocked, ['100']);
});

test('the count of done steps is identical before and after migrating', () => {
  const m1 = CAT.byId('m1');
  const v3checked = {};
  ['topics-0', 'topics-1', 'reading-0', 'mastery'].forEach(k => { v3checked[k] = true; });
  const out = migrate({ version: 3, items: { m1: { checked: v3checked, notes: {} } },
    settings: { goal: '202' }, unlocked: ['100'] }, ROOT);
  assert.equal(progressOf(m1, out.items.m1.checked).done, 4,
    'a migrated save must show the same amount of work done');
});

test('ids with no position never move: mastery, pre and the legacy entry note', () => {
  const out = remapStepIds('m1', { mastery: true, pre: 'a', _: 'b' });
  assert.deepEqual(out, { mastery: true, pre: 'a', _: 'b' });
});

test('a tick on an item that no longer exists is dropped, not guessed at', () => {
  const out = remapStepIds('m1', { 'topics-0': true, 'topics-99': true });
  assert.equal(Object.keys(out).length, 1);
  assert.equal(out[V3_TO_V4.m1.topics[0]], true);
  /* and an entry the table has never heard of loses its positional ticks rather than
     landing them on someone else's steps */
  assert.deepEqual(remapStepIds('nope', { 'topics-0': true, mastery: true }), { mastery: true });
});

test('migrating is idempotent — running it twice changes nothing', () => {
  const once = migrateV3toV4({ version: 3, items: { m1: { checked: { 'topics-0': true }, notes: {} } } });
  const twice = migrateV3toV4({ ...once, version: 3 });
  assert.deepEqual(twice.items, once.items);
});

test('a v4 save is left alone', () => {
  const v4 = { version: 4, items: { m1: { checked: { [V3_TO_V4.m1.topics[0]]: true }, notes: {} } },
    settings: { goal: '202' }, unlocked: ['100'] };
  assert.deepEqual(migrate(v4, ROOT), v4);
});

test('the whole chain works: a v1 save arrives at v4 with its ticks intact', () => {
  const out = migrate({
    version: 1,
    items: { m1: { checked: { 'topics-1': true }, notes: 'old whole-chapter note' } },
    settings: { goal: '301', target: '2026-11-01' }
  }, ROOT);
  assert.equal(out.version, 4);
  assert.ok(validState(out));
  assert.equal(out.items.m1.checked[V3_TO_V4.m1.topics[1]], true);
  assert.equal(out.items.m1.notes._, 'old whole-chapter note');
  assert.equal(out.settings.target, undefined);
});

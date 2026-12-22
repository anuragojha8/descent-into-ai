/* Tests for loss, completion dates, the effects timeline and the chapter layout that
   makes them readable. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { createCatalog, ROOT } from '../src/core/catalog.js';
import { stepKeys, stages } from '../src/core/progress.js';
import { createStore, validState, migrate } from '../src/core/state.js';
import { createLoss, formatLoss } from '../src/core/loss.js';
import { createTimeline, denoiseSchedule } from '../src/render/fx.js';
import { layeredPositions, flowPath, wrapLabel, STEPS } from '../src/render/layout.js';
import { courseVisual } from '../src/render/theme.js';

const here = dirname(fileURLToPath(import.meta.url));
const DATA = JSON.parse(readFileSync(join(here, '..', 'data.json'), 'utf8'));
const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

function setup(seed) {
  let clock = 1000;
  const map = new Map(seed ? [['fieldnotes-study-v1', JSON.stringify(seed)]] : []);
  const storage = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  const store = createStore({ storage, root: ROOT, now: () => (clock += 1000) });
  const catalog = createCatalog(DATA);
  store.reconcile(catalog);
  return { store, catalog, loss: createLoss(catalog, store), saved: () => JSON.parse(map.get('fieldnotes-study-v1')) };
}

// ---------------------------------------------------------------- loss

test('loss runs from exactly 1 to exactly 0', () => {
  const { store, catalog, loss } = setup();
  assert.equal(loss.totalLoss(), 1);
  catalog.entries.forEach(e => stepKeys(e).forEach(k => store.setChecked(e.id, k, true)));
  assert.equal(loss.totalLoss(), 0);
});

test('every step of a chapter is worth the same, including the last one', () => {
  const { store, catalog, loss } = setup();
  const e = catalog.byId('m1'), ks = stepKeys(e), drops = [];
  let before = loss.totalLoss();
  for (const k of ks) { store.setChecked('m1', k, true); drops.push(before - loss.totalLoss()); before = loss.totalLoss(); }
  assert.ok(drops.every(d => close(d, drops[0])), 'the mastery test must not look worth less');
});

test('every single tick is visible at the four digits the bar shows', () => {
  const { store, catalog, loss } = setup();
  for (const e of catalog.entries) {
    const k = stepKeys(e)[0];
    store.setChecked(e.id, k, true);
    assert.notEqual(formatLoss(loss.totalLoss(), 4), '1.0000', e.id);
    store.setChecked(e.id, k, false);
  }
});

test('formatting never rounds unfinished to finished or started to untouched', () => {
  assert.equal(formatLoss(0), '0.000');
  assert.equal(formatLoss(1), '1.000');
  assert.equal(formatLoss(0.0001), '0.001');
  assert.equal(formatLoss(0.99999), '0.999');
});

// ---------------------------------------------------------------- dates and the curve

test('a tick records when it happened, once, and an untick forgets it', () => {
  const { store } = setup();
  store.setChecked('m1', 'mastery', true);
  const t = store.checkedAt('m1', 'mastery');
  assert.ok(Number.isFinite(t));
  store.setChecked('m1', 'mastery', true);
  assert.equal(store.checkedAt('m1', 'mastery'), t, 'a repeat tick must not move the date');
  store.setChecked('m1', 'mastery', false);
  assert.equal(store.checkedAt('m1', 'mastery'), null);
});

test('saves from before dates existed still load, and stay undated', () => {
  const k = stepKeys(DATA.modules.find(m => m.id === 'm1'))[0];
  const old = { version: 4, items: { m1: { checked: { [k]: true }, notes: {} } }, settings: { goal: '202' }, unlocked: ['100'] };
  const { store, loss } = setup(old);
  assert.equal(store.loadFailed, false);
  assert.equal(store.isChecked('m1', k), true);
  assert.equal(store.checkedAt('m1', k), null);
  const c = loss.curve();
  assert.equal(c.points.length, 0, 'an unknown date is never invented');
  assert.ok(close(c.start, loss.totalLoss()), 'undated work lowers the starting point instead');
});

test('dates survive a backup round trip, and a malformed one is refused', () => {
  const { store, saved } = setup();
  store.setChecked('m1', 'mastery', true);
  store.addUnlocked('101');
  const back = migrate(saved(), ROOT);
  assert.ok(validState(back));
  assert.deepEqual(back.items.m1.at, store.state.items.m1.at);
  assert.ok(Number.isFinite(back.unlockedAt['101']));
  assert.equal(validState({ ...back, items: { m1: { ...back.items.m1, at: [] } } }), false);
});

test('the curve falls in time order and ends at the current loss', () => {
  const { store, catalog, loss } = setup();
  for (const id of ['m2', 'm1']) stepKeys(catalog.byId(id)).forEach(k => store.setChecked(id, k, true));
  const { points, start, current } = loss.curve();
  assert.equal(start, 1);
  points.forEach((p, i) => { if (i) assert.ok(p.t > points[i - 1].t && p.loss < points[i - 1].loss); });
  assert.ok(close(points.at(-1).loss, current));
});

// ---------------------------------------------------------------- dust

test('dust settles with progress, and only once a course is open', () => {
  assert.equal(courseVisual('locked', 0.5).settled, 0);
  assert.equal(courseVisual('available', 0.5).settled, 0);
  assert.equal(courseVisual('open', 0.25).settled, 0.25);
  assert.equal(courseVisual('bronze', 0.6).settled, 0.6, 'projects still to do leave the ring open');
  assert.equal(courseVisual('gold', 1).settled, 1);
});

// ---------------------------------------------------------------- timeline

test('effects run to 1, finish once, and let the loop go idle', () => {
  const tl = createTimeline(), seen = [];
  let ended = 0;
  tl.add({ delay: 100, duration: 100, update: p => seen.push(p), end: () => ended++ });
  assert.equal(tl.step(0), true);
  assert.equal(tl.step(50), true);
  assert.deepEqual(seen, [], 'nothing happens during the delay');
  tl.step(150);
  assert.equal(tl.step(900), false);
  assert.deepEqual(seen, [0.5, 1]);
  tl.step(1000);
  assert.equal(ended, 1);
});

test('a cancelled effect never fires its end — letting go early must not spend points', () => {
  const tl = createTimeline();
  let ended = false;
  const fx = tl.add({ duration: 100, end: () => { ended = true; } });
  tl.step(0); fx.cancel();
  assert.equal(tl.step(500), false);
  assert.equal(ended, false);
});

test('denoising only ever gets clearer, and finishes completely', () => {
  let last = -1;
  for (let p = 0; p <= 1.0001; p += 0.01) {
    const { resolved } = denoiseSchedule(p);
    assert.ok(resolved >= last - 1e-9); last = resolved;
  }
  assert.deepEqual(denoiseSchedule(1), { step: 12, resolved: 1 });
});

// ---------------------------------------------------------------- readable chapters

test('no real chapter puts two steps closer than a label needs', () => {
  for (const e of [...DATA.modules, ...DATA.projects]) {
    const L = layeredPositions(stages(e));
    const pts = L.columns.flatMap(c => c.items);
    pts.forEach((a, i) => pts.slice(i + 1).forEach(b => assert.ok(
      Math.abs(a.x - b.x) >= STEPS.COL_W - 1 || Math.abs(a.y - b.y) >= 84,
      `${e.id}: two nodes would overlap`)));
    assert.ok(L.box.h <= STEPS.MAX_ROWS * STEPS.ROW_H, `${e.id} is too tall to frame legibly`);
  }
});

test('a tall stage zigzags in reading order', () => {
  const L = layeredPositions([{ items: Array.from({ length: 9 }, () => ({})) }, { items: [{}] }]);
  const [tall] = L.columns;
  assert.equal(tall.lanes, 2);
  tall.items.forEach((p, i) => { if (i) assert.ok(p.y > tall.items[i - 1].y); });
  assert.ok(L.junctions[0].x > tall.right);
});

test('flow paths always run left to right', () => {
  const col = { left: 0, right: 232 }, xs = d => [d.match(/^M([-\d.]+)/), d.match(/([-\d.]+) [-\d.]+$/)].map(m => +m[1]);
  for (const [pt, J] of [[{ x: 0, y: 10 }, { x: 350, y: 0 }], [{ x: 232, y: 10 }, { x: -120, y: 0 }]]) {
    const [a, b] = xs(flowPath(pt, col, J));
    assert.ok(a < b);
  }
});

test('labels wrap at words, stay inside the width, and admit when they are cut', () => {
  assert.deepEqual(wrapLabel('Vectors, bases and linear maps', 34), ['Vectors, bases and linear maps']);
  assert.deepEqual(wrapLabel('', 20), []);
  const cut = wrapLabel('Implement Gaussian elimination with pivoting. Compare against numpy', 24);
  assert.equal(cut.length, 2);
  assert.ok(cut.every(l => l.length <= 24) && cut[1].endsWith('…'));
  assert.ok(wrapLabel('Supercalifragilisticexpialidocious word', 12)[0].length <= 12);
});

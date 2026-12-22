/* Tests for render/. These are the parts that used to be only checkable by squinting
   at a screenshot: where things land, how the camera moves, what colour something is. */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  radialPositions, fitPoints, ringPositions, entryAnchor, layeredPositions,
  longestPathTiers, emptiestAngle, ATLAS, ATLAS_POSITIONS, ATLAS_RINGS, STEPS, frameBox, rowPitch, wrapLabel
} from '../src/render/layout.js';
import { createCamera, ZOOM_MIN, ZOOM_MAX } from '../src/render/camera.js';
import {
  courseVisual, entryVisual, stepVisual, edgeVisual, COLORS,
  COURSE_STATES, ENTRY_STATES, NOISE_CUTOFF
} from '../src/render/theme.js';
import { lerp, clamp, ease, seededRandom, onEllipse } from '../src/render/math.js';

const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

// ---------------------------------------------------------------- math

test('easing is frame-rate independent', () => {
  /* one 100ms step must land in the same place as ten 10ms steps, or the map moves
     at a different speed on a 144Hz screen than on a 60Hz one */
  const k = 0.0015;
  let a = 0;
  a = lerp(a, 1, ease(0.1, k));
  let b = 0;
  for (let i = 0; i < 10; i++) b = lerp(b, 1, ease(0.01, k));
  assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
});

test('the starfield is in the same place on every load', () => {
  const a = seededRandom(42), b = seededRandom(42);
  const seqA = Array.from({ length: 5 }, a), seqB = Array.from({ length: 5 }, b);
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every(v => v > 0 && v < 1));
  assert.notDeepEqual(seqA, Array.from({ length: 5 }, seededRandom(43)));
});

test('clamp and onEllipse behave', () => {
  assert.equal(clamp(5, 1, 3), 3);
  assert.equal(clamp(0, 1, 3), 1);
  const p = onEllipse(0, 0, 10, 5, 0);
  assert.ok(close(p.x, 10) && close(p.y, 0));
});

// ---------------------------------------------------------------- atlas layout

test('the root course sits at the origin and every course is placed', () => {
  const ids = Object.keys(ATLAS_POSITIONS);
  const pos = radialPositions(ids);
  assert.equal(pos.size, ids.length);
  assert.ok(close(pos.get('100').x, 0) && close(pos.get('100').y, 0));
  assert.ok([...pos.values()].every(p => p.placed));
});

test('an unknown course is parked, flagged, and never lands on the root', () => {
  const pos = radialPositions(['100', 'ZZZ', 'YYY']);
  const z = pos.get('ZZZ');
  assert.equal(z.placed, false);
  assert.ok(Math.abs(z.x) > ATLAS.RX, 'parked off to one side');
  assert.notDeepEqual([z.x, z.y], [pos.get('YYY').x, pos.get('YYY').y], 'two strays must not stack');
});

test('tier is distance from the root, so prerequisites read outward', () => {
  const pos = radialPositions(Object.keys(ATLAS_POSITIONS));
  const r = id => Math.hypot(pos.get(id).x / ATLAS.RX, pos.get(id).y / ATLAS.RY);
  assert.ok(r('100') < r('101'), '101 must sit outside 100');
  assert.ok(r('201') < r('202'), '202 must sit outside 201');
  assert.ok(r('302') < r('402'), 'the systems chain must read outward');
});

test('the base view frames every point at the stage aspect', () => {
  const pts = [...radialPositions(Object.keys(ATLAS_POSITIONS)).values()];
  for (const aspect of [2, 1.1, 0.8]) {
    const v = fitPoints(pts, { aspect });
    assert.ok(close(v.w / v.h, aspect, 1e-6), `aspect ${aspect} not honoured`);
    for (const p of pts) {
      assert.ok(p.x >= v.x && p.x <= v.x + v.w, 'a course fell outside the view');
      assert.ok(p.y >= v.y && p.y <= v.y + v.h, 'a course fell outside the view');
    }
  }
});

test('fitPoints survives an empty catalog rather than returning NaN', () => {
  const v = fitPoints([], { aspect: 2 });
  assert.ok(Number.isFinite(v.x + v.y + v.w + v.h));
});

// ---------------------------------------------------------------- course ring

test('entries fan evenly from the top of the ring', () => {
  const ring = ringPositions(4, { rx: 100, ry: 50 });
  assert.equal(ring.length, 4);
  assert.ok(close(ring[0].x, 0) && close(ring[0].y, -50), 'the first entry starts at the top');
  const gaps = ring.slice(1).map((p, i) => p.angle - ring[i].angle);
  assert.ok(gaps.every(g => close(g, gaps[0])), 'uneven spacing');
  for (const p of ring) {
    assert.ok(close((p.x / 100) ** 2 + (p.y / 50) ** 2, 1), 'a point left the ellipse');
  }
});

test('an entry that is not in its course falls back to the hub', () => {
  const a = entryAnchor(-1, 4, { cx: 7, cy: 9 });
  assert.deepEqual([a.x, a.y], [7, 9]);
});

// ---------------------------------------------------------------- chapter graph

const fakeStages = counts => counts.map((n, i) => ({
  label: 'stage ' + i, kind: 'k' + i,
  items: Array.from({ length: n }, (_, j) => ({ text: 't', key: `k${i}-${j}` }))
}));

test('a chapter lays out one column per stage, each vertically centred', () => {
  const L = layeredPositions(fakeStages([1, 4, 1, 4, 3, 1]), { anchor: { x: 0, y: 0 } });
  assert.equal(L.columns.length, 6);
  for (const col of L.columns) {
    const mean = col.items.reduce((s, p) => s + p.y, 0) / col.items.length;
    assert.ok(close(mean, 0), `column ${col.index} is not centred on the anchor`);
    assert.ok(col.items.every(p => p.x === col.x), 'items in a column share its x');
  }
  const xs = L.columns.map(c => c.x);
  assert.ok(xs.every((x, i) => i === 0 || close(x - xs[i - 1], STEPS.COL_W)), 'uneven columns');
});

test('junctions sit between adjacent columns, keeping the edge count linear', () => {
  const L = layeredPositions(fakeStages([1, 4, 2]), { anchor: { x: 0, y: 0 } });
  assert.equal(L.junctions.length, L.columns.length - 1);
  L.junctions.forEach((j, i) => {
    assert.ok(close(j.x, (L.columns[i].x + L.columns[i + 1].x) / 2));
    assert.equal(j.y, 0, 'a junction sits on the spine');
  });
  /* node -> junction -> node, not node -> every node: 7 edges here, not 4*2 + 2 */
  const edges = L.columns.reduce((s, c, i) =>
    s + (i < L.columns.length - 1 ? c.items.length : 0) + (i > 0 ? c.items.length : 0), 0);
  assert.equal(edges, 1 + 4 + 4 + 2);
});

test('the box covers the graph', () => {
  const L = layeredPositions(fakeStages([1, 4]), { anchor: { x: 0, y: 0 } });
  const ys = L.columns.flatMap(c => c.items).map(p => p.y);
  assert.equal(L.box.top, Math.min(...ys));
  assert.equal(L.box.bottom, Math.max(...ys));
  assert.equal(L.box.rows, 4);
  assert.equal(L.box.cols, 2);
});

test('rows open up to use spare height, but only so far', () => {
  const st = fakeStages([1, 4]);
  assert.equal(rowPitch(st, 100), STEPS.ROW_H, 'never tighter than labels need');
  assert.equal(rowPitch(st, 360), 120);
  assert.equal(rowPitch(st, 5000), STEPS.ROW_MAX);
  assert.equal(rowPitch(fakeStages([1]), 500), STEPS.ROW_H, 'one row has no pitch to stretch');
});

test('framing keeps the whole box clear of the header and the hint', () => {
  const box = { x: -300, y: 50, w: 600, h: 500 }, inset = { top: 60, bottom: 40 };
  for (const screen of [{ w: 1440, h: 700 }, { w: 500, h: 900 }, { w: 1100, h: 420 }]) {
    const v = frameBox(box, screen, { inset }), u = v.w / screen.w;
    assert.ok(close(v.h / screen.h, u), 'one scale for both axes');
    assert.ok(box.y >= v.y + inset.top * u - 1e-6 && box.y + box.h <= v.y + v.h - inset.bottom * u + 1e-6);
    assert.ok(box.x >= v.x - 1e-6 && box.x + box.w <= v.x + v.w + 1e-6);
  }
});

test('a single-stage chapter does not produce a zero-width or NaN box', () => {
  const L = layeredPositions(fakeStages([1]), { anchor: { x: 5, y: 5 } });
  assert.ok(Number.isFinite(L.box.w + L.box.h + L.box.bottom));
  assert.equal(L.junctions.length, 0);
});

// ---------------------------------------------------------------- camera

test('the camera eases toward its target and settles there', () => {
  const cam = createCamera({ view: { x: 0, y: 0, w: 100, h: 50 } });
  cam.aim({ x: 100, y: 100, w: 200, h: 100 });
  for (let i = 0; i < 400; i++) cam.step(1 / 60);
  assert.ok(close(cam.view.x, 100, 0.01) && close(cam.view.w, 200, 0.01));
});

test('reduced motion jumps instead of easing', () => {
  const cam = createCamera({ view: { x: 0, y: 0, w: 100, h: 50 } });
  cam.aim({ x: 9, y: 9, w: 9, h: 9 });
  cam.step(1 / 60, { reduced: true });
  assert.deepEqual(cam.view, { x: 9, y: 9, w: 9, h: 9 });
});

test('zooming keeps the point under the cursor under the cursor', () => {
  const cam = createCamera({ view: { x: 0, y: 0, w: 1000, h: 500 } });
  const rect = { width: 1000, height: 500 };
  const before = cam.target;
  const px = 250, py = 100;
  const worldX = before.x + (px / rect.width) * before.w;
  const worldY = before.y + (py / rect.height) * before.h;
  cam.zoomAt(px, py, 0.5, rect);
  const after = cam.target;
  assert.ok(close(after.x + (px / rect.width) * after.w, worldX, 1e-6), 'the world slid under the cursor');
  assert.ok(close(after.y + (py / rect.height) * after.h, worldY, 1e-6));
});

test('zoom is clamped at both ends', () => {
  const rect = { width: 1000, height: 500 };
  const inCam = createCamera({ view: { x: 0, y: 0, w: 1000, h: 500 } });
  for (let i = 0; i < 50; i++) inCam.zoomAt(500, 250, 0.5, rect);
  assert.ok(inCam.target.w >= ZOOM_MIN - 1e-9, `zoomed past the floor: ${inCam.target.w}`);
  const outCam = createCamera({ view: { x: 0, y: 0, w: 1000, h: 500 } });
  for (let i = 0; i < 50; i++) outCam.zoomAt(500, 250, 2, rect);
  assert.ok(outCam.target.w <= ZOOM_MAX + 1e-9, `zoomed past the ceiling: ${outCam.target.w}`);
});

test('dragging moves the world with the pointer, scaled by the zoom', () => {
  const cam = createCamera({ view: { x: 0, y: 0, w: 2000, h: 1000 } });
  const rect = { width: 1000, height: 500 };
  cam.panBy(100, 0, rect, { ...cam.target });
  assert.ok(close(cam.target.x, -200), 'a 100px drag at 2x zoom moves 200 world units');
});

test('framing never goes narrower than the minimum width', () => {
  const cam = createCamera();
  cam.frame({ x: 0, y: 0 }, { height: 100, aspect: 1, minWidth: 1260 });
  assert.equal(cam.target.w, 1260);
});

test('the viewBox is a valid four-number string', () => {
  const cam = createCamera({ view: { x: -1.234, y: 2, w: 3, h: 4 } });
  const parts = cam.viewBox().split(' ').map(Number);
  assert.equal(parts.length, 4);
  assert.ok(parts.every(Number.isFinite));
});

// ---------------------------------------------------------------- theme

test('every course state has a complete visual', () => {
  for (const st of COURSE_STATES) {
    const v = courseVisual(st, 0.5);
    for (const k of ['color', 'spread', 'noise', 'halo', 'haloRadius', 'hubFill', 'numberFill', 'dustFill'])
      assert.ok(v[k] !== undefined, `${st} is missing ${k}`);
    assert.match(v.color, /^#[0-9a-f]{6}$/i);
  }
});

test('noise falls as a course resolves, and is gone once mastered', () => {
  assert.equal(courseVisual('bronze').noise, 0);
  assert.equal(courseVisual('gold').noise, 0);
  assert.ok(courseVisual('locked').noise > courseVisual('available').noise);
  assert.ok(courseVisual('available').noise > courseVisual('open', 0).noise);
  assert.ok(courseVisual('open', 0).spread > courseVisual('open', 1).spread,
    'an open course should sharpen as it fills');
  /* mastered noise must be under the cutoff or the filter would never detach —
     which was the Safari bug */
  assert.ok(courseVisual('bronze').noise < NOISE_CUTOFF);
});

test('projects are diamonds and modules are not', () => {
  assert.equal(entryVisual('done', true).shape, 'diamond');
  assert.equal(entryVisual('done', false).shape, 'circle');
  for (const st of ENTRY_STATES) assert.ok(entryVisual(st, false).color);
  assert.equal(entryVisual('ready', false).fill, COLORS.ink, 'an unfinished entry is hollow');
});

test('an untickable step is drawn open and dashed, and never reads as done', () => {
  const pre = stepVisual('pre', { ticked: false, tickable: false });
  assert.equal(pre.dashed, true);
  assert.equal(pre.glow, false);
  assert.notEqual(pre.color, COLORS.done);
  const gate = stepVisual('gate', { ticked: true, tickable: true });
  assert.equal(gate.shape, 'diamond');
  assert.equal(gate.fill, COLORS.done);
  assert.equal(stepVisual('milestone', {}).shape, 'square');
});

test('edges get brighter as they become relevant, and dim when something else is focused', () => {
  const dim = edgeVisual('requires', { lit: true, dimmed: true }).opacity;
  const lit = edgeVisual('requires', { lit: true }).opacity;
  const hot = edgeVisual('requires', { lit: true, hot: true }).opacity;
  const unlit = edgeVisual('requires', { lit: false }).opacity;
  assert.ok(dim < unlit && unlit < lit && lit < hot, `${dim} ${unlit} ${lit} ${hot}`);
  assert.equal(edgeVisual('requires', { mastered: true }).stroke, COLORS.bronze);
  /* a connector must never be drawn so faint it reads as background texture —
     this is the bug that shipped once already */
  assert.ok(unlit >= 0.5, 'unlit edges have gone invisible again');
  assert.ok(edgeVisual('flows', { lit: false }).opacity >= 0.5);
});

// ---------------------------------------------------------------- derived tiers

test('tier is the longest path from a root, not the shortest', () => {
  /* A -> B -> C and also A -> C. C must sit outside B, not beside it: with
     shortest-path C would land on tier 1, inside its own prerequisite. */
  const t = longestPathTiers(['A', 'B', 'C'],
    [{ from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'A', to: 'C' }]);
  assert.equal(t.get('A'), 0);
  assert.equal(t.get('B'), 1);
  assert.equal(t.get('C'), 2);
});

test('tiers handle a diamond and accept edges as pairs', () => {
  const t = longestPathTiers(['A', 'B', 'C', 'D'], [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D']]);
  assert.equal(t.get('D'), 2);
  assert.equal(t.get('B'), t.get('C'));
});

test('a cycle does not hang, and its nodes are pushed outside the sane ones', () => {
  const t = longestPathTiers(['A', 'B', 'X', 'Y'],
    [{ from: 'A', to: 'B' }, { from: 'X', to: 'Y' }, { from: 'Y', to: 'X' }]);
  assert.equal(t.get('B'), 1);
  assert.ok(t.get('X') > t.get('B'), 'a cycle should look wrong on screen, not vanish');
  assert.ok(Number.isFinite(t.get('Y')));
});

test('edges naming unknown nodes are ignored rather than throwing', () => {
  const t = longestPathTiers(['A'], [{ from: 'A', to: 'ghost' }, { from: 'ghost', to: 'A' }]);
  assert.equal(t.get('A'), 0);
  assert.equal(t.size, 1);
});

test('the real course graph derives the tiers the hand-tuned table already uses', () => {
  const ids = Object.keys(ATLAS_POSITIONS);
  const PRE = { '101': ['100'], '102': ['100'], '201': ['101'], '202': ['201'], '203': ['201'],
    '301': ['201'], '302': ['301'], '303': ['302'], '401': ['302'], '402': ['401'] };
  const t = longestPathTiers(ids, Object.entries(PRE).flatMap(([to, ps]) => ps.map(p => ({ from: p, to }))));
  assert.equal(t.get('100'), 0);
  assert.equal(t.get('101'), 1);
  assert.equal(t.get('201'), 2);
  assert.ok(t.get('402') > t.get('401'), 'the systems chain reads outward');
});

test('REGRESSION: deriving tiers does not move a single hand-placed course', () => {
  const ids = Object.keys(ATLAS_POSITIONS);
  const withoutTiers = radialPositions(ids);
  const withTiers = radialPositions(ids, { tiers: longestPathTiers(ids, [['100', '101']]) });
  for (const id of ids) {
    assert.deepEqual(
      [withTiers.get(id).x, withTiers.get(id).y],
      [withoutTiers.get(id).x, withoutTiers.get(id).y],
      `${id} moved — the override table must still win`);
  }
});

test('a new course lands on its own ring instead of off the edge of the map', () => {
  const ids = [...Object.keys(ATLAS_POSITIONS), '204'];
  const tiers = longestPathTiers(ids, [['100', '101'], ['101', '201'], ['201', '204']]);
  const pos = radialPositions(ids, { tiers });
  const p = pos.get('204');
  assert.equal(p.placed, false, 'still reported as not hand-placed');
  assert.equal(p.ring, ATLAS_RINGS[tiers.get('204') - 1], 'it belongs on its tier ring');
  const r = Math.hypot(p.x / ATLAS.RX, p.y / ATLAS.RY);
  assert.ok(r < 6, `parked off the map at radius ${r}`);
  assert.ok(r > Math.hypot(pos.get('101').x / ATLAS.RX, pos.get('101').y / ATLAS.RY),
    'and outside its prerequisite');
});

test('two new courses on one ring do not stack on top of each other', () => {
  const ids = [...Object.keys(ATLAS_POSITIONS), 'N1', 'N2'];
  const tiers = longestPathTiers(ids, [['100', 'N1'], ['100', 'N2']]);
  const pos = radialPositions(ids, { tiers });
  const a = pos.get('N1'), b = pos.get('N2');
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 100, 'new courses must not land on each other');
});

test('the emptiest gap is where a new node goes', () => {
  assert.equal(emptiestAngle([]), 0);
  /* everything crowded near 0: the far side is the gap */
  const a = emptiestAngle([-10, 0, 10]);
  assert.ok(Math.abs(a) > 90, `expected the far side, got ${a}`);
  assert.ok(a >= -180 && a <= 180, 'angles stay normalised');
});

test('the "next" color means one thing, so nothing else may use it', () => {
  const others = Object.entries(COLORS).filter(([k]) => k !== 'next').map(([, v]) => v);
  assert.ok(!others.includes(COLORS.next));
  assert.equal(stepVisual('topic', { next: true }).color, COLORS.next);
  assert.notEqual(stepVisual('topic').color, COLORS.next);
  assert.equal(stepVisual('topic', { next: true, ticked: true }).color, COLORS.done, 'done always wins');
});

test('work in progress looks different from work not started', () => {
  assert.notEqual(entryVisual('active', false).fill, entryVisual('ready', false).fill);
});

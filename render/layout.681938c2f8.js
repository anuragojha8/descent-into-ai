/* Layout — where things go. Three strategies over one node type.

   Every function here is pure: numbers in, numbers out, no DOM and no app state.
   That is the point — "does the chapter graph lay out correctly" becomes a unit test
   instead of something you squint at in a screenshot. */

import { onEllipse, DEG } from './math.a7cdc62552.js';

/* Tuned by eye. Tier is the first number (distance from the root) and the second is the
   angle in degrees. This is an override table, not the source of truth: a node missing
   from it gets its tier from the dependency graph and its angle from the emptiest gap on
   that ring, so adding one does not require touching this file. */
export const ATLAS_POSITIONS = {
  '100': [0, 0], '101': [1.25, -46], '102': [1.25, 44], '201': [2.15, -2],
  '202': [3.10, -40], '203': [3.10, 38], '301': [3.15, -6], '302': [4.05, 2],
  '303': [4.90, 26], '401': [4.95, -20], '402': [5.90, -13]
};
export const ATLAS_RINGS = [1.25, 2.15, 3.12, 4.05, 4.92, 5.90];

export const ATLAS = { RX: 370, RY: 204, ORBIT: 78, HUB: 42, DETAIL_RX: 430, DETAIL_RY: 235 };
/* Sized so a chapter fills a laptop at about one unit per pixel. They used to be a third
   wider, which made the camera pull back far enough that labels rendered under 8px. */
export const STEPS = { COL_W: 232, ROW_H: 104, ROW_MAX: 136, MAX_ROWS: 5 };

/* --------------------------------------------------------------- the atlas */

/* Depth in a DAG, by longest path from a root — generic graph math, no idea what a
   course is. Longest and not shortest because a node must sit outside *everything* it
   depends on: with shortest-path, a node reachable in one hop and also behind a long
   chain would be drawn inside its own prerequisite.

   Kahn's algorithm, so a cycle cannot hang it. Anything still unresolved at the end is
   in a cycle and is pushed past the acyclic nodes rather than dropped, because a bad
   data.json should look wrong on screen, not vanish. */
export function longestPathTiers(ids, edges = []) {
  const tier = new Map(ids.map(id => [id, 0]));
  const indeg = new Map(ids.map(id => [id, 0]));
  const out = new Map(ids.map(id => [id, []]));
  for (const e of edges) {
    const from = e.from != null ? e.from : e[0];
    const to = e.to != null ? e.to : e[1];
    if (!tier.has(from) || !tier.has(to) || from === to) continue;
    out.get(from).push(to);
    indeg.set(to, indeg.get(to) + 1);
  }
  const queue = ids.filter(id => indeg.get(id) === 0);
  const settled = new Set();
  while (queue.length) {
    const id = queue.shift();
    settled.add(id);
    for (const next of out.get(id)) {
      tier.set(next, Math.max(tier.get(next), tier.get(id) + 1));
      indeg.set(next, indeg.get(next) - 1);
      if (indeg.get(next) === 0) queue.push(next);
    }
  }
  const beyond = Math.max(0, ...[...settled].map(id => tier.get(id))) + 1;
  for (const id of ids) if (!settled.has(id)) tier.set(id, beyond);
  return tier;
}

/* The angle at the middle of the widest unoccupied arc, in degrees. Used to place a
   node the override table says nothing about: it lands on its own ring, as far from
   its neighbours as that ring allows, rather than on top of one of them. */
export function emptiestAngle(occupied) {
  if (!occupied.length) return 0;
  const s = [...occupied].map(a => ((a % 360) + 360) % 360).sort((a, b) => a - b);
  let best = s[0] + 180, widest = -1;
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = i + 1 < s.length ? s[i + 1] : s[0] + 360;
    if (b - a > widest) { widest = b - a; best = a + (b - a) / 2; }
  }
  return ((best + 180) % 360) - 180;
}

/* Where each node sits. The override table wins where it has an entry; anything else is
   derived, so a course added to data.json lands somewhere sensible instead of being
   parked off the edge of the map with a note to come back and hand-place it. */
export function radialPositions(ids, {
  positions = ATLAS_POSITIONS, rx = ATLAS.RX, ry = ATLAS.RY,
  tiers = null, rings = ATLAS_RINGS
} = {}) {
  const ringAt = t => (t <= 0 ? 0
    : t - 1 < rings.length ? rings[t - 1]
    : rings[rings.length - 1] + (t - rings.length) * 0.95);   // past the table, keep stepping out

  /* angles already spoken for on each ring, so derived nodes avoid them */
  const taken = new Map();
  const claim = (tier, angle) => {
    if (!taken.has(tier)) taken.set(tier, []);
    taken.get(tier).push(angle);
  };
  for (const id of ids) if (positions[id]) claim(positions[id][0], positions[id][1]);

  const out = new Map();
  for (const id of ids) {
    const fixed = positions[id];
    let radius, angle, placed;
    if (fixed) { [radius, angle] = fixed; placed = true; }
    else {
      const tier = tiers && tiers.has(id) ? tiers.get(id) : 1;
      radius = ringAt(tier);
      angle = radius === 0 ? 0 : emptiestAngle(taken.get(radius) || []);
      claim(radius, angle);
      placed = false;    // still reported, so a caller could flag it in the UI
    }
    const t = angle * DEG;
    out.set(id, { x: rx * radius * Math.cos(t), y: ry * radius * Math.sin(t), placed, ring: radius });
  }
  return out;
}

/* The view that shows every point, widened or heightened to match the stage's aspect
   so the map fills a laptop instead of letterboxing. Padding is asymmetric because
   course labels hang below their node. */
export function fitPoints(points, { aspect = 2, pad = { x: 150, top: 125, bottom: 200 } } = {}) {
  if (!points.length) return { x: -100, y: -100, w: 200, h: 200 / aspect };
  let x0 = Math.min(...points.map(p => p.x)) - pad.x;
  let x1 = Math.max(...points.map(p => p.x)) + pad.x;
  let y0 = Math.min(...points.map(p => p.y)) - pad.top;
  let y1 = Math.max(...points.map(p => p.y)) + pad.bottom;
  let w = x1 - x0, h = y1 - y0;
  if (w / h < aspect) { const nw = h * aspect; x0 -= (nw - w) / 2; w = nw; }
  else { const nh = w / aspect; y0 -= (nh - h) / 2; h = nh; }
  return { x: x0, y: y0, w, h };
}

/* ------------------------------------------------------------ one course */

/* Entries fanned around their hub. Used twice at different radii: the small orbit
   drawn on the atlas, and the wide ring you see once the course is open. */
export function ringPositions(count, { cx = 0, cy = 0, rx, ry, start = -Math.PI / 2 } = {}) {
  const k = Math.max(count, 1);
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / k) * Math.PI * 2 + start;
    return { ...onEllipse(cx, cy, rx, ry, angle), angle, index: i };
  });
}

/* Where one entry sits on its course's ring. The step graph grows from this point, so
   diving in continues the gesture instead of cutting to a new screen. */
export function entryAnchor(index, count, { cx = 0, cy = 0,
  rx = ATLAS.DETAIL_RX, ry = ATLAS.DETAIL_RY } = {}) {
  if (index < 0) return { x: cx, y: cy, angle: 0 };
  return ringPositions(count, { cx, cy, rx, ry })[index];
}

/* ----------------------------------------------------------- one chapter */

/* A layered DAG: one column per stage, items stacked and centred within their column,
   with a junction between adjacent columns so the edge count stays linear instead of
   every-node-to-every-node.

   A stage with more than MAX_ROWS items zigzags across two sub-columns at half the row
   pitch. It still reads top to bottom, and it keeps a ten-exercise chapter short enough
   that the camera does not have to pull back until nothing is legible. */
export function layeredPositions(stages, { anchor = { x: 0, y: 0 },
  colWidth = STEPS.COL_W, rowHeight = STEPS.ROW_H, maxRows = STEPS.MAX_ROWS } = {}) {
  const cols = stages.length;
  const rows = Math.max(1, ...stages.map(s => s.items.length));
  const lanesOf = s => (s.items.length > maxRows ? 2 : 1);
  const slots = stages.reduce((n, s) => n + lanesOf(s), 0);
  const width = Math.max(0, (slots - 1) * colWidth);
  const height = Math.max(0, ...stages.map(s => (s.items.length - 1) * rowHeight / lanesOf(s)));
  const x0 = anchor.x - width / 2;

  let slot = 0;
  const columns = stages.map((stage, i) => {
    const lanes = lanesOf(stage), left = x0 + slot * colWidth, pitch = rowHeight / lanes;
    slot += lanes;
    const n = stage.items.length;
    return {
      stage, index: i, lanes, left, right: left + (lanes - 1) * colWidth,
      x: left + ((lanes - 1) * colWidth) / 2,
      items: stage.items.map((item, j) => ({
        item, x: left + (j % lanes) * colWidth, y: anchor.y + (j - (n - 1) / 2) * pitch, index: j
      }))
    };
  });

  const junctions = columns.slice(0, -1).map((c, i) => ({
    x: (c.right + columns[i + 1].left) / 2, y: anchor.y, index: i
  }));

  return {
    columns, junctions,
    box: {
      x0, y0: anchor.y - height / 2, w: width, h: height, cols, rows,
      top: anchor.y - height / 2,
      bottom: anchor.y + height / 2
    }
  };
}

/* The view that shows `box` in the part of the screen that is actually free: below the
   header strip and above the hint. `inset` is in screen pixels, everything else in user
   units. `minU` is the least zoomed-in view allowed, in units per pixel. */
export function frameBox(box, screen, { inset = { top: 0, bottom: 0 }, minU = 0 } = {}) {
  const free = Math.max(80, screen.h - inset.top - inset.bottom);
  const u = Math.max(box.h / free, box.w / screen.w, minU);
  const slack = free * u - box.h;
  return {
    x: box.x + box.w / 2 - (screen.w * u) / 2,
    y: box.y - inset.top * u - slack / 2,
    w: screen.w * u, h: screen.h * u
  };
}

/* Rows open up to use height the screen has to spare, within reason: past ROW_MAX the
   lines between steps get long enough that a column stops reading as one group. */
export function rowPitch(stages, freeHeight, { min = STEPS.ROW_H, max = STEPS.ROW_MAX,
  maxRows = STEPS.MAX_ROWS } = {}) {
  const spans = Math.max(0, ...stages.map(s => (s.items.length - 1) / (s.items.length > maxRows ? 2 : 1)));
  return spans ? Math.min(max, Math.max(min, freeHeight / spans)) : min;
}

/* The path between a step and the junction beside it, always drawn left to right so an
   effect travelling along it moves in the direction the work goes. In a zigzag column the
   lane further from the junction first runs level past its neighbour, then bends. */
export function flowPath(point, column, junction, gap = 16) {
  if (junction.x > point.x) {
    const sx = column.right + gap, mid = (sx + junction.x) / 2;
    return `M${point.x + gap} ${point.y} L${sx} ${point.y} C${mid} ${point.y} ${mid} ${junction.y} ${junction.x} ${junction.y}`;
  }
  const ex = column.left - gap, mid = (ex + junction.x) / 2;
  return `M${junction.x} ${junction.y} C${mid} ${junction.y} ${mid} ${point.y} ${ex} ${point.y} L${point.x - gap} ${point.y}`;
}

/* Greedy word wrap for SVG, which has none of its own. The last line takes an ellipsis
   when there is more to say. */
export function wrapLabel(text, maxChars, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const cut = s => s.slice(0, maxChars - 1).replace(/[\s,;:.]+$/, '') + '…';
  const lines = [];
  while (words.length) {
    if (lines.length === maxLines - 1) {
      const rest = words.join(' ');
      lines.push(rest.length > maxChars ? cut(rest) : rest);
      break;
    }
    let line = words.shift();
    while (words.length && line.length + 1 + words[0].length <= maxChars) line += ' ' + words.shift();
    lines.push(line.length > maxChars ? cut(line) : line);
  }
  return lines;
}

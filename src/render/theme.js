/* Theme — how a node of a given kind, in a given state, should look.

   This is the "themable on type" layer: the renderer asks what colour and shape
   something is rather than deciding, so a different consumer can hand over a
   different theme object and get the same engine with none of the study semantics.

   Pure data and lookups. No DOM. */

export const COLORS = {
  ink: '#0b111a',          // the dark fill inside an unfilled node
  locked: '#38445a',
  available: '#d6ef9a',
  open: '#b8b1ff',
  bronze: '#92dcd0',
  gold: '#ffd479',
  done: '#92dcd0',
  active: '#b8b1ff',
  ready: '#b8b1ff',
  /* one meaning only: go here. Deliberately more orange than a stock amber, which sits so
     close to gold (every project done) that the two could not be told apart. */
  next: '#ff9f45',
  begun: '#3b3966',        // the fill of something open with work already in it
  edge: '#44597a',
  lockedDust: '#8b97ad',
  untickable: '#8795ab'    // the prerequisite check: present, but not a step you pass
};

/* Course states, in the order you move through them. */
export const COURSE_STATES = ['locked', 'available', 'open', 'bronze', 'gold'];
export const ENTRY_STATES = ['locked', 'ready', 'active', 'done'];

const MASTERED = s => s === 'bronze' || s === 'gold';

/* How a course hub and its noise cloud look.
   `spread` is how far the dust scatters and `noise` drives the displacement filter:
   both shrink as the course resolves, which is the whole "denoise as you learn" idea.
   `frac` is the course's completion fraction, used only in the open state. */
export function courseVisual(state, frac = 0) {
  const color = COLORS[state] || COLORS.locked;
  const dim = state === 'locked' || state === 'available';
  return {
    color,
    spread: MASTERED(state) ? 32 : state === 'locked' ? 118 : state === 'available' ? 96 : 104 - 46 * frac,
    noise: MASTERED(state) ? 0 : state === 'locked' ? 46 : state === 'available' ? 22 : 3.5,
    /* the share of the dust that has left the cloud and locked into the ring around the
       hub. Zero until the course is open: noise you have not bought does not resolve. */
    settled: dim ? 0 : frac,
    halo: state === 'gold' ? 'agG' : state === 'bronze' ? 'agD'
      : state === 'locked' ? 'agL' : state === 'available' ? 'agA' : 'agR',
    haloRadius: MASTERED(state) ? 118 : 150,
    hubFill: dim ? COLORS.ink : color,
    numberFill: dim ? color : COLORS.ink,
    glow: state !== 'locked',
    dustFill: state === 'locked' ? COLORS.lockedDust : color,
    dustRound: state === 'locked' ? 0 : 1.3,
    dustOpacity: state === 'locked' ? 0.16 : 0.42
  };
}

/* An entry on a course ring: a module is a dot, a project is a diamond. */
export function entryVisual(state, isProject) {
  const color = COLORS[state] || COLORS.locked;
  return {
    color,
    shape: isProject ? 'diamond' : 'circle',
    fill: state === 'done' ? color : state === 'active' ? COLORS.begun : COLORS.ink,
    glow: state !== 'locked'
  };
}

/* One step inside a chapter. Shape carries the kind; fill carries whether it is done. */
const STEP_SHAPES = { gate: 'diamond', milestone: 'square' };
export function stepVisual(stepKind, { ticked = false, tickable = true, next = false } = {}) {
  const color = !tickable ? COLORS.untickable : ticked ? COLORS.done : next ? COLORS.next : COLORS.ready;
  return {
    color,
    shape: STEP_SHAPES[stepKind] || 'circle',
    fill: ticked ? color : COLORS.ink,
    dashed: !tickable,          // the prerequisite check is drawn as an open outline
    glow: tickable
  };
}

/* Edges. Two relations, because containment and dependency are different graphs:
   `requires` is the prerequisite DAG between courses, `flows` is the order of work
   inside one chapter. */
export function edgeVisual(relation, { lit = false, hot = false, mastered = false, dimmed = false } = {}) {
  if (relation === 'flows') {
    return {
      stroke: lit ? COLORS.done : COLORS.edge,
      width: lit ? 2.3 : 1.8,
      opacity: lit ? 0.85 : 0.62
    };
  }
  return {
    stroke: mastered ? COLORS.bronze : lit ? COLORS.open : COLORS.edge,
    width: mastered ? 2.8 : 2.1,
    opacity: dimmed ? 0.2 : lit ? (hot ? 1 : 0.86) : (hot ? 0.78 : 0.55)
  };
}

/* The noise filter is detached below this, rather than idling at scale 0: an attached
   filter is still evaluated, and that was the single most expensive thing on the canvas. */
export const NOISE_CUTOFF = 0.25;
export const NOISE_OCTAVES = 2;     // four was invisible at this size and cost more than everything else

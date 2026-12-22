/* Progress — what there is to tick in an entry, and how much of it is done.
   Pure: every function takes what it needs and touches no global, no DOM and no
   storage, so node --test can import this file directly. */

export const isProject = id => String(id)[0] === 'p';

/* ---- stable step ids ----------------------------------------------------

   A step's id is derived from its own text, not from its position. The point is
   that reordering a chapter's topics in data.json must not move anyone's ticks:
   under the old positional scheme, inserting one topic at the top silently shifted
   every tick in that chapter down by one, and nothing would have told you.

   Trade-off, stated plainly: rewording an item changes its id and drops its tick.
   That is the right way round — a reorder is a routine edit and must be safe, while
   a reword is a deliberate change to what the step asks of you. Fixing a typo costs
   one tick; see README on adding an alias if that ever matters.

   FNV-1a, 32-bit. Not cryptographic and does not need to be: ids are namespaced by
   entry *and* field, so two ids only ever compete inside one field of one chapter —
   at most a handful of items. Identical text within a field is disambiguated below. */
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/* Whitespace and case are not meaning: re-wrapping a line or fixing capitalisation
   should not cost a tick. */
const normalize = s => String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toLowerCase();

export const hashOf = text => fnv1a(normalize(text)).toString(36).padStart(7, '0');

/* `~` and not `-`, so a v4 id can never be mistaken for a v3 positional one
   (`topics-2`) by a human reading localStorage or by the migration. */
export const SEP = '~';

/* A resource is identified by its URL where it has one: retitling a link should keep
   the tick, because it is the same link. */
const identityOf = (field, item) =>
  field === 'resources' ? (item && (item.url || item.title)) : item;

const FIELDS = ['topics', 'reading', 'coding', 'written', 'milestones', 'resources'];

/* The one place ids are minted. Everything else asks this, so stages(), stepKeys()
   and resourceSteps() can never drift apart — which they could when each built its
   own `field + '-' + i`. */
function mintKeys(entry, field) {
  const items = entry[field] || [];
  const seen = new Map();
  return items.map(item => {
    const base = field + SEP + hashOf(identityOf(field, item));
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : base + SEP + n;   // identical text in one field: ~2, ~3, …
  });
}

/* Entries are immutable once data.json is loaded, so this is safe to cache and
   worth caching: progressOf runs for every entry on every repaint. */
const keyCache = new WeakMap();
export function keysByField(entry) {
  let hit = keyCache.get(entry);
  if (!hit) {
    hit = {};
    for (const f of FIELDS) hit[f] = mintKeys(entry, f);
    keyCache.set(entry, hit);
  }
  return hit;
}

/* Every tickable step of an entry, in the order the work goes in. */
export function stepKeys(entry) {
  const k = keysByField(entry);
  return ['topics', 'reading', 'coding', 'written', 'milestones']
    .flatMap(f => k[f])
    .concat(k.resources, ['mastery']);   // the gate is a singleton; its id never varies
}

export function progressOf(entry, checked) {
  const ks = stepKeys(entry);
  const c = checked || {};
  const done = ks.filter(k => c[k]).length;
  return { done, total: ks.length, pct: ks.length ? Math.round(100 * done / ks.length) : 0 };
}

export const isComplete = (entry, checked) => progressOf(entry, checked).pct === 100;

/* An entry is itself a small DAG, and this is its shape: the order the work actually
   goes in. The prerequisite check carries no key on purpose — it was never tickable,
   and inventing a tick for it would quietly change what "100% complete" means. */
export function stages(entry) {
  const out = [];
  const K = keysByField(entry);
  const push = (label, kind, items) => { if (items.length) out.push({ label, kind, items }); };
  const project = isProject(entry.id);
  const map = (field, kind) => (entry[field] || [])
    .map((t, i) => ({ text: t, kind, key: K[field][i], tickable: true }));

  push('Before you begin', 'pre',
    entry.pre ? [{ text: entry.pre, kind: 'pre', key: null, tickable: false }] : []);
  push('Study topics', 'topics', map('topics', 'topic'));
  push(project ? 'Background reading' : 'Book readings', 'reading', map('reading', 'reading'));
  push('Exercises', 'work', [...map('coding', 'coding'), ...map('written', 'written')]);
  push('Checkpoints', 'milestones', map('milestones', 'milestone'));
  push(project ? 'Correctness check' : 'Mastery test', 'gate',
    [{ text: entry.gate, kind: 'gate', key: 'mastery', tickable: true }]);
  return out;
}

/* Resources hang off the spine rather than sitting in it: they are references you
   consult, not steps you pass — but they are still tickable as "studied". */
export const resourceSteps = entry => (entry.resources || []).map((r, i) => ({
  text: r.title, kind: 'resource', key: keysByField(entry).resources[i], tickable: true,
  url: r.url, rkind: r.kind
}));

/* The one step to do now: the first unticked in working order, then any resource left. */
export const nextStep = (entry, checked) => {
  const c = checked || {};
  return [...stages(entry).flatMap(g => g.items), ...resourceSteps(entry)]
    .find(s => s.key && !c[s.key]) || null;
};

/* The prerequisite check has no tick but still deserves a note of its own, so it gets
   a note key that is deliberately not the entry's own '_' slot. */
export const noteKey = step => (step && step.key) || 'pre';

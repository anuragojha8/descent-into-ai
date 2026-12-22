/* State — saved progress, its migrations, and the store that owns it.
   The store takes a storage object rather than reaching for localStorage, so tests
   pass a fake one and this file stays importable outside a browser.

   The store is also the event bus. Anything that changes progress announces it here
   and the app wiring repaints; nothing in render/ or ui/ ever imports upward to call
   a paint function directly. That one rule is what keeps the split from re-tangling. */

import { V3_TO_V4 } from './migrations/v3-to-v4.23f0b13c5d.js';

export const SCHEMA_VERSION = 4;
export const STORAGE_KEY = 'fieldnotes-study-v1';   // the app's first name, kept on purpose: renaming the key would orphan every save
export const DEFAULT_GOAL = '202';

export const blankState = (root) => ({
  version: SCHEMA_VERSION, items: {}, settings: { goal: DEFAULT_GOAL }, unlocked: [root]
});

/* v3 moved notes from one string per entry to one per step, so a thought about a
   single derivation stays attached to that derivation. The old whole-entry note is
   not thrown away: it becomes the note on the entry's own node, under the key '_'. */
export function notesObj(v) {
  if (typeof v === 'string') return v ? { _: v } : {};
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const out = {};
    for (const [k, s] of Object.entries(v)) if (typeof s === 'string' && s) out[k] = s;
    return out;
  }
  return {};
}

/* v4 replaced positional step ids with ones derived from the item's text, so that
   reordering a chapter stops moving people's ticks. The frozen table says what used
   to sit at each position; anything it cannot place is dropped rather than guessed at,
   because a tick on the wrong step is worse than a missing one.

   Ids with no position in them — 'mastery', the 'pre' note, the legacy '_' entry note —
   never moved and pass through untouched. */
const V3_KEY = /^(topics|reading|coding|written|milestones|resources)-(\d+)$/;

export function remapStepIds(entryId, obj, table = V3_TO_V4) {
  const row = table[entryId];
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    const m = V3_KEY.exec(k);
    if (!m) { out[k] = v; continue; }                 // mastery, pre, _ and anything custom
    const mapped = row && row[m[1]] && row[m[1]][Number(m[2])];
    if (mapped) out[mapped] = v;                      // an item that no longer exists is dropped
  }
  return out;
}

export function migrateV3toV4(x, table = V3_TO_V4) {
  const out = { ...x, version: 4, items: {} };
  for (const [id, v] of Object.entries(x.items || {}))
    out.items[id] = {
      checked: remapStepIds(id, v && v.checked, table),
      notes: remapStepIds(id, v && v.notes, table)
    };
  return out;
}

/* v1 carried a target date and an hours/week budget. Both are gone: they turned an
   open-ended study plan into a deadline nobody set. Ticks and notes carry over intact. */
export function migrate(x, root) {
  if (!x || typeof x !== 'object') return null;
  let cur = x;
  if (cur.version === 1 || cur.version === 2) {
    const out = blankState(root);
    out.version = 3;
    for (const [id, v] of Object.entries(cur.items || {}))
      out.items[id] = { checked: (v && v.checked) || {}, notes: notesObj(v && v.notes) };
    if (cur.settings && typeof cur.settings.goal === 'string') out.settings.goal = cur.settings.goal;
    /* v1 predates the economy and has nothing to spend, so it starts where everyone does */
    if (cur.version === 2 && Array.isArray(cur.unlocked) && cur.unlocked.every(s => typeof s === 'string'))
      out.unlocked = cur.unlocked.slice();
    cur = out;
  }
  if (cur.version === 3) cur = migrateV3toV4(cur);
  if (cur.version === SCHEMA_VERSION) return cur;
  return null;
}

export function validState(x) {
  return !!x && x.version === SCHEMA_VERSION
    && x.items && typeof x.items === 'object' && !Array.isArray(x.items)
    && x.settings && typeof x.settings === 'object'
    && Array.isArray(x.unlocked) && x.unlocked.every(s => typeof s === 'string')
    && Object.values(x.items).every(v => v && typeof v === 'object'
      && v.checked && typeof v.checked === 'object' && !Array.isArray(v.checked)
      && v.notes && typeof v.notes === 'object' && !Array.isArray(v.notes)
      /* added within v4 and optional: older v4 saves and backups simply have no dates */
      && (v.at === undefined || (v.at && typeof v.at === 'object' && !Array.isArray(v.at))));
}

export function createStore({ storage, key = STORAGE_KEY, root = '100', onError, now = Date.now } = {}) {
  let state = blankState(root);
  let loadFailed = false;
  const listeners = new Set();

  try {
    const raw = storage && storage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      const m = migrate(parsed, root);
      if (m && validState(m)) {
        state = m;
        if (parsed.version !== SCHEMA_VERSION) queueMicrotask(() => save());  // write the upgrade once
      } else loadFailed = true;
    }
  } catch (e) { loadFailed = true; }

  function save() {
    try { storage.setItem(key, JSON.stringify(state)); return true; }
    catch (e) { if (onError) onError(e); return false; }
  }
  function emit(reason) { listeners.forEach(fn => fn(reason)); }
  function commit(reason) { const ok = save(); emit(reason); return ok; }

  function item(id) {
    const it = state.items[id] || (state.items[id] = { checked: {}, notes: {} });
    if (typeof it.notes !== 'object' || !it.notes) it.notes = notesObj(it.notes);
    return it;
  }

  return {
    get loadFailed() { return loadFailed; },
    get state() { return state; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    save, emit, item,

    checkedOf: id => item(id).checked,
    isChecked: (id, key) => !!(key && item(id).checked[key]),
    setChecked(id, key, on) {
      if (!key) return;
      const it = item(id);
      /* when a step was finished is history that cannot be recovered later, so it is
         recorded here even though most of the app never reads it. `checked` stays a
         plain boolean map so every existing save and backup keeps its shape. */
      if (on) {
        if (!it.checked[key]) (it.at || (it.at = {}))[key] = now();
        it.checked[key] = true;
      } else {
        delete it.checked[key];
        if (it.at) delete it.at[key];
      }
      commit('checked');
    },
    /* null for a step ticked before dates existed: unknown, never guessed */
    checkedAt(id, key) {
      const t = item(id).at && item(id).at[key];
      return Number.isFinite(t) ? t : null;
    },

    /* '_' is the entry's own note; every other key is one step of it */
    noteOf: (id, key) => item(id).notes[key || '_'] || '',
    setNote(id, key, text) {
      const it = item(id), k = key || '_';
      if (text) it.notes[k] = text; else delete it.notes[k];
      commit('note');
    },

    isUnlocked: id => state.unlocked.includes(id),
    addUnlocked(id) {
      state.unlocked.push(id);
      (state.unlockedAt || (state.unlockedAt = {}))[id] = now();
      commit('unlock');
    },

    get goal() { return state.settings.goal; },
    setGoal(id) { state.settings.goal = id; commit('goal'); },

    replace(next) { state = next; commit('replace'); },
    /* keep the root always owned, and drop anything the catalog no longer has */
    reconcile(catalog) {
      if (!state.unlocked.includes(catalog.root)) state.unlocked.unshift(catalog.root);
      state.unlocked = state.unlocked.filter(id => !!catalog.course(id));
    }
  };
}

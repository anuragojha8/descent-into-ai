/* Loss — how much of the syllabus is still wrong.

   This is a zero-one loss weighted by hours: every step scores 1 until it is ticked and
   0 afterwards, and a chapter's steps share its hours equally. So it starts at 1, ends
   at 0, and a step you have done always moves it by the same amount no matter when you
   do it. A squared or cross-entropy version would draw a prettier curve, but it would
   also make the last steps of a chapter — the mastery test — look worth almost nothing.

   Pure over a catalog and a store. No DOM. */

import { stepKeys, progressOf } from './progress.a337eeb24e.js';

export function createLoss(catalog, store) {
  const entryLoss = e => {
    const p = progressOf(e, store.checkedOf(e.id));
    return p.total ? 1 - p.done / p.total : 0;       // not p.pct, which is rounded
  };
  const hoursOf = es => es.reduce((n, e) => n + e.hours, 0);

  function lossOf(entries) {
    const h = hoursOf(entries);
    return h ? entries.reduce((n, e) => n + e.hours * entryLoss(e), 0) / h : 0;
  }

  /* The loss after every dated tick, oldest first. Ticks made before dates were recorded
     cannot be placed in time, so they lower the starting value instead of being given an
     invented date. An untick removes its date, so this is the history of what still stands. */
  function curve(entries = catalog.entries) {
    const h = hoursOf(entries);
    const events = [];
    let start = 1;
    for (const e of entries) {
      const ks = stepKeys(e), checked = store.checkedOf(e.id), w = h ? e.hours / ks.length / h : 0;
      for (const k of ks) {
        if (!checked[k]) continue;
        const t = store.checkedAt(e.id, k);
        if (t == null) start -= w; else events.push({ t, w });
      }
    }
    events.sort((a, b) => a.t - b.t);
    let loss = start;
    const points = events.map(({ t, w }) => ({ t, loss: Math.max(0, loss -= w) }));
    return { start: Math.max(0, start), points, current: lossOf(entries) };
  }

  return {
    entryLoss, lossOf, curve,
    courseLoss: c => lossOf(catalog.entriesOf(c)),
    totalLoss: () => lossOf(catalog.entries)
  };
}

/* Fixed digits, but never a rounded lie at either end: 0.000 means finished and 1.000
   means untouched, so anything strictly between is nudged off those two readings. */
export function formatLoss(v, digits = 3) {
  const unit = 10 ** -digits;
  if (v > 1e-9 && v < unit) v = unit;
  else if (v < 1 - 1e-9 && v > 1 - unit) v = 1 - unit;
  return Math.max(0, v).toFixed(digits);
}

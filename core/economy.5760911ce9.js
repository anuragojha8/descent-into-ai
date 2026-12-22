/* The economy — the rules of the game.

   Modules earn 1 SP, projects 2. Unlocking a course costs SP and is a choice you
   make, not something that happens to you. Prerequisites decide what is on the
   shelf; SP decides what you can afford today.

   Bronze = every module done (or, for a course with no modules, every project).
   Gold   = bronze plus every project. Prerequisites only ever need bronze, so a
            long project stretch never blocks the rest of the tree.

   Takes a catalog and a store; touches no DOM. This is the part most worth testing,
   because "can every course actually be reached?" is not obvious by inspection. */

import { progressOf, isComplete } from './progress.a337eeb24e.js';

export const SP_MODULE = 1, SP_PROJECT = 2;

export function createEconomy(catalog, store) {
  const done = e => isComplete(e, store.checkedOf(e.id));
  const progress = e => progressOf(e, store.checkedOf(e.id));

  const spEarned = () => catalog.modules.filter(done).length * SP_MODULE
    + catalog.projects.filter(done).length * SP_PROJECT;
  const spSpent = () => store.state.unlocked
    .reduce((n, id) => { const c = catalog.course(id); return n + (c ? c.cost : 0); }, 0);
  const spFree = () => spEarned() - spSpent();

  const isUnlocked = c => store.isUnlocked(c.id);
  const isBronze = c => { const e = catalog.coreOf(c); return e.length > 0 && e.every(done); };
  const isGold = c => isBronze(c) && (c.projects.length ? catalog.projectsOf(c).every(done) : false);
  const preMet = c => c.pre.every(p => { const q = catalog.course(p); return !!q && isBronze(q); });
  const canAfford = c => spFree() >= c.cost;

  /* locked -> available (buyable) -> open -> bronze -> gold */
  function courseState(c) {
    if (!isUnlocked(c)) return preMet(c) ? 'available' : 'locked';
    if (isGold(c)) return 'gold';
    if (isBronze(c)) return 'bronze';
    return 'open';
  }

  function unlockCourse(id) {
    const c = catalog.course(id);
    if (!c || isUnlocked(c) || !preMet(c) || !canAfford(c)) return null;
    store.addUnlocked(id);
    return c;
  }

  function courseProgress(c) {
    const es = catalog.entriesOf(c);
    let hours = 0, earned = 0, finished = 0;
    es.forEach(e => {
      const p = progress(e);
      hours += e.hours; earned += e.hours * p.pct / 100;
      if (p.pct === 100) finished++;
    });
    return { total: es.length, done: finished, hours, earned, frac: hours ? earned / hours : 0 };
  }

  const remainingHours = c => { const p = courseProgress(c); return Math.max(0, Math.round(p.hours - p.earned)); };
  const goalCourse = () => catalog.course(store.goal) || catalog.course('202') || catalog.courses[0];

  function hoursToReach(c) {
    let h = remainingHours(c);
    catalog.ancestorsOf(c).forEach(id => { const q = catalog.course(id); if (q) h += remainingHours(q); });
    return h;
  }

  /* Everything between here and finishing a course: itself plus every ancestor, with the
     work still open on them. Uses the same hours as hoursToReach, so the map and the goal
     line in the bar can never quote two different numbers for one course. */
  function pathTo(c) {
    const ids = new Set([c.id, ...catalog.ancestorsOf(c)]);
    const open = [...ids].map(id => catalog.course(id)).filter(Boolean)
      .flatMap(q => catalog.entriesOf(q)).filter(e => !done(e));
    const projects = open.filter(e => catalog.isProject(e.id)).length;
    return { ids, projects, modules: open.length - projects, hours: hoursToReach(c) };
  }

  /* what the player should do next: finish what is open before buying more */
  function nextUp() {
    const goal = goalCourse(), path = catalog.ancestorsOf(goal);
    path.add(goal.id);
    const cand = [];
    catalog.courses.filter(isUnlocked).forEach(c => {
      catalog.entriesOf(c).forEach(d => {
        if (done(d)) return;
        cand.push({
          c, d,
          started: progress(d).done > 0,
          onPath: path.has(c.id),
          finishesBronze: !!c.modules.length && !isBronze(c)
            && catalog.modulesOf(c).filter(x => !done(x)).length === 1 && !catalog.isProject(d.id)
        });
      });
    });
    cand.sort((a, b) => (b.onPath - a.onPath) || (b.started - a.started)
      || (b.finishesBronze - a.finishesBronze)
      || a.c.id.localeCompare(b.c.id) || (a.d.num - b.d.num));
    return cand[0] || null;
  }

  const buyable = () => catalog.courses.filter(c => !isUnlocked(c) && preMet(c))
    .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));

  /* courses whose prerequisite is owned but not yet mastered — the honest answer to
     "nothing to buy", which is almost never "nothing left" */
  const blockedBy = () => [...new Set(catalog.courses.filter(c => !isUnlocked(c))
    .flatMap(c => c.pre)
    .filter(id => { const q = catalog.course(id); return !!q && isUnlocked(q) && !isBronze(q); }))];

  return {
    SP_MODULE, SP_PROJECT,
    isDone: done, progressOf: progress,
    spEarned, spSpent, spFree,
    isUnlocked, isBronze, isGold, preMet, canAfford, courseState, unlockCourse,
    courseProgress, remainingHours, goalCourse, hoursToReach, pathTo,
    nextUp, buyable, blockedBy,
    badgesEarned: () => catalog.projects.filter(done),
    finalsEarned: () => catalog.courses.filter(isBronze)
  };
}

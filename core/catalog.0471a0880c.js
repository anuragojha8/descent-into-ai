/* Catalog — the study content, validated once and then queried.
   Pure: takes a parsed data.json and returns lookups. No fetch, no DOM; the caller
   decides where the bytes came from. */

import { stepKeys, isProject, hashOf } from './progress.670d8befe2.js';

export const ROOT = '100';          // the one course that costs nothing

/* The app refuses to render a broken catalog rather than paint half a page.
   Returns a human-readable problem, or null when the data is sound. */
export function catalogProblem(d, root = ROOT) {
  if (!d || !Array.isArray(d.modules) || !Array.isArray(d.projects) || !Array.isArray(d.courses))
    return 'data.json must hold courses, modules and projects.';

  const claimed = new Set();
  for (const c of d.courses) {
    for (const k of ['id', 'title', 'short', 'final', 'finalNote', 'maps'])
      if (typeof c[k] !== 'string' || !c[k]) return `Course ${c.id || '?'} is missing ${k}.`;
    if (typeof c.cost !== 'number' || c.cost < 0) return `Course ${c.id} needs a non-negative cost.`;
    if (!Array.isArray(c.pre) || !Array.isArray(c.modules) || !Array.isArray(c.projects))
      return `Course ${c.id} needs pre, modules and projects arrays.`;
    for (const e of [...c.modules, ...c.projects]) {
      if (claimed.has(e)) return `${e} is claimed by more than one course.`;
      claimed.add(e);
    }
  }
  for (const c of d.courses) for (const p of c.pre)
    if (!d.courses.some(x => x.id === p)) return `Course ${c.id} requires ${p}, which does not exist.`;
  if (!d.courses.some(c => c.id === root)) return `There is no ${root} course to start from.`;

  const seen = new Set();
  for (const x of [...d.modules, ...d.projects]) {
    if (typeof x.id !== 'string' || !x.id) return 'An entry has no id.';
    if (seen.has(x.id)) return `Duplicate entry id ${x.id}.`;
    seen.add(x.id);
    for (const k of ['title', 'description', 'pre', 'gate', 'group'])
      if (typeof x[k] !== 'string' || !x[k]) return `Entry ${x.id} is missing ${k}.`;
    for (const k of ['hours', 'weeks', 'num'])
      if (typeof x[k] !== 'number' || x[k] <= 0) return `Entry ${x.id} needs a positive ${k}.`;
    for (const k of ['topics', 'reading', 'coding', 'written', 'milestones', 'resources'])
      if (!Array.isArray(x[k])) return `Entry ${x.id} is missing the ${k} list.`;
    if (!x.resources.every(r => r && typeof r.title === 'string'
      && typeof r.url === 'string' && typeof r.kind === 'string'))
      return `Entry ${x.id} has a malformed resource.`;
    if (!stepKeys(x).length) return `Entry ${x.id} has nothing to track.`;
  }
  if (d.labels !== undefined && (!d.labels || typeof d.labels !== 'object' || Array.isArray(d.labels)
    || !Object.values(d.labels).every(v => typeof v === 'string' && v)))
    return 'labels must map step hashes to short names.';
  for (const p of d.projects)
    if (typeof p.badge !== 'string' || !p.badge) return `Project ${p.id} has no badge.`;
  return null;
}

export function createCatalog(data, { root = ROOT } = {}) {
  const problem = catalogProblem(data, root);
  if (problem) throw new Error(problem);

  const entries = [...data.modules, ...data.projects];
  const entryById = new Map(entries.map(e => [e.id, e]));
  const courseById = new Map(data.courses.map(c => [c.id, c]));
  /* an entry belongs to exactly one course — the validator guarantees it, so its
     home is unambiguous and this can be a plain map rather than a search */
  const homeOf = new Map();
  for (const c of data.courses)
    for (const id of [...c.modules, ...c.projects]) homeOf.set(id, c.id);

  const byId = id => entryById.get(id) || null;
  const course = id => courseById.get(id) || null;

  return {
    root,
    raw: data,
    courses: data.courses,
    modules: data.modules,
    projects: data.projects,
    entries,
    byId,
    course,
    courseOf: id => course(homeOf.get(id)),
    isProject,
    /* The short name a step wears on the map. Looked up by the hash of the full text, so
       rewording a step drops its old name instead of leaving a wrong one on it. */
    labelOf: text => (data.labels || {})[hashOf(text)] || text,
    /* the courses this one is a prerequisite of, in catalog order */
    opens: c => data.courses.filter(x => x.pre.includes(c.id)),
    modulesOf: c => c.modules.map(byId).filter(Boolean),
    projectsOf: c => c.projects.map(byId).filter(Boolean),
    entriesOf: c => [...c.modules, ...c.projects].map(byId).filter(Boolean),
    /* a course with no modules is taught by its projects; 303 is the only one today */
    coreOf(c) { return c.modules.length ? this.modulesOf(c) : this.projectsOf(c); },
    /* full prerequisite closure: "302 opens in 12 h" is a lie when 301 is itself locked */
    ancestorsOf(c, acc) {
      acc = acc || new Set();
      c.pre.forEach(p => {
        if (!acc.has(p)) { acc.add(p); const q = course(p); if (q) this.ancestorsOf(q, acc); }
      });
      return acc;
    },
    totalHours: () => entries.reduce((n, e) => n + e.hours, 0)
  };
}

# Descent into AI

A map of AI you study your way across, from linear algebra to running agents in production. The name is gradient descent: a model learns by pushing its loss down, and so do you. Yours starts at 1, and every step you finish brings it closer to 0.

Double-click **Start Study Plan.command** to open in Chrome at http://localhost:8934/. The local server stays running after the launcher exits. Python 3 is required. Install from Chrome's app menu or the in-app Install button when available. After the first successful online load, the installed app can open offline; external resources still need internet.

## Included

- **A course catalog**: 11 courses in two sequences — Core AI (100 → 101 → 102 → 201 → 202/203) and Systems (301 → 302 → 303 → 401 → 402). Each course carries its own final, a prerequisite list, and a "maps to" line naming the public syllabus it is modelled on. Those numbers are this catalog's own; the mapping is a comparison, not an equivalence or an affiliation.
- **30 modules** (488 h) with book readings, prerequisite checks, original coding and written exercises with explicit oracles, and a mastery gate each.
- **11 engineering projects** (600 h), including LLM from scratch.
- **The atlas is the app.** There are no tabs and no side panel. The map is the only navigation, three zoom levels deep: the atlas of courses, one course and its entries, and one entry opened out into the steps it is made of. Escape steps back one level at a time; `/` opens a finder across every module and project.
- **Every chapter is itself a graph.** Zoom into a module or project and its checklist becomes a small DAG in the order the work actually goes: prerequisite check → study topics → readings → exercises → checkpoints → the mastery gate, each step under a short name with its full text one hover away. Each node is one tickable step; a step carrying a note is marked ✎ on the map.
- **Inside a module, the bar is about that module.** Its own loss curve, its next step (click to open it), and its resources as chips: the name ticks or takes a note, the arrow opens the link.
- **Details are inline, never in a panel.** Hovering any node — course, chapter, project or step — opens a read-only preview beside it. Clicking pins that popover, and only then does it take a tick, a note and the keyboard. A pinned popover is dismissed by clicking outside it (which does nothing else) or by Escape.
- **Skill points.** Finishing a module earns 1 SP, a project 2. Unlocking a course costs SP. Prerequisites decide what is on the shelf; SP decides what you can afford today, so what to open next is a choice you make rather than something that happens to you. Every course is reachable — the economy was checked for dead ends — but the Systems sequence is deliberately tight enough that you have to build things to afford it.
- **Bronze and gold.** A course is mastered — bronze, and its master skill earned — once its modules are done. Doing its projects too upgrades it to gold. Prerequisites only ever require bronze, so a long project stretch never blocks the rest of the tree.
- **Badges.** Each of the 11 projects carries its own named badge.
- **Notes live on the step, not the chapter.** A thought about one derivation stays attached to that derivation.
- Per-item progress, immediate note saving, search and JSON backup/restore.
- **Progress reads as loss.** It starts at 1.000 and reaches 0.000 when everything is ticked. Each chapter weighs what its hours weigh, and its steps share that equally, so the last step counts as much as the first. The bar draws the history as a loss curve; hover it to read any date.
- **Studying denoises the map.** A course's dust settles into a ring around its hub as its loss falls, a tick sends a pulse along the chapter, and unlocking (hold to spend) resolves the course out of static in twelve steps. All of it is skipped under `prefers-reduced-motion`.
- **Backprop path.** Hover any course on the atlas and every line it still depends on lights up in amber, running backward to where you start, with the modules, projects and hours left along it. Lines you have already earned stay teal.
- **Amber means one thing: go here.** The next chapter, the next step in a chapter, and the path to a course. Violet is open, lime can be unlocked, teal is done, gold is every project done.
- **The plan in pips.** One per module (round) and project (diamond), grouped by course. Hover for the name, click to go there.
- **Weights.** The master skills you have earned, listed on the atlas.
- **No deadlines.** Only estimated hours. The app does record when each step was ticked, because that history cannot be recovered later, but it never sets a target.

Progress is stored per browser and origin. Keep using localhost:8934; a file URL or another port has separate storage. Export before switching browsers or clearing browser data. The storage key is still `fieldnotes-study-v1`, from the app's first name; renaming it would orphan every existing save.

## Reading assumptions

MML refers to Mathematics for Machine Learning (Deisenroth, Faisal and Ong). AIMA refers to Artificial Intelligence: A Modern Approach (Russell and Norvig); use chapter titles to accommodate different editions. Written/coding prompts are original study exercises. No mastery is inferred from watching a video.

## Maintenance

The app has no build dependencies.

### Editing the curriculum

`data.json` is the single source of the study content. The app loads it at startup, so edits appear after one reload — do not rename it, and do not bump the cache version. It holds `courses`, `modules`, `projects` and `labels`.

Every module and project needs `id` (starting with `m` for modules, `p` for projects, unique), `num`, `title`, `description`, `group`, `pre`, `gate`, positive `hours` and `weeks`, the text lists `topics`, `reading`, `coding`, `written` and `milestones`, and `resources` entries of `title`, `url` and `kind`, plus `course` (the course number that claims it) and `sequence` (`core-ai` or `systems`). `group` is the within-catalog label and is kept in step with the course.

Every course needs `id`, `title`, `short`, `sequence`, `tier`, `cost`, `maps`, `url`, `final`, `finalNote`, `pre` (course ids), `modules` and `projects` (entry ids). No entry may be claimed by two courses, and `pre` must stay acyclic with exactly one root. The Atlas places courses from a hand-tuned table keyed by course id; a course missing from it is placed from its prerequisites instead.

The app checks the module and project fields on load and, if something is off, shows which entry and field to fix instead of rendering a broken page. Invalid JSON is reported the same way; run `python3 -m json.tool data.json` to find the exact line. A rejected file never replaces the last good offline copy, and your progress is never touched.

Saved state is version 4: `{version, items, settings:{goal}, unlocked:[courseId], unlockedAt:{courseId:ms}}`, where each item is `{checked:{stepKey:true}, at:{stepKey:ms}, notes:{stepKey:string}}`. `at` and `unlockedAt` are optional: steps ticked before dates were recorded have none, and none is invented for them — they lower the loss curve's starting point instead. Version 1 (which carried a target date, an hours-per-week budget and a per-entry start date) and version 2 (one note string per entry) are both migrated automatically on load and written back once: ticks carry over untouched, the date fields are dropped, and an old whole-entry note becomes the note under the key `_`, which is the entry's own node. The prerequisite check stores its note under `pre` and has no tick, deliberately — it was never part of the step count, and giving it one would change what 100% means. Backups of any version import correctly. Changing a course's `cost` after you have spent points re-prices it retroactively, and so does importing a hand-edited backup; either can leave the balance negative, which is displayed as a negative number (for example `◆ -2`) rather than hidden. Nothing you already own is taken away — you simply cannot buy again until it is back above the next price.

`labels` gives long steps a short name for the map, keyed by the hash of the step's full text (the part of its id after `~`). Rewording a step drops its old name, so it can never wear a wrong one; the map then shows as much of the full text as fits. The tests list any step that needs a name, with its hash.

### Changing code

Sources live in `src/`; everything at the project root with a hash in its name is
build output and should never be edited by hand.

```
src/core/      the rules of the game — no DOM, no storage calls, no app state
  progress.js    what there is to tick in an entry, and how much is done
  catalog.js     data.json validated once, then queried
  state.js       saved progress, its migrations, and the store
  economy.js     skill points, bronze/gold, what to do next
  loss.js        progress as an hours-weighted loss, and its history
  migrations/    frozen id maps — generated once, never regenerated
src/render/    how it is drawn — no knowledge of courses or skill points
  math.js        easing, clamping, the seeded PRNG behind the starfield
  layout.js      where things go: the radial atlas, a course ring, a chapter's layers
  camera.js      a viewBox that eases toward a target; zoom, pan, framing
  theme.js       what a node of a given kind, in a given state, looks like
  svg.js         element creation and the guarded attribute write
  fx.js          one-shot effects, stepped by the app's frame loop
src/app.js     the UI: wiring, routing, the frame loop, the popover
src/style.css
tests/         node --test, imports src/core and src/render directly
build.py       src/ -> hashed files at the root
```

**The one rule that keeps this from re-tangling:** dependencies point one way,
`app -> render -> math`, and `app -> core`. `core/` and `render/` never import from
the UI and never touch app state; `render/` knows about nodes and edges but has never
heard of a course or a skill point, which is what would let the graph be lifted out
and reused. When the UI needs to react to a change in progress it subscribes to the
store (`store.subscribe`) rather than being called directly — nothing imports upward.
`build.py` refuses to build on an import cycle and names the files involved.

`app.js` is still the biggest file, and deliberately so: it is the part that knows
this app is about studying. The parts that aren't are the ones that moved out.

Work in `src/`, then:

```
node --test tests/*.test.js
python3 build.py                   # re-hash, rewrite imports, update index.html and sw.js
```

`build.py` hashes every source, renames it to `<name>.<sha256[:10]>.js`, rewrites each
file's import specifiers to its dependencies' hashed names in topological order, rebuilds
the service worker's asset list and cache version, and asserts that every served file
matches its own hash and is referenced by something. Never reuse a filename for changed
content — a stale copy would be served indefinitely.

### Editing data.json

Reordering items, moving a topic, or inserting a new one is safe: a step's id is
derived from its own text, not its position, so ticks stay attached to the item they
were about. **Rewording an item changes its id and drops its tick.** That is the right
way round — a reorder is routine and must be safe, a reword is a deliberate change to
what the step asks of you. Fixing a typo costs one tick.

Ids look like `topics~1rrboiu`: the field, then a 32-bit FNV-1a hash of the item's
text, normalised for whitespace and case. A resource is identified by its URL instead,
so retitling a link keeps the tick. Identical text inside one field gets `~2`, `~3`.
`mastery` is a singleton and has never had a position.

`src/core/migrations/v3-to-v4.js` is generated once and then **frozen** — it records
what sat at each position when schema v3 ended, so a save made before the change still
migrates correctly even after data.json is reordered. Regenerating it against a newer
data.json would corrupt the progress of anyone who has not yet migrated. It is not
part of the build; `tools/gen-migration.mjs` refuses to overwrite it without `--force`.

`data.json` is exempt from hashing and keeps its name: the service worker fetches it network-first and
falls back to the cache only when offline. Everything else is cache-first, which is safe
precisely because its name changes. On activation the worker deletes every cache but its
own, which also clears caches left by earlier versions of this app.

The tests are worth keeping green: several are invariants that are not obvious by
inspection — that every course is actually reachable (the economy has no dead end), that
no project badge collides with a course's master-skill name, and that a modules-only run
*stalls*, which is a deliberate design property rather than an accident. On the render
side: that easing is frame-rate independent (so the map moves at the same speed on a
144Hz screen as on a 60Hz one), that zooming keeps the point under the cursor fixed, that
a mastered course's noise falls below the cutoff where the filter detaches — the Safari
bug, now asserted — and that edge opacity never drops back to the value that made the
connectors invisible.

### Why the frame loop looks the way it does

Three guards, each measured rather than guessed, with the numbers taken at rest on the
atlas at 120Hz:

**setA skips unchanged DOM writes.** An identical value written to a filter primitive
still invalidates its region, and WebKit answers by re-running the noise on the CPU.

**Eased values snap to their target.** A spring approaches forever without arriving, so
"has this changed since last frame" stays true forever too. `settle()` snaps once the
gap is below what a pixel can show — that is what lets every other guard go quiet.

**Converged work is skipped, not just discarded.** The dust is 56 rects a course, 1232
coordinate writes a frame across the map, and at rest every one was a no-op that still
cost a string allocation to discover. Guarding the loop took idle work from 1290
`toFixed` calls a frame to 19.

**The loop drops to ~15Hz when nothing moves.** The only thing still animating at rest
is the ambient breathing, a sine with an 8.8s period that cannot show more than a few
steps a second. Input handlers call `wake()`; a missed wake costs at most 66ms of
latency rather than a stuck animation, because the slow frames still re-check
everything. Measured hover response after the change: 6ms, one frame.

| | idle `toFixed`/sec | median frame |
|---|---|---|
| before | 155,000 | — |
| after guards | 2,284 | 0.2ms |
| after idle gate | 285 | 0.1ms |

The frame budget at 120Hz is 8.3ms. These numbers are from Chromium; the original
complaint was Safari, which is more sensitive to filter invalidation and allocation
than Chromium is, so the allocation drop should matter more there, not less.

The server binds only to the local machine. To stop it, locate the Python process listening on port 8934 and terminate that process. The launcher can restart it later.

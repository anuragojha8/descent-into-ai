# Porting Fieldnotes to React + Next.js

**Decided:** the deliverable is a reusable graph package, content stays a runtime
`data.json`, steps get stable ids with a migration, and the current vanilla app keeps
running until the port is genuinely better.

---

## 1. Two artifacts, not one

The whole point of this port is reuse, so the package boundary is the most important
decision in it. It only works if the package knows nothing about studying.

**`@fieldnotes/graph`** — a generic zoomable node-graph renderer.
Cameras, layouts, node and edge primitives, hover/pin popovers, theming, interaction.
It has never heard of a course, a skill point, or a mastery gate.

**`fieldnotes-app`** — the Next.js app.
Domain types, the SP economy, progress, data loading, the constellation theme, and the
layout configuration. Supplies all of it to the package as props.

If any file in the package contains the string `SP`, `bronze`, or `course`, the boundary
has leaked and the package is no longer reusable. That is the test.

```
My Projects/
  10 Hard Projects Tracker/      ← current app, untouched, keeps running on :8934
  fieldnotes-next/
    packages/graph/              ← @fieldnotes/graph
    apps/web/                    ← Next.js app, runs on :8935
    data.json                    ← symlink or copy of the live one
```

Both read the same `data.json` during the transition, so content edits land in both.

---

## 2. Data schema

### Containment and dependency are different graphs

This is the correction to the original sketch and it matters more than anything else
here. `Course -> hasChildren -> chapters, projects` is right. `Course -> hasChildren ->
prerequisites` is not — prerequisites are a different relationship entirely.

| | Containment | Dependency |
|---|---|---|
| Shape | Tree — one parent per node | DAG — many-to-many |
| Example | `100` contains `m1` | `202` requires `101` and `201` |
| Drives | Zoom levels, layout nesting | Unlock gating, tier rings, the economy |

Collapse them into one `children` array and three things break at once: a node's tier is
no longer well defined so the radial layout has no ring to put it on, the bronze/gold
recursion stops terminating, and "zoom into my children" starts dragging in prerequisites
from the other side of the map.

### Types

```ts
type NodeKind  = 'track' | 'course' | 'chapter' | 'project' | 'step';
type StepKind  = 'pre' | 'topic' | 'reading' | 'coding' | 'written'
               | 'milestone' | 'gate' | 'resource';

interface GraphNode {
  id: string;
  kind: NodeKind;
  title: string;

  children: string[];          // containment — a tree
  requires: string[];          // dependency — a DAG. never the same field.

  description?: string;
  hours?: number;              // chapter | project
  cost?: number;               // course only — SP price
  badge?: string;              // project only
  final?: string;              // course only — master skill name

  stepKind?: StepKind;         // step only
  url?: string;                // resource steps only
  tickable: boolean;           // see below
}

interface Catalog {
  version: number;
  nodes: Record<string, GraphNode>;
  roots: string[];
}
```

`tickable` exists because the prerequisite check is a real node that must **not** count
toward completion. Today that is encoded as "its key is null", which is exactly the kind
of implicit rule that gets lost in a port. Making it an explicit field means a uniform
renderer can't accidentally make 41 entries unreachable at 100%.

### Deriving it

`data.json` keeps its current shape and a loader flattens it into `Catalog` at startup.
Content editing stays a text edit plus a reload — no rebuild, which is the right call for
something you edit *while* studying. The loader validates and refuses to render a broken
catalog, as the current app already does.

---

## 3. Stable step ids

Today a tick is stored under `topics-0`. The index is the identity, so inserting a topic
at position 0 silently moves every tick below it onto the wrong item. The content has
been append-only so far by luck and discipline, not by design.

**New scheme:** `<entryId>:<stepKind>:<hash6>` where `hash6` is the first 6 hex of
sha256 over the step's text — e.g. `m1:topic:a3f29b`. Content-derived, so it is stable
across reordering, and two identical strings in one entry (which do not currently exist)
would collide loudly rather than silently.

**Migration is one-way and must be snapshotted.** The old key `topics-0` only means
something against the `data.json` that existed when it was written. So:

1. Generate `migrations/v3-to-v4.json` **now**, from the current `data.json`, mapping
   every positional key to its new stable id.
2. Ship that table as a frozen artifact. Never regenerate it.
3. On load, a v3 save is rewritten through the table: ticks and notes move to stable ids.
4. A key not in the table (content deleted since) is dropped, and the app says so once
   rather than failing silently.

Generating the table from live `data.json` at migration time would be a bug: by then the
content may have moved, which is the exact problem being fixed.

---

## 4. Component schema

Three layouts over **one** node type — not three node components.

```tsx
<GraphCanvas camera={camera} onBackgroundClick={...}>   // camera, pan/zoom, the loop
  <EdgeLayer   edges={edges} theme={theme} />
  <NodeLayer   nodes={nodes} theme={theme} />
  <DetailLayer>{labels, headings, actions}</DetailLayer>
</GraphCanvas>

<GraphNode
  node={node}
  state={'locked'|'available'|'open'|'bronze'|'gold'|'done'|'active'|'ready'}
  shape={'hub'|'dot'|'diamond'|'square'|'ring'}
  position={{x, y}}
  theme={theme}
  onHover={...} onPin={...}
/>

<GraphEdge
  from={pt} to={pt}
  relation={'contains'|'requires'|'flows'}   // flows = step -> step inside a chapter
  state={'dim'|'normal'|'lit'|'hot'}
  route={'arc'|'bezier'|'junction'}
/>

<NodePopover mode={'hover'|'pinned'} anchor={ref} onDismiss={...}>
  {app-supplied content}
</NodePopover>
```

### Theming by type and state

What you asked for — a node themable on type — is a lookup table the app owns and the
package consumes:

```ts
type Token = { fill: string; stroke: string; glow: boolean; noise: number; label: string };
type Theme = {
  node: Record<NodeKind, Partial<Record<NodeState, Token>>>;
  edge: Record<EdgeRelation, Record<EdgeState, { stroke: string; width: number; opacity: number }>>;
  fallback: Token;
};
```

The constellation look (noise clouds, denoise-on-progress, gold/bronze) becomes *one*
theme object. A different consumer passes a different one and gets the same engine with
none of the study semantics.

`noise` in the token is the lesson from this week baked in: the renderer detaches the
filter entirely at `noise < 0.25` rather than idling at `scale 0`, because an attached
filter is still evaluated and that was the Safari problem.

---

## 5. The constraint that shapes everything

**The frame loop must never go through React state.**

The camera, parallax, hover springs and noise run at 60fps. A `setState` per frame would
re-reconcile ~60 nodes sixty times a second — dramatically slower than the current
vanilla app, on top of a Safari problem that already exists.

So the split is:

- **React owns structure.** Which nodes exist, mount/unmount, popover contents, routing,
  anything that changes when you *tick* something.
- **An imperative rAF loop owns motion.** Transforms, opacity, filter parameters — written
  directly to DOM nodes through refs, with the same `setA()` skip-if-unchanged guard that
  fixed this week's performance.

They share the DOM and must not fight over it: any attribute the loop animates is never
also written by React's render. Enforce it by convention and a comment on every ref.

This means `useGraphAnimation(nodesRef, cameraRef)` is a hook that returns nothing and
renders nothing. That is the correct and slightly unusual shape.

---

## 6. Layout strategies

Pure functions, no DOM, trivially testable — and the main thing worth unit tests.

```ts
type Layout = (nodes: GraphNode[], opts: LayoutOpts) => Map<string, {x, y}>;

radialLayout   // atlas: tier = dependency depth, projected onto an ellipse
ringLayout     // one course: children fanned around a hub
layeredLayout  // one chapter: stage columns with junction fan-in/fan-out
```

Tier for `radialLayout` comes from the **dependency** graph (longest path from a root),
which is only computable because `requires` is kept separate. Today those positions are a
hand-tuned table; deriving them is a genuine improvement, though the hand-tuned version
should stay available as an override since it was tuned for looks, not just correctness.

---

## 7. Domain logic

Ports almost unchanged, but as pure typed functions with no DOM access:
`progress`, `spEarned/spSpent/spFree`, `isBronze/isGold`, `preMet`, `courseState`,
`nextUp`, `ancestorsOf`, `hoursToReach`.

These are the rules of the game and the part most worth testing properly. Two tests that
should exist from day one, because both are real invariants I had to verify by hand:

- the economy is completable — all 11 courses reachable, no dead end
- no project badge collides with any course master-skill name

---

## 8. Order of work

| Phase | Deliverable | Done when |
|---|---|---|
| 0 | Domain logic extracted to TS + tests; `v3-to-v4.json` generated and frozen | Economy tests pass against real `data.json` |
| 1 | Package + Next scaffold; atlas renders read-only | 11 courses in correct positions on :8935 |
| 2 | Camera, pan, zoom, hover springs via the imperative loop | Feels identical to :8934; no React render in the loop |
| 3 | All three layouts and the three zoom levels | Can navigate atlas → course → chapter |
| 4 | Popovers, ticking, notes, v4 migration | A v3 backup imports with every tick on the right step |
| 5 | PWA, offline, a11y parity, Safari pass | Installable; keyboard-navigable; smooth in Safari |
| 6 | Switch over | :8935 becomes the daily tracker; :8934 archived |

Phase 0 is worth doing even if the rest is abandoned — it is the part that makes the
current app testable.

---

## 9. Known risks

- **Bundle size.** Today: 170KB, no dependencies. React + Next will be ~5–10× that. For a
  personal offline tool this is a genuine regression, paid for reuse elsewhere.
- **PWA under static export.** Next's service worker story is worse than the hand-written
  21-line one currently in use. Likely keep the existing `sw.js` rather than adopt a plugin.
- **The rAF/React boundary** is the most likely source of subtle bugs — stale refs after a
  re-render, double-writes to the same attribute.
- **Migration is one-way.** Export a backup before first running the v4 app.
- **The toolchain rots.** The current app will still open in 2035. This one will need
  `npm install` and may not resolve. That is the actual price of the port.

---

## 10. Still open

- Does `track` become a real node kind? Two tracks exist internally (AI Fundamentals,
  Systems in an Agentic World) but have never been shown in the UI. The schema supports
  it; whether to surface it is a design question.
- Course 303 still has no teaching modules — projects-only. Unchanged by the port, still
  worth ~40 h of distributed-systems chapters.
- Hand-tuned radial positions vs derived tiers: derive, override, or keep the table?

---

## Addendum — what actually happened (2026-12-20)

The plan above was written assuming a React/Next port. After weighing the cost of a
build step and the rAF-vs-React-render problem, we did the modularisation **without a
framework**, using native ES modules. The outcome is most of Phase 1 and Phase 2's
value at none of the framework cost:

| Plan said | Shipped |
|---|---|
| `@fieldnotes/graph` package boundary | `src/render/` — layout, camera, theme, svg, math; knows nothing about courses |
| Domain logic out of the view | `src/core/` — catalog, progress, state, economy; DOM-free and Node-testable |
| Component schema, themable on type | `theme.js`: `courseVisual` / `entryVisual` / `stepVisual` / `edgeVisual` |
| Edge component themable on relation | `edgeVisual('requires' \| 'flows', state)` |
| Test the layout without a browser | `tests/render.test.js`, 27 tests |

**Still only reachable by porting:** component reuse by other React apps, SSR, and the
npm-package distribution story. None of those are needed by this app today.

**Still worth doing, framework or not:**

- Stable content-derived step ids plus the frozen `migrations/v3-to-v4.json`. Step keys
  are still positional (`topics-2`), so reordering a chapter's topics in `data.json`
  silently moves someone's ticks. This is the one piece of real debt left.
- Explicit `tickable` in `data.json` rather than inferred from `key`.
- Deriving atlas tier from the dependency graph instead of the hand-tuned
  `ATLAS_POSITIONS` table, keeping the table as an override.

If a port ever happens, it starts from `src/render/` — the layout functions are already
pure `(stages, opts) => positions` and would drop into a React component unchanged.

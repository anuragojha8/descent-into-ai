import { training } from "./render/training.b35e092931.js";
let refreshTraining;
import { mountAlgebra, stopClockDisplay } from "./render/algebra.e75a6757b4.js";
import { createCatalog, ROOT } from "./core/catalog.af4cc92dca.js";
import {
  stepKeys,
  stages,
  resourceSteps,
  nextStep,
  noteKey,
  isProject as isProjectId,
} from "./core/progress.a337eeb24e.js";
import { createStore, migrate, validState } from "./core/state.0ca61fc2c5.js";
import { createEconomy } from "./core/economy.5760911ce9.js";
import { createLoss, formatLoss } from "./core/loss.bfb52b6c5a.js";

import { clamp } from "./render/math.a7cdc62552.js";
/* built once in boot(), after data.json lands */
let CAT = null,
  STORE = null,
  ECON = null,
  LOSS = null,
  DATA = null;
function esc(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function toast(s) {
  const e = document.getElementById("toast");
  e.textContent = s;
  e.hidden = false;
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => (e.hidden = true), 4500);
}

/* every tickable step of an entry; order and names are unchanged from v1 so no tick moves */

/* ---- bridge ----------------------------------------------------------------
   The names the UI below already used, now backed by core/. Every line here is a
   rename rather than logic: the logic moved, and this is what stops the move from
   turning into a thousand-line diff. ------------------------------------------ */
const keys = stepKeys;
const progress = (d) => ECON.progressOf(d);
const eLoss = (d) => formatLoss(LOSS.entryLoss(d));
const isDone = (d) => ECON.isDone(d);
/* the UI passes entries, core takes ids — one of the two had to bend, and it is
   cleaner for core to be strict than for the UI to spell out .id forty times */
const isProject = (d) => isProjectId(typeof d === "string" ? d : d && d.id);
const noteOf = (id, key) => STORE.noteOf(id, key);
const setNote = (id, key, v) => STORE.setNote(id, key, v);
const isTicked = (id, key) => STORE.isChecked(id, key);
const labelOf = (s) => (s.kind === "resource" ? s.text : CAT.labelOf(s.text));
const nextStepOf = (d) => nextStep(d, STORE.checkedOf(d.id));
/* every step of a chapter is worth the same, so this is what any one of them takes off */
const all = () => CAT.entries;
const byId = (id) => CAT.byId(id);
const courseById = (id) => CAT.course(id);
const entriesOf = (c) => CAT.entriesOf(c);
const spEarned = () => ECON.spEarned();
const spFree = () => ECON.spFree();
const isUnlocked = (c) => ECON.isUnlocked(c);
const isBronze = (c) => ECON.isBronze(c);
const isGold = (c) => ECON.isGold(c);
const preMet = (c) => ECON.preMet(c);
const canAfford = (c) => ECON.canAfford(c);
const courseState = (c) => ECON.courseState(c);
const courseProgress = (c) => ECON.courseProgress(c);
const goalCourse = () => ECON.goalCourse();
const hoursToReach = (c) => ECON.hoursToReach(c);
const published = c => ["100","101"].includes(c?.id);
function currentCourse(){
  const next = ECON.nextUp()?.c;
  if(published(next)) return next;
  return C.find(c=>published(c) && !isBronze(c)) || courseById("101");
}

const badgesEarned = () => ECON.badgesEarned();
const finalsEarned = () => ECON.finalsEarned();
/* core decides whether the purchase is legal; the toast is a UI concern */
function unlockCourse(id) {
  if(!published(courseById(id))) return;
  const c = ECON.unlockCourse(id);
  if (!c) return false;
  toast(
    c.cost
      ? `Unlocked ${c.id} ${c.short} for ${c.cost} SP.`
      : `Unlocked ${c.id} ${c.short}.`,
  );
  return true;
}

/* ---------------------------------------------------------------------------
   Shell and routing. #map · #c/<course> · #c/<course>/<entry>
--------------------------------------------------------------------------- */
function route() {
  const bits = location.hash.replace(/^#/, "").split("/").filter(Boolean);
  if (bits[0] === "c" && bits[1])
    return { course: bits[1], entry: bits[2] || null };
  return { course: null, entry: null };
}
const hrefCourse = (id) => `#c/${id}`;
const hrefEntry = (cid, eid) => `#c/${cid}/${eid}`;
/* an entry can belong to only one course, so its home is unambiguous */
const courseOf = (id) => CAT.courseOf(id);

/* the entry the address names, if it really belongs to the course the address names */
function openEntry() {
  const r = route(),
    c = r.course && courseById(r.course),
    d = r.entry && byId(r.entry);
  return published(c) && d && courseOf(d.id) === c ? d : null;
}

const APP = "Descent into AI";
const CW = 220,
  CH = 34;

function lossCurve(entries, digits = 4) {
  const c = LOSS.curve(entries),
    pts = c.points,
    now = Date.now();
  const lo = Math.min(c.current, c.start - 0.01),
    span = c.start - lo || 1;
  const t0 = pts.length ? pts[0].t : now,
    dur = Math.max(1, now - t0);
  const X = (v) => 8 + (CW - 16) * clamp((v - t0) / dur, 0, 1),
    Y = (v) => 5 + ((CH - 10) * (c.start - v)) / span;
  let d = `M2 ${Y(c.start).toFixed(1)}`;
  pts.forEach((p) => {
    d += ` H${X(p.t).toFixed(1)} V${Y(p.loss).toFixed(1)}`;
  });
  d += ` H${CW - 6}`;
  const ey = Y(pts.length ? pts[pts.length - 1].loss : c.start).toFixed(1);

  return `<svg class="losscurve${pts.length ? "" : " flat"}" id="losscurve" viewBox="0 0 ${CW} ${CH}" role="img"
    aria-label="Loss history: from ${formatLoss(c.start, digits)} to ${formatLoss(c.current, digits)} over ${pts.length} dated steps">
    <path class="fillp" d="${d} V${CH} H2 Z"/><path class="linep" d="${d}"/><line id="losscross" y1="0" y2="${CH}" hidden/>
    <circle cx="${CW - 6}" cy="${ey}" r="4"/></svg>`;
}
document.getElementById("app").innerHTML =
  `<header><div class="logo"></div><b>Descent</b><span> / </span><span class="spacer">Learning workspace</span><button class="training auto"></button><button onclick="browse()">Search <kbd>⌘ K</kbd></button><button id="account" onclick="settings()"></button><button class="tool" onclick="settings()" aria-label="Settings and backup">⋯</button></header>
<main><section><div class="bar"><b>Skill tree</b><span class="sub" id="releaseCount"></span><button class="tool auto" onclick="resume()">↗ Current course</button><button class="tool zoom" aria-label="Zoom out" onclick="zoom(.85)">−</button><button class="tool zoom" id="fit" onclick="fit()">Fit</button><button class="tool zoom" aria-label="Zoom in" onclick="zoom(1.18)">+</button><button id="hide" class="tool" onclick="togglePanel()">Hide details</button></div><div class="view" id="astage"><div class="tree"></div></div><div class="foot"><span class="mint"><i></i> Mastered</span><span class="iris"><i class="selectedKey"></i> Selected</span><span>％ Progress</span><span><i></i> Locked</span><span><i class="futureKey"></i> Coming soon</span><span class="auto" id="stats"></span></div></section><aside></aside></main>
<dialog id="modal"><button class="close" onclick="modal.close()">×</button><div id="content"></div></dialog>
<div id="study" hidden><header><button class="back" onclick="leave()">← Skill tree</button><span>/</span><span id="crumb"></span><button class="training auto"></button><button class="tool" onclick="workspace.classList.toggle('wide')">Toggle focus</button></header>
<div id="workspace"><div id="outlinePane"></div><div id="paper"></div><div id="book"></div></div></div>
`;
const $ = (id) => document.getElementById(id);
const [
  modal,
  content,
  study,
  crumb,
  workspace,
  outlinePane,
  paper,
  book,
  hide,
  stage,
] = [
  "modal",
  "content",
  "study",
  "crumb",
  "workspace",
  "outlinePane",
  "paper",
  "book",
  "hide",
  "astage",
].map($);
let current = 0,
  C,
  steps,
  step,
  moduleData;
const entries = (i) => entriesOf(C[i]);
function draw() {
  if (!panel.clientWidth || !panel.querySelector("canvas")) return;
  const el = panel.querySelector("canvas"),
    ctx = el.getContext("2d"),
    w = el.clientWidth,
    h = el.clientHeight;
  el.width = w * 2;
  el.height = h * 2;
  ctx.scale(2, 2);
  const g = ctx.createRadialGradient(
    0.61 * w,
    0.49 * h,
    0,
    0.61 * w,
    0.49 * h,
    w * 0.49,
  );
  g.addColorStop(0, "#202038");
  g.addColorStop(1, "#09090b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let j = 0; j < 54; j++) {
    let v = j / 53;
    ctx.beginPath();
    for (let k = 0; k <= 120; k++) {
      let u = k / 120,
        x = w * u,
        y =
          h *
          (0.44 +
            0.47 * (v - 0.5) +
            0.18 * Math.sin(u * 9 + v * 3 + current * 0.2) -
            0.24 * Math.exp(-((u - 0.6) ** 2) * 45) * Math.cos(v * 4) +
            0.065 * Math.sin(15 * u + v * 2));
      ctx.lineTo(x, y);
    }
    ctx.lineWidth = 0.76;
    ctx.strokeStyle =
      "rgba(" + [132 + j * 2, 134 + j * 2, 255, 0.18 + 0.57 * v] + ")";
    ctx.stroke();
  }
}
const glyph = [
  "M0 -18L17 12H-17Z M0 -18V19L17 12M0 19L-17 12M-9 -2L9 -2L0 12Z",
  "M0 -13V-5H-13V7M0 -5H13V7M0 -5V7 M-4 -18H4V-12H-4ZM-17 8h8v8h-8ZM-4 8h8v8h-8ZM9 8h8v8h-8Z",
  "M-16 -16V16H17M-12 10L14 -16M-11 -5h4m-2 -2v4M1 9h4m-2 -2v4M9 3h4m-2 -2v4",
  "M-17 -9L0 -18L17 -9L0 0Z M-17 -1L0 8L17 -1 M-17 7L0 16L17 7 M0 0V16",
  "M-13 0A13 13 0 1 1 0 13L6 7M0 13L6 18 M-18 -5L-13 0L-8 -5 M-4 -6L7 0L-4 6Z",
  "M0 -18Q1 -2 17 0Q1 2 0 18Q-1 2 -17 0Q-1 -2 0 -18ZM12 -18V-9M7 -14H17",
  "M-17 -10L-6 0L-17 10M1 10H17M1 -13H14M1 -6H9",
  "M-14 -16H14V-4H-14ZM-14 3H14V15H-14ZM-9 -10h3M-9 9h3M2 -10h7M2 9h7",
  "M0 -16L16 0L0 16L-16 0ZM0 -16V16M-16 0H16M-6 -6H6V6H-6Z",
  "M-15 -9H15V12H-15ZM0 -9V-16M-3 -16H3M-8 0H-5M5 0H8M-5 6H5M-19 -3V5M19 -3V5",
  "M-15 0H-9L-4 -10L3 10L8 0H16M-15 -6A16 16 0 0 1 15 -6M-15 6A16 16 0 0 0 15 6",
];
function show(html) {
  content.innerHTML = html;
  if (!modal.open) modal.showModal();
}
const pos = [
  [0, 1],
  [1, 0],
  [1, 1],
  [2, 1],
  [3, 0],
  [3, 1],
  [2, 2],
  [1, 2],
  [0, 2],
  [1, 3],
  [2, 3],
];
const names = [
  "Mathematics for ML",
  "AI principles",
  "Machine learning",
  "Deep learning",
  "Deep RL",
  "Generative models",
  "LM from scratch",
  "ML systems",
  "Distributed systems",
  "Agent design",
  "Agent operations",
];
const tree = document.querySelector(".tree"),
  panel = document.querySelector("aside");
function togglePanel() {
  document.querySelector("main").classList.toggle("only");
  hide.textContent = panel.clientWidth ? "Hide details" : "Show details";
  fit(false);
  paint();
  draw();
}
function paint() {
  if (!tree.clientWidth) return;
  const W = tree.clientWidth,
    H = tree.clientHeight,
    w = W * 0.1;
  const pts = pos.map(([x, y]) => [((x + 0.5) * W) / 4, ((y + 0.5) * H) / 4]);
  let paths = "",
    buttons = "",
    route = new Set();
  function trace(i) {
    route.add(i);
    C[i].pre.forEach((id) => trace(C.findIndex((c) => c.id === id)));
  }
  trace(current);
  const path = (d, col, width) =>
    `<path d="${d}" fill="none" stroke="${col}" stroke-width="${width}" stroke-linejoin="round"/>`;
  C.forEach((c, i) => {
    const [x, y] = pts[i],
      done = isBronze(c),
      sel = i === current;
    for (let id of c.pre) {
      const j = C.findIndex((z) => z.id === id),
        [a, b] = pts[j],
        col = route.has(i)
          ? "#a49ffc"
          : j === current
            ? "#7676ba"
            : done
              ? "#6cb69e"
              : "#414551";
      let dx = Math.sign(x - a),
        dy = Math.sign(y - b),
        u = a + dx * w,
        v = b + (dx ? 0 : dy * 49),
        r = x - dx * w,
        s = y - (dx ? 0 : dy * 49),
        mid = (u + r) / 2;
      if (i === 4 && j === 3) {
        u = a;
        v = b - 49;
        r = x - w;
        s = y;
        mid = u;
      }
      let d =
        i === 4 && j === 3
          ? `M${u} ${v}V${s + 12}l12 -12H${r}`
          : dx && dy
            ? `M${u} ${v}H${mid - 10}l10 -10V${s + 10}l10 -10H${r}`
            : `M${u} ${v}L${r} ${s}`;
      paths += path(d, "#090a0e", 6) + path(d, col, 1.6);
      for (let [px, py] of [
        [u, v],
        [r, s],
      ])
        paths += `<circle cx="${px}" cy="${py}" r="4" fill="#101115" stroke="${col}" stroke-width="1.7"/>`;
      let tx = r - (dx ? dx * 11 : 0),
        ty = s - (dx ? 0 : dy * 11);
      paths += `<path transform="translate(${tx} ${ty}) rotate(${dx ? (dx === 1 ? 0 : 180) : dy * 90})" d="M-4 -4L2 0L-4 4Z" fill="${col}"/>`;
    }
    if(!published(c)){
      buttons += `<button disabled class="skill upcoming" style="left:${x}px;top:${y}px"><div class="flex"><svg aria-hidden="true" viewBox="-21 -21 42 42"><path d="${glyph[i]}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/></svg>${c.id}<span class="state">Coming soon</span></div><strong>${names[i]}</strong></button>`;
      return;
    }
    buttons += `<button aria-pressed="${sel}" class="skill ${isGold(c) ? "gold" : ""} ${done ? "done" : !isUnlocked(c) ? "lock" : ""} ${sel ? "sel" : ""}" style="left:${x}px;top:${y}px" onclick="choose(${i})"><div class="flex"><svg viewBox="-21 -21 42 42"><path d="${glyph[i]}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/></svg>${c.id}<span class="state">${done ? (isGold(c) ? "★ Gold" : "✓ Bronze") : isUnlocked(c) ? (courseProgress(c).frac ? Math.round(courseProgress(c).frac * 100) + "%" : "Start →") : (preMet(c)?"Unlock":"Locked") + " · " + c.cost + " SP"}</span></div><strong>${names[i]}</strong></button>`;
  });
  for (let [x, y, s] of [
    [W * 0.025, H * 0.125, "01   CORE AI"],
    [W * 0.025, H * 0.875, "02   SYSTEMS"],
  ]) {
    paths += `<text x="${x}" y="${y}" font-family="monospace" font-size="12" letter-spacing="1" fill="#9699ab">${s}</text>`;
    for (let j = 0; j < 3; j++)
      paths += path(
        `M${x} ${y + 16 + j * 6}h${70 - j * 12}l10 10h${38 - j * 4}`,
        "#414450",
        1,
      );
  }
  const focused = [...tree.querySelectorAll(".skill")].indexOf(document.activeElement);
  tree.innerHTML = "<svg>" + paths + "</svg>" + buttons;
  if(focused>=0)tree.querySelectorAll(".skill")[focused]?.focus({preventScroll:true});
}
function board(i) {
  current = i;
  modal.close();
  let c = C[i],
    a = entries(i),
    done = a.filter(isDone).length,
    k = Math.max(
      0,
      a.findIndex((d) => !isDone(d)),
    );
  document.querySelector("main").classList.remove("only");
  hide.textContent = "Hide details";
  panel.innerHTML = `<div class="flex sub">${c.id} / ${i < 6 ? "Core AI" : "Systems"}<span class="auto availability">${courseState(c).toUpperCase()}</span></div><canvas aria-hidden="true"></canvas><h1>${c.short}</h1><p>${c.finalNote}</p>${isUnlocked(c) ? "" : preMet(c) ? `<button class="item iris" onclick="purchase()" ${canAfford(c) ? "" : "disabled"}>Unlock for ${c.cost} SP · ${spFree()} available</button>` : `<p class="requires">Requires ${c.pre.map((id) => '<a href="#c/' + id + '">' + esc(courseById(id).short) + "</a>").join(" + ")}</p>`}<button class="primary" onclick="lesson(${k})">${!isUnlocked(c) ? "Preview lesson" : done === a.length ? "Review course" : "Continue learning"} <span>→</span></button><h3>Course outline <small>${done} / ${a.length}</small></h3><div class="progress">${a.map((m, j) => '<i class="' + (isDone(m) ? "filled" : "") + '"></i>').join("")}</div>${a.map((m, j) => `<button class="line ${j === k && !isDone(m) ? "current" : ""}" onclick="lesson(${j})"><b class="${isDone(m) ? "mint" : ""}">${isDone(m) ? "✓" : m.id.startsWith("p") ? "◆" : "○"}</b>${m.title}<small class="auto">${progress(m).pct}% · ${m.hours} h</small></button>`).join("")}<h3>${"Reading list"}</h3>${a[
    k
  ].resources
    .slice(0, 3)
    .map(
      (r) =>
        `<a class="line" href="${r.url}" target="_blank" rel="noopener">${r.title}<span class="auto">↗</span></a>`,
    )
    .join("")}`;
  $("account").textContent = spFree() + " SP";
  $("stats").innerHTML =
    "Loss " + formatLoss(LOSS.totalLoss(), 4) + lossCurve();
  panel.insertAdjacentHTML(
    "beforeend",
    `<p>${c.final} · ${c.maps} · ${courseProgress(c).hours} h</p>`,
  );
  paint();
  draw();
  panel.scrollTop = 0;
}
const safe = esc;
function enter(m) {
  moduleData = m;
  const groups = stages(m);
  groups.push({ label: "Resources", items: resourceSteps(m) });
  steps = groups.flatMap((g) =>
    g.items.map((v, k) => ({
      ...v,
      k,
      field: g.kind,
      section: g.label,
      name:
        v.kind === "pre"
          ? (m.course==="101"?"Pre-math":"Prerequisites")
          : v.kind === "gate"
            ? g.label
            : labelOf(v),
    })),
  );
  study.hidden = false;
  crumb.textContent = C[current].short + " / " + m.title;
  workspace.classList.remove("wide");
  const next = nextStepOf(m);
  go(
    Math.max(
      0,
      steps.findIndex((v) => v.key === next?.key),
    ),
  );
}
function go(n) {
  const viaOutline=outlinePane.contains(document.activeElement);
  stopClockDisplay();
  const m = moduleData;
  step = n;
  const b = { done: steps.map((v) => isTicked(m.id, v.key)) };
  const extras = [
    "",
    "Imagine a batch of eight query–document pairs. For one query, its matching document is the positive and the other seven are candidates for negatives. InfoNCE assigns a score to each candidate and trains the model to put probability on the match.|What happens when two documents in the batch are equally relevant?|Treating one of them as a negative pushes a useful document away. Inspect the labels or use a loss that accepts multiple positives.",
    "A dual encoder embeds each document once. At query time it compares one new query vector against the index. A cross-encoder reads a query and a document together, so it can use fine-grained interactions, but each pair needs another forward pass.|How would you use both models on a million documents with a budget of 50 cross-encoder calls?|Retrieve 50 candidates with the dual encoder, then rerank those pairs. The reranker cannot recover a relevant document that never made the shortlist.",
    "When embeddings cluster around a common direction, unrelated examples can have high cosine similarity. Subtracting the training mean removes the shared offset. Whitening also rescales along principal directions to equalize variance.|Why might whitening hurt retrieval?|Directions with very small variance may be mostly noise. Amplifying them can obscure the useful directions. Compare held-out retrieval with and without regularization.",
    "Suppose three documents are relevant. One system places them at ranks 1, 2 and 8. Another places them at ranks 4, 5 and 8. Recall at five counts how many relevant documents made the first five results.|Which system wins on recall at five? What about nDCG at five with binary relevance?|Both score 2/3 recall. The first wins on nDCG because its relevant documents appear earlier.",
  ];
  const s = steps[n],
    count = steps.filter((_, i) => b.done[i]).length,
    demo = m.id === "m14" && s.field === "topics" && s.k === 0;
  outlinePane.innerHTML =
    `<div class="label">${isProject(m) ? "PROJECT" : "MODULE"} ${m.num} &nbsp; / &nbsp; ${m.hours} H</div><h2>${m.title}</h2><small>Module steps · ${count}/${keys(m).length} · loss ${eLoss(m)}</small><div class="pct"><div style="width:${progress(m).pct}%"></div></div>` +
    steps
      .map(
        (v, i) =>
          (v.section !== steps[i - 1]?.section
            ? "<h3>" + v.section + "</h3>"
            : "") +
          `<button ${i===n?'aria-current="step"':""} class="chapter ${i === n ? "chosen" : ""}" onclick="go(${i})"><span class="stepIcon ${b.done[i] ? "mint" : ""}">${b.done[i] ? "✓" : "○"}</span><span>${i===n?'<small class="now">Current</small>':""}${safe(v.name)}</span></button>`,
      )
      .join("");
  const active = outlinePane.querySelector(".chosen");
  if (
    active.offsetTop - outlinePane.scrollTop > outlinePane.clientHeight ||
    active.offsetTop < outlinePane.scrollTop
  )
    outlinePane.scrollTop = active.offsetTop - 160;
  paper.innerHTML = `<div><div class="label">${s.section.toUpperCase()} &nbsp; / &nbsp; Page ${n+1} of ${steps.length}</div><h1>${demo ? "What makes two vectors similar?" : safe(s.name)}</h1>${demo ? `<p>Imagine searching for a paper. One result points in almost the same direction as your query. Another is twice as long. Which one ranks higher?</p><div id="experiment"><div class="flex"><b>Vector explorer</b><button class="auto iris" onclick="angle.value=40;lengthB.value=1.5;plot()">Reset ↺</button></div><div id="diagram"></div><label>Angle <input id="angle" type="range" min="0" max="180" value="40" oninput="plot()"><output id="degrees"></output></label><br><label>Length <input id="lengthB" type="range" min=".2" max="2" step=".1" value="1.5" oninput="plot()"><output id="sizeB"></output></label></div><div class="prompt"><b>Predict before you move the slider</b><p>Keep the angle fixed. Move B from length 1 to 2. Which score stays constant, and why?</p><details><summary>Check your reasoning</summary>Cosine compares directions. Multiplying B by a positive constant cancels in the numerator and denominator. The dot product doubles. Euclidean distance depends on both length and angle.</details></div><h2>What normalization changes</h2><p>For unit vectors, the dot product equals cosine similarity. Squared Euclidean distance is 2 − 2 cos θ. All three give the same ranking when you sort distance from smallest to largest and similarity from largest to smallest.</p>` : `<p>${safe(s.text)}</p>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">Open resource ↗</a>` : ""}${m.id === "m14" && s.field === "topics" && extras[s.k] ? "<p>" + extras[s.k].split("|")[0] + '</p><div class="prompt"><b>Check your intuition</b><p>' + extras[s.k].split("|")[1] + "</p><details><summary>Check your reasoning</summary>" + extras[s.k].split("|")[2] + "</details></div>" : ""}${s.field === "reading" ? m.resources.map((r) => `<a class="reading" href="${r.url}" target="_blank" rel="noopener">${r.title}<span>↗</span></a>`).join("") : ""}${["coding", "written", "gate"].includes(s.kind) ? '<h3>Your work</h3><textarea aria-label="Your solution" id="answer" placeholder="Write your solution, paste code or link to your results…"></textarea><small id="answerStatus">Self-assessed · code runs in your own environment</small>' : ""}`}
<div class="flex actions"><button onclick="go(${n - 1})" ${n ? "" : "disabled"}>← Back</button><button class="auto iris" ${s.tickable ? "" : "hidden"} onclick="toggleDone()">${b.done[n] ? "✓ Completed · Undo" : "Mark complete"}</button><button class="primary" onclick="${n === steps.length - 1 ? "leave()" : "go(" + (n + 1) + ")"}">${n === steps.length - 1 ? "Skill tree" : "Next step"} →</button></div></div>`;
  if (["100","101"].includes(m.course) && !isProject(m)) mountAlgebra(paper,s,m.resources[0].url,m.id);
  if (["100","101"].includes(m.course) && !isProject(m) && s.kind === "gate") {
    const battle = document.createElement("button");
    battle.className = "iris";
    battle.textContent = "Try the timed boss battle · 5 min →";
    battle.onclick = () => refreshTraining.dashboard(m.id);
    paper.querySelector(".algebra").before(battle);
  }
  const resourcesOpen = book.querySelector(".references")?.open && book.dataset.module===m.id;
  book.dataset.module=m.id;
  book.innerHTML = `<div class="flex"><b>My notes</b><small class="auto" id="noteStatus">Local</small></div><p>${safe(s.name)}</p><textarea aria-label="Step notes" id="memo" placeholder="Explain it in your own words…"></textarea><details><summary>General notes</summary><textarea aria-label="General notes" id="general"></textarea></details><details class="references" ${resourcesOpen?"open":""}><summary>Resources & mastery</summary>${resourceSteps(
    m,
  )
    .map(
      (r, j) =>
        `<div class="line"><label class="hit"><input type="checkbox" aria-label="Studied ${esc(r.text)}" onchange="tickResource(${j},this.checked)" ${isTicked(m.id, r.key) ? "checked" : ""}></label><button onclick="go(${steps.findIndex((v) => v.key === r.key)})">${esc(r.text)}</button><a href="${esc(r.url)}" target="_blank" rel="noopener">↗</a></div>`,
    )
    .join("")}<h3>Mastery test</h3><p>${safe(m.gate)}</p></details>`;

  for (const [id, key] of [
    ["memo", noteKey(s)],
    ["general", "_"],
    ["answer", "answer:" + noteKey(s)],
  ]) {
    const el = $(id);
    if (!el) continue;
    el.value = noteOf(m.id, key);
    el.oninput = () => {
      setNote(m.id, key, el.value);
      $("noteStatus").textContent = "Updated";
    };
  }
  paper.scrollTop = book.scrollTop = study.scrollTop = 0;
  if (demo) plot();
  if(viaOutline)active.focus({preventScroll:true});
  if(innerWidth<=650)outlinePane.scrollTop=active.offsetTop-45;
}
function tickResource(j, on) {
  const top=study.scrollTop;
  const focused=document.activeElement===book.querySelectorAll(".hit input")[j];
  tick(resourceSteps(moduleData)[j], on);
  if(focused)book.querySelectorAll(".hit input")[j].focus({preventScroll:true});
  study.scrollTop=top;
}
function toggleDone() {
  const s = steps[step];
  if (s.tickable) tick(s, !isTicked(moduleData.id, s.key));
}
function tick(s, on) {
  const id = moduleData.id,
    previous = spFree(),
    y = paper.scrollTop,
    z = book.scrollTop;
  STORE.setChecked(id, s.key, on);
  refreshTraining();
  go(step);
  paper.scrollTop = y;
  book.scrollTop = z;
  if (previous !== spFree()) toast("Skill points available: " + spFree());
}
function plot() {
  const [angle, lengthB, degrees, sizeB, diagram] = [
    "angle",
    "lengthB",
    "degrees",
    "sizeB",
    "diagram",
  ].map($);
  const a = (+angle.value * Math.PI) / 180,
    l = +lengthB.value,
    x = 168 + 68 * l * Math.cos(a),
    y = 166 - 68 * l * Math.sin(a);
  degrees.textContent = angle.value + "°";
  sizeB.textContent = l.toFixed(1);
  diagram.innerHTML = `<svg viewBox="0 0 560 210"><defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="6" r=".9" fill="#45455b"/></pattern></defs><rect width="335" height="202" fill="url(#dots)"/><path d="M15 166H320M168 12V195" stroke="#525269"/><path d="M168 166L205 166A37 37 0 0 0 ${168 + 37 * Math.cos(a)} ${166 - 37 * Math.sin(a)}Z" fill="#9a91ff44" stroke="#9789fa"/><path d="M168 166H236" stroke="#76e5cb" stroke-width="3"/><circle cx="236" cy="166" r="5" fill="#76e5cb"/><text x="232" y="189" fill="#76e5cb">A</text><path d="M168 166L${x} ${y}" stroke="#b3a6ff" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="#b3a6ff"/><text x="${x + 5}" y="${y - 10}" fill="#beb6ff">B</text>${["Cosine similarity", "Dot product", "Euclidean distance"].map((v, i) => `<text x="363" y="${38 + i * 60}" fill="#acafc4" font-size="13">${v}</text><text x="363" y="${65 + i * 60}" fill="white" font-size="21" font-family="monospace">${[Math.cos(a), l * Math.cos(a), Math.sqrt(Math.max(0, 1 + l * l - 2 * l * Math.cos(a)))][i].toFixed(3)}</text>`).join("")}</svg>`;
}
function fail(msg) {
  document.getElementById("app").innerHTML =
    `<div class="fail"><h1>The study plan could not be loaded</h1><p>${esc(msg)}</p>
     <p class="muted">Your progress is untouched. Fix data.json and reload.</p></div>`;
}
async function boot() {
  STORE = createStore({
    storage: localStorage,
    root: ROOT,
    onError: () => toast("Could not save. Export a backup before closing."),
  });
  if (STORE.loadFailed)
    toast(
      "Saved progress could not be read; starting fresh. Do not export over your backup.",
    );
  let raw;
  try {
    const res = await fetch("data.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    raw = await res.json();
  } catch (e) {
    fail("data.json could not be loaded or is not valid JSON. " + e.message);
    return;
  }
  /* createCatalog throws with the human-readable problem rather than returning a
     half-built catalog, so a bad edit cannot paint half a page */
  try {
    CAT = createCatalog(raw);
  } catch (e) {
    fail(e.message);
    return;
  }
  DATA = CAT.raw;
  C = DATA.courses;
  const live = C.filter(published).length;
  $("releaseCount").textContent = `${live} courses live · ${C.length-live} coming soon`;
  ECON = createEconomy(CAT, STORE);
  LOSS = createLoss(CAT, STORE);
  STORE.reconcile(CAT);
  refreshTraining = training({
    show, modal, modules: () => CAT.modules,
    available: id => isUnlocked(courseOf(id)),
    mastered: m => isTicked(m.id,"mastery"),
    hours: () => hoursToReach(courseById("202")),
    win(id) {
      if (isTicked(id,"mastery")) return;
      STORE.setChecked(id,"mastery",true);
      if (!study.hidden && moduleData.id===id) go(step);
      else if (study.hidden) board(current);
    }
  });
  document.addEventListener("practicechange",refreshTraining);
  addEventListener("hashchange", render);
  render();
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("sw.js").catch(() => {});
}

function navigate(hash) {
  modal.close();
  if (location.hash === hash) render();
  else location.hash = hash;
}
function resume() {
  navigate(hrefCourse(currentCourse().id));
  requestAnimationFrame(()=> {
    const i=C.indexOf(currentCourse());
    if(innerWidth<=950) return tree.querySelectorAll(".skill")[i].scrollIntoView({block:"nearest",inline:"center",behavior:reduced.matches?"instant":"smooth"});
    const [a,b]=pos[i];
    jumpTo(stage.clientWidth/2-(a+.5)*tree.offsetWidth*scale/4,stage.clientHeight/2-(b+.5)*tree.offsetHeight*scale/4,scale,true);
  });
}
function choose(i) {
  if(!published(C[i])) return;
  navigate(hrefCourse(C[i].id));
  if (innerWidth < 951) requestAnimationFrame(() => panel.scrollIntoView());
}
function lesson(i) {
  navigate(hrefEntry(C[current].id, entries(current)[i].id));
}
function leave() {
  navigate(hrefCourse(C[current].id));
}
function render() {
  refreshTraining();
  stopClockDisplay();
  if(openEntry())interrupt();
  drag = null;
  modal.close();
  const requested = courseById(route().course);
  const c = published(requested) ? requested : currentCourse();
  if(requested && requested !== c){
    history.replaceState(null,"",hrefCourse(c.id));
    toast(requested.short + " · Coming soon");
  }
  current = C.indexOf(c);
  const d = openEntry();
  document.title = (d?.title || c.short) + " · " + APP;
  document.querySelector("main").hidden = !!d;
  document.querySelector("#app>header").hidden = !!d;
  if (d) {
    enter(d);
    return;
  }
  study.hidden = true;
  board(current);
}
function purchase() {
  const c = C[current];
  if (
    confirm("Spend " + c.cost + " SP to unlock " + c.title + "?") &&
    unlockCourse(c.id)
  )
    render();
}
function settings() {
  show(`<h2>Progress & settings</h2><p>${spFree()} SP available · ${spEarned()} earned · ${ECON.spSpent()} spent</p>
 <p>Complete a module for 1 SP or a project for 2 SP. Finish a course’s modules for bronze and its projects for gold. Project-only courses require all projects.</p>
 <label>Goal <select id="goal">${C.map((c) => `<option value="${c.id}" ${goalCourse() === c ? "selected" : ""}>${esc(c.title)}${published(c)?"":" · Coming soon"}</option>`).join("")}</select></label>
 <p>${hoursToReach(goalCourse())} estimated hours to goal · ${finalsEarned().length} courses mastered · ${badgesEarned().length} project badges</p>
 <button class="item" id="export">Export progress ↗</button><label class="item" style="display:block">Restore backup<input id="restore" type="file" accept=".json"></label>
 <button class="item" id="install" ${promptInstall ? "" : "hidden"}>Install app</button>`);
  $("goal").onchange = (e) => {
    STORE.setGoal(e.target.value);
    settings();
  };
  $("install").onclick = () => {
    promptInstall?.prompt();
    promptInstall = null;
    modal.close();
  };
  $("export").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(STORE.state)], { type: "application/json" }),
    );
    a.download = "descent-into-ai-progress.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("restore").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const x = migrate(JSON.parse(await file.text()), ROOT);
      if (!validState(x)) throw Error();
      if (confirm("Replace existing notes and progress with this backup?")) {
        STORE.replace(x);
        STORE.reconcile(CAT);
        render();
        toast("Backup restored");
      }
    } catch {
      alert("Invalid backup. Please select a Descent into AI export.");
    }
  };
}
let promptInstall;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptInstall = e;
});
function browse() {
  show(
    '<h2>Search</h2><input id="query" placeholder="Course, module or project"><div id="results"></div>',
  );
  const input = $("query");
  input.oninput = () => {
    const q = input.value.trim().toLowerCase();
    $("results").innerHTML =
      [...C, ...all()]
        .filter((d) =>
          [d.id, d.title, d.description, ...(d.topics || [])]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
        .map(
          (d) => !published(courseOf(d.id) || d)
            ? `<div class="item upcomingResult" aria-disabled="true">${esc(d.id)} · ${esc(d.title)} <small>Coming soon</small></div>`
            : `<a class="item" style="display:block" href="${courseOf(d.id) ? hrefEntry(courseOf(d.id).id, d.id) : hrefCourse(d.id)}">${esc(d.id)} · ${esc(d.title)}</a>`,
        )
        .join("") || "No matches";
  };
  $("results").onclick = e => { if(e.target.closest("a")) modal.close(); };
  input.onkeydown = (e) => {
    if (e.key === "Enter") $("results").querySelector("a")?.click();
  };
  input.oninput();
  input.focus();
}
addEventListener("keydown", (e) => {
  if (!DATA || modal.open) return;
  if (
    ((e.ctrlKey || e.metaKey) && e.key === "k") ||
    (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))
  ) {
    e.preventDefault();
    browse();
  }
  if (e.key === "Escape" && !study.hidden) {
    if (workspace.classList.contains("wide"))
      workspace.classList.remove("wide");
    else leave();
  }
});
let x = 0,
  y = 0,
  scale = 1,
  drag,
  frame = 0;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let tween=0, destination;
function interrupt(){
  cancelAnimationFrame(tween);
  tween=0;
  destination=null;
}
function jumpTo(tx,ty,z,animate){
  interrupt();
  const a=x,b=y,c=scale,start=performance.now();
  destination=[tx,ty,z];
  function tick(t){
    const u=animate&&!reduced.matches?clamp((t-start)/210,0,1):1;
    const f=1-(1-u)**3;
    x=a+(tx-a)*f; y=b+(ty-b)*f; scale=c+(z-c)*f;
    applyCamera();
    if(u<1)tween=requestAnimationFrame(tick);
    else interrupt();
  }
  if(animate&&!reduced.matches)tween=requestAnimationFrame(tick);
  else tick(start);
}
reduced.addEventListener("change",()=>{if(destination && reduced.matches)jumpTo(...destination,false)});
function move() {
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0;
      applyCamera();
    });
}
function applyCamera(){
      const w = stage.clientWidth,
        h = stage.clientHeight;
      x = clamp(
        x,
        Math.min(0, w - tree.offsetWidth * scale) - w * 0.32,
        Math.max(0, w - tree.offsetWidth * scale) + w * 0.32,
      );
      y = clamp(
        y,
        Math.min(0, h - tree.offsetHeight * scale) - h * 0.32,
        Math.max(0, h - tree.offsetHeight * scale) + h * 0.32,
      );
      tree.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
}
function zoom(factor, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) {
  interrupt();
  const next = clamp(scale * factor, 0.65, 2.4);
  x = cx - ((cx - x) * next) / scale;
  y = cy - ((cy - y) * next) / scale;
  scale = next;
  move();
}
function fit(animate=true) {
  const w=stage.clientWidth,h=stage.clientHeight,W=tree.offsetWidth,H=tree.offsetHeight;
  if(!w||!h)return;
  const z=Math.min(1,w/W,h/H);
  jumpTo((w-W*z)/2,(h-H*z)/2,z,animate);
}
stage.onwheel = (e) => {
  if (innerWidth <= 950) return;
  e.preventDefault();
  const r = stage.getBoundingClientRect();
  zoom(Math.exp(-e.deltaY * 0.0014), e.clientX - r.left, e.clientY - r.top);
};
const touches=new Map();
function pinch(){
  const [a,b]=touches.values();
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
}
stage.onpointerdown = (e) => {
  if(innerWidth>950 && e.pointerType==="touch"){
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touches.size>1){drag={active:false,moved:true};interrupt();return;}
  }
  interrupt();
  if (innerWidth > 950 && e.button === 0)
    drag = { active: true, a: e.clientX, b: e.clientY, x, y };
};
addEventListener("pointermove", (e) => {
  if(touches.has(e.pointerId)){
    const was=touches.size===2?pinch():null;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(was){
      const now=pinch(),rect=stage.getBoundingClientRect();
      x+=now.x-was.x; y+=now.y-was.y;
      zoom(now.d/Math.max(1,was.d),now.x-rect.left,now.y-rect.top);
      return;
    }
  }
  if (!drag || !drag.active) return;
  const dx = e.clientX - drag.a,
    dy = e.clientY - drag.b;
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  drag.moved = true;
  x = drag.x + dx;
  y = drag.y + dy;
  move();
});
stage.addEventListener(
  "click",
  (e) => {
    if (drag?.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true,
);
addEventListener("pointerup", (e) => {
  touches.delete(e.pointerId);
  const last = drag;
  if (last) last.active = false;
  setTimeout(() => {
    if (last === drag) drag = null;
  }, 0);
});
for (const name of ["blur", "pointercancel"])
  addEventListener(name, () => {drag=null;touches.clear()});
new ResizeObserver(() => {
  if (C && stage.clientWidth) {
    paint();
    draw();
    fit(false);
  }
}).observe(stage);
Object.assign(window, {
  settings,
  browse,
  choose,
  resume,
  lesson,
  go,
  leave,
  zoom,
  fit,
  togglePanel,
  toggleDone,
  plot,
  purchase,
  tickResource,
});
boot();

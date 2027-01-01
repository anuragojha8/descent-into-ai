import { courses } from "./mathLessons.76b32c4f3b.js";
import { day, dateString, schedule, names, challenge } from "../core/recall.4179af3a47.js";
import { lessons } from "./algebra.e75a6757b4.js";
const prefix = "descent.recall.";
const get = (id) => JSON.parse(localStorage.getItem(prefix + id) || "null");
const put = (id, v) => localStorage.setItem(prefix + id, JSON.stringify(v));
const target = () => get("date") || "2027-11-01";
const remaining = () => Date.parse(target()) / 86400000 - day();
export function training({
  show,
  modal,
  modules,
  mastered,
  hours,
  win,
  available,
}) {
  const items = () => {
    const list = [];
    function add(id, title, q, answer) {
      let state = get(id);
      if (!state) put(id, (state = schedule(null, true)));
      list.push({ id, title, q, answer, ...state });
    }
    for (const [mid, rows] of Object.entries({ m1: lessons, ...courses }))
      rows.flat().forEach(([title, , , , , , , q, , answer], i) => {
        if (localStorage.getItem("descent." + mid + ".practice." + i) === "1")
          add((mid === "m1" ? "" : mid + ".") + "lesson" + i, title, q, answer);
      });
    for (const m of modules())
      if (mastered(m))
        add(
          m.id,
          m.title,
          m.gate,
          "Check your reasoning against your saved work. Could you reproduce every step without notes?",
        );
    return list.sort((a, b) => a.due - b.due);
  };
  function refresh() {
    const n = items().filter((x) => x.due <= day()).length;
    const d = remaining();
    document.querySelectorAll(".training").forEach((btn) => {
      btn.textContent =
        "CS224R · " +
        (d > 0 ? d + "d" : d === 0 ? "Today" : "Past target") +
        " / " +
        (n ? n + " due" : "Review");
      btn.classList.toggle("due", n > 0);
      btn.title = "Study pace, reviews and boss battles";
      btn.onclick = dashboard;
    });
  }
  let id = "m1";
  const slot = (k) => (id === "m1" ? k : id + "." + k);
  function dashboard(selected) {
    if (typeof selected === "string" && names[selected]) id = selected;
    const all = items(),
      due = all.filter((x) => x.due <= day()),
      d = remaining(),
      h = hours();
    const last = get(slot("last")),
      active = get(slot("active"));
    show(`<section class="quest"><small>CS224R · DEEP REINFORCEMENT LEARNING</small><h2>${d > 0 ? d + " days to go" : d === 0 ? "Today’s the day" : "Target date passed"}</h2>
<label>Target date <input type="date" value="${target()}"></label>
<p>${h} estimated hours left on the course 202 path${d > 0 ? " · " + ((7 * h) / d).toFixed(1) + " h/week" : ""}</p>
<h3>Recall · ${due.length} due / ${all.length} tracked</h3>
<p>${due.length ? "Try the oldest question first." : all.length ? "Next review on " + dateString(all[0].due) + "." : "Solve a lesson unaided or complete a module mastery check to start."}</p>
${due.map((v, i) => `<button class="item" data-review="${i}">${v.title} · ${day() === v.due ? "today" : day() - v.due + "d overdue"} →</button>`).join("")}
<details><summary>How does recall work?</summary><p>Review after 1, 3, 7, 14 and then every 30 days. Miss one and it comes back tomorrow. This schedule estimates when to practice. Your SP and unlocked courses are safe.</p></details>
<h3>Boss battle</h3><select aria-label="Choose a boss">${Object.entries(names)
      .map(
        ([m, n]) =>
          `<option value="${m}" ${m === id ? "selected" : ""}>${n}${available(m) ? "" : " · locked"}${get(m === "m1" ? "active" : m + ".active") ? " · active" : ""}</option>`,
      )
      .join(
        "",
      )}</select><p>Four questions. Five minutes. No notes. A perfect run checks off mastery. Finish the whole module for 1 SP. Rematches earn no extra SP.</p>
${last ? `<p>Last run · ${last.score}/4${last.timeout ? " · time expired" : ""}</p>` : ""}
<button class="primary" id="fight" ${available(id) ? "" : "disabled"}>${!available(id) ? "Unlock course first" : active ? "Resume battle" : last ? "Rematch" : "Start battle"} →</button></section>`);
    modal.querySelector("input").onchange = (e) => {
      if (e.target.value) {
        put("date", e.target.value);
        refresh();
        dashboard();
      }
    };
    modal
      .querySelectorAll("[data-review]")
      .forEach((b) => (b.onclick = () => review(due[b.dataset.review])));
    modal.querySelector("select").onchange = (e) => dashboard(e.target.value);
    modal.querySelector("#fight").onclick = fight;
  }
  function review(x) {
    show(
      `<section class="quest"><small>CLOSED BOOK</small><h2>${x.title}</h2><p>${x.q}</p><textarea placeholder="Try it here or on paper" aria-label="Recall attempt"></textarea><details><summary>Check your answer</summary><p>${x.answer}</p><button class="item">Missed it · tomorrow</button><button class="item">Got it · next review ${dateString(schedule(x, true).due)}</button></details></section>`,
    );
    modal.querySelectorAll(".quest button").forEach(
      (b, j) =>
        (b.onclick = () => {
          put(x.id, schedule(x, !!j));
          refresh();
          dashboard();
        }),
    );
  }
  function fight() {
    if (!available(id)) return;
    const rand = () => 1 + Math.floor(Math.random() * 8);
    const run = get(slot("active")) || {
      args: [rand(), rand(), rand(), 10 * rand()],
      end: Date.now() + 300000,
      answers: [],
    };
    put(slot("active"), run);
    const [title, context, qs] = challenge(id, run.args);
    show(
      `<section class="quest"><small>${names[id]} · <span id="left"></span></small><h2>${title}</h2><p>${context}</p><form>${qs.map(([q], i) => `<label>${q}<input type="number" required step="any" value="${run.answers[i] ?? ""}"></label>`).join("")}<button class="primary">Submit answers →</button></form><p>The clock keeps running if you close this window.</p></section>`,
    );
    const form = modal.querySelector("form"),
      inputs = [...form.querySelectorAll("input")];
    form.oninput = () => {
      run.answers = inputs.map((el) => el.value);
      put(slot("active"), run);
    };
    function finish() {
      clearInterval(timer);
      const timeout = Date.now() >= run.end;
      const correct = qs.map(
        ([, v], i) => inputs[i].value !== "" && inputs[i].valueAsNumber === v,
      );
      const score = correct.filter(Boolean).length;
      put(slot("active"), null);
      put(slot("last"), { score, timeout });
      const passed = !timeout && score === 4;
      if (passed) {
        win(id);
        const previous = get(id);
        if (!previous || previous.due <= day())
          put(id, schedule(previous, true));
      }
      refresh();
      show(
        `<section class="quest"><h2>${timeout ? "Time’s up" : passed ? "Boss defeated" : "Another round?"} · ${score}/4</h2><p>${passed ? "Mastery checked. Your next module review is on " + dateString(get(id).due) + "." : "Mastery unchanged. Try a fresh set of numbers."}</p>${qs.map(([, v, why], i) => `<p><b>${correct[i] ? "✓" : "×"} Question ${i + 1} · ${v}</b><br>${why}</p>`).join("")}<button class="primary">Back to training</button></section>`,
      );
      modal.querySelector(".quest button").onclick = dashboard;
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      finish();
    };
    function update() {
      if (!modal.open || !form.isConnected) {
        clearInterval(timer);
        return;
      }
      const t = Math.ceil((run.end - Date.now()) / 1000);
      if (t <= 0) return finish();
      modal.querySelector("#left").textContent =
        Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
    }
    const timer = setInterval(update, 500);
    update();
  }
  addEventListener("focus", refresh);
  setInterval(refresh, 60000);
  refresh.dashboard = dashboard;
  return refresh;
}

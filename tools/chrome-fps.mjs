import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
const dir = mkdtempSync("/private/tmp/descentfps-");
const chrome = spawn(
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  [
    "--remote-debugging-pipe",
    "--disable-backgrounding-occluded-windows",
    "--user-data-dir=" + dir,
    "--no-first-run",
    "--no-default-browser-check",
    "--window-size=1400,900",
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
);
let id = 0,
  buf = "",
  sessionId;
const calls = new Map(),
  wait = (t) => new Promise((r) => setTimeout(r, t));
chrome.stdio[4].setEncoding("utf8").on("data", (data) => {
  buf += data;
  let lines = buf.split("\0");
  buf = lines.pop();
  for (const l of lines) {
    const o = JSON.parse(l);
    calls.get(o.id)?.(o);
    calls.delete(o.id);
  }
});
function send(method, params = {}) {
  return new Promise((res, rej) => {
    calls.set(++id, (o) =>
      o.error ? rej(Error(JSON.stringify(o.error))) : res(o.result),
    );
    chrome.stdio[3].write(
      JSON.stringify({ id, method, params, sessionId }) + "\0",
    );
  });
}
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception.description);
  return r.result.value;
};

setTimeout(() => {
  chrome.kill();
  process.exit(2);
}, 115000).unref();
try {
  console.log((await send("Browser.getVersion")).product);
  let page = (await send("Target.getTargets")).targetInfos.find(
    (t) => t.type === "page",
  );
  sessionId = (
    await send("Target.attachToTarget", {
      targetId: page.targetId,
      flatten: true,
    })
  ).sessionId;
  await send("Page.bringToFront");
  await send("Page.navigate", { url: "http://localhost:8934/" });
  await wait(2200);
  console.log(
    await ev(
      '[document.title,innerWidth,innerHeight,devicePixelRatio,document.visibilityState,document.querySelectorAll(".skill").length,matchMedia("(prefers-reduced-motion: reduce)").matches]',
    ),
  );

  await ev(
    `window.life=[];window.slow=[];document.addEventListener('visibilitychange',()=>life.push([performance.now(),document.visibilityState]));new PerformanceObserver(l=>slow.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});window.samples=[];window.svgMap=document.querySelector('.tree');requestAnimationFrame(function measure(t){samples.push([t,svgMap.style.transform,document.hidden]);requestAnimationFrame(measure)})`,
  );
  let all = {};
  async function record(name, action) {
    await ev(
      "life=[];slow=[];samples=[];window.startT=performance.now();void 0",
    );
    await action();
    let a = await ev("samples");
    console.log(
      name,
      await ev(
        "[document.visibilityState,document.hasFocus(),life,slow,Math.round((samples[0]?.[0]??performance.now())-startT),Math.round(performance.now()-(samples.at(-1)?.[0]??startT))]",
      ),
    );
    if (
      !a.length ||
      a.some((r) => r[2]) ||
      (await ev(
        "life.length||document.hidden||document.body.dataset.benchError",
      ))
    )
      throw Error(
        "Invalid sample: hidden page, missing callbacks or page error",
      );
    console.log(
      "callbacks",
      a.length,
      "changes",
      new Set(a.map((r) => r[1])).size,
      "max gap",
      Math.max(...a.slice(1).map(([t], i) => t - a[i][0])).toFixed(1),
    );
    let d = a
      .slice(1)
      .flatMap(([t, v], i) =>
        !["pan", "zoom"].includes(name) || v !== a[i][1] ? [t - a[i][0]] : [],
      );
    if (name === "pan" || name === "zoom") {
      if (!d.length) throw Error("Camera did not move");
      // Input arrives at ~100 Hz, so include display frames between input events.
      d = a
        .slice(1)
        .filter(([t]) => t - a[0][0] <= 2100)
        .map(([t], i) => t - a[i][0]);
    }
    if (!d.length) throw Error("No motion samples for " + name);
    all[name] ??= [];
    all[name].push(...d);
    console.log(
      name,
      d.length,
      Math.round((1000 * d.length) / d.reduce((s, t) => s + t, 0)),
      await ev(
        "[location.hash,document.title,document.body.dataset.benchError]",
      ),
    );
  }
  await ev("window.onerror=(msg)=>document.body.dataset.benchError=msg");
  await record("baseline", () => wait(1500));
  for (let i = 0; i < 2; i++) {
    await ev(`window.stageEl=document.querySelector('#astage');window.moveMap=(kind)=>{let start=performance.now(),x=470,y=200;function emit(type,dx=0,deltaY=0){stageEl.dispatchEvent(new (type==='wheel'?WheelEvent:PointerEvent)(type,{clientX:x+dx,clientY:y,buttons:1,deltaY,bubbles:true,cancelable:true}))}
if(kind==='pan')emit('pointerdown')
function drive(){let t=Math.min(1,(performance.now()-start)/2100);if(kind==='pan')emit('pointermove',165*Math.sin(t*6.28));else emit('wheel',0,t<.5?-10:10);if(t<1)setTimeout(drive,10);else if(kind==='pan')emit('pointerup',10)}
drive()};void 0`);
    for (let kind of ["pan", "zoom"])
      await record(kind, async () => {
        await ev('moveMap("' + kind + '")');
        await wait(2500);
      });
    await ev('document.querySelector("#fit").click()');
    await wait(800);
    for (let course of ["100", "101", "100", "101", "100"]) {
      await record(course === "100" ? "enter" : "courses", async () => {
        await ev('location.hash="#c/' + course + '"');
        await wait(1200);
        if (
          !(await ev(
            'document.querySelector(".skill.sel")?.textContent.includes(' +
              course +
              ")",
          ))
        )
          throw Error("Wrong selection");
      });
    }
    await ev('location.hash="#map"');
    await wait(900);
  }
  await send("Page.navigate", { url: "about:blank" });
  await wait(400);
  await ev(
    "window.times=[];requestAnimationFrame(function tick(t){times.push(t);requestAnimationFrame(tick)})",
  );
  await wait(2000);
  console.log(
    "Blank page FPS",
    await ev("1000*(times.length-1)/(times.at(-1)-times[0])"),
  );
  for (let [k, d] of Object.entries(all)) {
    d.sort((a, b) => a - b);
    console.log(k, {
      n: d.length,
      fps: (1000 * d.length) / d.reduce((a, b) => a + b, 0),
      median: d[Math.floor(d.length * 0.5)],
      p95: d[Math.floor(d.length * 0.95)],
      worst: d.at(-1),
      over25: d.filter((t) => t > 25.1).length,
      over50: d.filter((t) => t > 50.1).length,
    });
  }
} finally {
  chrome.kill();
  await new Promise((resolve) => chrome.once("exit", resolve));
  const { rmSync } = await import("node:fs");
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}

import assert from "node:assert/strict";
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

  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source:
      "window.errors=[];window.onerror=m=>errors.push(m);window.onunhandledrejection=e=>errors.push(String(e.reason));window.confirm=()=>true",
  });
  await send("Page.navigate", { url: "http://localhost:8934/#c/101" });
  await wait(1100);
  const key = async (key) => {
    for (let type of ["keyDown", "keyUp"])
      await send("Input.dispatchKeyEvent", {
        type,
        key,
        code: key,
        text: type === "keyDown" ? "\r" : "",
        windowsVirtualKeyCode: key === "Enter" ? 13 : 9,
      });
  };
  const resize = async (width, height) => {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      mobile: false,
      deviceScaleFactor: 1,
    });
    await wait(300);
  };
  await ev(
    'window.t=document.querySelector(".tree");window.q=s=>document.querySelector(s);window.cam=()=>t.style.transform;window.anchor=()=>{let b=t.getBoundingClientRect();return [(320-b.x)/b.width,(260-b.y)/b.height]};void 0',
  );
  const wheel = async (deltaY) => {
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 320,
      y: 260,
      deltaX: 0,
      deltaY,
    });
    await wait(65);
  };
  const anchor = await ev("anchor()");
  await wheel(-210);
  assert.ok(
    (await ev("anchor()")).every((v, i) => Math.abs(v - anchor[i]) < 1e-5),
    "wheel zoom must preserve anchor",
  );
  console.log("fit", await ev("fit();cam()"));
  await wait(65);
  console.log("moving", await ev("cam()"));
  await wheel(-80);
  const paused = await ev("cam()");
  await wait(250);
  assert.equal(await ev("cam()"), paused, "wheel must interrupt Fit");
  await ev("fit()");
  await wait(300);
  console.log("rest", await ev("cam()"));
  await send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    x: 480,
    y: 260,
    button: "left",
    buttons: 1,
    clickCount: 1,
  });
  await send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: 540,
    y: 290,
    button: "left",
    buttons: 1,
  });
  await send("Input.dispatchMouseEvent", {
    type: "mouseReleased",
    x: 540,
    y: 290,
    button: "left",
    buttons: 0,
    clickCount: 1,
  });
  await wait(60);
  assert.match(await ev("cam()"), /60px, 30px/);
  await send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 2,
  });
  for (const [type, d] of [
    ["touchStart", 50],
    ["touchMove", 80],
    ["touchEnd", 0],
  ]) {
    await send("Input.dispatchTouchEvent", {
      type,
      touchPoints: d
        ? [
            { id: 1, x: 350 - d, y: 280 },
            { id: 2, x: 350 + d, y: 280 },
          ]
        : [],
    });
    await wait(70);
  }
  assert.match(await ev("cam()"), /scale\(1\.6\)/);
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await ev("resume()");
  await wait(340);
  console.log("current", await ev("[location.hash,cam()]"));
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await wait(60);
  assert.match(await ev("fit();cam()"), /scale\(1\)/);
  await ev('q(".skill:not(.sel):enabled").focus()');
  await key("Enter");
  await wait(250);
  assert.deepEqual(
    await ev('[location.hash,document.activeElement.matches(".skill.sel")]'),
    ["#c/101", true],
  );
  await ev('location.hash="#c/100/m1"');
  await wait(350);
  console.log(
    await ev(
      'q(".references summary").focus();[q(".references").open,q(".segments").innerHTML.length]',
    ),
  );
  await key("Enter");
  await wait(100);
  assert.ok(await ev('q(".references").open'));
  console.log("hit", await ev('q(".hit").getBoundingClientRect().toJSON()'));
  await ev('q(".hit").click()');
  console.log(
    "checked",
    await ev(
      '[q(".references").open,q(".hit input").checked,document.activeElement===q(".hit input"),errors]',
    ),
  );
  assert.ok(await ev('q(".hit input").checked && q(".references").open'));
  await resize(390, 844);
  assert.ok(await ev("paper.clientWidth===paper.scrollWidth"));
  console.log(
    "mobile",
    await ev(
      '["#study","#paper","#outlinePane","#book"].map(s=>[s,q(s).clientWidth,q(s).scrollWidth])',
    ),
  );
  await ev('q(".pace .jump").click()');
  console.log("jump", await ev('q(".lesson").getBoundingClientRect().top'));
  await ev("leave()");
  await wait(300);
  assert.deepEqual(await ev("[document.body.scrollWidth,innerWidth,errors]"), [
    390,
    390,
    [],
  ]);
  console.log("Chrome interaction checks passed");
} finally {
  chrome.kill();
  await new Promise((resolve) => chrome.once("exit", resolve));
  const { rmSync } = await import("node:fs");
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}

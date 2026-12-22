/* One-shot effects, driven by the app's existing frame loop rather than a second one.
   Pure: it calls back with 0..1 and never touches the DOM itself. */

export function createTimeline() {
  const live = new Set();
  return {
    get size() { return live.size; },

    /* `end` runs once on natural completion; cancel() drops the effect without it */
    add({ delay = 0, duration, update, end }) {
      const fx = { t0: null, delay, duration, update, end };
      live.add(fx);
      return { cancel: () => live.delete(fx) };
    },

    /* returns true while anything is still running, so the loop knows not to idle */
    step(now) {
      for (const fx of [...live]) {
        if (!live.has(fx)) continue;                    // cancelled by an earlier callback
        if (fx.t0 === null) fx.t0 = now;
        const p = (now - fx.t0 - fx.delay) / fx.duration;
        if (p < 0) continue;
        if (fx.update) fx.update(Math.min(1, p));
        if (p >= 1 && live.delete(fx) && fx.end) fx.end();
      }
      return live.size > 0;
    }
  };
}

export const easeOut = p => 1 - Math.pow(1 - p, 3);

/* Diffusion moves in discrete steps, not a smooth slide: this is a staircase whose
   treads are eased, so each step is visible as a step. Returns how resolved it is. */
export function denoiseSchedule(p, steps = 12) {
  if (p >= 1) return { step: steps, resolved: 1 };
  const x = Math.max(0, p) * steps, i = Math.floor(x);
  return { step: i + 1, resolved: (i + easeOut(x - i)) / steps };
}

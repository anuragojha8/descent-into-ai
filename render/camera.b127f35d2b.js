/* Camera — a viewBox that eases toward a target.

   Pure math: it never reads the DOM, it is handed the stage rectangle when it needs
   one. The rAF loop lives in the app and calls step(); the camera only knows where it
   is and where it is going. */

import { lerp, clamp, ease } from './math.a7cdc62552.js';

export const ZOOM_MIN = 520, ZOOM_MAX = 9000;

export function createCamera({ view, min = ZOOM_MIN, max = ZOOM_MAX, easing = 0.0015 } = {}) {
  let cam = { ...(view || { x: 0, y: 0, w: 1600, h: 800 }) };
  let target = { ...cam };

  return {
    get view() { return cam; },
    get target() { return target; },

    /* jump with no animation — for the first frame, where easing from nowhere
       would look like the map flying in from a corner */
    reset(v) { cam = { ...v }; target = { ...v }; },
    aim(v) { target = { ...v }; },

    /* returns true while still moving, so a caller could idle the loop */
    step(dt, { reduced = false } = {}) {
      const t = reduced ? 1 : ease(dt, easing);
      cam = {
        x: lerp(cam.x, target.x, t), y: lerp(cam.y, target.y, t),
        w: lerp(cam.w, target.w, t), h: lerp(cam.h, target.h, t)
      };
      // Opposing pan and zoom deltas can cancel in a sum.
      if (Math.max(...['x','y','w','h'].map(k => Math.abs(cam[k]-target[k]))) > 0.05) return true;
      cam = { ...target };
      return false;
    },

    viewBox(precision = 1) {
      const n = v => v.toFixed(precision);
      return `${n(cam.x)} ${n(cam.y)} ${n(cam.w)} ${n(cam.h)}`;
    },

    /* drag: move the target by a pixel delta, converted through the current scale */
    panBy(dxPx, dyPx, rect, from) {
      const base = from || target;
      target = {
        ...target,
        x: base.x - dxPx * (cam.w / rect.width),
        y: base.y - dyPx * (cam.h / rect.height)
      };
    },

    /* wheel: zoom about the pointer, so the point under the cursor stays put */
    zoomAt(px, py, factor, rect) {
      const nw = clamp(target.w * factor, min, max);
      const scale = nw / target.w;
      const mx = target.x + (px / rect.width) * target.w;
      const my = target.y + (py / rect.height) * target.h;
      target = {
        x: mx - (mx - target.x) * scale,
        y: my - (my - target.y) * scale,
        w: nw, h: nw * (rect.height / rect.width)
      };
    },

    /* frame a box of content at a given height, never narrower than `minWidth` */
    frame({ x, y }, { height, aspect, minWidth = 1260, offsetY = 0 }) {
      const w = Math.max(height * aspect, minWidth);
      target = { x: x - w / 2, y: y - height / 2 + offsetY, w, h: height };
      return target;
    }
  };
}

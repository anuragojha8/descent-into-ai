/* Small numeric helpers shared by the camera and the layouts. No DOM. */

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/* Frame-rate-independent easing. `k` is the fraction of the remaining distance still
   left after one second, so the motion looks the same at 60fps and at 144fps — which
   a plain `t * 0.1` per frame does not. */
export const ease = (dt, k) => 1 - Math.pow(k, dt);

/* A seeded PRNG, so the starfield is in the same place on every load. Park–Miller:
   small, no dependencies, and good enough for scattering dots. */
export function seededRandom(seed = 42) {
  let s = seed;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}

/* A point on an ellipse, which is how every radial layout here is built: the map is
   wider than it is tall because laptops are, and a circle would letterbox. */
export const onEllipse = (cx, cy, rx, ry, angle) =>
  ({ x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) });

export const DEG = Math.PI / 180;

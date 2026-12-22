/* The two DOM helpers everything else in render/ is built from. */

export const SVG_NS = 'http://www.w3.org/2000/svg';

export function el(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const k in attrs) if (attrs[k] != null) node.setAttribute(k, attrs[k]);
  return node;
}

/* Guarded attribute write: skips the DOM entirely when the value has not changed.
   This is not micro-optimising. Writing an identical value to a filter primitive
   still invalidates its region, and WebKit answers by re-running the noise on the
   CPU — which is exactly why the map was smooth in Chrome and not in Safari. The
   springs settle, the values stop changing, and the writes stop with them. */
export function setA(node, name, value) {
  const cache = node.__a || (node.__a = {});
  if (cache[name] === value) return false;
  cache[name] = value;
  if (value == null) node.removeAttribute(name); else node.setAttribute(name, value);
  return true;
}

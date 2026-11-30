// @ts-check

/** @param {string} id */
export const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** Escape text for use inside HTML. @param {unknown} s */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

/** Read a CSS custom property from :root. @param {string} name */
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** @param {() => void} fn @param {number} ms */
export function debounce(fn, ms) {
  /** @type {number|undefined} */ let t;
  return () => { clearTimeout(t); t = setTimeout(fn, ms); };
}

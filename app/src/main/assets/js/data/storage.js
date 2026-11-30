// @ts-check
// JSON wrapper around localStorage; failures (private mode, quota) are ignored.

/** @template T @param {string} key @param {T} fallback @returns {T} */
export function load(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) ?? "null"); return v ?? fallback; } catch { return fallback; }
}

/** @param {string} key @param {unknown} value */
export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

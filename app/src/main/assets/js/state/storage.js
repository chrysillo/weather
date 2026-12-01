// @ts-check
// JSON wrapper around a Storage (localStorage by default); failures (private mode, quota) are ignored.

/** @typedef {Pick<Storage, "getItem"|"setItem"> & Partial<Pick<Storage, "removeItem"|"key"|"length">>} KeyValueStore */

/** localStorage, or null where it isn't available (tests, locked-down WebViews). @returns {KeyValueStore|null} */
const defaultStore = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/**
 * Read a JSON value. Falls back when missing, unreadable, or when `valid` rejects it.
 * @template T @param {string} key @param {T} fallback @param {(v: unknown) => boolean} [valid] @param {KeyValueStore|null} [store]
 * @returns {T}
 */
export function load(key, fallback, valid = () => true, store = defaultStore()) {
  try {
    const v = JSON.parse(store?.getItem(key) ?? "null");
    return v != null && valid(v) ? v : fallback;
  } catch { return fallback; }
}

/** @param {string} key @param {unknown} value @param {KeyValueStore|null} [store] */
export function save(key, value, store = defaultStore()) {
  try { store?.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

/** Every key in the store; empty when it can't list them. @param {KeyValueStore|null} [store] @returns {string[]} */
export function keys(store = defaultStore()) {
  try {
    const n = store?.length ?? 0;
    return Array.from({ length: n }, (_, i) => store?.key?.(i)).filter((k) => typeof k === "string");
  } catch { return []; }
}

/** @param {string} key @param {KeyValueStore|null} [store] */
export function remove(key, store = defaultStore()) {
  try { store?.removeItem?.(key); } catch { /* ignore */ }
}

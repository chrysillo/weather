// @ts-check
// The app's own record of forecast-source usage today, and the back-off time after a 429. Both survive closing the app.
// Sources report each request's cost but not what's left of the daily allowance, so the app adds the costs up itself.
// Days are UTC days, when free allowances usually reset.
import { STORAGE_KEYS } from "../config/constants.js";
import { load, save } from "./storage.js";
/** @typedef {import("./storage.js").KeyValueStore} KeyValueStore */
/** @typedef {{ date: string, requests: number, calls: number, lastCost: number }} Usage */

/** @param {number} now */
const utcDay = (now) => new Date(now).toISOString().slice(0, 10);
/** @param {unknown} v */
const isUsage = (v) => {
  const u = /** @type {any} */ (v);
  return typeof u?.date === "string" && Number.isFinite(u.requests) && Number.isFinite(u.calls) && Number.isFinite(u.lastCost);
};

/** Today's usage; zeros on a new day, but the last request's cost carries over for estimates (0 until a first request).
 * @param {number} now @param {KeyValueStore|null} [store] @returns {Usage} */
export function usageToday(now, store) {
  const u = load(STORAGE_KEYS.usage, { date: "", requests: 0, calls: 0, lastCost: 0 }, isUsage, store);
  return u.date === utcDay(now) ? u : { date: utcDay(now), requests: 0, calls: 0, lastCost: u.lastCost };
}

/** Record one forecast request and its cost in calls. @param {number} now @param {number} cost @param {KeyValueStore|null} [store] */
export function countRequest(now, cost, store) {
  const u = usageToday(now, store);
  save(STORAGE_KEYS.usage, { date: u.date, requests: u.requests + 1, calls: u.calls + cost, lastCost: cost }, store);
}

/** About how many more forecast loads today's allowance covers, from this app's own use.
 * @param {Usage} u @param {{ daily: number, typicalCost: number }} limits from the forecast source */
export const refreshesLeft = (u, limits) => Math.max(0, Math.floor((limits.daily - u.calls) / (u.lastCost || limits.typicalCost)));

/** @param {KeyValueStore|null} [store] */
export const getBlockedUntil = (store) => load(STORAGE_KEYS.blockedUntil, 0, Number.isFinite, store);
/** @param {number} t @param {KeyValueStore|null} [store] */
export const setBlockedUntil = (t, store) => save(STORAGE_KEYS.blockedUntil, t, store);

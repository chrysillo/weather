// @ts-check
import { STORAGE_KEYS } from "../config/constants.js";
import { localDate } from "../data/summary.js";
import { keys, load, remove, save } from "./storage.js";
import { placeKey } from "./cities.js";
/** @typedef {import("../types.js").Place} Place */
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").CachedForecast} CachedForecast */

/** @typedef {import("./storage.js").KeyValueStore} KeyValueStore */

/** Every measure the screens read; an entry missing one is treated as unusable. */
const DAILY_KEYS = ["tempMax", "tempMin", "rain", "snow", "gusts", "weatherCode", "sunshine"];
const HOURLY_KEYS = ["rain", "cloud", "gusts", "pressure", "cape", "visibility", "snow", "weatherCode"];
/** Saved forecasts for places that aren't saved cities (removed cities, past "My location" spots) are kept this long. */
const STRAY_MAX_AGE = 24 * 60 * 60 * 1000;

/** @param {unknown} v @param {string[]} names */
const hasSeries = (v, names) => typeof v === "object" && v != null && names.every((n) => typeof (/** @type {any} */ (v))[n] === "object");

/** @param {Place} p @param {KeyValueStore|null} [store] @returns {CachedForecast|null} */
export const getCached = (p, store) => load(STORAGE_KEYS.forecast(placeKey(p)), null, isCachedForecast, store);

/** Shape check, so a corrupt or old-format entry is ignored rather than crashing the screens. @param {unknown} v */
export function isCachedForecast(v) {
  const e = /** @type {any} */ (v);
  return typeof e?.savedAt === "number" && Array.isArray(e.forecast?.days) && Array.isArray(e.forecast?.hours)
    && hasSeries(e.forecast.daily, DAILY_KEYS) && hasSeries(e.forecast.hourly, HOURLY_KEYS);
}
/** @param {Place} p @param {Forecast} forecast @param {KeyValueStore|null} [store] @returns {CachedForecast} */
export function putCached(p, forecast, store) {
  const entry = { forecast, savedAt: Date.now() };
  save(STORAGE_KEYS.forecast(placeKey(p)), entry, store);
  return entry;
}

/**
 * Delete saved forecasts that will never be shown again, so localStorage doesn't fill up (saves fail silently when it does):
 * every older-version entry, and entries for places that aren't saved cities once they're a day old.
 * @param {Place[]} keep saved cities @param {number} now @param {KeyValueStore|null} [store]
 */
export function pruneCached(keep, now, store) {
  const kept = new Set(keep.map((p) => STORAGE_KEYS.forecast(placeKey(p))));
  for (const k of keys(store)) {
    if (!k.startsWith("forecast:") || kept.has(k)) continue;
    const current = k.startsWith(STORAGE_KEYS.forecastPrefix);
    const savedAt = current ? load(k, /** @type {{ savedAt: number }|null} */ (null), (v) => typeof (/** @type {any} */ (v))?.savedAt === "number", store)?.savedAt : null;
    if (!current || savedAt == null || now - savedAt > STRAY_MAX_AGE) remove(k, store);
  }
}

/**
 * Whether to ask the network for a new forecast: when there's none saved, when the saved one is from an earlier day,
 * or when the user asks; never while backing off after a 429.
 * @param {CachedForecast|null} cached @param {number} now @param {number} blockedUntil time before which we're backing off
 * @param {boolean} [force] the user asked to refresh
 */
export function shouldFetch(cached, now, blockedUntil, force = false) {
  if (now < blockedUntil) return false;
  if (force || !cached) return true;
  return localDate(new Date(cached.savedAt)) !== localDate(new Date(now));
}

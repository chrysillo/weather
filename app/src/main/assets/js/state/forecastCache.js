// @ts-check
import { STORAGE_KEYS } from "../config/constants.js";
import { load, save } from "../data/storage.js";
import { placeKey } from "./cities.js";
/** @typedef {import("../types.js").Place} Place */
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").CachedForecast} CachedForecast */

/** @param {Place} p @returns {CachedForecast|null} */
export const getCached = (p) => load(STORAGE_KEYS.forecast(placeKey(p)), null);
/** @param {Place} p @param {Forecast} forecast @returns {CachedForecast} */
export function putCached(p, forecast) {
  const entry = { forecast, savedAt: Date.now() };
  save(STORAGE_KEYS.forecast(placeKey(p)), entry);
  return entry;
}

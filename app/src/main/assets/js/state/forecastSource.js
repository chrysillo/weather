// @ts-check
// App-side wrapping of the forecast source: one request per place at a time, usage counted, and place searches remembered.
import { STORAGE_KEYS } from "../config/constants.js";
import { source } from "../providers/index.js";
import { placeKey } from "./cities.js";
import { load, save } from "./storage.js";
import { countRequest } from "./usage.js";
/** @typedef {import("../types.js").Place} Place */
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../providers/source.js").ForecastSource} ForecastSource */

export { source };

/** @param {ForecastSource} src */
export function wrapSource(src) {
  /** Requests in flight by place, so asking twice for the same place while it loads sends one request. @type {Map<string, Promise<Forecast>>} */
  const inFlight = new Map();

  /** @param {Place} place @returns {Promise<Forecast>} */
  function fetchForecast(place) {
    const key = placeKey(place);
    let p = inFlight.get(key);
    if (!p) {
      p = src.fetchForecast(place, (cost) => countRequest(Date.now(), cost)).finally(() => inFlight.delete(key));
      inFlight.set(key, p);
    }
    return p;
  }

  /** Matches are kept for good (places don't move); misses aren't, so a retry asks again. @param {string} name @returns {Promise<Place|null>} */
  async function searchPlace(name) {
    const key = name.trim().toLowerCase();
    /** @type {Record<string, Place|null>} */
    const known = load(STORAGE_KEYS.places, {}, (v) => typeof v === "object" && !Array.isArray(v));
    if (known[key]) return known[key];
    const place = await src.searchPlace(name);
    if (place) save(STORAGE_KEYS.places, { ...known, [key]: place });
    return place;
  }

  return { fetchForecast, searchPlace };
}

export const { fetchForecast, searchPlace } = wrapSource(source);

// @ts-check
import { geocodingUrl, forecastUrl } from "./endpoints.js";
import { normaliseForecast } from "../data/forecast.js";
/** @typedef {import("../types.js").GeoResponse} GeoResponse */
/** @typedef {import("../types.js").ForecastResponse} ForecastResponse */
/** @typedef {import("../types.js").Place} Place */
/** @typedef {import("../types.js").Forecast} Forecast */

/** @template T @param {string} url @returns {Promise<T>} */
async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Best UK match for a town name, or null. @param {string} name @returns {Promise<Place|null>} */
export async function searchPlace(name) {
  /** @type {GeoResponse} */
  const geo = await getJson(geocodingUrl(name));
  const r = geo.results?.[0];
  return r ? { name: r.name, admin1: r.admin1, latitude: r.latitude, longitude: r.longitude } : null;
}

/** @param {Place} place @returns {Promise<Forecast>} */
export async function fetchForecast(place) {
  /** @type {ForecastResponse} */
  const raw = await getJson(forecastUrl(place));
  if (raw.error) throw new Error(raw.reason || "Forecast error");
  return normaliseForecast(raw);
}

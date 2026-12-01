// @ts-check
// Open-Meteo adapter: free, no key, all five models from one request. https://open-meteo.com
import { geocodingUrl, forecastUrl } from "./endpoints.js";
import { normaliseForecast } from "./normalise.js";
import { getJson } from "../source.js";
import { localDate } from "../../data/summary.js";
/** @typedef {import("./types.js").GeoResponse} GeoResponse */
/** @typedef {import("./types.js").ForecastResponse} ForecastResponse */
/** @typedef {import("./types.js").RawBlock} RawBlock */
/** @typedef {import("../../types.js").Place} Place */
/** @typedef {import("../../types.js").Forecast} Forecast */
/** @typedef {import("../source.js").ForecastSource} ForecastSource */

const NAME = "Open-Meteo";
/** Free tier: 10,000 calls a day, reset at midnight UTC. A request over 10 variables or several models costs more than one call;
 * ours (5 models, 15 variables) costs 7.5, which each response confirms in X-RateLimit-Cost. */
const LIMITS = { daily: 10000, typicalCost: 7.5 };

/** Calls a request cost, from Open-Meteo's X-RateLimit-Cost header. @param {Response} res */
export const requestCost = (res) => {
  const c = Number(res.headers?.get?.("X-RateLimit-Cost"));
  return Number.isFinite(c) && c > 0 ? c : LIMITS.typicalCost;
};

/** Debug builds can open the page with ?mock to read a sample Open-Meteo response bundled with them (src/debug/assets/mock). */
const SAMPLE = typeof location !== "undefined" && new URLSearchParams(location.search).has("mock");
const SAMPLE_URL = "mock/forecast.json";

/** Move a sample response's dates so its first day is today. @param {ForecastResponse} raw @param {Date} today @returns {ForecastResponse} */
export function shiftToToday(raw, today) {
  const dayOf = (/** @type {number} */ i) => localDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
  const index = (/** @type {string} */ t) => raw.daily.time.indexOf(t.slice(0, 10));
  const daily = /** @type {RawBlock} */ ({ ...raw.daily, time: raw.daily.time.map((_, i) => dayOf(i)) });
  const hourly = /** @type {RawBlock} */ ({ ...raw.hourly, time: raw.hourly.time.map((t) => `${dayOf(index(t))}${t.slice(10)}`) });
  return { ...raw, daily, hourly };
}

/** @param {Place} place @param {(cost: number) => void} [onCost] @returns {Promise<Forecast>} */
async function fetchForecast(place, onCost) {
  /** @type {ForecastResponse} */
  let raw = await getJson(SAMPLE ? SAMPLE_URL : forecastUrl(place), NAME, (res) => { if (!SAMPLE) onCost?.(requestCost(res)); });
  if (SAMPLE) raw = shiftToToday(raw, new Date());
  if (raw.error) throw new Error(raw.reason || "Forecast error");
  return normaliseForecast(raw);
}

/** Best UK match for a town name, or null. @param {string} name @returns {Promise<Place|null>} */
async function searchPlace(name) {
  /** @type {GeoResponse} */
  const geo = await getJson(geocodingUrl(name), NAME);
  const r = geo.results?.[0];
  return r ? { name: r.name, admin1: r.admin1, latitude: r.latitude, longitude: r.longitude } : null;
}

/** @type {ForecastSource} */
export const openMeteo = { name: NAME, sample: SAMPLE, limits: LIMITS, fetchForecast, searchPlace };

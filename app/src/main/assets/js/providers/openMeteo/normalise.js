// @ts-check
import { MODELS } from "../../config/constants.js";
import { DAILY_VARIABLES, HOURLY_VARIABLES } from "./variables.js";
import { OPEN_METEO_MODELS } from "./models.js";
/** @typedef {import("../../types.js").Forecast} Forecast */
/** @typedef {import("./types.js").ForecastResponse} ForecastResponse */
/** @typedef {import("./types.js").RawBlock} RawBlock */
/** @typedef {import("../../types.js").ModelSeries} ModelSeries */

/**
 * Split Open-Meteo's "<variable>_<model>" columns into { appKey: { appModelId: values } }, applying unit conversions.
 * Models with no data for a variable are left out.
 * @template {string} K
 * @param {RawBlock} block @param {import("./types.js").VariableDef<K>[]} defs
 * @returns {Record<K, ModelSeries>}
 */
function splitByModel(block, defs) {
  const out = /** @type {Record<K, ModelSeries>} */ ({});
  for (const def of defs) {
    /** @type {ModelSeries} */
    const series = {};
    for (const m of MODELS) {
      const col = block[`${def.api}_${OPEN_METEO_MODELS[m.id]}`];
      if (!col || !col.some((v) => v != null)) continue;
      const convert = def.convert;
      series[m.id] = convert ? col.map((v) => (v == null ? null : convert(v))) : col;
    }
    out[def.key] = series;
  }
  return out;
}

/** Open-Meteo response to the app's Forecast. @param {ForecastResponse} raw @returns {Forecast} */
export function normaliseForecast(raw) {
  return {
    days: raw.daily.time,
    hours: raw.hourly.time,
    daily: splitByModel(raw.daily, DAILY_VARIABLES),
    hourly: splitByModel(raw.hourly, HOURLY_VARIABLES),
  };
}

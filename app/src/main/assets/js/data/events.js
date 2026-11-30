// @ts-check
import { LIMITS } from "../config/constants.js";
import { hourlyToDaily, biggestDailyFall } from "./stats.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").ModelSeries} ModelSeries */
/** @typedef {import("../types.js").ModelId} ModelId */
/** @typedef {import("../types.js").DayEvent} DayEvent */
/** @typedef {import("../types.js").EventKey} EventKey */

/** Models whose value at day i passes the test. @param {ModelSeries} s @param {number} i @param {(v: number) => boolean} test */
const modelsWhere = (s, i, test) =>
  /** @type {ModelId[]} */ (Object.entries(s).filter(([, a]) => a?.[i] != null && test(/** @type {number} */ (a[i]))).map(([m]) => m));

/** Notable weather for each day, with the models that predict it. Strong gusts are only listed when no model reaches gale.
 * @param {Forecast} f @returns {DayEvent[][]} */
export function dayEvents(f) {
  const { days, hours, daily, hourly } = f;
  const cape = hourlyToDaily(hourly.cape, hours, days, Math.max);
  const visibility = hourlyToDaily(hourly.visibility, hours, days, Math.min);
  const pressureFall = biggestDailyFall(hourly.pressure, hours, days);
  return days.map((_, i) => {
    /** @type {DayEvent[]} */
    const out = [];
    const add = (/** @type {EventKey} */ key, /** @type {ModelId[]} */ models) => { if (models.length) out.push({ key, models }); };
    add("thunder", [...new Set([
      ...modelsWhere(daily.weatherCode, i, (c) => c >= LIMITS.thunderCode),
      ...modelsWhere(cape, i, (v) => v >= LIMITS.thunderCape)])]);
    const gale = modelsWhere(daily.gusts, i, (v) => v >= LIMITS.gustGale);
    add("gale", gale);
    if (!gale.length) add("gust", modelsWhere(daily.gusts, i, (v) => v >= LIMITS.gustStrong));
    add("rain", modelsWhere(daily.rain, i, (v) => v >= LIMITS.heavyRain));
    add("snow", modelsWhere(daily.snow, i, (v) => v >= LIMITS.snow));
    add("frost", modelsWhere(daily.tempMin, i, (v) => v <= LIMITS.frost));
    add("fog", modelsWhere(visibility, i, (v) => v < LIMITS.fogVisibility));
    add("storm", modelsWhere(pressureFall, i, (v) => v >= LIMITS.pressureFall));
    return out;
  });
}

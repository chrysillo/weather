// @ts-check
import { LIMITS } from "../config/constants.js";
import { isThunderCode } from "./codes.js";
import { hourlyToDaily, biggestDailyFall } from "./stats.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").ModelSeries} ModelSeries */
/** @typedef {import("../types.js").ModelId} ModelId */
/** @typedef {import("../types.js").DayEvent} DayEvent */
/** @typedef {import("../types.js").EventKey} EventKey */

/** Models with a value at day i. @param {ModelSeries} s @param {number} i */
const modelsWith = (s, i) => /** @type {ModelId[]} */ (Object.entries(s).filter(([, a]) => a?.[i] != null).map(([m]) => m));
/** Models whose value at day i passes the test. @param {ModelSeries} s @param {number} i @param {(v: number) => boolean} test */
const modelsWhere = (s, i, test) =>
  /** @type {ModelId[]} */ (Object.entries(s).filter(([, a]) => a?.[i] != null && test(/** @type {number} */ (a[i]))).map(([m]) => m));
/** @param {ModelId[][]} lists */
const union = (...lists) => [...new Set(lists.flat())];

/** Notable weather for each day, with the models that predict it and how many models could have
 * (a model that doesn't supply visibility can't vote for fog). Strong gusts are only listed when no model reaches gale.
 * @param {Forecast} f @returns {DayEvent[][]} */
export function dayEvents(f) {
  const { days, hours, daily, hourly } = f;
  const cape = hourlyToDaily(hourly.cape, hours, days, Math.max);
  const visibility = hourlyToDaily(hourly.visibility, hours, days, Math.min);
  const pressureFall = biggestDailyFall(hourly.pressure, hours, days);
  return days.map((_, i) => {
    /** @type {DayEvent[]} */
    const out = [];
    /** @param {EventKey} key @param {ModelSeries} s @param {(v: number) => boolean} test */
    const add = (key, s, test) => {
      const models = modelsWhere(s, i, test);
      if (models.length) out.push({ key, models, of: modelsWith(s, i).length });
    };
    const thunder = union(modelsWhere(daily.weatherCode, i, isThunderCode), modelsWhere(cape, i, (v) => v >= LIMITS.thunderCape));
    if (thunder.length) out.push({ key: "thunder", models: thunder, of: union(modelsWith(daily.weatherCode, i), modelsWith(cape, i)).length });
    add("gale", daily.gusts, (v) => v >= LIMITS.gustGale);
    if (!out.some((e) => e.key === "gale")) add("gust", daily.gusts, (v) => v >= LIMITS.gustStrong);
    add("rain", daily.rain, (v) => v >= LIMITS.heavyRain);
    add("snow", daily.snow, (v) => v >= LIMITS.snow);
    add("frost", daily.tempMin, (v) => v <= LIMITS.frost);
    add("fog", visibility, (v) => v < LIMITS.fogVisibility);
    add("storm", pressureFall, (v) => v >= LIMITS.pressureFall);
    return out;
  });
}

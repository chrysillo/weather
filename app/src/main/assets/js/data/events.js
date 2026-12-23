// @ts-check
import { LIMITS, MODELS } from "../config/constants.js";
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

/** The hour on a day when a model's hourly series is highest (or lowest); the first, if it stays there. Null when the
 * series has no data or is the same all day.
 * @param {(number|null)[]|undefined} a @param {string[]} hours @param {string} day @param {"high"|"low"} end */
function peakHour(a, hours, day, end) {
  let at = null, low = Infinity, high = -Infinity;
  a?.forEach((v, k) => {
    if (v == null || !hours[k].startsWith(day)) return;
    if (end === "high" ? v > high : v < low) at = hours[k];
    low = Math.min(low, v); high = Math.max(high, v);
  });
  return high > low ? at : null;
}

/** Notable weather for each day, with the models that predict it and how many models could have
 * (a model that doesn't supply visibility can't vote for fog). Strong gusts are only listed when no model reaches gale.
 * @param {Forecast} f @returns {DayEvent[][]} */
export function dayEvents(f) {
  const { days, hours, daily, hourly } = f;
  const cape = hourlyToDaily(hourly.cape, hours, days, Math.max);
  const visibility = hourlyToDaily(hourly.visibility, hours, days, Math.min);
  const pressureFall = biggestDailyFall(hourly.pressure, hours, days);
  // Each hour's fall over the 24 before it, as biggestDailyFall measures it, to find when the fall is done.
  const falls = /** @type {ModelSeries} */ (Object.fromEntries(Object.entries(hourly.pressure).map(([m, a]) => [m,
    a?.map((v, k) => { const was = k > 0 ? a[Math.max(0, k - 24)] : null; return v == null || was == null ? null : was - v; })])));
  return days.map((day, i) => {
    /** @param {ModelSeries} s the day's figures @param {ModelSeries|undefined} by hourly series that dates them @param {"high"|"low"} end
     * @param {ModelId[]} models that count @param {ModelId[]} [coded] */
    const evidence = (s, by, end, models, coded = []) => MODELS.map(({ id }) => ({
      model: id, value: s[id]?.[i] ?? null, at: s[id]?.[i] == null ? null : peakHour(by?.[id], hours, day, end), hit: models.includes(id), coded: coded.includes(id),
    }));
    /** @type {DayEvent[]} */
    const out = [];
    /** @param {EventKey} key @param {ModelSeries} s @param {(v: number) => boolean} test @param {ModelSeries|undefined} by @param {"high"|"low"} [end] */
    const add = (key, s, test, by, end = "high") => {
      const models = modelsWhere(s, i, test);
      if (models.length) out.push({ key, models, of: modelsWith(s, i).length, evidence: evidence(s, by, end, models) });
    };
    const coded = modelsWhere(daily.weatherCode, i, isThunderCode);
    const thunder = union(coded, modelsWhere(cape, i, (v) => v >= LIMITS.thunderCape));
    if (thunder.length) out.push({ key: "thunder", models: thunder, of: union(modelsWith(daily.weatherCode, i), modelsWith(cape, i)).length, evidence: evidence(cape, hourly.cape, "high", thunder, coded) });
    add("gale", daily.gusts, (v) => v >= LIMITS.gustGale, hourly.gusts);
    if (!out.some((e) => e.key === "gale")) add("gust", daily.gusts, (v) => v >= LIMITS.gustStrong, hourly.gusts);
    add("rain", daily.rain, (v) => v >= LIMITS.heavyRain, hourly.rain);
    add("snow", daily.snow, (v) => v >= LIMITS.snow, hourly.snow);
    add("frost", daily.tempMin, (v) => v <= LIMITS.frost, hourly.temp, "low");
    add("fog", visibility, (v) => v < LIMITS.fogVisibility, hourly.visibility, "low");
    add("storm", pressureFall, (v) => v >= LIMITS.pressureFall, falls);
    return out;
  });
}

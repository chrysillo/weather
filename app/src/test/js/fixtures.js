// Synthetic forecasts for tests: five models over a week, with options to cut a model short or drop a variable.
import { MODELS } from "../../main/assets/js/config/constants.js";

export const DAYS = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"];
export const HOURS = DAYS.flatMap((d) => Array.from({ length: 24 }, (_, h) => `${d}T${String(h).padStart(2, "0")}:00`));
const ids = MODELS.map((m) => m.id);

/** Same value for every model, every step. */
const fill = (n, v) => Object.fromEntries(ids.map((id) => [id, Array(n).fill(v)]));

/**
 * @param {{ daily?: Record<string, number>, hourly?: Record<string, number>, endAfterDay?: Record<string, number>, without?: Record<string, string[]> }} [o]
 *   endAfterDay: model -> number of days it covers; without: variable -> models that don't supply it
 */
export function makeForecast(o = {}) {
  const dailyBase = { tempMax: 10, tempMin: 4, rain: 1, snow: 0, gusts: 40, weatherCode: 3, sunshine: 2, ...o.daily };
  const hourlyBase = { temp: 10, rain: 0, cloud: 80, gusts: 30, pressure: 1010, cape: 0, visibility: 20, snow: 0, weatherCode: 3, ...o.hourly };
  const daily = Object.fromEntries(Object.entries(dailyBase).map(([k, v]) => [k, fill(DAYS.length, v)]));
  const hourly = Object.fromEntries(Object.entries(hourlyBase).map(([k, v]) => [k, fill(HOURS.length, v)]));
  for (const [id, n] of Object.entries(o.endAfterDay ?? {})) {
    for (const s of Object.values(daily)) s[id] = s[id].map((v, i) => (i < n ? v : null));
    for (const s of Object.values(hourly)) s[id] = s[id].map((v, k) => (k < n * 24 ? v : null));
  }
  for (const [key, models] of Object.entries(o.without ?? {})) {
    for (const id of models) { delete daily[key]?.[id]; delete hourly[key]?.[id]; }
  }
  return { days: DAYS, hours: HOURS, daily, hourly };
}

/** Set one model's daily value on one day. */
export function setDaily(f, key, model, day, v) { f.daily[key][model][day] = v; return f; }

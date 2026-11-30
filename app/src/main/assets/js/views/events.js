// @ts-check
import { LIMITS, MODEL_BY_ID } from "../config/constants.js";
import { hourlyToDaily, biggestDailyFall } from "../data/stats.js";
import { card } from "../ui/components/card.js";
import { dayLabel } from "../ui/format.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").ModelSeries} ModelSeries */

/** Names of models whose value at day i passes the test. @param {ModelSeries} s @param {number} i @param {(v: number) => boolean} test */
const modelsWhere = (s, i, test) =>
  Object.entries(s).filter(([, a]) => a?.[i] != null && test(/** @type {number} */ (a[i]))).map(([m]) => MODEL_BY_ID[m].name);

/** Notable weather per day, naming the models that predict it; null when there is none. @param {Forecast} f */
export function eventsCard(f) {
  const { days, hours, daily, hourly } = f;
  const cape = hourlyToDaily(hourly.cape, hours, days, Math.max);
  const visibility = hourlyToDaily(hourly.visibility, hours, days, Math.min);
  const pressureFall = biggestDailyFall(hourly.pressure, hours, days);

  /** @type {string[]} */
  const items = [];
  days.forEach((d, i) => {
    const add = (/** @type {string} */ text, /** @type {string[]} */ who) => {
      if (who.length) items.push(`<li><b>${dayLabel(d)}</b> – ${text} <span class="muted">(${who.join(", ")})</span></li>`);
    };
    add("⛈️ thunderstorms", [...new Set([
      ...modelsWhere(daily.weatherCode, i, (c) => c >= LIMITS.thunderCode),
      ...modelsWhere(cape, i, (v) => v >= LIMITS.thunderCape)])]);
    const gale = modelsWhere(daily.gusts, i, (v) => v >= LIMITS.gustGale);
    add(`💨 gale-force gusts (${LIMITS.gustGale}+ km/h)`, gale);
    if (!gale.length) add(`🌬️ strong gusts (${LIMITS.gustStrong}+ km/h)`, modelsWhere(daily.gusts, i, (v) => v >= LIMITS.gustStrong));
    add(`🌧️ heavy rain (${LIMITS.heavyRain}+ mm)`, modelsWhere(daily.rain, i, (v) => v >= LIMITS.heavyRain));
    add("❄️ snow", modelsWhere(daily.snow, i, (v) => v >= LIMITS.snow));
    add("🧊 frost", modelsWhere(daily.tempMin, i, (v) => v <= LIMITS.frost));
    add("🌫️ fog", modelsWhere(visibility, i, (v) => v < LIMITS.fogVisibility));
    add("🌀 storm developing (pressure dropping fast)", modelsWhere(pressureFall, i, (v) => v >= LIMITS.pressureFall));
  });
  if (!items.length) return null;
  return card({ title: "⚠️ Weather events", body: `<div id="events"><ul>${items.join("")}</ul></div>` });
}

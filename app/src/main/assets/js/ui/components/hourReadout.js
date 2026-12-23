// @ts-check
// The line above the through-the-day chart that says in numbers what the chart draws. With an hour picked on the chart it
// gives that hour; otherwise the hour it is now (today), or the day's date, sunshine and cloud (other days: the week strip
// already has their temperatures, rain and gusts). Every number is an hourly model average from the forecast, nothing in between.
import { hoursIcon, weatherIcon } from "../weatherIcons.js";
import { gustChip, lineIcon } from "../glyphs.js";
import { rainColor, rateLevel } from "../scales.js";
import { degrees, longDate, mm, num, round } from "../format.js";
import { hourNow, isNight } from "./throughDay.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").HourSummary} HourSummary */

const SNOW_SHOWN = 0.05; // cm in an hour: less would print as 0.0

/** "15:00" @param {HourSummary} h */
export const clock = (h) => h.t.slice(11, 16);
const hasData = (/** @type {HourSummary} */ h) => [h.temp, h.rain, h.gust, h.cloud, h.snow].some((v) => v != null);
const hasSnow = (/** @type {HourSummary} */ h) => (h.snow ?? 0) >= SNOW_SHOWN;

/** The hour in words, for screen readers. @param {HourSummary} h */
export function hourText(h) {
  if (!hasData(h)) return `${clock(h)}, no data`;
  return [clock(h), h.temp == null ? "" : degrees(h.temp), h.rain == null ? "" : `rain ${mm(h.rain)} mm`,
    hasSnow(h) ? `snow ${num(h.snow, 1)} cm` : "", h.gust == null ? "" : `gusts ${round(h.gust)} mph`,
    h.cloud == null ? "" : `cloud ${round(h.cloud)}%`].filter(Boolean).join(", ");
}

const cloudValue = (/** @type {number|null} */ v) => `<span class="v">${lineIcon("cloud", 14, "var(--soft)", 2)}${round(v)}<small class="pc">%</small></span>`;

/** One hour's values in the week strip's order: icon, temperature, rain, gusts, then cloud (snow instead, in an hour with snow).
 * @param {string} title @param {HourSummary} h */
function hourRow(title, h) {
  const head = `<span class="rd-t">${title}</span>`;
  if (!hasData(h)) return `${head}<span class="none">No data for this hour</span>`;
  const level = rateLevel(h.rain);
  return `${head}${weatherIcon(hoursIcon([h], isNight(Number(h.t.slice(11, 13)))), 24)}<span class="rd-t">${degrees(h.temp)}</span>
    <span class="v"${level ? ` style="color:${rainColor(Math.max(2, level))}"` : ""}>${mm(h.rain)}<small>mm</small></span>
    <span class="v">${h.gust == null ? "–" : gustChip(h.gust)}<small>mph</small></span>
    ${hasSnow(h) ? `<span class="v" style="color:var(--snow)">${num(h.snow, 1)}<small>cm</small></span>` : cloudValue(h.cloud)}`;
}

/** @param {DaySummary} d @param {number|null} [hour] index into d.hours of the picked hour @param {Date} [now] */
export function hourReadout(d, hour = null, now = new Date()) {
  const picked = hour == null ? undefined : d.hours[hour];
  if (picked) {
    return hourRow(clock(picked), picked)
      + `<button type="button" class="icon" data-clear aria-label="Clear the picked hour">${lineIcon("close", 18, "currentColor", 1.8)}</button>`;
  }
  const at = hourNow(d.date, now);
  const current = at == null ? undefined : d.hours.find((h) => Number(h.t.slice(11, 13)) === Math.floor(at));
  if (current && hasData(current)) return hourRow("Now", current);
  return `<span class="rd-t date">${longDate(d.date)}</span><span class="v">${lineIcon("sun", 14, "var(--soft)", 2)}${num(d.sunshine.avg, 1)}<small>h</small></span>${cloudValue(d.cloud.avg)}`;
}

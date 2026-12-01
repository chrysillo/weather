// @ts-check
// The week bar: one tall column per day with icon, high and low temperatures, rain and gusts (model averages).
import { LIMITS } from "../../config/constants.js";
import { dayRainLevel, rainColor } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { gustChip, isAgreedEvent } from "../glyphs.js";
import { degrees, mm, num, weekday, dayOfMonth, longDate } from "../format.js";

/** Small warning triangle for a day with weather events most models agree on (the events themselves are on the day panel). */
const WARN_MARK = `<svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 1.2 11 10.5H1z" fill="var(--warn)"/><path d="M6 4.6v2.6M6 8.7v.05" stroke="var(--card)" stroke-width="1.4" stroke-linecap="round"/></svg>`;
/** @typedef {import("../../types.js").DaySummary} DaySummary */

/** Shared temperature scale for the week, rounded out to 5 °C. @param {DaySummary[]} days */
export function weekTempRange(days) {
  const lows = /** @type {number[]} */ (days.map((d) => d.tempMin.min).filter((v) => v != null));
  const highs = /** @type {number[]} */ (days.map((d) => d.tempMax.max).filter((v) => v != null));
  if (!lows.length || !highs.length) return { lo: 0, hi: 20 };
  return { lo: Math.floor(Math.min(...lows) / 5) * 5, hi: Math.ceil(Math.max(...highs) / 5) * 5 };
}

/** @param {DaySummary[]} days @param {number} selected index of the selected day; columns carry data-day for selection */
export function weekColumns(days, selected) {
  // One precipitation line per column, so the rows stay level across the week: snow takes the rain's place on a snow day
  // (that day's rain is still on the selected-day panel), and a dry day says so.
  const snowy = (/** @type {DaySummary} */ d) => (d.snow.avg ?? 0) >= LIMITS.snow;
  /** @param {DaySummary} d */
  const precip = (d) => {
    if (snowy(d)) return `<span class="rn" style="color:var(--snow)">${num(d.snow.avg, 1)}<small> cm</small></span>`;
    const level = dayRainLevel(d.rain.avg);
    if (d.rain.avg != null && d.rain.avg < 0.05) return `<span class="rn dry">Dry</span>`;
    return `<span class="rn" style="color:${level ? rainColor(Math.max(2, level)) : "var(--soft)"}">${mm(d.rain.avg)}</span>`;
  };
  const cols = days.map((d, i) => {
    const icon = dayIcon(d);
    const flag = d.events.some(isAgreedEvent) ? `<span class="flag" aria-hidden="true">${WARN_MARK}</span>` : "";
    return `<button type="button" class="col${i === selected ? " sel" : ""}" data-day="${i}" aria-pressed="${i === selected}" aria-label="${longDate(d.date)}${flag ? ", weather warnings" : ""}">${flag}
      <span class="dh"><span class="d">${weekday(d.date)}</span><span class="dd">${dayOfMonth(d.date)}</span></span>${weatherIcon(icon, 38)}
      <span class="t"><span class="hi">${degrees(d.tempMax.avg)}</span><span class="lo">${degrees(d.tempMin.avg)}</span></span>
      ${precip(d)}
      ${gustChip(d.gusts.avg)}</button>`;
  }).join("");
  return `<div class="wk">${cols}</div>`;
}

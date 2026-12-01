// @ts-check
// The week bar: one tall column per day with icon, high and low temperatures, rain and gusts (model averages).
import { LIMITS } from "../../config/constants.js";
import { dayRainLevel, rainColor } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { gustChip, isAgreedEvent } from "../glyphs.js";
import { degrees, mm, weekday, dayOfMonth, longDate } from "../format.js";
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
  // A snow line in every column when any day has one, blank on the others, so the rows below stay level across the week.
  const snowy = (/** @type {DaySummary} */ d) => (d.snow.avg ?? 0) >= LIMITS.snow;
  const snowRow = days.some(snowy);
  const cols = days.map((d, i) => {
    const icon = dayIcon(d), level = dayRainLevel(d.rain.avg);
    const flag = d.events.some(isAgreedEvent) ? `<span class="flag" aria-label="Weather events"></span>` : "";
    const snow = snowy(d) ? `<span class="rn" style="color:var(--snow)">${(d.snow.avg ?? 0).toFixed(1)}cm</span>`
      : snowRow ? `<span class="rn" aria-hidden="true">&nbsp;</span>` : "";
    return `<button type="button" class="col${i === selected ? " sel" : ""}" data-day="${i}" aria-pressed="${i === selected}" aria-label="${longDate(d.date)}">${flag}
      <span class="dh"><span class="d">${weekday(d.date)}</span><span class="dd">${dayOfMonth(d.date)}</span></span>${weatherIcon(icon, 38)}
      <span class="t"><span class="hi">${degrees(d.tempMax.avg)}</span><span class="lo">${degrees(d.tempMin.avg)}</span></span>
      <span class="rn" style="color:${level ? rainColor(Math.max(2, level)) : "var(--soft)"}">${mm(d.rain.avg)}</span>${snow}
      ${gustChip(d.gusts.avg)}</button>`;
  }).join("");
  return `<div class="wk">${cols}</div>`;
}

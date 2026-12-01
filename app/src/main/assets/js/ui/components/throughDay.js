// @ts-check
// Through the day: one chart of the selected day's 24 hours. Bars are each hour's rain, the strip under them each hour's
// gust, and the hours run along the bottom as the x axis.
import { gustColor, gustOpacity, rainColor, rateLevel } from "../scales.js";
import { num } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").HourSummary} HourSummary */

const BAR_FLOOR = 2; // mm/h: the bars' full height is at least this, so drizzle doesn't fill the chart
const TICKS = [0, 6, 12, 18, 24];

/** @param {DaySummary} d */
export function throughDay(d) {
  const max = Math.max(BAR_FLOOR, ...d.hours.map((h) => h.rain ?? 0));
  const rainBar = (/** @type {HourSummary} */ h) => h.rain == null
    ? `<i class="na"></i>`
    : `<i style="height:${h.rain >= 0.05 ? Math.max(4, (h.rain / max) * 100) : 0}%;background:${rainColor(Math.max(1, rateLevel(h.rain)))}"></i>`;
  const gustCell = (/** @type {HourSummary} */ h) => h.gust == null ? `<i class="na"></i>` : `<i style="background:${gustColor(h.gust)};opacity:${gustOpacity(h.gust)}"></i>`;
  const ticks = TICKS.map((t) => `<span style="left:${(t / 24) * 100}%">${String(t).padStart(2, "0")}</span>`).join("");
  return `<div class="sech"><span class="lbl">Through the day</span><span>rain mm/h · gusts</span></div>
    <div class="ttd" aria-hidden="true">
      <div class="hb"><span class="ymax">${num(max, max < 10 ? 1 : 0)}</span>${d.hours.map(rainBar).join("")}</div>
      <div class="gs">${d.hours.map(gustCell).join("")}</div>
      <div class="hx">${ticks}</div>
    </div>`;
}

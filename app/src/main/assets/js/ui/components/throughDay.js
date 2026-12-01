// @ts-check
// Through the day: one chart of the selected day's 24 hours. A weather icon every three hours along the top, then two lanes
// of bars on the same hours: rain (the wettest hour labelled) and gusts coloured by strength (the strongest as a chip),
// and the hours along the bottom as the x axis.
import { gustColor, rainColor, rateLevel } from "../scales.js";
import { AXES } from "../../config/constants.js";
import { weatherIcon, hoursIcon } from "../weatherIcons.js";
import { gustChip } from "../glyphs.js";
import { mm } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").HourSummary} HourSummary */

const BAR_FLOOR = 2; // mm/h: the bars' full height is at least this, so drizzle doesn't fill the chart
const BAR_ROOM = 78; // % of the plot the tallest bar may use, leaving room for its label
const TICKS = [0, 6, 12, 18, 24];
const STEP = 3; // hours per icon
const NIGHT = (/** @type {number} */ h) => h < 6 || h >= 18;

/** Index of the largest value, or -1 when there is none. @param {(number|null)[]} vs @returns {number} */
function peakAt(vs) {
  let best = -1, top = -Infinity;
  vs.forEach((v, i) => { if (v != null && v > top) { top = v; best = i; } });
  return best;
}

/** @param {DaySummary} d */
export function throughDay(d) {
  const n = d.hours.length || 24;
  const x = (/** @type {number} */ h) => ((h + 0.5) / n) * 100; // centre of hour h, % of the width
  const max = Math.max(BAR_FLOOR, ...d.hours.map((h) => h.rain ?? 0));
  const height = (/** @type {number} */ v) => Math.max(4, (v / max) * BAR_ROOM);
  const rainBar = (/** @type {HourSummary} */ h) => h.rain == null
    ? `<i class="na"></i>`
    : `<i style="height:${h.rain >= 0.05 ? height(h.rain) : 0}%;background:${rainColor(Math.max(1, rateLevel(h.rain)))}"></i>`;
  const gustMax = Math.max(AXES.gusts, ...d.hours.map((h) => h.gust ?? 0));
  const gustHeight = (/** @type {number} */ v) => Math.max(4, (v / gustMax) * BAR_ROOM);
  const gustBar = (/** @type {HourSummary} */ h) => h.gust == null
    ? `<i class="na"></i>`
    : `<i style="height:${gustHeight(h.gust)}%;background:${gustColor(h.gust)}"></i>`;

  const icons = [];
  for (let from = 0; from < n; from += STEP) {
    icons.push(`<span style="left:${((from + STEP / 2) / n) * 100}%">${weatherIcon(hoursIcon(d.hours.slice(from, from + STEP), NIGHT(from)), 24)}</span>`);
  }
  const wet = peakAt(d.hours.map((h) => h.rain)), windy = peakAt(d.hours.map((h) => h.gust));
  const wetRain = wet >= 0 ? d.hours[wet].rain ?? 0 : 0;
  const rainPeak = wetRain >= 0.05
    ? `<span class="pk" style="left:${x(wet)}%;bottom:${height(wetRain)}%">${mm(wetRain)}<small> mm</small></span>` : "";
  const windyGust = windy >= 0 ? d.hours[windy].gust ?? 0 : 0;
  const gustPeak = windy >= 0 ? `<span class="pk" style="left:${x(windy)}%;bottom:${gustHeight(windyGust)}%">${gustChip(windyGust)}</span>` : "";
  const ticks = TICKS.map((t) => `<span style="left:${(t / 24) * 100}%">${String(t).padStart(2, "0")}</span>`).join("");

  return `<div class="sech"><span class="lbl">Through the day</span></div>
    <div class="ttd" aria-hidden="true">
      <div class="wxr">${icons.join("")}</div>
      <div class="ln">Rain <small>mm</small></div>
      <div class="hb">${d.hours.map(rainBar).join("")}${rainPeak}</div>
      <div class="ln">Gusts <small>mph</small></div>
      <div class="hb gb">${d.hours.map(gustBar).join("")}${gustPeak}</div>
      <div class="hx">${ticks}</div>
    </div>`;
}

// @ts-check
// Through the day: one chart of the selected day's 24 hours. A weather icon every three hours along the top, then bars
// from one shared baseline: rain rising above it (the wettest hour labelled) and gusts hanging below it, coloured by
// strength (the strongest as a chip), and the hours along the bottom as the x axis. Faint dashes mark every six hours
// and the gale gust level.
import { gustColor, rainColor, rateLevel } from "../scales.js";
import { AXES, LIMITS } from "../../config/constants.js";
import { weatherIcon, hoursIcon } from "../weatherIcons.js";
import { gustChip } from "../glyphs.js";
import { mm } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").HourSummary} HourSummary */

const BAR_FLOOR = 0.5; // mm/h: the rain bars' full height is at least this, so a trace of drizzle doesn't fill the chart
const RAIN_ROOM = 80; // % of the rain lane the wettest hour may use, leaving room for its label
const GUST_PX = 46; // px of the gust lane at the top of its scale (AXES.gusts, or the day's peak if higher)
const CHIP_PX = 26; // px under the strongest gust bar for its chip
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
  const height = (/** @type {number} */ v) => Math.max(4, (v / max) * RAIN_ROOM);
  const rainBar = (/** @type {HourSummary} */ h) => h.rain == null
    ? `<i class="na"></i>`
    : `<i style="height:${h.rain >= 0.05 ? height(h.rain) : 0}%;background:${rainColor(Math.max(1, rateLevel(h.rain)))}"></i>`;
  const gustMax = Math.max(AXES.gusts, ...d.hours.map((h) => h.gust ?? 0));
  // Gusts keep one fixed scale so days compare, but the lane ends just under what it draws, so a calm day has no empty band.
  const gustPx = (/** @type {number} */ v) => Math.max(3, Math.round((v / gustMax) * GUST_PX));
  const gustBar = (/** @type {HourSummary} */ h) => h.gust == null
    ? `<i class="na" style="height:100%"></i>`
    : `<i style="height:${gustPx(h.gust)}px;background:${gustColor(h.gust)}"></i>`;

  const icons = [];
  for (let from = 0; from < n; from += STEP) {
    icons.push(`<span style="left:${((from + STEP / 2) / n) * 100}%">${weatherIcon(hoursIcon(d.hours.slice(from, from + STEP), NIGHT(from)), 24)}</span>`);
  }
  const wet = peakAt(d.hours.map((h) => h.rain)), windy = peakAt(d.hours.map((h) => h.gust));
  const wetRain = wet >= 0 ? d.hours[wet].rain ?? 0 : 0;
  const rainPeak = wetRain >= 0.05
    ? `<span class="pk" style="left:${x(wet)}%;bottom:${height(wetRain)}%">${mm(wetRain)}<small> mm</small></span>` : "";
  const windyGust = windy >= 0 ? d.hours[windy].gust ?? 0 : 0;
  const gustPeak = windy >= 0 ? `<span class="pk" style="left:${x(windy)}%;top:${gustPx(windyGust)}px">${gustChip(windyGust)}</span>` : "";
  const gustLane = Math.max(gustPx(LIMITS.gustGale) + 2, windy >= 0 ? gustPx(windyGust) + CHIP_PX : 0);
  const guides = TICKS.slice(1, -1).map((t) => `<b class="vg" style="left:${(t / 24) * 100}%"></b>`).join("");
  // The gale level as a red dash (orange bars already say "strong"), so a bar past it reads as a gale without a label.
  const levels = [LIMITS.gustGale]
    .map((v) => `<b class="hg" style="top:${gustPx(v)}px;border-color:${gustColor(v)}"></b>`).join("");
  const ticks = TICKS.map((t) => `<span style="left:${(t / 24) * 100}%">${String(t).padStart(2, "0")}</span>`).join("");

  return `<div class="sech"><span class="lbl">Through the day</span></div>
    <div class="ttd" aria-hidden="true">
      <div class="wxr">${icons.join("")}</div>
      <div class="plot">${guides}
        <div class="hb">${d.hours.map(rainBar).join("")}${rainPeak}</div>
        <div class="hb gb" style="height:${gustLane}px">${levels}${d.hours.map(gustBar).join("")}${gustPeak}</div>
      </div>
      <div class="hx">${ticks}</div>
    </div>`;
}

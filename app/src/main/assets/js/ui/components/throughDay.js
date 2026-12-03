// @ts-check
// Through the day: one chart of the selected day's 24 hours. A weather icon every three hours along the top, then bars
// from one shared baseline: above it rain in wet hours (the wettest labelled) and sun in dry daylight hours (the day's
// sunshine total shared out by how clear each hour is, since there is no hourly sunshine), and gusts hanging below it, coloured by
// strength (the strongest as a chip), and the hours along the bottom as the x axis. Faint dashes mark every six hours
// and the gale gust level.
import { gustColor, rainColor, rateLevel } from "../scales.js";
import { AXES, LIMITS } from "../../config/constants.js";
import { weatherIcon, hoursIcon } from "../weatherIcons.js";
import { gustChip } from "../glyphs.js";
import { mm } from "../format.js";
import { majorityOf } from "../../data/codes.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").HourSummary} HourSummary */

const BAR_FLOOR = 0.5; // mm/h: the rain bars' full height is at least this, so a trace of drizzle doesn't fill the chart
const RAIN_ROOM = 80; // % of the rain lane the wettest hour may use, leaving room for its label
const GUST_PX = 46; // px of the gust lane at the top of its scale (AXES.gusts, or the day's peak if higher)
const CHIP_PX = 26; // px under the strongest gust bar for its chip
const TICKS = [0, 6, 12, 18, 24];
const STEP = 3; // hours per icon
const UK_LAT = 54; // daylight is worked out for the middle of the UK; a few minutes out at the ends is fine for hour bars
const NOON_UTC = 12.15; // solar noon around 2°W, in UTC hours

/** Sunrise and sunset in UK local hours for a "YYYY-MM-DD" date. @param {string} date @returns {[number, number]} */
export function daylight(date) {
  const [y, m, d] = date.split("-").map(Number);
  const dayOfYear = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5;
  const decl = (23.44 * Math.PI / 180) * Math.sin((2 * Math.PI * (284 + dayOfYear)) / 365);
  const half = (Math.acos(Math.max(-1, Math.min(1, -Math.tan((UK_LAT * Math.PI) / 180) * Math.tan(decl)))) * 180) / Math.PI / 15;
  const offset = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "numeric", hourCycle: "h23" }).format(Date.UTC(y, m - 1, d, 12))) - 12;
  return [NOON_UTC + offset - half, NOON_UTC + offset + half];
}
const NIGHT = (/** @type {number} */ h) => h < 6 || h >= 18;

/**
 * Share a day's sunshine hours out across its hours in proportion to how clear each is, no hour holding more than its
 * daylight; what a full hour can't hold goes to the others. Without a total, clearness stands in for sunshine.
 * @param {number[]} clear 0-1 per hour @param {number[]} room daylight per hour, 0-1 @param {number|null} total hours
 * @returns {number[]} sunshine per hour, 0-1
 */
export function shareSunshine(clear, room, total) {
  if (total == null) return clear.slice();
  const out = clear.map(() => 0);
  let left = Math.max(0, total), open = clear.map((c, i) => c > 0 && room[i] > 0);
  while (left > 1e-9) {
    const weight = clear.reduce((a, c, i) => a + (open[i] ? c : 0), 0);
    if (weight === 0) break;
    let given = 0;
    clear.forEach((c, i) => {
      if (!open[i]) return;
      const add = Math.min(room[i] - out[i], (left * c) / weight);
      out[i] += add; given += add;
      if (out[i] >= room[i] - 1e-9) open[i] = false;
    });
    left -= given;
  }
  return out;
}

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
  const [rise, set] = daylight(d.date);
  /** Share of hour i in daylight, 0-1. @param {number} i */
  const lit = (i) => Math.max(0, Math.min(i + 1, set) - Math.max(i, rise));
  const wetHour = (/** @type {HourSummary} */ h) => h.rain != null && h.rain >= 0.05;
  // How clear each dry daylight hour is: 0 at night, in rain, or when most models call fog (fog can come with little "cloud").
  const clear = d.hours.map((h, i) => wetHour(h) || h.cloud == null || (h.fogOf > 0 && h.fog >= majorityOf(h.fogOf))
    ? 0 : lit(i) * (1 - h.cloud / 100));
  // Cloud cover only says where the sun is likely; the day's sunshine total says how much. Share that total out by
  // clearness so the bars add up to the hours in the day panel. Without a total, clearness stands in for sunshine.
  const sunshine = shareSunshine(clear, clear.map((_, i) => lit(i)), d.sunshine.avg);
  const skyBar = (/** @type {HourSummary} */ h, /** @type {number} */ i) => {
    if (wetHour(h)) return `<i style="height:${height(/** @type {number} */ (h.rain))}%;background:${rainColor(Math.max(1, rateLevel(/** @type {number} */ (h.rain))))}"></i>`;
    if (h.rain == null && h.cloud == null) return `<i class="na"></i>`;
    const sun = sunshine[i];
    return sun >= 0.05 ? `<i class="sun" style="height:${sun * RAIN_ROOM}%"></i>` : `<i></i>`;
  };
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
        <div class="hb">${d.hours.map(skyBar).join("")}${rainPeak}</div>
        <div class="hb gb" style="height:${gustLane}px">${levels}${d.hours.map(gustBar).join("")}${gustPeak}</div>
      </div>
      <div class="hx">${ticks}</div>
    </div>`;
}

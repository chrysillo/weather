// @ts-check
// The week bar: one tall column per day with icon, temperature bar on a shared scale, rain, gusts and agreement.
import { LIMITS } from "../../config/constants.js";
import { agreeLevel, dayRainLevel, rainColor, tempColor } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { agreeGlyph, gustChip, rainPips } from "../glyphs.js";
import { degrees, mm, weekday, dayOfMonth, longDate } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

const BAR_H = 62;

/** Shared temperature scale for the week, rounded out to 5 °C. @param {DaySummary[]} days */
export function weekTempRange(days) {
  const lows = days.map((d) => d.tempMin.min ?? d.tempMin.avg ?? 0), highs = days.map((d) => d.tempMax.max ?? d.tempMax.avg ?? 0);
  return { lo: Math.floor(Math.min(...lows) / 5) * 5, hi: Math.ceil(Math.max(...highs) / 5) * 5 };
}

/** @param {DaySummary[]} days @param {number} selected index of the selected day; columns carry data-day for selection */
export function weekColumns(days, selected) {
  const { lo, hi } = weekTempRange(days), y = (/** @type {number} */ v) => ((hi - v) / (hi - lo || 1)) * BAR_H;
  const cols = days.map((d, i) => {
    const icon = dayIcon(d), tHi = d.tempMax.avg ?? 0, tLo = d.tempMin.avg ?? 0, top = y(tHi), bot = y(tLo), level = dayRainLevel(d.rain.avg);
    const flag = d.events.some((e) => e.models.length >= 2) ? `<span class="flag" aria-label="Weather events"></span>` : "";
    const snow = (d.snow.avg ?? 0) >= LIMITS.snow ? `<span class="rn" style="color:var(--snow)">${(d.snow.avg ?? 0).toFixed(1)}cm</span>` : "";
    return `<button type="button" class="col${i === selected ? " sel" : ""}" data-day="${i}" aria-pressed="${i === selected}" aria-label="${longDate(d.date)}">${flag}
      <span class="d">${i ? weekday(d.date) : "Today"}</span><span class="dd">${dayOfMonth(d.date)}</span>${weatherIcon(icon.kind, 28, icon.badge)}
      <span class="hi">${degrees(d.tempMax.avg)}</span>
      <svg width="12" height="${BAR_H}" aria-hidden="true"><defs><linearGradient id="wk-t${i}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${tempColor(tLo)}"/><stop offset="1" stop-color="${tempColor(tHi)}"/></linearGradient></defs>
        <rect x="2" y="0" width="8" height="${BAR_H}" rx="4" fill="var(--faint)"/><rect x="2" y="${top.toFixed(1)}" width="8" height="${Math.max(6, bot - top).toFixed(1)}" rx="4" fill="url(#wk-t${i})"/></svg>
      <span class="lo">${degrees(d.tempMin.avg)}</span>
      <span class="rn" style="color:${level ? rainColor(Math.max(2, level)) : "var(--soft)"}">${mm(d.rain.avg)}</span>${rainPips(d)}${snow}
      ${gustChip(d.gusts.avg)}${agreeGlyph(agreeLevel(d))}</button>`;
  }).join("");
  return `<div class="wk">${cols}</div>
    <div class="legend between"><span>°C</span><span>rain mm · <i class="pipkey"></i> models with rain</span><span>gust km/h · agreement</span></div>`;
}

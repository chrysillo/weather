// @ts-check
// Selected-day detail: icon, high/low, four measured scales with the model range, and the day's events.
import { LIMITS } from "../../config/constants.js";
import { clamp, gustColor, spreadLevel } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { agreeGlyph, eventChips, lineIcon } from "../glyphs.js";
import { degrees, longDate, mm, num, round } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").Stat} Stat */

/**
 * Horizontal scale: optional coloured zones, the lowest-to-highest model band, and a tick at the average.
 * @param {Stat} s @param {number} max @param {[number, number, string][]} zones @param {string} color
 */
export function scaleBar(s, max, zones, color) {
  const p = (/** @type {number|null} */ v) => clamp(((v ?? 0) / max) * 100, 0, 100);
  const z = zones.map(([a, b, c]) => `<i class="zone" style="left:${p(a)}%;width:${p(b) - p(a)}%;background:${c}"></i>`).join("");
  return `<div class="scale" aria-hidden="true">${z}<i class="band" style="left:${p(s.min)}%;width:${Math.max(1.5, p(s.max) - p(s.min))}%;background:${color}"></i><i class="avg" style="left:calc(${p(s.avg)}% - 1.5px)"></i></div>`;
}

/** @param {DaySummary} d */
export function dayPanel(d) {
  const icon = dayIcon(d), rainMax = Math.max(25, d.rain.max ?? 0);
  const row = (/** @type {string} */ ico, /** @type {string} */ label, /** @type {string} */ value, /** @type {string} */ unit, /** @type {string} */ bar, /** @type {number} */ level) =>
    `<div class="srow">${ico}<span class="k">${label}</span><span class="v">${value}<small>${unit}</small></span>${bar}${agreeGlyph(level)}</div>`;
  const snow = (d.snow.max ?? 0) > 0
    ? row(lineIcon("flake", 16, "var(--snow)"), "Snow", num(d.snow.avg, 1), "cm", scaleBar(d.snow, 5, [], "var(--snow)"), spreadLevel(d.snow, "snow")) : "";
  return `<section class="day" aria-label="${longDate(d.date)}">
    <div class="lbl">${longDate(d.date)}</div>
    <div class="dayh">${weatherIcon(icon.kind, 58, icon.badge)}<span class="big">${degrees(d.tempMax.avg)}<small> ${degrees(d.tempMin.avg)}</small></span></div>
    <div class="srows">
      ${row(lineIcon("drop", 16, "var(--r2)"), "Rain", mm(d.rain.avg), "mm", scaleBar(d.rain, rainMax, [[0, LIMITS.dayModerate, "var(--r1)"], [LIMITS.dayModerate, LIMITS.heavyRain, "var(--r2)"], [LIMITS.heavyRain, rainMax, "var(--r3)"]], "var(--r2)"), spreadLevel(d.rain, "rain"))}
      ${snow}
      ${row(lineIcon("wind", 16, gustColor(d.gusts.avg)), "Gusts", round(d.gusts.avg), "km/h", scaleBar(d.gusts, 90, [[0, LIMITS.gustStrong, "var(--g0)"], [LIMITS.gustStrong, LIMITS.gustGale, "var(--g1)"], [LIMITS.gustGale, 90, "var(--g2)"]], gustColor(d.gusts.avg)), spreadLevel(d.gusts, "gusts"))}
      ${row(lineIcon("sun", 16, "var(--sun)"), "Sun", num(d.sunshine.avg, 1), "h", scaleBar(d.sunshine, 8, [], "var(--sun)"), 0)}
      ${row(lineIcon("cloud", 16, "var(--cloud-line)"), "Cloud", round(d.cloud.avg), "%", scaleBar(d.cloud, 100, [], "var(--cloud-dark)"), 0)}
    </div>
    ${d.events.length ? eventChips(d.events) : ""}
  </section>`;
}

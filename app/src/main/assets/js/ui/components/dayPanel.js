// @ts-check
// Selected-day detail: icon, high/low, the day's events, then a scale per measure showing the model average.
// Model spread lives on the Models tab.
import { AXES, LIMITS } from "../../config/constants.js";
import { clamp, gustColor, hasSnow } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { coverageNote, eventChips, lineIcon } from "../glyphs.js";
import { degrees, longDate, mm, num, round } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {[number, number, string]} Zone from, to, colour */

/**
 * Horizontal scale: optional coloured zones and a bar filled to the average. Only the zones when there is no value.
 * @param {number|null} v @param {number} max @param {Zone[]} zones @param {string} color
 */
export function scaleBar(v, max, zones, color) {
  const p = (/** @type {number} */ x) => clamp((x / max) * 100, 0, 100);
  const z = zones.map(([a, b, c]) => `<i class="zone" style="left:${p(a)}%;width:${p(b) - p(a)}%;background:${c}"></i>`).join("");
  const fill = v == null ? "" : `<i class="fill" style="width:${Math.max(1.5, p(v))}%;background:${color}"></i>`;
  return `<div class="scale" aria-hidden="true">${z}${fill}</div>`;
}

/** @param {number} max */
const rainZones = (max) => /** @type {Zone[]} */ ([[0, LIMITS.dayModerate, "var(--r1)"], [LIMITS.dayModerate, LIMITS.heavyRain, "var(--r2)"], [LIMITS.heavyRain, max, "var(--r3)"]]);
/** @param {number} max */
const gustZones = (max) => /** @type {Zone[]} */ ([[0, LIMITS.gustStrong, "var(--g0)"], [LIMITS.gustStrong, LIMITS.gustGale, "var(--g1)"], [LIMITS.gustGale, max, "var(--g2)"]]);

/** @param {string} icon @param {string} label @param {string} value @param {string} unit @param {string} bar */
const row = (icon, label, value, unit, bar) =>
  `<div class="srow">${icon}<span class="k">${label}</span><span class="v">${value}<small>${unit}</small></span>${bar}</div>`;

/** @param {DaySummary} d @param {number} sunMax hours on the week's sunshine axis */
export function dayPanel(d, sunMax = AXES.sunshine) {
  const icon = dayIcon(d);
  const rainMax = Math.max(AXES.rainDay, d.rain.avg ?? 0), gustMax = Math.max(AXES.gusts, d.gusts.avg ?? 0), snowMax = Math.max(AXES.snow, d.snow.avg ?? 0);
  const rows = [
    row(lineIcon("drop", 16, "var(--r2)"), "Rain", mm(d.rain.avg), "mm", scaleBar(d.rain.avg, rainMax, rainZones(rainMax), "var(--r2)")),
    hasSnow(d) ? row(lineIcon("flake", 16, "var(--snow)"), "Snow", num(d.snow.avg, 1), "cm", scaleBar(d.snow.avg, snowMax, [], "var(--snow)")) : "",
    row(lineIcon("wind", 16, gustColor(d.gusts.avg)), "Gusts", round(d.gusts.avg), "km/h", scaleBar(d.gusts.avg, gustMax, gustZones(gustMax), gustColor(d.gusts.avg))),
    row(lineIcon("sun", 16, "var(--sun)"), "Sun", num(d.sunshine.avg, 1), "h", scaleBar(d.sunshine.avg, sunMax, [], "var(--sun)")),
    row(lineIcon("cloud", 16, "var(--cloud-line)"), "Cloud", round(d.cloud.avg), "% day", scaleBar(d.cloud.avg, AXES.cloud, [], "var(--cloud-dark)")),
  ];
  return `<section class="day" aria-label="${longDate(d.date)}">
    <div class="lbl">${longDate(d.date)}${coverageNote(d)}</div>
    <div class="dayh">${weatherIcon(icon, 58)}<span class="big">${degrees(d.tempMax.avg)}<small> ${degrees(d.tempMin.avg)}</small></span></div>
    ${eventChips(d.events)}
    <div class="srows">${rows.join("")}</div>
  </section>`;
}

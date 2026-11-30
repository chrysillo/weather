// @ts-check
import { LIMITS } from "../config/constants.js";
import { spreadLevel } from "../ui/scales.js";
import { modelLegend } from "../ui/glyphs.js";
import { smallMultiple } from "../ui/components/laneChart.js";
import { modelTypeGrid } from "../ui/components/modelTypeGrid.js";
import { diffGrid } from "../ui/components/numGrid.js";
import { weekTempRange } from "../ui/components/weekColumns.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */

/** Models tab: each model's line per measure with agreement strips, weather type by model, and who differs from the average. @param {DaySummary[]} days @param {number} selected */
export function modelsView(days, selected) {
  const { lo, hi } = weekTempRange(days);
  const tTicks = [lo, (lo + hi) / 2, hi];
  const rainHi = Math.max(10, Math.ceil(Math.max(...days.map((d) => d.rain.max ?? 0)) / 10) * 10);
  const chart = (/** @type {Parameters<typeof smallMultiple>[1]} */ o) => `<section class="sec">${smallMultiple(days, o)}</section>`;
  return `${modelLegend()}
    ${chart({ key: "tempMax", title: "High", unit: "°C", lo, hi, ticks: tTicks, spread: (d) => spreadLevel(d.tempMax, "tempMax") })}
    ${chart({ key: "tempMin", title: "Low", unit: "°C", lo, hi, ticks: tTicks, spread: (d) => spreadLevel(d.tempMin, "tempMin") })}
    ${chart({ key: "rain", title: "Rain", unit: "mm", lo: 0, hi: rainHi, ticks: [0, rainHi / 2, rainHi], thresholds: [[LIMITS.heavyRain, "heavy", "var(--r3)"]], spread: (d) => spreadLevel(d.rain, "rain") })}
    ${days.some((d) => (d.snow.max ?? 0) > 0) ? chart({ key: "snow", title: "Snow", unit: "cm", lo: 0, hi: Math.max(2, Math.ceil(Math.max(...days.map((d) => d.snow.max ?? 0)))), ticks: [0], spread: (d) => spreadLevel(d.snow, "snow") }) : ""}
    ${chart({ key: "gusts", title: "Gusts", unit: "km/h", lo: 0, hi: 90, ticks: [0, 45, 90], thresholds: [[LIMITS.gustStrong, "strong", "var(--g1)"], [LIMITS.gustGale, "gale", "var(--g2)"]], spread: (d) => spreadLevel(d.gusts, "gusts") })}
    ${chart({ key: "cloud", title: "Cloud", unit: "% daily mean", lo: 0, hi: 100, ticks: [0, 50, 100] })}
    <div class="legend"><span><i class="sq" style="background:var(--a1)"></i>some disagreement</span><span><i class="sq" style="background:var(--a2)"></i>models split</span><span>band = lowest to highest model</span></div>
    <section class="sec rule"><div class="sech"><span class="lbl">Weather type by model</span><span>ring = furthest out on rain</span></div>${modelTypeGrid(days)}</section>
    <section class="sec rule"><div class="sech"><span class="lbl">Who differs · rain mm</span></div>${diffGrid(days, "rain", selected)}</section>
    <section class="sec"><div class="sech"><span class="lbl">Who differs · gusts km/h</span></div>${diffGrid(days, "gusts", selected)}</section>
    <section class="sec"><div class="sech"><span class="lbl">Who differs · high °C</span></div>${diffGrid(days, "tempMax", selected)}</section>
    <section class="sec"><div class="sech"><span class="lbl">Who differs · low °C</span></div>${diffGrid(days, "tempMin", selected)}</section>`;
}

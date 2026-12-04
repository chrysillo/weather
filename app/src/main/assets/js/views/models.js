// @ts-check
import { AXES, LIMITS } from "../config/constants.js";
import { gustAxis, hasSnow, rainAxis, snowAxis, spreadLevel, sunAxis } from "../ui/scales.js";
import { modelLegend } from "../ui/glyphs.js";
import { smallMultiple } from "../ui/components/laneChart.js";
import { modelTypeGrid } from "../ui/components/modelTypeGrid.js";
import { eventGrid } from "../ui/components/eventGrid.js";
import { diffGrid } from "../ui/components/numGrid.js";
import { weekTempRange } from "../ui/components/weekColumns.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */

/** Models screen: each model's line per measure with agreement strips, weather type by model, and who differs from the average. @param {DaySummary[]} days @param {number} selected */
export function modelsView(days, selected) {
  const { lo, hi } = weekTempRange(days);
  const tTicks = [lo, (lo + hi) / 2, hi];
  const rainHi = rainAxis(days), gustHi = gustAxis(days);
  // As on the home screen, a level's dashed line shows only when some model's line reaches it.
  const reached = (/** @type {[number, string, string][]} */ levels, /** @type {"rain"|"gusts"} */ key) => levels.filter(([v]) => days.some((d) => (d[key].max ?? 0) >= v));
  const chart = (/** @type {Parameters<typeof smallMultiple>[1]} */ o) => `<section class="sec">${smallMultiple(days, o)}</section>`;
  return `${modelLegend()}
    ${chart({ key: "tempMax", title: "High", unit: "°C", lo, hi, ticks: tTicks, spread: (d) => spreadLevel(d.tempMax, "tempMax") })}
    ${chart({ key: "tempMin", title: "Low", unit: "°C", lo, hi, ticks: tTicks, spread: (d) => spreadLevel(d.tempMin, "tempMin") })}
    ${chart({ key: "rain", title: "Rain", unit: "mm", lo: 0, hi: rainHi, ticks: [0, rainHi / 2, rainHi], thresholds: reached([[LIMITS.heavyRain, "heavy", "var(--r3)"]], "rain"), spread: (d) => spreadLevel(d.rain, "rain") })}
    ${days.some(hasSnow) ? chart({ key: "snow", title: "Snow", unit: "cm", lo: 0, hi: snowAxis(days), ticks: [0], spread: (d) => spreadLevel(d.snow, "snow") }) : ""}
    ${chart({ key: "gusts", title: "Gusts", unit: "mph", lo: 0, hi: gustHi, ticks: [0, gustHi / 2, gustHi], thresholds: reached([[LIMITS.gustStrong, "strong", "var(--g1)"], [LIMITS.gustGale, "gale", "var(--g2)"]], "gusts"), spread: (d) => spreadLevel(d.gusts, "gusts") })}
    ${chart({ key: "cloud", title: "Cloud", unit: "%", lo: 0, hi: AXES.cloud, ticks: [0, AXES.cloud / 2, AXES.cloud], spread: (d) => spreadLevel(d.cloud, "cloud") })}
    ${chart({ key: "sunshine", title: "Sunshine", unit: "hours", lo: 0, hi: sunAxis(days), ticks: [0, sunAxis(days)] })}
    <div class="legend"><span><i class="sq" style="background:var(--a1)"></i>some disagreement</span><span><i class="sq" style="background:var(--a2)"></i>models split</span><span>band = lowest to highest model</span></div>
    <section class="sec rule"><div class="sech"><span class="lbl">Weather type by model</span></div>${modelTypeGrid(days)}</section>
    <section class="sec rule"><div class="sech"><span class="lbl">Weather events by model</span></div>${eventGrid(days, selected)}</section>
    <section class="sec rule"><div class="sech"><span class="lbl">Who differs · rain mm</span></div>${diffGrid(days, "rain", selected)}</section>
    <section class="sec"><div class="sech"><span class="lbl">Who differs · gusts mph</span></div>${diffGrid(days, "gusts", selected)}</section>
    <section class="sec"><div class="sech"><span class="lbl">Who differs · high °C</span></div>${diffGrid(days, "tempMax", selected)}</section>
    <section class="sec"><div class="sech"><span class="lbl">Who differs · low °C</span></div>${diffGrid(days, "tempMin", selected)}</section>`;
}

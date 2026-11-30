// @ts-check
// Numbers grid: one row per measure or model, one column per day, each value printed on a tile whose colour carries the meaning.
import { LIMITS, MODELS } from "../../config/constants.js";
import { clamp, dayRainLevel, gustColor, gustLevel, rainColor, tempColor } from "../scales.js";
import { mm, num, round, weekday } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {{ text: string, bg: string, light?: boolean }} Tile */
/** @typedef {{ label: string, unit?: string, color?: string, tiles: Tile[] }} GridRow */

/** @param {string} color @param {number} f share of the colour over the faint ground, 0-1 */
const tint = (color, f) => `color-mix(in srgb, ${color} ${Math.round(clamp(f, 0, 1) * 100)}%, var(--faint))`;

/** Generic grid. @param {DaySummary[]} days @param {GridRow[]} rows @param {number} selected */
export function numGrid(days, rows, selected) {
  const head = `<span></span>` + days.map((d, i) => `<span class="dh${i === selected ? " on" : ""}">${weekday(d.date)}</span>`).join("");
  const body = rows.map((r) => `<span class="rl"${r.color ? ` style="color:${r.color}"` : ""}>${r.label}${r.unit ? `<small>${r.unit}</small>` : ""}</span>`
    + r.tiles.map((t) => `<span class="tile${t.light ? " strong" : ""}" style="background:${t.bg}">${t.text}</span>`).join("")).join("");
  return `<div class="ng" style="grid-template-columns:40px repeat(${days.length},1fr)">${head}${body}</div>`;
}

/** Values variant: the week's model averages, shaded by the shared scales. @param {DaySummary[]} days @param {number} selected */
export function valueGrid(days, selected) {
  /** @type {GridRow[]} */
  const rows = [
    { label: "High", unit: "°C", tiles: days.map((d) => ({ text: round(d.tempMax.avg), bg: tint(tempColor(d.tempMax.avg), 0.6) })) },
    { label: "Low", unit: "°C", tiles: days.map((d) => ({ text: round(d.tempMin.avg), bg: tint(tempColor(d.tempMin.avg), 0.6) })) },
    { label: "Rain", unit: "mm", tiles: days.map((d) => { const l = dayRainLevel(d.rain.avg); return { text: mm(d.rain.avg), bg: l ? tint(rainColor(l), l === 1 ? 0.7 : 0.85) : "var(--faint)", light: l === 3 }; }) },
    ...(days.some((d) => (d.snow.max ?? 0) > 0) ? [{ label: "Snow", unit: "cm", tiles: days.map((d) => (d.snow.avg ?? 0) >= 0.05 ? { text: num(d.snow.avg, 1), bg: tint("var(--snow)", 0.3 + (d.snow.avg ?? 0) / 2) } : { text: "·", bg: "var(--faint)" }) }] : []),
    { label: "Gusts", unit: "km/h", tiles: days.map((d) => gustLevel(d.gusts.avg) ? { text: round(d.gusts.avg), bg: gustColor(d.gusts.avg), light: true } : { text: round(d.gusts.avg), bg: tint("var(--g0)", 0.3 + (0.5 * (d.gusts.avg ?? 0)) / LIMITS.gustStrong) }) },
    { label: "Sun", unit: "h", tiles: days.map((d) => ({ text: num(d.sunshine.avg, 1), bg: tint("var(--sun)", ((d.sunshine.avg ?? 0) / 8) * 0.8) })) },
    { label: "Cloud", unit: "%", tiles: days.map((d) => ({ text: round(d.cloud.avg), bg: tint("var(--cloud-dark)", ((d.cloud.avg ?? 0) / 100) * 0.7) })) },
  ];
  return numGrid(days, rows, selected);
}

/** The diverging colour pairs used by the differences variant. */
export const DIFF = {
  rain: { scale: 8, more: "var(--r2)", less: "var(--sun)", words: ["wetter", "drier"], dp: 1, unit: "mm" },
  gusts: { scale: 15, more: "var(--g1)", less: "var(--cloud-line)", words: ["windier", "calmer"], dp: 0, unit: "km/h" },
  tempMax: { scale: 3, more: "rgb(240,138,60)", less: "rgb(76,143,208)", words: ["warmer", "colder"], dp: 1, unit: "°C" },
  tempMin: { scale: 3, more: "rgb(240,138,60)", less: "rgb(76,143,208)", words: ["warmer", "colder"], dp: 1, unit: "°C" },
};

/** Differences variant: each model against the average of all models. @param {DaySummary[]} days @param {keyof typeof DIFF} key @param {number} selected */
export function diffGrid(days, key, selected) {
  const c = DIFF[key];
  /** @type {GridRow[]} */
  const rows = MODELS.map((m) => ({ label: m.short, color: m.color, tiles: days.map((d) => {
    const v = d[key].models[m.id], avg = d[key].avg;
    if (v == null || avg == null) return { text: "–", bg: "var(--faint)" };
    const dv = v - avg, f = clamp(Math.abs(dv) / c.scale, 0, 1);
    const text = Math.abs(dv) < (c.dp ? 0.1 : 1) ? "·" : `${dv > 0 ? "+" : "−"}${Math.abs(dv).toFixed(c.dp)}`;
    return { text, bg: `color-mix(in srgb, ${dv >= 0 ? c.more : c.less} ${Math.round(f * 75)}%, var(--faint))`, light: f > 0.6 };
  }) }));
  return numGrid(days, rows, selected)
    + `<div class="legend"><span><i style="background:${c.more}"></i>${c.words[0]}</span><span><i style="background:${c.less}"></i>${c.words[1]}</span><span>vs the model average</span></div>`;
}

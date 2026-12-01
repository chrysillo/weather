// @ts-check
// Numbers grid: one row per measure or model, one column per day, each value printed on a tile whose colour carries the meaning.
import { LIMITS, MODELS } from "../../config/constants.js";
import { clamp, dayRainLevel, gustColor, gustInk, gustLevel, hasSnow, rainColor, sunAxis, tempColor } from "../scales.js";
import { mm, num, round, weekday } from "../format.js";
import { esc } from "../dom.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {{ text: string, bg: string, light?: boolean, ink?: string }} Tile */
/** @typedef {{ label: string, unit?: string, color?: string, tiles: Tile[] }} GridRow */

/** @param {string} color @param {number} f share of the colour over the faint ground, 0-1 */
const tint = (color, f) => `color-mix(in srgb, ${color} ${Math.round(clamp(f, 0, 1) * 100)}%, var(--faint))`;
/** Tile for a day with no value. */
const EMPTY = { text: "–", bg: "var(--faint)" };
/** Share of colour for the lightest and darkest tiles. */
const TINT = { temp: 0.6, rainLight: 0.7, rain: 0.85, base: 0.3, gust: 0.5, sun: 0.8, cloud: 0.7 };

/** Generic grid. @param {DaySummary[]} days @param {GridRow[]} rows @param {number} selected */
export function numGrid(days, rows, selected) {
  const head = `<span></span>` + days.map((d, i) => `<span class="dh${i === selected ? " on" : ""}">${weekday(d.date)}</span>`).join("");
  const label = (/** @type {GridRow} */ r) => `<span class="rl"${r.color ? ` style="color:${r.color}"` : ""}>${esc(r.label)}${r.unit ? `<small>${esc(r.unit)}</small>` : ""}</span>`;
  const tile = (/** @type {Tile} */ t) => `<span class="tile${t.light ? " strong" : ""}" style="background:${t.bg}${t.ink ? `;color:${t.ink}` : ""}">${esc(t.text)}</span>`;
  const body = rows.map((r) => label(r) + r.tiles.map(tile).join("")).join("");
  return `<div class="ng" style="grid-template-columns:40px repeat(${days.length},1fr)">${head}${body}</div>`;
}

/** @param {number|null} t @returns {Tile} */
const tempTile = (t) => (t == null ? EMPTY : { text: round(t), bg: tint(tempColor(t), TINT.temp) });
/** @param {number|null} v @returns {Tile} */
function rainTile(v) {
  if (v == null) return EMPTY;
  const l = dayRainLevel(v);
  return { text: mm(v), bg: l ? tint(rainColor(l), l === 1 ? TINT.rainLight : TINT.rain) : "var(--faint)", light: l === 3 };
}
/** @param {number|null} v @returns {Tile} */
const snowTile = (v) => (v == null ? EMPTY : v >= 0.05 ? { text: num(v, 1), bg: tint("var(--snow)", TINT.base + v / 2) } : { text: "·", bg: "var(--faint)" });
/** @param {number|null} v @returns {Tile} */
function gustTile(v) {
  if (v == null) return EMPTY;
  return gustLevel(v) ? { text: round(v), bg: gustColor(v), ink: gustInk(v) } : { text: round(v), bg: tint("var(--g0)", TINT.base + (TINT.gust * v) / LIMITS.gustStrong) };
}

/** Values variant: the week's model averages, shaded by the shared scales. @param {DaySummary[]} days @param {number} selected */
export function valueGrid(days, selected) {
  const sunHi = sunAxis(days);
  /** @type {GridRow[]} */
  const rows = [
    { label: "High", unit: "°C", tiles: days.map((d) => tempTile(d.tempMax.avg)) },
    { label: "Low", unit: "°C", tiles: days.map((d) => tempTile(d.tempMin.avg)) },
    { label: "Rain", unit: "mm", tiles: days.map((d) => rainTile(d.rain.avg)) },
    ...(days.some(hasSnow) ? [{ label: "Snow", unit: "cm", tiles: days.map((d) => snowTile(d.snow.avg)) }] : []),
    { label: "Gusts", unit: "mph", tiles: days.map((d) => gustTile(d.gusts.avg)) },
    { label: "Sun", unit: "h", tiles: days.map((d) => (d.sunshine.avg == null ? EMPTY : { text: num(d.sunshine.avg, 1), bg: tint("var(--sun)", (d.sunshine.avg / sunHi) * TINT.sun) })) },
    { label: "Cloud", unit: "% day", tiles: days.map((d) => (d.cloud.avg == null ? EMPTY : { text: round(d.cloud.avg), bg: tint("var(--cloud-dark)", (d.cloud.avg / 100) * TINT.cloud) })) },
  ];
  return numGrid(days, rows, selected);
}

/** The diverging colour pairs used by the differences variant. */
export const DIFF = {
  rain: { scale: 8, more: "var(--r2)", less: "var(--sun)", words: ["wetter", "drier"], dp: 1, unit: "mm" },
  gusts: { scale: 10, more: "var(--g1)", less: "var(--cloud-line)", words: ["windier", "calmer"], dp: 0, unit: "mph" },
  tempMax: { scale: 3, more: "rgb(240,138,60)", less: "rgb(76,143,208)", words: ["warmer", "colder"], dp: 1, unit: "°C" },
  tempMin: { scale: 3, more: "rgb(240,138,60)", less: "rgb(76,143,208)", words: ["warmer", "colder"], dp: 1, unit: "°C" },
};

/** Differences variant: each model against the average of all models. @param {DaySummary[]} days @param {keyof typeof DIFF} key @param {number} selected */
export function diffGrid(days, key, selected) {
  const c = DIFF[key];
  /** @type {GridRow[]} */
  const rows = MODELS.map((m) => ({ label: m.short, color: m.color, tiles: days.map((d) => {
    const v = d[key].models[m.id], avg = d[key].avg;
    if (v == null || avg == null) return EMPTY;
    const dv = v - avg, f = clamp(Math.abs(dv) / c.scale, 0, 1);
    const text = Math.abs(dv) < (c.dp ? 0.1 : 1) ? "·" : `${dv > 0 ? "+" : "−"}${Math.abs(dv).toFixed(c.dp)}`;
    return { text, bg: `color-mix(in srgb, ${dv >= 0 ? c.more : c.less} ${Math.round(f * 75)}%, var(--faint))`, light: f > 0.6 };
  }) }));
  return numGrid(days, rows, selected)
    + `<div class="legend"><span><i style="background:${c.more}"></i>${c.words[0]}</span><span><i style="background:${c.less}"></i>${c.words[1]}</span><span>vs the model average</span></div>`;
}

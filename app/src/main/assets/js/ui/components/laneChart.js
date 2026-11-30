// @ts-check
// Stacked chart lanes sharing one day axis. "range" mode draws the lowest-to-highest model band with a line at the average;
// "models" mode draws one dot per model, each model in a fixed slot of the day column.
import { LIMITS, MODELS } from "../../config/constants.js";
import { AGREE_COLORS, agreeLevel, dayRainLevel, gustColor, gustLevel, rainColor, tempColor } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { weekday } from "../format.js";
import { weekTempRange } from "./weekColumns.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").Stat} Stat */
/** @typedef {(y: (v: number) => number, x: (i: number) => number) => string} Draw */
/** @typedef {{ title: string, unit: string, height: number, lo: number, hi: number, ticks: number[], draw: Draw, thresholds?: [number, string, string][] }} Lane */

export const W = 332; // drawing width; the SVG scales to the screen
const LEFT = 26, GAP = 30;

/**
 * @param {DaySummary[]} days @param {Lane[]} lanes
 * @param {{ selected?: number, top?: number, foot?: (x: (i: number) => number, y0: number) => string, footHeight?: number, head?: (x: (i: number) => number) => string, label: string }} o
 */
export function laneChart(days, lanes, o) {
  const cw = (W - LEFT) / days.length, x = (/** @type {number} */ i) => LEFT + cw * i + cw / 2;
  let y0 = o.top ?? 14, s = "";
  for (const ln of lanes) {
    const y = (/** @type {number} */ v) => y0 + ln.height - ((v - ln.lo) / (ln.hi - ln.lo)) * ln.height;
    s += `<text class="b" x="0" y="${y0 - 6}">${ln.title} <tspan class="u">${ln.unit}</tspan></text>`;
    for (const v of ln.ticks) s += `<line x1="${LEFT}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${LEFT - 4}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
    for (const [v, label, col] of ln.thresholds ?? []) s += `<line x1="${LEFT}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${col}" stroke-dasharray="3 2.5"/><text x="${W}" y="${y(v) - 2.5}" text-anchor="end" style="fill:${col};font-weight:600">${label}</text>`;
    s += ln.draw(y, x);
    y0 += ln.height + GAP;
  }
  y0 -= GAP;
  const H = y0 + (o.footHeight ?? 0);
  const band = o.selected != null && o.selected >= 0 ? `<rect x="${LEFT + cw * o.selected}" y="0" width="${cw}" height="${H}" rx="4" fill="var(--faint)"/>` : "";
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label}">${band}${s}${o.head ? o.head(x) : ""}${o.foot ? o.foot(x, y0) : ""}</svg>`;
}

/** Band from lowest to highest model with a line at the average. @param {number} x @param {(v: number) => number} y @param {Stat} s @param {string} color */
export const rangeMark = (x, y, s, color, w = 9, avgColor = color) => s.min == null || s.max == null || s.avg == null ? "" :
  `<rect x="${x - w / 2}" y="${y(s.max)}" width="${w}" height="${Math.max(2.5, y(s.min) - y(s.max))}" rx="2" fill="${color}" opacity=".4"/><line x1="${x - w / 2 - 2}" x2="${x + w / 2 + 2}" y1="${y(s.avg)}" y2="${y(s.avg)}" stroke="${avgColor}" stroke-width="2.4" stroke-linecap="round"/>`;
/** One dot per model in fixed slots. @param {number} x @param {(v: number) => number} y @param {Stat} s */
export const modelDots = (x, y, s, hollow = false) => MODELS.map((m, k) => {
  const v = s.models[m.id];
  if (v == null) return "";
  const cx = (x + (k - 2) * 3.4).toFixed(1), cy = y(v).toFixed(1);
  return hollow ? `<circle cx="${cx}" cy="${cy}" r="2.2" fill="var(--bg)" stroke="${m.color}" stroke-width="1.3"/>` : `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${m.color}"/>`;
}).join("");
/** Whisker from lowest to highest model. @param {number} x @param {(v: number) => number} y @param {Stat} s */
const whisker = (x, y, s) => s.min == null || s.max == null ? "" :
  `<path d="M${x} ${y(s.max)}V${y(s.min)}M${x - 3} ${y(s.max)}h6M${x - 3} ${y(s.min)}h6" stroke="var(--ink)" stroke-width="1" fill="none"/>`;
const bar = (/** @type {number} */ x, /** @type {(v: number) => number} */ y, /** @type {number|null} */ v, /** @type {string} */ color) =>
  v == null ? "" : `<rect x="${x - 7}" y="${y(v)}" width="14" height="${Math.max(0, y(0) - y(v))}" rx="2" fill="${color}"/>`;

/** Week trends: temperature, rain, snow (only when forecast), gusts, cloud and sunshine. @param {DaySummary[]} days @param {"range"|"models"} mode @param {number} selected */
export function weekLanes(days, mode, selected) {
  const models = mode === "models", { lo, hi } = weekTempRange(days);
  const rainHi = Math.max(10, Math.ceil(Math.max(...days.map((d) => d.rain.max ?? 0)) / 10) * 10);
  const snowHi = Math.max(2, Math.ceil(Math.max(...days.map((d) => d.snow.max ?? 0))));
  /** @type {Lane[]} */
  const lanes = [
    { title: "Temperature", unit: "°C · high, low", height: 92, lo, hi, ticks: [...new Set([lo, 0, 10, hi])].filter((v) => v >= lo && v <= hi),
      draw: (y, x) => days.map((d, i) => models
        ? modelDots(x(i), y, d.tempMax) + modelDots(x(i), y, d.tempMin, true)
        : rangeMark(x(i), y, d.tempMax, tempColor(d.tempMax.avg)) + rangeMark(x(i), y, d.tempMin, tempColor(d.tempMin.avg))).join("") },
    { title: "Rain", unit: "mm per day", height: 62, lo: 0, hi: rainHi, ticks: [0, rainHi / 2, rainHi], thresholds: [[LIMITS.heavyRain, `heavy ${LIMITS.heavyRain}`, "var(--r3)"]],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.rain) : bar(x(i), y, d.rain.avg, rainColor(dayRainLevel(d.rain.avg))) + whisker(x(i), y, d.rain)).join("") },
    ...(days.some((d) => (d.snow.max ?? 0) > 0) ? [/** @type {Lane} */ ({ title: "Snow", unit: "cm per day", height: 30, lo: 0, hi: snowHi, ticks: [0, snowHi],
      draw: (y, x) => days.map((d, i) => (d.snow.max ?? 0) <= 0 ? "" : models ? modelDots(x(i), y, d.snow) : bar(x(i), y, d.snow.avg, "var(--snow)") + whisker(x(i), y, d.snow)).join("") })] : []),
    { title: "Gusts", unit: "km/h, strongest", height: 66, lo: 0, hi: 90, ticks: [0, 30, 60, 90],
      thresholds: [[LIMITS.gustStrong, "strong", "var(--g1)"], [LIMITS.gustGale, "gale", "var(--g2)"]],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.gusts) : rangeMark(x(i), y, d.gusts, gustColor(d.gusts.avg), 10, gustLevel(d.gusts.avg) ? gustColor(d.gusts.avg) : "var(--ink)")).join("") },
    { title: "Cloud", unit: "% daily mean", height: 40, lo: 0, hi: 100, ticks: [0, 100],
      draw: (y, x) => models
        ? MODELS.filter((m) => days.some((d) => d.cloud.models[m.id] != null)).map((m) => `<polyline fill="none" stroke="${m.color}" stroke-width="1.4" points="${days.map((d, i) => `${x(i)},${y(d.cloud.models[m.id] ?? 0)}`).join(" ")}"/>`).join("")
        : `<path d="M${days.map((d, i) => `${x(i)},${y(d.cloud.max ?? 0)}`).join("L")}L${days.map((d, i) => `${x(i)},${y(d.cloud.min ?? 0)}`).reverse().join("L")}Z" fill="var(--cloud-dark)" opacity=".3"/><polyline fill="none" stroke="var(--cloud-line)" stroke-width="2" points="${days.map((d, i) => `${x(i)},${y(d.cloud.avg ?? 0)}`).join(" ")}"/>` },
    { title: "Sunshine", unit: "hours", height: 34, lo: 0, hi: 8, ticks: [0, 8],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.sunshine) : bar(x(i), y, d.sunshine.avg, "var(--sun)")).join("") },
  ];
  return laneChart(days, lanes, {
    selected, top: 46, footHeight: 30, label: "Week trends for temperature, rain, gusts, cloud and sunshine",
    head: (x) => days.map((d, i) => `<text class="b" x="${x(i)}" y="9" text-anchor="middle">${weekday(d.date)}</text><g transform="translate(${x(i) - 9} 13)">${weatherIcon(dayIcon(d).kind, 18)}</g>`).join(""),
    foot: (x, y0) => `<text x="0" y="${y0 + 24}" class="u">agree</text>` + days.map((d, i) => {
      const l = agreeLevel(d);
      return [0, 1, 2].map((k) => `<rect x="${x(i) - 8 + k * 5.5}" y="${y0 + 18}" width="4.5" height="3" rx="1" fill="${k < 3 - l ? AGREE_COLORS[l] : "var(--faint)"}"/>`).join("");
    }).join(""),
  });
}

/** One measure, one line per model, a band from lowest to highest, and an agreement strip per day.
 * @param {DaySummary[]} days @param {{ key: "tempMax"|"tempMin"|"rain"|"snow"|"gusts"|"cloud", title: string, unit: string, lo: number, hi: number, ticks: number[], thresholds?: [number, string, string][], spread?: (d: DaySummary) => number }} o */
export function smallMultiple(days, o) {
  const s = (/** @type {DaySummary} */ d) => d[o.key];
  return laneChart(days, [{ title: o.title, unit: o.unit, height: 64, lo: o.lo, hi: o.hi, ticks: o.ticks, thresholds: o.thresholds,
    draw: (y, x) => `<path d="M${days.map((d, i) => `${x(i)},${y(s(d).max ?? 0)}`).join("L")}L${days.map((d, i) => `${x(i)},${y(s(d).min ?? 0)}`).reverse().join("L")}Z" fill="var(--ink)" opacity=".07"/>`
      + MODELS.filter((m) => days.some((d) => s(d).models[m.id] != null)).map((m) => `<polyline fill="none" stroke="${m.color}" stroke-width="1.6" stroke-linejoin="round" points="${days.map((d, i) => `${x(i)},${y(s(d).models[m.id] ?? 0)}`).join(" ")}"/>`).join("") }], {
    top: 14, footHeight: o.spread ? 14 : 4, label: `${o.title} for each model`,
    foot: o.spread ? (x, y0) => days.map((d, i) => `<rect x="${x(i) - (W - LEFT) / days.length / 2 + 2}" y="${y0 + 6}" width="${(W - LEFT) / days.length - 4}" height="5" rx="2" fill="${["var(--faint)", "var(--a1)", "var(--a2)"][/** @type {(d: DaySummary) => number} */ (o.spread)(d)]}"/>`).join("") : undefined,
  });
}

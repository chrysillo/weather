// @ts-check
// Stacked chart lanes sharing one day axis. "range" mode draws the lowest-to-highest model band with a line at the average;
// "models" mode draws one dot per model, each model in a fixed slot of the day column.
import { AXES, LIMITS, MODELS } from "../../config/constants.js";
import { dayRainLevel, gustAxis, hasSnow, rainAxis, rainColor, snowAxis, sunAxis, tempColor } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { gustFill } from "../glyphs.js";
import { weekday } from "../format.js";
import { esc } from "../dom.js";
import { weekTempRange } from "./weekColumns.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").Stat} Stat */
/** @typedef {(y: (v: number) => number, x: (i: number) => number) => string} Draw */
/** @typedef {{ title: string, unit: string, height: number, lo: number, hi: number, ticks: number[], draw: Draw, thresholds?: [number, string, string][] }} Lane */

export const W = 332; // drawing width; the SVG scales to the screen
const LEFT = 26, GAP = 42; // GAP leaves each lane's title its own line, clear of the lane above and its own top tick
/** Week chart layout: room for weekday and icon above. */
const WEEK_TOP = 58, WEEK_FOOT = 6;
const SLOT = 3.4; // spacing of model dots within a day column
const MARK_SHARE = 0.55; // range marks and bars take this share of a day column's width

/** Runs of consecutive days that have a value, as [index, value] pairs. A model with no data on a day breaks its line.
 * @param {(number|null|undefined)[]} vals */
function runs(vals) {
  /** @type {[number, number][][]} */
  const out = [];
  /** @type {[number, number][]} */
  let cur = [];
  vals.forEach((v, i) => {
    if (v == null) { if (cur.length) out.push(cur); cur = []; } else cur.push([i, v]);
  });
  if (cur.length) out.push(cur);
  return out;
}

/** Line through the days that have values, broken where they don't; a lone day gets a dot.
 * @param {(number|null|undefined)[]} vals @param {(i: number) => number} x @param {(v: number) => number} y @param {string} attrs */
export const brokenLine = (vals, x, y, attrs) => runs(vals).map((r) => r.length === 1
  ? `<circle cx="${x(r[0][0])}" cy="${y(r[0][1])}" r="1.8" ${attrs.replace(/stroke=/, "fill=")}/>`
  : `<polyline fill="none" ${attrs} points="${r.map(([i, v]) => `${x(i)},${y(v)}`).join(" ")}"/>`).join("");

/** Shaded lowest-to-highest band, broken where no model has data.
 * @param {import("../../types.js").Stat[]} stats @param {(i: number) => number} x @param {(v: number) => number} y @param {string} attrs */
export function brokenBand(stats, x, y, attrs) {
  const ok = stats.map((s) => (s.min != null && s.max != null ? 0 : null));
  return runs(ok).filter((r) => r.length > 1).map((r) => {
    const top = r.map(([i]) => `${x(i)},${y(/** @type {number} */ (stats[i].max))}`);
    const bot = r.map(([i]) => `${x(i)},${y(/** @type {number} */ (stats[i].min))}`).reverse();
    return `<path d="M${[...top, ...bot].join("L")}Z" ${attrs}/>`;
  }).join("");
}

/**
 * @param {DaySummary[]} days @param {Lane[]} lanes
 * @param {{ selected?: number, top?: number, foot?: (x: (i: number) => number, y0: number) => string, footHeight?: number, head?: (x: (i: number) => number) => string, label: string }} o
 */
export function laneChart(days, lanes, o) {
  const cw = (W - LEFT) / days.length, x = (/** @type {number} */ i) => LEFT + cw * i + cw / 2;
  let y0 = o.top ?? 14, s = "";
  for (const ln of lanes) {
    const y = (/** @type {number} */ v) => y0 + ln.height - ((v - ln.lo) / (ln.hi - ln.lo)) * ln.height;
    s += `<text class="b" x="0" y="${y0 - 13}">${esc(ln.title)} <tspan class="u">${esc(ln.unit)}</tspan></text>`;
    for (const v of ln.ticks) s += `<line x1="${LEFT}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${LEFT - 4}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
    // A threshold past the lane's axis (heavy rain on a week topping out at 10 mm) would draw over the lane above.
    for (const [v, label, col] of (ln.thresholds ?? []).filter(([v]) => v >= ln.lo && v <= ln.hi)) s += `<line x1="${LEFT}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${col}" stroke-dasharray="3 2.5"/><text x="${W}" y="${y(v) - 2.5}" text-anchor="end" style="fill:${col};font-weight:600">${esc(label)}</text>`;
    s += ln.draw(y, x);
    y0 += ln.height + GAP;
  }
  y0 -= GAP;
  const H = y0 + (o.footHeight ?? 0);
  const band = o.selected != null && o.selected >= 0 ? `<rect x="${LEFT + cw * o.selected}" y="0" width="${cw}" height="${H}" rx="4" fill="var(--faint)"/>` : "";
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}">${band}${s}${o.head ? o.head(x) : ""}${o.foot ? o.foot(x, y0) : ""}</svg>`;
}

/** One dot per model in fixed slots, centred on the column whatever the number of models. @param {number} x @param {(v: number) => number} y @param {Stat} s */
export const modelDots = (x, y, s, hollow = false) => MODELS.map((m, k) => {
  const v = s.models[m.id];
  if (v == null) return "";
  const cx = (x + (k - (MODELS.length - 1) / 2) * SLOT).toFixed(1), cy = y(v).toFixed(1);
  return hollow ? `<circle cx="${cx}" cy="${cy}" r="2.2" fill="var(--bg)" stroke="${m.color}" stroke-width="1.3"/>` : `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${m.color}"/>`;
}).join("");
const bar = (/** @type {number} */ x, /** @type {(v: number) => number} */ y, /** @type {number|null} */ v, /** @type {string} */ color, w = 14) =>
  v == null ? "" : `<rect x="${x - w / 2}" y="${y(v)}" width="${w}" height="${Math.max(0, y(0) - y(v))}" rx="2" fill="${color}"/>`;

/** Week trends: temperature, rain, snow (only when forecast), gusts, cloud and sunshine. @param {DaySummary[]} days @param {"range"|"models"} mode @param {number} selected */
export function weekLanes(days, mode, selected) {
  const models = mode === "models", { lo, hi } = weekTempRange(days);
  const rainHi = rainAxis(days), snowHi = snowAxis(days), gustHi = gustAxis(days), sunHi = sunAxis(days);
  const mw = ((W - LEFT) / days.length) * MARK_SHARE;
  const cloudLines = (/** @type {(v: number) => number} */ y, /** @type {(i: number) => number} */ x) => MODELS
    .map((m) => brokenLine(days.map((d) => d.cloud.models[m.id]), x, y, `stroke="${m.color}" stroke-width="1.4"`)).join("");
  // Cover filled from 0 up to the average, so a fully overcast day reads as a solid grey lane.
  const cloudRange = (/** @type {(v: number) => number} */ y, /** @type {(i: number) => number} */ x) =>
    brokenBand(days.map((d) => ({ ...d.cloud, min: d.cloud.avg == null ? null : 0, max: d.cloud.avg })), x, y, `fill="var(--cloud)" opacity=".85"`)
    + brokenLine(days.map((d) => d.cloud.avg), x, y, `stroke="var(--cloud-line)" stroke-width="2"`);
  // High and low as two lines coloured along their length by the temperature scale.
  const tempLines = (/** @type {(v: number) => number} */ y, /** @type {(i: number) => number} */ x) => [
    { key: "hi", vals: days.map((d) => d.tempMax.avg), w: 2.2 }, { key: "lo", vals: days.map((d) => d.tempMin.avg), w: 2.2 },
  ].map(({ key, vals, w }) => vals.slice(1).map((v, k) => {
    const u = vals[k];
    if (u == null || v == null) return "";
    const id = `ln-${key}${k}`;
    return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x(k)}" y1="0" x2="${x(k + 1)}" y2="0"><stop offset="0" stop-color="${tempColor(u)}"/><stop offset="1" stop-color="${tempColor(v)}"/></linearGradient></defs>`
      + `<line x1="${x(k)}" y1="${y(u)}" x2="${x(k + 1)}" y2="${y(v)}" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round"/>`;
  }).join("")).join("") + tempPeak(y, x, days.map((d) => d.tempMax.avg), true) + tempPeak(y, x, days.map((d) => d.tempMin.avg), false);
  // The week's highest high above its line and lowest low below, as on the day chart.
  const tempPeak = (/** @type {(v: number) => number} */ y, /** @type {(i: number) => number} */ x, /** @type {(number|null)[]} */ vals, /** @type {boolean} */ top) => {
    const ok = vals.flatMap((v, i) => (v == null ? [] : [{ v, i }]));
    if (!ok.length) return "";
    const p = ok.reduce((a, b) => (top ? b.v > a.v : b.v < a.v) ? b : a);
    return `<text x="${x(p.i)}" y="${y(p.v) + (top ? -6 : 14)}" text-anchor="middle" style="font-weight:700;fill:var(--ink);paint-order:stroke;stroke:var(--bg);stroke-width:3px">${Math.round(p.v)}°</text>`;
  };
  /** @type {Lane[]} */
  const lanes = [
    { title: "Temperature", unit: "°C · high, low", height: 92, lo, hi, ticks: [...new Set([lo, 0, 10, hi])].filter((v) => v >= lo && v <= hi),
      draw: (y, x) => models
        ? days.map((d, i) => modelDots(x(i), y, d.tempMax) + modelDots(x(i), y, d.tempMin, true)).join("")
        : tempLines(y, x) },
    { title: "Rain", unit: "mm per day", height: 50, lo: 0, hi: rainHi, ticks: [0, rainHi / 2, rainHi], thresholds: [[LIMITS.heavyRain, `heavy ${LIMITS.heavyRain}`, "var(--r3)"]],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.rain) : bar(x(i), y, d.rain.avg, rainColor(dayRainLevel(d.rain.avg)), mw)).join("") },
    ...(days.some(hasSnow) ? [/** @type {Lane} */ ({ title: "Snow", unit: "cm per day", height: 30, lo: 0, hi: snowHi, ticks: [0, snowHi],
      draw: (y, x) => days.map((d, i) => !hasSnow(d) ? "" : models ? modelDots(x(i), y, d.snow) : bar(x(i), y, d.snow.avg, "var(--snow)", mw)).join("") })] : []),
    { title: "Gusts", unit: "mph, strongest", height: 50, lo: 0, hi: gustHi, ticks: [0, gustHi / 3, (gustHi * 2) / 3, gustHi],
      // Only the levels the drawn gusts reach: bars show the average, dots every model.
      thresholds: /** @type {[number, string, string][]} */ ([[LIMITS.gustStrong, "strong", "var(--g1)"], [LIMITS.gustGale, "gale", "var(--g2)"]])
        .filter(([v]) => days.some((d) => ((models ? d.gusts.max : d.gusts.avg) ?? 0) >= v)),
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.gusts) : bar(x(i), y, d.gusts.avg, gustFill(d.gusts.avg), mw)).join("") },
    { title: "Cloud", unit: "% daytime mean", height: 50, lo: 0, hi: AXES.cloud, ticks: [0, AXES.cloud], draw: models ? cloudLines : cloudRange },
    { title: "Sunshine", unit: "hours", height: 50, lo: 0, hi: sunHi, ticks: [0, sunHi],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.sunshine) : bar(x(i), y, d.sunshine.avg, "var(--sun)", mw)).join("") },
  ];
  return laneChart(days, lanes, {
    selected, top: WEEK_TOP, footHeight: WEEK_FOOT, label: "Week trends for temperature, rain, gusts, cloud and sunshine",
    head: (x) => days.map((d, i) => `<text class="b" x="${x(i)}" y="9" text-anchor="middle">${weekday(d.date)}</text><g transform="translate(${x(i) - 9} 13)">${weatherIcon(dayIcon(d), 18)}</g>`).join(""),
  });
}

/** Strip colour per spread level; "too few models" shows as agree-faint. */
const SPREAD_FILL = ["var(--faint)", "var(--a1)", "var(--a2)"];

/** One measure, one line per model, a band from lowest to highest, and an agreement strip per day.
 * @param {DaySummary[]} days @param {{ key: "tempMax"|"tempMin"|"rain"|"snow"|"gusts"|"cloud", title: string, unit: string, lo: number, hi: number, ticks: number[], thresholds?: [number, string, string][], spread?: (d: DaySummary) => number }} o */
export function smallMultiple(days, o) {
  const s = (/** @type {DaySummary} */ d) => d[o.key];
  return laneChart(days, [{ title: o.title, unit: o.unit, height: 64, lo: o.lo, hi: o.hi, ticks: o.ticks, thresholds: o.thresholds,
    draw: (y, x) => brokenBand(days.map(s), x, y, `fill="var(--ink)" opacity=".07"`)
      + MODELS.map((m) => brokenLine(days.map((d) => s(d).models[m.id]), x, y, `stroke="${m.color}" stroke-width="1.6" stroke-linejoin="round"`)).join("") }], {
    top: 22, footHeight: o.spread ? 14 : 4, label: `${o.title} for each model`,
    foot: o.spread ? (x, y0) => days.map((d, i) => `<rect x="${x(i) - (W - LEFT) / days.length / 2 + 2}" y="${y0 + 6}" width="${(W - LEFT) / days.length - 4}" height="5" rx="2" fill="${SPREAD_FILL[Math.max(0, /** @type {(d: DaySummary) => number} */ (o.spread)(d))]}"/>`).join("") : undefined,
  });
}

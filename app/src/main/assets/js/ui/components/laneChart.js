// @ts-check
// Stacked chart lanes sharing one day axis. "range" mode draws the lowest-to-highest model band with a line at the average;
// "models" mode draws one dot per model, each model in a fixed slot of the day column.
import { AXES, LIMITS, MODELS } from "../../config/constants.js";
import { AGREE_COLORS, agreeLevel, dayRainLevel, gustAxis, gustColor, hasSnow, rainAxis, rainColor, snowAxis, sunAxis, tempColor } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { weekday } from "../format.js";
import { esc } from "../dom.js";
import { weekTempRange } from "./weekColumns.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").Stat} Stat */
/** @typedef {(y: (v: number) => number, x: (i: number) => number) => string} Draw */
/** @typedef {{ title: string, unit: string, height: number, lo: number, hi: number, ticks: number[], draw: Draw, thresholds?: [number, string, string][] }} Lane */

export const W = 332; // drawing width; the SVG scales to the screen
const LEFT = 26, GAP = 30;
/** Week chart layout: room for weekday and icon above, agreement strip below. */
const WEEK_TOP = 46, WEEK_FOOT = 30;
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
    s += `<text class="b" x="0" y="${y0 - 6}">${esc(ln.title)} <tspan class="u">${esc(ln.unit)}</tspan></text>`;
    for (const v of ln.ticks) s += `<line x1="${LEFT}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${LEFT - 4}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
    for (const [v, label, col] of ln.thresholds ?? []) s += `<line x1="${LEFT}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${col}" stroke-dasharray="3 2.5"/><text x="${W}" y="${y(v) - 2.5}" text-anchor="end" style="fill:${col};font-weight:600">${esc(label)}</text>`;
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
/** Bar from the day's average low to its average high, shaded cold to warm like the week columns.
 * @param {number} x @param {(v: number) => number} y @param {number|null} lo @param {number|null} hi @param {number} w @param {number} i */
const tempSpan = (x, y, lo, hi, w, i) => lo == null || hi == null ? "" :
  `<defs><linearGradient id="ln-t${i}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${tempColor(lo)}"/><stop offset="1" stop-color="${tempColor(hi)}"/></linearGradient></defs>`
  + `<rect x="${x - w / 2}" y="${y(hi)}" width="${w}" height="${Math.max(3, y(lo) - y(hi))}" rx="3" fill="url(#ln-t${i})"/>`;
const bar = (/** @type {number} */ x, /** @type {(v: number) => number} */ y, /** @type {number|null} */ v, /** @type {string} */ color, w = 14) =>
  v == null ? "" : `<rect x="${x - w / 2}" y="${y(v)}" width="${w}" height="${Math.max(0, y(0) - y(v))}" rx="2" fill="${color}"/>`;

/** Agreement strip under each day: three segments, or a dashed faint strip when too few models. @param {number} x @param {number} y @param {number} level */
const agreeStrip = (x, y, level) => [0, 1, 2].map((k) =>
  `<rect x="${x - 8 + k * 5.5}" y="${y}" width="4.5" height="3" rx="1" fill="${level >= 0 && k < 3 - level ? AGREE_COLORS[level] : "var(--faint)"}"/>`).join("");

/** Week trends: temperature, rain, snow (only when forecast), gusts, cloud and sunshine. @param {DaySummary[]} days @param {"range"|"models"} mode @param {number} selected */
export function weekLanes(days, mode, selected) {
  const models = mode === "models", { lo, hi } = weekTempRange(days);
  const rainHi = rainAxis(days), snowHi = snowAxis(days), gustHi = gustAxis(days), sunHi = sunAxis(days);
  const mw = ((W - LEFT) / days.length) * MARK_SHARE;
  const cloudLines = (/** @type {(v: number) => number} */ y, /** @type {(i: number) => number} */ x) => MODELS
    .map((m) => brokenLine(days.map((d) => d.cloud.models[m.id]), x, y, `stroke="${m.color}" stroke-width="1.4"`)).join("");
  const cloudRange = (/** @type {(v: number) => number} */ y, /** @type {(i: number) => number} */ x) =>
    brokenBand(days.map((d) => d.cloud), x, y, `fill="var(--cloud-dark)" opacity=".3"`)
    + brokenLine(days.map((d) => d.cloud.avg), x, y, `stroke="var(--cloud-line)" stroke-width="2"`);
  /** @type {Lane[]} */
  const lanes = [
    { title: "Temperature", unit: "°C · high, low", height: 92, lo, hi, ticks: [...new Set([lo, 0, 10, hi])].filter((v) => v >= lo && v <= hi),
      draw: (y, x) => days.map((d, i) => models
        ? modelDots(x(i), y, d.tempMax) + modelDots(x(i), y, d.tempMin, true)
        : tempSpan(x(i), y, d.tempMin.avg, d.tempMax.avg, mw, i)).join("") },
    { title: "Rain", unit: "mm per day", height: 62, lo: 0, hi: rainHi, ticks: [0, rainHi / 2, rainHi], thresholds: [[LIMITS.heavyRain, `heavy ${LIMITS.heavyRain}`, "var(--r3)"]],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.rain) : bar(x(i), y, d.rain.avg, rainColor(dayRainLevel(d.rain.avg)), mw)).join("") },
    ...(days.some(hasSnow) ? [/** @type {Lane} */ ({ title: "Snow", unit: "cm per day", height: 30, lo: 0, hi: snowHi, ticks: [0, snowHi],
      draw: (y, x) => days.map((d, i) => !hasSnow(d) ? "" : models ? modelDots(x(i), y, d.snow) : bar(x(i), y, d.snow.avg, "var(--snow)", mw)).join("") })] : []),
    { title: "Gusts", unit: "km/h, strongest", height: 66, lo: 0, hi: gustHi, ticks: [0, gustHi / 3, (gustHi * 2) / 3, gustHi],
      thresholds: [[LIMITS.gustStrong, "strong", "var(--g1)"], [LIMITS.gustGale, "gale", "var(--g2)"]],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.gusts) : bar(x(i), y, d.gusts.avg, gustColor(d.gusts.avg), mw)).join("") },
    { title: "Cloud", unit: "% daytime mean", height: 40, lo: 0, hi: AXES.cloud, ticks: [0, AXES.cloud], draw: models ? cloudLines : cloudRange },
    { title: "Sunshine", unit: "hours", height: 34, lo: 0, hi: sunHi, ticks: [0, sunHi],
      draw: (y, x) => days.map((d, i) => models ? modelDots(x(i), y, d.sunshine) : bar(x(i), y, d.sunshine.avg, "var(--sun)", mw)).join("") },
  ];
  return laneChart(days, lanes, {
    selected, top: WEEK_TOP, footHeight: WEEK_FOOT, label: "Week trends for temperature, rain, gusts, cloud and sunshine",
    head: (x) => days.map((d, i) => `<text class="b" x="${x(i)}" y="9" text-anchor="middle">${weekday(d.date)}</text><g transform="translate(${x(i) - 9} 13)">${weatherIcon(dayIcon(d), 18)}</g>`).join(""),
    foot: (x, y0) => `<text x="0" y="${y0 + 24}" class="u">agree</text>` + days.map((d, i) => agreeStrip(x(i), y0 + 18, agreeLevel(d))).join(""),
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
    top: 14, footHeight: o.spread ? 14 : 4, label: `${o.title} for each model`,
    foot: o.spread ? (x, y0) => days.map((d, i) => `<rect x="${x(i) - (W - LEFT) / days.length / 2 + 2}" y="${y0 + 6}" width="${(W - LEFT) / days.length - 4}" height="5" rx="2" fill="${SPREAD_FILL[Math.max(0, /** @type {(d: DaySummary) => number} */ (o.spread)(d))]}"/>`).join("") : undefined,
  });
}

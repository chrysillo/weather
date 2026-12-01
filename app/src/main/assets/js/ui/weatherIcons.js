// @ts-check
// Weather icons as inline SVG, coloured through CSS tokens so they follow the theme.
// Rain intensity shows three ways at once: drop count, drop weight and cloud tone.
import { LIMITS } from "../config/constants.js";
import { isDrizzleCode, isShowerCode, isSnowCode, isThunderCode, majorityOf } from "../data/codes.js";
import { dayRainLevel } from "./scales.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */
/** @typedef {import("../types.js").HourSummary} HourSummary */
/** @typedef {"sun"|"moon"|"partSun"|"partMoon"|"cloud"|"fog"|"drizzle"|"rainLight"|"rainMod"|"rainHeavy"|"showers"|"thunder"|"snowLight"|"snowHeavy"|"sleet"|"none"} IconKind */

const CLOUD = "M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.8 9.2 4.9 4.9 0 0 1 17.2 19z";
const cloud = (dy = 0, dark = false) => `<path transform="translate(0 ${dy})" d="${CLOUD}" fill="var(${dark ? "--cloud-dark" : "--cloud"})"/>`;
const sun = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r, /** @type {number} */ ray) =>
  `<g stroke="var(--sun)" stroke-width="1.6" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const t = (a * Math.PI) / 180, p = (/** @type {number} */ d) => `${(cx + Math.cos(t) * d).toFixed(1)} ${(cy + Math.sin(t) * d).toFixed(1)}`;
    return `<path d="M${p(r + 1.6)}L${p(r + 1.6 + ray)}"/>`;
  }).join("")}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sun)"/>`;
const moon = (tr = "") => `<path transform="${tr}" d="M19 14.6A7.6 7.6 0 0 1 9.4 5 7.8 7.8 0 1 0 19 14.6z" fill="var(--moon)"/>`;
const drops = (/** @type {number[]} */ xs, /** @type {string} */ col, /** @type {number} */ w, /** @type {number} */ len) =>
  xs.map((x) => `<path d="M${x} 17.6l${(-len * 0.35).toFixed(2)} ${len}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`).join("");
const flake = (/** @type {number} */ x, /** @type {number} */ y, s = 1.8) => `<g stroke="var(--snow)" stroke-width="1.3" stroke-linecap="round">${[0, 60, 120].map((a) => {
  const t = (a * Math.PI) / 180, dx = Math.cos(t) * s, dy = Math.sin(t) * s;
  return `<path d="M${(x - dx).toFixed(2)} ${(y - dy).toFixed(2)}L${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}"/>`;
}).join("")}</g>`;
/** Lightning bolt filling roughly x 8–16, y 1–23 of the 24 grid; scale and move it to fit. */
const BOLT = "M14.2 1.5L7.8 13h4.1L9.6 22.5l7.6-12.4h-4.3l2.6-8.6z";
export const bolt = (s = 1, tx = 0, ty = 0) =>
  `<path transform="translate(${tx} ${ty}) scale(${s})" d="${BOLT}" fill="var(--bolt)" stroke-linejoin="round"/>`;

/** @type {Record<IconKind, () => string>} */
const DRAW = {
  sun: () => sun(12, 12, 4.6, 2.4),
  moon: () => moon(),
  partSun: () => sun(8.6, 8.4, 3.4, 1.7) + `<g transform="translate(3.2 3.6) scale(.86)">${cloud()}</g>`,
  partMoon: () => moon("translate(0 -1) scale(.62)") + `<g transform="translate(3.2 3.6) scale(.86)">${cloud()}</g>`,
  cloud: () => cloud(-0.5),
  fog: () => cloud(-5.5) + `<g stroke="var(--cloud-line)" stroke-width="1.6" stroke-linecap="round"><path d="M4.5 16.5h15"/><path d="M6.5 19.6h11"/><path d="M8.5 22.6h7"/></g>`,
  drizzle: () => cloud(-3) + [[8.5, 18.6], [12.5, 20.6], [16.5, 18.6], [10.5, 22.6], [14.5, 22.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".95" fill="var(--r2)"/>`).join(""),
  rainLight: () => cloud(-3) + drops([9.5, 14.5], "var(--r2)", 1.4, 2.4),
  rainMod: () => cloud(-3) + drops([8, 12, 16], "var(--r2)", 2, 3.6),
  rainHeavy: () => cloud(-4, true) + [6.2, 10, 13.8, 17.6].map((x) => `<path d="M${x} 15.4l-2.3 7" stroke="var(--r3)" stroke-width="2.7" stroke-linecap="round"/>`).join(""),
  showers: () => sun(7.6, 6.6, 2.7, 1.5) + `<g transform="translate(2.6 .6) scale(.86)">${cloud(-1)}</g>` + drops([9.5, 14.5], "var(--r2)", 1.7, 3.2),
  // Cloud up top, a clear bolt below it, rain either side; nothing overlaps the bolt.
  thunder: () => cloud(-5, true) + drops([6.6, 19.4], "var(--r2)", 1.7, 3.2) + bolt(0.5, 7.2, 12),
  snowLight: () => cloud(-3) + flake(9.5, 19.5) + flake(14.8, 21),
  snowHeavy: () => cloud(-3, true) + flake(7.2, 19) + flake(12, 21.2) + flake(16.8, 19) + flake(12, 17.6, 1.3),
  sleet: () => cloud(-3) + drops([9.5], "var(--r2)", 1.6, 3) + flake(15, 20),
  none: () => `<path d="${CLOUD}" fill="none" stroke="var(--soft)" stroke-width="1.2" stroke-dasharray="2 2"/>`,
};

/** @param {IconKind} kind @param {number} [size] */
export function weatherIcon(kind, size = 24) {
  return `<svg class="wx" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${DRAW[kind]()}</svg>`;
}

// ---- choosing an icon from the data ----

/** @param {DaySummary} d @param {(c: number) => boolean} test */
const codeCount = (d, test) => Object.values(d.code).filter((c) => c != null && test(c)).length;
/** Models with a weather code that day: the vote is out of these. @param {DaySummary} d */
const codeMajority = (d) => majorityOf(Object.values(d.code).filter((c) => c != null).length);
const eventMajority = (/** @type {DaySummary} */ d, /** @type {string} */ key) => {
  const e = d.events.find((x) => x.key === key);
  return e != null && e.models.length >= majorityOf(e.of);
};
/** Most models call snow, or the average snowfall passes the warning threshold. @param {DaySummary} d */
export const isSnowDay = (d) => codeCount(d, isSnowCode) >= codeMajority(d) || (d.snow.avg ?? 0) >= LIMITS.snow;

/** @param {number|null} cloud @param {boolean} night @returns {IconKind} */
export function skyIcon(cloud, night) {
  if (cloud == null) return "none";
  if (cloud < LIMITS.skyClear) return night ? "moon" : "sun";
  return cloud < LIMITS.skyPart ? (night ? "partMoon" : "partSun") : "cloud";
}

/** Precipitation kind from weather-code votes, intensity from the amount.
 * @param {number} level 1-3 @param {{ snow: boolean, drizzle: boolean, showers: boolean }} kind @param {boolean} night @returns {IconKind} */
function precipIcon(level, kind, night) {
  if (kind.snow) return level >= 3 ? "snowHeavy" : "snowLight";
  if (level === 1 && kind.drizzle) return "drizzle";
  if (level < 3 && !night && kind.showers) return "showers";
  return /** @type {IconKind[]} */ (["rainLight", "rainLight", "rainMod", "rainHeavy"])[level];
}

/** Icon for a whole day: what most models expect. Thunder or fog that only some models see is left to the Models tab.
 * @param {DaySummary} d @returns {IconKind} */
export function dayIcon(d) {
  if (!d.present.length) return "none";
  const peak = Math.max(0, ...d.hours.map((h) => h.rain ?? 0));
  const level = Math.max(dayRainLevel(d.rain.avg), peak >= LIMITS.rateHeavy ? 3 : peak >= LIMITS.rateModerate ? 2 : 0);
  if (eventMajority(d, "thunder") || codeCount(d, isThunderCode) >= codeMajority(d)) return "thunder";
  const snow = isSnowDay(d);
  if (level === 0 && !snow) return eventMajority(d, "fog") ? "fog" : skyIcon(d.cloud.avg, false);
  const kind = { snow, drizzle: codeCount(d, isDrizzleCode) >= codeMajority(d), showers: codeCount(d, isShowerCode) >= codeMajority(d) };
  return precipIcon(Math.max(level, 1), kind, false);
}

/** Icon for a run of hours (a part of the day), from those hours' own rain, cloud, snow and weather codes.
 * @param {HourSummary[]} hours @param {boolean} night @returns {IconKind} */
export function hoursIcon(hours, night) {
  const known = hours.filter((h) => h.rain != null || h.cloud != null);
  if (!known.length) return "none";
  const rain = known.map((h) => h.rain ?? 0), sum = rain.reduce((a, b) => a + b, 0), peak = Math.max(...rain);
  const clouds = /** @type {number[]} */ (known.map((h) => h.cloud).filter((c) => c != null));
  const cloudAvg = clouds.length ? clouds.reduce((a, b) => a + b, 0) / clouds.length : null;
  const level = peak >= LIMITS.rateHeavy || sum >= LIMITS.partHeavy ? 3 : peak >= LIMITS.rateModerate ? 2 : sum >= LIMITS.rainLight ? 1 : 0;
  if (!level) {
    const fog = known.reduce((a, h) => ({ n: a.n + h.fogOf, fog: a.fog + h.fog }), { n: 0, fog: 0 });
    return fog.n > 0 && fog.fog >= majorityOf(fog.n) ? "fog" : skyIcon(cloudAvg, night);
  }
  const votes = known.reduce((a, h) => ({ n: a.n + h.codes.n, snow: a.snow + h.codes.snow, drizzle: a.drizzle + h.codes.drizzle, showers: a.showers + h.codes.showers }),
    { n: 0, snow: 0, drizzle: 0, showers: 0 });
  const most = (/** @type {number} */ v) => votes.n > 0 && v >= majorityOf(votes.n);
  const snowfall = known.reduce((a, h) => a + (h.snow ?? 0), 0);
  return precipIcon(level, { snow: most(votes.snow) || snowfall >= LIMITS.snow, drizzle: most(votes.drizzle), showers: most(votes.showers) }, night);
}

/** One model's WMO weather code. @param {number|null|undefined} c @returns {IconKind} */
export function codeIcon(c) {
  if (c == null) return "cloud";
  if (c === 0) return "sun";
  if (c <= 2) return "partSun";
  if (c === 3) return "cloud";
  if (c <= 48) return "fog";
  if (c <= 55) return "drizzle";
  if (c <= 57) return "sleet";
  if (c === 61) return "rainLight";
  if (c === 63) return "rainMod";
  if (c === 65) return "rainHeavy";
  if (c <= 67) return "sleet";
  if (c === 71) return "snowLight";
  if (c <= 77) return "snowHeavy";
  if (c <= 81) return "showers";
  if (c === 82) return "rainHeavy";
  if (c <= 86) return "snowLight";
  return "thunder";
}

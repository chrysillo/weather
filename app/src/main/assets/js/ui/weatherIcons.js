// @ts-check
// Weather icons as inline SVG, coloured through CSS tokens so they follow the theme.
// Rain intensity shows three ways at once: drop count, drop weight and cloud tone.
import { LIMITS } from "../config/constants.js";
import { dayRainLevel } from "./scales.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */
/** @typedef {import("../types.js").HourSummary} HourSummary */
/** @typedef {"sun"|"moon"|"partSun"|"partMoon"|"cloud"|"fog"|"drizzle"|"rainLight"|"rainMod"|"rainHeavy"|"showers"|"thunder"|"snowLight"|"snowHeavy"|"sleet"} IconKind */
/** @typedef {""|"bolt"|"fog"} Badge */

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
export const bolt = (s = 1, tx = 0, ty = 0) =>
  `<path transform="translate(${tx} ${ty}) scale(${s})" d="M13 13l-3.2 5h2.7l-1.8 4.6 5-6.3h-2.8l1.6-3.3z" fill="var(--bolt)" stroke="var(--bg)" stroke-width=".6" stroke-linejoin="round"/>`;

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
  thunder: () => cloud(-3.5, true) + drops([9.5, 14.5], "var(--r3)", 1.8, 3.4) + bolt(1.05, -1.3, -1),
  snowLight: () => cloud(-3) + flake(9.5, 19.5) + flake(14.8, 21),
  snowHeavy: () => cloud(-3, true) + flake(7.2, 19) + flake(12, 21.2) + flake(16.8, 19) + flake(12, 17.6, 1.3),
  sleet: () => cloud(-3) + drops([9.5], "var(--r2)", 1.6, 3) + flake(15, 20),
};

/** @param {IconKind} kind @param {number} [size] @param {Badge} [badge] */
export function weatherIcon(kind, size = 24, badge = "") {
  const b = badge === "bolt"
    ? `<g transform="translate(13.5 12.5) scale(.55)"><circle cx="12" cy="12" r="10" fill="var(--bg)"/>${bolt(1.4, -5.3, -6.4)}</g>`
    : badge === "fog"
      ? `<g transform="translate(14 15)"><rect x="-1" y="-1" width="11" height="10" rx="3" fill="var(--bg)"/><path d="M1 2h7M1 5h7M2.5 8h4" stroke="var(--cloud-line)" stroke-width="1.4" stroke-linecap="round"/></g>`
      : "";
  return `<svg class="wx" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${DRAW[kind]()}${b}</svg>`;
}

// ---- choosing an icon from the data ----

/** @param {DaySummary} d @param {(c: number) => boolean} test */
const codeCount = (d, test) => Object.values(d.code).filter((c) => c != null && test(c)).length;
const eventCount = (/** @type {DaySummary} */ d, /** @type {string} */ key) => d.events.find((e) => e.key === key)?.models.length ?? 0;
/** Most models call snow, or the average snowfall passes the warning threshold. @param {DaySummary} d */
export const isSnowDay = (d) => codeCount(d, (c) => (c >= 71 && c <= 77) || c === 85 || c === 86) >= LIMITS.majority || (d.snow.avg ?? 0) >= LIMITS.snow;

/** @param {number|null} cloud @param {boolean} night @returns {IconKind} */
export const skyIcon = (cloud, night) => ((cloud ?? 100) < LIMITS.skyClear ? (night ? "moon" : "sun") : (cloud ?? 100) < LIMITS.skyPart ? (night ? "partMoon" : "partSun") : "cloud");

/** Precipitation type comes from the models' weather codes for the day; intensity from the amount. @param {number} level 1-3 @param {DaySummary} d @param {boolean} night @returns {IconKind} */
function precipIcon(level, d, night) {
  if (isSnowDay(d)) return level >= 3 ? "snowHeavy" : "snowLight";
  if (level === 1 && codeCount(d, (c) => c >= 51 && c <= 57) >= LIMITS.majority) return "drizzle";
  if (level < 3 && !night && codeCount(d, (c) => c >= 80 && c <= 82) >= LIMITS.majority) return "showers";
  return /** @type {IconKind[]} */ (["rainLight", "rainLight", "rainMod", "rainHeavy"])[level];
}

/** Icon for a whole day, plus a badge for thunder or fog that only some models see. @param {DaySummary} d @returns {{ kind: IconKind, badge: Badge }} */
export function dayIcon(d) {
  const peak = Math.max(0, ...d.hours.map((h) => h.rain));
  const level = Math.max(dayRainLevel(d.rain.avg), peak >= LIMITS.rateHeavy ? 3 : peak >= LIMITS.rateModerate ? 2 : 0);
  const thunder = eventCount(d, "thunder") >= LIMITS.majority || codeCount(d, (c) => c >= LIMITS.thunderCode) >= LIMITS.majority;
  if (thunder) return { kind: "thunder", badge: "" };
  /** @type {Badge} */
  const badge = eventCount(d, "thunder") ? "bolt" : eventCount(d, "fog") >= LIMITS.majority && level === 0 ? "fog" : "";
  if (level === 0 && !isSnowDay(d)) return { kind: skyIcon(d.dayCloud, false), badge };
  return { kind: precipIcon(Math.max(level, 1), d, false), badge };
}

/** Icon for a run of hours (a part of the day). @param {DaySummary} d @param {HourSummary[]} hours @param {boolean} night @returns {IconKind} */
export function hoursIcon(d, hours, night) {
  if (!hours.length) return "cloud";
  const sum = hours.reduce((a, h) => a + h.rain, 0), peak = Math.max(...hours.map((h) => h.rain));
  const cloudAvg = hours.reduce((a, h) => a + h.cloud, 0) / hours.length;
  const level = peak >= LIMITS.rateHeavy || sum >= 6 ? 3 : peak >= LIMITS.rateModerate ? 2 : sum >= LIMITS.rainLight ? 1 : 0;
  return level ? precipIcon(level, d, night) : skyIcon(cloudAvg, night);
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

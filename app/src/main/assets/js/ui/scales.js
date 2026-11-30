// @ts-check
// Shared colour scales and levels. Every component maps values through these so a value looks the same everywhere.
import { LIMITS, MODELS, TEMP_STOPS } from "../config/constants.js";
import { DAILY_MEASURES } from "../config/variables.js";
/** @typedef {import("../types.js").Stat} Stat */
/** @typedef {import("../types.js").DaySummary} DaySummary */

/** @param {number} v @param {number} a @param {number} b */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** 0 ordinary, 1 strong, 2 gale. @param {number|null} v */
export const gustLevel = (v) => (v == null ? 0 : v >= LIMITS.gustGale ? 2 : v >= LIMITS.gustStrong ? 1 : 0);
/** @param {number|null} v */
export const gustColor = (v) => ["var(--g0)", "var(--g1)", "var(--g2)"][gustLevel(v)];
/** Opacity for ordinary gusts: deeper as they approach "strong". @param {number|null} v */
export const gustOpacity = (v) => (gustLevel(v) ? 1 : clamp((v ?? 0) / LIMITS.gustStrong, 0.3, 0.9));

/** Rain rate in an hour: 0 dry, 1 light, 2 moderate, 3 heavy. @param {number|null} mmh */
export const rateLevel = (mmh) => (mmh == null || mmh < LIMITS.rainLight ? 0 : mmh < LIMITS.rateModerate ? 1 : mmh < LIMITS.rateHeavy ? 2 : 3);
/** Daily total: 0 dry, 1 light, 2 moderate, 3 heavy. @param {number|null} mm */
export const dayRainLevel = (mm) => (mm == null ? 0 : mm >= LIMITS.dayHeavy ? 3 : mm >= LIMITS.dayModerate ? 2 : mm >= LIMITS.dayShowery ? 1 : 0);
/** Rain over a part of the day (a few hours). @param {number|null} mm */
export const partRainLevel = (mm) => (mm == null || mm < LIMITS.rainLight ? 0 : mm < 1 ? 1 : mm < LIMITS.rateHeavy ? 2 : 3);
/** @param {number} level */
export const rainColor = (level) => ["var(--faint)", "var(--r1)", "var(--r2)", "var(--r3)"][level];

/** Temperature colour on a fixed -5…25 °C ramp. @param {number|null} t */
export function tempColor(t) {
  const v = clamp(t ?? 0, TEMP_STOPS[0][0], TEMP_STOPS[TEMP_STOPS.length - 1][0]);
  for (let k = 1; k < TEMP_STOPS.length; k++) {
    const [t1, c1] = TEMP_STOPS[k - 1], [t2, c2] = TEMP_STOPS[k];
    if (v <= t2) { const f = (v - t1) / (t2 - t1); return `rgb(${c1.map((c, j) => Math.round(c + (c2[j] - c) * f)).join(",")})`; }
  }
  return "rgb(217,78,51)";
}

/** Disagreement thresholds per measure, from DAILY_MEASURES. */
export const SPREAD = /** @type {Record<string, [number, number]>} */ (Object.fromEntries(DAILY_MEASURES.map((m) => [m.key, m.spread])));
/** 0 agree, 1 some disagreement, 2 split. @param {Stat} s @param {string} key */
export function spreadLevel(s, key) {
  const t = SPREAD[key];
  if (!t || s.max == null || s.min == null) return 0;
  const gap = s.max - s.min;
  return gap >= t[1] ? 2 : gap >= t[0] ? 1 : 0;
}
/** Worst disagreement across the day's measures. @param {DaySummary} d */
export const agreeLevel = (d) => Math.max(
  spreadLevel(d.tempMax, "tempMax"), spreadLevel(d.tempMin, "tempMin"), spreadLevel(d.rain, "rain"), spreadLevel(d.gusts, "gusts"),
  (d.snow.max ?? 0) > 0 ? spreadLevel(d.snow, "snow") : 0);
export const AGREE_COLORS = ["var(--ink)", "var(--a1)", "var(--a2)"];

/** Models forecasting at least a showery day. @param {DaySummary} d */
export const wetModels = (d) => MODELS.filter((m) => (d.rain.models[m.id] ?? 0) >= LIMITS.dayShowery).map((m) => m.id);

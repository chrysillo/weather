// @ts-check
// Shared colour scales and levels. Every component maps values through these so a value looks the same everywhere.
import { AXES, LIMITS, TEMP_STOPS } from "../config/constants.js";
import { SPREAD } from "../config/spread.js";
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
export const dayRainLevel = (mm) => (mm == null ? 0 : mm >= LIMITS.heavyRain ? 3 : mm >= LIMITS.dayModerate ? 2 : mm >= LIMITS.dayShowery ? 1 : 0);
/** @param {number} level */
export const rainColor = (level) => ["var(--faint)", "var(--r1)", "var(--r2)", "var(--r3)"][level];

/** Temperature colour on a fixed -5…25 °C ramp; faint when there is no value. @param {number|null} t */
export function tempColor(t) {
  if (t == null) return "var(--faint)";
  const v = clamp(t, TEMP_STOPS[0][0], TEMP_STOPS[TEMP_STOPS.length - 1][0]);
  for (let k = 1; k < TEMP_STOPS.length; k++) {
    const [t1, c1] = TEMP_STOPS[k - 1], [t2, c2] = TEMP_STOPS[k];
    if (v <= t2) { const f = (v - t1) / (t2 - t1); return `rgb(${c1.map((c, j) => Math.round(c + (c2[j] - c) * f)).join(",")})`; }
  }
  return "rgb(217,78,51)";
}

/** Models with a value for this measure. @param {Stat} s */
export const modelCount = (s) => Object.values(s.models).filter((v) => v != null).length;

/** 0 agree, 1 some disagreement, 2 split; -1 when too few models have a value to tell. @param {Stat} s @param {keyof typeof SPREAD} key */
export function spreadLevel(s, key) {
  const t = SPREAD[key];
  if (!t || s.max == null || s.min == null) return 0;
  if (modelCount(s) < LIMITS.minModels) return -1;
  const gap = s.max - s.min;
  return gap >= t[1] ? 2 : gap >= t[0] ? 1 : 0;
}
/** Measures that make up a day's agreement, in the order they're named. */
export const AGREE_MEASURES = /** @type {const} */ (["rain", "snow", "gusts", "tempMax", "tempMin"]);
/** Worst disagreement across the day's measures; -1 when too few models cover the day. Snow only counts once it's forecast.
 * @param {DaySummary} d */
export function agreeLevel(d) {
  if (d.present.length < LIMITS.minModels) return -1;
  return Math.max(0, ...AGREE_MEASURES.map((k) => (k === "snow" && !hasSnow(d) ? 0 : spreadLevel(d[k], k))));
}
/** Colour per agreement level, indexed by level (0 agree, 1 some, 2 split). */
export const AGREE_COLORS = ["var(--ink)", "var(--a1)", "var(--a2)"];

/** Snow worth showing: some model reaches the snow threshold. @param {DaySummary} d */
export const hasSnow = (d) => (d.snow.max ?? 0) >= LIMITS.snow;

// ---- week axes: floors from AXES, growing with the data ----

/** @param {DaySummary[]} days @param {(d: DaySummary) => number|null} pick */
const weekMax = (days, pick) => Math.max(0, ...days.map((d) => pick(d) ?? 0));
/** Rain axis, rounded up to the step. @param {DaySummary[]} days */
export const rainAxis = (days) => Math.max(AXES.rainStep, Math.ceil(weekMax(days, (d) => d.rain.max) / AXES.rainStep) * AXES.rainStep);
/** @param {DaySummary[]} days */
export const snowAxis = (days) => Math.max(AXES.snow, Math.ceil(weekMax(days, (d) => d.snow.max)));
/** Gust axis in steps of 30 so the ticks stay round. @param {DaySummary[]} days */
export const gustAxis = (days) => Math.max(AXES.gusts, Math.ceil(weekMax(days, (d) => d.gusts.max) / 30) * 30);
/** Sunshine axis: at least AXES.sunshine, longer on long summer days. @param {DaySummary[]} days */
export const sunAxis = (days) => Math.max(AXES.sunshine, Math.ceil(weekMax(days, (d) => d.sunshine.max)));

// @ts-check
import { LOCALE } from "../config/constants.js";

/** @param {number|null|undefined} v @param {number} [digits] */
export const num = (v, digits = 0) => (v == null ? "–" : v.toFixed(digits));
/** @param {number|null|undefined} v */
export const degrees = (v) => (v == null ? "–" : `${Math.round(v)}°`);
/** "Mon 10:14" @param {number} t */
export const timeStamp = (t) => new Date(t).toLocaleString(LOCALE, { weekday: "short", hour: "2-digit", minute: "2-digit" });
/** "Mon 30" @param {string} d */
export const dayLabel = (d) => new Date(d).toLocaleDateString(LOCALE, { weekday: "short", day: "numeric" });
/** "Mon" @param {string} d */
export const weekday = (d) => new Date(d).toLocaleDateString(LOCALE, { weekday: "short" });

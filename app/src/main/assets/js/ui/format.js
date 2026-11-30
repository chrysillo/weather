// @ts-check
import { LOCALE } from "../config/constants.js";

/** @param {number|null|undefined} v @param {number} [digits] */
export const num = (v, digits = 0) => (v == null ? "–" : v.toFixed(digits));
/** Whole number, or a dash. @param {number|null|undefined} v */
export const round = (v) => (v == null ? "–" : String(Math.round(v)));
/** @param {number|null|undefined} v */
export const degrees = (v) => (v == null ? "–" : `${Math.round(v)}°`);
/** Rain amount: one decimal, "0" when dry. @param {number|null|undefined} v */
export const mm = (v) => (v == null ? "–" : v < 0.05 ? "0" : v.toFixed(1));
/** "Mon 10:14" @param {number} t */
export const timeStamp = (t) => new Date(t).toLocaleString(LOCALE, { weekday: "short", hour: "2-digit", minute: "2-digit" });
/** "Mon" @param {string} d */
export const weekday = (d) => new Date(d).toLocaleDateString(LOCALE, { weekday: "short" });
/** 30 @param {string} d */
export const dayOfMonth = (d) => new Date(d).getDate();
/** "Wednesday 2 December" @param {string} d */
export const longDate = (d) => new Date(d).toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long" });

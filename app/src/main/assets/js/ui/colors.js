// @ts-check
import { HEAT } from "../config/constants.js";

const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));

/** Background whose strength grows with the value. @param {number|null} v @param {{max: number, rgb: string}} scale */
export const heatStyle = (v, { max, rgb }) => (v == null ? "" : `background:rgba(${rgb},${clamp01(v / max) * 0.75})`);

/** Blue below the midpoint, orange above, stronger further away. @param {number|null} v */
export function tempStyle(v) {
  if (v == null) return "";
  const { mid, range, cold, warm } = HEAT.temp;
  const d = v - mid;
  return `background:rgba(${d < 0 ? cold : warm},${clamp01(Math.abs(d) / range) * 0.7})`;
}

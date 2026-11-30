// @ts-check
import { LIMITS } from "../config/constants.js";

/** WMO weather code to emoji. @param {number|null|undefined} c */
export function weatherIcon(c) {
  if (c == null) return "·";
  if (c === 0) return "☀️";
  if (c <= 2) return "🌤️";
  if (c === 3) return "☁️";
  if (c <= 48) return "🌫️";
  if (c <= 57) return "🌦️";
  if (c <= 67) return "🌧️";
  if (c <= 77) return "❄️";
  if (c <= 82) return "🌧️";
  if (c <= 86) return "🌨️";
  return "⛈️";
}

/** Cloud cover % to emoji (same scale day and night). @param {number|null|undefined} pct */
export function cloudIcon(pct) {
  if (pct == null) return "·";
  if (pct < 20) return "☀️";
  if (pct < 45) return "🌤️";
  if (pct < 70) return "⛅";
  if (pct < 90) return "🌥️";
  return "☁️";
}

/** Rain icon for an amount, or null when dry. @param {number} mm @param {number} [wet] */
export const rainIcon = (mm, wet = LIMITS.rainWet) => (mm >= wet ? "🌧️" : mm >= LIMITS.rainLight ? "🌦️" : null);

export const WIND_ICON = "💨";

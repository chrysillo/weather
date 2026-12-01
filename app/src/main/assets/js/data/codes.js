// @ts-check
// WMO weather code groups (WMO 4677). Weather codes in a Forecast are always WMO; a provider that uses its own codes translates them.
import { LIMITS } from "../config/constants.js";

/** @param {number} c */
export const isDrizzleCode = (c) => c >= 51 && c <= 57;
/** @param {number} c */
export const isShowerCode = (c) => c >= 80 && c <= 82;
/** Fog or depositing rime fog. @param {number} c */
export const isFogCode = (c) => c === 45 || c === 48;
/** @param {number} c */
export const isSnowCode = (c) => (c >= 71 && c <= 77) || c === 85 || c === 86;
/** @param {number} c */
export const isThunderCode = (c) => c >= LIMITS.thunderCode;

/** Votes needed for more than half of n models. @param {number} n */
export const majorityOf = (n) => Math.floor(n / 2) + 1;

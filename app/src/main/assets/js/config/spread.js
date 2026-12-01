// @ts-check
/** @typedef {import("../types.js").DailyKey} DailyKey */

/** Model spread that counts as some disagreement / split, per daily measure. @type {Partial<Record<DailyKey|"cloud"|"sunshine", [number, number]>>} */
export const SPREAD = {
  tempMax: [2, 4],
  tempMin: [2, 4],
  rain: [3, 8],
  snow: [1, 3],
  gusts: [15, 30],
  sunshine: [2, 4],
  cloud: [25, 50],
};

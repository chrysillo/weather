// @ts-check
// Each model's weather type for each day, with a ring on the model furthest from the rest on rain.
import { MODELS } from "../../config/constants.js";
import { spreadLevel } from "../scales.js";
import { weatherIcon, codeIcon } from "../weatherIcons.js";
import { weekday } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

/** @param {DaySummary[]} days */
export function modelTypeGrid(days) {
  const head = `<span></span>` + days.map((d) => `<span class="dh">${weekday(d.date)}</span>`).join("");
  const rows = MODELS.filter((m) => days.some((d) => d.code[m.id] != null)).map((m) => `<span class="rl" style="color:${m.color}">${m.short}</span>`
    + days.map((d) => `<span class="ic${d.rain.outlier === m.id && spreadLevel(d.rain, "rain") > 0 ? " out" : ""}">${weatherIcon(d.code[m.id] == null ? "none" : codeIcon(d.code[m.id]), 24)}</span>`).join("")).join("");
  return `<div class="tg" style="grid-template-columns:40px repeat(${days.length},1fr)">${head}${rows}</div>`;
}

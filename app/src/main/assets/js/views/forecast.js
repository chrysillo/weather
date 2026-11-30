// @ts-check
import { agreeLevel, spreadLevel } from "../ui/scales.js";
import { agreeGlyph, lineIcon } from "../ui/glyphs.js";
import { mm, round } from "../ui/format.js";
import { weekColumns } from "../ui/components/weekColumns.js";
import { dayPanel } from "../ui/components/dayPanel.js";
import { throughDay } from "../ui/components/throughDay.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */

const MEASURES = /** @type {const} */ ([["rain", "rain", "mm", mm], ["gusts", "gusts", "km/h", round], ["tempMax", "the high", "°C", round], ["tempMin", "the low", "°C", round]]);

/** Agreement for the selected day, naming the measure the models disagree on most, with a way into Models. @param {DaySummary} d */
function modelsRow(d) {
  const level = agreeLevel(d);
  const worst = level ? MEASURES.find(([k]) => spreadLevel(d[k], k) === level) : undefined;
  const text = worst ? `${worst[1]}: ${worst[3](d[worst[0]].min)}–${worst[3](d[worst[0]].max)} ${worst[2]}` : "close on every measure";
  return `<div class="msum"><span class="lbl">Models</span>${agreeGlyph(level)}<span class="t">${text}</span><button type="button" class="link" data-tab="models">Compare ${lineIcon("right", 14)}</button></div>`;
}

/** Forecast tab: week columns, the selected day, through the day. @param {DaySummary[]} days @param {number} selected */
export const forecastView = (days, selected) =>
  `${weekColumns(days, selected)}${dayPanel(days[selected])}<section class="sec">${throughDay(days[selected])}</section>${modelsRow(days[selected])}`;

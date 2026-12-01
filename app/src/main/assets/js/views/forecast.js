// @ts-check
import { sunAxis } from "../ui/scales.js";
import { weekColumns } from "../ui/components/weekColumns.js";
import { dayPanel } from "../ui/components/dayPanel.js";
import { throughDay } from "../ui/components/throughDay.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */

/** Forecast tab: week columns, the selected day, through the day. Model averages only; spread is on the Models tab.
 * @param {DaySummary[]} days @param {number} selected */
export const forecastView = (days, selected) =>
  `${weekColumns(days, selected)}${dayPanel(days[selected], sunAxis(days))}<section class="sec">${throughDay(days[selected])}</section>`;

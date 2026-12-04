// @ts-check
import { weekColumns } from "../ui/components/weekColumns.js";
import { dayPanel } from "../ui/components/dayPanel.js";
import { throughDay } from "../ui/components/throughDay.js";
import { weekLanes } from "../ui/components/laneChart.js";
import { valueGrid } from "../ui/components/numGrid.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */

/** Home screen: week columns, the selected day, through the day, then the week's range lanes and the week in numbers.
 * Each model's line and the spread detail are in the Models screen.
 * @param {DaySummary[]} days @param {number} selected */
export const forecastView = (days, selected) =>
  `${weekColumns(days, selected)}${dayPanel(days[selected])}<section class="sec ttd-sec">${throughDay(days[selected])}</section>
  <section class="sec trends">${weekLanes(days, "range", selected)}</section>
  <section class="sec numbers">${valueGrid(days, selected)}</section>`;

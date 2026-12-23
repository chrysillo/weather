// @ts-check
import { weekColumns } from "../ui/components/weekColumns.js";
import { dayPanel } from "../ui/components/dayPanel.js";
import { throughDay } from "../ui/components/throughDay.js";
import { hourReadout } from "../ui/components/hourReadout.js";
import { weekLanes } from "../ui/components/laneChart.js";
import { valueGrid } from "../ui/components/numGrid.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */

/** Home screen: week columns to pick a day; that day as one toned sheet joined to its column (events, readout, through the
 * day); then, on plain paper, the week: range lanes and numbers.
 * Each model's line and the spread detail are in the Models screen.
 * @param {DaySummary[]} days @param {number} selected */
export const forecastView = (days, selected) =>
  `${weekColumns(days, selected)}<div class="sheet">${dayPanel(days[selected])}<div class="rd">${hourReadout(days[selected])}</div>${throughDay(days[selected])}</div>
  <section class="sec trends">${weekLanes(days, selected)}</section>
  <section class="sec numbers">${valueGrid(days, selected)}</section>`;

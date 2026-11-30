// @ts-check
import { modelLegend } from "../ui/glyphs.js";
import { weekLanes } from "../ui/components/laneChart.js";
import { valueGrid } from "../ui/components/numGrid.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */

/** Trends tab: range / each-model lanes for the week, then the week in numbers. @param {DaySummary[]} days @param {number} selected @param {"range"|"models"} mode */
export const trendsView = (days, selected, mode) => `
  <div class="sw" role="group" aria-label="Show"><button type="button" data-trends="range" aria-pressed="${mode === "range"}">Range</button><button type="button" data-trends="models" aria-pressed="${mode === "models"}">Each model</button></div>
  ${mode === "models" ? modelLegend() : ""}
  <section class="sec">${weekLanes(days, mode, selected)}</section>
  <div class="legend">${mode === "models"
    ? "Temperature: filled = high, hollow = low. Each model has a fixed slot in every column."
    : "Bar = lowest to highest model · line = average · whisker = rain range · colour = temperature, rain intensity, gust severity"}</div>
  <section class="sec rule"><div class="sech"><span class="lbl">Week in numbers</span><span>model average</span></div>${valueGrid(days, selected)}</section>`;

// @ts-check
import { DAILY_MEASURES } from "../config/variables.js";
import { anyPositive, dailyMeanBetween } from "../data/stats.js";
import { card } from "../ui/components/card.js";
import { legend } from "../ui/components/legend.js";
import { lineChart, stackedChart, dailyAxis } from "../ui/components/lineChart.js";
import { weekday } from "../ui/format.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").ModelSeries} ModelSeries */

/**
 * Chart cards: Snowfall (when forecast) and the combined Rain · Wind · Cloud card. Canvases are drawn after insertion (they need a width), so each entry carries its draw step.
 * @param {Forecast} f @returns {{ el: HTMLElement, draw: () => void }[]}
 */
export function chartCards(f) {
  /** @param {string} title @param {string} unit @param {ModelSeries} s @param {number} points @param {boolean} zeroBased @param {any} xLabels */
  const make = (title, unit, s, points, zeroBased, xLabels) => {
    const el = card({ title, unit, body: `<canvas></canvas>${legend()}` });
    const cv = /** @type {HTMLCanvasElement} */ (el.querySelector("canvas"));
    return { el, draw: () => lineChart(cv, s, { points, zeroBased, xLabels }) };
  };
  const daily = DAILY_MEASURES
    .filter((m) => !["tempMax", "tempMin", "rain", "gusts"].includes(m.key) && Object.keys(f.daily[m.key]).length && (!m.onlyIfAny || anyPositive(f.daily[m.key])))
    .map((m) => make(m.title, m.unit, f.daily[m.key], f.days.length, m.zeroBased, dailyAxis(f.days, weekday)));
  const cloud = Object.keys(f.hourly.cloud).length ? dailyMeanBetween(f.hourly.cloud, f.hours, f.days, 0, 24) : {};
  return [...daily, ...combinedCard(f, cloud)];
}

/** Rain, gusts and cloud stacked on one shared day axis; empty when none of them has data.
 * @param {Forecast} f @param {ModelSeries} cloud @returns {{ el: HTMLElement, draw: () => void }[]} */
function combinedCard(f, cloud) {
  const panels = [
    { series: f.daily.rain, zeroBased: true, unit: "Rain mm" },
    { series: f.daily.gusts, zeroBased: true, unit: "Gusts km/h" },
    { series: cloud, zeroBased: true, unit: "Cloud %" },
  ].filter((p) => Object.keys(p.series).length).map((p) => ({ ...p, height: 110 }));
  if (!panels.length) return [];
  const el = card({ title: "Rain · Wind · Cloud", body: `<canvas></canvas>${legend()}` });
  const cv = /** @type {HTMLCanvasElement} */ (el.querySelector("canvas"));
  return [{ el, draw: () => stackedChart(cv, panels, { points: f.days.length, xLabels: dailyAxis(f.days, weekday) }) }];
}

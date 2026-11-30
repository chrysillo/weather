// @ts-check
import { MODEL_BY_ID } from "../../config/constants.js";
import { cssVar } from "../dom.js";
import { maxAt, minAt } from "../../data/stats.js";
/** @typedef {import("../../types.js").ModelSeries} ModelSeries */

const PAD = { l: 40, r: 8, t: 8, b: 24 };
const HEIGHT = 220 - PAD.t - PAD.b;
const GAP = 16;

/**
 * One line per model plus a shaded band from lowest to highest model.
 * @param {HTMLCanvasElement} cv @param {ModelSeries} series
 * @param {{ points: number, zeroBased: boolean, xLabels: (ctx: CanvasRenderingContext2D, x: (i: number) => number, h: number) => void }} o
 */
export function lineChart(cv, series, { points, zeroBased, xLabels }) {
  stackedChart(cv, [{ series, zeroBased, height: HEIGHT }], { points, xLabels });
}

/**
 * Several panels stacked on one canvas, each with its own y-scale, sharing the x-axis drawn once at the bottom.
 * @param {HTMLCanvasElement} cv
 * @param {{ series: ModelSeries, zeroBased: boolean, height: number, unit?: string }[]} panels
 * @param {{ points: number, xLabels: (ctx: CanvasRenderingContext2D, x: (i: number) => number, h: number) => void }} o
 */
export function stackedChart(cv, panels, { points, xLabels }) {
  const dpr = devicePixelRatio || 1, W = cv.clientWidth;
  const H = PAD.t + PAD.b + panels.reduce((sum, p) => sum + p.height, 0) + GAP * (panels.length - 1);
  cv.style.height = `${H}px`;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext("2d"));
  ctx.scale(dpr, dpr);
  const x = (/** @type {number} */ i) => PAD.l + (i * (W - PAD.l - PAD.r)) / (points - 1);

  let top = PAD.t;
  for (const p of panels) { drawPanel(ctx, p, top, x, points, W); top += p.height + GAP; }
  ctx.font = "11px sans-serif"; ctx.fillStyle = cssVar("--mut"); ctx.strokeStyle = cssVar("--grid"); ctx.lineWidth = 1;
  xLabels(ctx, x, H);
}

/**
 * Grid, y labels, spread band and model lines for one panel.
 * @param {CanvasRenderingContext2D} ctx @param {{ series: ModelSeries, zeroBased: boolean, height: number, unit?: string }} p
 * @param {number} top @param {(i: number) => number} x @param {number} points @param {number} W
 */
function drawPanel(ctx, { series, zeroBased, height, unit }, top, x, points, W) {
  const all = /** @type {number[]} */ (Object.values(series).flat().filter((v) => v != null));
  let lo = Math.min(...all), hi = Math.max(...all);
  if (zeroBased) lo = Math.min(0, lo);
  if (hi === lo) hi = lo + 1;
  const y = (/** @type {number} */ v) => top + ((hi - v) * height) / (hi - lo);

  // grid + y labels
  ctx.font = "11px sans-serif"; ctx.fillStyle = cssVar("--mut"); ctx.strokeStyle = cssVar("--grid"); ctx.lineWidth = 1;
  const steps = height < 150 ? 2 : 4;
  for (let k = 0; k <= steps; k++) {
    const v = lo + (k * (hi - lo)) / steps;
    ctx.beginPath(); ctx.moveTo(PAD.l, y(v)); ctx.lineTo(W - PAD.r, y(v)); ctx.stroke();
    ctx.fillText(v.toFixed(hi - lo < 5 ? 1 : 0), 2, y(v) + 4);
  }
  if (unit) { ctx.textAlign = "right"; ctx.fillText(unit, W - PAD.r - 2, top + 11); ctx.textAlign = "left"; }

  // spread band
  const upper = [], lower = [];
  for (let i = 0; i < points; i++) { upper.push(maxAt(series, i)); lower.push(minAt(series, i)); }
  ctx.fillStyle = cssVar("--band"); ctx.beginPath();
  let started = false;
  upper.forEach((v, i) => { if (v == null) return; started ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)); started = true; });
  for (let i = points - 1; i >= 0; i--) { const v = lower[i]; if (v != null) ctx.lineTo(x(i), y(v)); }
  ctx.fill();

  // model lines
  ctx.lineWidth = points > 30 ? 1.5 : 2;
  for (const [m, a] of Object.entries(series)) {
    ctx.strokeStyle = MODEL_BY_ID[m].color; ctx.beginPath();
    let on = false;
    a?.forEach((v, i) => { if (v == null) { on = false; return; } on ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)); on = true; });
    ctx.stroke();
  }
}

/** X labels: one weekday per point. @param {string[]} days */
export const dailyAxis = (days, /** @type {(d: string) => string} */ fmt) =>
  (/** @type {CanvasRenderingContext2D} */ ctx, /** @type {(i: number) => number} */ x, /** @type {number} */ h) =>
    days.forEach((d, i) => ctx.fillText(fmt(d), x(i) - 10, h - 6));

/** X labels: weekday at each midnight with a divider line. @param {string[]} hours */
export const hourlyAxis = (hours, /** @type {(d: string) => string} */ fmt) =>
  (/** @type {CanvasRenderingContext2D} */ ctx, /** @type {(i: number) => number} */ x, /** @type {number} */ h) =>
    hours.forEach((t, i) => {
      if (!t.endsWith("T00:00")) return;
      ctx.beginPath(); ctx.moveTo(x(i), PAD.t); ctx.lineTo(x(i), h - PAD.b); ctx.stroke();
      ctx.fillText(fmt(t), x(i) + 2, h - 6);
    });

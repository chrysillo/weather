// @ts-check
import { MODEL_BY_ID } from "../config/constants.js";
import { DAILY_MEASURES } from "../config/variables.js";
import { anyPositive, minAt, maxAt, outlierAt } from "../data/stats.js";
import { card } from "../ui/components/card.js";
import { dayTable } from "../ui/components/dayTable.js";
import { legend } from "../ui/components/legend.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").Cell} Cell */

/** @param {string} id */
const dot = (id) => `<span class="dot" style="color:${MODEL_BY_ID[id].color}">●</span>`;

/** Measures with data to show (snow only when any model forecasts it). @param {Forecast} f */
const shownMeasures = (f) => DAILY_MEASURES
  .filter((m) => Object.keys(f.daily[m.key]).length && (!m.onlyIfAny || anyPositive(f.daily[m.key])));

/**
 * Per-day lowest/highest model value, their gap and the outlier model; null where no model has a value.
 * @param {Forecast} f @param {(typeof DAILY_MEASURES)[number]} m
 */
function daySpreads(f, m) {
  const s = f.daily[m.key];
  return f.days.map((_, i) => {
    const lo = minAt(s, i), hi = maxAt(s, i);
    return lo == null || hi == null ? null : { lo, hi, spread: hi - lo, outlier: outlierAt(s, i) };
  });
}

/** One row per measure: highest over lowest model value, shaded by how far apart they are. @param {Forecast} f */
export function disagreementSummaryCard(f) {
  const rows = shownMeasures(f).map((m) => {
    const [mid, high] = m.spread, dp = m.zeroBased && m.key !== "gusts" ? 1 : 0;
    /** @type {Cell[]} */
    const cells = daySpreads(f, m).map((d) => d
      ? {
        html: `${d.hi.toFixed(dp)}<br><small>${d.lo.toFixed(dp)}</small>${d.outlier ? `<br>${dot(d.outlier)}` : ""}`,
        className: `rng${d.spread >= high ? " hi" : d.spread >= mid ? " mid" : ""}`,
        title: d.outlier ? `Outlier: ${MODEL_BY_ID[d.outlier].name}` : undefined,
      }
      : { html: "–" });
    return { label: `${m.short} ${m.unit}`, cells };
  });
  const note = `<p class="note">Top = highest model, bottom = lowest; colour = how far apart.</p>`;
  return card({ title: "Model disagreement at a glance", body: dayTable(f.days, rows) + note + legend() });
}

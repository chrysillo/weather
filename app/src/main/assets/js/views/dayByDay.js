// @ts-check
import { HEAT, LIMITS } from "../config/constants.js";
import { avgAt, partOfDay } from "../data/stats.js";
import { card } from "../ui/components/card.js";
import { dayTable } from "../ui/components/dayTable.js";
import { cloudIcon } from "../ui/icons.js";
import { heatStyle, tempStyle } from "../ui/colors.js";
import { num } from "../ui/format.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").ModelSeries} ModelSeries */
/** @typedef {import("../types.js").Row} Row */

/** Whole-day summary; cell colour strength shows high vs low. @param {Forecast} f */
export function dayByDayCard(f) {
  const { days, hours, daily, hourly } = f;
  const text = (/** @type {string} */ s) => `<span class="num">${s}</span>`;

  /** @param {string} label @param {ModelSeries} s @param {(v: number|null) => string} show @param {(v: number|null) => string} style @returns {Row} */
  const row = (label, s, show, style) => ({
    label,
    cells: days.map((_, i) => { const v = avgAt(s, i); return { html: text(show(v)), style: style(v) }; }),
  });

  const skyIcon = (/** @type {string} */ d, /** @type {number} */ i) => {
    const rain = avgAt(daily.rain, i) ?? 0;
    if (rain >= LIMITS.dayRainy) return "🌧️";
    if (rain >= LIMITS.dayShowery) return "🌦️";
    return cloudIcon(partOfDay(hourly.cloud, hours, d, 6, 18, "avg"));
  };

  const rows = [
    { label: "Sky", cells: days.map((d, i) => ({ html: skyIcon(d, i) })) },
    {
      label: "Temp °C",
      cells: days.map((_, i) => {
        const hi = avgAt(daily.tempMax, i), lo = avgAt(daily.tempMin, i);
        return { html: text(`${num(hi)}<br><small>${num(lo)}</small>`), className: "rng", style: tempStyle(hi) };
      }),
    },
    row("Rain mm", daily.rain, (v) => num(v, 1), (v) => heatStyle(v, HEAT.rain)),
    row("Gusts", daily.gusts, (v) => num(v), (v) => heatStyle(v, HEAT.gusts)),
    row("Sun hrs", daily.sunshine, (v) => num(v, 1), (v) => heatStyle(v, HEAT.sun)),
  ];
  return card({ title: "Day by day", body: dayTable(days, rows, { icons: true }) });
}

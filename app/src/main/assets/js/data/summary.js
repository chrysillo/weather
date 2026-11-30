// @ts-check
import { DAY_PARTS, LIMITS, MODELS } from "../config/constants.js";
import { avgAt, minAt, maxAt, outlierAt, partOfDay, dailyMeanBetween } from "./stats.js";
import { dayEvents } from "./events.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").ModelSeries} ModelSeries */
/** @typedef {import("../types.js").Stat} Stat */
/** @typedef {import("../types.js").DaySummary} DaySummary */
/** @typedef {import("../types.js").HourSummary} HourSummary */

/** @param {ModelSeries} s @param {number} i @returns {Stat} */
function stat(s, i) {
  /** @type {Stat["models"]} */
  const models = {};
  for (const m of MODELS) if (s[m.id]) models[m.id] = s[m.id]?.[i] ?? null;
  return { avg: avgAt(s, i), min: minAt(s, i), max: maxAt(s, i), models, outlier: outlierAt(s, i) };
}

/** @param {Forecast} f @returns {HourSummary[]} */
function hourly(f) {
  const { rain, cloud, gusts } = f.hourly;
  return f.hours.map((t, k) => ({
    t,
    rain: avgAt(rain, k) ?? 0, rainMin: minAt(rain, k) ?? 0, rainMax: maxAt(rain, k) ?? 0,
    wet: Object.values(rain).filter((a) => (a?.[k] ?? 0) >= LIMITS.rainLight).length,
    cloud: avgAt(cloud, k) ?? 0,
    gust: avgAt(gusts, k) ?? 0, gustMin: minAt(gusts, k) ?? 0, gustMax: maxAt(gusts, k) ?? 0,
  }));
}

/** Per-day view model shared by every screen. @param {Forecast} f @returns {DaySummary[]} */
export function summarise(f) {
  const { days, hours, daily } = f;
  const cloud = Object.keys(f.hourly.cloud).length ? dailyMeanBetween(f.hourly.cloud, hours, days, 0, 24) : {};
  const events = dayEvents(f), hrs = hourly(f);
  return days.map((d, i) => {
    const dayHours = hrs.filter((h) => h.t.startsWith(d));
    return {
      date: d,
      tempMax: stat(daily.tempMax, i), tempMin: stat(daily.tempMin, i), rain: stat(daily.rain, i), snow: stat(daily.snow, i),
      gusts: stat(daily.gusts, i), sunshine: stat(daily.sunshine, i), cloud: stat(cloud, i),
      code: stat(daily.weatherCode, i).models,
      dayCloud: partOfDay(f.hourly.cloud, hours, d, 6, 18, "avg"),
      parts: DAY_PARTS.map(([label, from, to]) => ({
        label, from, to,
        cloud: partOfDay(f.hourly.cloud, hours, d, from, to, "avg"),
        rain: partOfDay(f.hourly.rain, hours, d, from, to, "sum"),
        gust: partOfDay(f.hourly.gusts, hours, d, from, to, "max"),
        hours: dayHours.filter((h) => { const hh = +h.t.slice(11, 13); return hh >= from && hh < to; }),
      })),
      hours: dayHours,
      events: events[i],
    };
  });
}

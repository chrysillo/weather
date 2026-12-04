// @ts-check
import { DAY_PARTS, DAYTIME, LIMITS, MODELS } from "../config/constants.js";
import { avgAt, minAt, maxAt, outlierAt, partOfDay, partOfDayPerModel, dailyMeanBetween } from "./stats.js";
import { isDrizzleCode, isShowerCode, isSnowCode, isFogCode } from "./codes.js";
import { dayEvents } from "./events.js";
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").ModelSeries} ModelSeries */
/** @typedef {import("../types.js").ModelId} ModelId */
/** @typedef {import("../types.js").Stat} Stat */
/** @typedef {import("../types.js").DaySummary} DaySummary */
/** @typedef {import("../types.js").HourSummary} HourSummary */
/** @typedef {import("../types.js").CodeVotes} CodeVotes */

/** @param {ModelSeries} s @param {number} i @returns {Stat} */
function stat(s, i) {
  /** @type {Stat["models"]} */
  const models = {};
  for (const m of MODELS) if (s[m.id]) models[m.id] = s[m.id]?.[i] ?? null;
  return { avg: avgAt(s, i), min: minAt(s, i), max: maxAt(s, i), models, outlier: outlierAt(s, i) };
}

/** @param {ModelSeries} codes @param {number} k @returns {CodeVotes} */
function codeVotes(codes, k) {
  const n = /** @type {number[]} */ (Object.values(codes).map((a) => a?.[k]).filter((c) => c != null));
  return { n: n.length, snow: n.filter(isSnowCode).length, drizzle: n.filter(isDrizzleCode).length, showers: n.filter(isShowerCode).length };
}

/** @param {Forecast} f @returns {HourSummary[]} */
function hourly(f) {
  const { temp, rain, cloud, gusts, snow, weatherCode, visibility } = f.hourly;
  /** Models that call fog in hour k (a fog code, or visibility under the fog limit), and how many could. @param {number} k */
  const fogAt = (k) => {
    const could = MODELS.filter((m) => weatherCode?.[m.id]?.[k] != null || visibility?.[m.id]?.[k] != null);
    const fog = could.filter((m) => isFogCode(weatherCode?.[m.id]?.[k] ?? -1) || (visibility?.[m.id]?.[k] ?? Infinity) < LIMITS.fogVisibility);
    return { fog: fog.length, fogOf: could.length };
  };
  return f.hours.map((t, k) => ({
    t,
    temp: avgAt(temp ?? {}, k),
    rain: avgAt(rain, k), rainMin: minAt(rain, k), rainMax: maxAt(rain, k),
    wet: Object.values(rain).filter((a) => (a?.[k] ?? 0) >= LIMITS.rainLight).length,
    cloud: avgAt(cloud, k),
    gust: avgAt(gusts, k), gustMin: minAt(gusts, k), gustMax: maxAt(gusts, k),
    snow: avgAt(snow ?? {}, k),
    codes: codeVotes(weatherCode ?? {}, k),
    ...fogAt(k),
  }));
}

/** Models with any daily value on day i. @param {Forecast} f @param {number} i @returns {ModelId[]} */
const presentOn = (f, i) => MODELS.filter((m) => Object.values(f.daily).some((s) => s[m.id]?.[i] != null)).map((m) => m.id);

/** Per-day view model shared by every screen. @param {Forecast} f @returns {DaySummary[]} */
export function summarise(f) {
  const { days, hours, daily } = f;
  const cloud = dailyMeanBetween(f.hourly.cloud, hours, days, DAYTIME[0], DAYTIME[1]);
  const events = dayEvents(f), hrs = hourly(f);
  return days.map((d, i) => {
    const dayHours = hrs.filter((h) => h.t.startsWith(d));
    return {
      date: d,
      tempMax: stat(daily.tempMax, i), tempMin: stat(daily.tempMin, i), rain: stat(daily.rain, i), snow: stat(daily.snow, i),
      gusts: stat(daily.gusts, i), sunshine: stat(daily.sunshine, i), cloud: stat(cloud, i),
      code: stat(daily.weatherCode, i).models,
      present: presentOn(f, i),
      parts: DAY_PARTS.map(([label, from, to]) => ({
        label, from, to,
        cloud: partOfDay(f.hourly.cloud, hours, d, from, to, "avg"),
        rain: partOfDayPerModel(f.hourly.rain, hours, d, from, to, "sum"),
        gust: partOfDayPerModel(f.hourly.gusts, hours, d, from, to, "max"),
        hours: dayHours.filter((h) => { const hh = +h.t.slice(11, 13); return hh >= from && hh < to; }),
      })),
      hours: dayHours,
      events: events[i],
    };
  });
}

/** "YYYY-MM-DD" for a moment in the device's local time. @param {Date} t */
export const localDate = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;

/** Drop days before today, so a forecast saved yesterday doesn't show yesterday as "Today". @param {DaySummary[]} days @param {string} today */
export const fromToday = (days, today) => days.filter((d) => d.date >= today);

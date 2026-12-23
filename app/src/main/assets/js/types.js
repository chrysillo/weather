// @ts-check
// Shared type definitions (JSDoc). Imported for types only.

/** The app's own model ids; each provider maps them to its service's names. @typedef {"metoffice"|"ecmwf"|"gfs"|"icon"|"meteofrance"} ModelId */

/** @typedef {{ id: ModelId, name: string, short: string, color: string }} Model */

/** @typedef {"tempMax"|"tempMin"|"rain"|"snow"|"gusts"|"weatherCode"|"sunshine"} DailyKey */
/** @typedef {"temp"|"rain"|"cloud"|"gusts"|"pressure"|"cape"|"visibility"|"snow"|"weatherCode"} HourlyKey */

/** Values per model; only models that returned data are present. @typedef {Partial<Record<ModelId, (number|null)[]>>} ModelSeries */

// ---- App shapes ----

/** Normalised forecast used by every view, whatever the provider. Dates are "YYYY-MM-DD", hours "YYYY-MM-DDTHH:00", UK local time.
 * Units: °C (temp), mm, cm (snow), mph (gusts), % (cloud), hours (sunshine), hPa, J/kg (CAPE), km (visibility); weather codes are WMO 4677.
 * @typedef {{ days: string[], hours: string[], daily: Record<DailyKey, ModelSeries>, hourly: Record<HourlyKey, ModelSeries> }} Forecast */

/** @typedef {{ name: string, admin1?: string, latitude: number, longitude: number, here?: boolean }} Place */

/** @typedef {{ forecast: Forecast, savedAt: number }} CachedForecast */

/** One daily measure across models: average, lowest, highest, each model, and the model furthest from the average.
 * @typedef {{ avg: number|null, min: number|null, max: number|null, models: Partial<Record<ModelId, number|null>>, outlier: ModelId|null }} Stat */

/** @typedef {"thunder"|"gale"|"gust"|"rain"|"snow"|"frost"|"fog"|"storm"} EventKey */
/** Notable weather on a day, the models that predict it, and how many models supplied the data to judge it.
 * "evidence" has every compared model's own figure behind that call.
 * @typedef {{ key: EventKey, models: ModelId[], of: number, evidence: Evidence[] }} DayEvent */
/** One model's figure for an event's measure that day (null: no data), the hour it peaks, and whether it counts towards the event.
 * "coded" is a thunderstorm weather code, which counts whatever the figure says.
 * @typedef {{ model: ModelId, value: number|null, at: string|null, hit: boolean, coded: boolean }} Evidence */

/** Weather-code votes in an hour: how many models had a code, and how many of those called each kind.
 * @typedef {{ n: number, snow: number, drizzle: number, showers: number }} CodeVotes */

/** Model-average hourly values plus the spread across models; null where no model has data. "wet" counts models with rain that hour;
 * "fog" counts models that call fog (a fog code, or visibility under LIMITS.fogVisibility) out of "fogOf" that could.
 * @typedef {{ t: string, temp: number|null, rain: number|null, rainMin: number|null, rainMax: number|null, wet: number, cloud: number|null,
 *   gust: number|null, gustMin: number|null, gustMax: number|null, snow: number|null, codes: CodeVotes,
 *   fog: number, fogOf: number }} HourSummary */

/** @typedef {{ label: string, from: number, to: number, cloud: number|null, rain: number|null, gust: number|null, hours: HourSummary[] }} PartSummary */

/** Everything the screens show for one day, derived from the normalised forecast.
 * "present" lists the models with any daily data that day; cloud is the daytime mean.
 * @typedef {{ date: string, tempMax: Stat, tempMin: Stat, rain: Stat, snow: Stat, gusts: Stat, sunshine: Stat, cloud: Stat,
 *   code: Partial<Record<ModelId, number|null>>, present: ModelId[], parts: PartSummary[], hours: HourSummary[], events: DayEvent[] }} DaySummary */

export {};

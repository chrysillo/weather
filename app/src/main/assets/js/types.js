// @ts-check
// Shared type definitions (JSDoc). Imported for types only.

/** @typedef {"ukmo_seamless"|"ecmwf_ifs025"|"gfs_seamless"|"icon_seamless"|"meteofrance_seamless"} ModelId */

/** @typedef {{ id: ModelId, name: string, short: string, color: string }} Model */

/** @typedef {"tempMax"|"tempMin"|"rain"|"snow"|"gusts"|"weatherCode"|"sunshine"} DailyKey */
/** @typedef {"rain"|"cloud"|"gusts"|"pressure"|"cape"|"visibility"} HourlyKey */

/**
 * One variable as requested from Open-Meteo.
 * @template K
 * @typedef {{ key: K, api: string, convert?: (v: number) => number }} VariableDef
 */

/** Values per model; only models that returned data are present. @typedef {Partial<Record<ModelId, (number|null)[]>>} ModelSeries */

// ---- Open-Meteo raw responses ----

/**
 * GET geocoding-api.open-meteo.com/v1/search
 * @typedef {{ id: number, name: string, latitude: number, longitude: number, country_code?: string, admin1?: string, admin2?: string, timezone?: string, population?: number }} GeoResult
 * @typedef {{ results?: GeoResult[], generationtime_ms?: number }} GeoResponse
 */

/**
 * GET api.open-meteo.com/v1/forecast with several models.
 * Keys look like "<variable>_<model>", e.g. "temperature_2m_max_ukmo_seamless".
 * @typedef {{ time: string[] } & Record<string, (number|null)[]>} RawBlock
 * @typedef {{ latitude: number, longitude: number, timezone: string, daily: RawBlock, hourly: RawBlock, error?: boolean, reason?: string }} ForecastResponse
 */

// ---- App shapes ----

/** Normalised forecast used by every view. Dates are "YYYY-MM-DD", hours "YYYY-MM-DDTHH:00".
 * @typedef {{ days: string[], hours: string[], daily: Record<DailyKey, ModelSeries>, hourly: Record<HourlyKey, ModelSeries> }} Forecast */

/** @typedef {{ name: string, admin1?: string, latitude: number, longitude: number, here?: boolean }} Place */

/** @typedef {{ forecast: Forecast, savedAt: number }} CachedForecast */

/** One daily measure across models: average, lowest, highest, each model, and the model furthest from the average.
 * @typedef {{ avg: number|null, min: number|null, max: number|null, models: Partial<Record<ModelId, number|null>>, outlier: ModelId|null }} Stat */

/** @typedef {"thunder"|"gale"|"gust"|"rain"|"snow"|"frost"|"fog"|"storm"} EventKey */
/** Notable weather on a day and the models that predict it. @typedef {{ key: EventKey, models: ModelId[] }} DayEvent */

/** Model-average hourly values plus the spread across models. "wet" counts models with rain that hour.
 * @typedef {{ t: string, rain: number, rainMin: number, rainMax: number, wet: number, cloud: number, gust: number, gustMin: number, gustMax: number }} HourSummary */

/** @typedef {{ label: string, from: number, to: number, cloud: number|null, rain: number|null, gust: number|null, hours: HourSummary[] }} PartSummary */

/** Everything the screens show for one day, derived from the normalised forecast.
 * @typedef {{ date: string, tempMax: Stat, tempMin: Stat, rain: Stat, snow: Stat, gusts: Stat, sunshine: Stat, cloud: Stat,
 *   code: Partial<Record<ModelId, number|null>>, dayCloud: number|null, parts: PartSummary[], hours: HourSummary[], events: DayEvent[] }} DaySummary */

export {};

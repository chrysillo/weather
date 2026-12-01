// @ts-check
// Open-Meteo's raw response shapes. Only the Open-Meteo adapter uses these.

/**
 * One variable as requested from Open-Meteo, and the app key it becomes.
 * @template K
 * @typedef {{ key: K, api: string, convert?: (v: number) => number }} VariableDef
 */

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

export {};

// @ts-check
/** @typedef {import("../types.js").DailyKey} DailyKey */
/** @typedef {import("../types.js").HourlyKey} HourlyKey */

/** Daily variables requested from Open-Meteo. @type {import("../types.js").VariableDef<DailyKey>[]} */
export const DAILY_VARIABLES = [
  { key: "tempMax", api: "temperature_2m_max" },
  { key: "tempMin", api: "temperature_2m_min" },
  { key: "rain", api: "precipitation_sum" },
  { key: "snow", api: "snowfall_sum" },
  { key: "gusts", api: "wind_gusts_10m_max" },
  { key: "weatherCode", api: "weather_code" },
  { key: "sunshine", api: "sunshine_duration", convert: (s) => s / 3600 }, // seconds -> hours
];

/** Hourly variables. pressure, cape and visibility only feed the warnings. @type {import("../types.js").VariableDef<HourlyKey>[]} */
export const HOURLY_VARIABLES = [
  { key: "rain", api: "precipitation" },
  { key: "cloud", api: "cloud_cover" },
  { key: "gusts", api: "wind_gusts_10m" },
  { key: "pressure", api: "pressure_msl" },
  { key: "cape", api: "cape" },
  { key: "visibility", api: "visibility", convert: (m) => m / 1000 }, // metres -> km
];

/** Daily measures shown as charts and in the disagreement table.
 * @type {{ key: DailyKey, short: string, title: string, unit: string, zeroBased: boolean, spread: [number, number], onlyIfAny?: boolean }[]} */
export const DAILY_MEASURES = [
  { key: "tempMax", short: "Max temp", title: "Max temperature", unit: "°C", zeroBased: false, spread: [2, 4] },
  { key: "tempMin", short: "Min temp", title: "Min temperature", unit: "°C", zeroBased: false, spread: [2, 4] },
  { key: "rain", short: "Rain", title: "Rain", unit: "mm", zeroBased: true, spread: [3, 8] },
  { key: "snow", short: "Snow", title: "Snowfall", unit: "cm", zeroBased: true, spread: [1, 3], onlyIfAny: true },
  { key: "gusts", short: "Gusts", title: "Wind (strongest gusts)", unit: "km/h", zeroBased: true, spread: [15, 30] },
];

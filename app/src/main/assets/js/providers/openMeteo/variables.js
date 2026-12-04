// @ts-check
// Open-Meteo's variable names for each app measure, with conversions to the app's units (°C, mm, cm, mph, hours, km).
/** @typedef {import("../../types.js").DailyKey} DailyKey */
/** @typedef {import("../../types.js").HourlyKey} HourlyKey */

/** @param {number} v km/h */
const kmhToMph = (v) => v / 1.609344;

/** @type {import("./types.js").VariableDef<DailyKey>[]} */
export const DAILY_VARIABLES = [
  { key: "tempMax", api: "temperature_2m_max" },
  { key: "tempMin", api: "temperature_2m_min" },
  { key: "rain", api: "precipitation_sum" },
  { key: "snow", api: "snowfall_sum" },
  { key: "gusts", api: "wind_gusts_10m_max", convert: kmhToMph },
  { key: "weatherCode", api: "weather_code" },
  { key: "sunshine", api: "sunshine_duration", convert: (s) => s / 3600 }, // seconds -> hours
];

/** temp is the through-the-day line; pressure, cape and visibility only feed the warnings; snow and weatherCode pick the part-of-day icons.
 * @type {import("./types.js").VariableDef<HourlyKey>[]} */
export const HOURLY_VARIABLES = [
  { key: "temp", api: "temperature_2m" },
  { key: "rain", api: "precipitation" },
  { key: "cloud", api: "cloud_cover" },
  { key: "gusts", api: "wind_gusts_10m", convert: kmhToMph },
  { key: "pressure", api: "pressure_msl" },
  { key: "cape", api: "cape" },
  { key: "visibility", api: "visibility", convert: (m) => m / 1000 }, // metres -> km
  { key: "snow", api: "snowfall" }, // cm
  { key: "weatherCode", api: "weather_code" },
];

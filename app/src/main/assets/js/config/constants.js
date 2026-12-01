// @ts-check
/** @typedef {import("../types.js").Model} Model */
/** @typedef {import("../types.js").Place} Place */

/** Weather models compared throughout the app. Colours are CSS tokens (colour-blind safe, set per theme in app.css). @type {Model[]} */
export const MODELS = [
  { id: "metoffice", name: "Met Office", short: "MO", color: "var(--m1)" },
  { id: "ecmwf", name: "ECMWF", short: "EC", color: "var(--m2)" },
  { id: "gfs", name: "GFS (US)", short: "GFS", color: "var(--m3)" },
  { id: "icon", name: "ICON (DE)", short: "ICON", color: "var(--m4)" },
  { id: "meteofrance", name: "Météo-France", short: "MF", color: "var(--m5)" },
];

export const TIMEZONE = "Europe/London";
export const FORECAST_DAYS = 7;
export const COUNTRY_CODE = "GB";
export const LOCALE = "en-GB";

/** @type {Place} */
export const DEFAULT_CITY = { name: "London", admin1: "England", latitude: 51.5085, longitude: -0.1257 };

/** Places added to everyone's list once (by GeoNames id, coordinates from geonames.org); removing one later sticks.
 * Bump PRESET_VERSION when adding more. @type {Place[]} */
export const PRESET_CITIES = [
  { name: "Wick", admin1: "South Gloucestershire", latitude: 51.45306, longitude: -2.42361 }, // GeoNames 2633984
  { name: "Wick and Abson", admin1: "South Gloucestershire", latitude: 51.45963, longitude: -2.43191 }, // GeoNames 7299114
];
export const PRESET_VERSION = 2;

/** Saved forecast key prefix. Bump the version when the forecast shape changes; entries under older versions are deleted. */
const FORECAST_PREFIX = "forecast:v4:";

export const STORAGE_KEYS = {
  cities: "cities",
  defaultCity: "default",
  light: "light",
  forecast: (/** @type {string} */ key) => `${FORECAST_PREFIX}${key}`,
  forecastPrefix: FORECAST_PREFIX,
  places: "places:v1", // place search results by query
  usage: "usage:v2", // forecast source use today (UTC): { date, requests, calls, lastCost }
  blockedUntil: "blocked-until", // no requests before this time (ms), after a 429
  presets: "presets", // PRESET_VERSION last added to the city list
};

/** Parts of the day in reading order as [label, startHour, endHour). Night is the early hours of the same date. */
export const DAY_PARTS = /** @type {const} */ ([
  ["Night", 0, 6],
  ["Morning", 6, 12],
  ["Afternoon", 12, 18],
  ["Evening", 18, 24],
]);

/** Thresholds for warnings, icons and colour scales. */
export const LIMITS = {
  gustStrong: 55, // km/h
  gustGale: 75,
  heavyRain: 15, // mm/day
  snow: 0.5, // cm/day
  frost: 0, // °C
  fogVisibility: 1, // km
  thunderCape: 800, // J/kg
  thunderCode: 95, // WMO weather code
  pressureFall: 10, // hPa in 24h
  rainLight: 0.1, // mm in an hour or part of the day: anything less counts as dry
  rateModerate: 0.5, // mm/h
  rateHeavy: 4, // mm/h
  dayShowery: 0.2, // mm/day
  dayModerate: 2, // mm/day; heavy is heavyRain, so tiles, icons, charts and warnings share one cut
  partHeavy: 6, // mm over a part of the day
  skyClear: 20, // cloud %
  skyPart: 70,
  minModels: 3, // fewer models than this on a day: too few to call agreement
};

/** Axis floors and scales. Axes grow past these when the data does. */
export const AXES = {
  rainDay: 25, // mm, day panel scale
  rainStep: 10, // mm, chart axes round up to this
  snow: 2, // cm
  gusts: 90, // km/h
  sunshine: 8, // h; grows to the week's longest day
  cloud: 100, // %
};

/** Hours counted as daytime for cloud cover and the day icon: [from, to). */
export const DAYTIME = /** @type {const} */ ([6, 18]);

/** Temperature colour scale: [°C, [r, g, b]]. */
export const TEMP_STOPS = /** @type {[number, [number, number, number]][]} */ ([
  [-5, [47, 79, 160]], [0, [76, 143, 208]], [5, [98, 182, 196]], [10, [169, 207, 122]], [15, [240, 197, 75]], [20, [240, 138, 60]], [25, [217, 78, 51]],
]);

/** Network politeness: each place is fetched the first time the app shows it on a given day; Settings has a manual refresh.
 * Usage limits belong to the forecast source (providers/). */
export const REFRESH = {
  backoff: 15 * 60 * 1000, // after a 429 with no Retry-After, wait this long before asking again
};

export const LOCATION_OPTIONS = { maximumAge: 600000, timeout: 15000 };

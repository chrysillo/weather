// @ts-check
/** @typedef {import("../types.js").Model} Model */
/** @typedef {import("../types.js").Place} Place */

/** Weather models compared throughout the app. Colours are CSS tokens (colour-blind safe, set per theme in app.css). @type {Model[]} */
export const MODELS = [
  { id: "ukmo_seamless", name: "Met Office", short: "MO", color: "var(--m1)" },
  { id: "ecmwf_ifs025", name: "ECMWF", short: "EC", color: "var(--m2)" },
  { id: "gfs_seamless", name: "GFS (US)", short: "GFS", color: "var(--m3)" },
  { id: "icon_seamless", name: "ICON (DE)", short: "ICON", color: "var(--m4)" },
  { id: "meteofrance_seamless", name: "Météo-France", short: "MF", color: "var(--m5)" },
];
export const MODEL_BY_ID = Object.fromEntries(MODELS.map((m) => [m.id, m]));

export const TIMEZONE = "Europe/London";
export const FORECAST_DAYS = 7;
export const COUNTRY_CODE = "GB";
export const LOCALE = "en-GB";

/** @type {Place} */
export const DEFAULT_CITY = { name: "London", admin1: "England", latitude: 51.5085, longitude: -0.1257 };

export const STORAGE_KEYS = {
  cities: "cities",
  defaultCity: "default",
  light: "light",
  forecast: (/** @type {string} */ key) => `forecast:v2:${key}`,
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
  dayModerate: 2,
  dayHeavy: 10,
  skyClear: 20, // cloud %
  skyPart: 70,
  majority: 3, // models out of 5
};

/** Temperature colour scale: [°C, [r, g, b]]. */
export const TEMP_STOPS = /** @type {[number, [number, number, number]][]} */ ([
  [-5, [47, 79, 160]], [0, [76, 143, 208]], [5, [98, 182, 196]], [10, [169, 207, 122]], [15, [240, 197, 75]], [20, [240, 138, 60]], [25, [217, 78, 51]],
]);

export const LOCATION_OPTIONS = { maximumAge: 600000, timeout: 15000 };

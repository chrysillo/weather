// @ts-check
/** @typedef {import("../types.js").Model} Model */
/** @typedef {import("../types.js").Place} Place */

/** Weather models compared throughout the app. @type {Model[]} */
export const MODELS = [
  { id: "ukmo_seamless", name: "Met Office", color: "#4fc3f7" },
  { id: "ecmwf_ifs025", name: "ECMWF", color: "#ffb74d" },
  { id: "gfs_seamless", name: "GFS (US)", color: "#81c784" },
  { id: "icon_seamless", name: "ICON (DE)", color: "#e57373" },
  { id: "meteofrance_seamless", name: "Météo-France", color: "#ba68c8" },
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

/** Parts of the day as [label, startHour, endHour). */
export const DAY_PARTS = /** @type {const} */ ([
  ["Morning", 6, 12],
  ["Afternoon", 12, 18],
  ["Evening", 18, 24],
  ["Night", 0, 6],
]);

/** Thresholds for warnings and highlights. */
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
  rainLight: 0.1, // mm
  rainWet: 0.5, // mm in a part of the day
  dayRainy: 1, // mm/day
  dayShowery: 0.2,
};

/** Colour scales for the day-by-day table: value at full strength, RGB. */
export const HEAT = {
  rain: { max: 15, rgb: "66,135,245" },
  gusts: { max: 75, rgb: "229,57,53" },
  sun: { max: 8, rgb: "255,193,7" },
  temp: { mid: 12, range: 12, cold: "66,135,245", warm: "245,124,0" },
};

export const LOCATION_OPTIONS = { maximumAge: 600000, timeout: 15000 };
export const RESIZE_DEBOUNCE_MS = 150;

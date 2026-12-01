// @ts-check
import { MODELS, TIMEZONE, FORECAST_DAYS, COUNTRY_CODE } from "../../config/constants.js";
import { DAILY_VARIABLES, HOURLY_VARIABLES } from "./variables.js";
import { OPEN_METEO_MODELS } from "./models.js";

export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

/** @param {string} name */
export function geocodingUrl(name) {
  const q = new URLSearchParams({ name, count: "1", countryCode: COUNTRY_CODE });
  return `${GEOCODING_URL}?${q}`;
}

/** @param {{ latitude: number, longitude: number }} at */
export function forecastUrl({ latitude, longitude }) {
  const q = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily: DAILY_VARIABLES.map((v) => v.api).join(","),
    hourly: HOURLY_VARIABLES.map((v) => v.api).join(","),
    models: MODELS.map((m) => OPEN_METEO_MODELS[m.id]).join(","),
    timezone: TIMEZONE,
    forecast_days: String(FORECAST_DAYS),
  });
  return `${FORECAST_URL}?${q}`;
}

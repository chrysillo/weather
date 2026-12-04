// The ForecastSource contract: whatever a provider is, its forecast must come out in the app's shape.
// A new provider adapter should get its own copy of the "meets the contract" test with a recorded response.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MODELS } from "../../main/assets/js/config/constants.js";
import { source } from "../../main/assets/js/providers/index.js";
import { shiftToToday } from "../../main/assets/js/providers/openMeteo/index.js";
import { normaliseForecast } from "../../main/assets/js/providers/openMeteo/normalise.js";

const DAILY = ["tempMax", "tempMin", "rain", "snow", "gusts", "weatherCode", "sunshine"];
const HOURLY = ["temp", "rain", "cloud", "gusts", "pressure", "cape", "visibility", "snow", "weatherCode"];
const APP_MODELS = new Set(MODELS.map((m) => m.id));

/** Checks a Forecast against the contract in types.js. */
export function assertForecast(f) {
  assert.equal(f.days.length, 7);
  assert.equal(f.hours.length, 7 * 24);
  assert.match(f.days[0], /^\d{4}-\d{2}-\d{2}$/);
  assert.match(f.hours[0], /^\d{4}-\d{2}-\d{2}T\d{2}:00$/);
  assert.deepEqual(Object.keys(f.daily).sort(), [...DAILY].sort());
  assert.deepEqual(Object.keys(f.hourly).sort(), [...HOURLY].sort());
  for (const [block, n] of [[f.daily, f.days.length], [f.hourly, f.hours.length]]) {
    for (const series of Object.values(block)) {
      for (const [model, values] of Object.entries(series)) {
        assert.ok(APP_MODELS.has(model), `app model id, not the provider's: ${model}`);
        assert.equal(values.length, n);
      }
    }
  }
}

test("the app's forecast source is described", () => {
  assert.equal(typeof source.name, "string");
  assert.equal(typeof source.fetchForecast, "function");
  assert.equal(typeof source.searchPlace, "function");
});

test("Open-Meteo output meets the contract, in app units", () => {
  const raw = JSON.parse(readFileSync(new URL("../../debug/assets/mock/forecast.json", import.meta.url), "utf8"));
  const f = normaliseForecast(shiftToToday(raw, new Date(2026, 10, 30)));
  assertForecast(f);
  const sun = f.daily.sunshine.ecmwf.find((v) => v != null);
  assert.ok(sun != null && sun <= 24, "sunshine in hours, not seconds");
  const vis = f.hourly.visibility.ecmwf.find((v) => v != null);
  assert.ok(vis != null && vis <= 100, "visibility in km, not metres");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { searchPlace, fetchForecast } from "../../main/assets/js/state/forecastSource.js";

const store = new Map();
globalThis.localStorage = /** @type {any} */ ({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) });

test("a place is only looked up once", async () => {
  let calls = 0;
  globalThis.fetch = /** @type {any} */ (async () => {
    calls++;
    return { ok: true, json: async () => ({ results: [{ id: 1, name: "Leeds", admin1: "England", latitude: 53.8, longitude: -1.55 }] }) };
  });
  assert.equal((await searchPlace("Leeds"))?.name, "Leeds");
  assert.equal((await searchPlace(" leeds "))?.name, "Leeds");
  assert.equal(calls, 1);
});

test("two loads of the same place at once send one request", async () => {
  let calls = 0;
  globalThis.fetch = /** @type {any} */ (async () => {
    calls++;
    return { ok: true, json: async () => ({ daily: { time: [] }, hourly: { time: [] } }) };
  });
  const place = { name: "Leeds", latitude: 53.8, longitude: -1.55 };
  await Promise.all([fetchForecast(place), fetchForecast(place)]);
  assert.equal(calls, 1);
});

import { readFileSync } from "node:fs";
import { shiftToToday, requestCost } from "../../main/assets/js/providers/openMeteo/index.js";
import { normaliseForecast } from "../../main/assets/js/providers/openMeteo/normalise.js";
import { summarise } from "../../main/assets/js/data/summary.js";

test("the debug sample data starts today and has the awkward cases", () => {
  const raw = JSON.parse(readFileSync(new URL("../../debug/assets/mock/forecast.json", import.meta.url), "utf8"));
  const f = normaliseForecast(shiftToToday(raw, new Date(2026, 10, 30)));
  assert.equal(f.days[0], "2026-11-30");
  assert.equal(f.hours[24], "2026-12-01T00:00");
  const days = summarise(f);
  assert.equal(days[5].present.length, 4); // Météo-France stops after day 4
  assert.ok(!("metoffice" in f.hourly.cape)); // Met Office has no CAPE
  assert.ok(days.some((d) => d.events.some((e) => e.key === "gale")));
});

test("the page's CSP lets it fetch its own files and Open-Meteo", () => {
  const html = readFileSync(new URL("../../main/assets/index.html", import.meta.url), "utf8");
  const connect = html.match(/connect-src ([^;"]*)/)?.[1].split(/\s+/) ?? [];
  for (const src of ["'self'", "https://api.open-meteo.com", "https://geocoding-api.open-meteo.com"]) assert.ok(connect.includes(src), src);
});

test("a search that finds nothing is asked again next time", async () => {
  let calls = 0;
  globalThis.fetch = /** @type {any} */ (async () => { calls++; return { ok: true, json: async () => ({}) }; });
  assert.equal(await searchPlace("Nowhereton"), null);
  assert.equal(await searchPlace("Nowhereton"), null);
  assert.equal(calls, 2);
});


test("request cost comes from Open-Meteo's header", () => {
  assert.equal(requestCost(/** @type {any} */ ({ headers: new Headers({ "X-RateLimit-Cost": "7.5" }) })), 7.5);
  assert.equal(requestCost(/** @type {any} */ ({ headers: new Headers() })), 7.5); // typical cost when missing
});

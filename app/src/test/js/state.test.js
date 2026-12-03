import { test } from "node:test";
import assert from "node:assert/strict";
import { CityStore } from "../../main/assets/js/state/cities.js";
import { DEFAULT_CITY } from "../../main/assets/js/config/constants.js";

const memory = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), m };
};

test("corrupt saved cities fall back to the default city", () => {
  const store = memory({ cities: JSON.stringify([{ name: "Bad", latitude: "x" }, 42]) });
  assert.deepEqual(new CityStore(store).list[0], DEFAULT_CITY);
});

test("cities persist through the injected store", () => {
  const store = memory();
  const a = new CityStore(store);
  a.add({ name: "Leeds", latitude: 53.8, longitude: -1.55 });
  assert.deepEqual(new CityStore(store).list.map((c) => c.name), ["London", "Wick", "Wick and Abson", "Leeds"]);
});

import { shouldFetch } from "../../main/assets/js/state/forecastCache.js";
import { retryAfterMs } from "../../main/assets/js/providers/source.js";

test("a place is fetched once a day, or when asked", () => {
  const now = new Date(2026, 10, 30, 15, 0).getTime();
  const saved = (t) => ({ forecast: /** @type {any} */ ({}), savedAt: t });
  assert.equal(shouldFetch(null, now, 0), true);
  assert.equal(shouldFetch(saved(new Date(2026, 10, 30, 0, 5).getTime()), now, 0), false); // earlier today
  assert.equal(shouldFetch(saved(new Date(2026, 10, 29, 23, 55).getTime()), now, 0), true); // yesterday
  assert.equal(shouldFetch(saved(now - 1000), now, 0, true), true); // Refresh in Settings
});

test("nothing is fetched while backing off after a 429", () => {
  assert.equal(shouldFetch(null, 100, 200), false);
  assert.equal(shouldFetch(null, 100, 200, true), false);
  assert.equal(shouldFetch(null, 300, 200), true);
});

test("Retry-After reads seconds and dates", () => {
  assert.equal(retryAfterMs("120", 0), 120_000);
  assert.equal(retryAfterMs(new Date(60_000).toUTCString(), 0), 60_000);
  assert.equal(retryAfterMs(null, 0), null);
});

import { countRequest, usageToday, refreshesLeft, getBlockedUntil, setBlockedUntil } from "../../main/assets/js/state/usage.js";

test("usage adds up each request's reported cost, per UTC day", () => {
  const store = memory();
  const day1 = Date.UTC(2026, 10, 30, 9), day2 = Date.UTC(2026, 11, 1, 0, 5);
  countRequest(day1, 7.5, store); countRequest(day1, 7.5, store);
  assert.deepEqual(usageToday(day1, store), { date: "2026-11-30", requests: 2, calls: 15, lastCost: 7.5 });
  assert.equal(refreshesLeft(usageToday(day1, store), { daily: 10000, typicalCost: 7.5 }), Math.floor((10000 - 15) / 7.5));
  assert.equal(usageToday(day2, store).calls, 0);
});

test("the back-off after a 429 survives a restart", () => {
  const store = memory();
  setBlockedUntil(12345, store);
  assert.equal(getBlockedUntil(store), 12345);
});

test("preset cities are added once, and stay removed", () => {
  const store = memory({ cities: JSON.stringify([{ name: "Leeds", latitude: 53.8, longitude: -1.55 }]) });
  const a = new CityStore(store);
  assert.deepEqual(a.list.map((c) => c.name), ["Leeds", "Wick", "Wick and Abson"]);
  a.remove(1);
  assert.deepEqual(new CityStore(store).list.map((c) => c.name), ["Leeds", "Wick and Abson"]);
});

import { getCached, isCachedForecast, pruneCached, putCached } from "../../main/assets/js/state/forecastCache.js";
import { makeForecast } from "./fixtures.js";

/** A store that can list and delete keys, like localStorage. */
const listable = (init = {}) => {
  const s = memory(init);
  return Object.assign(s, {
    removeItem: (k) => void s.m.delete(k),
    key: (i) => [...s.m.keys()][i] ?? null,
    get length() { return s.m.size; },
  });
};

test("pruning keeps saved cities, drops other places after a day and every older version", () => {
  const leeds = { name: "Leeds", latitude: 53.8, longitude: -1.55 };
  const now = Date.UTC(2026, 10, 30, 12);
  const entry = (savedAt) => JSON.stringify({ savedAt, forecast: makeForecast() });
  const store = listable({
    "forecast:v5:53.80,-1.55": entry(now - 5 * 86400000), // saved city, old: kept
    "forecast:v5:51.00,-2.00": entry(now - 2 * 86400000), // past "My location": dropped
    "forecast:v5:52.00,-1.00": entry(now - 3600000), // recent stray: kept for now
    "forecast:v4:53.80,-1.55": entry(now), // older version: dropped
    "forecast:v5:bad": "{", // unreadable: dropped
    cities: "[]",
  });
  pruneCached([leeds], now, store);
  assert.deepEqual([...store.m.keys()].sort(), ["cities", "forecast:v5:52.00,-1.00", "forecast:v5:53.80,-1.55"]);
});

test("a saved forecast missing a measure is ignored rather than crashing the screens", () => {
  const place = { name: "Leeds", latitude: 53.8, longitude: -1.55 };
  const store = memory();
  const f = makeForecast();
  putCached(place, f, store);
  assert.ok(getCached(place, store));
  const { tempMax, ...rest } = f.daily;
  assert.equal(isCachedForecast({ savedAt: 1, forecast: { ...f, daily: rest } }), false);
});

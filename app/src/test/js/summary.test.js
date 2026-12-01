import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise, fromToday, localDate } from "../../main/assets/js/data/summary.js";
import { makeForecast, DAYS } from "./fixtures.js";

test("a model that stops after day 4 is not present on later days", () => {
  const days = summarise(makeForecast({ endAfterDay: { meteofrance: 4 } }));
  assert.equal(days[3].present.length, 5);
  assert.equal(days[4].present.length, 4);
  assert.ok(!days[4].present.includes("meteofrance"));
  assert.equal(days[4].rain.models.meteofrance, null);
});

test("hours with no model data stay null instead of becoming zero", () => {
  const f = makeForecast();
  for (const s of Object.values(f.hourly)) for (const id of Object.keys(s)) s[id] = s[id].map((v, k) => (k < 24 ? null : v));
  const [today] = summarise(f);
  assert.equal(today.hours[0].rain, null);
  assert.equal(today.hours[0].cloud, null);
  assert.equal(today.hours[0].gust, null);
});

test("cloud is the daytime mean", () => {
  const f = makeForecast();
  for (const id of Object.keys(f.hourly.cloud)) f.hourly.cloud[id] = f.hourly.cloud[id].map((_, k) => (k % 24 >= 6 && k % 24 < 18 ? 10 : 100));
  assert.equal(summarise(f)[0].cloud.avg, 10);
});

test("part-of-day gust averages each model's own max, like the daily value", () => {
  const f = makeForecast();
  // Each model peaks at a different hour of the morning, so averaging first would hide the peaks.
  Object.keys(f.hourly.gusts).forEach((id, m) => { f.hourly.gusts[id] = f.hourly.gusts[id].map((_, k) => (k === 6 + m ? 60 : 20)); });
  const morning = summarise(f)[0].parts.find((p) => p.label === "Morning");
  assert.equal(morning?.gust, 60);
});

test("fromToday drops days before today", () => {
  const days = summarise(makeForecast());
  assert.deepEqual(fromToday(days, DAYS[2]).map((d) => d.date), DAYS.slice(2));
  assert.equal(localDate(new Date(2026, 0, 5)), "2026-01-05");
});

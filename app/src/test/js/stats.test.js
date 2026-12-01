import { test } from "node:test";
import assert from "node:assert/strict";
import { outlierAt, partOfDay, partOfDayPerModel, hourlyToDaily, dailyMeanBetween } from "../../main/assets/js/data/stats.js";
import { HOURS, DAYS } from "./fixtures.js";

/** One model's hourly series: f(day index, hour of day), or null. */
const hourly = (f) => HOURS.map((_, k) => f(Math.floor(k / 24), k % 24));

test("the outlier is the model furthest from the average, ignoring missing models", () => {
  assert.equal(outlierAt({ metoffice: [10], ecmwf: [11], gfs: [18], icon: [null] }, 0), "gfs");
  assert.equal(outlierAt({ metoffice: [null], ecmwf: [null] }, 0), null);
});

test("part of day covers [from, to): the end hour is left out", () => {
  const s = { ecmwf: hourly((_, h) => h) };
  assert.equal(partOfDay(s, HOURS, DAYS[0], 6, 12, "max"), 11);
  assert.equal(partOfDay(s, HOURS, DAYS[0], 6, 12, "sum"), 6 + 7 + 8 + 9 + 10 + 11);
  assert.equal(partOfDay(s, HOURS, DAYS[0], 6, 12, "avg"), 8.5);
});

test("a model missing an hour is skipped, not counted as zero", () => {
  const s = { ecmwf: hourly(() => 4), gfs: hourly((_, h) => (h === 7 ? null : 2)) };
  // Hour 7 averages only ECMWF (4); the other hours average 3.
  assert.equal(partOfDay(s, HOURS, DAYS[0], 6, 9, "sum"), 3 + 4 + 3);
});

test("an all-missing part of the day gives null", () => {
  const s = { ecmwf: hourly(() => null) };
  assert.equal(partOfDay(s, HOURS, DAYS[0], 0, 6, "avg"), null);
  assert.equal(partOfDayPerModel(s, HOURS, DAYS[0], 0, 6, "max"), null);
});

test("per-model max takes each model's peak before averaging", () => {
  // The peaks fall in different hours, so averaging first would flatten them to 20.
  const s = { ecmwf: hourly((_, h) => (h === 13 ? 60 : 20)), gfs: hourly((_, h) => (h === 15 ? 40 : 20)) };
  assert.equal(partOfDayPerModel(s, HOURS, DAYS[0], 12, 18, "max"), 50);
  assert.equal(partOfDay(s, HOURS, DAYS[0], 12, 18, "max"), 40);
});

test("per-model sum leaves out a model with no hours in the window", () => {
  const s = { ecmwf: hourly(() => 1), gfs: hourly((_, h) => (h < 6 ? null : 1)) };
  assert.equal(partOfDayPerModel(s, HOURS, DAYS[0], 0, 6, "sum"), 6);
});

test("hourly to daily combines each model's hours per day and keeps gaps as null", () => {
  const s = { ecmwf: hourly((d, h) => (d === 2 ? null : d * 100 + h)) };
  const max = hourlyToDaily(s, HOURS, DAYS, Math.max).ecmwf;
  const min = hourlyToDaily(s, HOURS, DAYS, Math.min).ecmwf;
  assert.deepEqual(max?.slice(0, 3), [23, 123, null]);
  assert.deepEqual(min?.slice(0, 3), [0, 100, null]);
});

test("daily mean between hours averages only [from, to) and only hours with values", () => {
  const s = { ecmwf: hourly((d, h) => (d === 1 && h === 10 ? null : h)) };
  const out = dailyMeanBetween(s, HOURS, DAYS, 6, 18).ecmwf;
  assert.equal(out?.[0], 11.5); // mean of 6..17
  assert.equal(out?.[1], (6 + 7 + 8 + 9 + 11 + 12 + 13 + 14 + 15 + 16 + 17) / 11);
  assert.equal(dailyMeanBetween({ gfs: hourly(() => null) }, HOURS, DAYS, 6, 18).gfs?.[0], null);
});

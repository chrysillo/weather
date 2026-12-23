// The readout above the through-the-day chart: the picked hour, now, or the day.
import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise } from "../../main/assets/js/data/summary.js";
import { MODELS } from "../../main/assets/js/config/constants.js";
import { hourReadout, hourText } from "../../main/assets/js/ui/components/hourReadout.js";
import { hourX, tempScale } from "../../main/assets/js/ui/components/throughDay.js";
import { makeForecast } from "./fixtures.js";

const ids = MODELS.map((m) => m.id);
const setHour = (f, key, k, v) => { for (const id of ids) f.hourly[key][id][k] = v; return f; };
const NOON = new Date(Date.UTC(2026, 10, 30, 12, 20)); // the fixture's first day
const text = (html) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

test("a picked hour shows that hour's own values and a way back", () => {
  const f = makeForecast();
  setHour(f, "temp", 15, 8); setHour(f, "rain", 15, 1.4); setHour(f, "gusts", 15, 31); setHour(f, "cloud", 15, 72);
  setHour(f, "rain", 14, 0); setHour(f, "rain", 16, 5);
  const html = hourReadout(summarise(f)[0], 15, NOON);
  assert.equal(text(html), "15:00 8° 1.4 mm 31 mph 72 %");
  assert.ok(html.includes("data-clear"));
});

test("with nothing picked, today shows now and other days show the date", () => {
  const f = makeForecast();
  setHour(f, "temp", 12, 9);
  const days = summarise(f);
  assert.match(text(hourReadout(days[0], null, NOON)), /^Now 9°/);
  assert.match(text(hourReadout(days[1], null, NOON)), /^Tuesday 1 December/);
  assert.ok(!hourReadout(days[0], null, NOON).includes("data-clear"));
});

test("snow takes the cloud's place only in an hour with snow", () => {
  const f = makeForecast();
  setHour(f, "snow", 9, 0.4);
  const d = summarise(f)[0];
  assert.match(text(hourReadout(d, 9, NOON)), /0\.4 cm$/);
  assert.match(text(hourReadout(d, 10, NOON)), /%$/);
});

test("missing values stay missing", () => {
  const f = makeForecast();
  for (const key of ["temp", "rain", "gusts", "cloud", "snow"]) setHour(f, key, 5, null);
  setHour(f, "gusts", 6, null);
  const d = summarise(f)[0];
  assert.match(text(hourReadout(d, 5, NOON)), /^05:00 No data/);
  assert.equal(hourText(d.hours[5]), "05:00, no data");
  assert.ok(text(hourReadout(d, 6, NOON)).includes("– mph"));
  assert.ok(!hourText(d.hours[6]).includes("gusts"));
});

test("the marker's place: hour centres across, the day's low to high down", () => {
  assert.ok(Math.abs(hourX(0, 24) - 100 / 48) < 1e-9);
  const at = (temp) => ({ temp });
  const s = tempScale([at(2), at(null), at(10)]);
  assert.ok(s && s.y(10) < s.y(6) && s.y(6) < s.y(2));
  assert.equal(tempScale([at(2), at(null)]), null);
});

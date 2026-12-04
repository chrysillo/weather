import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise } from "../../main/assets/js/data/summary.js";
import { brokenLine, weekLanes } from "../../main/assets/js/ui/components/laneChart.js";
import { dayIcon, hoursIcon } from "../../main/assets/js/ui/weatherIcons.js";
import { weekday, longDate } from "../../main/assets/js/ui/format.js";
import { makeForecast } from "./fixtures.js";

test("lines break where a model has no data instead of dropping to zero", () => {
  const svg = brokenLine([1, 2, null, null, 5], (i) => i, (v) => v, `stroke="red"`);
  assert.equal((svg.match(/<polyline/g) ?? []).length, 1);
  assert.equal((svg.match(/<circle/g) ?? []).length, 1);
  assert.ok(!svg.includes(",0"));
});

test("a part of the day takes its snow from its own hours", () => {
  const f = makeForecast({ hourly: { rain: 0.6 } });
  for (const id of Object.keys(f.hourly.weatherCode)) f.hourly.weatherCode[id] = f.hourly.weatherCode[id].map((_, k) => (k >= 18 && k < 24 ? 73 : 61));
  const d = summarise(f)[0];
  assert.equal(hoursIcon(d.parts[1].hours, false), "rainMod");
  assert.match(hoursIcon(d.parts[3].hours, false), /^snow/);
});

test("hours with no data get the no-data icon", () => {
  assert.equal(hoursIcon([], false), "none");
  const f = makeForecast();
  for (const s of Object.values(f.hourly)) for (const id of Object.keys(s)) s[id] = s[id].map(() => null);
  for (const s of Object.values(f.daily)) for (const id of Object.keys(s)) s[id] = s[id].map(() => null);
  assert.equal(dayIcon(summarise(f)[0]), "none");
});

test("dates read as local days", () => {
  assert.equal(weekday("2026-11-30"), "Mon");
  assert.match(longDate("2026-11-30"), /Monday 30 November/);
});

test("thunder only some models see doesn't change the day icon", async () => {
  const f = makeForecast({ daily: { rain: 3, weatherCode: 80 } });
  f.daily.weatherCode.gfs = f.daily.weatherCode.gfs.map(() => 95);
  const d = summarise(f)[0];
  assert.ok(d.events.some((e) => e.key === "thunder"));
  assert.notEqual(dayIcon(d), "thunder");
  f.daily.weatherCode.ecmwf = f.daily.weatherCode.ecmwf.map(() => 95);
  f.daily.weatherCode.icon = f.daily.weatherCode.icon.map(() => 95);
  assert.equal(dayIcon(summarise(f)[0]), "thunder");
});

test("the heavy rain line only shows when the rain axis reaches it", () => {
  const dry = summarise(makeForecast({ daily: { rain: 2 } }));
  assert.ok(!weekLanes(dry, "range", 0).includes(">heavy "));
  const wet = summarise(makeForecast({ daily: { rain: 18 } }));
  assert.ok(weekLanes(wet, "range", 0).includes(">heavy "));
});

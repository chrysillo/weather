// The panel behind a warning chip: each model's figure, against the same levels that raise the warning.
import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise } from "../../main/assets/js/data/summary.js";
import { LIMITS, MODELS } from "../../main/assets/js/config/constants.js";
import { DETAIL, eventDetail, figure } from "../../main/assets/js/ui/components/eventDetail.js";
import { makeForecast, setDaily } from "./fixtures.js";

const event = (f, key, day = 0) => { const d = summarise(f)[day]; return { d, e: d.events.find((x) => x.key === key) }; };

test("evidence gives every model's figure, the hour it peaks and whether it counts", () => {
  const f = makeForecast({ daily: { gusts: 50 }, endAfterDay: { meteofrance: 0 } });
  setDaily(f, "gusts", "gfs", 0, 40);
  f.hourly.gusts.ecmwf[17] = 50;
  const { d, e } = event(f, "gale");
  assert.equal(e.evidence.length, MODELS.length);
  const by = Object.fromEntries(e.evidence.map((v) => [v.model, v]));
  assert.deepEqual([by.ecmwf.value, by.ecmwf.hit, by.ecmwf.at?.slice(11)], [50, true, "17:00"]);
  assert.deepEqual([by.gfs.value, by.gfs.hit], [40, false]);
  assert.deepEqual([by.meteofrance.value, by.meteofrance.at], [null, null]);
  const html = eventDetail(d, e);
  assert.ok(html.includes("3 of 4 models") && html.includes("47 mph or more") && html.includes("no data"));
});

test("the panel's test for each figure agrees with the event's own count", () => {
  const f = makeForecast({ daily: { gusts: 50, rain: 20, snow: 1, tempMin: -2 }, hourly: { visibility: 0.3, cape: 900 } });
  const seen = summarise(f)[0].events;
  assert.deepEqual(new Set(seen.map((e) => e.key)), new Set(["gale", "rain", "snow", "frost", "fog", "thunder"]));
  for (const e of seen) for (const v of e.evidence) assert.equal(DETAIL[e.key].pass(v.value), v.hit, `${e.key} ${v.model}`);
});

test("a storm code counts whatever the storm energy says", () => {
  const f = makeForecast({ daily: { weatherCode: 95 }, hourly: { cape: 100 }, without: { cape: ["metoffice"] } });
  const { d, e } = event(f, "thunder");
  assert.ok(e.evidence.every((v) => v.coded && v.hit));
  const html = eventDetail(d, e);
  assert.ok(html.includes("5 of 5 models") && !html.includes("no data"));
});

test("a model with a weather code but no storm energy counts as not forecasting storms, not as missing", () => {
  const f = makeForecast({ hourly: { cape: 900 }, without: { cape: ["metoffice"] } });
  const { d, e } = event(f, "thunder");
  const html = eventDetail(d, e);
  assert.ok(html.includes("4 of 5 models") && html.includes("no storms forecast") && !html.includes("no data"));
});

test("a figure never rounds across the warning level", () => {
  assert.equal(figure("gale", LIMITS.gustGale - 0.3), "46.7");
  assert.equal(figure("gale", LIMITS.gustGale + 0.3), "47");
  assert.equal(figure("frost", 0.4), "0.4");
  assert.equal(figure("frost", -0.2), "0");
  assert.equal(figure("fog", 0.96), "0.96");
});

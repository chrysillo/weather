import { test } from "node:test";
import assert from "node:assert/strict";
import { dayEvents } from "../../main/assets/js/data/events.js";
import { makeForecast, setDaily, HOURS, DAYS } from "./fixtures.js";

test("events count only the models that supplied the data", () => {
  const f = makeForecast({ without: { cape: ["metoffice"] }, hourly: { cape: 1200 } });
  const thunder = dayEvents(f)[0].find((e) => e.key === "thunder");
  assert.equal(thunder?.models.length, 4);
  // Weather codes come from all five, so all five could judge thunder.
  assert.equal(thunder?.of, 5);
});

test("a model missing a day isn't counted against an event", () => {
  const f = makeForecast({ endAfterDay: { meteofrance: 4 }, daily: { gusts: 80 } });
  const gale = dayEvents(f)[5].find((e) => e.key === "gale");
  assert.equal(gale?.models.length, 4);
  assert.equal(gale?.of, 4);
});

test("strong gusts are only listed when no model reaches gale", () => {
  const f = setDaily(makeForecast({ daily: { gusts: 60 } }), "gusts", "gfs", 0, 80);
  const keys = dayEvents(f)[0].map((e) => e.key);
  assert.ok(keys.includes("gale"));
  assert.ok(!keys.includes("gust"));
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { dayEvents } from "../../main/assets/js/data/events.js";
import { eventChips } from "../../main/assets/js/ui/glyphs.js";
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

test("strong gusts give way to gale only when most models reach gale", () => {
  const f = makeForecast({ daily: { gusts: 40 } });
  const wind = () => dayEvents(f)[0].filter((e) => e.key === "gale" || e.key === "gust").map((e) => [e.key, e.models.length]);
  assert.deepEqual(wind(), [["gust", 5]]);
  setDaily(f, "gusts", "gfs", 0, 50); setDaily(f, "gusts", "icon", 0, 50);
  assert.deepEqual(wind(), [["gale", 2], ["gust", 5]]);
  assert.deepEqual(eventChips(dayEvents(f)[0]).match(/data-event="\w+"/g), ['data-event="gust"']);
  setDaily(f, "gusts", "ecmwf", 0, 50);
  assert.deepEqual(wind(), [["gale", 3]]);
});

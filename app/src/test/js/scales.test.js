import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise } from "../../main/assets/js/data/summary.js";
import { agreeLevel, dayRainLevel, hasSnow, spreadLevel, sunAxis, tempColor } from "../../main/assets/js/ui/scales.js";
import { LIMITS } from "../../main/assets/js/config/constants.js";
import { makeForecast, setDaily } from "./fixtures.js";

test("heavy rain is one level everywhere", () => {
  assert.equal(dayRainLevel(LIMITS.heavyRain - 0.1), 2);
  assert.equal(dayRainLevel(LIMITS.heavyRain), 3);
});

test("too few models can't agree", () => {
  const f = makeForecast({ endAfterDay: { meteofrance: 4, icon: 4, metoffice: 4 } });
  const d = summarise(f)[5];
  assert.equal(d.present.length, 2);
  assert.equal(agreeLevel(d), -1);
  assert.equal(spreadLevel(d.rain, "rain"), -1);
});

test("snow disagreement counts once snow is forecast", () => {
  const f = setDaily(makeForecast(), "snow", "gfs", 0, 5);
  const d = summarise(f)[0];
  assert.ok(hasSnow(d));
  assert.equal(agreeLevel(d), 2);
});

test("a trace of snow isn't shown", () => {
  const f = setDaily(makeForecast(), "snow", "gfs", 0, 0.01);
  assert.equal(hasSnow(summarise(f)[0]), false);
});

test("missing temperature isn't coloured as 0 °C", () => {
  assert.equal(tempColor(null), "var(--faint)");
  assert.notEqual(tempColor(0), "var(--faint)");
});

test("sunshine axis grows with long days", () => {
  assert.equal(sunAxis(summarise(makeForecast({ daily: { sunshine: 13.2 } }))), 14);
  assert.equal(sunAxis(summarise(makeForecast())), 8);
});

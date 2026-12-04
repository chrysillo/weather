// Every screen renders from a forecast with a model missing on later days, without throwing or drawing zeros for missing data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise } from "../../main/assets/js/data/summary.js";
import { forecastView } from "../../main/assets/js/views/forecast.js";
import { modelsView } from "../../main/assets/js/views/models.js";
import { makeForecast, DAYS } from "./fixtures.js";

const days = summarise(makeForecast({ endAfterDay: { meteofrance: 4 }, without: { cape: ["metoffice"] } }));

test("forecast view renders every day, with a coverage note on short days", () => {
  for (let i = 0; i < days.length; i++) {
    const html = forecastView(days, i);
    assert.ok(!html.includes("Today"));
    assert.equal(html.includes("4 of 5 models"), i >= 4);
  }
});

test("the home screen ends with the week's range and numbers; the Models screen has a line chart per measure, sunshine included", () => {
  const home = forecastView(days, 0);
  assert.ok(home.includes('class="sec trends"') && home.includes('class="sec numbers"'));
  const models = modelsView(days, 0);
  assert.ok(models.includes("Sunshine for each model") && models.includes("Who differs"));
});

test("above the week's range, the home screen shows averages only, no model spread", () => {
  const html = forecastView(days, 0).split('class="sec trends"')[0];
  for (const mark of ["class=\"pips", "class=\"agl", "class=\"tk", "class=\"band", "msum"]) assert.ok(!html.includes(mark), mark);
});

test("no NaN or undefined leaks into markup", () => {
  const html = forecastView(days, 6) + modelsView(days, 6);
  assert.ok(!/NaN|undefined/.test(html));
});

test("every week column has one precipitation line; snow takes the rain's place on a snow day", async () => {
  const { weekColumns } = await import("../../main/assets/js/ui/components/weekColumns.js");
  const { makeForecast, setDaily } = await import("./fixtures.js");
  const f = makeForecast({ daily: { rain: 3 } });
  for (const id of Object.keys(f.daily.snow)) setDaily(f, "snow", id, 2, 1.5);
  const cols = weekColumns(summarise(f), 0).split("<button").slice(1);
  const rowCounts = cols.map((c) => (c.match(/class="rn/g) ?? []).length);
  assert.deepEqual(new Set(rowCounts), new Set([1]));
  assert.ok(cols[2].includes(">1.5<small> cm</small>") && !cols[2].includes(">3.0<"));
  assert.ok(cols[0].includes(">3.0<"));
});

test("a dry day shows its rain number, not a word, in the week strip", async () => {
  const { weekColumns } = await import("../../main/assets/js/ui/components/weekColumns.js");
  const { makeForecast } = await import("./fixtures.js");
  const cols = weekColumns(summarise(makeForecast({ daily: { rain: 0 } })), 0).split("<button").slice(1);
  assert.ok(cols.every((c) => !c.includes("Dry") && /class="rn"[^>]*>0</.test(c)));
});

test("the forecast tab lists only events most models agree on; the models tab shows the rest", async () => {
  const { makeForecast } = await import("./fixtures.js");
  const f = makeForecast({ daily: { rain: 3, weatherCode: 80 } });
  f.daily.weatherCode.gfs = f.daily.weatherCode.gfs.map(() => 95);
  const d = summarise(f);
  assert.ok(d[0].events.some((e) => e.key === "thunder"));
  assert.ok(!forecastView(d, 0).includes("Thunder"));
  assert.ok(modelsView(d, 0).includes("Thunder"));
});

test("through the day shows sun bars in clear dry daylight hours, but not in fog", async () => {
  const { throughDay } = await import("../../main/assets/js/ui/components/throughDay.js");
  const { makeForecast } = await import("./fixtures.js");
  const clear = throughDay(summarise(makeForecast({ hourly: { rain: 0, cloud: 0, weatherCode: 0 } }))[0]);
  const fog = throughDay(summarise(makeForecast({ hourly: { rain: 0, cloud: 0, weatherCode: 45 } }))[0]);
  assert.ok(clear.includes('class="sun"'));
  assert.ok(!fog.includes('class="sun"'));
});

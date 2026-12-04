// Fog per hour, the fog icon, daylight, the through-the-day chart and the day panel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { summarise } from "../../main/assets/js/data/summary.js";
import { isFogCode } from "../../main/assets/js/data/codes.js";
import { LIMITS, MODELS } from "../../main/assets/js/config/constants.js";
import { hoursIcon } from "../../main/assets/js/ui/weatherIcons.js";
import { throughDay, daylight, hourNow, windStyle } from "../../main/assets/js/ui/components/throughDay.js";
import { dayPanel } from "../../main/assets/js/ui/components/dayPanel.js";
import { makeForecast } from "./fixtures.js";

const ids = MODELS.map((m) => m.id);
/** Set an hourly value for the first `count` models at hour k of the week. */
const setHour = (f, key, k, v, count = ids.length) => { for (const id of ids.slice(0, count)) f.hourly[key][id][k] = v; return f; };
/** Each hour's sun bar height in %, or 0 where the hour has no sun bar. */
const sunBars = (html) => [...html.split('<div class="hb gb"')[0].matchAll(/<i([^>]*)><\/i>/g)]
  .map(([, a]) => (a.includes('class="sun"') ? Number(/height:([\d.]+)%/.exec(a)?.[1]) : 0));

test("fog codes are 45 and 48 only", () => {
  assert.deepEqual([0, 3, 44, 45, 48, 49, 51].filter(isFogCode), [45, 48]);
});

test("an hour counts models calling fog by code or by low visibility, out of those that could", () => {
  const f = makeForecast();
  setHour(f, "weatherCode", 0, 45, 1);
  setHour(f, "visibility", 1, LIMITS.fogVisibility - 0.1, 2);
  setHour(f, "visibility", 2, LIMITS.fogVisibility, 5); // at the limit is not fog
  const h = summarise(f)[0].hours;
  assert.deepEqual([h[0].fog, h[1].fog, h[2].fog], [1, 2, 0]);
  assert.equal(h[0].fogOf, ids.length);
});

test("a model with neither code nor visibility can't vote on fog", () => {
  const f = makeForecast({ without: { weatherCode: [ids[0]], visibility: [ids[0]] } });
  assert.equal(summarise(f)[0].hours[0].fogOf, ids.length - 1);
  const none = makeForecast({ without: { weatherCode: ids, visibility: ids } });
  const h = summarise(none)[0].hours[0];
  assert.deepEqual([h.fog, h.fogOf], [0, 0]);
});

test("dry hours show the fog icon only when most models call fog", () => {
  const most = Math.ceil((ids.length + 1) / 2);
  const fogged = (count) => {
    const f = makeForecast({ hourly: { cloud: 0 } });
    for (let k = 9; k < 12; k++) setHour(f, "weatherCode", k, 45, count);
    return hoursIcon(summarise(f)[0].hours.slice(9, 12), false);
  };
  assert.equal(fogged(most), "fog");
  assert.notEqual(fogged(1), "fog");
});

test("rain wins over fog for the icon", () => {
  const f = makeForecast({ hourly: { rain: 3, weatherCode: 45 } });
  assert.notEqual(hoursIcon(summarise(f)[0].hours.slice(9, 12), false), "fog");
});

test("daylight is short in winter, long in summer, and in local (BST) time", () => {
  const [wr, ws] = daylight("2026-12-21"), [sr, ss] = daylight("2026-06-21");
  assert.ok(ws - wr > 7 && ws - wr < 8, `winter day ${ws - wr}h`);
  assert.ok(ss - sr > 16.5 && ss - sr < 17.5, `summer day ${ss - sr}h`);
  // Leeds on the shortest day: about 08:23 to 15:35. Within 20 minutes is plenty for hour bars.
  assert.ok(Math.abs(wr - 8.38) < 0.34 && Math.abs(ws - 15.58) < 0.34, `winter ${wr}-${ws}`);
  // Noon sits an hour later in summer because of BST.
  assert.ok(Math.abs((sr + ss) / 2 - (wr + ws) / 2 - 1) < 0.05);
});

test("sun bars only in daylight hours, and add up to the day's sunshine total", () => {
  const [rise, set] = daylight("2026-11-30");
  const bars = (cloud, sunshine) => sunBars(throughDay(summarise(makeForecast({ hourly: { cloud, weatherCode: 0 }, daily: { sunshine } }))[0]));
  const clear = bars(0, 5);
  assert.equal(clear.length, 24);
  clear.forEach((h, i) => { if (i + 1 <= rise || i >= set) assert.equal(h, 0, `hour ${i} is dark`); });
  // Heights are % of the lane, where a full sunny hour is RAIN_ROOM (80%).
  const hours = (hs) => hs.reduce((a, b) => a + b, 0) / 80;
  assert.ok(Math.abs(hours(clear) - 5) < 0.06, `clear ${hours(clear)}`);
  assert.ok(Math.abs(hours(bars(50, 1)) - 1) < 0.06);
  assert.ok(hours(bars(0, 1)) < hours(clear), "less sunshine, lower bars under the same sky");
  assert.ok(bars(0, 0).every((h) => h === 0), "no sunshine, no bars even under a clear sky");
  assert.ok(bars(100, 3).every((h) => h === 0), "overcast all day: nowhere to put sun");
});

test("sunshine goes to the clearer hours, never more than an hour each", async () => {
  const { shareSunshine } = await import("../../main/assets/js/ui/components/throughDay.js");
  const out = shareSunshine([1, 0.5, 0, 1], [1, 1, 1, 0.5], 2);
  assert.ok(out[0] > out[1] && out[2] === 0);
  assert.ok(out.every((v, i) => v <= [1, 1, 1, 0.5][i] + 1e-9));
  assert.ok(Math.abs(out.reduce((a, b) => a + b, 0) - 2) < 1e-9);
  // More sunshine than the daylight can hold fills every clear hour and stops.
  assert.deepEqual(shareSunshine([1, 0.2], [1, 1], 5), [1, 1]);
  // Without a total, clearness stands in for sunshine.
  assert.deepEqual(shareSunshine([0.3, 0], [1, 1], null), [0.3, 0]);
});

test("low visibility alone stops the sun bars", () => {
  const html = throughDay(summarise(makeForecast({ hourly: { cloud: 0, weatherCode: 0, visibility: 0.2 } }))[0]);
  assert.ok(!html.includes('class="sun"'));
});

test("a wet hour draws rain, not sun, and the wettest hour is labelled", () => {
  const f = makeForecast({ hourly: { cloud: 0, weatherCode: 0 } });
  setHour(f, "rain", 12, 2.4);
  setHour(f, "rain", 13, 0.6);
  const html = throughDay(summarise(f)[0]);
  assert.equal(sunBars(html)[12], 0);
  assert.equal((html.match(/class="pk"[^>]*>[^<]*<small> mm/g) ?? []).length, 1);
  assert.match(html, /class="pk"[^>]*>2\.4<small> mm/);
});

test("a dry day has no rain label; the strongest gust gets one chip", () => {
  const f = makeForecast();
  setHour(f, "gusts", 15, 55);
  const html = throughDay(summarise(f)[0]);
  assert.ok(!html.includes("<small> mm"));
  const chips = html.split('<div class="hb gb"')[1].match(/class="pk"/g) ?? [];
  assert.equal(chips.length, 1);
  assert.ok(html.includes(">55<"));
});

test("the temperature line labels the day's high and low", () => {
  const f = makeForecast();
  for (const id of ids) f.hourly.temp[id] = f.hourly.temp[id].map((_, k) => 4 + (k % 24 === 14 ? 9 : k % 24 === 5 ? -3 : 0));
  const html = throughDay(summarise(f)[0]);
  assert.equal((html.match(/<polyline/g) ?? []).length, 1);
  assert.match(html, /class="tl"[^>]*>13°/);
  assert.match(html, /class="tl lo"[^>]*>1°/);
});

test("light wind is green, strong and gale keep their colours", () => {
  assert.match(windStyle(10), /var\(--wind\)/);
  assert.match(windStyle(LIMITS.gustStrong), /var\(--g1\)/);
  assert.match(windStyle(LIMITS.gustGale), /var\(--g2\)/);
});

test("the time now shows on today only, in UK time", () => {
  assert.equal(hourNow("2026-07-01", new Date(Date.UTC(2026, 6, 1, 13, 30))), 14.5); // BST
  assert.equal(hourNow("2026-12-01", new Date(Date.UTC(2026, 11, 1, 13, 30))), 13.5);
  assert.equal(hourNow("2026-12-02", new Date(Date.UTC(2026, 11, 1, 13, 30))), null);
  const days = summarise(makeForecast());
  const now = new Date(Date.UTC(2026, 10, 30, 12, 0));
  assert.match(throughDay(days[0], now), /class="now" style="left:50%"/);
  assert.match(throughDay(days[0], now), />now</);
  assert.ok(!throughDay(days[0], now).includes(">12:00<"), "the 12 tick gives way to now");
  assert.ok(!throughDay(days[1], now).includes('class="now"'));
});

test("the gale line shows, labelled, only on days a gust reaches gale", () => {
  assert.ok(!throughDay(summarise(makeForecast())[0]).includes('class="hg"'));
  const f = makeForecast();
  setHour(f, "gusts", 15, LIMITS.gustGale + 3);
  assert.match(throughDay(summarise(f)[0]), /class="hg"[^>]*><span[^>]*>gale</);
});

test("hours with no data draw as missing, not as zero", () => {
  const html = throughDay(summarise(makeForecast({ endAfterDay: Object.fromEntries(ids.map((id) => [id, 1])) }))[1]);
  assert.ok(!html.includes('class="sun"'));
  assert.equal((html.match(/class="na"/g) ?? []).length, 48);
});

test("the day panel shows the date and events, no icon or big high/low", () => {
  const html = dayPanel(summarise(makeForecast({ daily: { rain: 6.2, tempMax: 14, tempMin: 12 } }))[0]);
  assert.ok(!html.includes('class="big"') && !html.includes('class="dayh"'));
  assert.ok(!html.includes("mm") && !html.includes("mph") && !html.includes("h sun"));
});

// @ts-check
import { DAY_PARTS, LIMITS } from "../config/constants.js";
import { partOfDay } from "../data/stats.js";
import { card } from "../ui/components/card.js";
import { dayTable } from "../ui/components/dayTable.js";
import { cloudIcon, rainIcon, WIND_ICON } from "../ui/icons.js";
import { num } from "../ui/format.js";
/** @typedef {import("../types.js").Forecast} Forecast */

/** Sky/rain icon per part of the day, plus wind icon when gusty. @param {Forecast} f */
export function morningToNightCard(f) {
  const { days, hours, hourly } = f;
  const rows = DAY_PARTS.map(([label, from, to]) => ({
    label,
    cells: days.map((d) => {
      const cloud = partOfDay(hourly.cloud, hours, d, from, to, "avg");
      const rain = partOfDay(hourly.rain, hours, d, from, to, "sum");
      const gust = partOfDay(hourly.gusts, hours, d, from, to, "max");
      const icon = rainIcon(rain ?? 0) || cloudIcon(cloud);
      const wind = gust != null && gust >= LIMITS.gustStrong ? `<div class="wind">${WIND_ICON}</div>` : "";
      return { html: icon + wind, title: `${num(rain, 1)} mm rain · gusts ${num(gust)} km/h` };
    }),
  }));
  return card({ title: "Morning to night", body: dayTable(days, rows, { icons: true }) });
}

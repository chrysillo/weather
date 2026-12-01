// @ts-check
// Through the day: four parts (night first), each with icon, rain, peak gust, and hourly rain bars and a gust strip.
import { LIMITS } from "../../config/constants.js";
import { gustColor, gustOpacity, rainColor, rateLevel } from "../scales.js";
import { weatherIcon, hoursIcon } from "../weatherIcons.js";
import { gustChip } from "../glyphs.js";
import { mm } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

const pad = (/** @type {number} */ h) => String(h).padStart(2, "0");
const BAR_FLOOR = 2; // mm/h: the hourly bars' full height is at least this, so drizzle doesn't fill them

/** @param {DaySummary} d */
export function throughDay(d) {
  const max = Math.max(BAR_FLOOR, ...d.hours.map((h) => h.rain ?? 0));
  /** @param {import("../../types.js").HourSummary} h */
  const rainBar = (h) => h.rain == null
    ? `<i class="na"></i>`
    : `<i style="height:${h.rain >= 0.05 ? Math.max(8, (h.rain / max) * 100) : 0}%;background:${rainColor(rateLevel(h.rain))}"></i>`;
  /** @param {import("../../types.js").HourSummary} h */
  const gustCell = (h) => h.gust == null ? `<i class="na"></i>` : `<i style="background:${gustColor(h.gust)};opacity:${gustOpacity(h.gust)}"></i>`;
  const parts = d.parts.map((p) => {
    const wet = (p.rain ?? 0) >= LIMITS.rainLight;
    const rainText = p.rain == null ? "–" : wet ? `${mm(p.rain)} mm` : "Dry";
    const bars = p.hours.map(rainBar).join(""), strip = p.hours.map(gustCell).join("");
    return `<div><span class="pl">${p.label}</span><span class="hr">${pad(p.from)}–${pad(p.to)}</span>${weatherIcon(hoursIcon(p.hours, p.from === 0), 30)}
      <span class="rv" style="color:${wet ? "var(--r2)" : "var(--soft)"}">${rainText}</span>${gustChip(p.gust)}
      <span class="hb" aria-hidden="true">${bars}</span><span class="gs" aria-hidden="true">${strip}</span></div>`;
  }).join("");
  return `<div class="sech"><span class="lbl">Through the day</span><span>bars = rain each hour · strip = gusts</span></div><div class="ttd">${parts}</div>`;
}

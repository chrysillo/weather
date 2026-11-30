// @ts-check
// Through the day: four parts (night first), each with icon, rain, peak gust, and hourly rain bars and a gust strip.
import { LIMITS } from "../../config/constants.js";
import { gustColor, gustOpacity, rainColor, rateLevel } from "../scales.js";
import { weatherIcon, hoursIcon } from "../weatherIcons.js";
import { gustChip } from "../glyphs.js";
import { mm } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

const pad = (/** @type {number} */ h) => String(h).padStart(2, "0");

/** @param {DaySummary} d */
export function throughDay(d) {
  const max = Math.max(2, ...d.hours.map((h) => h.rain));
  const parts = d.parts.map((p) => {
    const wet = (p.rain ?? 0) >= LIMITS.rainLight;
    const bars = p.hours.map((h) => `<i style="height:${h.rain >= 0.05 ? Math.max(8, (h.rain / max) * 100) : 0}%;background:${rainColor(rateLevel(h.rain))}"></i>`).join("");
    const strip = p.hours.map((h) => `<i style="background:${gustColor(h.gust)};opacity:${gustOpacity(h.gust)}"></i>`).join("");
    return `<div><span class="pl">${p.label}</span><span class="hr">${pad(p.from)}–${pad(p.to)}</span>${weatherIcon(hoursIcon(d, p.hours, p.from === 0), 30)}
      <span class="rv" style="color:${wet ? "var(--r2)" : "var(--soft)"}">${wet ? `${mm(p.rain)} mm` : "Dry"}</span>${gustChip(p.gust)}
      <span class="hb" aria-hidden="true">${bars}</span><span class="gs" aria-hidden="true">${strip}</span></div>`;
  }).join("");
  return `<div class="sech"><span class="lbl">Through the day</span><span>bars = rain each hour · strip = gusts</span></div><div class="ttd">${parts}</div>`;
}

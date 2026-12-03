// @ts-check
// Selected-day detail: icon, high/low, then the day's events. The hour-by-hour picture is in Through the day; model spread lives on the Models tab.
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { coverageNote, eventChips } from "../glyphs.js";
import { degrees, longDate } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

/** @param {DaySummary} d */
export function dayPanel(d) {
  return `<section class="day" aria-label="${longDate(d.date)}">
    <div class="lbl">${longDate(d.date)}${coverageNote(d)}</div>
    <div class="dayh">${weatherIcon(dayIcon(d), 58)}<span class="big">${degrees(d.tempMax.avg)}<small> ${degrees(d.tempMin.avg)}</small></span></div>
    ${eventChips(d.events)}
  </section>`;
}

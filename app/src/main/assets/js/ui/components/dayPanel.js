// @ts-check
// Selected-day detail: a note if some models are missing, then the day's events. The hour-by-hour chart follows it; model spread lives on the Models screen.
import { coverageNote, eventChips } from "../glyphs.js";
import { longDate } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

/** @param {DaySummary} d */
export function dayPanel(d) {
  const note = coverageNote(d), chips = eventChips(d.events);
  if (!note && !chips) return "";
  return `<section class="day" aria-label="${longDate(d.date)}">
    ${note ? `<div class="lbl">${note}</div>` : ""}
    ${chips}
  </section>`;
}

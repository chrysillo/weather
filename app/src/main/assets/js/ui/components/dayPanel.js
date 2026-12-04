// @ts-check
// Selected-day detail: the day's events. The hour-by-hour chart follows it; model spread lives on the Models screen.
import { eventChips } from "../glyphs.js";
import { longDate } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

/** @param {DaySummary} d */
export function dayPanel(d) {
  const chips = eventChips(d.events);
  if (!chips) return "";
  return `<section class="day" aria-label="${longDate(d.date)}">
    ${chips}
  </section>`;
}

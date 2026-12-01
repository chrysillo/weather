// @ts-check
// Selected-day detail: icon, high/low and the day's totals beside them (rain, snow, strongest gust, sunshine, cloud),
// then the day's events. The hour-by-hour picture is in Through the day; model spread lives on the Models tab.
import { gustColor, hasSnow } from "../scales.js";
import { weatherIcon, dayIcon } from "../weatherIcons.js";
import { coverageNote, eventChips, lineIcon } from "../glyphs.js";
import { degrees, longDate, mm, num, round } from "../format.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

/** @param {string} icon @param {string} label for screen readers @param {string} value @param {string} unit */
const stat = (icon, label, value, unit) =>
  `<span class="st" aria-label="${label} ${value} ${unit}">${icon}<b>${value}</b><small>${unit}</small></span>`;

/** @param {DaySummary} d */
export function dayPanel(d) {
  const stats = [
    d.rain.avg != null && d.rain.avg < 0.05 ? stat(lineIcon("drop", 15, "var(--soft)"), "Rain", "Dry", "")
      : stat(lineIcon("drop", 15, "var(--r2)"), "Rain", mm(d.rain.avg), "mm"),
    hasSnow(d) ? stat(lineIcon("flake", 15, "var(--snow)"), "Snow", num(d.snow.avg, 1), "cm") : "",
    stat(lineIcon("wind", 15, gustColor(d.gusts.avg)), "Gusts up to", round(d.gusts.avg), "mph"),
    stat(lineIcon("sun", 15, "var(--sun)"), "Sunshine", num(d.sunshine.avg, 1), "h sun"),
    stat(lineIcon("cloud", 15, "var(--cloud-line)"), "Cloud", round(d.cloud.avg), "% cloud"),
  ];
  return `<section class="day" aria-label="${longDate(d.date)}">
    <div class="lbl">${longDate(d.date)}${coverageNote(d)}</div>
    <div class="dayh">${weatherIcon(dayIcon(d), 58)}<span class="big">${degrees(d.tempMax.avg)}<small> ${degrees(d.tempMin.avg)}</small></span>
      <div class="stats">${stats.join("")}</div></div>
    ${eventChips(d.events)}
  </section>`;
}

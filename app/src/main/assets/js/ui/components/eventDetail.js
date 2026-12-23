// @ts-check
// What is behind a warning chip: the level that sets it off, how many models reach it, and each model's own figure for the
// day against that level, with the hour it peaks. Drawn inside the #event dialog.
import { LIMITS, MODELS } from "../../config/constants.js";
import { bolt } from "../weatherIcons.js";
import { EVENTS, lineIcon } from "../glyphs.js";
import { clamp } from "../scales.js";
import { longDate } from "../format.js";
import { esc } from "../dom.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").DayEvent} DayEvent */
/** @typedef {import("../../types.js").EventKey} EventKey */
/** @typedef {import("../../types.js").Evidence} Evidence */

/** measure: what the figures are. rule: when a model counts. when: what the hour column gives. pass: the same test data/events.js
 * makes. cap: the scale stops here, so one model's 40 km view doesn't squash the rest (the figure is still printed).
 * @type {Record<EventKey, { measure: string, unit: string, dp: number, limit: number, rule: string, when: string, pass: (v: number) => boolean, cap?: number }>} */
export const DETAIL = {
  gale: { measure: "Strongest gust", unit: "mph", dp: 0, limit: LIMITS.gustGale, rule: `Gusts of ${LIMITS.gustGale} mph or more`, when: "peak", pass: (v) => v >= LIMITS.gustGale },
  gust: { measure: "Strongest gust", unit: "mph", dp: 0, limit: LIMITS.gustStrong, rule: `Gusts of ${LIMITS.gustStrong} to ${LIMITS.gustGale} mph`, when: "peak", pass: (v) => v >= LIMITS.gustStrong },
  rain: { measure: "Rain in the day", unit: "mm", dp: 1, limit: LIMITS.heavyRain, rule: `${LIMITS.heavyRain} mm of rain or more in the day`, when: "wettest", pass: (v) => v >= LIMITS.heavyRain },
  snow: { measure: "Snow in the day", unit: "cm", dp: 1, limit: LIMITS.snow, rule: `${LIMITS.snow} cm of snow or more in the day`, when: "heaviest", pass: (v) => v >= LIMITS.snow },
  frost: { measure: "Lowest temperature", unit: "°C", dp: 0, limit: LIMITS.frost, rule: `${LIMITS.frost} °C or lower`, when: "coldest", pass: (v) => v <= LIMITS.frost },
  fog: { measure: "Lowest visibility", unit: "km", dp: 1, limit: LIMITS.fogVisibility, rule: `Visibility under ${LIMITS.fogVisibility} km`, when: "from", pass: (v) => v < LIMITS.fogVisibility, cap: LIMITS.fogVisibility * 5 },
  storm: { measure: "Fall in pressure", unit: "hPa", dp: 0, limit: LIMITS.pressureFall, rule: `Pressure falling ${LIMITS.pressureFall} hPa or more within 24 hours`, when: "by", pass: (v) => v >= LIMITS.pressureFall },
  thunder: { measure: "Storm energy (CAPE)", unit: "J/kg", dp: 0, limit: LIMITS.thunderCape, rule: `Thunderstorms forecast, or storm energy of ${LIMITS.thunderCape} J/kg or more`, when: "peak", pass: (v) => v >= LIMITS.thunderCape },
};

/** A figure, with extra decimals when rounding would put it on the wrong side of the level (46.7 mph isn't a 47 mph gale).
 * @param {EventKey} key @param {number} v */
export function figure(key, v) {
  const { dp, pass } = DETAIL[key];
  let text = v.toFixed(dp);
  for (let n = dp + 1; n <= dp + 2 && pass(Number(text)) !== pass(v); n++) text = v.toFixed(n);
  return text.replace(/^-(0(\.0+)?)$/, "$1");
}

/** @param {DaySummary} d @param {DayEvent} e */
export function eventDetail(d, e) {
  const o = DETAIL[e.key];
  const known = e.evidence.flatMap((v) => (v.value == null ? [] : [v.value]));
  const lo = Math.min(o.limit, 0, ...known), hi = Math.max(o.limit, ...known.map((v) => Math.min(v, o.cap ?? Infinity)));
  // The level never sits hard against the end of the scale.
  const top = hi + (hi - lo || 1) * 0.12, x = (/** @type {number} */ v) => clamp(((v - lo) / (top - lo)) * 100, 0, 100);
  const row = (/** @type {Evidence} */ v) => {
    const m = MODELS.find((q) => q.id === v.model);
    if (!m) return "";
    const name = `<span class="m">${esc(m.name)}</span>`;
    if (v.value == null && !v.coded) return `${name}<span class="none">${v.hit ? "" : "no data"}</span>`;
    const dot = v.value == null ? "" : `<i class="${v.hit ? "hit" : ""}" style="left:${x(v.value)}%;--c:${m.color}"></i>`;
    return `${name}<span class="tr"><b style="left:${x(o.limit)}%"></b>${dot}</span>
      <span class="n${v.hit ? " hit" : ""}">${v.coded ? `<svg width="13" height="13" viewBox="0 0 24 24" role="img" aria-label="Thunderstorms forecast">${bolt()}</svg>` : ""}${v.value == null ? "" : figure(e.key, v.value)}</span>
      <span class="at">${v.at ? v.at.slice(11, 16) : ""}</span>`;
  };
  return `<div class="row"><h2 id="event-title" class="grow">${EVENTS[e.key].label}</h2><button type="button" class="icon" data-close aria-label="Close">${lineIcon("close", 20, "currentColor", 1.8)}</button></div>
    <p class="sub">${longDate(d.date)}</p>
    <p class="why"><b>${e.models.length} of ${e.of} models</b><span>${esc(o.rule)}</span></p>
    <div class="ed"><span class="h">${esc(o.measure)}</span><span class="h r">${o.unit}</span><span class="h r">${o.when}</span>${e.evidence.map(row).join("")}</div>
    <p class="legend"><span><i class="lv"></i>warning level</span><span><i class="hit"></i>reaches it</span><span><i class="miss"></i>doesn't</span>${e.evidence.some((v) => v.coded) ? `<span class="bolt"><svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true">${bolt()}</svg>storms forecast</span>` : ""}</p>`;
}

// @ts-check
// Small reusable marks: interface icons, gust chips, coverage note, event chips, model legend.
import { LIMITS, MODELS } from "../config/constants.js";
import { majorityOf } from "../data/codes.js";
import { gustColor, gustInk, gustLevel, clamp } from "./scales.js";
import { weatherIcon, bolt } from "./weatherIcons.js";
import { round } from "./format.js";
import { esc } from "./dom.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */
/** @typedef {import("../types.js").DayEvent} DayEvent */
/** @typedef {import("../types.js").EventKey} EventKey */

const CLOUD = "M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.8 9.2 4.9 4.9 0 0 1 17.2 19z";
const LINE = {
  pin: `<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>`,
  sliders: `<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>`,
  right: `<path d="M9 6l6 6-6 6"/>`,
  up: `<path d="M6 15l6-6 6 6"/>`,
  refresh: `<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.2h-4.2"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
  drop: `<path d="M12 3.5s-6 6.8-6 11a6 6 0 0 0 12 0c0-4.2-6-11-6-11z"/>`,
  wind: `<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 14h15a3 3 0 1 1-3 3"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>`,
  cloud: `<path d="${CLOUD}"/>`,
  moon: `<path d="M19 14.6A7.6 7.6 0 0 1 9.4 5 7.8 7.8 0 1 0 19 14.6z"/>`,
  flake: `<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>`,
  calendar: `<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>`,
  chart: `<path d="M4 19h16"/><path d="M7 16V10M12 16V6M17 16v-4"/>`,
  models: `<circle cx="7" cy="8" r="2"/><circle cx="17" cy="7" r="2"/><circle cx="12" cy="13" r="2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="16" r="2"/>`,
  gauge: `<path d="M4.5 16a7.5 7.5 0 1 1 15 0"/><path d="M12 16l3.5-4.5"/>`,
  close: `<path d="M6 6l12 12M18 6L6 18"/>`,
};
/** Interface line icon. @param {keyof typeof LINE} name */
export const lineIcon = (name, size = 18, color = "currentColor", width = 1.7) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINE[name]}</svg>`;

/** Swap `<i data-icon="name" data-size data-width>` placeholders in static HTML for line icons, so each icon is drawn in one place.
 * @param {ParentNode} root */
export function fillIcons(root) {
  root.querySelectorAll("[data-icon]").forEach((el) => {
    const e = /** @type {HTMLElement} */ (el), name = /** @type {keyof typeof LINE} */ (e.dataset.icon);
    if (name in LINE) e.outerHTML = lineIcon(name, Number(e.dataset.size) || 18, "currentColor", Number(e.dataset.width) || 1.7);
  });
}

/** Ordinary gusts in green that deepens with speed, in two bands so the number never sits on a mid green that neither dark
 * nor light text reads on: light greens with --ink text, then deep greens (--g0-deep) with --on-g0-deep text as they near "strong".
 * @param {number} t 0..1 of the way to "strong" */
const rampBg = (/** @type {number} */ t) => t < 0.6
  ? `color-mix(in oklab,var(--wind) ${Math.round(12 + 50 * t)}%,var(--card))`
  : `color-mix(in oklab,var(--g0-deep) ${Math.round(80 + 50 * (t - 0.6))}%,var(--card))`;
const gustRamp = (/** @type {number} */ t) => `background:${rampBg(t)};color:var(${t < 0.6 ? "--ink" : "--on-g0-deep"})`;

/** Gust fill as on the pills: the green ramp, then orange (strong) or red (gale). @param {number|null} v */
export const gustFill = (v) => gustLevel(v) ? gustColor(v) : rampBg(clamp((v ?? 0) / LIMITS.gustStrong, 0, 1));
/** Text colour that reads on gustFill. @param {number|null} v */
export const gustFillInk = (v) => gustLevel(v) ? gustInk(v) : (v ?? 0) / LIMITS.gustStrong < 0.6 ? "var(--ink)" : "var(--on-g0-deep)";

/** Gust value on a pill: green that deepens with speed, then solid orange (strong) or red (gale). @param {number|null} v */
export function gustChip(v) {
  const level = gustLevel(v);
  const style = level
    ? `background:${gustColor(v)};color:${gustInk(v)}`
    : gustRamp(clamp((v ?? 0) / LIMITS.gustStrong, 0, 1));
  return `<span class="gch" style="${style}">${round(v)}</span>`;
}

/** "4 of 5 models" note for a day some models don't reach; empty when all are there. @param {DaySummary} d */
export const coverageNote = (d) => d.present.length < MODELS.length
  ? `<span class="cov" title="${esc(MODELS.filter((m) => !d.present.includes(m.id)).map((m) => m.name).join(", "))} not available">${d.present.length} of ${MODELS.length} models</span>`
  : "";

/** @type {Record<EventKey, { label: string, icon: () => string, order: number }>} */
export const EVENTS = {
  gale: { label: "Gale", order: 0, icon: () => lineIcon("wind", 15, "var(--g2)", 2.1) },
  thunder: { label: "Thunder", order: 1, icon: () => `<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">${bolt()}</svg>` },
  rain: { label: "Heavy rain", order: 2, icon: () => weatherIcon("rainHeavy", 16) },
  snow: { label: "Snow", order: 3, icon: () => weatherIcon("snowLight", 16) },
  storm: { label: "Pressure drop", order: 4, icon: () => lineIcon("gauge", 15, "var(--warn)", 2) },
  gust: { label: "Strong gusts", order: 5, icon: () => lineIcon("wind", 15, "var(--g1)", 2.1) },
  fog: { label: "Fog", order: 6, icon: () => weatherIcon("fog", 16) },
  frost: { label: "Frost", order: 7, icon: () => lineIcon("flake", 14, "var(--frost)", 2) },
};

/** Most of the models that could judge it predict it. @param {DayEvent} e */
export const isAgreedEvent = (e) => e.models.length >= majorityOf(e.of);

/** @param {DayEvent} e */
const eventChip = (e) => `<span class="ev hi">${EVENTS[e.key].icon()}${EVENTS[e.key].label}</span>`;
/** The day's events that most models agree on, most important first; empty when there are none.
 * Calls only some models make are on the Models tab. @param {DayEvent[]} events */
export function eventChips(events) {
  const agreed = events.filter(isAgreedEvent).sort((a, b) => EVENTS[a.key].order - EVENTS[b.key].order);
  return agreed.length ? `<div class="evs">${agreed.map(eventChip).join("")}</div>` : "";
}

/** Colour key for model comparisons. @param {boolean} [short] */
export const modelLegend = (short = false) =>
  `<div class="legend">${MODELS.map((m) => `<span><i style="background:${m.color}"></i>${esc(short ? m.short : m.name)}</span>`).join("")}</div>`;

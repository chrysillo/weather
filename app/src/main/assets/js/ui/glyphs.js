// @ts-check
// Small reusable marks: interface icons, gust chips, agreement glyphs, rain pips, event chips, model legend.
import { LIMITS, MODELS } from "../config/constants.js";
import { AGREE_COLORS, gustColor, gustLevel, clamp, wetModels } from "./scales.js";
import { weatherIcon, bolt } from "./weatherIcons.js";
import { round } from "./format.js";
/** @typedef {import("../types.js").DaySummary} DaySummary */
/** @typedef {import("../types.js").DayEvent} DayEvent */
/** @typedef {import("../types.js").EventKey} EventKey */

const CLOUD = "M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.8 9.2 4.9 4.9 0 0 1 17.2 19z";
const LINE = {
  pin: `<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>`,
  sliders: `<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>`,
  right: `<path d="M9 6l6 6-6 6"/>`,
  drop: `<path d="M12 3.5s-6 6.8-6 11a6 6 0 0 0 12 0c0-4.2-6-11-6-11z"/>`,
  wind: `<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 14h15a3 3 0 1 1-3 3"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>`,
  cloud: `<path d="${CLOUD}"/>`,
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

/** Gust value on a pill: grey that deepens with speed, then solid orange (strong) or red (gale). @param {number|null} v */
export function gustChip(v) {
  const level = gustLevel(v);
  const style = level
    ? `background:${gustColor(v)};color:var(--on-strong)`
    : `background:color-mix(in srgb,var(--g0) ${Math.round(30 + 40 * clamp((v ?? 0) / LIMITS.gustStrong, 0, 1))}%,transparent)`;
  return `<span class="gch" style="${style}">${round(v)}</span>`;
}

/** Three-segment agreement mark: 3 ink = agree, 2 amber = some disagreement, 1 red = split. @param {number} level */
export const agreeGlyph = (level) =>
  `<span class="agl" role="img" aria-label="${["Models agree", "Some disagreement", "Models split"][level]}">${[0, 1, 2].map((k) => `<i style="${k < 3 - level ? `background:${AGREE_COLORS[level]}` : ""}"></i>`).join("")}</span>`;

/** One dot per model, filled when it forecasts rain that day. @param {DaySummary} d */
export function rainPips(d) {
  const wet = wetModels(d);
  return `<span class="pips" role="img" aria-label="${wet.length} of ${MODELS.length} models forecast rain">${MODELS.map((m) => `<i class="${wet.includes(m.id) ? "on" : ""}"></i>`).join("")}</span>`;
}

/** @type {Record<EventKey, { label: string, icon: () => string, order: number }>} */
export const EVENTS = {
  gale: { label: "Gale", order: 0, icon: () => lineIcon("wind", 15, "var(--g2)", 2.1) },
  thunder: { label: "Thunder", order: 1, icon: () => `<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">${bolt(1.5, -7, -8.5)}</svg>` },
  rain: { label: "Heavy rain", order: 2, icon: () => weatherIcon("rainHeavy", 16) },
  snow: { label: "Snow", order: 3, icon: () => weatherIcon("snowLight", 16) },
  storm: { label: "Pressure drop", order: 4, icon: () => lineIcon("gauge", 15, "var(--warn)", 2) },
  gust: { label: "Strong gusts", order: 5, icon: () => lineIcon("wind", 15, "var(--g1)", 2.1) },
  fog: { label: "Fog", order: 6, icon: () => weatherIcon("fog", 16) },
  frost: { label: "Frost", order: 7, icon: () => lineIcon("flake", 14, "var(--frost)", 2) },
};

/** Event with one tick per model (coloured where that model predicts it); filled when most models agree. @param {DayEvent} e */
export function eventChip(e) {
  const names = MODELS.filter((m) => e.models.includes(m.id)).map((m) => m.name).join(", ");
  return `<span class="ev${e.models.length >= LIMITS.majority ? " hi" : ""}" title="${names}">${EVENTS[e.key].icon()}${EVENTS[e.key].label}<span class="tk" role="img" aria-label="${e.models.length} of ${MODELS.length} models: ${names}">${MODELS.map((m) => `<i style="${e.models.includes(m.id) ? `background:${m.color}` : ""}"></i>`).join("")}</span></span>`;
}
/** All of a day's events, most widely predicted first. @param {DayEvent[]} events */
export const eventChips = (events) =>
  `<div class="evs">${events.slice().sort((a, b) => b.models.length - a.models.length || EVENTS[a.key].order - EVENTS[b.key].order).map(eventChip).join("")}</div>`;

/** Colour key for model comparisons. @param {boolean} [short] */
export const modelLegend = (short = false) =>
  `<div class="legend">${MODELS.map((m) => `<span><i style="background:${m.color}"></i>${short ? m.short : m.name}</span>`).join("")}</div>`;

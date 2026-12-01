// @ts-check
// Weather events by model: one row per event forecast this week, one cell per day with a tick for each model that predicts it.
import { MODELS } from "../../config/constants.js";
import { EVENTS, isAgreedEvent } from "../glyphs.js";
import { weekday } from "../format.js";
import { esc } from "../dom.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */
/** @typedef {import("../../types.js").DayEvent} DayEvent */
/** @typedef {import("../../types.js").EventKey} EventKey */

/** Ticks for one day: coloured for the models predicting it, faint for the rest; empty when no model does.
 * @param {DayEvent|undefined} e */
function cell(e) {
  if (!e) return `<span class="ec"></span>`;
  const names = MODELS.filter((m) => e.models.includes(m.id)).map((m) => m.name);
  const ticks = MODELS.map((m) => `<i style="${e.models.includes(m.id) ? `background:${m.color}` : ""}"></i>`).join("");
  return `<span class="ec${isAgreedEvent(e) ? " hi" : ""}" role="img" aria-label="${esc(`${names.length} of ${e.of} models: ${names.join(", ")}`)}">${ticks}</span>`;
}

/** @param {DaySummary[]} days @param {number} selected */
export function eventGrid(days, selected) {
  const keys = /** @type {EventKey[]} */ (Object.keys(EVENTS)).filter((k) => days.some((d) => d.events.some((e) => e.key === k)))
    .sort((a, b) => EVENTS[a].order - EVENTS[b].order);
  if (!keys.length) return `<p class="sub">No weather events forecast by any model this week.</p>`;
  const head = `<span></span>` + days.map((d, i) => `<span class="dh${i === selected ? " on" : ""}">${weekday(d.date)}</span>`).join("");
  const rows = keys.map((k) => `<span class="rl">${EVENTS[k].icon()}${EVENTS[k].label}</span>`
    + days.map((d) => cell(d.events.find((e) => e.key === k))).join("")).join("");
  return `<div class="eg" style="grid-template-columns:78px repeat(${days.length},1fr)">${head}${rows}</div>`;
}

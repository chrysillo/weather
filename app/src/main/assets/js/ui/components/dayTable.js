// @ts-check
import { esc } from "../dom.js";
import { weekday } from "../format.js";
/** @typedef {import("../../types.js").Row} Row */

/**
 * Shared table: one row per item, one column per day, weekdays along the bottom like an x-axis.
 * @param {string[]} days @param {Row[]} rows @param {{ icons?: boolean }} [opts] icons: large emoji cells
 */
export function dayTable(days, rows, { icons = false } = {}) {
  const attr = (/** @type {string} */ name, /** @type {string|undefined} */ v) => (v ? ` ${name}="${esc(v)}"` : "");
  const body = rows.map((r) =>
    `<tr><td${attr("style", r.color && `color:${r.color}`)}>${esc(r.label)}</td>` +
    r.cells.map((c) => `<td${attr("class", c.className)}${attr("title", c.title)}${attr("style", c.style)}>${c.html}</td>`).join("") +
    "</tr>").join("");
  const axis = `<tr class="axis"><th></th>${days.map((d) => `<th>${weekday(d)}<br>${new Date(d).getDate()}</th>`).join("")}</tr>`;
  const cols = `<colgroup><col style="width:24%">${days.map(() => "<col>").join("")}</colgroup>`;
  return `<table class="dt${icons ? " ico" : ""}">${cols}${body}${axis}</table>`;
}

// @ts-check
import { esc } from "../dom.js";

/**
 * A card with a title (and optional unit) wrapping body markup.
 * Cards containing a table or canvas get a letter badge from tagCards().
 * @param {{ title: string, unit?: string, body: string }} o
 */
export function card({ title, unit, body }) {
  const el = document.createElement("div");
  el.className = "card";
  el.innerHTML = `<h3>${esc(title)}${unit ? ` <span class="unit">${esc(unit)}</span>` : ""}</h3>${body}`;
  return el;
}

/** Letter badges (A, B, C…) in page order on cards holding a table or chart. */
export function tagCards() {
  let n = 0;
  document.querySelectorAll("main .card").forEach((c) => {
    const h = c.querySelector("h3");
    if (!h) return;
    h.querySelector(".tag")?.remove();
    if (c.querySelector("table,canvas")) h.insertAdjacentHTML("afterbegin", `<span class="tag">${String.fromCharCode(65 + n++)}</span>`);
  });
}

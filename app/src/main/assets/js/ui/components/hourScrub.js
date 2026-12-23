// @ts-check
// Picking an hour on the through-the-day chart: drag across it, tap it, or use the arrow keys. The marker and the readout
// always sit on a real forecast hour. A mostly vertical swipe still scrolls the page (with `touch-action: pan-y` in app.css).
import { clamp } from "../scales.js";
import { hourReadout, hourText } from "./hourReadout.js";
import { hourX, tempScale } from "./throughDay.js";
/** @typedef {import("../../types.js").DaySummary} DaySummary */

const SLOP = 5; // px a touch may wander and still be a tap
const HOLD = 180; // ms a still finger waits before it picks the hour under it and holds the page still

/**
 * Attach to a freshly drawn day section. The section is redrawn whole on every render, so nothing needs detaching.
 * @param {ParentNode} root holds the chart (.ttd) and the readout (.rd)
 * @param {DaySummary} d @param {number|null} hour picked before the redraw @param {(hour: number|null) => void} onPick
 */
export function attachHourScrub(root, d, hour, onPick) {
  const find = (/** @type {string} */ s) => /** @type {HTMLElement} */ (root.querySelector(s));
  const chart = find(".ttd"), out = find(".rd");
  if (!chart || !out || !d.hours.length) return;
  const plot = find(".ttd .plot"), line = find(".ttd .cur"), dot = find(".ttd .dot");
  const n = d.hours.length, scale = tempScale(d.hours);
  /** @type {number|null} */ let picked = null;

  /** @param {number|null} h */
  function pick(h) {
    if (h === picked) return;
    picked = h;
    out.innerHTML = hourReadout(d, h);
    chart.classList.toggle("picked", h != null);
    chart.setAttribute("aria-valuetext", h == null ? "No hour picked" : hourText(d.hours[h]));
    if (h != null) {
      const t = d.hours[h].temp;
      chart.setAttribute("aria-valuenow", String(h));
      line.style.left = dot.style.left = `${hourX(h, n)}%`;
      dot.hidden = t == null || !scale;
      if (t != null && scale) dot.style.top = `${scale.y(t)}%`;
    }
    onPick(h);
  }

  /** The touch or mouse press in progress. @type {{ id: number, x: number, y: number, was: number|null, moved: boolean, held: boolean } | null} */
  let press = null;
  let dragging = false, timer = 0;
  const hourAt = (/** @type {number} */ clientX) => {
    const r = plot.getBoundingClientRect();
    return clamp(Math.floor(((clientX - r.left) / r.width) * n), 0, n - 1);
  };
  const drag = () => { if (press) { dragging = true; chart.setPointerCapture(press.id); } };
  const end = () => { clearTimeout(timer); press = null; dragging = false; };

  chart.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    end();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, was: picked, moved: false, held: false };
    if (e.pointerType === "mouse") { drag(); pick(hourAt(e.clientX)); return; }
    // Touch waits to see whether this is a scroll, so swiping the page past the chart doesn't pick anything.
    timer = setTimeout(() => { if (press) { press.held = true; drag(); pick(hourAt(press.x)); } }, HOLD);
  });
  chart.addEventListener("pointermove", (e) => {
    if (!press || e.pointerId !== press.id) return;
    const dx = Math.abs(e.clientX - press.x), dy = Math.abs(e.clientY - press.y);
    if (dx > SLOP || dy > SLOP) press.moved = true;
    if (!dragging) {
      if (!press.moved) return;
      if (dy >= dx) { end(); return; }
      clearTimeout(timer);
      drag();
    }
    pick(hourAt(e.clientX));
  });
  chart.addEventListener("pointerup", (e) => {
    if (!press || e.pointerId !== press.id) return;
    const h = hourAt(e.clientX), { was, moved, held } = press;
    end();
    // A tap picks its hour; a tap on the picked hour lets it go.
    pick(!moved && !held && h === was ? null : h);
  });
  chart.addEventListener("pointercancel", end);
  // Once a drag has started the page stays put, however the finger wanders. Chart only, so page scrolling stays fast elsewhere.
  chart.addEventListener("touchmove", (e) => { if (dragging && e.cancelable) e.preventDefault(); }, { passive: false });

  chart.addEventListener("keydown", (e) => {
    const from = picked ?? Number(chart.getAttribute("aria-valuenow"));
    /** @type {Record<string, number|null>} */
    const to = { ArrowRight: from + 1, ArrowUp: from + 1, ArrowLeft: from - 1, ArrowDown: from - 1, Home: 0, End: n - 1, Escape: null };
    if (!(e.key in to)) return;
    e.preventDefault();
    const h = to[e.key];
    pick(h == null ? null : clamp(h, 0, n - 1));
  });
  out.addEventListener("click", (e) => {
    if (!(/** @type {HTMLElement} */ (e.target)).closest("[data-clear]")) return;
    pick(null);
    chart.focus({ preventScroll: true });
  });

  if (hour != null && hour < n) pick(hour);
}

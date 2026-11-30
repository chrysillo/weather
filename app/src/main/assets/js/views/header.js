// @ts-check
import { byId, esc } from "../ui/dom.js";
import { placeKey, placeLabel } from "../state/cities.js";
/** @typedef {import("../types.js").Place} Place */
/** @typedef {import("../state/cities.js").CityStore} CityStore */

const HERE = "here";

/** City picker, location and settings buttons, status line. */
export class Header {
  /** @param {CityStore} cities @param {{ onPick: (p: Place) => void, onLocate: () => void, onSettings: () => void }} handlers */
  constructor(cities, { onPick, onLocate, onSettings }) {
    this.cities = cities;
    /** @type {Place|null} */ this.current = null;
    this.select = /** @type {HTMLSelectElement} */ (byId("cities"));
    this.status = byId("place");
    this.select.onchange = () => { const c = cities.find(this.select.value); if (c) onPick(c); };
    byId("loc").onclick = onLocate;
    byId("gear").onclick = onSettings;
  }
  /** @param {Place|null} [current] */
  render(current = this.current) {
    this.current = current;
    const opts = this.cities.list.map((c) => `<option value="${placeKey(c)}">${this.cities.isDefault(c) ? "★ " : ""}${esc(placeLabel(c))}</option>`);
    if (current?.here) opts.push(`<option value="${HERE}">📍 My location</option>`);
    this.select.innerHTML = opts.join("");
    this.select.value = current ? (current.here ? HERE : placeKey(current)) : this.cities.defaultKey;
  }
  /** @param {string} text */
  setStatus(text) { this.status.textContent = text; }
}

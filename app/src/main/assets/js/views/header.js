// @ts-check
import { byId, esc } from "../ui/dom.js";
import { placeKey, placeLabel } from "../state/cities.js";
/** @typedef {import("../types.js").Place} Place */
/** @typedef {import("../state/cities.js").CityStore} CityStore */

const HERE = "here";
/** Shared canvas for measuring the shown place name. */
const measure = document.createElement("canvas").getContext("2d");

/** City picker, location, models and settings buttons, status line. */
export class Header {
  /** @param {CityStore} cities @param {{ onPick: (p: Place) => void, onLocate: () => void, onSettings: () => void, onModels: () => void }} handlers */
  constructor(cities, { onPick, onLocate, onSettings, onModels }) {
    this.cities = cities;
    /** @type {Place|null} */ this.current = null;
    this.select = /** @type {HTMLSelectElement} */ (byId("cities"));
    this.status = byId("place");
    this.select.onchange = () => { this.fit(); const c = cities.find(this.select.value); if (c) onPick(c); };
    // The serif face may arrive after the first render; measure again once it has.
    document.fonts?.ready.then(() => this.fit());
    byId("loc").onclick = onLocate;
    byId("gear").onclick = onSettings;
    byId("models").onclick = onModels;
  }
  /** @param {Place|null} [current] */
  render(current = this.current) {
    this.current = current;
    const opts = this.cities.list.map((c) => `<option value="${esc(placeKey(c))}">${esc(placeLabel(c))}</option>`);
    if (current?.here) opts.push(`<option value="${HERE}">My location</option>`);
    this.select.innerHTML = opts.join("");
    this.select.value = current ? (current.here ? HERE : placeKey(current)) : this.cities.defaultKey;
    this.fit();
  }
  /** A select is as wide as its longest option; size it to the shown name so the chevron sits right after it. */
  fit() {
    const shown = this.select.selectedOptions[0];
    if (!shown || !measure) return;
    const cs = getComputedStyle(this.select);
    measure.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    this.select.style.width = `${Math.ceil(measure.measureText(shown.text).width + parseFloat(cs.paddingRight)) + 2}px`;
  }
  /** @param {string} text */
  setStatus(text) { this.status.textContent = text; }
}

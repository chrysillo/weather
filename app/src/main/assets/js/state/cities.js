// @ts-check
import { DEFAULT_CITY, STORAGE_KEYS } from "../config/constants.js";
import { load, save } from "../data/storage.js";
/** @typedef {import("../types.js").Place} Place */

/** Stable id for a place (2 decimal places ≈ 1 km). @param {Place} p */
export const placeKey = (p) => `${p.latitude.toFixed(2)},${p.longitude.toFixed(2)}`;
/** @param {Place} p */
export const placeLabel = (p) => (p.admin1 ? `${p.name}, ${p.admin1}` : p.name);

/** Saved cities and which one opens by default. Persists every change. */
export class CityStore {
  constructor() {
    /** @type {Place[]} */
    this.list = load(STORAGE_KEYS.cities, []);
    if (!this.list.length) this.list = [DEFAULT_CITY];
    /** @type {string} */
    this.defaultKey = load(STORAGE_KEYS.defaultCity, "");
    if (!this.find(this.defaultKey)) this.defaultKey = placeKey(this.list[0]);
    this.persist();
  }
  persist() { save(STORAGE_KEYS.cities, this.list); save(STORAGE_KEYS.defaultCity, this.defaultKey); }
  /** @param {string} key */ find(key) { return this.list.find((c) => placeKey(c) === key); }
  get defaultCity() { return /** @type {Place} */ (this.find(this.defaultKey)); }
  /** @param {Place} p */ isDefault(p) { return placeKey(p) === this.defaultKey; }
  /** @param {Place} p @returns {boolean} false if already saved */
  add(p) { if (this.find(placeKey(p))) return false; this.list.push(p); this.persist(); return true; }
  /** @param {number} i */
  remove(i) {
    if (this.list.length <= 1) return;
    const [c] = this.list.splice(i, 1);
    if (this.isDefault(c)) this.defaultKey = placeKey(this.list[0]);
    this.persist();
  }
  /** @param {number} i */
  moveUp(i) { if (i <= 0) return; [this.list[i - 1], this.list[i]] = [this.list[i], this.list[i - 1]]; this.persist(); }
  /** @param {number} i */
  setDefault(i) { this.defaultKey = placeKey(this.list[i]); this.persist(); }
}

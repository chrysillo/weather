// @ts-check
import { byId, esc } from "../ui/dom.js";
import { placeLabel } from "../state/cities.js";
import { isLight, setLight } from "../state/theme.js";
import { searchPlace } from "../api/openMeteo.js";
/** @typedef {import("../state/cities.js").CityStore} CityStore */

/** Full-screen settings: theme switch and city management. */
export class SettingsPanel {
  /** @param {CityStore} cities @param {{ onCitiesChanged: () => void, onThemeChanged: () => void }} handlers */
  constructor(cities, { onCitiesChanged, onThemeChanged }) {
    this.cities = cities;
    this.onCitiesChanged = onCitiesChanged;
    this.panel = byId("settings");
    this.list = byId("clist");
    this.input = /** @type {HTMLInputElement} */ (byId("newq"));
    this.msg = byId("addmsg");
    const theme = /** @type {HTMLInputElement} */ (byId("theme"));
    theme.checked = isLight();
    theme.onchange = () => { setLight(theme.checked); onThemeChanged(); };
    byId("close").onclick = () => this.panel.classList.remove("open");
    byId("add").onclick = () => this.add();
    this.input.onkeydown = (e) => { if (e.key === "Enter") this.add(); };
    this.list.onclick = (e) => this.onListClick(e);
  }
  open() { this.msg.textContent = ""; this.renderList(); this.panel.classList.add("open"); }
  renderList() {
    const { list } = this.cities;
    this.list.innerHTML = list.map((c, i) => `<div class="city">
      <button class="star" data-act="default" data-i="${i}">${this.cities.isDefault(c) ? "★" : "☆"}</button>
      <span class="n">${esc(placeLabel(c))}</span>
      <button data-act="up" data-i="${i}" ${i ? "" : "disabled"}>↑</button>
      <button data-act="remove" data-i="${i}" ${list.length > 1 ? "" : "disabled"}>🗑</button></div>`).join("");
  }
  /** @param {MouseEvent} e */
  onListClick(e) {
    const b = /** @type {HTMLElement|null} */ (/** @type {HTMLElement} */ (e.target).closest("button[data-act]"));
    if (!b) return;
    const i = Number(b.dataset.i);
    if (b.dataset.act === "default") this.cities.setDefault(i);
    if (b.dataset.act === "up") this.cities.moveUp(i);
    if (b.dataset.act === "remove") this.cities.remove(i);
    this.renderList(); this.onCitiesChanged();
  }
  async add() {
    const q = this.input.value.trim();
    if (!q) return;
    this.msg.textContent = "Searching…";
    try {
      const p = await searchPlace(q);
      if (!p) { this.msg.textContent = "Place not found"; return; }
      if (!this.cities.add(p)) { this.msg.textContent = `${placeLabel(p)} is already in your list`; return; }
      this.input.value = ""; this.msg.textContent = `Added ${placeLabel(p)}`;
      this.renderList(); this.onCitiesChanged();
    } catch (e) { this.msg.textContent = `Couldn't search: ${/** @type {Error} */ (e).message}`; }
  }
}

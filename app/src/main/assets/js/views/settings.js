// @ts-check
import { byId, esc } from "../ui/dom.js";
import { lineIcon } from "../ui/glyphs.js";
import { placeLabel } from "../state/cities.js";
import { isLight, setLight } from "../state/theme.js";
import { searchPlace } from "../state/forecastSource.js";
import { timeStamp } from "../ui/format.js";
import { refreshesLeft } from "../state/usage.js";

/** 7.5 → "7.5", 15 → "15" @param {number} n */
const fmtCalls = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
/** @typedef {import("../state/cities.js").CityStore} CityStore */

/** @typedef {{ savedAt: number|null, usage: import("../state/usage.js").Usage, limits: { daily: number, typicalCost: number } | null,
 *   blockedUntil: number, sample: boolean, service: string }} ForecastInfo */

/** Full-screen settings: theme switch, forecast refresh and request count, city management. */
export class SettingsPanel {
  /** @param {CityStore} cities
   * @param {{ onCitiesChanged: () => void, onThemeChanged: () => void, onRefresh: () => void, forecastInfo: () => ForecastInfo }} handlers */
  constructor(cities, { onCitiesChanged, onThemeChanged, onRefresh, forecastInfo }) {
    this.cities = cities;
    this.onCitiesChanged = onCitiesChanged;
    this.forecastInfo = forecastInfo;
    this.refreshButton = /** @type {HTMLButtonElement} */ (byId("refresh"));
    this.refreshButton.onclick = () => { this.close(); onRefresh(); };
    this.panel = byId("settings");
    this.list = byId("clist");
    this.input = /** @type {HTMLInputElement} */ (byId("newq"));
    this.msg = byId("addmsg");
    const theme = /** @type {HTMLInputElement} */ (byId("theme"));
    const state = byId("theme-state");
    const showState = () => { state.textContent = theme.checked ? "Light" : "Dark"; };
    theme.checked = isLight();
    showState();
    theme.onchange = () => { setLight(theme.checked); showState(); onThemeChanged(); };
    byId("close").onclick = () => this.close();
    byId("add").onclick = () => this.add();
    this.input.onkeydown = (e) => { if (e.key === "Enter") this.add(); };
    this.list.onclick = (e) => this.onListClick(e);
  }
  open() { this.msg.textContent = ""; this.renderForecast(); this.renderList(); this.panel.classList.add("open"); }
  close() { this.panel.classList.remove("open"); }
  get isOpen() { return this.panel.classList.contains("open"); }
  /** When the shown forecast was fetched, and how many forecast requests the app has sent today. */
  renderForecast() {
    const { savedAt, usage, limits, blockedUntil, sample, service } = this.forecastInfo();
    const blocked = Date.now() < blockedUntil;
    byId("fc-updated").textContent = sample ? "Sample data (debug build)" : savedAt ? `Updated ${timeStamp(savedAt)}` : "Not loaded yet";
    byId("fc-usage").textContent = blocked
      ? `${service} is limiting requests · try after ${timeStamp(blockedUntil)}`
      : limits
        ? `About ${refreshesLeft(usage, limits).toLocaleString("en-GB")} refreshes left today · ${fmtCalls(usage.calls)} of ${limits.daily.toLocaleString("en-GB")} calls used`
        : `${usage.requests} ${usage.requests === 1 ? "request" : "requests"} today`;
    this.refreshButton.disabled = blocked;
  }
  renderList() {
    const { list } = this.cities;
    this.list.innerHTML = list.map((c, i) => {
      const name = esc(c.name), region = c.admin1 ? `<span class="rg">${esc(c.admin1)}</span>` : "";
      const def = this.cities.isDefault(c)
        ? `<span class="pill">Default</span>`
        : `<button type="button" class="link" data-act="default" data-i="${i}">Make default</button>`;
      return `<div class="city"><span class="n">${name}${region}</span>${def}
        <button type="button" class="icon" data-act="up" data-i="${i}" aria-label="Move ${name} up" ${i ? "" : "disabled"}>${lineIcon("up", 18)}</button>
        <button type="button" class="icon" data-act="remove" data-i="${i}" aria-label="Remove ${name}" ${list.length > 1 ? "" : "disabled"}>${lineIcon("close", 18)}</button></div>`;
    }).join("");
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

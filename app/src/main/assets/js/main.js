// @ts-check
import { LOCATION_OPTIONS } from "./config/constants.js";
import { fetchForecast } from "./api/openMeteo.js";
import { CityStore } from "./state/cities.js";
import { getCached, putCached } from "./state/forecastCache.js";
import { isLight, setLight } from "./state/theme.js";
import { summarise } from "./data/summary.js";
import { byId } from "./ui/dom.js";
import { timeStamp } from "./ui/format.js";
import { Header } from "./views/header.js";
import { SettingsPanel } from "./views/settings.js";
import { forecastView } from "./views/forecast.js";
import { trendsView } from "./views/trends.js";
import { modelsView } from "./views/models.js";
/** @typedef {import("./types.js").Place} Place */
/** @typedef {import("./types.js").Forecast} Forecast */
/** @typedef {import("./types.js").DaySummary} DaySummary */
/** @typedef {"forecast"|"trends"|"models"} Tab */

const main = byId("content");
const tabs = byId("tabs");
const cities = new CityStore();
/** @type {DaySummary[]|null} */ let days = null;
/** @type {Place|null} */ let current = null;
/** Shared across tabs: which screen, which day, and the Trends display mode. */
const ui = { tab: /** @type {Tab} */ ("forecast"), day: 0, trends: /** @type {"range"|"models"} */ ("range") };

const header = new Header(cities, { onPick: show, onLocate: locate, onSettings: () => settings.open() });
const settings = new SettingsPanel(cities, { onCitiesChanged: () => header.render(), onThemeChanged: render });

/** Draw the current tab from the current forecast. */
function render() {
  tabs.querySelectorAll("button").forEach((b) => {
    const on = b.dataset.tab === ui.tab;
    b.classList.toggle("on", on);
    b.setAttribute("aria-current", on ? "page" : "false");
  });
  if (!days) { main.replaceChildren(); return; }
  ui.day = Math.min(ui.day, days.length - 1);
  main.innerHTML = ui.tab === "forecast" ? forecastView(days, ui.day) : ui.tab === "trends" ? trendsView(days, ui.day, ui.trends) : modelsView(days, ui.day);
}

/** @param {Tab} tab */
function goTo(tab) { ui.tab = tab; render(); scrollTo(0, 0); }

tabs.addEventListener("click", (e) => {
  const b = /** @type {HTMLElement|null} */ (/** @type {HTMLElement} */ (e.target).closest("button[data-tab]"));
  if (b) goTo(/** @type {Tab} */ (b.dataset.tab));
});
main.addEventListener("click", (e) => {
  const t = /** @type {HTMLElement} */ (e.target);
  const day = /** @type {HTMLElement|null} */ (t.closest("[data-day]"));
  if (day) { ui.day = Number(day.dataset.day); render(); return; }
  const mode = /** @type {HTMLElement|null} */ (t.closest("[data-trends]"));
  if (mode) { ui.trends = /** @type {"range"|"models"} */ (mode.dataset.trends); render(); return; }
  const tab = /** @type {HTMLElement|null} */ (t.closest("[data-tab]"));
  if (tab) goTo(/** @type {Tab} */ (tab.dataset.tab));
});

/** @param {Forecast|null|undefined} f */
const use = (f) => { days = f ? summarise(f) : null; };

/** Show the saved forecast at once, then refresh from the network. @param {Place} place */
async function show(place) {
  if (current !== place) ui.day = 0;
  current = place;
  header.render(place);
  const cached = getCached(place);
  use(cached?.forecast);
  header.setStatus(cached ? `Saved ${timeStamp(cached.savedAt)} · updating…` : "Loading…");
  render();
  try {
    const fresh = await fetchForecast(place);
    if (current !== place) return;
    const entry = putCached(place, fresh);
    use(fresh);
    header.setStatus(`Updated ${timeStamp(entry.savedAt)}`);
    render();
  } catch (e) {
    if (current !== place) return;
    header.setStatus(cached ? `Offline · showing forecast from ${timeStamp(cached.savedAt)}` : `Couldn't load: ${/** @type {Error} */ (e).message}`);
  }
}

function locate() {
  if (!navigator.geolocation) { header.setStatus("Location unavailable"); return; }
  header.setStatus("Finding you…");
  navigator.geolocation.getCurrentPosition(
    (pos) => show({ here: true, name: "My location", latitude: +pos.coords.latitude.toFixed(3), longitude: +pos.coords.longitude.toFixed(3) }),
    (e) => header.setStatus(`Location failed: ${e.message}`),
    LOCATION_OPTIONS,
  );
}

setLight(isLight());
show(cities.defaultCity);

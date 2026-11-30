// @ts-check
import { LOCATION_OPTIONS, RESIZE_DEBOUNCE_MS } from "./config/constants.js";
import { fetchForecast } from "./api/openMeteo.js";
import { CityStore, placeLabel } from "./state/cities.js";
import { getCached, putCached } from "./state/forecastCache.js";
import { isLight, setLight } from "./state/theme.js";
import { byId, debounce } from "./ui/dom.js";
import { timeStamp } from "./ui/format.js";
import { tagCards } from "./ui/components/card.js";
import { Header } from "./views/header.js";
import { SettingsPanel } from "./views/settings.js";
import { todayCard } from "./views/today.js";
import { eventsCard } from "./views/events.js";
import { morningToNightCard } from "./views/morningToNight.js";
import { dayByDayCard } from "./views/dayByDay.js";
import { byModelCard } from "./views/byModel.js";
import { chartCards } from "./views/charts.js";
import { disagreementSummaryCard } from "./views/disagreement.js";
/** @typedef {import("./types.js").Place} Place */
/** @typedef {import("./types.js").Forecast} Forecast */

const main = byId("content");
const cities = new CityStore();
/** @type {Forecast|null} */ let forecast = null;
/** @type {Place|null} */ let current = null;

const header = new Header(cities, { onPick: show, onLocate: locate, onSettings: () => settings.open() });
const settings = new SettingsPanel(cities, { onCitiesChanged: () => header.render(), onThemeChanged: render });

/** Rebuild every card from the current forecast. */
function render() {
  main.replaceChildren();
  if (!forecast) return;
  const f = forecast, charts = chartCards(f), events = eventsCard(f);
  main.append(todayCard(f), ...(events ? [events] : []), morningToNightCard(f), dayByDayCard(f), byModelCard(f), ...charts.map((c) => c.el), disagreementSummaryCard(f));
  charts.forEach((c) => c.draw());
  tagCards();
}

/** Show the saved forecast at once, then refresh from the network. @param {Place} place */
async function show(place) {
  current = place;
  header.render(place);
  const name = placeLabel(place), cached = getCached(place);
  forecast = cached?.forecast ?? null;
  header.setStatus(cached ? `${name} · saved ${timeStamp(cached.savedAt)} · updating…` : `${name} · loading…`);
  render();
  try {
    const fresh = await fetchForecast(place);
    if (current !== place) return;
    const entry = putCached(place, fresh);
    forecast = fresh;
    header.setStatus(`${name} · updated ${timeStamp(entry.savedAt)}`);
    render();
  } catch (e) {
    if (current !== place) return;
    header.setStatus(cached ? `${name} · offline, showing forecast from ${timeStamp(cached.savedAt)}` : `${name} · couldn't load: ${/** @type {Error} */ (e).message}`);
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
addEventListener("resize", debounce(render, RESIZE_DEBOUNCE_MS));
show(cities.defaultCity);

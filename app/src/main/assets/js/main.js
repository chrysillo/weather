// @ts-check
import { LOCATION_OPTIONS, REFRESH } from "./config/constants.js";
import { HttpError } from "./providers/source.js";
import { fetchForecast, source } from "./state/forecastSource.js";
import { CityStore } from "./state/cities.js";
import { getCached, putCached, pruneCached, shouldFetch } from "./state/forecastCache.js";
import { getBlockedUntil, setBlockedUntil, usageToday } from "./state/usage.js";
import { isLight, setLight } from "./state/theme.js";
import { fromToday, localDate, summarise } from "./data/summary.js";
import { byId, esc } from "./ui/dom.js";
import { fillIcons } from "./ui/glyphs.js";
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
/** What to show while there is no forecast: a loading skeleton, or why it failed (and whether trying again can help). */
/** @type {{ kind: "loading" } | { kind: "error", text: string, retry: boolean } | null} */ let pending = null;
/** Where the week strip was scrolled to, so a re-render (new day, tab and back) doesn't jump it back to the start. */
let wkScroll = 0;
/** Shared across tabs: which screen, which day, and the Trends display mode. */
const ui = { tab: /** @type {Tab} */ ("forecast"), day: 0, trends: /** @type {"range"|"models"} */ ("range") };

const header = new Header(cities, { onPick: show, onLocate: locate, onSettings: () => settings.open() });
const settings = new SettingsPanel(cities, {
  onCitiesChanged: () => header.render(),
  onThemeChanged: render,
  onRefresh: () => { if (current) show(current, true); },
  forecastInfo: () => ({
    savedAt: current && !source.sample ? getCached(current)?.savedAt ?? null : null,
    usage: usageToday(Date.now()),
    limits: source.limits,
    blockedUntil: getBlockedUntil(),
    sample: source.sample,
    service: source.name,
  }),
});

/** Draw the current tab from the current forecast. */
function render() {
  tabs.querySelectorAll("button").forEach((b) => {
    const on = b.dataset.tab === ui.tab;
    b.classList.toggle("on", on);
    b.setAttribute("aria-current", on ? "page" : "false");
  });
  const wk = main.querySelector(".wk");
  if (wk) wkScroll = wk.scrollLeft;
  if (!days) { main.innerHTML = pending?.kind === "loading" ? SKELETON : pending?.kind === "error" ? errorCard(pending.text, pending.retry) : ""; return; }
  if (!days.length) { main.innerHTML = `<p class="empty">This saved forecast has run out. Connect to update it.</p>`; return; }
  ui.day = Math.min(ui.day, days.length - 1);
  main.innerHTML = ui.tab === "forecast" ? forecastView(days, ui.day) : ui.tab === "trends" ? trendsView(days, ui.day, ui.trends) : modelsView(days, ui.day);
  keepDayInView();
}

/** Put the week strip back where it was, then nudge it just enough that the selected day is fully on screen. */
function keepDayInView() {
  const wk = /** @type {HTMLElement|null} */ (main.querySelector(".wk"));
  const sel = wk?.querySelector(".col.sel");
  if (!wk || !sel) return;
  wk.scrollLeft = wkScroll;
  const pad = 14, box = wk.getBoundingClientRect(), r = sel.getBoundingClientRect();
  if (r.left < box.left + pad) wk.scrollLeft -= box.left + pad - r.left;
  else if (r.right > box.right - pad) wk.scrollLeft += r.right - (box.right - pad);
  wkScroll = wk.scrollLeft;
}

/** Placeholder week strip and day panel while the first forecast for a place loads. */
const SKELETON = `<div class="skel" aria-hidden="true"><div class="wk">${"<span class=\"col\"><i></i><i class=\"ic\"></i><i></i><i></i><i class=\"ch\"></i></span>".repeat(5)}</div>
  <div class="sk-day"><i class="w40"></i><i class="big"></i>${"<i></i>".repeat(4)}</div></div>`;

/** @param {string} text @param {boolean} retry */
const errorCard = (text, retry) => `<div class="msg" role="alert"><p class="msg-t">Couldn't load the forecast</p><p class="sub">${esc(text)}</p>
  ${retry ? `<button type="button" class="btn" data-retry>Try again</button>` : ""}</div>`;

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
  if (t.closest("[data-retry]")) { if (current) show(current, true); return; }
  const mode = /** @type {HTMLElement|null} */ (t.closest("[data-trends]"));
  if (mode) { ui.trends = /** @type {"range"|"models"} */ (mode.dataset.trends); render(); return; }
  const tab = /** @type {HTMLElement|null} */ (t.closest("[data-tab]"));
  if (tab) goTo(/** @type {Tab} */ (tab.dataset.tab));
});

/** @param {Forecast|null|undefined} f */
const use = (f) => { days = f ? fromToday(summarise(f), localDate(new Date())) : null; };

/** Show the saved forecast at once, then fetch a new one if it's the first time today (or the user asked) and we're not backing off.
 * @param {Place} place @param {boolean} [force] */
async function show(place, force = false) {
  if (current !== place) { ui.day = 0; wkScroll = 0; }
  current = place;
  header.render(place);
  // Sample data never touches the saved forecasts, so a release build installed over a debug one starts clean.
  const cached = source.sample ? null : getCached(place);
  use(cached?.forecast);
  pending = cached ? null : { kind: "loading" };
  render();
  const blockedUntil = getBlockedUntil();
  if (!source.sample && !shouldFetch(cached, Date.now(), blockedUntil, force)) {
    header.setStatus(cached
      ? `Updated ${timeStamp(cached.savedAt)}${Date.now() < blockedUntil ? ` · ${source.name} busy, will retry later` : ""}`
      : `${source.name} is busy · try again after ${timeStamp(blockedUntil)}`);
    if (!cached) { pending = { kind: "error", text: `${source.name} is busy. It will be available again after ${timeStamp(blockedUntil)}.`, retry: false }; render(); }
    return;
  }
  header.setStatus(cached ? `Saved ${timeStamp(cached.savedAt)} · updating…` : "Loading…");
  try {
    const fresh = await fetchForecast(place);
    if (current !== place) return;
    use(fresh);
    pending = null;
    if (source.sample) header.setStatus("Sample data · not a real forecast");
    else {
      header.setStatus(`Updated ${timeStamp(putCached(place, fresh).savedAt)}`);
      pruneCached(cities.list, Date.now());
    }
    render();
  } catch (e) {
    const limited = e instanceof HttpError && e.status === 429;
    if (limited) setBlockedUntil(Date.now() + (e.retryAfterMs ?? REFRESH.backoff));
    if (current !== place) return;
    // fetch() rejects with a TypeError when the network is unreachable; anything else is the service or its data.
    const why = limited ? `${source.name} busy` : e instanceof TypeError ? "Offline" : `${source.name} error`;
    header.setStatus(cached ? `${why} · showing forecast from ${timeStamp(cached.savedAt)}` : `Couldn't load: ${/** @type {Error} */ (e).message}`);
    if (!cached) {
      pending = {
        kind: "error",
        text: limited ? `${source.name} is busy. It will be available again after ${timeStamp(getBlockedUntil())}.`
          : e instanceof TypeError ? "You seem to be offline. Check your connection and try again."
          : `${source.name} didn't send a forecast (${/** @type {Error} */ (e).message}).`,
        retry: !limited,
      };
      render();
    }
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

fillIcons(document);
setLight(isLight());
show(cities.defaultCity);

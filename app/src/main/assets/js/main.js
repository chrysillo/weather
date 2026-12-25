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
import { attachHourScrub } from "./ui/components/hourScrub.js";
import { eventDetail } from "./ui/components/eventDetail.js";
import { forecastView } from "./views/forecast.js";
import { modelsView } from "./views/models.js";
/** @typedef {import("./types.js").Place} Place */
/** @typedef {import("./types.js").Forecast} Forecast */
/** @typedef {import("./types.js").DaySummary} DaySummary */

const main = byId("content");
const modal = byId("models-modal");
const modalBody = byId("models-body");
const eventDialog = /** @type {HTMLDialogElement} */ (byId("event"));
const cities = new CityStore();
/** The warning whose detail is open, if any. @type {string|null} */ let openEvent = null;
/** @type {DaySummary[]|null} */ let days = null;
/** @type {Place|null} */ let current = null;
/** What to show while there is no forecast: a loading skeleton, or why it failed (and whether trying again can help). */
/** @type {{ kind: "loading" } | { kind: "error", text: string, retry: boolean } | null} */ let pending = null;
/** Where the week strip was scrolled to, so a re-render (new day, tab and back) doesn't jump it back to the start. */
let wkScroll = 0;
/** Which day is selected, on the home screen and in the Models screen alike, and the hour picked on that day's chart, if any. */
const ui = { day: 0, hour: /** @type {number|null} */ (null) };

const header = new Header(cities, { onPick: show, onLocate: locate, onSettings: () => settings.open(), onModels: openModels });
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

/** Draw the home screen, and the Models screen if it is open, from the current forecast. */
function render() {
  const wk = main.querySelector(".wk");
  if (wk) wkScroll = wk.scrollLeft;
  if (eventDialog.open && !drawEvent()) eventDialog.close();
  const modelsOpen = modal.classList.contains("open");
  modalBody.innerHTML = modelsOpen && days?.length ? modelsView(days, Math.min(ui.day, days.length - 1)) : "";
  if (!days) { main.innerHTML = pending?.kind === "loading" ? SKELETON : pending?.kind === "error" ? errorCard(pending.text, pending.retry) : ""; return; }
  if (!days.length) { main.innerHTML = `<p class="empty">This saved forecast has run out. Connect to update it.</p>`; return; }
  ui.day = Math.min(ui.day, days.length - 1);
  main.innerHTML = forecastView(days, ui.day);
  attachHourScrub(main, days[ui.day], ui.hour, (h) => { ui.hour = h; });
  keepDayInView();
}

/** Fill the warning dialog from the current forecast; false if that warning is no longer forecast. */
function drawEvent() {
  const d = days?.[ui.day], e = d?.events.find((x) => x.key === openEvent);
  if (!d || !e) return false;
  eventDialog.innerHTML = eventDetail(d, e);
  return true;
}
// A tap on the dialog element itself is a tap on the dimmed page around the panel. Escape closes it natively.
eventDialog.addEventListener("click", (e) => {
  const t = /** @type {HTMLElement} */ (e.target), r = eventDialog.getBoundingClientRect();
  if (t.closest("[data-close]") || (t === eventDialog && e.clientY < r.top)) eventDialog.close();
});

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
  <div class="sk-day"><i class="w40"></i>${"<i></i>".repeat(4)}</div></div>`;

/** @param {string} text @param {boolean} retry */
const errorCard = (text, retry) => `<div class="msg" role="alert"><p class="msg-t">Couldn't load the forecast</p><p class="sub">${esc(text)}</p>
  ${retry ? `<button type="button" class="btn" data-retry>Try again</button>` : ""}</div>`;

function openModels() { modal.classList.add("open"); render(); modal.scrollTop = 0; }
function closeModels() { modal.classList.remove("open"); modalBody.innerHTML = ""; }
byId("models-close").onclick = closeModels;
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("open")) closeModels(); });

/** The system Back button, called by MainActivity: close whatever is open over the home screen; false when there is nothing to close. */
function closeTop() {
  if (eventDialog.open) eventDialog.close();
  else if (settings.isOpen) settings.close();
  else if (modal.classList.contains("open")) closeModels();
  else return false;
  return true;
}
Object.assign(window, { closeTop });

/** Day picks work the same on the home screen and in the Models screen. @param {MouseEvent} e */
function onPageClick(e) {
  const t = /** @type {HTMLElement} */ (e.target);
  const day = /** @type {HTMLElement|null} */ (t.closest("[data-day]"));
  if (day) { ui.day = Number(day.dataset.day); ui.hour = null; render(); return; }
  const chip = /** @type {HTMLElement|null} */ (t.closest("[data-event]"));
  if (chip) { openEvent = chip.dataset.event ?? null; if (drawEvent()) eventDialog.showModal(); return; }
  if (t.closest("[data-retry]")) { if (current) show(current, true); }
}
main.addEventListener("click", onPageClick);
modalBody.addEventListener("click", onPageClick);
// Back in the app after a while: "now" has moved on.
document.addEventListener("visibilitychange", () => { if (!document.hidden && days) render(); });

/** @param {Forecast|null|undefined} f */
const use = (f) => { days = f ? fromToday(summarise(f), localDate(new Date())) : null; };

/** Show the saved forecast at once, then fetch a new one if it's the first time today (or the user asked) and we're not backing off.
 * @param {Place} place @param {boolean} [force] */
async function show(place, force = false) {
  if (current !== place) { ui.day = 0; ui.hour = null; wkScroll = 0; }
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

# Weather

Android app (WebView) comparing UK forecasts from several Open-Meteo models side by side.

## Build and check

| Command | What it does |
|---|---|
| `./gradlew assembleDebug` | Debug APK. WebView debugging is on in debug builds only |
| `./gradlew assembleRelease lint` | Release APK (R8 minify and resource shrinking on) and Android lint |
| `./gradlew check` | Lint plus the JS checks below (needs `npm` on the PATH) |
| `npm install` then `npm run check` | Type check of the WebView JS (`tsc`, strict, via `jsconfig.json`) and the unit tests in `app/src/test/js` (`node --test`) |

The npm tooling is for development only; nothing from it goes into the APK.

**Sample data:** with `MOCK_DATA` set to `"true"` in the `debug` block of `app/build.gradle.kts` (it's off by default), debug builds don't call Open-Meteo for forecasts. They load `app/src/debug/assets/mock/forecast.json`, a sample multi-model response, with its dates shifted so the first day is today, and the status line says "Sample data". It covers a wet day, a gale, frost, snow, Météo-France stopping after day 4 and the Met Office giving no CAPE. It never goes into the forecast cache, and release builds don't include it. Place search still uses the real geocoder, which is cached.

## Screens

One home screen. The header holds the place, location, Models and settings buttons and the saved/offline status. Models opens as a full-screen sheet with a close button; the selected day is shared between the two.

| Screen | Contents |
|---|---|
| Home | Week columns (tap a day), the selected day on a toned sheet (events, a readout, through the day), then the week's range lanes for temperature, rain, snow, gusts, cloud and sunshine, week in numbers. Only events most models agree on; single-model calls are on Models |
| Models | Each model's lanes for the week, each model's line per measure with agreement strips, weather type by model, weather events by model, who differs (rain, gusts, high, low) |

## Data

One Open-Meteo request per place: 7 days, `Europe/London`, five models (Met Office, ECMWF, GFS, ICON, Météo-France), default units (°C, km/h, mm, cm).

- **Daily:** max/min temperature, precipitation, snowfall, strongest gust, weather code, sunshine (converted to hours).
- **Hourly:** precipitation, cloud cover, gusts, snowfall and weather code (through-the-day icons), plus CAPE and visibility (warnings only; visibility converted to km).

Models don't all cover every day or every variable. Missing values stay missing all the way to the screen:

- Averages and ranges use the models that have a value. A day that fewer than all five reach shows "4 of 5 models".
- Charts break a model's line on days it has no data rather than drawing zero. Hours with no data are hatched.
- Events count "n of the models that could judge it". The home screen lists an event only when more than half of those models predict it. Every event, including single-model calls, is on the Models screen.
- With fewer than 3 models on a day, agreement shows as "too few models" rather than "agree".

Thresholds live in `LIMITS` and axis floors in `AXES` (`config/constants.js`). Model spread levels are in `SPREAD` (`config/spread.js`). Heavy rain is `heavyRain` (15 mm/day) everywhere: tiles, icons, charts and warnings. Cloud cover is the daytime (06–18) mean everywhere.

## Code layout

Everything is under `app/src/main/assets/js/`, ES modules with `// @ts-check` and JSDoc types (`types.js`).

| Folder | Role |
|---|---|
| `providers/` | Where forecasts come from: the `ForecastSource` contract (`source.js`), the source in use (`index.js`), and one folder per provider (`openMeteo/`). See [Forecast providers](#forecast-providers) |
| `config/` | Models (app ids), limits, axes, storage keys (`constants.js`); spread levels (`spread.js`) |
| `data/` | Pure logic on the app's `Forecast`, unit tested: cross-model stats (`stats.js`), weather events (`events.js`), weather-code groups (`codes.js`), and the per-day view model (`summary.js`) |
| `state/` | Persistence through `storage.js` (injectable, shape-checked loads): saved cities, forecast cache, theme, usage. `forecastSource.js` wraps the source: one request per place at a time, usage counting, remembered place searches |
| `ui/` | String-rendering building blocks (below) |
| `views/` | One function per screen, plus the header and settings panel |
| `main.js` | Wires the Models sheet, day selection and loading; shows the cached forecast at once, then refreshes |

### UI building blocks

`scales.js`, `weatherIcons.js` and `glyphs.js` map single values or days to colours, icons and marks. The `components/` take the per-day view model from `data/summary.js`.

| Module | What it draws |
|---|---|
| `scales.js` | Shared levels and colours: rain intensity, gust severity (strong 55, gale 75 km/h), temperature ramp, model agreement, week axes |
| `weatherIcons.js` | SVG weather icons (drizzle, light/moderate/heavy rain, showers, thunder, snow, sleet, fog, sky, no data). It also picks the icon for a day, a run of hours or one model's code |
| `glyphs.js` | Interface icons (also fills the `data-icon` placeholders in `index.html`), gust chips, coverage note, event chips, model legend |
| `components/weekColumns.js` | The week bar |
| `components/dayPanel.js` | Selected-day events |
| `components/throughDay.js` | One chart of the day: icons every 3 hours; rain bars (wet hours) and sun bars (the day's sunshine shared out over dry daylight hours by cloud cover) up, gust bars down from one baseline; peaks labelled, hours as the x axis |
| `components/hourReadout.js` | The line of numbers above that chart: the picked hour, else now (today) or the date, sunshine and cloud (other days). Hourly model averages only; there is no hourly sunshine, so an hour shows cloud |
| `components/hourScrub.js` | Picking an hour: drag, tap or arrow keys; close button, Escape or a second tap lets go. Vertical swipes still scroll the page |
| `components/eventDetail.js` | What is behind a warning chip, in a panel at the foot of the screen: the level that sets it off, how many models reach it, each model's figure and the hour it peaks |
| `components/laneChart.js` | Stacked SVG lanes on one day axis (`weekLanes`), and per-model `smallMultiple` charts |
| `components/numGrid.js` | Numbers grid: `valueGrid` (week values) and `diffGrid` (each model against the average) |
| `components/modelTypeGrid.js` | Weather type for each model and day |
| `components/eventGrid.js` | Weather events for each day, with a tick per model that predicts it |

Every value placed in markup is either a number or constant, or goes through `esc()` (`ui/dom.js`).

Colours come from CSS tokens in `css/app.css` (dark by default, `.light` for light). Fonts (Newsreader, Public Sans; SIL Open Font License) are bundled in `assets/fonts` so the app works offline.

## Forecast providers

Nothing outside `providers/` knows which service the forecast comes from. Screens, data logic and state only see the app's own `Forecast` and `Place` types (`types.js`): app model ids (`metoffice`, `ecmwf`, `gfs`, `icon`, `meteofrance`), app measure names, fixed units, and WMO weather codes.

An adapter meets `ForecastSource` (`providers/source.js`):

- **`fetchForecast(place, onCost)`:** 7 days of every model the app compares, as a `Forecast`. `onCost` reports what the request cost.
- **`searchPlace(name)`:** the best UK match, as a `Place`.
- **`name`, `sample`, `limits`:** the name for status messages, whether it's serving sample data, and the daily allowance and typical request cost (or `null`).

The Open-Meteo adapter (`providers/openMeteo/`) keeps everything specific to that service: its model and variable names, URLs, unit conversions, response types, cost header, limits and sample data.

To change or add a provider:

1. Write an adapter folder that meets `ForecastSource` and translates to app ids, units and WMO codes.
2. Export it from `providers/index.js`.
3. Allow its hosts in the Content-Security-Policy in `index.html`.
4. Add a test that runs a recorded response through it and checks it with `assertForecast` (`app/src/test/js/provider.test.js`).
5. Bump the forecast cache key if the data could differ.

A provider that serves one model per request can make several requests inside `fetchForecast` and merge them.

## Storage

All storage is `localStorage` in the WebView. Backups are off, because everything rebuilds itself.

| Key | Holds |
|---|---|
| `cities` | Saved places |
| `default` | Key of the place that opens first |
| `light` | Light appearance on/off |
| `forecast:v4:<lat>,<lon>` | Last forecast per place, with when it was saved. Bump the version when the forecast shape changes. After each save, older versions are deleted, and so are entries over a day old for places that aren't saved cities |
| `places:v1` | Place search results by query |
| `usage:v2` | Open-Meteo use today (UTC): requests, calls, last request's cost |
| `presets` | Version of the preset city list last added |
| `blocked-until` | No forecast requests before this time, after a 429 |

## Requests

Open-Meteo is free and rate limited, and one multi-model forecast request counts as several calls. The app keeps requests down:

- **Once a day:** each place is fetched the first time the app shows it on a given day. After that the saved forecast is used until tomorrow, or until you tap Refresh in Settings.
- **Usage:** each response reports its cost in the `X-RateLimit-Cost` header; a forecast request costs 7.5 calls (5 models, 15 variables). The app adds these up per UTC day, and Settings shows about how many refreshes are left of the 10,000-call daily limit. The remaining-calls headers only cover the per-minute window, and the limit is per IP address, so other devices on the same network aren't counted. City searches report no cost.
- **Duplicate loads:** loading the same place twice at once sends one request.
- **429 back-off:** after a 429 the app waits for `Retry-After`, or `REFRESH.backoff` (15 minutes) if there isn't one, and keeps showing the saved forecast. The wait is saved, so reopening the app doesn't retry early.
- **Place searches:** each is looked up once and remembered.

## Android

- **Activity:** a single `MainActivity`. It serves assets from `https://appassets.androidplatform.net/assets/` through `WebViewAssetLoader`. Back closes an open warning, Settings or Models panel first (`closeTop` in `main.js`), then leaves the app.
- **Navigation:** links off that host open in the browser.
- **Configuration and renderer:** rotating keeps the page (`configChanges`). If the WebView renderer is killed, the activity rebuilds itself and reloads from the saved forecast.
- **Access and policy:** file and content access are off, and `index.html` sets a Content-Security-Policy that only allows connections to Open-Meteo.
- **Permissions:**
  - `INTERNET`
  - `ACCESS_COARSE_LOCATION`: asked for only when "My location" is tapped. If it's denied, the status line says so.

## Priorities and known debt

- **Core code:** `data/` and `providers/` are the core. Changes there need tests.
- **Known debt:**
  - Sunshine is the daily model value. Long summer days stretch its axis rather than clamping at 8 h.

# Weather

Android app (WebView) comparing UK forecasts from several Open-Meteo models side by side.

## Screens

Three tabs in a bottom bar. The place, location, settings and saved/offline status sit in the header on every tab, and the selected day carries across tabs.

| Tab | Contents |
|---|---|
| Forecast | Week columns (tap a day), selected-day panel with events, through the day, model agreement |
| Trends | Range / Each model lanes for temperature, rain, snow, gusts, cloud and sunshine; week in numbers |
| Models | Each model's line per measure with agreement strips, weather type by model, who differs (rain, gusts, high, low) |

## Components

Screens are built from string-rendering components in `app/src/main/assets/js/ui/`. All of them take the per-day view model from `data/summary.js`.

| Module | What it draws |
|---|---|
| `scales.js` | Shared levels and colours: rain intensity, gust severity (strong 55, gale 75 km/h), temperature ramp, model agreement |
| `weatherIcons.js` | SVG weather icons (drizzle, light/moderate/heavy rain, showers, thunder, snow, sleet, fog, sky) and how a day, hours or model code picks one |
| `glyphs.js` | Interface icons, gust chips, agreement glyphs, rain pips, event chips with model ticks, model legend |
| `components/weekColumns.js` | The week bar |
| `components/dayPanel.js` | Selected-day panel and the `scaleBar` range scale |
| `components/throughDay.js` | Night / morning / afternoon / evening with hourly rain bars and a gust strip |
| `components/laneChart.js` | Stacked SVG lanes on one day axis (`weekLanes`), and per-model `smallMultiple` charts |
| `components/numGrid.js` | Numbers grid: `valueGrid` (week values) and `diffGrid` (each model against the average) |
| `components/modelTypeGrid.js` | Weather type for each model and day |

Colours come from CSS tokens in `css/app.css` (dark by default, `.light` for light). Fonts (Newsreader, Public Sans; SIL Open Font License) are bundled in `assets/fonts` so the app works offline.

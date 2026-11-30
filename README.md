# Weather

Android app (WebView) comparing UK forecasts from several Open-Meteo models side by side.

## Card letters

Cards holding a table or chart get a letter badge, assigned at runtime in page order by `tagCards()` (`app/src/main/assets/js/ui/components/card.js`).

| Letter | Card |
|---|---|
| A | Morning to night |
| B | Day by day |
| C | By model |
| D | Rain · Wind · Cloud (combined) |
| E | Disagreement summary |

When snow is forecast, a **Snowfall** card is inserted as D, and the cards after it move down one letter (Combined = E, Disagreement = F).

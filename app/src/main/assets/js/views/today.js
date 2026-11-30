// @ts-check
import { avgAt } from "../data/stats.js";
import { num } from "../ui/format.js";
/** @typedef {import("../types.js").Forecast} Forecast */

/** Today's model-average headline numbers. @param {Forecast} f */
export function todayCard(f) {
  const v = (/** @type {import("../types.js").DailyKey} */ k) => avgAt(f.daily[k], 0);
  const stat = (/** @type {string} */ value, /** @type {string} */ label) => `<div><b>${value}</b><small>${label}</small></div>`;
  const el = document.createElement("div");
  el.className = "card";
  el.innerHTML = `<div class="sub">Today – average of all models</div><div id="today">${
    stat(num(v("tempMax")) + "°", "High") + stat(num(v("tempMin")) + "°", "Low") +
    stat(num(v("rain"), 1), "Rain mm") + stat(num(v("gusts")), "Gusts km/h")}</div>`;
  return el;
}

// @ts-check
import { MODEL_BY_ID } from "../config/constants.js";
import { card } from "../ui/components/card.js";
import { dayTable } from "../ui/components/dayTable.js";
import { weatherIcon } from "../ui/icons.js";
/** @typedef {import("../types.js").Forecast} Forecast */

/** Each model's daily weather type. @param {Forecast} f */
export function byModelCard(f) {
  const rows = Object.entries(f.daily.weatherCode).map(([m, codes]) => ({
    label: MODEL_BY_ID[m].name,
    color: MODEL_BY_ID[m].color,
    cells: (codes ?? []).map((c) => ({ html: weatherIcon(c) })),
  }));
  return card({ title: "Forecast by model", body: dayTable(f.days, rows, { icons: true }) });
}

// @ts-check
import { MODELS } from "../../config/constants.js";

/** Model colour key, shown under model-comparison charts and tables. */
export const legend = () =>
  `<div class="legend">${MODELS.map((m) => `<span style="color:${m.color}">● ${m.name}</span>`).join("")}</div>`;

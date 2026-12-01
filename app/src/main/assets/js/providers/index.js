// @ts-check
// The forecast source the app uses. To change provider, write an adapter that meets ForecastSource (source.js) and export it here;
// nothing else in the app refers to a provider directly.
import { openMeteo } from "./openMeteo/index.js";

/** @type {import("./source.js").ForecastSource} */
export const source = openMeteo;

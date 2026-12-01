// @ts-check
// Open-Meteo's name for each model the app compares.
/** @typedef {import("../../types.js").ModelId} ModelId */

/** @type {Record<ModelId, string>} */
export const OPEN_METEO_MODELS = {
  metoffice: "ukmo_seamless",
  ecmwf: "ecmwf_ifs025",
  gfs: "gfs_seamless",
  icon: "icon_seamless",
  meteofrance: "meteofrance_seamless",
};

// @ts-check
import { STORAGE_KEYS } from "../config/constants.js";
import { load, save } from "./storage.js";

export const isLight = () => load(STORAGE_KEYS.light, false, (v) => typeof v === "boolean");

/** @param {boolean} light */
export function setLight(light) {
  document.documentElement.classList.toggle("light", light);
  save(STORAGE_KEYS.light, light);
}

// @ts-check
/** @typedef {import("../types.js").ModelSeries} ModelSeries */
/** @typedef {import("../types.js").ModelId} ModelId */

/** Non-null values of all models at index i. @param {ModelSeries} s @param {number} i */
export const valuesAt = (s, i) => Object.values(s).map((a) => a?.[i]).filter((v) => v != null);

const mean = (/** @type {number[]} */ n) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : null);

/** @param {ModelSeries} s @param {number} i */
export const avgAt = (s, i) => mean(/** @type {number[]} */ (valuesAt(s, i)));
/** @param {ModelSeries} s @param {number} i */
export const maxAt = (s, i) => { const n = /** @type {number[]} */ (valuesAt(s, i)); return n.length ? Math.max(...n) : null; };
/** @param {ModelSeries} s @param {number} i */
export const minAt = (s, i) => { const n = /** @type {number[]} */ (valuesAt(s, i)); return n.length ? Math.min(...n) : null; };

/** Model furthest from the average at index i. @param {ModelSeries} s @param {number} i @returns {ModelId|null} */
export function outlierAt(s, i) {
  const avg = avgAt(s, i);
  if (avg == null) return null;
  let best = null, dist = -1;
  for (const [m, a] of Object.entries(s)) {
    const v = a?.[i];
    if (v != null && Math.abs(v - avg) > dist) { dist = Math.abs(v - avg); best = m; }
  }
  return /** @type {ModelId|null} */ (best);
}

/**
 * Average across models for each hour in [from, to) on a day, then combine.
 * @param {ModelSeries} s @param {string[]} hours @param {string} day
 * @param {number} from @param {number} to @param {"sum"|"max"|"avg"} how
 */
export function partOfDay(s, hours, day, from, to, how) {
  /** @type {number[]} */
  const n = [];
  hours.forEach((t, k) => {
    const h = +t.slice(11, 13);
    if (t.startsWith(day) && h >= from && h < to) { const v = avgAt(s, k); if (v != null) n.push(v); }
  });
  if (!n.length) return null;
  if (how === "sum") return n.reduce((a, b) => a + b, 0);
  if (how === "max") return Math.max(...n);
  return mean(n);
}

/**
 * Combine each model's hours in [from, to) on a day, then average across models,
 * so a part-of-day "max" is on the same footing as the daily per-model max.
 * @param {ModelSeries} s @param {string[]} hours @param {string} day
 * @param {number} from @param {number} to @param {"sum"|"max"} how
 */
export function partOfDayPerModel(s, hours, day, from, to, how) {
  /** @type {number[]} */
  const perModel = [];
  for (const a of Object.values(s)) {
    /** @type {number[]} */
    const n = [];
    hours.forEach((t, k) => {
      const h = +t.slice(11, 13), v = a?.[k];
      if (t.startsWith(day) && h >= from && h < to && v != null) n.push(v);
    });
    if (n.length) perModel.push(how === "max" ? Math.max(...n) : n.reduce((x, y) => x + y, 0));
  }
  return mean(perModel);
}

/**
 * Collapse hourly values per model into one value per day.
 * @param {ModelSeries} s @param {string[]} hours @param {string[]} days @param {(a: number, b: number) => number} combine
 * @returns {ModelSeries}
 */
export function hourlyToDaily(s, hours, days, combine) {
  /** @type {ModelSeries} */
  const out = {};
  for (const [m, a] of Object.entries(s)) {
    const d = days.map(() => /** @type {number|null} */ (null));
    a?.forEach((v, k) => {
      const i = days.indexOf(hours[k].slice(0, 10));
      if (v != null && i >= 0) d[i] = d[i] == null ? v : combine(/** @type {number} */ (d[i]), v);
    });
    out[/** @type {ModelId} */ (m)] = d;
  }
  return out;
}

/**
 * Mean per model per day over hours [from, to), e.g. daytime cloud cover.
 * @param {ModelSeries} s @param {string[]} hours @param {string[]} days @param {number} from @param {number} to
 * @returns {ModelSeries}
 */
export function dailyMeanBetween(s, hours, days, from, to) {
  /** @type {ModelSeries} */
  const out = {};
  for (const [m, a] of Object.entries(s)) {
    const sum = days.map(() => 0), count = days.map(() => 0);
    a?.forEach((v, k) => {
      const h = +hours[k].slice(11, 13), i = days.indexOf(hours[k].slice(0, 10));
      if (v != null && i >= 0 && h >= from && h < to) { sum[i] += v; count[i]++; }
    });
    out[/** @type {ModelId} */ (m)] = sum.map((t, i) => (count[i] ? t / count[i] : null));
  }
  return out;
}

/** Largest fall over up to 24 hours per day for each model. The first day only has the hours since the forecast starts.
 * @param {ModelSeries} s @param {string[]} hours @param {string[]} days */
export function biggestDailyFall(s, hours, days) {
  /** @type {ModelSeries} */
  const out = {};
  for (const [m, a] of Object.entries(s)) {
    const d = days.map(() => /** @type {number|null} */ (null));
    a?.forEach((v, k) => {
      const prev = k > 0 ? a[Math.max(0, k - 24)] : null, i = days.indexOf(hours[k].slice(0, 10));
      if (v != null && prev != null && i >= 0) d[i] = Math.max(d[i] ?? 0, prev - v);
    });
    out[/** @type {ModelId} */ (m)] = d;
  }
  return out;
}

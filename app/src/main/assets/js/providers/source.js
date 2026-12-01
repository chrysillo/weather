// @ts-check
// The contract between the app and wherever forecasts come from. Screens, data logic and state only ever see the app's own
// types (Forecast, Place); each provider adapter turns its service's responses into those.
/** @typedef {import("../types.js").Forecast} Forecast */
/** @typedef {import("../types.js").Place} Place */

/**
 * @typedef {object} ForecastSource
 * @property {string} name shown in status messages, e.g. "Open-Meteo"
 * @property {boolean} sample true when serving bundled sample data rather than a live service
 * @property {{ daily: number, typicalCost: number } | null} limits free daily allowance in the service's own units, and what one
 *   forecast costs in them; null when the service has no limit worth tracking
 * @property {(place: Place, onCost?: (cost: number) => void) => Promise<Forecast>} fetchForecast every model the app compares,
 *   for 7 days, in app keys and units; onCost reports what the request cost against `limits`
 * @property {(name: string) => Promise<Place|null>} searchPlace best match for a UK place name
 */

/** A failed request, with the status and, for 429, how long the service asked us to wait. Providers throw this. */
export class HttpError extends Error {
  /** @param {number} status @param {number|null} retryAfterMs @param {string} [service] */
  constructor(status, retryAfterMs, service = "The forecast service") {
    super(status === 429 ? `${service} is rate limiting requests` : `HTTP ${status}`);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

/** Retry-After in ms; seconds or an HTTP date. @param {string|null} h @param {number} now */
export function retryAfterMs(h, now) {
  if (!h) return null;
  const s = Number(h);
  if (Number.isFinite(s)) return s * 1000;
  const t = Date.parse(h);
  return Number.isFinite(t) ? Math.max(0, t - now) : null;
}

/** Fetch JSON, throwing HttpError on a failed status. @template T
 * @param {string} url @param {string} service @param {(res: Response) => void} [onResponse] sees every response, ok or not @returns {Promise<T>} */
export async function getJson(url, service, onResponse) {
  const res = await fetch(url);
  onResponse?.(res);
  if (!res.ok) throw new HttpError(res.status, retryAfterMs(res.headers.get("Retry-After"), Date.now()), service);
  return res.json();
}

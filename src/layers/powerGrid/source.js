import { readResponseJsonCapped } from '../../sources/httpBody.js';

// A portable export (package.json): no i18n here. Failures stay English data;
// the Layers panel shows them translated.
const msg = (text) => text;

/**
 * How long a read may take, its body included. Without an answer of the
 * last two hours the proxy reads ENTSO-E anew and says after 15 s that it is
 * still warming up; a read that hangs past this fails instead of leaving the
 * layer turning on.
 */
const READ_DEADLINE_MS = 25_000;
/** A warming proxy is asked again after its Retry-After, kept within these. */
const WARM_UP_RETRY_MS = 15_000;
const WARM_UP_MIN_MS = 5_000;
const WARM_UP_MAX_MS = 60_000;

/** A Retry-After (seconds or an HTTP date) as the wait before asking again. */
function warmUpRetryMs(header) {
  const seconds = Number(header);
  const ms = !header
    ? NaN
    : Number.isFinite(seconds)
      ? seconds * 1000
      : Date.parse(header) - Date.now();
  if (!Number.isFinite(ms)) return WARM_UP_RETRY_MS;
  return Math.min(WARM_UP_MAX_MS, Math.max(WARM_UP_MIN_MS, ms));
}

/** The proxy still warming up (a 503 `power_grid_warming_up`): no failure. */
const warmingUp = (response, message) =>
  Object.assign(new Error(message), {
    status: 503,
    code: 'warming_up',
    retryAfterMs: warmUpRetryMs(response.headers.get('retry-after')),
  });

/**
 * Run `read` with the caller's signal and the deadline. Out of time it fails
 * as `message` (code `timeout`), not in the browser's own words; the
 * caller's own abort stays an abort.
 */
async function withDeadline(signal, message, read) {
  signal?.throwIfAborted();
  const deadline = AbortSignal.timeout(READ_DEADLINE_MS);
  const request = signal ? AbortSignal.any([signal, deadline]) : deadline;
  try {
    return await read(request);
  } catch (cause) {
    if (deadline.aborted && !signal?.aborted)
      throw Object.assign(new Error(message), { code: 'timeout' });
    throw cause;
  }
}

/**
 * Request the power system snapshot through the same-origin proxy, each
 * read within the deadline. While the proxy warms up (a 503
 * `power_grid_warming_up`) every read rejects with `code: 'warming_up'` and
 * `retryAfterMs`: no failure, the layer asks again then.
 */
export function createPowerGridSource({
  fetchImpl = (...args) => globalThis.fetch(...args),
} = {}) {
  const reads = {
    /**
     * `refreshing`: stale, and the proxy is reading ENTSO-E anew for it.
     * @returns {Promise<{links: object[], areas: object[], production: object,
     *   updated: number|null, stale: boolean, refreshing: boolean,
     *   fetchedAt: number|null}>}
     */
    async getSnapshot({ signal } = {}) {
      signal?.throwIfAborted();
      const response = await fetchImpl('/api/power-grid', { signal });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        if (
          response.status === 503 &&
          detail?.error === 'power_grid_warming_up'
        )
          throw warmingUp(response, msg('Power grid unavailable'));
        // ENTSO-E without its token, or refusing it, says so in the panel.
        const notConfigured = detail?.error === 'not_configured';
        throw Object.assign(
          new Error(
            notConfigured
              ? msg('ENTSO-E key not configured (set ENTSOE_SECURITY_TOKEN)')
              : detail?.keyRefused
                ? msg('ENTSO-E refused the key (check ENTSOE_SECURITY_TOKEN)')
                : `Power grid unavailable (HTTP ${response.status})`,
          ),
          { status: response.status, notConfigured },
        );
      }
      const payload = await readResponseJsonCapped(
        response,
        1024 * 1024,
        signal,
      );
      signal?.throwIfAborted();
      if (!Array.isArray(payload?.links))
        throw new Error(msg('Malformed power grid snapshot'));
      return {
        links: payload.links,
        areas: Array.isArray(payload.areas) ? payload.areas : [],
        production: payload.production || {},
        updated: Number.isFinite(payload.updated) ? payload.updated : null,
        stale: payload.stale === true,
        refreshing: payload.stale === true && payload.refreshing === true,
        fetchedAt: Number.isFinite(payload.fetchedAt)
          ? payload.fetchedAt
          : null,
        // ENTSO-E without its production says so; the control room's
        // answers stay as they were.
        ...(payload.productionOffered === false
          ? { productionOffered: false }
          : {}),
      };
    },

    /**
     * One Stockholm date's production quarter-hours (today when no date).
     * @param {string|null} date "2026-11-09"
     * @returns {Promise<{date: string, points: object[], stale: boolean}>}
     */
    async getDay(date = null, { signal } = {}) {
      signal?.throwIfAborted();
      const query = date ? `?date=${encodeURIComponent(date)}` : '';
      const response = await fetchImpl(`/api/power-grid/day${query}`, {
        signal,
      });
      if (!response.ok) {
        // A 503 says in its small body whether the proxy is warming up.
        const detail =
          response.status === 503
            ? await response.json().catch(() => null)
            : null;
        if (detail?.error === 'power_grid_warming_up')
          throw warmingUp(response, msg('Power day unavailable'));
        try {
          await response.body?.cancel();
        } catch {
          /* no-op */
        }
        throw Object.assign(
          new Error(`Power day unavailable (HTTP ${response.status})`),
          { status: response.status },
        );
      }
      const payload = await readResponseJsonCapped(
        response,
        1024 * 1024,
        signal,
      );
      signal?.throwIfAborted();
      if (!Array.isArray(payload?.points))
        throw new Error(msg('Malformed power day'));
      return {
        date: String(payload.date ?? date ?? ''),
        points: payload.points.filter((point) => Number.isFinite(point?.at)),
        stale: payload.stale === true,
        // ENTSO-E without its production says so; the control room's
        // answers stay as they were.
        ...(payload.productionOffered === false
          ? { productionOffered: false }
          : {}),
      };
    },

    /**
     * The last seven Stockholm days: the ones the server kept, and today.
     * @returns {Promise<{days: Array<{date: string, points: object[]}>,
     *   stale: boolean}>}
     */
    async getWeek({ signal } = {}) {
      signal?.throwIfAborted();
      const response = await fetchImpl('/api/power-grid/week', { signal });
      if (!response.ok) {
        // A 503 says in its small body whether the proxy is warming up.
        const detail =
          response.status === 503
            ? await response.json().catch(() => null)
            : null;
        if (detail?.error === 'power_grid_warming_up')
          throw warmingUp(response, msg('Power day unavailable'));
        try {
          await response.body?.cancel();
        } catch {
          /* no-op */
        }
        throw Object.assign(
          new Error(`Power week unavailable (HTTP ${response.status})`),
          { status: response.status },
        );
      }
      const payload = await readResponseJsonCapped(
        response,
        4 * 1024 * 1024,
        signal,
      );
      signal?.throwIfAborted();
      if (!Array.isArray(payload?.days))
        throw new Error(msg('Malformed power week'));
      return {
        days: payload.days.map((day) => ({
          date: String(day?.date ?? ''),
          points: (Array.isArray(day?.points) ? day.points : []).filter(
            (point) => Number.isFinite(point?.at),
          ),
        })),
        stale: payload.stale === true,
        // ENTSO-E without its production says so; the control room's
        // answers stay as they were.
        ...(payload.productionOffered === false
          ? { productionOffered: false }
          : {}),
      };
    },
  };
  return {
    getSnapshot: ({ signal } = {}) =>
      withDeadline(signal, msg('Power grid unavailable'), (request) =>
        reads.getSnapshot({ signal: request }),
      ),
    getDay: (date = null, { signal } = {}) =>
      withDeadline(signal, msg('Power day unavailable'), (request) =>
        reads.getDay(date, { signal: request }),
      ),
    getWeek: ({ signal } = {}) =>
      withDeadline(signal, msg('Power day unavailable'), (request) =>
        reads.getWeek({ signal: request }),
      ),
  };
}

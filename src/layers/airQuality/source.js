/**
 * The portable air-quality source (package.json `./layers/air-quality/source`):
 * the provider composition, without importing Cesium or the layer UI. Every
 * provider is a station network; the layer rates each station from its
 * concentrations (the US AQI it computes, or a pollutant's bands). The rows
 * a provider returns, and what each needs to be rated on the US AQI (its
 * averaging period, a PM NowCast's hourly rows), are described at
 * `createAirQualitySource`.
 *
 * The rating rules are exported too, for a server that answers the OpenAQ
 * route from its own copy of the readings: `aqiStations` folds a station's
 * rows into one reading for the US AQI view, as the bundled server does, and
 * `interpretHourly` rates one hourly reading on its pollutant's bands.
 *
 * Swedish fork: SMHI's Swedish stations as a host-supplied provider
 * (`createSmhiAirQualityProvider`), keyless, read from the same-origin
 * `/api/air-quality-se` route (server/providers/smhiAirQuality.js).
 */
import { msg } from '../../i18n/marker.js';
import { readResponseJsonCapped } from '../../sources/httpBody.js';
import { requestWithDeadline } from '../../sources/requestDeadline.js';
import { interpretHourly } from './interpretation.js';
import { AIR_QUALITY_UNRATED_COLOR, OBSERVATION_MAX_AGE_MS } from './model.js';
import { HOUR_MS, PM_NOWCAST_HOURS } from './nowcast.js';

export {
  createAirQualitySource,
  createAirQualitySnapshotSource,
  createDefaultAirQualityProviders,
} from './providers.js';
export { aqiStations } from './usAqi.js';
export { interpretHourly } from './interpretation.js';

// ── Swedish fork: SMHI's Swedish stations ─────────────────────────────────

/** The same-origin route that reads SMHI's Datavärdskap luft. */
export const SMHI_AIR_QUALITY_ROUTE = '/api/air-quality-se';
/** What SMHI's stations measure, as the layer's parameter ids. */
export const SMHI_AIR_QUALITY_POLLUTANTS = Object.freeze([
  'PM2.5',
  'PM10',
  'O3',
  'NO2',
]);
/**
 * SMHI's open-data licence, named in every Swedish station's details as a
 * network's licence is (the layer's `licenceText`).
 */
const SMHI_LICENCES = Object.freeze([
  Object.freeze({
    name: 'CC BY 4.0',
    attribution: 'SMHI',
    url: 'https://creativecommons.org/licenses/by/4.0/',
  }),
]);
/** SMHI's values are hourly means in µg/m³. */
const SMHI_UNITS = 'µg/m³';
/**
 * How long one answer of the route serves every view: the route reads SMHI
 * at most every half hour, so asking it every minute brings nothing new. An
 * answer it marks stale (SMHI failing, its last stations kept) serves as
 * long, and a failed read is said again as long without asking: during an
 * outage the route would ask SMHI again at each of the layer's minute
 * refreshes.
 */
const SMHI_REUSE_MS = 5 * 60_000;
/** The wait the route asks for while it warms up, when it gives none. */
const SMHI_WARM_UP_RETRY_MS = 120_000;
/** The shortest and longest wait for a read again while it warms up. */
const SMHI_MIN_RETRY_MS = 5_000;
const SMHI_MAX_RETRY_MS = 5 * 60_000;
/** A route answer is about 100 KB; anything past this is not one. */
const SMHI_MAX_BYTES = 4 * 1024 * 1024;
/** A time this far ahead of the clock is still taken as now. */
const CLOCK_SLACK_MS = 300_000;

const text = (value) =>
  typeof value === 'string' ? value.trim().slice(0, 200) : '';
const placed = (lat, lon) =>
  Number.isFinite(lat) &&
  Number.isFinite(lon) &&
  Math.abs(lat) <= 90 &&
  Math.abs(lon) <= 180;
/** One measured hour of the route as `{at, value}`, or null when unusable. */
const usableSample = (sample, now) => {
  const at = Number(sample?.at);
  const value = sample?.value;
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    Number.isFinite(at) &&
    at <= now + CLOCK_SLACK_MS
    ? { at, value }
    : null;
};
/** A station's id and name, or null for one that cannot be placed. */
const stationOf = (station) => {
  const lat = station?.lat;
  const lon = station?.lon;
  const stationId =
    typeof station?.id === 'string' ? station.id.trim().slice(0, 40) : '';
  if (!stationId || !placed(lat, lon)) return null;
  return { stationId, name: text(station.name) || stationId, lat, lon };
};

/**
 * SMHI's stations from the route as the layer's rows (`createAirQualitySource`):
 * one per station, pollutant and hour, each an hourly mean (`averagingMinutes:
 * 60`) timed at its hour's end, with SMHI as the network and its licence. A
 * station's `hours` give every hour; a row from before them, with only the
 * newest value (`pollutants`), gives that one. Negative values, which no air
 * holds, are left out as missing hours, as OpenAQ's are.
 * @param {Array<object>} stations The route's `stations`.
 * @param {number} [now=Date.now()]
 * @returns {Array<object>}
 */
export function smhiHourlyReadings(stations, now = Date.now()) {
  const rows = [];
  for (const station of Array.isArray(stations) ? stations : []) {
    const identity = stationOf(station);
    if (!identity) continue;
    for (const parameter of SMHI_AIR_QUALITY_POLLUTANTS) {
      const hours = Array.isArray(station.hours?.[parameter])
        ? station.hours[parameter]
        : [station.pollutants?.[parameter]];
      for (const sample of hours) {
        const hour = usableSample(sample, now);
        if (!hour) continue;
        rows.push({
          ...identity,
          id: `smhi:${identity.stationId}:${parameter}`,
          provider: 'smhi',
          country: 'SE',
          zone: 'Sweden',
          network: 'SMHI',
          licenses: SMHI_LICENCES,
          parameter,
          scale: parameter,
          units: SMHI_UNITS,
          value: hour.value,
          observedMs: hour.at,
          kind: 'observation',
          averagingMinutes: 60,
          color: AIR_QUALITY_UNRATED_COLOR,
          label: '',
        });
      }
    }
  }
  return rows;
}

/**
 * SMHI's stations as the city dossier shows them (src/ui/cityDossier.js):
 * one reading per station on the European Air Quality Index, its level 1–6
 * (`value`, `label`) the worst of its pollutants' EEA hourly bands as the
 * layer rates them (`interpretHourly`), with that band's name (`band`,
 * `risk`) and colour. Values older than six hours are left out, and so is a
 * station without a rated one. The worst stations first.
 * @param {Array<object>} stations The route's `stations`.
 * @param {number} [now=Date.now()]
 * @returns {Array<object>}
 */
export function normalizeSmhiReadings(stations, now = Date.now()) {
  const rows = [];
  for (const station of Array.isArray(stations) ? stations : []) {
    const identity = stationOf(station);
    if (!identity) continue;
    let worst = null;
    let observedMs = null;
    for (const parameter of SMHI_AIR_QUALITY_POLLUTANTS) {
      const sample = usableSample(station.pollutants?.[parameter], now);
      if (!sample || now - sample.at > OBSERVATION_MAX_AGE_MS) continue;
      const { assessment } = interpretHourly({
        parameter,
        units: SMHI_UNITS,
        value: sample.value,
        averagingMinutes: 60,
      });
      if (!assessment?.label) continue;
      if (!worst || assessment.severity > worst.severity) worst = assessment;
      observedMs = Math.max(observedMs ?? sample.at, sample.at);
    }
    if (!worst) continue;
    const level = worst.severity + 1;
    rows.push({
      ...identity,
      id: `smhi:${identity.stationId}`,
      provider: 'smhi',
      scale: 'EAQI',
      value: level,
      band: worst.label,
      observedMs,
      color: worst.color,
      label: String(level),
      risk: worst.label,
    });
  }
  return rows.sort(
    (a, b) => b.value - a.value || a.stationId.localeCompare(b.stationId),
  );
}

/** A Retry-After (seconds or an HTTP date) as a wait in ms, or null. */
function retryAfterMs(header, now) {
  if (!header) return null;
  const seconds = Number(header);
  const ms = Number.isFinite(seconds)
    ? seconds * 1000
    : Date.parse(header) - now;
  return Number.isFinite(ms) ? ms : null;
}

/**
 * SMHI's stations through the same-origin route, as a provider's source:
 * `getSnapshot({mode, parameter, signal, atMs})` answers the US AQI view
 * (`mode: 'aqi'`) with every station's hourly rows for the layer to fold
 * (`aqiStations`: the particles' NowCast reads 12 hours), and a pollutant
 * view with each station's newest hour of it, rated on the EEA hourly bands
 * (`interpretHourly`). One answer serves every view for `reuseMs`, also one
 * the route marks stale. The route answers now only: asked for a past hour
 * (`atMs`), the source answers nothing and asks nothing, so the layer draws
 * no Swedish stations away from now.
 *
 * While the route warms up (a 503 `warming_up` until its first discovery of
 * SMHI's series is done) the read rejects with `code: 'warming_up'` and the
 * route's Retry-After as `retryAt` (five seconds to five minutes; two
 * minutes when it gives none): the layer says SMHI is starting up and reads
 * again then. Any other failure is `unavailable` (a 429 `rate_limited`), and
 * is said again for `reuseMs` without asking (a rate limit until its own
 * time, if sooner). Requests reject redirects.
 */
export function createSmhiAirQualitySource({
  endpoint = SMHI_AIR_QUALITY_ROUTE,
  reuseMs = SMHI_REUSE_MS,
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = Date.now,
} = {}) {
  let coverage = null;
  /** The route's last answer, fresh or stale, and when it came. */
  let reused = null;
  /** The last read's failure while it stands, and until when. */
  let failed = null;
  const malformed = () =>
    Object.assign(new Error(msg('Malformed air quality snapshot')), {
      code: 'malformed',
    });
  const failure = (code) =>
    Object.assign(new Error(msg('Air quality provider unavailable')), {
      code,
    });
  async function read(signal) {
    return requestWithDeadline(
      async (requestSignal) => {
        let response;
        try {
          response = await fetchImpl(endpoint, {
            signal: requestSignal,
            redirect: 'error',
            headers: { Accept: 'application/json' },
          });
        } catch {
          requestSignal.throwIfAborted();
          throw failure('unavailable');
        }
        if (!response.ok) {
          // The route says why in a small JSON body; only its warm-up and
          // its request budget change what the layer does.
          const body =
            response.status === 503 || response.status === 429
              ? await readResponseJsonCapped(
                  response,
                  8192,
                  requestSignal,
                ).catch(() => null)
              : await response.body?.cancel().catch(() => {});
          requestSignal.throwIfAborted();
          const wait = retryAfterMs(
            response.headers?.get?.('retry-after'),
            now(),
          );
          if (response.status === 503 && body?.error === 'warming_up')
            throw Object.assign(
              new Error(msg('SMHI air quality is starting up')),
              {
                code: 'warming_up',
                retryAt:
                  now() +
                  Math.min(
                    SMHI_MAX_RETRY_MS,
                    Math.max(SMHI_MIN_RETRY_MS, wait ?? SMHI_WARM_UP_RETRY_MS),
                  ),
              },
            );
          if (response.status === 429)
            throw Object.assign(
              new Error(
                msg(
                  'Provider request budget reached. Cached data will refresh later.',
                ),
              ),
              { code: 'rate_limited', retryAt: now() + (wait ?? 60_000) },
            );
          throw failure('unavailable');
        }
        let payload;
        try {
          payload = await readResponseJsonCapped(
            response,
            SMHI_MAX_BYTES,
            requestSignal,
          );
        } catch (error) {
          requestSignal.throwIfAborted();
          throw error?.code === 'RESPONSE_TOO_LARGE' ? error : malformed();
        }
        if (!Array.isArray(payload?.stations)) throw malformed();
        return payload;
      },
      { signal, timeoutMs: 30_000 },
    );
  }
  return {
    getCoverage: () => coverage,
    async getSnapshot({ parameter = 'PM2.5', mode, signal, atMs } = {}) {
      signal?.throwIfAborted();
      if (Number.isSafeInteger(atMs)) {
        coverage = { stale: false, partial: false, atMs: null };
        return [];
      }
      let payload =
        reused && now() - reused.at < reuseMs ? reused.payload : null;
      if (!payload) {
        // A failure stands for a while: each of the layer's refreshes would
        // otherwise have the route ask SMHI again.
        if (failed && now() < failed.until) throw failed.error;
        try {
          payload = await read(signal);
        } catch (error) {
          // A caller that let go is no failure; the warm-up the layer holds.
          if (!signal?.aborted && error?.code !== 'warming_up')
            failed = {
              error,
              until: Math.min(
                now() + reuseMs,
                Number.isFinite(error?.retryAt) ? error.retryAt : Infinity,
              ),
            };
          throw error;
        }
        failed = null;
        reused = { payload, at: now() };
      }
      signal?.throwIfAborted();
      const clock = now();
      const rows = smhiHourlyReadings(payload.stations, clock);
      let readings;
      if (mode === 'aqi') {
        // Every hour a NowCast as of a drawable newest hour may read.
        readings = rows.filter(
          (row) =>
            clock - row.observedMs <=
            OBSERVATION_MAX_AGE_MS + PM_NOWCAST_HOURS * HOUR_MS,
        );
      } else {
        // Each station's newest hour of the pollutant, as its view rates it.
        const newest = new Map();
        for (const row of rows)
          if (
            row.parameter === parameter &&
            clock - row.observedMs <= OBSERVATION_MAX_AGE_MS &&
            !(newest.get(row.stationId)?.observedMs >= row.observedMs)
          )
            newest.set(row.stationId, row);
        readings = [...newest.values()].map(interpretHourly);
      }
      coverage = { stale: payload.stale === true, partial: false, atMs: null };
      return readings.sort(
        (a, b) =>
          a.name.localeCompare(b.name) ||
          a.id.localeCompare(b.id) ||
          a.observedMs - b.observedMs,
      );
    },
  };
}

/**
 * SMHI as one of the layer's networks (`createAirQualitySource`'s
 * `providers`): Sweden's stations, keyless, PM2.5, PM10, O3 and NO2. SMHI
 * publishes its own monitors (`direct`), so where OpenAQ also reports a
 * Swedish site its copy gives way to SMHI's reading (merge.js).
 */
export function createSmhiAirQualityProvider({ fetchImpl, now } = {}) {
  return {
    id: 'smhi',
    title: msg('Sweden · SMHI'),
    label: msg('Air quality · Sweden'),
    network: 'SMHI',
    // The Layers row translates each part it knows (ui/layerNames.js), so
    // "Sweden" is a catalog key: the row reads "SMHI · Sverige" in Swedish.
    sourceLabel: `SMHI · ${msg('Sweden')}`,
    direct: true,
    parameters: SMHI_AIR_QUALITY_POLLUTANTS,
    source: createSmhiAirQualitySource({ fetchImpl, now }),
  };
}

import { promises as fsp } from 'node:fs';
import path from 'node:path';

import { readResponseJsonCapped, coalesceProxyRequest } from './common/http.js';
import { makeRateLimiter, clientKey } from './common/rate-limit.js';
import { defaultSourceRoot } from './common/source-root.js';
import { failureText } from './common/failure.js';

// SMHI's air-quality database (Datavärdskap luft, open data, no key) through
// its 52North REST API. It holds some 1,300 NO2/PM10/PM2.5/O3 series, most of
// them retired, so the series worth asking for are discovered rarely: each
// pollutant's list is read (the whole list at once outlasts SMHI's gateway),
// every series is asked for its last day of values, and the ones that
// answered are kept on disk for a week. GET / then asks only those for their
// newest hours, cached half an hour (the values are hourly means), and
// answers one row per station: each pollutant's newest value, and its values
// of the last VALUE_HOURS for the Air quality layer's US AQI, whose particle
// NowCast reads 12 hours (src/layers/airQuality/source.js reads them). The
// hours are kept between reads, so each read asks SMHI only for the hours
// since the last one and the two before it, not for the same day again.
export const API_BASE = 'https://datavardluft.smhi.se/52North/api';
const POLLUTANT_LABEL = /^(NO2|PM10|PM2\.5|O3) /;
/** EEA (Eionet) pollutant codes, which are SMHI's phenomenon ids. */
export const PHENOMENA = Object.freeze({
  NO2: 8,
  PM10: 5,
  'PM2.5': 6001,
  O3: 7,
});
const DISCOVERY_TTL_MS = 7 * 24 * 60 * 60_000;
const VALUES_TTL_MS = 30 * 60_000;
/**
 * Hours of values a station row carries: the PM NowCast's twelve, ending at
 * the newest hour, which can be a couple of hours old.
 */
export const VALUE_HOURS = 14;
/** Hours before the last read asked for again: SMHI may still fill them in. */
const LATE_HOURS = 2;
/** How long SMHI is left alone after a failed refresh. */
export const SMHI_AIR_QUALITY_RETRY_AFTER_FAILURE_MS = 60_000;
/** Longest a failed refresh keeps serving the last stations, marked stale. */
const STALE_MAX_MS = 3 * 60 * 60_000;
const BATCH = 100;
const LIST_TIMEOUT_MS = 120_000;
const DATA_TIMEOUT_MS = 60_000;
const MAX_LIST_BYTES = 8 * 1024 * 1024;
const MAX_DATA_BYTES = 8 * 1024 * 1024;
const HOUR_MS = 60 * 60_000;
/** A failed discovery is not tried again for this long. */
const DISCOVERY_RETRY_MS = 10 * 60_000;

/** "2026-11-04T23:00:00Z": the end of the hour `ms` falls in. */
function hourEnd(ms) {
  return new Date(Math.ceil(ms / HOUR_MS) * HOUR_MS)
    .toISOString()
    .replace('.000Z', 'Z');
}

/**
 * The series worth asking for from a timeseries listing: NO2, PM10, PM2.5
 * and O3, with the station's name and position.
 * @param {Array<object>} list
 * @returns {Array<{id: string, pollutant: string, name: string, lat: number, lon: number}>}
 */
export function pollutantSeries(list) {
  const out = [];
  for (const series of Array.isArray(list) ? list : []) {
    const match = POLLUTANT_LABEL.exec(String(series?.label || ''));
    const [lon, lat] = series?.station?.geometry?.coordinates || [];
    if (!match || !series.id || !Number.isFinite(lat) || !Number.isFinite(lon))
      continue;
    out.push({
      id: String(series.id),
      pollutant: match[1],
      name: String(series.station?.properties?.label || '').trim(),
      lat,
      lon,
    });
  }
  return out;
}

/**
 * The finite values of one getData answer as `{value, at}`, oldest first,
 * one per time (the last given wins).
 */
export function seriesValues(entry) {
  const byTime = new Map();
  for (const sample of entry?.values || []) {
    const at =
      typeof sample?.timestamp === 'number'
        ? sample.timestamp
        : Date.parse(sample?.timestamp);
    const value = Number(sample?.value);
    if (
      sample?.value == null ||
      !Number.isFinite(at) ||
      !Number.isFinite(value)
    )
      continue;
    byTime.set(at, { value, at });
  }
  return [...byTime.values()].sort((a, b) => a.at - b.at);
}

/**
 * One row per station from the series and their values: each pollutant's
 * newest value (`pollutants`) and its values oldest first (`hours`). Series
 * of the same place share a station; of two series of one pollutant the one
 * with the newer value wins.
 * @param {Array<object>} series
 * @param {Map<string, Array<{value: number, at: number}>>} values By series id, oldest first.
 */
export function groupStations(series, values) {
  const stations = new Map();
  for (const one of series) {
    const samples = values.get(one.id);
    const sample = samples?.at(-1);
    if (!sample) continue;
    const id = `${one.lat.toFixed(4)},${one.lon.toFixed(4)}`;
    let station = stations.get(id);
    if (!station) {
      station = {
        id,
        name: one.name,
        lat: one.lat,
        lon: one.lon,
        pollutants: {},
        hours: {},
      };
      stations.set(id, station);
    }
    const known = station.pollutants[one.pollutant];
    if (!known || sample.at > known.at) {
      station.pollutants[one.pollutant] = sample;
      station.hours[one.pollutant] = samples;
    }
  }
  return [...stations.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Bounded SMHI air-quality route for dev and preview. */
export function smhiAirQualityProxy({
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
  cachePath = path.join(
    defaultSourceRoot,
    '.gev-cache',
    'smhi-air-quality-series.json',
  ),
} = {}) {
  /** @type {?{at: number, series: Array<object>}} */
  let discovered = null;
  let diskRead = null;
  let snapshot = null;
  let retryAfter = 0;
  let discoveryFailedAt = -Infinity;
  /** Each series' values of the last VALUE_HOURS by id, oldest first. */
  let held = new Map();
  /** When SMHI's values were last read; the next read asks for the hours since. */
  let heldAt = -Infinity;
  const inFlight = new Map();
  const allow = makeRateLimiter({ windowMs: 60_000, max: 30, globalMax: 300 });

  async function request(url, init, timeoutMs, maxBytes) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        ...init,
        signal: controller.signal,
        redirect: 'manual',
      });
      if (!response.ok) {
        try {
          await response.body?.cancel();
        } catch {
          /* no-op */
        }
        throw new Error(`upstream HTTP ${response.status}`);
      }
      return await readResponseJsonCapped(response, maxBytes);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Each series' values over the `hours` before now, by id, in batches. */
  async function recentValues(ids, hours) {
    const recent = new Map();
    const timespan = `PT${hours}H/${hourEnd(now())}`;
    for (let i = 0; i < ids.length; i += BATCH) {
      const answer = await request(
        `${API_BASE}/timeseries/getData`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            timeseries: ids.slice(i, i + BATCH),
            timespan,
          }),
        },
        DATA_TIMEOUT_MS,
        MAX_DATA_BYTES,
      );
      for (const [id, entry] of Object.entries(answer || {})) {
        const samples = seriesValues(entry);
        if (samples.length) recent.set(id, samples);
      }
    }
    return recent;
  }

  /**
   * The series kept on disk, read once: requests arriving while it is read
   * wait for it, so none of them starts a discovery the disk makes needless.
   * A list that cannot be read is said once and found again.
   */
  function readDiskOnce() {
    diskRead ??= (async () => {
      const unreadable = (why) =>
        console.warn(
          `[smhi-air-quality] the saved series list is left out (${why}); the series are found again`,
        );
      try {
        const parsed = JSON.parse(await fsp.readFile(cachePath, 'utf8'));
        if (Number.isFinite(parsed?.at) && Array.isArray(parsed?.series))
          discovered = parsed;
        else unreadable('unknown format');
      } catch (error) {
        // No list on disk yet is the first start.
        if (error?.code !== 'ENOENT')
          unreadable(error?.code || error?.name || 'error');
      }
    })();
    return diskRead;
  }

  async function discover() {
    const candidates = [];
    for (const phenomenon of Object.values(PHENOMENA)) {
      const list = await request(
        `${API_BASE}/timeseries?phenomenon=${phenomenon}`,
        { headers: { Accept: 'application/json' } },
        LIST_TIMEOUT_MS,
        MAX_LIST_BYTES,
      );
      candidates.push(...pollutantSeries(list));
    }
    const recent = await recentValues(
      candidates.map((series) => series.id),
      24,
    );
    const entry = {
      at: now(),
      series: candidates.filter((series) => recent.has(series.id)),
    };
    if (!entry.series.length) throw new Error('no active series');
    console.log(
      `[smhi-air-quality] ${entry.series.length} of ${candidates.length} series active`,
    );
    // Written beside the list and moved over it: a crash never leaves half
    // a list.
    const temp = `${cachePath}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
    try {
      await fsp.mkdir(path.dirname(cachePath), { recursive: true });
      await fsp.writeFile(temp, JSON.stringify(entry), 'utf8');
      await fsp.rename(temp, cachePath);
    } catch (error) {
      await fsp.rm(temp, { force: true }).catch(() => {});
      console.warn(
        `[smhi-air-quality] cache write failed: ${error?.message || error}`,
      );
    }
    discovered = entry;
    return entry;
  }

  /** Start (or join) a discovery without waiting for it. */
  function discoverInBackground() {
    if (now() - discoveryFailedAt < DISCOVERY_RETRY_MS) return;
    const { promise, shared } = coalesceProxyRequest(
      inFlight,
      'discover',
      discover,
    );
    if (shared) return;
    promise.catch((error) => {
      discoveryFailedAt = now();
      console.warn(
        `[smhi-air-quality] discovery failed: ${failureText(error)}`,
      );
    });
  }

  /**
   * The stations with each series' values of the last VALUE_HOURS. The first
   * read asks for all of them; a later one for the hours since the last read
   * and the LATE_HOURS before it, added to the hours held (a value read again
   * replaces the one held).
   */
  async function loadStations() {
    const { series } = discovered;
    const at = now();
    const hours = Math.min(
      VALUE_HOURS,
      Math.ceil((at - heldAt) / HOUR_MS) + LATE_HOURS,
    );
    const recent = await recentValues(
      series.map((one) => one.id),
      hours,
    );
    const oldest = at - VALUE_HOURS * HOUR_MS;
    const next = new Map();
    for (const { id } of series) {
      const byTime = new Map();
      for (const sample of [...(held.get(id) ?? []), ...(recent.get(id) ?? [])])
        if (sample.at > oldest) byTime.set(sample.at, sample);
      if (byTime.size)
        next.set(
          id,
          [...byTime.values()].sort((a, b) => a.at - b.at),
        );
    }
    held = next;
    heldAt = at;
    return { stations: groupStations(series, next), fetchedAt: at };
  }

  /** The last stations marked stale, or null once too old to show. */
  const lastKnown = () =>
    snapshot && now() - snapshot.savedAt <= STALE_MAX_MS
      ? { ...snapshot.value, stale: true }
      : null;

  /**
   * One read of SMHI, shared by everyone waiting on it: the new stations,
   * or after a failure the last ones (null without any).
   */
  async function refresh() {
    try {
      const value = await loadStations();
      snapshot = { value, savedAt: now() };
      retryAfter = 0;
      console.log(`[smhi-air-quality] ${value.stations.length} stations`);
      return value;
    } catch (error) {
      console.warn(`[smhi-air-quality] refresh failed: ${failureText(error)}`);
      retryAfter = now() + SMHI_AIR_QUALITY_RETRY_AFTER_FAILURE_MS;
      return lastKnown();
    }
  }

  async function handler(req, res) {
    const json = (status, value, headers = {}) => {
      if (res.destroyed) return;
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        ...headers,
      });
      res.end(JSON.stringify(value));
    };
    if (req.method !== 'GET')
      return json(405, { error: 'method_not_allowed' }, { Allow: 'GET' });
    const url = new URL(req.url || '/', 'http://local');
    if (url.pathname !== '/' && url.pathname !== '')
      return json(404, { error: 'unknown_route' });
    if (snapshot && now() - snapshot.savedAt < VALUES_TTL_MS)
      return json(200, snapshot.value);
    await readDiskOnce();
    if (!discovered) {
      // A failed discovery is not tried again for a while: that is a
      // failure to say as one, not a list on its way.
      const pausedMs = discoveryFailedAt + DISCOVERY_RETRY_MS - now();
      if (pausedMs > 0)
        return json(
          503,
          { error: 'discovery_failed' },
          { 'Retry-After': String(Math.ceil(pausedMs / 1000)) },
        );
      discoverInBackground();
      return json(503, { error: 'warming_up' }, { 'Retry-After': '120' });
    }
    // A week-old list still answers while a fresh one is gathered.
    if (now() - discovered.at > DISCOVERY_TTL_MS) discoverInBackground();
    if (!allow(clientKey(req)))
      return json(429, { error: 'rate_limited' }, { 'Retry-After': '60' });
    const value =
      now() < retryAfter
        ? lastKnown()
        : await coalesceProxyRequest(inFlight, 'values', refresh).promise;
    if (!value) return json(502, { error: 'smhi_air_quality_unavailable' });
    return json(200, value, value.stale ? { 'X-Data-Stale': 'true' } : {});
  }

  return {
    name: 'smhi-air-quality',
    configureServer({ middlewares }) {
      middlewares.use('/api/air-quality-se', handler);
    },
    configurePreviewServer({ middlewares }) {
      middlewares.use('/api/air-quality-se', handler);
    },
  };
}

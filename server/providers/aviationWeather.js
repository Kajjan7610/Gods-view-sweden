import { readResponseJsonCapped } from './common/http.js';
import { makeRateLimiter, clientKey } from './common/rate-limit.js';
import { failureText } from './common/failure.js';

// Aviation weather for the airport board and the cockpit (Swedish fork): the
// latest METAR and TAF per airport from the NOAA Aviation Weather Center's
// open data API (aviationweather.gov, US Government work, no key). Each
// station's report is kept ten minutes; Swedish airports report every half
// hour. Requests for a station being read share that read; after a failed
// read the API is left alone for a minute, and a report kept past its ten
// minutes meanwhile is served marked stale, with its own observation time.

export const AVIATION_WEATHER_URL =
  'https://aviationweather.gov/api/data/metar';
const REPORT_TTL_MS = 10 * 60_000;
/** How long the API is left alone after a failed read. */
const RETRY_AFTER_FAILURE_MS = 60_000;
const FETCH_TIMEOUT_MS = 15_000;
const MAX_BODY_BYTES = 512 * 1024;
const MAX_STATIONS = 6;
/** Cover codes that make a ceiling. */
const CEILING_COVERS = new Set(['BKN', 'OVC', 'VV']);

const text = (value, max = 400) => {
  const s = String(value ?? '').trim();
  return s ? s.slice(0, max) : null;
};
const number = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** ICAO codes from a query: four letters each, at most six. */
export function stationIds(value) {
  return [
    ...new Set(
      String(value ?? '')
        .toUpperCase()
        .split(',')
        .map((id) => id.trim())
        .filter((id) => /^[A-Z]{4}$/.test(id)),
    ),
  ].slice(0, MAX_STATIONS);
}

/**
 * Visibility in metres from the raw METAR ("9999" is 10 km or more,
 * CAVOK likewise), else from the API's statute miles ("6+").
 */
export function visibilityMeters(raw, visib) {
  const ob = String(raw ?? '');
  if (/\sCAVOK(\s|$)/.test(ob)) return 10_000;
  const match = /\s(\d{4})(?:NDV)?\s/.exec(
    ob.replace(/^\S+\s+\S+\s+\S+\s+(AUTO\s+)?/, ' '),
  );
  if (match) return Math.min(10_000, Number(match[1]));
  const miles = parseFloat(String(visib ?? ''));
  if (!Number.isFinite(miles)) return null;
  return Math.min(10_000, Math.round((miles * 1609.344) / 100) * 100);
}

/** One station's report as the board and the cockpit read it. */
export function normalizeMetar(row) {
  const icao = text(row?.icaoId, 4);
  if (!icao) return null;
  const raw = text(row.rawOb);
  const clouds = (Array.isArray(row.clouds) ? row.clouds : [])
    .map((layer) => ({
      cover: text(layer?.cover, 4),
      baseFt: number(layer?.base),
    }))
    .filter((layer) => layer.cover);
  const ceiling = clouds.find(
    (layer) => CEILING_COVERS.has(layer.cover) && layer.baseFt !== null,
  );
  const wdir = row.wdir;
  return {
    icao,
    name: text(row.name, 80),
    observed: Date.parse(String(row.reportTime ?? row.obsTime ?? '')) || null,
    windDir: number(wdir),
    windVariable: String(wdir).toUpperCase() === 'VRB',
    windKt: number(row.wspd),
    gustKt: number(row.wgst),
    visibilityM: visibilityMeters(raw, row.visib),
    cavok: /\sCAVOK(\s|$)/.test(raw ?? '') || row.cover === 'CAVOK',
    clouds,
    ceilingFt: ceiling?.baseFt ?? null,
    temperatureC: number(row.temp),
    dewpointC: number(row.dewp),
    qnhHpa: number(row.altim),
    weather: text(row.wxString, 40),
    category: /^(VFR|MVFR|IFR|LIFR)$/.test(row.fltCat ?? '')
      ? row.fltCat
      : null,
    metar: raw,
    taf: text(row.rawTaf, 1200),
  };
}

/** Bounded aviation weather route for dev and preview. */
export function aviationWeatherProxy({
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
} = {}) {
  const reports = new Map();
  /** Stations being read → that read, which every request for them shares. */
  const reading = new Map();
  /** No read before this, after a failure. */
  let retryAt = 0;
  const allow = makeRateLimiter({ windowMs: 60_000, max: 60, globalMax: 600 });

  async function fetchStations(ids) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetchImpl(
        `${AVIATION_WEATHER_URL}?ids=${ids.join(',')}&format=json&taf=true`,
        {
          signal: controller.signal,
          redirect: 'manual',
          headers: {
            Accept: 'application/json',
            'User-Agent': 'gods-eye-view (aviation weather)',
          },
        },
      );
      // 204: none of the stations has a current report.
      if (response.status === 204) return [];
      if (!response.ok) {
        void response.body?.cancel().catch(() => {});
        throw new Error(`upstream HTTP ${response.status}`);
      }
      const body = await readResponseJsonCapped(response, MAX_BODY_BYTES);
      return (Array.isArray(body) ? body : [])
        .map(normalizeMetar)
        .filter(Boolean);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Read these stations once for every request waiting on them. */
  function readStations(ids) {
    const at = now();
    const read = fetchStations(ids)
      .then(
        (list) => {
          for (const id of ids)
            reports.set(id, {
              value: list.find((report) => report.icao === id) ?? null,
              at,
            });
          if (reports.size > 200) reports.delete(reports.keys().next().value);
        },
        (error) => {
          retryAt = now() + RETRY_AFTER_FAILURE_MS;
          console.warn(`[aviation-weather] ${failureText(error)}`);
          throw error;
        },
      )
      .finally(() => {
        for (const id of ids) if (reading.get(id) === read) reading.delete(id);
      });
    for (const id of ids) reading.set(id, read);
    return read;
  }

  /**
   * Reports for `ids`, reading only the stations not kept fresh. A report
   * kept past its time, because its read failed or waits after a failure,
   * is marked `stale`; with none kept at all the failure is thrown.
   */
  async function stations(ids) {
    const due = ids.filter(
      (id) => !(reports.get(id) && now() - reports.get(id).at < REPORT_TTL_MS),
    );
    const unread = due.filter((id) => !reading.has(id));
    if (unread.length && now() >= retryAt) readStations(unread);
    const reads = [...new Set(due.map((id) => reading.get(id)))];
    let failure = null;
    if (reads.includes(undefined))
      failure = new Error('aviationweather.gov did not answer a moment ago');
    for (const result of await Promise.allSettled(reads.filter(Boolean)))
      if (result.status === 'rejected') failure = result.reason;
    if (failure && !ids.some((id) => reports.has(id))) throw failure;
    const at = now();
    return ids
      .map((id) => reports.get(id))
      .filter((entry) => entry?.value)
      .map((entry) =>
        at - entry.at < REPORT_TTL_MS
          ? entry.value
          : { ...entry.value, stale: true },
      );
  }

  async function handler(req, res) {
    const json = (status, value) => {
      if (res.destroyed) return;
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(value));
    };
    if (req.method !== 'GET') return json(405, { error: 'method_not_allowed' });
    const url = new URL(req.url || '/', 'http://local');
    if (url.pathname !== '/' && url.pathname !== '')
      return json(404, { error: 'unknown_route' });
    const ids = stationIds(url.searchParams.get('ids'));
    if (!ids.length) return json(400, { error: 'ids_required' });
    if (!allow(clientKey(req))) return json(429, { error: 'rate_limited' });
    try {
      const reports = await stations(ids);
      return json(200, {
        reports,
        fetchedAt: now(),
        stale: reports.some((report) => report.stale),
      });
    } catch {
      return json(502, { error: 'upstream_failed' });
    }
  }

  return {
    name: 'aviation-weather',
    configureServer({ middlewares }) {
      middlewares.use('/api/aviation-weather', handler);
    },
    configurePreviewServer({ middlewares }) {
      middlewares.use('/api/aviation-weather', handler);
    },
  };
}

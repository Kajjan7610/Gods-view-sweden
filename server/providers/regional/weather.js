import path from 'node:path';
import { fetchRegionalJson } from './http.js';
import { normalizeRegionalWeather } from '../../../src/data/regionalModel.js';
import { createDailyCounts } from '../common/sharedState.js';

const WEATHER_EFFECTS_MAX_RESPONSE_BYTES = 512 * 1024;

/**
 * Swedish fork: Open-Meteo's free API allows 10,000 calls a day, 5,000 an
 * hour and 600 a minute from one address (https://open-meteo.com/en/terms).
 * The dev servers on this machine together stay under 8,000 a day and 4,000
 * an hour; the routes' own rate limits keep well under the minute's.
 */
export const OPEN_METEO_DAILY_CAP = 8_000;
export const OPEN_METEO_HOURLY_CAP = 4_000;
/** Swedish fork: how long an exact point's answer serves its ~1 km cell. */
export const OPEN_METEO_POINT_TTL_MS = 10 * 60_000;
const OPEN_METEO_POINT_CACHE_MAX = 500;
/** Open-Meteo is keyless: one count for the whole machine. */
const KEYLESS = 'keyless';

const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);
const utcHour = (ms) => new Date(ms).toISOString().slice(0, 13);

/**
 * Swedish fork: Open-Meteo's allowance, counted per UTC day and UTC hour.
 * With `stateDir`, the machine's state folder (common/sharedState.js), every
 * dev server on the machine counts in the same two files; without one the
 * counts are kept in memory. A call over either cap is not sent, and the
 * first refusal of each day or hour is logged.
 * @param {{stateDir?: string|null, now?: () => number, dailyCap?: number,
 *   hourlyCap?: number, warn?: (...args: unknown[]) => void}} [options]
 */
export function createOpenMeteoGate({
  stateDir = null,
  now = () => Date.now(),
  dailyCap = OPEN_METEO_DAILY_CAP,
  hourlyCap = OPEN_METEO_HOURLY_CAP,
  warn = (...args) => console.warn(...args),
} = {}) {
  let folder = stateDir;
  let counts = null;
  let refusedFor = null;
  // Made at the first call, so nothing is read before one is sent.
  const counters = () =>
    (counts ??= {
      day: createDailyCounts({
        statePath: folder ? path.join(folder, 'open-meteo-day.json') : null,
        now,
        dayOf: utcDay,
        label: 'open-meteo',
        warn,
      }),
      hour: createDailyCounts({
        statePath: folder ? path.join(folder, 'open-meteo-hour.json') : null,
        now,
        dayOf: utcHour,
        label: 'open-meteo hour',
        warn,
      }),
    });

  function refuse(period) {
    const at = now();
    const span = period === 'day' ? utcDay(at) : utcHour(at);
    if (refusedFor !== span) {
      refusedFor = span;
      const cap = period === 'day' ? dailyCap : hourlyCap;
      warn(
        `[open-meteo] this machine's ${cap} calls for the ${period} are used; weather answers unavailable until the next UTC ${period}`,
      );
    }
    return false;
  }

  return {
    /** Count one call, or false when the day's or the hour's are used. */
    admit() {
      const { day, hour } = counters();
      if (hour.used(KEYLESS) >= hourlyCap) return refuse('hour');
      if (!day.spend(KEYLESS, dailyCap)) return refuse('day');
      // Another server may take the hour's last call meanwhile; the day then
      // counts one call too many, which errs on the safe side.
      if (!hour.spend(KEYLESS, hourlyCap)) return refuse('hour');
      return true;
    },
    /** Count in `dir`'s files from now on, with every server on the machine. */
    persistUsage(dir) {
      if (dir === folder) return;
      folder = dir;
      counts = null;
    },
    /** Calls counted today and this hour, by every server together. */
    used() {
      const { day, hour } = counters();
      return { day: day.used(KEYLESS), hour: hour.used(KEYLESS) };
    },
  };
}

let sharedGate = createOpenMeteoGate();

/** Swedish fork: the process-wide gate every Open-Meteo call goes through. */
export function sharedOpenMeteoGate() {
  return sharedGate;
}

/** Replace the process-wide gate (tests, embedders with their own counts). */
export function setSharedOpenMeteoGate(gate) {
  sharedGate = gate || createOpenMeteoGate();
  return sharedGate;
}

/** Answers kept per ~1 km cell for exact points: `{weather, at}`. */
const keptAnswers = new Map();
const pointCell = ({ latitude, longitude }) =>
  `${latitude.toFixed(2)},${longitude.toFixed(2)}`;

/**
 * Open-Meteo's current conditions at `point`, or null when they cannot be
 * had. Swedish fork: a call over the machine's allowance is not sent (null,
 * which the routes answer as unavailable), and with `exactPoint` an answer
 * serves the points of its ~0.01° cell for OPEN_METEO_POINT_TTL_MS; it
 * carries no coordinates, so a later reader is told only its own point.
 * @param {{latitude: number, longitude: number}} point
 * @param {{exactPoint?: boolean}} [options]
 */
async function fetchRegionalWeather(point, { exactPoint = false } = {}) {
  const cell = exactPoint ? pointCell(point) : null;
  const kept = cell ? keptAnswers.get(cell) : null;
  if (kept && Date.now() - kept.at < OPEN_METEO_POINT_TTL_MS)
    return kept.weather;
  if (!sharedGate.admit()) return null;
  const params = new URLSearchParams({
    latitude: point.latitude.toFixed(5),
    longitude: point.longitude.toFixed(5),
    current:
      'temperature_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,visibility',
    // The spot's own time zone, so Context can show local time there.
    timezone: 'auto',
  });
  try {
    const payload = await fetchRegionalJson(
      `https://api.open-meteo.com/v1/forecast?${params}`,
      {
        maxBytes: WEATHER_EFFECTS_MAX_RESPONSE_BYTES,
      },
    );
    const normalized = normalizeRegionalWeather(payload);
    const weather = normalized && { ...normalized, source: 'open-meteo' };
    if (cell && weather) {
      keptAnswers.delete(cell);
      keptAnswers.set(cell, { weather, at: Date.now() });
      if (keptAnswers.size > OPEN_METEO_POINT_CACHE_MAX)
        keptAnswers.delete(keptAnswers.keys().next().value);
    }
    return weather;
  } catch {
    return null;
  }
}

export { fetchRegionalWeather };

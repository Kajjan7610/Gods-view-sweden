import {
  TRANSIT_DETECT_MAX_ALTITUDE_M,
  isRawId,
  riderRoute,
  transitDetectionClass,
  transitDetectionId,
  transitDetectionMetric,
  transitModeWord,
} from './policy.js';
import { canvasOf, findCamera } from '../../render/rendererOf.js';
import { cssMetersPerPixel, iconDrawnPx } from '../../data/iconTrueSize.js';
import {
  TRANSIT_ENABLED_FEEDS,
  getRegisteredTransitFeed,
  transitRouteLabel,
} from '../../data/transitFeeds.js';
import { transitModeTier } from '../../data/transitPresetStyle.js';
import { displayMotion } from '../../data/transitMovement.js';
import {
  ACTIVATION_ENTER_ALTITUDE_M,
  FEED_STALE_AFTER_MS,
  aggregateTransitFeedHealth,
  vehicleReportTimeMs,
} from '../../data/transitPolicy.js';
import { getLocale, t } from '../../i18n/index.js';

/** The display's motion word as a record field for the Context card. */
const MOTION_FIELD = Object.freeze({
  'EN ROUTE': 'moving',
  STOPPED: 'stopped',
  WAITING: 'waiting',
  'NO FIX': 'no-fix',
});

/** Regions, not feeds: one region can carry several feeds (Rio has two). */
const TRANSIT_REGION_COUNT = new Set(
  TRANSIT_ENABLED_FEEDS.map((feed) => feed.region),
).size;

/**
 * The registry entry behind a vehicle. Live feeds answer first so a feed the
 * session disabled stops supplying vocabulary; the registry is the fallback,
 * because a vehicle can outlive the poll that brought it.
 * @param {object} state Layer state.
 * @param {object} entry Vehicle entry.
 * @returns {object|null}
 */
function feedForEntry(state, entry) {
  const id = entry?.feedId;
  if (!id) return null;
  return state._activeFeeds.get(id) || getRegisteredTransitFeed(id) || null;
}

/**
 * Swedish fork: the detection label's words (policy.js, "transit label") in
 * the reader's language, each looked up once per language and then reused.
 * The label refresh asks for two words for every labelled vehicle up to four
 * times a second; a catalog lookup each time doubled its cost at a few
 * thousand vehicles. A new language starts the table over.
 * @param {(text: string, values?: object) => string} translate
 * @returns {(text: string, values?: object) => string}
 */
function labelWords(translate) {
  let locale = null;
  let words = new Map();
  return (text, values) => {
    const current = getLocale();
    if (current !== locale) {
      locale = current;
      words = new Map();
    }
    let word = words.get(text);
    if (word === undefined) {
      word = translate(text, values);
      words.set(text, word);
    }
    return word;
  };
}

/** Swedish fork: the most phrases a cache keeps before it starts over. */
const PHRASES_MAX = 5_000;

/**
 * Swedish fork: the longest line name that heads a card ("Route
 * CR-Fitchburg"); a longer one ("Tunnelbanans gröna linje") is the card's
 * route only.
 */
const LINE_TITLE_MAX_CHARS = 16;

/**
 * Swedish fork: a run or trip id ("511-2026-12-02", "78-08"), digits joined
 * by dashes, which names no vehicle a rider sees.
 */
const TRIP_LIKE = /^\d+(?:-\d+)+$/;

/**
 * Swedish fork: whether a label or id can name the vehicle in Context: not a
 * raw id (isRawId) and not a run or trip id.
 * @param {*} text
 * @returns {boolean}
 */
function namesVehicle(text) {
  return !isRawId(text) && !TRIP_LIKE.test(String(text).trim());
}

/**
 * Swedish fork: a phrase about a vehicle as Context shows it ("Route 11",
 * "Vehicle 4057", as the map card says them), looked up once per value and
 * language: Context reads every vehicle's record, a few thousand at a time.
 * Past `PHRASES_MAX` values it starts over, so it never grows with every
 * vehicle a long session has seen.
 * @param {(value: string) => string} say The phrase for a value.
 * @returns {(value: string) => string}
 */
function phrases(say) {
  let locale = null;
  let said = new Map();
  return (value) => {
    const current = getLocale();
    if (current !== locale) {
      locale = current;
      said = new Map();
    }
    let phrase = said.get(value);
    if (phrase === undefined) {
      phrase = say(value);
      if (said.size >= PHRASES_MAX) said = new Map();
      said.set(value, phrase);
    }
    return phrase;
  };
}

/**
 * The layer row's answer to "what is on screen and is it honest?".
 * @param {object} context
 * @param {(text: string, values?: object) => string} [context.translate]
 *   Swedish fork: what the label words are looked up with; the catalog's t.
 * @returns {object}
 */
export function createQueries({ state, parts, translate = t }) {
  const empty = [];
  const defaults = {};
  const labelT = labelWords(translate);
  const routeTitle = phrases((route) => translate('Route {route}', { route }));
  const vehicleLine = phrases((vehicle) =>
    translate('Vehicle {vehicle}', { vehicle }),
  );
  // Swedish fork: the mode in words ("Bus"), the title of a vehicle with no
  // line and no name of its own.
  const modeTitle = phrases((mode) => translate(transitModeWord(mode)));
  let requestedMax = Infinity,
    requestedSeed = 0;
  /**
   * A stable 32-bit hash of a vehicle key, mixed with the caller's seed.
   *
   * Ranking by a hash of the key preserves every other vehicle's standing
   * when one is removed.
   *
   * @param {string} key
   * @param {number} seed
   * @returns {number} Unsigned 32-bit.
   */
  function selectionRank(key, seed) {
    // FNV-1a, seeded. Cheap, no allocation, and well spread for short ids.
    let hash = (2166136261 ^ seed) >>> 0;
    for (let i = 0; i < key.length; i += 1) {
      hash ^= key.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash >>> 0;
  }

  /**
   * The vehicles the detection overlay may box and label this frame.
   *
   * Detection PULLS this on every paint, not only on label solves, so it must
   * not be a fleet scan: the answer is CACHED and rebuilt only when something
   * that could change it has happened — a poll, a visibility sweep, a
   * removal, a selection — which the rest of the layer signals by bumping
   * `state._detectRevision`. Between those, every paint gets the same array
   * back. Positions inside it are the markers' own Cartesians, which the frame
   * pass writes in place, so they are live without a copy; only the motion
   * word is re-read per paint, and only for the entries actually handed over.
   *
   * Apply visibility before sampling so a visible vehicle is never lost to a
   * sample of the whole fleet. Select among visible vehicles by hash so the
   * labelled set stays stable as vehicles come and go. The selected vehicle
   * is handed over with `skipLabel` — it has its own fuller card.
   *
   * @param {{maxCount?: number, seed?: number}} [options]
   * @returns {Array<object>}
   */
  function collectDetectableVehicles(options = defaults) {
    if (!state._enabled || !state._markersShown) return empty;
    if (state._vehicles.size === 0) return empty;
    const maxCount = Number.isFinite(options.maxCount)
      ? Math.max(1, Math.floor(options.maxCount))
      : Infinity;
    const seed = Number.isFinite(options.seed) ? Math.floor(options.seed) : 0;

    requestedMax = maxCount;
    requestedSeed = seed;
    if (!state._detectCache) refreshDetectCache();
    return state._detectCache?.contacts || empty;
  }
  function refreshDetectCache() {
    if (!state._enabled) return;
    const cache = state._detectCache;
    const now = Date.now();
    const maxCount = requestedMax,
      seed = requestedSeed;
    if (now - state._detectBuiltAt < 250) return;
    state._detectBuiltAt = now;
    if (
      cache &&
      cache.revision === state._detectRevision &&
      cache.maxCount === maxCount &&
      cache.seed === seed
    ) {
      // Swedish fork: the label's words in the reader's language (labelT).
      for (const contact of cache.contacts)
        contact.metric = transitDetectionMetric(
          contact._entry,
          contact._entry.mode,
          now,
          feedForEntry(state, contact._entry),
          labelT,
        );
      return;
    }
    if (cache)
      for (const contact of cache.contacts) contact._entry.detectContact = null;
    const camera = state._viewer ? findCamera(state._viewer) : null;
    const camPose = camera?.pose?.() ?? null;
    const camHeightM = camPose?.height;
    const pipOnly =
      Number.isFinite(camHeightM) && camHeightM > TRANSIT_DETECT_MAX_ALTITUDE_M;
    const viewportHeight = Number(canvasOf(state._viewer)?.clientHeight) || 0;
    const visible = [];
    for (const entry of state._visible) {
      const marker = entry.marker;
      // A vehicle drawn as its 3D model is present though its marker is hidden.
      if (!marker?.position) continue;
      if (marker.show === false && entry.modelOwnsVisual !== true) continue;
      visible.push(entry);
    }
    let chosen = visible;
    if (visible.length > maxCount) {
      // Take the lowest-ranked keys. Removing an unselected vehicle cannot
      // change this set at all, and removing a selected one promotes exactly
      // one replacement instead of reshuffling everybody.
      chosen = visible
        .map((entry) => ({ entry, rank: selectionRank(entry.key, seed) }))
        .sort((a, b) => a.rank - b.rank || (a.entry.key < b.entry.key ? -1 : 1))
        .slice(0, maxCount)
        .map((scored) => scored.entry);
    }
    const contacts = [];
    // Swedish fork: the class field's mode word follows the language too.
    const locale = getLocale();
    for (const entry of chosen) {
      // Route and operator text change with the record and the mode, both of
      // which arrive on polls — the same events that rebuild this list.
      if (!entry.labelId || entry.labelRecord !== entry.record) {
        entry.labelId = transitDetectionId(
          entry.record,
          feedForEntry(state, entry),
        );
        entry.labelRecord = entry.record;
      }
      if (
        !entry.labelClass ||
        entry.labelMode !== entry.mode ||
        entry.labelLocale !== locale
      ) {
        entry.labelClass = transitDetectionClass(
          entry.mode,
          feedForEntry(state, entry),
          labelT,
        );
        entry.labelMode = entry.mode;
        entry.labelLocale = locale;
      }
      const isSelected = entry.key === state._selectedKey;
      // The box hugs the sprite as drawn: its icon size, grown to the
      // vehicle's true size up close (#1993, #2026).
      let drawnW = entry.marker.width;
      let drawnH = entry.marker.height;
      const trueSizeM = entry.marker.trueSizeM;
      if (
        trueSizeM > 0 &&
        camPose &&
        viewportHeight > 0 &&
        entry.marker.position
      ) {
        const mpp = cssMetersPerPixel(
          camPose,
          entry.marker.position,
          viewportHeight,
        );
        if (mpp > 0) {
          drawnW = iconDrawnPx(drawnW, trueSizeM, mpp);
          drawnH = iconDrawnPx(drawnH, trueSizeM, mpp);
        }
      }
      const contact = {
        position: entry.marker.position,
        bracketHalfWidth: Math.max(6, Math.ceil(drawnW / 2) + 2),
        bracketHalfHeight: Math.max(6, Math.ceil(drawnH / 2) + 2),
        sourceId: entry.key,
        id: entry.labelId,
        type: 'VEH',
        klass: entry.labelClass,
        metric: transitDetectionMetric(
          entry,
          entry.mode,
          now,
          feedForEntry(state, entry),
          labelT,
        ),
        // The bracket carries the mode colour in every preset: the detection
        // canvas sits above the post-FX chain, where the sprites' own colour
        // is lost under NVG and FLIR. Keyless too — the feeds are keyless.
        tier: transitModeTier(entry.mode),
        headingDeg: Number.isFinite(entry.courseDeg)
          ? entry.courseDeg
          : Number.isFinite(entry.record?.bearing)
            ? entry.record.bearing
            : Number.NaN,
        pipLod: pipOnly && !isSelected,
        skipLabel: isSelected,
        _entry: entry,
      };
      entry.detectContact = contact;
      contacts.push(contact);
    }
    state._detectCache = {
      revision: state._detectRevision,
      maxCount,
      seed,
      contacts,
    };
    return contacts;
  }

  const methods = {
    /**
     * Detection contract: buses, trams and trains are contacts like any other.
     * @param {{maxCount?: number, seed?: number}} [options]
     * @returns {Array<object>}
     */
    getDetectableObjects(options = defaults) {
      return collectDetectableVehicles(options);
    },

    /**
     * Snapshot loaded transit vehicles (last reported fix) as plain JSON-safe records for the analyst
     * query engine. On demand only (once per spoken query); [] while the
     * layer is off.
     * @param {number} [maxCount=Infinity] Most records to return.
     * @returns {Array<Object>} {id, label, routeId, mode, lat, lon, speedMps, courseDeg, status, occupancy},
     *   plus `key` (the layer's own vehicle key, which a map click carries),
     *   `route`, `operator`, `region`, `observedMs` and `motion` (what the
     *   display shows: moving, stopped, waiting or no-fix) for the Context card.
     *   Swedish fork: also `title` (the line, in the reader's language, or
     *   null), under a line `description` (the vehicle, as the map card
     *   names it) and, for a Trafiklab, Trafikverket or Entur feed, `source`;
     *   `route` is null where it would be a raw id.
     */
    getAnalystRecords(maxCount = Infinity) {
      if (!state._enabled) return [];
      const now = Date.now();
      const num = (v) => (Number.isFinite(v) ? v : null);
      const result = [];
      for (const entry of state._vehicles.values()) {
        if (result.length >= maxCount) break;
        const record = entry.record || {};
        if (!Number.isFinite(record.lat) || !Number.isFinite(record.lon))
          continue;
        const feed = feedForEntry(state, entry);
        const reportedMs = vehicleReportTimeMs(record, entry.fetchedAt);
        // Swedish fork: a bare long number, a keyed id or a run or trip id
        // ("511-2026-12-02") is no fleet number; it never heads the card.
        const label = namesVehicle(record.label) ? record.label : null;
        const routeText =
          record.routeId && feed
            ? transitRouteLabel(feed, record.routeId)
            : record.routeId || null;
        // Swedish fork: a route that is a raw id names no line, neither as
        // the card's title nor as its route, save the short line a keyed id
        // ends in (riderRoute: "VYG:Line:R12" is the R12); the id stays in
        // `routeId`.
        const route = riderRoute(routeText);
        // Swedish fork: the line a rider knows heads the card, as on the map
        // card; without one, the fleet number does, else the mode ("Bus"),
        // never the operator, which the source line names already. Under the
        // line or the mode, the card's paragraph names the vehicle as the map
        // card does. Trafikverket names its trains itself ("Tåg 2861"), and
        // their ids carry the date: its name stays the title, with no
        // paragraph. A long line name is the card's route, not its title.
        const line =
          route &&
          route.length <= LINE_TITLE_MAX_CHARS &&
          feed?.id !== 'trafikverket-trains'
            ? route
            : null;
        // A name Context would head the card with: the fleet number, or an
        // id that is more than a short number (Context gives the operator
        // for those).
        const ownName =
          label ||
          (namesVehicle(record.id) && !/^\d+$/.test(String(record.id).trim())
            ? record.id
            : null);
        const title = line
          ? routeTitle(line)
          : ownName
            ? null
            : feed?.modeWords?.[entry.mode]?.word ||
              modeTitle(entry.mode || 'unknown');
        const vehicle = (namesVehicle(record.id) ? record.id : null) || label;
        result.push({
          id: label || record.id || entry.key,
          title,
          ...(title && vehicle
            ? {
                description: `${vehicleLine(vehicle)}${label && label !== vehicle ? ` · ${label}` : ''}`,
              }
            : {}),
          label,
          routeId: record.routeId || null,
          mode: entry.mode || null,
          routeType: entry.routeType ?? null,
          lat: record.lat,
          lon: record.lon,
          speedMps: num(record.speedMps),
          courseDeg: num(entry.courseDeg ?? record.bearing),
          status: record.status || null,
          occupancy: record.occupancy || null,
          key: entry.key,
          route,
          operator: feed?.name || null,
          // Swedish fork: Context's source line credits Trafiklab and the
          // operator, Trafikverket for its trains or Entur for Norway's
          // feed, not the feed format ("GTFS-RT").
          // i18n-ignore: source and operator names
          ...(feed?.id?.startsWith('trafiklab-')
            ? { source: `Trafiklab · ${feed.name}` }
            : feed?.id === 'trafikverket-trains'
              ? { source: 'Trafikverket' }
              : feed?.id?.startsWith('entur-')
                ? { source: 'Entur' }
                : {}),
          // Swedish fork: `region`, not `place`, which Context reads as the
          // card's heading ("Stockholm, Sweden"); an unnamed vehicle goes by
          // its operator instead (entityContext.js, recordTitle).
          region: feed?.region || null,
          observedMs: Number.isFinite(reportedMs) ? reportedMs : null,
          motion: MOTION_FIELD[displayMotion(entry, now).word] || null,
        });
      }
      return result;
    },

    getStats() {
      const active = [...state._activeFeeds.values()];
      const statuses = active.map((feed) =>
        parts.ingestion.feedStatus(feed.id),
      );
      const now = Date.now();
      const health = aggregateTransitFeedHealth(statuses, now);
      const count = state._vehicles.size;
      if (state._enabled && active.length === 0) {
        // English: the analyst's empty note and the row's prompt, both shown
        // through translateStatusMessage (ui/statusText.js).
        const note = state._altitudeGateOpen
          ? `No feed here yet · ${TRANSIT_REGION_COUNT} regions available`
          : `Fly below ${Math.round(ACTIVATION_ENTER_ALTITUDE_M / 1000).toLocaleString('en-US')} km to a covered region`;
        return {
          count: 0,
          lastUpdate: state._lastUpdate,
          error: null,
          source: 'GTFS-RT',
          status: 'zoom-in',
          statusMessage: note,
          coverage: note,
        };
      }
      // Age is shown by the same rule the row state uses, so the text and the
      // chip can never disagree about which feed has gone quiet.
      const coverage = active
        .map((feed) => {
          const status = parts.ingestion.feedStatus(feed.id);
          const quiet =
            status.stale === true ||
            (Number.isFinite(status.upstreamAt) &&
              now - status.upstreamAt > FEED_STALE_AFTER_MS);
          const aged =
            quiet && Number.isFinite(status.upstreamAt)
              ? ` (${Math.round((now - status.upstreamAt) / 1000)}s old)`
              : '';
          return `${feed.name} ${status.count}${aged}`;
        })
        .join(' · ');
      return {
        count,
        lastUpdate: state._lastUpdate,
        error: count === 0 ? health.error : null,
        ...(count === 0 && Number.isFinite(health.retryInSec)
          ? { retryInSec: health.retryInSec }
          : {}),
        degraded: count > 0 && health.degraded,
        loading: health.loading && count === 0,
        loadingLabel:
          // i18n-ignore: English data, translated on display (ui/statusText.js)
          health.loading && count === 0
            ? `Loading ${active.map((feed) => feed.name).join(', ')}`
            : undefined,
        stale: health.stale,
        source: 'GTFS-RT',
        coverage,
        feeds: active.map((feed) => feed.id),
      };
    },
  };

  return { methods, refreshDetectCache };
}

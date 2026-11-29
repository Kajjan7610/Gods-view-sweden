import { normalizePhotonFeature, photonSearchUrl } from '../keylessGeocoder.js';
// Swedish fork: the narrow check the original's removed one is replaced with.
import { mayBePrivateLine } from './privateLine.js';
import {
  requestWithDeadline,
  waitForSignal,
} from '../sources/requestDeadline.js';

const MAX_QUERY_CHARS = 200;
const CJK =
  /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u;

/** Han, Hangul or Kana text, whose place names are often two characters. */
export const isCjk = (text) => CJK.test(String(text || ''));
/** The fewest characters a place name is looked up from. */
export const minPlaceChars = (text) => (isCjk(text) ? 2 : 3);

/**
 * The most words a line sent for place suggestions may have: as many as the
 * Omnibar reads as a place's name (ten with a number, as an address has).
 */
const suggestMaxWords = (text) => (/\d/.test(text) ? 10 : 8);

const MIN_GAP_MS = 500;
const TIMEOUT_MS = 6000;
const PAUSE_AFTER_REFUSAL_MS = 60_000;
const CACHE_LIMIT = 200;

/**
 * The interface languages Photon is asked to answer in, as the original asks
 * (en, de, fr, it). Other interfaces send no `lang`, as the original does, and
 * Photon goes by the browser's Accept-Language; Swedish is the fork's own
 * (photonLanguage).
 */
const PHOTON_LANGUAGES = Object.freeze(['en', 'de', 'fr', 'it']);
/**
 * Swedish fork: where a Swedish interface asks for the places' own names
 * (`lang=default`): a view over the Nordic countries. Elsewhere, or without a
 * view, it asks for English names. Without `lang` Photon went by the
 * browser's languages, and a Swedish interface in a browser that also lists
 * English got English everywhere ("GLADSAXE MUNICIPALITY").
 */
const NORDIC = Object.freeze({ south: 54, north: 71.5, west: 4, east: 32 });
/**
 * Swedish fork: a letter of another script than the Latin one ("Санкт-
 * Петербург" in the box's east): a `default` answer with one is asked once
 * more in English.
 */
const OTHER_SCRIPT = /(?!\p{Script=Latin})\p{L}/u;
/**
 * Swedish fork: the highest camera whose view leans the suggestions (m).
 * From higher, half the globe shows and its middle says nothing about what
 * is meant.
 */
const MAX_BIAS_HEIGHT_M = 4_000_000;
/**
 * Swedish fork: the widest and narrowest lean (Photon's `zoom`, a web map's
 * zoom level). Above 10 it would reach only the next few streets, too little
 * for a place a town away, such as Arlanda seen from Stockholm's streets.
 */
const MIN_BIAS_ZOOM = 4;
const MAX_BIAS_ZOOM = 10;

/**
 * Swedish fork: Photon's location bias for a view: the point it looks at,
 * rounded to a tenth of a degree (about 11 km), and the web map zoom that
 * shows about as much ground, meant to bring places in and around the view
 * first. Only the view is sent, never the person's own location.
 * @param {?{lat: number, lon: number, heightM: number}} near The view's
 *   middle and the camera's height (m).
 * @returns {?{lat: string, lon: string, zoom: string}} Null without a view,
 *   or from a camera higher than MAX_BIAS_HEIGHT_M.
 */
export function photonBias(near) {
  const lat = Number(near?.lat);
  const lon = Number(near?.lon);
  const height = Number(near?.heightM);
  if (
    ![lat, lon, height].every(Number.isFinite) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180 ||
    height <= 0 ||
    height > MAX_BIAS_HEIGHT_M
  )
    return null;
  // A 60° view sees about 1.155 × its height across; a 1,000 px wide web
  // map at zoom z about 156,543 km × cos(latitude) / 2^z.
  const zoom = Math.round(
    Math.log2(
      (156_543_034 * Math.cos((lat * Math.PI) / 180)) / (1.155 * height),
    ),
  );
  const tenth = (value) => (Math.round(value * 10) / 10).toFixed(1);
  return {
    lat: tenth(lat),
    lon: tenth(lon),
    zoom: String(Math.min(MAX_BIAS_ZOOM, Math.max(MIN_BIAS_ZOOM, zoom))),
  };
}

/**
 * Swedish fork: the `lang` Photon is asked with, or null for none. A Swedish
 * interface asks for the places' own names over the Nordic countries and
 * for English names elsewhere or without a view; the others as the original
 * does.
 * @param {string} language The interface's two-letter language.
 * @param {?{lat: string, lon: string}} bias photonBias's.
 * @returns {?string}
 */
export function photonLanguage(language, bias) {
  if (language !== 'sv')
    return PHOTON_LANGUAGES.includes(language) ? language : null;
  const lat = Number(bias?.lat);
  const lon = Number(bias?.lon);
  return lat >= NORDIC.south &&
    lat <= NORDIC.north &&
    lon >= NORDIC.west &&
    lon <= NORDIC.east
    ? 'default'
    : 'en';
}

/** Swedish fork: whether a result shows a word of another script. */
const inOtherScript = (feature) => {
  const p = feature?.properties ?? {};
  return [p.name, p.city, p.state, p.country].some((value) =>
    OTHER_SCRIPT.test(String(value ?? '')),
  );
};

/**
 * The spacing, the pause and the cache, shared by every suggester in the tab:
 * a search box that is put up again starts from where the last one left off.
 */
const shared = {
  nextRequestAt: 0,
  pausedUntil: 0,
  cache: new Map(),
  /** Requests on their way, by cache key: the same text asked again waits. */
  pending: new Map(),
};

/** Forget the shared spacing, pause and cache (tests). */
export function resetPlaceSuggestions() {
  shared.nextRequestAt = 0;
  shared.pausedUntil = 0;
  shared.cache.clear();
  shared.pending.clear();
}

/**
 * Countries that write a house's number before its street ("10 Downing
 * Street", "12 rue de Rivoli"); elsewhere it follows ("Hauptstraße 12").
 */
const NUMBER_FIRST = new Set([
  'US',
  'CA',
  'GB',
  'IE',
  'AU',
  'NZ',
  'FR',
  'LU',
  'MC',
  'ZA',
  'IN',
  'PH',
  'SG',
  'MY',
  'HK',
  'TH',
  'LK',
  'NG',
  'GH',
  'KE',
  'JM',
  'TT',
]);

/** A house's number and street as its country writes them, or ''. */
export function houseAddress({ houseNumber, street, countryCode }) {
  if (!houseNumber || !street) return '';
  return NUMBER_FIRST.has(String(countryCode || 'US').toUpperCase())
    ? `${houseNumber} ${street}`
    : `${street} ${houseNumber}`;
}

/** List Photon candidates while typing. The submitted search owns navigation. */
export function createPlaceSuggester({
  endpoint,
  fetchImpl = (...args) => globalThis.fetch(...args),
  limit = 4,
  // Swedish fork: the interface's language (a seam for tests).
  uiLanguage = () => globalThis.document?.documentElement?.lang,
} = {}) {
  const enabled = endpoint === undefined || Boolean(endpoint);
  const { cache } = shared;

  return {
    enabled,
    /**
     * @param {string} query
     * @param {{signal?: AbortSignal, near?: ?{lat: number, lon: number,
     *   heightM: number}}} [options] Swedish fork: `near` is the view's
     *   middle and height, for Photon's location bias (photonBias).
     */
    async suggest(query, { signal, near = null } = {}) {
      signal?.throwIfAborted();
      const text = String(query ?? '')
        .trim()
        .slice(0, MAX_QUERY_CHARS);
      // A line longer than a place's name is never sent: a pasted sentence
      // or phrase is no place.
      // Swedish fork: nor one that may hold an e-mail address, a personal
      // number, a long number or a key (privateLine.js).
      if (
        !enabled ||
        text.length < minPlaceChars(text) ||
        text.split(/\s+/).length > suggestMaxWords(text) ||
        mayBePrivateLine(text)
      )
        return [];
      const language = (uiLanguage() || 'en').slice(0, 2).toLowerCase();
      // Swedish fork: Photon's language and the view's bias are part of
      // what is asked, so each answer is kept apart.
      const bias = photonBias(near);
      const lang = photonLanguage(language, bias);
      const where = bias ? `${bias.lat},${bias.lon},${bias.zoom}` : '';
      const keyFor = (asked) =>
        `${endpoint ?? ''}|${limit}|${asked ?? `ui:${language}`}|${where}|${text.toLowerCase()}`;
      const key = keyFor(lang);
      if (cache.has(key)) return cache.get(key);

      // The same text already on its way is that request's answer, unless
      // its caller cancels it: then this one asks for itself.
      const inFlight = shared.pending.get(key);
      if (inFlight)
        try {
          return await waitForSignal(inFlight, signal);
        } catch {
          signal?.throwIfAborted();
        }
      /**
       * Wait once for the tab's spacing. Callers check it again on waking and,
       * with nothing awaited in between, take their turn (request).
       */
      const pauseForTurn = async () => {
        let timer;
        const pause = new Promise((resolve) => {
          timer = setTimeout(resolve, shared.nextRequestAt - Date.now());
        });
        try {
          await waitForSignal(pause, signal);
        } finally {
          clearTimeout(timer);
        }
      };
      /** One request to Photon: its features, or a throw when it fails. */
      const request = (asked) => {
        const url = new URL(photonSearchUrl(text, { endpoint, limit }));
        // Swedish fork: the language, when there is one, and the view's bias.
        if (asked) url.searchParams.set('lang', asked);
        if (bias) {
          url.searchParams.set('lat', bias.lat);
          url.searchParams.set('lon', bias.lon);
          url.searchParams.set('zoom', bias.zoom);
        }
        shared.nextRequestAt = Date.now() + MIN_GAP_MS;
        return requestWithDeadline(
          async (requestSignal) => {
            const response = await fetchImpl(url, { signal: requestSignal });
            requestSignal.throwIfAborted();
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            return data?.features;
          },
          { signal, timeoutMs: TIMEOUT_MS },
        );
      };
      const refused = () => {
        signal?.throwIfAborted();
        // A refusal, a timeout or a failed request (a refusal sent without
        // CORS headers arrives as one) all hold suggestions off a while.
        shared.pausedUntil = Date.now() + PAUSE_AFTER_REFUSAL_MS;
      };
      const placesOf = (features) => {
        const seen = new Set();
        const places = [];
        for (const feature of features) {
          const normalized = normalizePhotonFeature(feature);
          if (!normalized) continue;
          const {
            city,
            state,
            country,
            countrycode: countryCode,
            osm_value: osmType,
            type,
            street,
            housenumber: houseNumber,
            locality,
            district,
          } = feature.properties ?? {};
          // A house has no name of its own: its street (or, without one, its
          // locality) and number are its name, written in the country's own
          // order, so two houses on one street stay two places.
          const address = houseAddress({
            houseNumber,
            street: street || locality || district || city,
            countryCode,
          });
          const name = normalized.name || address || city || state || country;
          if (!name) continue;
          const detail = [...new Set([city, state, country])]
            .filter((part) => part && part !== name)
            .join(', ');
          const id = `${name}|${detail}`;
          if (seen.has(id)) continue;
          seen.add(id);
          const { southwest, northeast } = normalized.viewport ?? {};
          places.push({
            name,
            detail,
            latitude: normalized.lat,
            longitude: normalized.lng,
            type: (osmType === 'administrative' ? type : osmType || type) || '',
            // The kind the camera frames it by (geocodeNavigationMode).
            types: normalized.types,
            state: state || null,
            country: country || null,
            countryCode: /^[a-z]{2}$/i.test(countryCode ?? '')
              ? countryCode.toUpperCase()
              : null,
            extent: southwest
              ? [southwest.lng, northeast.lat, northeast.lng, southwest.lat]
              : null,
          });
          if (places.length >= limit) break;
        }
        return places;
      };
      const remember = (cacheKey, places) => {
        cache.set(cacheKey, places);
        if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
        return places;
      };
      const ask = async () => {
        // Concurrent callers recheck the gap after waking before sending.
        while (shared.nextRequestAt > Date.now()) await pauseForTurn();
        signal?.throwIfAborted();
        // The same text asked again while this one waited is answered now.
        if (cache.has(key)) return cache.get(key);
        if (Date.now() < shared.pausedUntil) return [];
        let features;
        try {
          features = await request(lang);
        } catch {
          refused();
          return [];
        }
        signal?.throwIfAborted();
        if (!Array.isArray(features)) return [];
        // Swedish fork: an answer in the places' own names that shows another
        // script is asked once more in English, and that answer is kept for
        // both, so neither is asked again.
        if (lang === 'default' && features.some(inOtherScript)) {
          const englishKey = keyFor('en');
          if (cache.has(englishKey))
            return remember(key, cache.get(englishKey));
          while (shared.nextRequestAt > Date.now()) await pauseForTurn();
          signal?.throwIfAborted();
          if (Date.now() >= shared.pausedUntil) {
            let english;
            try {
              english = await request('en');
            } catch {
              refused();
              // The own names now; English is asked for again after the pause.
              return placesOf(features);
            }
            signal?.throwIfAborted();
            if (Array.isArray(english))
              return remember(key, remember(englishKey, placesOf(english)));
          }
          return placesOf(features);
        }
        return remember(key, placesOf(features));
      };
      const asking = ask();
      shared.pending.set(key, asking);
      try {
        return await asking;
      } finally {
        if (shared.pending.get(key) === asking) shared.pending.delete(key);
      }
    },
  };
}

/**
 * The cities that lie in a region: inside its extent (`[west, north, east,
 * south]`, as Photon gives it) and, when the region names a country by its
 * ISO code, in that country. Without either there is nothing to tell a
 * region's cities from its neighbours', so none are listed.
 * @param {Array<{latitude: number, longitude: number, country?: string}>} cities
 *   Bundled cities, `country` an ISO 3166-1 code.
 * @param {{extent?: ?Array<number>, countryCode?: ?string}} region
 */
export function citiesInRegion(cities, { extent, countryCode } = {}) {
  const box = Array.isArray(extent) && extent.length === 4 ? extent : null;
  if (!box && !countryCode) return [];
  return cities.filter(
    (city) =>
      (!countryCode || city.country === countryCode) &&
      (!box || inExtent(box, city)),
  );
}

/**
 * Whether a place lies in an extent `[west, north, east, south]`. An extent
 * across the antimeridian (west east of east) runs from west round to east.
 * @param {Array<number>} extent
 * @param {{latitude: number, longitude: number}} place
 */
export function inExtent([west, north, east, south], place) {
  const lon = place.longitude;
  const inLongitude =
    west <= east ? lon >= west && lon <= east : lon >= west || lon <= east;
  return place.latitude <= north && place.latitude >= south && inLongitude;
}

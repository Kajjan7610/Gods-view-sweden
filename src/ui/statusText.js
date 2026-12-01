/**
 * Layer status texts in the UI language.
 *
 * Layers report errors, loading labels and status notes as English data
 * (stats, analyst records, what the model receives); the Layers panel, the
 * loading chip, layer cards and the voice card show them translated through
 * here, by their shape.
 *
 * Pure: imports only i18n and layer names, no DOM.
 * @module ui/statusText
 */
import { sourceLabel } from './layerNames.js';
import {
  formatDate,
  formatNumber,
  msg,
  t,
  tn,
  translateKnown,
} from '../i18n/index.js';

const STATUS_SEPARATOR = ' · ';

/** A pause's end as local time, with the weekday when it is not today. */
function untilText(untilMs, nowMs = Date.now()) {
  const sameDay =
    new Date(untilMs).toDateString() === new Date(nowMs).toDateString();
  return formatDate(untilMs, {
    ...(sameDay ? {} : { weekday: 'short' }),
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Live-source failures arrive as English data (src/sources/live/contract.js,
// standalone.js, flights and military ingestion), some with a source name or a
// number in them; the row shows them in the UI language. Keep these in step
// with the producers. Anything else shows its catalog entry, or as it came.
const FEED_ERRORS = new Set([
  msg('OpenSky OAuth client missing/invalid'),
  msg('OpenSky OAuth rejected credentials'),
  msg('OpenSky username/password rejected'),
  msg('OpenSky auth missing'),
  msg('OpenSky auth required'),
  msg('OpenSky auth invalid'),
  msg('OpenSky auth failed'),
]);
/**
 * Swedish fork: the names in the layers' "<name> unavailable (HTTP n)"
 * errors (their source.js), by layer folder. Keep these in step with the
 * producers; another name shows its catalog entry, or as it came.
 */
const UNAVAILABLE_NAMES = new Set([
  msg('Aurora forecast'), // aurora
  msg('Store data'), // companyStores
  msg('Election data'), // electionDistricts
  msg('Electricity prices'), // electricity
  msg('Fire station data'), // fireStations
  msg('Frost depth'), // frostDepth
  msg('Radiation data'), // gammaRadiation
  msg('Remains'), // heritageRemains
  msg('Protected buildings'),
  msg('World Heritage'),
  msg('Historical aerial photos'), // historicalOrtho
  msg('Hospital data'), // hospitals
  msg('Lightning data'), // lightningStrikes
  msg('Boundary data'), // municipalities
  msg('Trails'), // outdoorTrails
  msg('Polisen events'), // policeEvents
  msg('Police station data'), // policeStations
  msg('Population grid'), // populationGrid
  msg('Power grid'), // powerGrid
  msg('Power day'),
  msg('Power week'),
  msg('Protected nature'), // protectedNature
  msg('Rest areas'), // restAreas
  msg('River flow'), // riverFlow
  msg('Trafikverket feed'), // roadConditions, roadWeather
  msg('Ferry data'), // roadFerries
  msg('Queue data'), // roadQueues
  msg('Sea weather'), // seaWeather
  msg('Shelter data'), // shelters
  msg('SMHI warnings'), // smhiWarnings
  msg('SMHI weather'), // smhiWeather
  msg('Speed camera data'), // speedCameras
  msg('SR traffic messages'), // srTraffic
  msg('Transit disruptions'), // transitAlerts
  msg('Wind turbines'), // windTurbines
  // Upstream's layers with the same shape.
  msg('GhostMaps catalog'), // ghostMaps
  msg('GhostMaps file'),
  msg('Shipwrecks'), // shipwrecks
  msg('OpenFreeMap tiles'), // traffic
  msg('TomTom flow'),
]);

const FEED_ERROR_PATTERNS = [
  // Street Level provider errors (providers/{kartaview,panoramax}/source.js),
  // ahead of the generic "<source> HTTP <status>".
  [
    /^KartaView answered HTTP (\d+)$/,
    ([, status]) => t('KartaView answered HTTP {status}', { status }),
  ],
  [
    /^Panoramax answered HTTP (\d+)$/,
    ([, status]) => t('Panoramax answered HTTP {status}', { status }),
  ],
  [
    /^KartaView refused the request \(code (-?\d+)\)$/,
    ([, code]) => t('KartaView refused the request (code {code})', { code }),
  ],
  // Weather imagery (weather/source.js, infraredImage.js) and vector tile
  // (sources/vectorTiles.js) failures carry their own wording; the generic
  // pattern below would take "Weather image" for a source name.
  [
    /^Weather (image )?HTTP (\d+)$/,
    ([, image, status]) =>
      image
        ? t('Weather image HTTP {status}', { status })
        : t('Weather HTTP {status}', { status }),
  ],
  [
    /^Vector tiles unavailable \(HTTP (\d+)\)$/,
    ([, status]) => t('Vector tiles unavailable (HTTP {status})', { status }),
  ],
  // Layer statuses with a number or a feed name in them: GNSS
  // (gnss/source.js), CelesTrak groups (satellites/ingestion.js) and transit
  // feeds (transit/ingestion.js).
  [
    /^GNSS feed unavailable \(HTTP (\d{3})\)$/,
    ([, status]) => t('GNSS feed unavailable (HTTP {status})', { status }),
  ],
  // Swedish fork: any other source's failure of this shape (see
  // UNAVAILABLE_NAMES), after the ones with a sentence of their own. The
  // name never spans a " · ", so a joined status line is still read part by
  // part.
  [
    /^((?:(?! · ).)+) unavailable \(HTTP (\d{3})\)$/,
    ([, what, status]) =>
      t('{what} unavailable (HTTP {status})', {
        what: UNAVAILABLE_NAMES.has(what) ? t(what) : translateKnown(what),
        status,
      }),
  ],
  [
    /^(\d+) CelesTrak groups? unavailable$/,
    ([, groups]) =>
      tn(
        Number(groups),
        '{count} CelesTrak group unavailable',
        '{count} CelesTrak groups unavailable',
        { count: formatNumber(Number(groups)) },
      ),
  ],
  // Swedish fork: groups the proxy no longer asks CelesTrak for, CelesTrak
  // having answered 404 (satellites/ingestion.js).
  [
    /^(\d+) CelesTrak groups? missing \(CelesTrak answered 404\)$/,
    ([, groups]) =>
      tn(
        Number(groups),
        '{count} CelesTrak group missing (CelesTrak answered 404)',
        '{count} CelesTrak groups missing (CelesTrak answered 404)',
        { count: formatNumber(Number(groups)) },
      ),
  ],
  // Swedish fork: the proxy not asking CelesTrak, by its usage policy
  // (satellites/ingestion.js); the end shows in local time.
  [
    /^CelesTrak paused until (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z) \(its usage policy\)$/,
    ([, until]) =>
      t('CelesTrak paused until {time} (its usage policy)', {
        time: untilText(Date.parse(until)),
      }),
  ],
  [
    /^(.+) feed unavailable$/,
    ([, feed]) => t('{feed} feed unavailable', { feed: translateKnown(feed) }),
  ],
  [
    /^Source snapshot (\d+) min old$/,
    ([, minutes]) => t('Source snapshot {minutes} min old', { minutes }),
  ],
  [
    /^(.+) rate limited \(anonymous\)$/,
    ([, source]) =>
      t('{source} rate limited (anonymous)', { source: sourceLabel(source) }),
  ],
  [
    /^(.+) rate limited$/,
    ([, source]) => t('{source} rate limited', { source: sourceLabel(source) }),
  ],
  [
    /^(.+) HTTP (\d{3})$/,
    ([, source, status]) =>
      t('{source} HTTP {status}', { source: sourceLabel(source), status }),
  ],
  [
    /^(.+) network error$/,
    ([, source]) =>
      t('{source} network error', { source: sourceLabel(source) }),
  ],
  [
    /^Malformed (.+) aircraft rows$/,
    ([, source]) =>
      t('Malformed {source} aircraft rows', { source: sourceLabel(source) }),
  ],
  [
    /^Malformed (.+) response$/,
    ([, source]) =>
      t('Malformed {source} response', { source: sourceLabel(source) }),
  ],
];

// Directions route failures (layers/directions/index.js), English data with
// the route proxy's refusal or an HTTP status in them. Ahead of the feed
// patterns, which would take "Routing failed: rate limited" for a source.
// The route proxy's refusal texts (server/providers/places/routes.js) show
// translated; any other text in {error} shows its catalog entry, or as given.
const ROUTING_REFUSALS = new Set([
  msg('rate limited'),
  msg('routing service is rate limited'),
  msg('route leg too long'),
  msg('route too long'),
  msg('routing busy — too many routes at once'),
  msg('route proxy error'),
]);
const routingRefusal = (text) =>
  ROUTING_REFUSALS.has(text) ? t(text) : translateKnown(text);
const ROUTING_ERROR_PATTERNS = [
  [
    /^Routing unavailable \(HTTP (\d+)\)$/,
    ([, status]) => t('Routing unavailable (HTTP {status})', { status }),
  ],
  [
    /^Routing failed: (.+)$/,
    ([, error]) =>
      t('Routing failed: {error}', { error: routingRefusal(error) }),
  ],
  [
    /^(.+) — try again in a moment$/,
    ([, error]) =>
      t('{error} — try again in a moment', { error: routingRefusal(error) }),
  ],
];

const ERROR_PATTERNS = [...ROUTING_ERROR_PATTERNS, ...FEED_ERROR_PATTERNS];

/** One error text in the UI language, or null when nothing matches. */
function feedErrorText(text) {
  if (FEED_ERRORS.has(text)) return t(text);
  const known = translateKnown(text);
  if (known !== text) return known;
  for (const [pattern, format] of ERROR_PATTERNS) {
    const match = pattern.exec(text);
    if (match) return format(match);
  }
  return null;
}

/**
 * A layer's error text in the UI language (see FEED_ERRORS). An error made of
 * several statuses joined by " · " (Local ADS-B) translates piece by piece,
 * and so does a lone status piece ("feed 1090 unreachable").
 */
export function translateFeedError(text) {
  if (typeof text !== 'string') return text;
  const whole = feedErrorText(text);
  if (whole !== null) return whole;
  // feedErrorText has already looked the text up in the catalog.
  if (!text.includes(STATUS_SEPARATOR)) return statusPatternText(text) ?? text;
  return text
    .split(STATUS_SEPARATOR)
    .map((piece) => feedErrorText(piece) ?? statusPatternText(piece) ?? piece)
    .join(STATUS_SEPARATOR);
}

// A decoder feed with no band is named by the server's "entry N" (its place
// in LOCAL_RECEIVER_FEEDS, server/providers/local-receivers.js).
const FEED_ENTRY = /^entry (\d+)$/;

function shownFeedName(name) {
  const entry = FEED_ENTRY.exec(name);
  return entry ? t('entry {n}', { n: entry[1] }) : name;
}

// Feed states named in a Local ADS-B feed problem ("feeds 1090, 978 stale").
const FEED_PROBLEM_FORMS = Object.freeze({
  stale: (count, names) =>
    tn(count, 'feed {names} stale', 'feeds {names} stale', { names }),
  unreachable: (count, names) =>
    tn(count, 'feed {names} unreachable', 'feeds {names} unreachable', {
      names,
    }),
  invalid: (count, names) =>
    tn(count, 'feed {names} invalid', 'feeds {names} invalid', { names }),
});

// Working texts with a number or a name in them arrive as English data, one
// piece of a " · " joined line each: transit (transit/queries.js) and Local
// ADS-B (localAdsb/status.js). The Layers panel and the voice card's analyst
// notes show them through here. Keep these in step with the producers.
const STATUS_PIECE_PATTERNS = [
  [/^Loading (.+)$/, ([, feeds]) => t('Loading {feeds}', { feeds })],
  [
    /^(\d+) heard$/,
    ([, heard]) =>
      tn(Number(heard), '{count} heard', '{count} heard', {
        count: formatNumber(Number(heard)),
      }),
  ],
  [
    /^(USB )?(\d+(?:\.\d+)?) msg\/s$/,
    ([, usb, rate]) =>
      usb
        ? t('USB {rate} msg/s', { rate: formatNumber(Number(rate)) })
        : t('{rate} msg/s', { rate: formatNumber(Number(rate)) }),
  ],
  [
    /^(\d+) feeds? live$/,
    ([, live]) =>
      tn(Number(live), '{count} feed live', '{count} feeds live', {
        count: formatNumber(Number(live)),
      }),
  ],
  [
    /^feeds? (.+) (stale|unreachable|invalid)$/,
    ([, names, status]) => {
      const list = names.split(', ');
      return FEED_PROBLEM_FORMS[status](
        list.length,
        list.map(shownFeedName).join(', '),
      );
    },
  ],
  // A quiet transit feed in the coverage line, "TTC 0 (95s old)"
  // (transit/queries.js); the feed name and the numbers stay as they came.
  [
    /^(.+) (\d+) \((\d+)s old\)$/,
    ([, feed, count, seconds]) =>
      t('{feed} {count} ({seconds}s old)', { feed, count, seconds }),
  ],
];

// Shapes of installationFeedback() (data/installationFeedback.js), which stays
// English for the analyst. Keep them in step with its wording.
const MAPPED_SITE_PATTERNS = [
  [
    /^(.+) — retrying in (\d+)s$/,
    ([, reason, seconds]) =>
      t('{reason} — retrying in {seconds}s', {
        reason: translateKnown(reason),
        seconds,
      }),
  ],
  [
    /^(.+) — retry pending$/,
    ([, reason]) =>
      t('{reason} — retry pending', { reason: translateKnown(reason) }),
  ],
  [/^No mapped sites in view$/, () => t('No mapped sites in view')],
  [
    /^(\d+) mapped sites? in view$/,
    ([, count]) =>
      tn(
        Number(count),
        '{count} mapped site in view',
        '{count} mapped sites in view',
      ),
  ],
  [
    /^No mapped sites within (\d+) km of the contact$/,
    ([, km]) =>
      t('No mapped sites within {km} km of the contact', {
        km: formatNumber(Number(km)),
      }),
  ],
  [
    /^(\d+) mapped sites? within (\d+) km of the contact$/,
    ([, count, km]) =>
      tn(
        Number(count),
        '{count} mapped site within {km} km of the contact',
        '{count} mapped sites within {km} km of the contact',
        { km: formatNumber(Number(km)) },
      ),
  ],
];

// First match wins.
const STATUS_SHAPES = [...STATUS_PIECE_PATTERNS, ...MAPPED_SITE_PATTERNS];

/** A status piece by its shape in the UI language, or null. */
function statusPatternText(piece) {
  for (const [pattern, format] of STATUS_SHAPES) {
    const match = pattern.exec(piece);
    if (match) return format(match);
  }
  return null;
}

/** One piece of a status line in the UI language, or as it came. */
function translateStatusPiece(piece) {
  const known = translateKnown(piece);
  if (known !== piece) return known;
  return statusPatternText(piece) ?? piece;
}

/** A status line of " · " joined pieces in the UI language, piece by piece. */
export function translateStatusLine(text) {
  return text
    .split(STATUS_SEPARATOR)
    .map(translateStatusPiece)
    .join(STATUS_SEPARATOR);
}

/** Thousands separators out of an English number ("3,000" → 3000). */
const englishNumber = (text) => Number(text.replace(/,/g, ''));

// Coverage notes (transit/queries.js, bikeshare/controls.js). Their " · " is
// inside one sentence, so they match whole before the line is split.
const COVERAGE_NOTE_PATTERNS = [
  [
    /^Fly below ([\d,]+) km to a covered region$/,
    ([, km]) =>
      t('Fly below {km} km to a covered region', {
        km: formatNumber(englishNumber(km)),
      }),
  ],
  [
    /^No feed here yet · ([\d,]+) regions available$/,
    ([, regions]) => {
      const count = englishNumber(regions);
      return tn(
        count,
        'No feed here yet · {n} region available',
        'No feed here yet · {n} regions available',
        { n: formatNumber(count) },
      );
    },
  ],
  [
    /^Fly below ([\d,]+) km to a covered city$/,
    ([, km]) =>
      t('Fly below {km} km to a covered city', {
        km: formatNumber(englishNumber(km)),
      }),
  ],
  [
    /^No bike share here yet · ([\d,]+) systems available$/,
    ([, systems]) => {
      const count = englishNumber(systems);
      return tn(
        count,
        'No bike share here yet · {n} system available',
        'No bike share here yet · {n} systems available',
        { n: formatNumber(count) },
      );
    },
  ],
];

/**
 * A layer's status message in the UI language: its catalog entry, a coverage
 * note by its shape, or a status line translated piece by piece.
 */
export function translateStatusMessage(text) {
  if (typeof text !== 'string') return text;
  const known = translateKnown(text);
  if (known !== text) return known;
  for (const [pattern, format] of COVERAGE_NOTE_PATTERNS) {
    const match = pattern.exec(text);
    if (match) return format(match);
  }
  return translateStatusLine(text);
}

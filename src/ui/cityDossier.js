/**
 * The city dossier: when the view settles low over a Swedish town, the right
 * rail's CITY panel presents that town — its introduction and photo, its
 * population and trend, its municipality's key figures and election, and
 * what is happening there now (weather, warnings, air, police, sun, local
 * radio). Facts come from /api/city-dossier; the live part reuses the
 * briefing, air quality and police routes the layers already use.
 */
import {
  formatNumber,
  getLocale,
  msg,
  onLocaleChange,
  t,
  tn,
} from '../i18n/index.js';
import { normalizeSmhiReadings } from '../layers/airQuality/source.js';
import { weatherCodeLabel } from '../data/regionalModel.js';
import { wastewaterFor } from '../data/wastewater.js';
import { solarElevation } from '../auroraModel.js';
import {
  electionYear,
  nearestReading,
  policeEventsFor,
  pollUntil,
  populationChange,
  sparklinePoints,
  sunTimes,
} from './cityDossierModel.js';
import {
  MUNICIPALITY_COUNT,
  challengeProgress,
  loadPassport,
  mostVisited,
  savePassport,
  stampVisit,
  stampsInOrder,
  totalVisits,
} from './visitPassport.js';
import { OrbitController } from '../orbit.js';
import { messagesFor } from './krisinformationModel.js';
import { SIGHT_COLORS, createSightsLayer } from './citySights.js';
import { facingText } from '../layers/speedCameras/cards.js';
import { localP4Channel } from './cityDossierRadio.js';
import { MOBILE_SHEET_ATTR, MOBILE_SHELL_CLASS } from './mobileSheets.js';
import { fromDegrees, toLonLatH } from '../geo/ellipsoid.js';
import { distance, toRadians } from '../geo/vector.js';
import { hexColor } from '../render/color.js';
import {
  canvasOf,
  drawOf,
  findCamera,
  findFrame,
  findQuery,
} from '../render/rendererOf.js';

const PANEL_ID = 'city-panel';
/** Higher than this the view is looking at a region, not visiting a town. */
const MAX_VISIT_HEIGHT_M = 80_000;
const SETTLE_DELAY_MS = 500;
/**
 * A view moved less than this since its town's lookup is still in it; the
 * next town's seat can be under a kilometre away (Odenplan, Karlberg).
 */
const SAME_PLACE_KM = 0.3;
const LIVE_TTL_MS = 10 * 60_000;
/** After a part gave no answer the live picture may be asked for again. */
const LIVE_RETRY_MS = 60_000;
/** The live picture's parts, as the "no answer" note names them. */
const LIVE_PARTS = Object.freeze([
  ['brief', msg('Weather now')],
  ['air', msg('Air quality')],
  ['police', null, 'Polisen'], // i18n-ignore: provider name
  ['transit', msg('Traffic')],
  ['aurora', msg('Aurora Forecast')],
  ['cameras', msg('Speed cameras')],
  ['kris', msg('Crisis information')],
  ['wastewater', msg('Viruses in wastewater')],
]);
/** News read longer than this before the alerts is not the town's news now. */
const KRIS_NEWS_MAX_AGE_MS = 10 * 60_000;
/**
 * Whether Krisinformation's answer carries news read with its alerts. A null
 * `newsUpdatedAt` is news never read, not none: the route answers an empty
 * list then; after a good read it keeps that list while later reads fail.
 * An answer without the field says nothing either way.
 */
function newsReadNow(answer) {
  const readAt = answer?.newsUpdatedAt;
  if (readAt === undefined) return true;
  return (
    Number.isFinite(readAt) &&
    Number.isFinite(answer?.updatedAt) &&
    answer.updatedAt - readAt <= KRIS_NEWS_MAX_AGE_MS
  );
}
/** The wastewater viruses in the order shown. */
const WASTEWATER_VIRUSES = Object.freeze([
  ['covid', 'COVID-19'], // i18n-ignore: disease name
  ['fluA', msg('Influenza A')],
  ['fluB', msg('Influenza B')],
  ['rsv', 'RSV'], // i18n-ignore: virus name
]);
const WASTEWATER_CREDIT =
  'SLU · SEEC (Székely et al. 2026) · SciLifeLab Pathogens Portal · CC BY 4.0'; // i18n-ignore: source credit
/** IRF's all-sky camera at Kiruna, shared by towns under the same sky. */
const KIRUNA_CAMERA = Object.freeze({ lat: 67.8408, lon: 20.4108 });
const CAMERA_RADIUS_KM = 300;
/** Below this solar elevation the camera's sky is dark enough to show. */
const CAMERA_DARK_ELEVATION = -6;
/** The IRF's credit, in the words its licence page asks for. */
const CAMERA_CREDIT = Object.freeze([
  ['Data from Kiruna allsky camera', 'https://firmament.irf.se'], // i18n-ignore: required credit
  [' provided by Kiruna Atmospheric and Geophysical Observatory at '], // i18n-ignore: required credit
  ['Swedish Institute of Space Physics', 'https://www.irf.se'], // i18n-ignore: required credit
  [' under this '], // i18n-ignore: required credit
  ['license', 'https://www.irf.se/en/forskning/kago/license/'], // i18n-ignore: required credit
  ['.'],
]);
/** How often an open NOW tab asks for the camera's newest picture. */
const CAMERA_REFRESH_MS = 5 * 60_000;
/** Whether the briefing's weather is SMHI's, not its fallback Open-Meteo's. */
const fromSmhi = (brief) => brief?.weatherSource === 'SMHI';
/** Great-circle kilometres between two [lat, lon] points. */
const kmBetween = (aLat, aLon, bLat, bLon) => {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
    Math.cos(aLat * rad) *
      Math.cos(bLat * rad) *
      Math.sin(((bLon - aLon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
/** Each trend as an arrow and the words it stands for. */
const WASTEWATER_TRENDS = Object.freeze({
  rising: ['↑', msg('rising')],
  steady: ['→', msg('steady')],
  falling: ['↓', msg('falling')],
  detected: ['•', msg('newly detected')],
  none: ['–', msg('not detected')],
});
/** Trafiklab's local transport modes, as a departure row names them. */
const LOCAL_MODES = Object.freeze({
  BUS: msg('Bus {line}'),
  TRAM: msg('Tram {line}'),
  METRO: msg('Metro {line}'),
  BOAT: msg('Boat {line}'),
});
/** Trafikverket's incident kinds, as the road conditions layer names them. */
const INCIDENT_LABELS = Object.freeze({
  closure: msg('Road closed'),
  accident: msg('Accident'),
  obstacle: msg('Obstacle'),
  important: msg('Important traffic info'),
  restriction: msg('Restriction'),
  roadwork: msg('Roadwork'),
  message: msg('Traffic message'),
});
/** Trafikverket's verdict on a stretch that is not flowing freely. */
const QUEUE_LABELS = Object.freeze({
  heavy: msg('Slow traffic'),
  congested: msg('Queue'),
  impossible: msg('Standstill'),
});
const SWEDEN = Object.freeze({
  west: 10.5,
  south: 55,
  east: 24.3,
  north: 69.1,
});
/** The tabs that show SCB's further figures. */
const FIGURE_TABS = new Set(['people', 'society']);
const TABS = Object.freeze([
  ['about', msg('ABOUT')],
  ['people', msg('POPULATION')],
  ['society', msg('SOCIETY')],
  ['stats', msg('STATISTICS')],
  ['now', msg('NOW')],
  ['sights', msg('SIGHTS')],
  ['pass', msg('PASSPORT')],
]);
/** Kolada figures on the STATISTICS tab: label and how a value reads. */
const STAT_FIGURES = Object.freeze({
  meritValue: [msg('Merit rating, year 9'), (v) => oneDecimal(v)],
  pupilsPerTeacher: [
    msg('Pupils per teacher, compulsory school'),
    (v) => oneDecimal(v),
  ],
  reportedCrimes: [
    msg('Reported crimes per 100,000 inhabitants'),
    (v) => whole(v),
  ],
  violentCrimes: [
    msg('Reported violent crimes per 100,000 inhabitants'),
    (v) => whole(v),
  ],
  rescueResponse: [
    msg('Rescue service on site after the 112 call, median'),
    (v) => t('{value} min', { value: oneDecimal(v) }),
  ],
  alarmHandling: [
    msg('Alarm handling for the rescue service, median'),
    (v) => t('{value} min', { value: oneDecimal(v) }),
  ],
  spreadingFires: [
    msg(
      'Building fires that spread beyond where they started, per 1,000 inhabitants',
    ),
    (v) => oneDecimal(v),
    // Kolada's figure covers the five years up to the year it is filed under.
    (year) => `${year - 4}–${year}`,
  ],
  lifeWomen: [
    msg('Life expectancy, women'),
    (v) => t('{value} years', { value: oneDecimal(v) }),
  ],
  lifeMen: [
    msg('Life expectancy, men'),
    (v) => t('{value} years', { value: oneDecimal(v) }),
  ],
  sickDays: [
    msg('Sickness benefit days per insured, ages 16–64'),
    (v) => oneDecimal(v),
  ],
  debtors: [
    msg('Adults in debt with the Enforcement Authority'),
    (v) => `${oneDecimal(v)} %`,
  ],
  newFirms: [
    msg('New companies per 1,000 inhabitants, ages 16–64'),
    (v) => oneDecimal(v),
  ],
  emissions: [
    msg('Greenhouse gas emissions per inhabitant'),
    (v) => t('{value} t CO₂e', { value: oneDecimal(v) }),
  ],
  protectedNature: [
    msg('Protected nature, share of the area'),
    (v) => `${oneDecimal(v)} %`,
  ],
  guestNights: [msg('Guest nights per inhabitant'), (v) => oneDecimal(v)],
});
const STAT_GROUPS = Object.freeze([
  [msg('School'), ['meritValue', 'pupilsPerTeacher']],
  [msg('Safety'), ['reportedCrimes', 'violentCrimes']],
  [
    msg('Rescue service'),
    ['rescueResponse', 'alarmHandling', 'spreadingFires'],
    // Distance sets the times: a sparse municipality is not a slow one.
    [
      msg(
        'Response times follow the distances: in a sparsely populated municipality the rescue service has further to go. Compare with Sweden, not with other towns.',
      ),
      msg(
        'The times are from SOS Alarm and cover the twelve months to June of the year shown; the fires are from MCF’s register and cover five years.',
      ),
    ],
  ],
  [msg('Health'), ['lifeWomen', 'lifeMen', 'sickDays']],
  [msg('Economy'), ['debtors', 'newFirms']],
  [
    msg('Environment and visitors'),
    ['emissions', 'protectedNature', 'guestNights'],
  ],
]);
/** Figures shown without a place among the municipalities. */
const UNRANKED = new Set(['rescueResponse', 'alarmHandling', 'spreadingFires']);
const CHALLENGE_LABELS = Object.freeze({
  seats: msg('All 21 county seats'),
  counties: msg('A town in every county'),
  arctic: msg('Three towns north of the Arctic Circle'),
  all: msg('Every municipality in Sweden'),
});
/** A first visit circles the town once, unless something interrupts. */
const ARRIVAL_ORBIT_S = 30;
/** The glide to the circle's first position, and the circle's tilt. */
const ARRIVAL_FLY_S = 1.5;
const ARRIVAL_PITCH_DEG = -32;
/** The start view (or a shared link) is a visit too, but not an arrival. */
const STARTUP_QUIET_MS = 20_000;
const STAMP_COLOR = '#ffc94d';
const STAMP_OUTLINE = Object.freeze([0, 0, 0, 0.6]);
const JOURNEY_STYLE = Object.freeze({
  kind: 'dash',
  color: hexColor(STAMP_COLOR, 0.8),
  length: 14,
});
/** The visit passport's towns and the dashed way between them. */
const JOURNEY_ID = 'visit-passport';
const PARTY_COLORS = Object.freeze({
  S: '#ed1b34',
  V: '#af0000',
  MP: '#83cf39',
  SD: '#dddd00',
  M: '#52bdec',
  L: '#006ab3',
  C: '#009933',
  KD: '#231977',
  other: '#9e9e9e',
});
const ALERT_LEVEL_KEYS = Object.freeze({
  VMA: msg('PUBLIC ALERT'),
  MESSAGE: msg('Message'),
  YELLOW: msg('Yellow warning'),
  ORANGE: msg('Orange warning'),
  RED: msg('Red warning'),
});
const SEK = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 });
const SIGHT_KINDS = Object.freeze({
  castle: msg('Castle or palace'),
  fortress: msg('Fortress'),
  church: msg('Church'),
  museum: msg('Museum'),
  runestone: msg('Runestone'),
  ancient: msg('Ancient monument'),
  manor: msg('Manor'),
  monument: msg('Monument'),
  nature: msg('Nature'),
  lighthouse: msg('Lighthouse'),
});
/** A chosen sight is shown from this far south and this high. */
const SIGHT_VIEW_SOUTH_DEG = 0.011;
const SIGHT_VIEW_HEIGHT_M = 900;
/** A speed camera is looked at from closer and lower than a sight. */
const CAMERA_VIEW_SOUTH_DEG = 0.006;
const CAMERA_VIEW_HEIGHT_M = 500;
/** The proxy gives Trafikverket 30 seconds for the sites; a little more. */
const CAMERA_CARD_WAIT_MS = 35_000;
const AURORA_CHANCES = Object.freeze({
  low: msg('low'),
  possible: msg('possible'),
  good: msg('good'),
  high: msg('high'),
});

const clock = (ms) =>
  new Intl.DateTimeFormat(getLocale(), {
    timeZone: 'Europe/Stockholm',
    hour: '2-digit',
    minute: '2-digit',
  }).format(ms);
/** The Swedish calendar day of a moment, for telling today from tomorrow. */
const day = (ms) =>
  new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
/** "08:33" today; another day's time with its date, "4 Nov, 08:33". */
const clockOrDate = (ms, nowMs) =>
  day(ms) === day(nowMs)
    ? clock(ms)
    : new Intl.DateTimeFormat(getLocale(), {
        timeZone: 'Europe/Stockholm',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(ms);
const whole = (value) => formatNumber(Math.round(value));
/** "sep. 2026" in the page's language. */
const monthLabel = ({ year, month }) =>
  new Intl.DateTimeFormat(getLocale(), {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(Date.UTC(year, month - 1, 15));
/** "2025K3" as "Q3 2025". */
const quarterLabel = (period) => {
  const match = /^(\d{4})K(\d)$/.exec(String(period ?? ''));
  return match
    ? t('Q{quarter} {year}', { quarter: match[2], year: match[1] })
    : String(period ?? '');
};
const oneDecimal = (value) =>
  formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const bilingual = (value) =>
  !value || typeof value === 'string'
    ? value || ''
    : String(getLocale() || '').startsWith('sv')
      ? value.sv
      : value.en;

/**
 * Own the dossier for one viewer: watch the camera settle, fetch the town
 * and its live picture, and publish the panel's view.
 */
export function createCityDossier({
  viewer: host,
  dataManager,
  publish,
  connect,
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
  documentRef = globalThis.document,
  storage = globalThis.localStorage,
  // Scenes and other camera owners: no arrival orbit while they hold it.
  isCameraBusy = () => false,
  // The world-overlay host, for the sights' names on the map (optional).
  overlayHost = null,
  // Whether the CITY panel shows its contents: the live picture, the tabs'
  // own reads and the sights on the map only while it does. `watchPanel`
  // tells when that changes, and gives a function that stops telling (null
  // while there is no panel to watch).
  isPanelOpen = () => panelIsOpen(documentRef),
  watchPanel = (onChange) => watchPanelClass(documentRef, onChange),
  // Seams for tests: the sight markers and the fly-in's circle.
  createSights = createSightsLayer,
  createOrbit = (forViewer) => new OrbitController(forViewer),
}) {
  let destroyed = false;
  const createdAt = now();
  const passport = loadPassport(storage);
  /** The first-visit card: `{ key, town, facts }`, or null. */
  let arrival = null;
  let orbit = null;
  let orbitWatch = null;
  let journey = null;
  let timer = null;
  let request = null;
  /** Where the lookup that named the town was made: `{ lat, lon }`. */
  let lookedUpAt = null;
  let liveRequest = null;
  let city = null;
  let facts = null;
  let live = null;
  let liveAt = 0;
  let tab = 'about';
  let status = 'idle';
  let appeared = false;
  /** The town's sights: `{ code, status, items }`, and the one chosen. */
  let sights = null;
  let chosenSight = null;
  let sightsRequest = null;
  /** The town's Kolada figures: `{ code, status, stats }`. */
  let stats = null;
  let statsRequest = null;
  /** The town whose SCB figures were asked for, read when a tab needs them. */
  let figuresCode = null;
  let figuresRequest = null;
  /** Redraws the camera picture while the NOW tab shows it. */
  let cameraTimer = null;
  const requestRender = () => findFrame(host)?.requestRender('city-dossier');
  const sightsLayer = createSights({
    viewer: host,
    overlayHost,
    onPick: (id) => chooseSight(id),
  });

  function viewCenter() {
    const canvas = canvasOf(host);
    const height = findCamera(host)?.pose().height;
    if (!Number.isFinite(height) || height > MAX_VISIT_HEIGHT_M) return null;
    const hit = canvas
      ? findQuery(host)?.pickEllipsoid(
          canvas.clientWidth / 2,
          canvas.clientHeight / 2,
        )
      : null;
    if (!hit) return null;
    const { lat, lon } = toLonLatH(hit);
    if (
      lon < SWEDEN.west ||
      lon > SWEDEN.east ||
      lat < SWEDEN.south ||
      lat > SWEDEN.north
    )
      return null;
    return { lat, lon };
  }

  async function getJson(url, signal) {
    const response = await fetchImpl(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  /** The live picture is fetched only for someone looking at it. */
  const wantsLive = () => tab === 'now' && isPanelOpen();
  const liveIsDue = () => wantsLive() && now() - liveAt > LIVE_TTL_MS;

  /**
   * The open tab's own reads (statistics, figures, sights), only while the
   * panel shows it: a folded panel costs the town's lookup alone.
   */
  function loadTab() {
    if (!city || !isPanelOpen()) return;
    if (tab === 'sights') void loadSights();
    if (tab === 'stats') void loadStats();
    if (FIGURE_TABS.has(tab)) void loadFigures();
  }

  /** The panel opening on the NOW tab is someone starting to look. */
  let stopWatchingPanel = null;
  /**
   * Whether the panel showed at its last change (null before the first):
   * folding and unfolding are acted on once, not on every change of class.
   */
  let panelShown = null;
  function watchPanelOnce() {
    stopWatchingPanel ??= watchPanel(() => {
      const open = isPanelOpen();
      const turned = open !== panelShown;
      panelShown = open;
      if (destroyed || !city) return;
      // Folded, the sights leave the map; opened, the tab reads what it shows.
      if (turned) {
        drawSights();
        loadTab();
      }
      if (liveIsDue()) void loadLive();
    });
  }

  async function visit() {
    timer = null;
    watchPanelOnce();
    if (destroyed || documentRef?.body?.classList?.contains('cockpit-mode'))
      return;
    // A chosen sight may lie over the border: the town stays while it shows.
    if (tab === 'sights' && chosenSight && isPanelOpen()) return;
    const center = viewCenter();
    if (!center) {
      // Zoomed far out or over the border: no town's card is left behind.
      if (arrival) {
        closeArrival();
        render();
      }
      return;
    }
    request?.abort();
    // Barely moved since the town was looked up: still that town, and no
    // second lookup (a lookup on its way elsewhere is dropped above).
    if (
      city &&
      lookedUpAt &&
      kmBetween(center.lat, center.lon, lookedUpAt.lat, lookedUpAt.lon) <
        SAME_PLACE_KM
    ) {
      if (liveIsDue()) void loadLive();
      return;
    }
    const controller = new AbortController();
    request = controller;
    try {
      const body = await getJson(
        `/api/city-dossier?lat=${center.lat.toFixed(4)}&lon=${center.lon.toFixed(4)}`,
        controller.signal,
      );
      if (destroyed || request !== controller || !body?.city) return;
      lookedUpAt = center;
      if (body.city.code !== city?.code) {
        city = body.city;
        facts = body.error ? null : body;
        status = body.error ? 'error' : 'ready';
        live = null;
        // The new town's figures are its own read; the last town's stops.
        figuresRequest?.abort();
        figuresCode = null;
        liveAt = 0;
        // A sight chosen in the last town (the panel folded) is not this one's.
        chosenSight = null;
        // The card belongs to the town it was shown for.
        closeArrival();
        // The start view (or a shared link) is shown, not travelled to: no
        // stamp and no arrival while the page is still starting.
        if (now() - createdAt >= STARTUP_QUIET_MS) {
          const firstVisit = stampVisit(passport, city, now());
          savePassport(storage, passport);
          renderJourney();
          if (firstVisit && passport.cinematic) arrive(city, facts);
        }
        render();
        openOnFirstVisit();
        // A new town on the SIGHTS tab: its own sights, the last town's gone.
        drawSights();
        loadTab();
      }
      if (liveIsDue()) void loadLive();
    } catch (error) {
      if (error?.name !== 'AbortError')
        console.warn('[CityDossier] lookup failed:', error?.message || error);
    } finally {
      if (request === controller) request = null;
    }
  }

  async function loadLive() {
    if (!city) return;
    liveRequest?.abort();
    const controller = new AbortController();
    liveRequest = controller;
    const forCity = city;
    const [lon, lat] = forCity.point;
    liveAt = now();
    // Each part shows as soon as it answers: the briefing (weather and
    // warnings) also gathers news and can take seconds.
    live = {
      brief: null,
      air: null,
      police: null,
      transit: null,
      kris: null,
      aurora: null,
      cameras: null,
      wastewater: null,
      pending: 8,
      failed: [],
    };
    render();
    const current = () =>
      !destroyed && liveRequest === controller && city === forCity;
    const part = (url, field, shape = (value) => value) =>
      getJson(url, controller.signal)
        .then((value) => {
          if (current()) live[field] = shape(value);
        })
        .catch((error) => {
          // Named below what did arrive; a part cut short by a newer load
          // is not one.
          if (current() && error?.name !== 'AbortError')
            live.failed.push(field);
        })
        .finally(() => {
          if (!current()) return;
          live.pending -= 1;
          render();
        });
    await Promise.all([
      part(`/api/regional-brief?latitude=${lat}&longitude=${lon}`, 'brief'),
      part('/api/air-quality-se', 'air', (value) =>
        nearestReading(
          normalizeSmhiReadings(value?.stations, now()),
          forCity.point,
        ),
      ),
      part('/api/polisen-events', 'police', (value) =>
        policeEventsFor(value?.events, forCity, now()),
      ),
      part(
        `/api/city-transit?lat=${lat}&lon=${lon}&town=${encodeURIComponent(forCity.name)}`,
        'transit',
      ),
      // Tonight's northern lights: NOAA's Kp and SMHI's clouds for the town.
      part(`/api/aurora-outlook?lat=${lat}&lon=${lon}`, 'aurora'),
      // Trafikverket's speed camera sites around the town.
      part(`/api/speed-cameras?lat=${lat}&lon=${lon}`, 'cameras'),
      // Krisinformation.se: alerts and news for the country, county or town.
      part('/api/krisinformation', 'kris', (value) => ({
        ...messagesFor(value, {
          municipality: forCity.municipality,
          county: forCity.county,
        }),
        newsRead: newsReadNow(value),
      })),
      // SLU's weekly wastewater samples, for the town's own plants.
      part('/api/wastewater-se', 'wastewater', (value) =>
        wastewaterFor(value, forCity),
      ),
    ]);
    if (current()) {
      liveRequest = null;
      // A part without an answer is worth asking for again soon.
      if (LIVE_PARTS.some(([field]) => partFailed(field)))
        liveAt = now() - LIVE_TTL_MS + LIVE_RETRY_MS;
    }
  }

  // ---- arrival and passport ------------------------------------------------
  /**
   * A first visit's card at the side of the map: the town's name and a few
   * facts, the new stamp, and the offer to fly in. Nothing moves by itself,
   * and the card keeps out of the view's way until it is dismissed, the offer
   * is taken or the view leaves the town.
   */
  function arrive(town, townFacts) {
    if (
      isCameraBusy() ||
      documentRef?.body?.classList?.contains('cockpit-mode')
    )
      return;
    arrival = { key: `${town.code}:${now()}`, town, facts: townFacts };
  }

  function closeArrival() {
    arrival = null;
  }

  /** The card as the panel shows it, in the language of the moment. */
  function arrivalView() {
    if (!arrival) return null;
    const town$ = arrival.facts?.town;
    const stats = [];
    if (Number.isFinite(town$?.population))
      stats.push({ label: t('POPULATION'), value: whole(town$.population) });
    if (Number.isFinite(town$?.founded))
      stats.push({ label: t('Founded'), value: String(town$.founded) });
    if (Number.isFinite(town$?.elevation))
      stats.push({
        label: t('Elevation'),
        value: `${whole(town$.elevation)} m`, // i18n-ignore: unit
      });
    return {
      key: arrival.key,
      name: arrival.town.name,
      county: arrival.town.county || '',
      // A picture shows only with its author and licence.
      coatOfArms: town$?.coatOfArmsCredit ? town$.coatOfArms : null,
      image: arrival.facts?.wikipedia?.imageCredit
        ? arrival.facts.wikipedia.image
        : null,
      imageCredit: photoCredit(arrival.facts?.wikipedia?.imageCredit),
      coatOfArmsCredit: armsCredit(town$?.coatOfArmsCredit),
      stats,
    };
  }

  /** Unfold the CITY panel if it is folded. */
  function openPanel() {
    const panel = documentRef?.getElementById?.(PANEL_ID);
    if (panel?.classList?.contains('collapsed'))
      panel.querySelector?.(`[data-collapse-target="${PANEL_ID}"]`)?.click();
  }

  /**
   * The offer taken: one glide to where the slow circle round the town
   * begins, then the circle, with the town's panel open beside it.
   */
  function flyIn() {
    const town = arrival?.town;
    const camera = findCamera(host);
    if (
      !town ||
      !camera ||
      isCameraBusy() ||
      documentRef?.body?.classList?.contains('cockpit-mode')
    )
      return;
    const [lon, lat] = town.point;
    const target = fromDegrees(lon, lat, 0);
    const away = distance(camera.pose().position, target);
    stopOrbit();
    // The orbit drives the renderer camera port, bound to the scene object.
    const controller = createOrbit(host);
    orbit = controller;
    const radius = Math.min(12_000, Math.max(2_500, away));
    // Any input, a camera owner taking over or one full turn ends it.
    const interrupt = () => stopOrbit();
    for (const type of ['pointerdown', 'wheel', 'keydown', 'touchstart'])
      documentRef?.addEventListener?.(type, interrupt, {
        capture: true,
        once: true,
      });
    controller.interrupt = interrupt;
    const circle = () => {
      // Interrupted while gliding in: no circle.
      if (orbit !== controller) return;
      controller.gliding = false;
      controller.start(target, {
        radius,
        pitch: ARRIVAL_PITCH_DEG,
        speed: 360 / ARRIVAL_ORBIT_S,
      });
      const started = now();
      orbitWatch = setInterval(() => {
        if (
          now() - started > ARRIVAL_ORBIT_S * 1000 ||
          isCameraBusy() ||
          documentRef?.body?.classList?.contains('cockpit-mode') ||
          // A flight someone else started (search, voice, a link) wins.
          findCamera(host)?.flying
        )
          stopOrbit();
      }, 100);
    };
    // To the circle's first position in one glide, from where the camera is
    // and on its own heading; the circle takes over where the glide ends.
    controller.gliding = true;
    camera.flyToBounds(
      { center: target, radius: 0 },
      {
        offset: {
          heading: camera.pose().heading,
          pitch: toRadians(ARRIVAL_PITCH_DEG),
          range: radius,
        },
        durationS: ARRIVAL_FLY_S,
        onComplete: circle,
        // Another flight took the camera: it is theirs, and left alone.
        onCancel: () => {
          controller.gliding = false;
          if (orbit === controller) stopOrbit();
        },
      },
    );
    // The panel takes over from the card.
    closeArrival();
    openPanel();
    render();
  }

  function stopOrbit() {
    if (orbitWatch) clearInterval(orbitWatch);
    orbitWatch = null;
    if (!orbit) return;
    const stopping = orbit;
    orbit = null;
    for (const type of ['pointerdown', 'wheel', 'keydown', 'touchstart'])
      documentRef?.removeEventListener?.(type, stopping.interrupt, {
        capture: true,
      });
    // Still gliding in: the glide is ours to end.
    if (stopping.gliding) {
      stopping.gliding = false;
      findCamera(host)?.cancelFlight();
    }
    if (stopping.active) stopping.stop();
  }

  /** The stamped towns on the globe, joined in the order they were visited. */
  function renderJourney() {
    if (!passport.showMap) {
      if (journey) {
        disposeJourney();
        requestRender();
      }
      return;
    }
    if (!journey) {
      const port = drawOf(host);
      // On the ground and the 3D tiles, as the stamps always were.
      journey = {
        towns: port.points({ id: JOURNEY_ID, clampTo: 'both' }),
        route: port.lines({ id: `${JOURNEY_ID}-route`, clampTo: 'both' }),
      };
    }
    const stamps = stampsInOrder(passport).filter((stamp) =>
      Array.isArray(stamp.point),
    );
    journey.towns.set(
      stamps.map((stamp) => ({
        id: `visit-passport:${stamp.code}`,
        pos: {
          lon: stamp.point[0],
          lat: stamp.point[1],
          height: 0,
        },
        height: 'clampGround',
        pixelSize: 9,
        color: STAMP_COLOR,
        outlineColor: STAMP_OUTLINE,
        outlineWidth: 1.5,
        disableDepthTest: Number.POSITIVE_INFINITY,
      })),
    );
    journey.route.set(
      stamps.length > 1
        ? [
            {
              id: 'visit-passport:route',
              positions: stamps.map((stamp) => fromDegrees(...stamp.point)),
              widthPx: 2,
              mode: 'draped',
              clampTo: 'both',
              style: JOURNEY_STYLE,
            },
          ]
        : [],
    );
    requestRender();
  }

  function disposeJourney() {
    journey?.towns.dispose();
    journey?.route.dispose();
    journey = null;
  }

  /** "Visit 4 · first 5 Nov" for the town shown, if it is stamped. */
  function visitLine() {
    const stamp = passport.stamps[city?.code];
    if (!stamp) return '';
    const count = stamp.count || 1;
    return [
      t('Visit {count}', { count }),
      t('first {date}', {
        date: new Intl.DateTimeFormat(getLocale(), {
          day: 'numeric',
          month: 'short',
        }).format(stamp.first),
      }),
    ].join(' · ');
  }

  /**
   * SCB's births and moves, house prices, building, new cars and commuting:
   * their own read, so the card never waits for them. A failed read is tried
   * again the next time a tab that shows them opens.
   */
  async function loadFigures() {
    if (!city || !facts || figuresCode === city.code) return;
    const forCity = city;
    const forFacts = facts;
    figuresCode = forCity.code;
    figuresRequest?.abort();
    const controller = new AbortController();
    figuresRequest = controller;
    // SCB can take seconds for a town it has not seen: said below the rows.
    render();
    try {
      const body = await getJson(
        `/api/city-dossier/figures?code=${encodeURIComponent(forCity.code)}`,
        controller.signal,
      );
      if (destroyed || facts !== forFacts) return;
      facts = { ...facts, figures: body?.figures ?? null };
    } catch (error) {
      if (error?.name === 'AbortError') return;
      if (figuresCode === forCity.code) figuresCode = null;
    } finally {
      if (figuresRequest === controller) figuresRequest = null;
    }
    // Drawn once the read is over, so "Fetching…" goes with it.
    if (!destroyed) render();
  }

  // ---- statistics ----------------------------------------------------------
  /** The town's Kolada figures, read once per town while the tab is open. */
  async function loadStats() {
    // A failed read is tried again the next time the tab opens.
    if (!city || (stats?.code === city.code && stats.status !== 'error'))
      return;
    const forCity = city;
    statsRequest?.abort();
    const controller = new AbortController();
    statsRequest = controller;
    stats = { code: forCity.code, status: 'loading', stats: [] };
    render();
    try {
      const body = await getJson(
        `/api/city-dossier/stats?code=${encodeURIComponent(forCity.code)}`,
        controller.signal,
      );
      if (destroyed || city !== forCity) return;
      stats = {
        code: forCity.code,
        status: 'ready',
        stats: Array.isArray(body?.stats) ? body.stats : [],
      };
    } catch (error) {
      if (error?.name === 'AbortError') return;
      stats = { code: forCity.code, status: 'error', stats: [] };
    } finally {
      if (statsRequest === controller) statsRequest = null;
    }
    render();
  }

  function statsView() {
    if (stats?.code !== city?.code || stats.status === 'loading')
      return { status: t('Fetching statistics…'), groups: [] };
    if (stats.status === 'error')
      return { status: t('Statistics unavailable right now'), groups: [] };
    const byKey = new Map(stats.stats.map((row) => [row.key, row]));
    const groups = STAT_GROUPS.map(([title, keys, note]) => ({
      title: t(title),
      note: [note ?? []]
        .flat()
        .map((text) => t(text))
        .join(' '),
      rows: keys
        .filter((key) => byKey.has(key))
        .map((key) => {
          const row = byKey.get(key);
          const [label, read, period = String] = STAT_FIGURES[key];
          return {
            label: t(label),
            value: read(row.value),
            detail: [
              period(row.year),
              Number.isFinite(row.sweden)
                ? t('Sweden {value}', { value: read(row.sweden) })
                : null,
              UNRANKED.has(key)
                ? null
                : t('Place {rank} of {count}', {
                    rank: row.rank,
                    count: row.count,
                  }),
            ]
              .filter(Boolean)
              .join(' · '),
          };
        }),
    })).filter((group) => group.rows.length);
    return {
      status: groups.length ? '' : t('No statistics for this municipality'),
      groups,
      note: t(
        'Crimes are counted where they are reported: places with many visitors, commuters or shoppers count higher.',
      ),
      rank: t('The place counts from the highest value.'),
      credit: t(
        'Source: Kolada. The place among the municipalities is computed by the app.',
      ),
    };
  }

  // ---- sights --------------------------------------------------------------
  /** The town's sights, read once per town while the tab is open. */
  async function loadSights() {
    // A failed read is tried again the next time the tab opens.
    if (!city || (sights?.code === city.code && sights.status !== 'error'))
      return;
    const forCity = city;
    sightsRequest?.abort();
    const controller = new AbortController();
    sightsRequest = controller;
    sights = { code: forCity.code, status: 'loading', items: [] };
    render();
    const [lon, lat] = forCity.point;
    try {
      const body = await getJson(
        `/api/city-sights?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`,
        controller.signal,
      );
      if (destroyed || city !== forCity) return;
      sights = {
        code: forCity.code,
        status: 'ready',
        items: (body?.sights ?? []).map((sight, rank) => ({ ...sight, rank })),
      };
    } catch (error) {
      if (error?.name === 'AbortError') return;
      sights = { code: forCity.code, status: 'error', items: [] };
    } finally {
      if (sightsRequest === controller) sightsRequest = null;
    }
    drawSights();
    render();
  }

  /** The sights on the map while the open panel shows them, else none. */
  function drawSights() {
    if (tab === 'sights' && sights?.code === city?.code && isPanelOpen())
      sightsLayer.show(sights.items, chosenSight);
    else sightsLayer.hide();
  }

  /** Choose a sight: mark it, and fly in from the south to look at it. */
  function chooseSight(id) {
    const sight = sights?.items.find((item) => item.id === id);
    if (!sight) return;
    chosenSight = id;
    stopOrbit();
    findCamera(host)?.flyTo(
      {
        lon: sight.lon,
        lat: sight.lat - SIGHT_VIEW_SOUTH_DEG,
        height: SIGHT_VIEW_HEIGHT_M,
      },
      {
        orientation: { heading: 0, pitch: toRadians(-35), roll: 0 },
        durationS: 2,
      },
    );
    drawSights();
    render();
  }

  function sightsView() {
    if (!sights || sights.code !== city?.code || sights.status === 'loading')
      return { note: t('Looking for sights…'), items: [] };
    if (sights.status === 'error')
      return { note: t('Sights unavailable right now'), items: [] };
    return {
      note: sights.items.length ? '' : t('No sights found nearby'),
      chosen: chosenSight,
      items: sights.items.map((sight) => {
        const chosen = sight.id === chosenSight;
        return {
          key: sight.id,
          name: sight.name,
          kind: t(SIGHT_KINDS[sight.kind] ?? SIGHT_KINDS.monument),
          color: SIGHT_COLORS[sight.kind] ?? '#ffffff',
          distance: t('{km} km', { km: oneDecimal(sight.km) }),
          chosen,
          article: chosen ? sight.article : null,
          imageCredit: chosen ? photoCredit(sight.imageCredit) : null,
          // Commons' own thumbnail of the chosen sight's picture.
          image:
            chosen && sight.image && sight.imageCredit
              ? `${sight.image}?width=320`
              : null,
        };
      }),
    };
  }

  function passView() {
    const stamps = stampsInOrder(passport);
    const day = new Intl.DateTimeFormat(getLocale(), {
      day: 'numeric',
      month: 'short',
    });
    return {
      summary: t('{count} of {total} municipalities visited', {
        count: stamps.length,
        total: MUNICIPALITY_COUNT,
      }),
      challenges: challengeProgress(passport).map((row) => ({
        id: row.id,
        label: t(CHALLENGE_LABELS[row.id]),
        progress: `${row.done} / ${row.total}`,
        done: row.done >= row.total,
        width: `${Math.round((row.done / row.total) * 100)}%`,
      })),
      total: tn(
        totalVisits(passport),
        '{count} visit in all',
        '{count} visits in all',
      ),
      // The towns returned to most, with their count.
      most: mostVisited(passport)
        .filter((stamp) => stamp.count > 1)
        .map((stamp) => ({
          key: stamp.code,
          name: stamp.name,
          count: `×${stamp.count}`,
          detail: [stamp.county, day.format(stamp.last ?? stamp.first)]
            .filter(Boolean)
            .join(' · '),
        })),
      recent: stamps
        .slice(-8)
        .reverse()
        .map((stamp) => ({
          key: stamp.code,
          name: stamp.name,
          count: (stamp.count || 1) > 1 ? `×${stamp.count}` : '',
          detail: [stamp.county, day.format(stamp.first)]
            .filter(Boolean)
            .join(' · '),
        })),
      showMap: passport.showMap,
      cinematic: passport.cinematic,
    };
  }

  function openOnFirstVisit() {
    if (appeared || !documentRef) return;
    appeared = true;
    // Like Recent Imagery: the first appearance opens the panel unless a
    // stored collapse choice exists.
    const panel = documentRef.getElementById?.(PANEL_ID);
    const preference = panel?.dataset?.collapsedPreference;
    if (
      panel?.classList.contains('collapsed') &&
      (preference === undefined || preference === 'default')
    )
      panel.querySelector?.(`[data-collapse-target="${PANEL_ID}"]`)?.click();
  }

  // ---- presentation -------------------------------------------------------
  function aboutView() {
    const wiki = facts?.wikipedia;
    const town = facts?.town;
    const rows = [];
    if (Number.isFinite(town?.founded))
      rows.push({ label: t('Founded'), value: String(town.founded) });
    if (Number.isFinite(town?.elevation))
      rows.push({
        label: t('Elevation'),
        value: t('{value} m above sea level', { value: whole(town.elevation) }),
      });
    return {
      image: wiki?.imageCredit ? wiki.image : null,
      imageCredit: photoCredit(wiki?.imageCredit),
      extract: wiki?.extract || '',
      rows,
      credit: wiki?.url
        ? { text: t('Text from Wikipedia (CC BY-SA 4.0)'), url: wiki.url }
        : null,
    };
  }

  /** "Fetching statistics…" while SCB's figures for the card are on the way. */
  const figuresLoading = () =>
    figuresRequest ? t('Fetching statistics…') : '';

  function peopleView() {
    const municipality = facts?.municipality;
    const town = facts?.town;
    const rows = [];
    if (Number.isFinite(town?.population))
      rows.push({
        label: t('Town ({name})', { name: city.name }),
        value: whole(town.population),
        detail: town.populationYear ? String(town.populationYear) : '',
      });
    if (municipality?.population)
      rows.push({
        // Whose count it is, paired with the town's row ("Kommunen" beside
        // "Tätorten"), not the cards' bare fact label.
        label: t('Municipality', { context: 'population' }),
        value: whole(municipality.population.value),
        // SCB's monthly count names its month; Kolada's its year.
        detail: Number.isFinite(municipality.population.month)
          ? new Intl.DateTimeFormat(getLocale(), {
              month: 'short',
              year: 'numeric',
              timeZone: 'UTC',
            }).format(
              Date.UTC(
                municipality.population.year,
                municipality.population.month - 1,
                15,
              ),
            )
          : String(municipality.population.year),
      });
    if (
      Number.isFinite(municipality?.population?.men) &&
      Number.isFinite(municipality?.population?.women)
    )
      rows.push({
        label: t('Women / men'),
        value: `${whole(municipality.population.women)} / ${whole(municipality.population.men)}`,
        detail: '',
      });
    if (municipality?.meanAge)
      rows.push({
        label: t('Mean age'),
        value: t('{value} years', {
          value: oneDecimal(municipality.meanAge.value),
        }),
        detail: String(municipality.meanAge.year),
      });
    // SCB's births, deaths and moves in the latest month.
    const changes = facts?.figures?.changes;
    if (
      changes &&
      Number.isFinite(changes.births) &&
      Number.isFinite(changes.deaths)
    )
      rows.push({
        label: t('Born / died'),
        value: `${whole(changes.births)} / ${whole(changes.deaths)}`,
        detail: monthLabel(changes),
      });
    if (changes && Number.isFinite(changes.netMoves))
      rows.push({
        label: t('Net moves'),
        value: formatNumber(changes.netMoves, { signDisplay: 'exceptZero' }),
        detail: monthLabel(changes),
      });
    const history = municipality?.populationHistory || [];
    const change = populationChange(history);
    return {
      rows,
      loading: figuresLoading(),
      spark: change
        ? {
            points: sparklinePoints(history, 220, 44),
            from: String(change.fromYear),
            to: String(change.toYear),
            rising: change.change >= 0,
            text: t('{change} ({percent} %) since {year}', {
              change: formatNumber(change.change, {
                signDisplay: 'exceptZero',
              }),
              percent: formatNumber(change.percent, {
                signDisplay: 'exceptZero',
                maximumFractionDigits: 1,
              }),
              year: change.fromYear,
            }),
          }
        : null,
    };
  }

  function societyView() {
    const m = facts?.municipality;
    const rows = [];
    if (m?.taxRate)
      rows.push({
        label: t('Tax rate'),
        value: `${formatNumber(m.taxRate.value, { maximumFractionDigits: 2 })} %`,
        detail: String(m.taxRate.year),
      });
    if (m?.medianIncome)
      rows.push({
        label: t('Median income, ages 20–64'),
        value: `${SEK.format(m.medianIncome.value)} kr`,
        detail: String(m.medianIncome.year),
      });
    if (m?.unemployment)
      rows.push({
        label: t('Unemployed, ages 18–65'),
        value: `${oneDecimal(m.unemployment.value)} %`,
        detail: String(m.unemployment.year),
      });
    if (m?.turnout)
      rows.push({
        label: t('Turnout, municipal election'),
        value: `${oneDecimal(m.turnout.value)} %`,
        detail: m.turnout.year ? String(m.turnout.year) : '',
      });
    // SCB: houses, building, new cars and commuting.
    const figures = facts?.figures ?? {};
    if (figures.houses)
      rows.push({
        label: t('House, mean price'),
        value: t('{value} million kr', {
          value: formatNumber(figures.houses.meanPrice / 1e6, {
            maximumFractionDigits: 1,
          }),
        }),
        detail: Number.isFinite(figures.houses.sold)
          ? t('{count} sold · {year}', {
              count: whole(figures.houses.sold),
              year: figures.houses.year,
            })
          : String(figures.houses.year),
      });
    if (figures.starts)
      rows.push({
        label: t('Dwellings started, last four quarters'),
        value: whole(figures.starts.started),
        // SCB fills in the latest quarters for a year after.
        detail: `${quarterLabel(figures.starts.from)}–${quarterLabel(figures.starts.to)} · ${t('latest quarters preliminary')}`,
      });
    if (figures.cars)
      rows.push({
        label: t('Newly registered cars that are fully electric'),
        value: `${oneDecimal(figures.cars.share)} %`,
        // Trafikanalys asks not to be named the source of figures processed
        // by others: the sums and the share are the app's own.
        detail: t(
          '{electric} of {total} · {from}–{to} · computed by the app from Trafikanalys statistics',
          {
            electric: whole(figures.cars.electric),
            total: whole(figures.cars.total),
            from: monthLabel(figures.cars.from),
            to: monthLabel(figures.cars.to),
          },
        ),
      });
    if (figures.commuting) {
      const c = figures.commuting;
      rows.push({
        label: t('Commute in / out'),
        value: `${whole(c.in)} / ${whole(c.out)}`,
        detail: String(c.year),
      });
      if (c.topOut)
        rows.push({
          label: t('Most commute to'),
          value: c.topOut.name,
          detail: t('{count} people · {year}', {
            count: whole(c.topOut.count),
            year: c.year,
          }),
        });
      if (c.topIn)
        rows.push({
          label: t('Most commute in from'),
          value: c.topIn.name,
          detail: t('{count} people · {year}', {
            count: whole(c.topIn.count),
            year: c.year,
          }),
        });
    }
    const parties = m?.election?.parties || [];
    const top = Math.max(1, ...parties.map((row) => row.share));
    return {
      rows,
      loading: figuresLoading(),
      election: parties.length
        ? {
            // Valmyndigheten names its election; Kolada's figures are dated
            // by the year Kolada repeats them in.
            title: t('Municipal election {year}', {
              year: m.election.year ?? electionYear(m.election.dataYear),
            }),
            parties: parties.map((row) => ({
              party:
                row.party === 'other'
                  ? t('Other')
                  : row.party === 'local'
                    ? row.name
                    : row.party,
              share: `${oneDecimal(row.share)} %`,
              width: `${Math.max(2, (row.share / top) * 100)}%`,
              color: PARTY_COLORS[row.party] || PARTY_COLORS.other,
            })),
          }
        : null,
    };
  }

  /**
   * Whether a part of the live picture gave no answer: its request failed,
   * or (transport) one of the sources behind it did.
   */
  const partFailed = (field) =>
    Boolean(live?.failed?.includes(field)) ||
    (field === 'transit' &&
      [
        live?.transit?.trains,
        live?.transit?.flights,
        live?.transit?.local,
        live?.transit?.queues,
        live?.transit?.incidents,
      ].some((part) => part?.error === true));

  /** "No answer from: Polisen, Traffic", or '' when every part answered. */
  function failedLine() {
    if (!live) return '';
    const sources = LIVE_PARTS.filter(([field]) => partFailed(field)).map(
      ([, label, plain]) => (label ? t(label) : plain),
    );
    return sources.length
      ? t('No answer from: {sources}', { sources: sources.join(', ') })
      : '';
  }

  function nowView() {
    if (!live)
      return { loading: true, status: t('Fetching the live picture…') };
    const brief = live.brief;
    const weather = brief?.weather;
    const alerts = Array.isArray(brief?.alerts) ? brief.alerts : [];
    const sun = sunTimes(city.point[1], city.point[0], now());
    const police = live.police;
    return {
      loading: false,
      // Parts still on their way, said once below what has arrived.
      pending: live.pending > 0 ? t('Fetching the live picture…') : '',
      failed: failedLine(),
      weather: weather
        ? {
            value: Number.isFinite(weather.temperatureC)
              ? `${Math.round(weather.temperatureC)}°C`
              : '—',
            detail: [
              // The cockpit briefing's condition words, already translated.
              t(weatherCodeLabel(weather.weatherCode)),
              Number.isFinite(weather.windKph)
                ? t('wind {value} m/s', {
                    value: oneDecimal(weather.windKph / 3.6),
                  })
                : null,
            ]
              .filter(Boolean)
              .join(' · '),
            // The briefing falls back on Open-Meteo when SMHI has no reading;
            // Open-Meteo's licence asks for a link beside its data.
            credit: fromSmhi(brief)
              ? { text: t('Weather data by SMHI'), url: 'https://www.smhi.se/' }
              : {
                  text: t('Weather data by Open-Meteo.com'),
                  url: 'https://open-meteo.com/',
                },
          }
        : null,
      alerts: alerts.map((alert, index) => ({
        key: `${alert.level}:${index}`,
        level: alert.level,
        title: bilingual(alert.title),
        meta: [
          ALERT_LEVEL_KEYS[alert.level]
            ? t(ALERT_LEVEL_KEYS[alert.level])
            : null,
          bilingual(alert.area) || null,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
      alertsNote:
        brief?.alertsStatus === 'ready' && !alerts.length
          ? t('No warnings in effect')
          : '',
      air: live.air
        ? {
            value: `EAQI ${live.air.label}`, // i18n-ignore: index name
            risk: live.air.risk ? t(live.air.risk) : '',
            color: live.air.color,
            station: t('Measured at {station}', { station: live.air.name }),
          }
        : null,
      police: police
        ? {
            summary: police.length
              ? tn(
                  police.length,
                  '{count} notice in the last 24 hours',
                  '{count} notices in the last 24 hours',
                )
              : t('No notices in the last 24 hours'),
            // The last 24 hours reach into yesterday: its notices say so.
            items: police.slice(0, 3).map((event) => ({
              key: event.id,
              title: event.type,
              time: clockOrDate(event.time, now()),
              url: event.link,
            })),
          }
        : null,
      sun:
        sun.polar === 'day'
          ? t('Midnight sun')
          : sun.polar === 'night'
            ? t('Polar night')
            : t('Sunrise {rise} · sunset {set}', {
                rise: clock(sun.rise),
                set: clock(sun.set),
              }),
      trains: trainsView(live.transit?.trains),
      local: localView(live.transit?.local),
      queues: queuesView(live.transit?.queues),
      incidents: incidentsView(live.transit?.incidents),
      flights: flightsView(live.transit?.flights),
      kris: krisView(live.kris),
      aurora: auroraView(live.aurora),
      cameras: camerasView(live.cameras),
      wastewater: wastewaterView(live.wastewater),
      radio: radioView(),
    };
  }

  /** The town station's next departures; null without the Trafikverket key. */
  function trainsView(trains) {
    if (!trains?.station) return null;
    return {
      title: t('Trains from {station}', { station: trains.station }),
      empty: trains.departures.length
        ? ''
        : t('No departures in the next three hours'),
      items: trains.departures.map((row) => ({
        key: `${row.train}:${row.planned}`,
        time: clock(row.planned),
        destination: row.destination || '—',
        status: row.canceled
          ? t('Cancelled')
          : row.delayMinutes > 0
            ? t('{time} (+{minutes} min)', {
                time: clock(row.expected),
                minutes: row.delayMinutes,
              })
            : '',
        late: row.canceled || row.delayMinutes > 0,
        detail: [
          row.product,
          row.track ? t('track {track}', { track: row.track }) : null,
          row.note,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    };
  }

  /**
   * The next buses, trams, metro trains and boats from the town's busiest
   * stop; null without the Trafiklab Realtime key or a stop.
   */
  function localView(local) {
    if (!local?.stop) return null;
    const vehicle = (row) =>
      LOCAL_MODES[row.mode]
        ? t(LOCAL_MODES[row.mode], { line: row.line ?? '' }).trim()
        : null;
    return {
      title: t('Local traffic from {stop}', { stop: local.stop }),
      empty: local.departures.length ? '' : t('No departures in the next hour'),
      items: local.departures.map((row) => ({
        key: `${row.mode}:${row.line}:${row.planned}:${row.destination}`,
        time: clock(row.planned),
        destination: row.destination || '—',
        status: row.canceled
          ? t('Cancelled')
          : row.delayMinutes > 0
            ? t('{time} (+{minutes} min)', {
                time: clock(row.expected),
                minutes: row.delayMinutes,
              })
            : '',
        late: row.canceled || row.delayMinutes > 0,
        detail: [
          vehicle(row),
          // A town's central group holds several stops: say which one.
          row.from && row.from !== local.stop ? row.from : null,
          row.platform
            ? t('stop {platform}', { platform: row.platform })
            : null,
          row.note,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    };
  }

  /**
   * The queues Trafikverket measures around the town: its stretches that are
   * not flowing freely, worst first; null where it measures nothing nearby.
   */
  function queuesView(queues) {
    // A read that failed is no answer, not a road without queues.
    if (!queues || queues.error) return null;
    const count = t('{routes} stretches and {points} measuring points', {
      routes: queues.routes,
      points: queues.points,
    });
    return {
      title: t('Queues around the town'),
      empty: queues.items.length
        ? ''
        : queues.pointsQueued
          ? t(
              'Slow traffic at {count} measuring points; no stretch queued · {all}',
              {
                count: queues.pointsQueued,
                all: count,
              },
            )
          : t('No queues right now · {all}', { all: count }),
      items: queues.items.map((row, index) => ({
        key: `${index}:${row.name}`,
        title: row.name,
        status: QUEUE_LABELS[row.status] ? t(QUEUE_LABELS[row.status]) : '',
        detail: [
          row.delayS > 0
            ? t('+{minutes} min', {
                minutes: Math.max(1, Math.round(row.delayS / 60)),
              })
            : null,
          Number.isFinite(row.speedKmh)
            ? t('{speed} km/h', { speed: Math.round(row.speedKmh) })
            : null,
          Number.isFinite(row.lengthM)
            ? t('{km} km', { km: oneDecimal(row.lengthM / 1000) })
            : null,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    };
  }

  /**
   * Where Trafikverket measures no queues: its incidents around the town,
   * most serious first; null where queues are listed or without the key.
   */
  function incidentsView(incidents) {
    // A read that failed is no answer, not a quiet road.
    if (!incidents || incidents.error) return null;
    return {
      title: t('Traffic around the town'),
      note: t(
        'Trafikverket measures no queues here; its incidents within {km} km:',
        {
          km: incidents.radiusKm,
        },
      ),
      empty: incidents.items.length ? '' : t('No incidents right now'),
      more:
        incidents.count > incidents.items.length
          ? t('{count} more on the Road Conditions layer', {
              count: incidents.count - incidents.items.length,
            })
          : '',
      items: incidents.items.map((row, index) => ({
        key: `${index}:${row.title}`,
        title: [row.road, row.title].filter(Boolean).join(' · '),
        status: INCIDENT_LABELS[row.kind] ? t(INCIDENT_LABELS[row.kind]) : '',
        detail: [row.location, row.severity].filter(Boolean).join(' · '),
      })),
    };
  }

  /**
   * The nearby Swedavia airports' next departures and arrivals; null without
   * the Swedavia key or when no Swedavia airport serves the town.
   */
  function flightsView(flights) {
    const airports = flights?.airports ?? [];
    if (!airports.length) return null;
    // Late in the evening the board runs on into tomorrow's flights.
    const today = day(now());
    const rows = (list, kind) =>
      list.map((row) => ({
        key: `${kind}:${row.flight}:${row.planned}`,
        time: clock(row.planned),
        tomorrow: day(row.planned) !== today ? t('tomorrow') : '',
        destination: bilingual(row.place) || '—',
        status: row.canceled
          ? t('Cancelled')
          : row.delayMinutes > 0
            ? t('{time} (+{minutes} min)', {
                time: clock(row.expected),
                minutes: row.delayMinutes,
              })
            : // Swedavia's own screen line (Boarding, Go to gate) first.
              bilingual(row.remark) || bilingual(row.status),
        late: row.canceled || row.delayMinutes > 0,
        detail: [
          row.flight,
          row.airline,
          row.terminal,
          row.gate ? t('gate {gate}', { gate: row.gate }) : null,
        ]
          .filter(Boolean)
          .join(' · '),
      }));
    // Ordinary lanes only: fast track is for the few with a pass.
    const queues = (security) =>
      (security ?? [])
        .filter((queue) => !queue.fastTrack)
        .map((queue) => ({
          key: queue.name,
          label: queue.terminal || '',
          value: t('{minutes} min', { minutes: queue.minutes }),
          busy: queue.overflow || queue.minutes >= 15,
        }));
    return airports.map((airport) => ({
      key: airport.iata,
      title: t('Flights at {airport}', { airport: airport.name }),
      security: queues(airport.security),
      boards: [
        {
          key: 'departures',
          label: t('Departures'),
          icon: 'flight_takeoff',
          empty: t('No upcoming departures'),
          items: rows(airport.departures, 'departures'),
        },
        {
          key: 'arrivals',
          label: t('Arrivals'),
          icon: 'flight_land',
          empty: t('No upcoming arrivals'),
          items: rows(airport.arrivals, 'arrivals'),
        },
      ],
    }));
  }

  /**
   * Tonight's northern lights at the town: the chance, the forecast Kp
   * against what the latitude needs, the clouds and the darkest best hour;
   * and whether the original's aurora oval layer is on.
   */
  function auroraView(outlook) {
    if (!outlook?.level) return null;
    if (outlook.level === 'none')
      return {
        level: 'none',
        title: t('Northern lights: no dark sky tonight'),
        detail: '',
        layerOn: Boolean(dataManager?.isEnabled?.('aurora')),
      };
    return {
      level: outlook.level,
      title: t('Northern lights tonight: {chance}', {
        chance: t(AURORA_CHANCES[outlook.level]),
      }),
      detail: [
        outlook.maxKp !== null
          ? t('Kp {kp} forecast, {need} is enough here', {
              kp: oneDecimal(outlook.maxKp),
              need: outlook.requiredKp,
            })
          : null,
        outlook.scale,
        outlook.cloudPct !== null
          ? t('{pct} % cloud', { pct: outlook.cloudPct })
          : null,
        outlook.dark
          ? t('dark {from}–{to}', {
              from: clock(outlook.dark.from),
              to: clock(outlook.dark.to),
            })
          : null,
        outlook.best
          ? t('best around {time}', { time: clock(outlook.best) })
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
      layerOn: Boolean(dataManager?.isEnabled?.('aurora')),
      camera: cameraView(),
    };
  }

  /**
   * The newest picture from the Kiruna all-sky camera for a town under the
   * same sky, while it is dark there; null otherwise. Asked once a minute.
   */
  function cameraView() {
    if (!city) return null;
    const [lon, lat] = city.point;
    const km = kmBetween(lat, lon, KIRUNA_CAMERA.lat, KIRUNA_CAMERA.lon);
    if (km > CAMERA_RADIUS_KM) return null;
    const at = now();
    if (
      solarElevation(KIRUNA_CAMERA.lat, KIRUNA_CAMERA.lon, at) >=
      CAMERA_DARK_ELEVATION
    )
      return null;
    return {
      // A new picture every few minutes: each is about half a megabyte.
      src: `/api/kiruna-allsky?at=${Math.floor(at / CAMERA_REFRESH_MS)}`,
      title: t('The sky over Kiruna (all-sky camera, {km} km away)', {
        km: whole(km),
      }),
      credit: CAMERA_CREDIT,
      sourceUrl: 'https://firmament.irf.se',
    };
  }

  /**
   * Trafikverket's speed camera sites within the route's radius of the town,
   * the nearest few listed; null without the Trafikverket key.
   */
  /** The town's local P4 channel, as a link to its page at Sveriges Radio. */
  function radioView() {
    const channel = localP4Channel(city);
    return channel
      ? {
          label: t('{channel} at Sveriges Radio', { channel: channel.name }),
          url: channel.url,
        }
      : null;
  }

  function camerasView(cameras) {
    if (!Number.isFinite(cameras?.count)) return null;
    return {
      title: cameras.count
        ? tn(
            cameras.count,
            '{count} speed camera within {km} km',
            '{count} speed cameras within {km} km',
            { km: cameras.radiusKm },
          )
        : t('No speed cameras within {km} km', { km: cameras.radiusKm }),
      items: (cameras.nearest ?? []).map((camera) => ({
        key: camera.id,
        road: camera.road || '',
        name: camera.name,
        detail: [
          facingText(camera.bearing),
          t('{km} km', { km: oneDecimal(camera.km) }),
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    };
  }

  /**
   * Point a speed camera out: the layer on, a look at the site from the
   * south, and its card on the map.
   */
  async function showCamera(id) {
    const camera = live?.cameras?.nearest?.find((row) => row.id === id);
    if (!camera) return false;
    stopOrbit();
    const [lon, lat] = camera.point;
    findCamera(host)?.flyTo(
      { lon, lat: lat - CAMERA_VIEW_SOUTH_DEG, height: CAMERA_VIEW_HEIGHT_M },
      {
        orientation: { heading: 0, pitch: toRadians(-40), roll: 0 },
        durationS: 2,
      },
    );
    await dataManager?.setEnabled?.('speed-cameras', true, { origin: 'user' });
    const layer = dataManager?.layers?.get?.('speed-cameras')?.module;
    // The first read of the sites may still be on its way: wait for it, and
    // give up at once when it has failed.
    return pollUntil(
      () => {
        if (destroyed || layer?.selectById?.(id)) return true;
        return layer?.getStats?.().error ? false : undefined;
      },
      { timeoutMs: CAMERA_CARD_WAIT_MS },
    );
  }

  /**
   * Each virus's trend at the town's treatment plants: one column per plant
   * (the Stockholm area has four), never a level to compare with other towns.
   */
  function wastewaterView(plants) {
    if (!plants?.length) return null;
    const several = plants.length > 1;
    // The plants may be a week apart: "Nov 2–9" then.
    const dates = plants.map((plant) => plant.latest).sort();
    // The month in full: an abbreviation's own full stop would double the
    // note's.
    const dayOf = (date) =>
      new Intl.DateTimeFormat(getLocale(), {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }).format(Date.parse(date));
    const sampled =
      dates[0] === dates.at(-1)
        ? dayOf(dates[0])
        : `${dayOf(dates[0])}–${dayOf(dates.at(-1))}`;
    // The folded block's one line: what rises at any of the town's plants.
    const rising = WASTEWATER_VIRUSES.filter(([virus]) =>
      plants.some((plant) =>
        plant.viruses.some(
          (row) =>
            row.virus === virus &&
            (row.trend === 'rising' || row.trend === 'detected'),
        ),
      ),
    ).map(([virus, label]) =>
      virus === 'covid' || virus === 'rsv' ? label : t(label),
    );
    return {
      title: t('Viruses in wastewater'),
      summary: rising.length
        ? t('Rising or newly found: {viruses}', { viruses: rising.join(', ') })
        : t('Nothing rising'),
      columns: several
        ? plants.map((plant) => ({
            key: plant.key,
            name: plant.plant ?? plant.place,
          }))
        : [],
      rows: WASTEWATER_VIRUSES.map(([virus, label]) => ({
        key: virus,
        label: virus === 'covid' || virus === 'rsv' ? label : t(label),
        cells: plants.map((plant) => {
          const trend =
            plant.viruses.find((row) => row.virus === virus)?.trend ?? null;
          const [symbol, words] = WASTEWATER_TRENDS[trend] ?? ['', ''];
          return {
            key: plant.key,
            trend,
            symbol,
            text: words ? t(words) : '—',
            short: several,
          };
        }),
      })),
      note: t(
        'Sample {date}. Each trend compares the newest sample with the two before at the same plant. A single sample can vary a lot; this is no count of people who are ill, and towns are not compared. The laboratory’s method is still being developed.',
        { date: sampled },
      ),
      // Arrows alone in several columns: what each stands for.
      legend: several
        ? Object.values(WASTEWATER_TRENDS)
            .map(([symbol, words]) => `${symbol} ${t(words)}`)
            .join(' · ')
        : '',
      // CC BY 4.0 asks that changes are said: the trends are the app's own.
      credit: `${WASTEWATER_CREDIT} · ${t('trends computed by the app')}`,
      creditUrl: 'https://www.pathogens.se/dashboards/slu-wastewater/',
    };
  }

  /**
   * Krisinformation.se for the town: its active alerts (VMA) and the newest
   * news for it, its county or the whole country; null until read.
   */
  function krisView(kris) {
    if (!kris) return null;
    const when = (ms) =>
      ms
        ? new Intl.DateTimeFormat(getLocale(), {
            timeZone: 'Europe/Stockholm',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }).format(ms)
        : '';
    const scope = (message) =>
      message.national
        ? t('All of Sweden')
        : message.areas
            .map((area) => area.name)
            .filter(Boolean)
            .slice(0, 2)
            .join(', ');
    return {
      title: 'Krisinformation.se', // i18n-ignore: provider name
      vmas: kris.vmas.map((message) => ({
        key: message.id,
        headline: message.headline,
        text: message.preamble ?? '',
        meta: [scope(message), when(message.published)]
          .filter(Boolean)
          .join(' · '),
        url: message.web,
      })),
      news: kris.news.map((message) => ({
        key: message.id,
        headline: message.headline,
        meta: [when(message.published), scope(message)]
          .filter(Boolean)
          .join(' · '),
        url: message.web,
      })),
      // "No messages" only from news that was read.
      empty: !kris.newsRead
        ? t('The news from Krisinformation.se could not be read')
        : kris.vmas.length || kris.news.length
          ? ''
          : t('No messages from Krisinformation.se for the town'),
    };
  }

  /** The next camera picture is asked for only while it is on screen. */
  function scheduleCamera() {
    if (cameraTimer) clearTimeout(cameraTimer);
    cameraTimer = null;
    if (destroyed || !city || !live?.aurora || !wantsLive() || !cameraView())
      return;
    cameraTimer = setTimeout(
      render,
      CAMERA_REFRESH_MS - (now() % CAMERA_REFRESH_MS) + 1_000,
    );
  }

  function render() {
    if (destroyed) return;
    scheduleCamera();
    if (!city) {
      publish(null);
      return;
    }
    publish({
      code: city.code,
      name: city.name,
      subtitle: [
        t('{name} municipality', { name: city.municipality }),
        city.county,
      ]
        .filter(Boolean)
        .join(' · '),
      visits: visitLine(),
      coatOfArms: facts?.town?.coatOfArmsCredit ? facts.town.coatOfArms : null,
      coatOfArmsCredit: armsCredit(facts?.town?.coatOfArmsCredit),
      status,
      error: status === 'error' ? t('Facts unavailable right now') : '',
      tab,
      tabs: TABS.map(([id, label]) => ({
        id,
        label: t(label),
        active: id === tab,
      })),
      about: facts ? aboutView() : null,
      people: facts ? peopleView() : null,
      society: facts ? societyView() : null,
      stats: tab === 'stats' ? statsView() : null,
      now: nowView(),
      sights: tab === 'sights' ? sightsView() : null,
      pass: passView(),
      arrival: arrivalView(),
      // Provider names; the live transport ones only once they show.
      source: [
        'SCB · Kolada · Valmyndigheten · Wikidata · Wikipedia · SMHI · Polisen', // i18n-ignore: provider names
        live?.transit?.trains?.station ||
        Number.isFinite(live?.transit?.queues?.routes) ||
        Number.isFinite(live?.transit?.incidents?.count)
          ? 'Trafikverket' // i18n-ignore: provider name
          : null,
        live?.transit?.flights?.airports?.length ? 'Swedavia' : null, // i18n-ignore: provider name
        live?.transit?.local?.stop ? 'Trafiklab (CC BY 4.0)' : null, // i18n-ignore: provider name
        live?.brief?.weather && !fromSmhi(live.brief) ? 'Open-Meteo' : null, // i18n-ignore: provider name
        live?.kris ? 'Krisinformation.se' : null, // i18n-ignore: provider name
        live?.aurora?.level ? 'NOAA SWPC' : null, // i18n-ignore: provider name
        live?.cameras &&
        !live?.transit?.trains?.station &&
        !Number.isFinite(live?.transit?.queues?.routes) &&
        !Number.isFinite(live?.transit?.incidents?.count)
          ? 'Trafikverket' // i18n-ignore: provider name
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
    });
  }

  const disconnect = connect({
    setTab(id) {
      if (!TABS.some(([tabId]) => tabId === id)) return;
      tab = id;
      if (liveIsDue()) void loadLive();
      if (id !== 'sights') chosenSight = null;
      loadTab();
      drawSights();
      render();
    },
    chooseSight: (id) => chooseSight(id),
    clearSight() {
      chosenSight = null;
      drawSights();
      render();
    },
    flyIn,
    dismissArrival() {
      closeArrival();
      render();
    },
    showCamera: (id) => showCamera(id),
    // The original's aurora oval (NOAA OVATION) on the map.
    async showAurora() {
      await dataManager?.setEnabled?.('aurora', true, { origin: 'user' });
      render();
    },
    toggleCinematic() {
      passport.cinematic = !passport.cinematic;
      if (!passport.cinematic) stopOrbit();
      savePassport(storage, passport);
      render();
    },
    togglePassMap() {
      passport.showMap = !passport.showMap;
      savePassport(storage, passport);
      renderJourney();
      render();
    },
  });

  renderJourney();
  const removeLocaleListener = onLocaleChange(render);
  watchPanelOnce();
  const removeMoveEnd = findCamera(host)?.on('moveEnd', () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void visit(), SETTLE_DELAY_MS);
  });
  // A view that is already over a town counts as a visit.
  timer = setTimeout(() => void visit(), SETTLE_DELAY_MS);

  return {
    /** The town presented now, or null. */
    get city() {
      return city;
    },
    visit,
    destroy() {
      destroyed = true;
      if (timer) clearTimeout(timer);
      if (cameraTimer) clearTimeout(cameraTimer);
      request?.abort();
      liveRequest?.abort();
      removeMoveEnd?.();
      removeLocaleListener();
      stopWatchingPanel?.();
      stopOrbit();
      disposeJourney();
      sightsRequest?.abort();
      sightsLayer.destroy();
      disconnect();
      publish(null);
    },
  };
}

/**
 * Whether the CITY panel shows its contents: there, and not folded. On a
 * phone it shows only in the Context sheet (mobileSheets.js); with the sheet
 * closed the shell hides it.
 */
function panelIsOpen(documentRef) {
  const panel = documentRef?.getElementById?.(PANEL_ID);
  if (!panel || panel.classList?.contains('collapsed')) return false;
  const body = documentRef?.body;
  return (
    !body?.classList?.contains(MOBILE_SHELL_CLASS) ||
    body.getAttribute?.(MOBILE_SHEET_ATTR) === 'context'
  );
}

/**
 * Tell when the CITY panel folds or unfolds, or (on a phone) the Context
 * sheet opens or closes. Gives a function that stops telling, or null while
 * there is no panel (or nothing to watch it with).
 */
function watchPanelClass(documentRef, onChange) {
  const panel = documentRef?.getElementById?.(PANEL_ID);
  const Observer =
    documentRef?.defaultView?.MutationObserver ?? globalThis.MutationObserver;
  if (!panel || !Observer) return null;
  const observer = new Observer(() => onChange());
  observer.observe(panel, { attributes: true, attributeFilter: ['class'] });
  if (documentRef.body)
    observer.observe(documentRef.body, {
      attributes: true,
      attributeFilter: ['class', MOBILE_SHEET_ATTR],
    });
  return () => observer.disconnect();
}

/**
 * A picture's credit line and its file page: the author and the licence, as
 * CC BY and CC BY-SA ask, from the server's reading of the file's metadata.
 * @param {{author?: string, licence?: string, page?: string}|null} credit
 * @param {'photo'|'arms'} kind
 * @returns {{text: string, url: string}|null}
 */
function imageCreditView(credit, kind) {
  if (!credit?.licence || !credit.page) return null;
  const values = {
    author: credit.author || 'Wikimedia Commons', // i18n-ignore: site name
    licence: credit.licence,
  };
  return {
    text:
      kind === 'arms'
        ? t('Coat of arms: {author} · {licence}', values)
        : t('Photo: {author} · {licence}', values),
    url: credit.page,
  };
}

export const photoCredit = (credit) => imageCreditView(credit, 'photo');
export const armsCredit = (credit) => imageCreditView(credit, 'arms');

/**
 * The Wikimedia Commons page of an image address, where its author and its
 * licence stand; null for an address that is not a Commons file.
 */
export function commonsPage(address) {
  let url;
  try {
    url = new URL(String(address ?? ''));
  } catch {
    return null;
  }
  let name = null;
  if (url.hostname === 'commons.wikimedia.org')
    name = /\/wiki\/Special:FilePath\/([^?#]+)/.exec(url.pathname)?.[1];
  else if (
    // Wikipedia's thumbnails come from either host.
    ['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname) &&
    url.pathname.startsWith('/wikipedia/commons/')
  )
    // A thumbnail's own name follows the file's: ".../Name.jpg/320px-Name.jpg".
    name = url.pathname
      .split('/')
      .filter(
        (part) =>
          part && !/^(?:lossy-|lossless-)?(?:page\d+-)?\d+px-/.test(part),
      )
      .at(-1);
  return name ? `https://commons.wikimedia.org/wiki/File:${name}` : null;
}

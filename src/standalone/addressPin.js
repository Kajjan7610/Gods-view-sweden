/**
 * Swedish fork: a pin where a place picked in the search box is. When the
 * search box takes the camera to a house address, a shop or another single
 * place (`geocodeNavigationMode` in src/locations.js answers 'precise-place'),
 * or to typed coordinates, a pin marks the exact point, so in a dense street
 * the house can be told from its neighbours: a head drawn over the
 * buildings on a needle that rises from the ground, a ring round the head
 * that pulses three times as the camera arrives and then stays still, and a
 * label with the place as its row named it, where its position came from and
 * a × that takes the pin away. Towns, districts, regions, streets, airports
 * and natural features are framed areas and get none; nor does a place only
 * Google's geocoder found, whose answers are not drawn on this map.
 *
 * It is the standalone app's picked places (the `placePicks` option of
 * createApplicationControls, src/app/controls.js), handed over by
 * src/standalone/controls.js. One pin at a time, until the next place pick in
 * the search box (which may put up a new one), a click on its label, the
 * label's button in the list of visible map targets, or the app's end. Rows
 * that are no place (a layer, an aircraft, a command) leave it.
 *
 * Drawn through the renderer's ports alone: three draw sets (needle, head,
 * ring) and one card on the world-overlay host. The ground under it is the
 * app's terrain, never Google's 3D mesh: the Re:Earth height of the ground
 * floor's ~111 m cell from the app's terrain service, asked for once through
 * the ground floor when the service does not have it, else the globe's own
 * terrain tiles while the globe shows. Under the 3D tiles the pin stays
 * hidden until the cell's height comes, and when none can be had there is no
 * pin rather than one at a made-up height. On the globe it goes up at the
 * globe's height and moves to the cell's when that comes. Nothing is clamped,
 * sampled, picked or draped against the tiles, and the ground floor's own
 * read, which prefers heights sampled from the mesh under the 3D tiles, is
 * not used. The head and the ring are drawn over everything, depth test off;
 * the needle is an ordinary line, hidden where a building stands in front of
 * it, so it rises out of the right roof and not out of the house in front.
 *
 * Nothing about the place is looked up: no reverse lookup, no building, no
 * nearby anything; the pin has the spot and the name the search had. Nothing
 * is stored, put in the address or logged. Nothing runs while no pin is
 * shown. The pulse holds the render loop for its three seconds only, reading
 * the height again as terrain streams in; after it, and once the cell's
 * height has come, nothing animates, times or asks for frames.
 */
import { onLocaleChange, t } from '../i18n/index.js';
import { fromDegrees } from '../geo/ellipsoid.js';
import { geocodeNavigationMode } from '../locations.js';
import { heightsOf } from '../queries/heights.js';
import { drawOf, findFrame, findGlobe } from '../render/rendererOf.js';
import { inputFor } from '../input/dispatcher.js';
import { overlayHost } from '../app/layers/overlayHost.js';
import { WORLD_OVERLAY_STYLE } from '../overlays/worldOverlayTokens.js';
import {
  governorRequestRender,
  holdContinuousRender,
  releaseContinuousRender,
} from '../renderGovernor.js';

/** The pin's world-overlay source, and its hold on the render loop. */
export const ADDRESS_PIN_ID = 'address-pin';

/** How a single place is framed (geocodeNavigationMode). */
const PRECISE = 'precise-place';

/**
 * Geocoders whose answers are OpenStreetMap data (src/search/defaults.js
 * names them): a place a lookup found through one gets a pin, credited.
 */
const OSM_GEOCODERS = new Set(['photon', 'nominatim']);

/** Metres from the ground to the head: above most roofs in a Swedish town. */
export const NEEDLE_M = 40;

/** Pulses as the camera arrives, each this long; then the ring rests. */
export const PULSES = 3;
export const PULSE_MS = 1000;
/** The most frames a second the pulse asks for. */
const PULSE_FPS = 30;
/** The ring's scale as a pulse starts and as it ends, and its alpha at rest. */
const RING_FROM = 0.6;
const RING_TO = 1.8;
export const RING_REST = Object.freeze({ scale: 1, alpha: 0.85 });
/** A height moved by less than this, metres, is not drawn again. */
const HEIGHT_STEP_M = 0.5;

/** Sizes in CSS pixels: the head, the ring at rest, the label's gap. */
const HEAD_PX = 14;
const RING_PX = 44;
const LABEL_GAP_PX = 24;

/**
 * Text widths that keep the label inside a 320 px wide phone screen: its
 * title (with the ×) and its line in the overlay's monospace fonts; a wide
 * (CJK) character counts twice.
 */
const TITLE_UNITS = 32;
const LINE_UNITS = 44;

/** The annotation pin's colours (src/annotations/worldAnnotationRenderer.js). */
const HEAD_COLOR = Object.freeze([0x8b / 255, 0xe9 / 255, 1, 1]);
const OUTLINE_COLOR = Object.freeze([1, 1, 1, 0.95]);
const NEEDLE_COLOR = Object.freeze([0x6b / 255, 0xe8 / 255, 1, 0.9]);

/** The ring: the overlay's accent on a dark edge, so it reads on bright roofs. */
const RING_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
    '<circle cx="32" cy="32" r="27" fill="none" stroke="rgba(4,12,16,0.7)" stroke-width="6"/>' +
    `<circle cx="32" cy="32" r="27" fill="none" stroke="${WORLD_OVERLAY_STYLE.accent}" stroke-width="3"/>` +
    '</svg>',
)}`;

/**
 * The label card: shown above the head, kept over every other card. The
 * world-overlay host hit-tests a card whole (its painted box), so the whole
 * card, × and all, is what takes the pin away.
 */
const CARD_BASE = Object.freeze({
  selected: true,
  priority: Number.MAX_SAFE_INTEGER,
  gapPx: LABEL_GAP_PX,
  verticalOnly: true,
  placement: 'above',
  // Hit-testable: a click on the card takes the pin away and is not the map's.
  interactive: true,
  accent: WORLD_OVERLAY_STYLE.accent,
});
const CARD_HOST_OPTIONS = Object.freeze({
  cohortLimit: 1,
  collisionCapacity: 1,
  moving: false,
});

/** One line of text, its whitespace runs single spaces. */
const oneLine = (value) =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();

/** Wide (CJK, Hangul, full-width) code points, drawn about twice as wide. */
const WIDE_RANGES = Object.freeze([
  [0x1100, 0x115f],
  [0x2e80, 0xa4cf],
  [0xac00, 0xd7a3],
  [0xf900, 0xfaff],
  [0xfe30, 0xfe4f],
  [0xff00, 0xff60],
  [0xffe0, 0xffe6],
  [0x20000, 0x3fffd],
]);

/** How wide a character is drawn, in units: a wide one two, any other one. */
const widthOf = (char) => {
  const code = char.codePointAt(0);
  return WIDE_RANGES.some(([from, to]) => code >= from && code <= to) ? 2 : 1;
};

/** `text` cut to `units` wide, ending in "…" when cut. */
export function fitText(text, units) {
  const chars = [...text];
  if (chars.reduce((sum, char) => sum + widthOf(char), 0) <= units) return text;
  // What fits beside the ellipsis, which takes one unit.
  let end = 0;
  for (let used = 0; end < chars.length; end++) {
    used += widthOf(chars[end]);
    if (used > units - 1) break;
  }
  return `${chars.slice(0, end).join('').trimEnd()}…`;
}

/** Coordinates as the search box's coordinate row writes them. */
export function coordinatesLabel(lat, lon) {
  return `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(4)}°${lon >= 0 ? 'E' : 'W'}`;
}

/** A text's words, lower case: runs of letters and digits. */
const wordsOf = (text) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Whether `words` holds `run`, its words one after another. */
function holdsRun(words, run) {
  if (!run.length) return false;
  for (let at = 0; at + run.length <= words.length; at++)
    if (run.every((word, i) => words[at + i] === word)) return true;
  return false;
}

/**
 * A suggestion's name with its town, the first place in its detail
 * ("Västerås, Västmanland, Sverige"), unless the name names the town already
 * in whole words: "Uppsalavägen 1" is not in Uppsala by its name.
 */
export function withTown(name, detail) {
  const town = oneLine(String(detail ?? '').split(',')[0]);
  return town && !holdsRun(wordsOf(name), wordsOf(town))
    ? `${name}, ${town}`
    : name;
}

/**
 * The pin a picked place gets, or null. A place is the search box's own
 * description (`placePicks`, docs/CODE-BOUNDARIES.md): a suggestion from
 * Photon gets one when its kinds frame it as a single place, typed
 * coordinates always, and a line looked up as typed when the lookup framed
 * it as a single place and found it in OpenStreetMap (Photon, Nominatim).
 * One Google found, or a service not named, bundled towns and presets,
 * areas, and anything without a valid spot or a name get none.
 * @param {?{name?: string, detail?: ?string, lat?: number, lon?: number,
 *   types?: string[], navigationMode?: string, provider?: ?string,
 *   source?: ?string}} place
 * @returns {?{lat: number, lon: number, title: string,
 *   credit: ?'openstreetmap'}}
 */
export function pinFor(place) {
  if (!place || typeof place !== 'object') return null;
  // Numbers only: a missing spot is no spot, never 0°.
  const { lat, lon } = place;
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  )
    return null;
  if (place.source === 'typed')
    return { lat, lon, title: coordinatesLabel(lat, lon), credit: null };
  const name = oneLine(place.name);
  if (!name) return null;
  if (place.source === 'photon') {
    // Kinds unknown (a place kept before they were): no telling an area.
    if (!Array.isArray(place.types)) return null;
    if (geocodeNavigationMode(place.types) !== PRECISE) return null;
    return {
      lat,
      lon,
      title: withTown(name, place.detail),
      credit: 'openstreetmap',
    };
  }
  if (
    place.source === 'lookup' &&
    place.navigationMode === PRECISE &&
    OSM_GEOCODERS.has(place.provider)
  )
    return { lat, lon, title: name, credit: 'openstreetmap' };
  return null;
}

/**
 * The label card for a pin at `position` (ECEF), in the reader's language.
 * @param {{title: string, credit: ?string}} pin
 * @param {{x: number, y: number, z: number}} position
 * @param {() => unknown} remove Takes the pin away.
 */
export function pinCard(pin, position, remove) {
  return {
    ...CARD_BASE,
    id: ADDRESS_PIN_ID,
    position,
    // The × says the card takes the pin away; the whole card is its target.
    title: `${fitText(pin.title, TITLE_UNITS - 3)}  ×`,
    details:
      pin.credit === 'openstreetmap'
        ? [fitText(t('© OpenStreetMap contributors'), LINE_UNITS)]
        : [],
    accessibilityLabel: t('Remove the pin at {place}', { place: pin.title }),
    activate: () => {
      remove();
      // The list of map targets announces an accepted activation as
      // focusing it; taking the pin away focuses nothing.
      return false;
    },
  };
}

/** A real ground height: finite, on Earth, and not the bare ellipsoid's 0. */
const isGround = (height) =>
  Number.isFinite(height) && height !== 0 && height > -500 && height < 9000;

/**
 * The address pin (`placePicks`, src/app/controls.js). Making one draws,
 * listens to and asks nothing; each picked place's pin is made then.
 * @param {object} options
 * @param {object} options.viewer The scene object the renderer draws.
 * @param {?{cachedRealEllipsoidalGround?: (lat: number, lon: number) => ?number}} [options.terrain]
 *   The application's terrain service (`operations.surface.terrain`): its
 *   Re:Earth heights, read from its cache.
 * @param {?{resolveGroundFloorCells?: (points: Array<{lat: number, lon: number}>,
 *   options?: {signal?: AbortSignal}) => Promise<void>,
 *   coarseFloorCoord?: (lat: number, lon: number) => {lat: number, lon: number}}} [options.ground]
 *   The application's ground floor (`operations.surface.groundFloor`), which
 *   asks the terrain service for a cell's height.
 * @param {object} [options.overlay] The world-overlay host.
 * @param {(viewer: object) => {onOverlayClick: Function}} [options.input]
 * @param {{hold: Function, release: Function, request: Function}} [options.render]
 *   The render governor.
 * @param {() => number} [options.now] The clock when a frame gives none.
 * @returns {{picked: (place: ?object) => void, clear: () => void,
 *   destroy: () => void}}
 */
export function createAddressPin({
  viewer,
  terrain = null,
  ground = null,
  overlay = overlayHost,
  input = (scene) => inputFor(scene),
  render = {
    hold: holdContinuousRender,
    release: releaseContinuousRender,
    request: governorRequestRender,
  },
  now = () => globalThis.performance?.now?.() ?? Date.now(),
} = {}) {
  let shown = null;
  let destroyed = false;

  /** The ground floor's ~111 m cell holding the point. */
  function cellOf(lat, lon) {
    const cell = ground?.coarseFloorCoord?.(lat, lon);
    return Number.isFinite(cell?.lat) && Number.isFinite(cell?.lon)
      ? cell
      : { lat: Number(lat.toFixed(3)), lon: Number(lon.toFixed(3)) };
  }

  /**
   * The terrain service's Re:Earth height at the point, else at its cell
   * (the one the ground floor asks for), or null. The ground floor's own
   * read is not used: under the 3D tiles it prefers heights from the mesh.
   */
  function cachedTerrain(lat, lon) {
    const read = terrain?.cachedRealEllipsoidalGround;
    if (typeof read !== 'function') return null;
    try {
      const exact = read(lat, lon);
      if (isGround(exact)) return exact;
      const cell = cellOf(lat, lon);
      const height = read(cell.lat, cell.lon);
      return isGround(height) ? height : null;
    } catch {
      return null;
    }
  }

  /**
   * The globe's own terrain under the point while the globe shows, or null;
   * a hidden globe's tiles may be coarse or stale, and are not read.
   */
  function globeTerrain(lat, lon) {
    let shownGlobe = true;
    try {
      shownGlobe = findGlobe(viewer)?.isGlobeVisible?.() !== false;
    } catch {
      shownGlobe = true;
    }
    if (!shownGlobe) return null;
    const drawn = heightsOf(viewer).now({ lon, lat }, { against: 'terrain' });
    return isGround(drawn) ? drawn : null;
  }

  /** The real ground under the point: the Re:Earth cell first, or null. */
  const realGround = (lat, lon) =>
    cachedTerrain(lat, lon) ?? globeTerrain(lat, lon);

  const ringItem = (pin, { scale, alpha }) => ({
    id: 'ring',
    pos: { lon: pin.lon, lat: pin.lat, height: pin.ground + NEEDLE_M },
    height: 'absolute',
    image: RING_IMAGE,
    size: [RING_PX, RING_PX],
    scale,
    alpha,
    disableDepthTest: Number.POSITIVE_INFINITY,
    pickable: false,
  });

  /** Needle, head and label where the pin's ground now is. */
  function place(pin) {
    const top = pin.ground + NEEDLE_M;
    pin.sets.needle.set([
      {
        id: 'needle',
        positions: [
          fromDegrees(pin.lon, pin.lat, pin.ground),
          fromDegrees(pin.lon, pin.lat, top),
        ],
        widthPx: 2,
        mode: '3d',
        style: { kind: 'solid', color: NEEDLE_COLOR },
        pickable: false,
      },
    ]);
    pin.sets.head.set([
      {
        id: 'head',
        pos: { lon: pin.lon, lat: pin.lat, height: top },
        height: 'absolute',
        pixelSize: HEAD_PX,
        color: HEAD_COLOR,
        outlineColor: OUTLINE_COLOR,
        outlineWidth: 3,
        disableDepthTest: Number.POSITIVE_INFINITY,
        pickable: false,
      },
    ]);
    pin.sets.ring.set([ringItem(pin, pin.ringLook)]);
    publishCard(pin);
  }

  function publishCard(pin) {
    const position = fromDegrees(pin.lon, pin.lat, pin.ground + NEEDLE_M);
    overlay.setEntries(
      ADDRESS_PIN_ID,
      [pinCard(pin, position, () => remove(pin))],
      CARD_HOST_OPTIONS,
    );
  }

  /** The real ground read again; a new height moves the pin there. */
  function followGround(pin) {
    const real = realGround(pin.lat, pin.lon);
    if (real === null || Math.abs(real - pin.ground) < HEIGHT_STEP_M)
      return false;
    pin.ground = real;
    place(pin);
    return true;
  }

  function stepPulse(pin, time) {
    if (pin !== shown) return;
    const at = Number.isFinite(time?.now) ? time.now : now();
    pin.startedAt ??= at;
    const elapsed = at - pin.startedAt;
    if (elapsed >= PULSES * PULSE_MS) {
      endPulse(pin);
      return;
    }
    followGround(pin);
    // Each pulse widens and fades the ring, easing out, then starts again.
    const phase = (elapsed % PULSE_MS) / PULSE_MS;
    const eased = 1 - (1 - phase) ** 2;
    pin.ringLook = {
      scale: RING_FROM + (RING_TO - RING_FROM) * eased,
      alpha: 1 - 0.8 * eased,
    };
    pin.sets.ring.upsert([ringItem(pin, pin.ringLook)]);
  }

  /** The ring comes to rest; nothing is held, listened to or asked after. */
  function endPulse(pin) {
    stopPulse(pin);
    pin.ringLook = RING_REST;
    followGround(pin);
    pin.sets.ring.upsert([ringItem(pin, RING_REST)]);
    render.request(ADDRESS_PIN_ID);
  }

  function stopPulse(pin) {
    if (!pin.offFrame) return;
    pin.offFrame();
    pin.offFrame = null;
    render.release(ADDRESS_PIN_ID);
  }

  function startPulse(pin) {
    let frame = null;
    try {
      frame = findFrame(viewer);
    } catch {
      frame = null;
    }
    // Without frames there is nothing to pulse in: the ring rests.
    if (!frame) {
      pin.ringLook = RING_REST;
      pin.sets.ring.upsert([ringItem(pin, RING_REST)]);
      return;
    }
    pin.offFrame = frame.on('preRender', (time) => stepPulse(pin, time));
    render.hold(ADDRESS_PIN_ID, { maxFps: PULSE_FPS });
    render.request(ADDRESS_PIN_ID);
  }

  /** A click on the label's card takes the pin away. */
  function listenForClicks(pin) {
    let clicks = null;
    try {
      clicks = input(viewer) ?? null;
    } catch {
      clicks = null;
    }
    if (typeof clicks?.onOverlayClick !== 'function') return;
    pin.offClick = clicks.onOverlayClick((event) => {
      if (pin !== shown) return false;
      const at = event?.screenPosition;
      if (overlay.hitTest?.(at?.x, at?.y)?.sourceId !== ADDRESS_PIN_ID)
        return false;
      remove(pin);
      return true;
    });
  }

  /** Put the pin up at `height`: drawn, labelled, listening and pulsing. */
  function putUp(pin, height) {
    if (pin !== shown || pin.up) return;
    pin.up = true;
    pin.ground = height;
    try {
      pin.sets.needle = pin.draw.lines({
        id: `${ADDRESS_PIN_ID}:needle`,
        pickable: false,
      });
      pin.sets.ring = pin.draw.icons({
        id: `${ADDRESS_PIN_ID}:ring`,
        horizonCull: true,
        pickable: false,
        drawOrder: 1,
      });
      pin.sets.head = pin.draw.points({
        id: `${ADDRESS_PIN_ID}:head`,
        horizonCull: true,
        pickable: false,
        drawOrder: 2,
      });
      overlay.setVisible?.(ADDRESS_PIN_ID, true);
      place(pin);
      // An open label follows the reader's language.
      pin.offLocale = onLocaleChange(() => {
        if (pin === shown) publishCard(pin);
      });
      listenForClicks(pin);
      startPulse(pin);
    } catch {
      // A renderer that cannot draw it shows no pin, and keeps nothing.
      remove(pin);
    }
  }

  /**
   * Ask the ground floor for the pin's cell, the pin's own one request to
   * the app's terrain route; its answer, or its giving up, is the last thing
   * the pin waits for, and taking the pin away lets the wait go.
   */
  function askForGround(pin) {
    const controller = new AbortController();
    pin.waiting = controller;
    let asked = null;
    try {
      asked = ground.resolveGroundFloorCells([{ lat: pin.lat, lon: pin.lon }], {
        signal: controller.signal,
      });
    } catch {
      asked = null;
    }
    Promise.resolve(asked)
      .catch(() => {
        // The ground floor never throws; an error is its giving up.
      })
      .then(() => groundCame(pin));
  }

  /**
   * The ground floor has answered or given up. A pin already up (at the
   * globe's height) moves to the cell's height when one came; a hidden one
   * goes up at it, or at the globe's height read once more, or, with no
   * real height to be had, is no pin at all.
   */
  function groundCame(pin) {
    if (pin !== shown || pin.waiting === null) return;
    pin.waiting = null;
    if (pin.up) {
      if (followGround(pin)) render.request(ADDRESS_PIN_ID);
      return;
    }
    const height = realGround(pin.lat, pin.lon);
    if (height !== null) putUp(pin, height);
    else remove(pin);
  }

  function show(found) {
    const pin = {
      ...found,
      // Thrown when the scene has no draw port: then there is no pin.
      draw: drawOf(viewer),
      ground: 0,
      up: false,
      ringLook: { scale: RING_FROM, alpha: 1 },
      sets: {},
      startedAt: null,
      offFrame: null,
      offClick: null,
      offLocale: null,
      waiting: null,
    };
    shown = pin;
    // The cell's height the terrain service has already (a place lookup, an
    // arrival or an earlier visit brought it): up at once, asking nothing.
    const cached = cachedTerrain(pin.lat, pin.lon);
    if (cached !== null) {
      putUp(pin, cached);
      return;
    }
    const asking = typeof ground?.resolveGroundFloorCells === 'function';
    if (asking) askForGround(pin);
    // On the globe: up at its height now, moved to the cell's when it comes.
    const drawn = globeTerrain(pin.lat, pin.lon);
    if (drawn !== null) putUp(pin, drawn);
    // No real height to be had: no pin. Else hidden until the cell comes.
    else if (!asking) remove(pin);
  }

  /** Take `pin` (by default the one shown) away, with all it holds. */
  function remove(pin = shown) {
    if (!pin || pin !== shown) return;
    shown = null;
    // A height still being brought is not waited for: nobody else waiting,
    // the terrain service drops it.
    pin.waiting?.abort();
    pin.waiting = null;
    stopPulse(pin);
    pin.offClick?.();
    pin.offLocale?.();
    for (const set of Object.values(pin.sets)) {
      try {
        set.dispose();
      } catch {
        // Already gone with its renderer.
      }
    }
    pin.sets = {};
    if (!pin.up) return;
    try {
      overlay.clearSource(ADDRESS_PIN_ID);
      overlay.setVisible?.(ADDRESS_PIN_ID, false);
    } catch {
      // The host went first.
    }
    render.request(ADDRESS_PIN_ID);
  }

  return {
    /**
     * A place pick in the search box has taken the camera to `place`: the
     * last pin goes, and the place gets one if it is a single place or typed
     * coordinates.
     */
    picked(place) {
      if (destroyed) return;
      remove();
      const found = pinFor(place);
      if (!found) return;
      try {
        show(found);
      } catch {
        // No draw port: no pin.
        remove();
      }
    },
    /** Take the pin away. */
    clear() {
      remove();
    },
    /** Take the pin away for good; later picks put up none. */
    destroy() {
      remove();
      destroyed = true;
    },
  };
}

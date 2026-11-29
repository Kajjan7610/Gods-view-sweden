// Swedish fork: the pin a place picked in the search box gets
// (addressPin.js): which picks get one, its label, one at a time, what takes
// it away, the pulse that ends and leaves nothing running, and its height
// from the app's terrain alone: the Re:Earth cell asked of the ground floor
// when the terrain service lacks it, the globe's terrain while the globe
// shows, and no pin at all rather than one at a made-up height. Nothing is
// stored, logged or looked up.
import '../testSupport/registerDom.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale } from '../i18n/index.js';
import { bindFakeDraw } from '../testSupport/fakeDrawPort.mjs';
import { bindFakeCesiumCamera } from '../testSupport/fakeCameraPort.mjs';
import { fromDegrees } from '../geo/ellipsoid.js';
import { searchAndFlyTo } from '../locations.js';
import { createStandalonePlaceSearch } from './placeSearch.js';
import {
  ADDRESS_PIN_ID,
  NEEDLE_M,
  PULSES,
  PULSE_MS,
  RING_REST,
  coordinatesLabel,
  createAddressPin,
  fitText,
  pinCard,
  pinFor,
  withTown,
} from './addressPin.js';

const EXEMPEL = Object.freeze({
  name: 'Exempelgata 79',
  detail: 'Västerås, Västmanlands län, Sverige',
  lat: 59.6113,
  lon: 16.5443,
  types: [],
  source: 'photon',
});
/** Kiruna's church: its ground is about 530 m above the ellipsoid. */
const KIRUNA_KYRKA = Object.freeze({
  name: 'Kiruna kyrka',
  detail: 'Kiruna, Norrbottens län, Sverige',
  lat: 67.8536,
  lon: 20.2318,
  types: [],
  source: 'photon',
});

/** Lets every settled promise's reactions run. */
const flush = () => new Promise((resolve) => setImmediate(resolve));

/**
 * The pin over doubles of the renderer's ports, the world-overlay host, the
 * input dispatcher, the render governor, the terrain service and its ground
 * floor, each recording what it is asked. `cache` holds the terrain
 * service's Re:Earth heights by `"lat,lon"`; a ground floor's asks wait
 * until the test answers them.
 */
function harness({
  globeShown = true,
  terrain = 33.5,
  cache = {},
  frames = true,
  draws = true,
  ground = true,
} = {}) {
  const viewer = {};
  const heightAsks = [];
  const surfaceAsks = [];
  const heights = { terrain };
  const query = {
    sampleHeightNow(point, options) {
      heightAsks.push({ point: { ...point }, options: { ...options } });
      return heights.terrain;
    },
    // Anything that reads the drawn surface (the 3D tiles) is a failure.
    sampleHeight: (...args) => surfaceAsks.push(['sampleHeight', args]),
    clampToSurface: (...args) => surfaceAsks.push(['clampToSurface', args]),
    pick: (...args) => surfaceAsks.push(['pick', args]),
    drillPick: (...args) => surfaceAsks.push(['drillPick', args]),
  };
  const listeners = new Set();
  const frame = {
    on(phase, cb) {
      const entry = { phase, cb };
      listeners.add(entry);
      return () => listeners.delete(entry);
    },
    requestRender() {},
  };
  const globe = { isGlobeVisible: () => globeShown };
  const renderer = { query, globe, ...(frames ? { frame } : {}) };
  let draw = null;
  if (draws) ({ draw } = bindFakeDraw(viewer, renderer));
  const card = { entries: [], visible: null, cleared: 0, writes: 0 };
  let hit = null;
  const overlay = {
    setEntries(source, entries, options) {
      assert.equal(source, ADDRESS_PIN_ID);
      card.entries = entries;
      card.options = options;
      card.writes += 1;
    },
    clearSource(source) {
      assert.equal(source, ADDRESS_PIN_ID);
      card.entries = [];
      card.cleared += 1;
    },
    setVisible(source, visible) {
      card.visible = visible;
    },
    hitTest: () => hit,
  };
  const overlayClicks = new Set();
  const input = () => ({
    onOverlayClick(fn) {
      overlayClicks.add(fn);
      return () => overlayClicks.delete(fn);
    },
  });
  const holds = new Map();
  const requests = [];
  const render = {
    hold: (id, options) => holds.set(id, options),
    release: (id) => holds.delete(id),
    request: (reason) => requests.push(reason),
  };
  // The ground floor (src/services/groundFloor.js): asks for a cell's height
  // and answers when the test settles it (or fails, when it is told to).
  // Its own read prefers the mesh under the 3D tiles: never the pin's.
  const asks = [];
  const meshReads = [];
  const groundFloor = {
    fail: null,
    coarseFloorCoord: (lat, lon) => ({
      lat: Number(lat.toFixed(3)),
      lon: Number(lon.toFixed(3)),
    }),
    resolveGroundFloorCells(points, options = {}) {
      if (groundFloor.fail === 'throw') throw new Error('ground floor down');
      let settle;
      let fail;
      const answered = new Promise((resolve, reject) => {
        settle = resolve;
        fail = reject;
      });
      asks.push({ points, signal: options.signal, settle, fail });
      return answered;
    },
    cachedGroundFloor: (...args) => meshReads.push(args),
    warmGroundFloor: (...args) => meshReads.push(['warm', ...args]),
  };
  const pin = createAddressPin({
    viewer,
    terrain: {
      cachedRealEllipsoidalGround: (lat, lon) => cache[`${lat},${lon}`] ?? null,
    },
    ground: ground ? groundFloor : null,
    overlay,
    input,
    render,
  });
  const set = (kind) => draw?.find(`${ADDRESS_PIN_ID}:${kind}`);
  const item = (kind, id = kind) => set(kind)?.items.get(id);
  return {
    pin,
    draw,
    card,
    cache,
    heights,
    heightAsks,
    surfaceAsks,
    asks,
    groundFloor,
    meshReads,
    holds,
    requests,
    overlayClicks,
    listeners,
    set,
    item,
    /** One frame at loop time `now` (ms). */
    tick(now) {
      for (const entry of [...listeners])
        if (entry.phase === 'preRender') entry.cb({ now });
    },
    /** Every frame of the pulse, and one past it. */
    pulse() {
      for (let at = 0; at <= PULSES * PULSE_MS; at += 250)
        for (const entry of [...listeners])
          if (entry.phase === 'preRender') entry.cb({ now: at });
    },
    /** A click at a spot where the overlay paints `onTop`. */
    click(onTop) {
      hit = onTop;
      let handled = false;
      for (const fn of [...overlayClicks])
        handled ||= fn({ screenPosition: { x: 10, y: 10 } }) === true;
      hit = null;
      return handled;
    },
  };
}

/** Whether the pin has let go of everything it held. */
function assertReleased(h) {
  for (const set of h.draw.sets.values()) assert.equal(set.disposed, true);
  assert.deepEqual(h.card.entries, []);
  assert.equal(h.overlayClicks.size, 0, 'no click listener');
  assert.equal(h.listeners.size, 0, 'no frame listener');
  assert.equal(h.holds.size, 0, 'no hold on the render loop');
  for (const ask of h.asks) assert.equal(ask.signal.aborted, true);
}

test('a picked house, shop or typed spot gets a pin; areas and bundled places none', () => {
  assert.deepEqual(pinFor(EXEMPEL), {
    lat: 59.6113,
    lon: 16.5443,
    title: 'Exempelgata 79, Västerås',
    credit: 'openstreetmap',
  });
  // A shop: Photon gives it no area kind either.
  assert.equal(
    pinFor({ ...EXEMPEL, name: 'ICA Maxi Erikslund' }).title,
    'ICA Maxi Erikslund, Västerås',
  );
  // A town, district, region, country, street, airport, park or natural
  // feature is framed as an area.
  for (const types of [
    ['locality'],
    ['sublocality'],
    ['administrative_area_level_1'],
    ['country'],
    ['route'],
    ['airport'],
    ['park'],
    ['natural_feature'],
  ])
    assert.equal(pinFor({ ...EXEMPEL, types }), null, types[0]);
  // A recent place kept before its kinds were: no telling an area.
  assert.equal(pinFor({ ...EXEMPEL, types: undefined }), null);
  // Typed coordinates are named by their coordinates.
  assert.deepEqual(
    pinFor({
      name: '59.6113, 16.5443',
      lat: 59.6113,
      lon: 16.5443,
      source: 'typed',
    }),
    { lat: 59.6113, lon: 16.5443, title: '59.6113°N 16.5443°E', credit: null },
  );
  // Bundled towns, presets (cities, landmarks) and places of no known
  // source.
  for (const source of ['wikidata', 'preset', null, undefined])
    assert.equal(pinFor({ ...EXEMPEL, source }), null, String(source));
  // No valid spot, no name.
  for (const place of [
    null,
    undefined,
    'Exempelgata 79',
    {},
    { ...EXEMPEL, lat: Number.NaN },
    { ...EXEMPEL, lat: 91 },
    { ...EXEMPEL, lon: -181 },
    { ...EXEMPEL, lat: null },
    { ...EXEMPEL, lon: '16.5443' },
    { ...EXEMPEL, name: '  ' },
  ])
    assert.equal(pinFor(place), null, JSON.stringify(place));
});

test('a line looked up as typed gets a pin only when OpenStreetMap found it as one place, and credits it', () => {
  const looked = {
    name: 'Exempelgata 79 Västerås',
    lat: 59.6113,
    lon: 16.5443,
    navigationMode: 'precise-place',
    source: 'lookup',
  };
  for (const provider of ['photon', 'nominatim'])
    assert.deepEqual(
      pinFor({ ...looked, provider }),
      {
        lat: 59.6113,
        lon: 16.5443,
        title: 'Exempelgata 79 Västerås',
        credit: 'openstreetmap',
      },
      provider,
    );
  // Google's geocoder, Places recovered near the view (no provider), the
  // offline geocoders (none): no pin.
  for (const provider of ['google', null, undefined, 'presets'])
    assert.equal(pinFor({ ...looked, provider }), null, String(provider));
  for (const navigationMode of ['city-overview', 'street-corridor', null])
    assert.equal(
      pinFor({ ...looked, provider: 'photon', navigationMode }),
      null,
      String(navigationMode),
    );
});

test('the place search names the geocoder that found a place, and the lookup passes it on; a place recovered near the view names none', async () => {
  const townHall = {
    geometry: { type: 'Point', coordinates: [16.5446, 59.6107] },
    properties: {
      name: 'Stadshuset',
      city: 'Västerås',
      countrycode: 'se',
      osm_key: 'amenity',
      osm_value: 'townhall',
      type: 'house',
    },
  };
  const googleShaped = {
    status: 'OK',
    results: [
      {
        formatted_address: 'Stadshuset, Västerås',
        types: ['establishment'],
        geometry: { location: { lat: 59.6107, lng: 16.5446 } },
      },
    ],
  };
  // Each request answered by the first route its address holds; any other
  // is a failure, so nothing leaves the test.
  const answering = (routes) => async (url) => {
    const href = String(url);
    for (const [part, body] of routes)
      if (href.includes(part)) return Response.json(body);
    throw new Error(`not stubbed: ${href}`);
  };
  // Keyless: Photon.
  let search = createStandalonePlaceSearch({
    resolveApiKey: () => null,
    fetchImpl: answering([['photon', { features: [townHall] }]]),
  });
  assert.equal((await search.geocode('Stadshuset')).place.provider, 'photon');
  // With Google's key: Google answers first.
  search = createStandalonePlaceSearch({
    resolveApiKey: () => 'key',
    fetchImpl: answering([['/api/google/geocode', googleShaped]]),
  });
  assert.equal((await search.geocode('Stadshuset')).place.provider, 'google');
  // No key and Photon turned off: the app's own Nominatim route.
  search = createStandalonePlaceSearch({
    resolveApiKey: () => null,
    endpoints: { photon: null },
    fetchImpl: answering([
      ['/api/geocode/status', { configured: true }],
      ['/api/geocode', googleShaped],
    ]),
  });
  assert.equal(
    (await search.geocode('Stadshuset')).place.provider,
    'nominatim',
  );
  // The lookup the search box's Enter runs passes the name on.
  const viewer = bindFakeCesiumCamera({
    scene: { globe: null, canvas: { clientWidth: 0, clientHeight: 0 } },
    camera: {
      positionCartographic: {
        longitude: 0.2888,
        latitude: 1.0404,
        height: 1200,
      },
      cancelFlight() {},
      flyTo() {},
      flyToBoundingSphere() {},
      lookAt() {},
      lookAtTransform() {},
    },
  });
  const placeSearch = {
    geocode: async () => ({
      answered: true,
      place: {
        lat: 59.6107,
        lng: 16.5446,
        label: 'Stadshuset, Västerås',
        types: [],
        viewport: null,
        provider: 'photon',
      },
    }),
  };
  const features = { getFocusFootprints: async () => [] };
  let found = await searchAndFlyTo(viewer, 'Stadshuset', {
    placeSearch,
    features,
    recoverNearView: async () => null,
  });
  assert.equal(found.navigationMode, 'precise-place');
  assert.equal(found.provider, 'photon');
  // Recovered near the view (Google Places when configured): no name.
  found = await searchAndFlyTo(viewer, 'Stadshuset', {
    placeSearch,
    features,
    recoverNearView: async () => ({
      lat: 59.6107,
      lon: 16.5446,
      label: 'Stadshuset',
      types: [],
    }),
  });
  assert.equal(found.provider, undefined);
});

test('the title names the town once, in whole words, and coordinates read as the search box writes them', () => {
  assert.equal(
    pinFor({ ...EXEMPEL, name: 'Västerås centralstation' }).title,
    'Västerås centralstation',
  );
  // A street named after the town is not in it by its name.
  assert.equal(
    withTown('Uppsalavägen 1', 'Uppsala, Uppsala län, Sverige'),
    'Uppsalavägen 1, Uppsala',
  );
  assert.equal(
    withTown('Centralvägen 1, Upplands Väsby', 'Upplands Väsby, Stockholm'),
    'Centralvägen 1, Upplands Väsby',
  );
  assert.equal(
    withTown('Vägen till Upplands Väsby', 'Upplands Väsby'),
    'Vägen till Upplands Väsby',
  );
  assert.equal(pinFor({ ...EXEMPEL, detail: null }).title, 'Exempelgata 79');
  assert.equal(pinFor({ ...EXEMPEL, detail: '' }).title, 'Exempelgata 79');
  assert.equal(coordinatesLabel(-33.8688, 151.2093), '33.8688°S 151.2093°E');
  assert.equal(coordinatesLabel(40.7128, -74.006), '40.7128°N 74.0060°W');
});

test('the label: the place and ×, OpenStreetMap for a suggestion, its button named in the language', (t) => {
  t.after(() => setLocale('en'));
  const at = fromDegrees(16.5443, 59.6113, 73.5);
  let removed = 0;
  const card = pinCard(pinFor(EXEMPEL), at, () => (removed += 1));
  assert.equal(card.id, ADDRESS_PIN_ID);
  assert.equal(card.position, at);
  assert.equal(card.title, 'Exempelgata 79, Västerås  ×');
  assert.deepEqual(card.details, ['© OpenStreetMap contributors']);
  assert.equal(
    card.accessibilityLabel,
    'Remove the pin at Exempelgata 79, Västerås',
  );
  // The host hit-tests a card whole: the card is the ×'s target.
  assert.equal(card.interactive, true);
  assert.equal(card.selected, true);
  assert.equal(card.placement, 'above');
  // The list of map targets would announce an accepted one as a focus.
  assert.equal(card.activate(), false);
  assert.equal(removed, 1);
  setLocale('sv');
  const swedish = pinCard(pinFor(EXEMPEL), at, () => {});
  assert.deepEqual(swedish.details, ['© OpenStreetMap-bidragsgivare']);
  assert.equal(
    swedish.accessibilityLabel,
    'Ta bort nålen vid Exempelgata 79, Västerås',
  );
  // A line Photon found as typed: credited too.
  const looked = pinCard(
    pinFor({
      name: 'Exempelgata 79 Västerås',
      lat: 59.6113,
      lon: 16.5443,
      navigationMode: 'precise-place',
      provider: 'photon',
      source: 'lookup',
    }),
    at,
    () => {},
  );
  assert.deepEqual(looked.details, ['© OpenStreetMap-bidragsgivare']);
  // Typed coordinates came from no one: no source line.
  const typed = pinCard(
    pinFor({ lat: 59.6113, lon: 16.5443, source: 'typed' }),
    at,
    () => {},
  );
  assert.equal(typed.title, '59.6113°N 16.5443°E  ×');
  assert.deepEqual(typed.details, []);
});

test('the label keeps inside a phone screen: a long name is cut, a wide character counts twice', () => {
  assert.equal(fitText('Exempelgata 79', 12), 'Exempelgata…');
  assert.equal(
    fitText('Exempelgata 79', 13),
    'Exempelgata…',
    'no space before …',
  );
  assert.equal(fitText('Exempelgata 79', 14), 'Exempelgata 79');
  assert.equal(fitText('東京都渋谷区', 6), '東京…');
  assert.equal(fitText('A b', 2), 'A…');
  const long = pinCard(
    pinFor({
      ...EXEMPEL,
      name: 'Västmanlands läns museum och konsthall, entré från Karlsgatan',
    }),
    fromDegrees(16.5, 59.6, 0),
    () => {},
  );
  assert.ok([...long.title].length <= 32, long.title);
  assert.match(long.title, /…  ×$/);
  // The button's name keeps the whole place.
  assert.match(long.accessibilityLabel, /entré från Karlsgatan, Västerås$/);
});

test('the pin is a needle, a head and a ring at the exact spot, the head and ring over the buildings', () => {
  const h = harness({ terrain: 33.5 });
  h.pin.picked(EXEMPEL);
  const needle = h.set('needle');
  const head = h.item('head');
  const ring = h.item('ring');
  assert.ok(needle && head && ring);
  // Nothing clamps to the 3D tiles, or to anything: heights are absolute.
  for (const kind of ['needle', 'head', 'ring']) {
    assert.equal(h.set(kind).spec.clampTo, undefined, kind);
    assert.equal(h.set(kind).spec.pickable, false, kind);
  }
  assert.equal(h.set('head').spec.horizonCull, true);
  assert.equal(h.set('ring').spec.horizonCull, true);
  assert.deepEqual(head.pos, {
    lon: 16.5443,
    lat: 59.6113,
    height: 33.5 + NEEDLE_M,
  });
  assert.equal(head.height, 'absolute');
  assert.equal(head.disableDepthTest, Number.POSITIVE_INFINITY);
  assert.deepEqual(ring.pos, head.pos);
  assert.equal(ring.height, 'absolute');
  assert.equal(ring.disableDepthTest, Number.POSITIVE_INFINITY);
  assert.match(ring.image, /^data:image\/svg\+xml/);
  // The needle rises from the ground to the head, depth-tested as any line.
  const line = needle.items.get('needle');
  assert.deepEqual(line.positions, [
    fromDegrees(16.5443, 59.6113, 33.5),
    fromDegrees(16.5443, 59.6113, 33.5 + NEEDLE_M),
  ]);
  assert.equal(line.mode, '3d');
  assert.equal(line.disableDepthTest, undefined);
  assert.equal(line.depthFail, undefined);
  // The label sits at the head.
  assert.equal(h.card.entries.length, 1);
  assert.deepEqual(
    h.card.entries[0].position,
    fromDegrees(16.5443, 59.6113, 33.5 + NEEDLE_M),
  );
  assert.equal(h.card.visible, true);
  // Nothing read the drawn surface, picked or clamped.
  assert.deepEqual(h.surfaceAsks, []);
});

test('its height is the Re:Earth cell the terrain service has, else the globe’s terrain while it shows; with neither and nothing to ask, no pin', () => {
  // The cell's height known already (a place lookup brought it): up there
  // at once, asking nothing, and the globe is not needed.
  let h = harness({
    globeShown: false,
    terrain: -4000,
    cache: { '59.6113,16.5443': 31, '59.611,16.544': 29.75 },
  });
  h.pin.picked(EXEMPEL);
  assert.equal(h.item('head').pos.height, 31 + NEEDLE_M, 'the point first');
  assert.deepEqual(h.asks, []);
  assert.deepEqual(h.heightAsks, []);
  h = harness({ terrain: 21.25, cache: { '59.611,16.544': 29.75 } });
  h.pin.picked(EXEMPEL);
  assert.equal(h.item('head').pos.height, 29.75 + NEEDLE_M, 'the cell');
  // On the globe without the cell: the globe's terrain, asked against the
  // terrain alone.
  h = harness({ terrain: 21.25, ground: false });
  h.pin.picked(EXEMPEL);
  assert.equal(h.item('head').pos.height, 21.25 + NEEDLE_M);
  assert.ok(h.heightAsks.length > 0);
  for (const { options } of h.heightAsks)
    assert.deepEqual(options, { against: 'terrain' });
  // No real height and no ground floor to ask: no pin, not one at sea
  // level or on the ellipsoid (a bare-ellipsoid 0 is no terrain).
  for (const options of [
    { globeShown: false, ground: false },
    { terrain: 0, ground: false },
  ]) {
    h = harness(options);
    h.pin.picked(EXEMPEL);
    assert.equal(h.set('head'), undefined, JSON.stringify(options));
    assert.deepEqual(h.card.entries, []);
    assert.equal(h.holds.size, 0);
  }
  assert.deepEqual(h.surfaceAsks, []);
  // The ground floor's own read, which prefers the mesh under the 3D
  // tiles, is never used.
  assert.deepEqual(h.meshReads, []);
});

test('under the 3D tiles a cold cell is asked of the ground floor, the pin hidden until its Re:Earth height comes', async () => {
  const h = harness({ globeShown: false });
  h.pin.picked(EXEMPEL);
  // Hidden: nothing drawn, no label, nothing held or listened to.
  assert.equal(h.set('head'), undefined);
  assert.deepEqual(h.card.entries, []);
  assert.equal(h.holds.size, 0);
  assert.equal(h.overlayClicks.size, 0);
  // One ask, for the pin's own point.
  assert.equal(h.asks.length, 1);
  assert.deepEqual(h.asks[0].points, [{ lat: 59.6113, lon: 16.5443 }]);
  assert.equal(h.asks[0].signal.aborted, false);
  // The terrain service has the cell now: the pin goes up there, pulsing.
  h.cache['59.611,16.544'] = 31.2;
  h.asks[0].settle();
  await flush();
  assert.equal(h.item('head').pos.height, 31.2 + NEEDLE_M);
  assert.deepEqual(
    h.set('needle').items.get('needle').positions[0],
    fromDegrees(16.5443, 59.6113, 31.2),
  );
  assert.equal(h.card.entries.length, 1);
  assert.deepEqual([...h.holds.keys()], [ADDRESS_PIN_ID]);
  assert.deepEqual(h.meshReads, []);
  assert.deepEqual(h.heightAsks, [], 'the hidden globe is not read');
});

test('no pin rather than a wrong one: under the 3D tiles a ground floor that gives up or fails leaves none (Kiruna, ~530 m up)', async () => {
  // Given up: answered with no Re:Earth height (the terrain service keeps
  // only its geoid stand-in, which is no real height).
  let h = harness({ globeShown: false });
  h.pin.picked(KIRUNA_KYRKA);
  h.asks[0].settle();
  await flush();
  assert.equal(h.set('head'), undefined);
  assert.deepEqual(h.card.entries, []);
  assert.equal(h.holds.size, 0);
  assert.equal(h.overlayClicks.size, 0);
  // Failed, as it never should: none either.
  h = harness({ globeShown: false });
  h.pin.picked(KIRUNA_KYRKA);
  h.asks[0].fail(new Error('down'));
  await flush();
  assert.equal(h.set('head'), undefined);
  h = harness({ globeShown: false });
  h.groundFloor.fail = 'throw';
  h.pin.picked(KIRUNA_KYRKA);
  await flush();
  assert.equal(h.set('head'), undefined);
  assert.deepEqual(h.card.entries, []);
  // Its real height come in: up there, half a kilometre above sea level.
  h = harness({ globeShown: false });
  h.pin.picked(KIRUNA_KYRKA);
  h.cache['67.854,20.232'] = 530.4;
  h.asks[0].settle();
  await flush();
  assert.equal(h.item('head').pos.height, 530.4 + NEEDLE_M);
});

test('on the globe a far pick goes up at the globe’s height and moves to the Re:Earth cell when it comes, leaving nothing running', async () => {
  // The globe's tiles there are mid-detail still: 480 m, not the cell's 530.
  const h = harness({ terrain: 480 });
  h.pin.picked(KIRUNA_KYRKA);
  assert.equal(h.item('head').pos.height, 480 + NEEDLE_M);
  assert.equal(h.asks.length, 1, 'the cell is asked for all the same');
  h.pulse();
  assert.equal(h.listeners.size, 0, 'the pulse is over');
  assert.equal(h.holds.size, 0);
  // The Re:Earth height comes in: the pin moves there, once.
  const requests = h.requests.length;
  h.cache['67.854,20.232'] = 530.4;
  h.asks[0].settle();
  await flush();
  assert.equal(h.item('head').pos.height, 530.4 + NEEDLE_M);
  assert.deepEqual(h.item('ring').pos, h.item('head').pos);
  assert.deepEqual(h.set('needle').items.get('needle').positions, [
    fromDegrees(20.2318, 67.8536, 530.4),
    fromDegrees(20.2318, 67.8536, 530.4 + NEEDLE_M),
  ]);
  assert.deepEqual(
    h.card.entries[0].position,
    fromDegrees(20.2318, 67.8536, 530.4 + NEEDLE_M),
  );
  assert.equal(h.requests.length, requests + 1, 'one frame asked for');
  // Placed: nothing waits, listens to frames or holds the loop, and the
  // globe's tiles no longer move it.
  assert.equal(h.listeners.size, 0);
  assert.equal(h.holds.size, 0);
  const writes = ['needle', 'head', 'ring'].map((kind) => h.set(kind).writes);
  h.heights.terrain = 600;
  await flush();
  assert.deepEqual(
    ['needle', 'head', 'ring'].map((kind) => h.set(kind).writes),
    writes,
  );
});

test('on the globe a ground floor that gives up keeps the globe’s height; a pin still hidden reads the globe once more, or is none', async () => {
  // Up at the globe's height: it stays there.
  let h = harness({ terrain: 21.25 });
  h.pin.picked(EXEMPEL);
  h.asks[0].settle();
  await flush();
  assert.equal(h.item('head').pos.height, 21.25 + NEEDLE_M);
  // The globe's tiles there not loaded at the pick (a bare-ellipsoid 0):
  // hidden; loaded by the time the ground floor gives up: up at them.
  h = harness({ terrain: 0 });
  h.pin.picked(EXEMPEL);
  assert.equal(h.set('head'), undefined);
  h.heights.terrain = 25.5;
  h.asks[0].settle();
  await flush();
  assert.equal(h.item('head').pos.height, 25.5 + NEEDLE_M);
  // Still not loaded: no pin.
  h = harness({ terrain: 0 });
  h.pin.picked(EXEMPEL);
  h.asks[0].settle();
  await flush();
  assert.equal(h.set('head'), undefined);
  assert.deepEqual(h.card.entries, []);
});

test('taken away while its height is brought, the wait is let go and nothing is drawn after', async () => {
  const h = harness({ globeShown: false });
  h.pin.picked(EXEMPEL);
  h.pin.picked({ ...EXEMPEL, types: ['locality'] });
  assert.equal(h.asks[0].signal.aborted, true);
  h.cache['59.611,16.544'] = 31.2;
  h.asks[0].settle();
  await flush();
  assert.equal(h.set('head'), undefined);
  assert.deepEqual(h.card.entries, []);
  assert.equal(h.holds.size, 0);
});

test('one pin at a time: the next place replaces it', () => {
  const h = harness();
  h.pin.picked(EXEMPEL);
  const first = h.set('head');
  h.pin.picked({
    ...EXEMPEL,
    name: 'Stora torget 1',
    lat: 59.6106,
    lon: 16.5448,
  });
  assert.equal(first.disposed, true);
  assert.equal(h.asks[0].signal.aborted, true, 'the first one’s wait goes');
  const live = [...h.draw.sets.values()].filter((set) => !set.disposed);
  assert.deepEqual(live.map((set) => set.spec.id).sort(), [
    `${ADDRESS_PIN_ID}:head`,
    `${ADDRESS_PIN_ID}:needle`,
    `${ADDRESS_PIN_ID}:ring`,
  ]);
  assert.equal(h.item('head').pos.lat, 59.6106);
  assert.equal(h.card.entries.length, 1);
  assert.equal(h.card.entries[0].title, 'Stora torget 1, Västerås  ×');
  assert.equal(h.overlayClicks.size, 1, 'one click listener');
});

test('the next place pick, its label, a click on its card, clear and destroy each take it away with all it held', (t) => {
  t.after(() => setLocale('en'));
  // The next place pick: another pin, or none for an area or a preset (a
  // town flown to); told nothing, as a host may say, none either.
  for (const next of [
    { ...EXEMPEL, types: ['locality'] },
    { name: 'Tokyo', lat: 35.68, lon: 139.76, source: 'preset' },
    null,
  ]) {
    const h = harness();
    h.pin.picked(EXEMPEL);
    h.pin.picked(next);
    assertReleased(h);
  }
  // The label's button in the list of map targets.
  let h = harness();
  h.pin.picked(EXEMPEL);
  assert.equal(h.card.entries[0].activate(), false);
  assertReleased(h);
  // A click on the card is the pin's; one on another card is not.
  h = harness();
  h.pin.picked(EXEMPEL);
  assert.equal(h.click({ sourceId: 'fire-stations', entryId: 'x' }), false);
  assert.equal(h.click(null), false);
  assert.equal(h.set('head').disposed, false);
  assert.equal(
    h.click({ sourceId: ADDRESS_PIN_ID, entryId: ADDRESS_PIN_ID }),
    true,
  );
  assertReleased(h);
  // clear(); a language switch after it publishes nothing.
  h = harness();
  h.pin.picked(EXEMPEL);
  h.pin.clear();
  assertReleased(h);
  const writes = h.card.writes;
  setLocale('sv');
  assert.equal(h.card.writes, writes);
  // destroy(): and nothing more is put up.
  h = harness();
  h.pin.picked(EXEMPEL);
  h.pin.destroy();
  assertReleased(h);
  h.pin.picked(EXEMPEL);
  assert.equal(h.set('head'), undefined);
  assert.deepEqual(h.card.entries, []);
});

test('an open label follows the reader’s language', (t) => {
  t.after(() => setLocale('en'));
  const h = harness();
  h.pin.picked(EXEMPEL);
  assert.deepEqual(h.card.entries[0].details, ['© OpenStreetMap contributors']);
  setLocale('sv');
  assert.deepEqual(h.card.entries[0].details, [
    '© OpenStreetMap-bidragsgivare',
  ]);
});

test('the ring pulses three times as the camera arrives, then rests with nothing running', () => {
  const h = harness();
  h.pin.picked(EXEMPEL);
  // The pulse holds the loop, at 30 frames a second at most.
  assert.deepEqual([...h.holds.keys()], [ADDRESS_PIN_ID]);
  assert.equal(h.holds.get(ADDRESS_PIN_ID).maxFps, 30);
  assert.equal(h.listeners.size, 1);
  const looks = [];
  for (let at = 0; at < PULSES * PULSE_MS; at += 250) {
    h.tick(10_000 + at);
    const { scale, alpha } = h.item('ring');
    looks.push([scale, alpha]);
  }
  // Each pulse widens and fades, then starts again.
  assert.ok(looks[1][0] > looks[0][0] && looks[1][1] < looks[0][1]);
  assert.ok(looks[4][0] < looks[3][0], 'the second pulse starts small');
  assert.equal(new Set(looks.map(([scale]) => scale)).size > 3, true);
  // Three seconds in, it rests: no hold, no frame listener.
  h.tick(10_000 + PULSES * PULSE_MS);
  assert.equal(h.holds.size, 0);
  assert.equal(h.listeners.size, 0);
  assert.equal(h.item('ring').scale, RING_REST.scale);
  assert.equal(h.item('ring').alpha, RING_REST.alpha);
  // Later frames change nothing: no listener is left to hear them.
  const writes = ['needle', 'head', 'ring'].map((kind) => h.set(kind).writes);
  h.heights.terrain = 50;
  h.tick(20_000);
  assert.deepEqual(
    ['needle', 'head', 'ring'].map((kind) => h.set(kind).writes),
    writes,
  );
  assert.equal(h.item('head').pos.height, 33.5 + NEEDLE_M);
});

test('the globe’s terrain streaming in while the ring pulses moves the pin there', () => {
  const h = harness({ terrain: 12, ground: false });
  h.pin.picked(EXEMPEL);
  assert.equal(h.item('head').pos.height, 12 + NEEDLE_M);
  h.tick(1000);
  h.heights.terrain = 34.2;
  h.tick(1100);
  assert.equal(h.item('head').pos.height, 34.2 + NEEDLE_M);
  assert.deepEqual(
    h.set('needle').items.get('needle').positions[0],
    fromDegrees(16.5443, 59.6113, 34.2),
  );
  assert.deepEqual(
    h.card.entries[0].position,
    fromDegrees(16.5443, 59.6113, 34.2 + NEEDLE_M),
  );
});

test('taken away mid-pulse, it lets go of the loop at once', () => {
  const h = harness();
  h.pin.picked(EXEMPEL);
  h.tick(0);
  h.tick(400);
  h.pin.picked(null);
  assertReleased(h);
});

test('without frames the ring rests at once; without a draw port there is no pin and nothing kept', () => {
  let h = harness({ frames: false });
  h.pin.picked(EXEMPEL);
  assert.equal(h.holds.size, 0);
  assert.equal(h.item('ring').scale, RING_REST.scale);
  h = harness({ draws: false, globeShown: false });
  assert.doesNotThrow(() => h.pin.picked(EXEMPEL));
  assert.deepEqual(h.card.entries, []);
  assert.equal(h.holds.size, 0);
  assert.equal(h.overlayClicks.size, 0);
  assert.deepEqual(h.asks, [], 'no height is asked for a pin it cannot draw');
});

test('a pin is stored nowhere, logged nowhere, looks nothing up and sets no timer', (t) => {
  const stored = [];
  const storage = Object.getPrototypeOf(globalThis.localStorage);
  const realSet = storage.setItem;
  storage.setItem = function (...args) {
    stored.push(args);
    return realSet.apply(this, args);
  };
  const realFetch = globalThis.fetch;
  const fetched = [];
  globalThis.fetch = async (...args) => {
    fetched.push(args);
    throw new Error('no network in tests');
  };
  const timers = [];
  const real = {
    setTimeout: globalThis.setTimeout,
    setInterval: globalThis.setInterval,
    requestAnimationFrame: globalThis.requestAnimationFrame,
  };
  for (const name of Object.keys(real))
    globalThis[name] = (...args) => {
      timers.push(name);
      return real[name]?.(...args);
    };
  const logged = [];
  const consoles = ['log', 'info', 'warn', 'error', 'debug'];
  const realConsole = Object.fromEntries(
    consoles.map((name) => [name, console[name]]),
  );
  for (const name of consoles)
    console[name] = (...args) => logged.push([name, args]);
  const history = [];
  const realPush = globalThis.history.pushState;
  const realReplace = globalThis.history.replaceState;
  globalThis.history.pushState = (...args) => history.push(args);
  globalThis.history.replaceState = (...args) => history.push(args);
  const href = globalThis.location.href;
  t.after(() => {
    storage.setItem = realSet;
    globalThis.fetch = realFetch;
    Object.assign(globalThis, real);
    Object.assign(console, realConsole);
    globalThis.history.pushState = realPush;
    globalThis.history.replaceState = realReplace;
  });
  const h = harness();
  h.pin.picked(EXEMPEL);
  for (let at = 0; at <= PULSES * PULSE_MS + 100; at += 100) h.tick(at);
  h.pin.picked({ lat: 59.6, lon: 16.5, source: 'typed' });
  h.click({ sourceId: ADDRESS_PIN_ID, entryId: ADDRESS_PIN_ID });
  h.pin.destroy();
  // A cold cell: its height is asked of the ground floor alone, and its wait
  // goes with the pin.
  const cold = harness({ globeShown: false });
  cold.pin.picked(EXEMPEL);
  assert.equal(cold.asks.length, 1);
  cold.pin.destroy();
  assert.equal(cold.asks[0].signal.aborted, true);
  assert.deepEqual(stored, []);
  assert.deepEqual(fetched, []);
  assert.deepEqual(timers, []);
  assert.deepEqual(logged, []);
  assert.deepEqual(history, []);
  assert.equal(globalThis.location.href, href);
});

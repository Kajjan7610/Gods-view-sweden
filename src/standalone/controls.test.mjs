// Swedish fork: the standalone controls hand the Cockpit its rides on the
// catalog's Transit and Rail layers (cockpitRides.js), after the subjects a
// caller gives, with the caller's other services kept, and the page's world
// focus to frame a Transit vehicle when its ride is left. They hand the
// search box a lookup of flight numbers on the catalog's aircraft layers
// (flightNumbers.js), its airline rows on the catalog's Live Flights
// layer (airlineRows.js) and its picked places to the address pin
// (addressPin.js), unless a caller gives its own.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import '../testSupport/stubMgrs.mjs';
import { installVueDom } from '../testSupport/vueDom.mjs';
import { bindFakeCesiumCamera } from '../testSupport/fakeCameraPort.mjs';
import { fakeDrawPort } from '../testSupport/fakeDrawPort.mjs';
import { WORLD_FOCUS_REQUEST_EVENT } from '../worldFocus.js';

const { createStandaloneControls } = await import('./controls.js');

let uninstallDom;
before(() => {
  uninstallDom = installVueDom();
});
after(() => uninstallDom());

/** A layer whose selected vehicle is `key`, as the rides read it. */
const layerWith = (key) => ({
  getSelectedVehicle: () => ({ key, position: {}, motion: {} }),
  getSelectedTrain: () => ({ key, position: {}, motion: {} }),
});

/** The settings the controls hand their Controls, built with `options`. */
function settingsOf(options = {}) {
  let settings = null;
  class Controls {
    constructor(viewer, given) {
      settings = given;
    }
    hasShareState = false;
    orbitController = { stop() {} };
    hud = { destroy() {} };
    dispose() {}
  }
  const layers = {
    transit: layerWith('transit:bus-1'),
    rail: layerWith('rail:train-1'),
  };
  const cleanups = [];
  createStandaloneControls({
    scene: {
      viewer: bindFakeCesiumCamera({
        isDestroyed: () => false,
        camera: { setView() {} },
      }),
      mapStackController: {},
      operations: {
        surface: { controlServices: {} },
        searchAndFlyTo() {},
        requests: { regional: {}, weather: {} },
      },
    },
    loaderStatus: {},
    Controls,
    catalog: { get: (id) => layers[id] ?? { id } },
    defer: (cleanup) => cleanups.push(cleanup),
    ...options,
  });
  for (const cleanup of cleanups.reverse()) cleanup();
  return settings;
}

/** The services the controls hand their Controls, built with `options`. */
const servicesOf = (options) => settingsOf(options).services;

test('the Cockpit gets rides on the catalog’s own Transit and Rail layers', () => {
  const { cockpitSubjects } = servicesOf();
  assert.deepEqual(
    cockpitSubjects.map(({ kind, layerId }) => [kind, layerId]),
    [
      ['transit-ride', 'transit'],
      ['rail-ride', 'rail'],
    ],
  );
  assert.deepEqual(
    cockpitSubjects.map((ride) => ride.candidate()?.id),
    ['transit:bus-1', 'rail:train-1'],
  );
});

test('a caller’s own subjects come first and its other services are kept', () => {
  const own = { kind: 'host-ride' };
  const given = { cockpitSubjects: [own], hostService: 'kept' };
  const services = servicesOf({ services: given });
  assert.deepEqual(
    services.cockpitSubjects.map(({ kind }) => kind),
    ['host-ride', 'transit-ride', 'rail-ride'],
  );
  assert.equal(services.cockpitSubjects[0], own);
  assert.equal(services.hostService, 'kept');
  assert.deepEqual(given.cockpitSubjects, [own], 'the caller’s list as given');
  assert.deepEqual(
    servicesOf({
      services: { cockpitSubjects: 'not a list' },
    }).cockpitSubjects.map(({ kind }) => kind),
    ['transit-ride', 'rail-ride'],
  );
});

test('leaving a Transit ride asks the page to frame the vehicle from above', () => {
  const vehicle = {
    key: 'transit:bus-1',
    position: { latitude: 59.33, longitude: 18.06, groundHeightM: 20 },
    motion: {},
  };
  let held = null;
  const transit = {
    getSelectedVehicle: () => vehicle,
    getCockpitSubject: () => held,
    setCockpitSubject(key) {
      held = key ? vehicle : null;
      return true;
    },
    focusVehicle: () => true,
  };
  const ride = servicesOf({
    catalog: { get: (id) => (id === 'transit' ? transit : { id }) },
  }).cockpitSubjects.find(({ kind }) => kind === 'transit-ride');
  const requests = [];
  const listen = (event) => requests.push(event.detail);
  window.addEventListener(WORLD_FOCUS_REQUEST_EVENT, listen);
  try {
    assert.equal(ride.hold(vehicle.key), true);
    ride.release(vehicle.key, { restore: true });
  } finally {
    window.removeEventListener(WORLD_FOCUS_REQUEST_EVENT, listen);
  }
  assert.deepEqual(
    requests.map(({ kind, id }) => [kind, id]),
    [['train', 'transit:bus-1']],
  );
});

test('the search box’s lookup reads the catalog’s own aircraft layers', async () => {
  const none = { flights: 0, military: 0, 'local-adsb': 0 };
  const reads = { ...none };
  /** An aircraft layer whose records the lookup reads, each read counted. */
  const aircraftLayer = (id, records) => ({
    getAnalystRecords() {
      reads[id] += 1;
      return records;
    },
  });
  const aircraftLayers = {
    flights: aircraftLayer('flights', [
      { icao24: '4ac9e1', callsign: 'SAS1415', lat: 59.65, lon: 17.92 },
      { icao24: '3944e7', callsign: 'AFR1234', lat: 59.6, lon: 17.9 },
      { icao24: '3944e8', callsign: 'AFR1235', lat: 59.6, lon: 17.9 },
    ]),
    military: aircraftLayer('military', [
      { icao24: 'af1234', callsign: 'RCH123', lat: 59.6, lon: 18 },
    ]),
    'local-adsb': aircraftLayer('local-adsb', [
      { icao24: 'AF1235', callsign: null, lat: 59.6, lon: 18 },
    ]),
  };
  const { entityLookup } = settingsOf({
    catalog: { get: (id) => aircraftLayers[id] ?? { id } },
  });
  assert.equal(typeof entityLookup, 'function');
  assert.deepEqual(reads, none, 'nothing is read before a line is asked for');
  const answer = await entityLookup({ text: 'SK 1415' });
  assert.deepEqual(
    answer.map(({ kind, id, name, layerId }) => [kind, id, name, layerId]),
    [['aircraft', '4ac9e1', 'SAS1415', 'flights']],
  );
  assert.deepEqual(reads, { ...none, flights: 1 }, 'a flight number: Flights');
  assert.deepEqual(await entityLookup({ text: 'Västerås' }), []);
  assert.deepEqual(reads, { ...none, flights: 1 }, 'a place name: none');
  // A hex code that an aircraft on Military Flights or Local ADS-B has is
  // left to that aircraft.
  assert.deepEqual(await entityLookup({ text: 'af1234' }), []);
  assert.deepEqual(await entityLookup({ text: 'AF 1235' }), []);
  assert.ok(reads.military > 0 && reads['local-adsb'] > 0, 'both were read');
});

test('a caller’s own entity lookup wins', () => {
  const own = async () => [];
  assert.equal(settingsOf({ entityLookup: own }).entityLookup, own);
});

test('the search box’s airline rows read the catalog’s own Live Flights layer, at each line', () => {
  let reads = 0;
  const flights = {
    getParams: () => ({ airlines: null }),
    getAnalystRecords: () => [
      { icao24: '4ac9e1', callsign: 'SAS1415', lat: 59.65, lon: 17.92 },
    ],
  };
  const { hostRows } = settingsOf({
    catalog: {
      get(id) {
        if (id !== 'flights') return { id };
        reads += 1;
        return flights;
      },
    },
  });
  assert.equal(typeof hostRows?.rows, 'function');
  assert.equal(typeof hostRows?.run, 'function');
  // Read from here on: the catalog's control services read it while the
  // controls are built.
  const built = reads;
  const actions = { isLayerOn: (id) => id === 'flights' };
  assert.deepEqual(hostRows.rows('Västerås', actions), []);
  assert.equal(reads - built, 0, 'a line naming no airline reads nothing');
  const [row] = hostRows.rows('SAS', actions);
  assert.equal(row.label, 'Show 1 SAS flight here');
  assert.equal(row.airlines, 'SAS-SZS-SVS');
  hostRows.rows('Norwegian', actions);
  assert.equal(reads - built, 2, 'the layer is read again for each line');
});

test('a caller’s own host rows win', () => {
  const own = { rows: () => [], run: async () => true };
  assert.equal(settingsOf({ hostRows: own }).hostRows, own);
});

// Swedish fork: what is picked in the search box reaches the standalone
// app's address pin (addressPin.js), through app/controls.js to the shell.
test('the search box’s picks reach the address pin, which the controls’ end takes down', () => {
  let cleanups = 0;
  const { placePicks } = settingsOf({
    defer: (cleanup) => {
      cleanups += 1;
      cleanup();
    },
  });
  assert.equal(typeof placePicks?.picked, 'function');
  assert.equal(typeof placePicks?.destroy, 'function');
  assert.ok(cleanups > 0);
  // Taken down already: a pick puts up nothing and throws nothing.
  assert.doesNotThrow(() =>
    placePicks.picked({ lat: 59.6, lon: 16.5, source: 'typed' }),
  );
});

test('a caller’s own picked places win', () => {
  const own = { picked() {} };
  assert.equal(settingsOf({ placePicks: own }).placePicks, own);
});

test('the address pin asks the scene’s own ground floor for a cold cell, never its mesh read', () => {
  const asks = [];
  const meshReads = [];
  let placePicks = null;
  class Controls {
    constructor(_viewer, given) {
      placePicks = given.placePicks;
    }
    hasShareState = false;
    orbitController = { stop() {} };
    hud = { destroy() {} };
    dispose() {}
  }
  const cleanups = [];
  createStandaloneControls({
    scene: {
      // Under the 3D tiles: the globe is hidden.
      viewer: bindFakeCesiumCamera(
        { isDestroyed: () => false, camera: { setView() {} } },
        { draw: fakeDrawPort(), globe: { isGlobeVisible: () => false } },
      ),
      mapStackController: {},
      operations: {
        surface: {
          controlServices: {},
          terrain: { cachedRealEllipsoidalGround: () => null },
          groundFloor: {
            coarseFloorCoord: (lat, lon) => ({
              lat: Number(lat.toFixed(3)),
              lon: Number(lon.toFixed(3)),
            }),
            resolveGroundFloorCells(points) {
              asks.push(points);
              return new Promise(() => {});
            },
            // Prefers the mesh under the 3D tiles: never the pin's.
            cachedGroundFloor: (...args) => meshReads.push(args),
          },
        },
        searchAndFlyTo() {},
        requests: { regional: {}, weather: {} },
      },
    },
    loaderStatus: {},
    Controls,
    catalog: { get: (id) => ({ id }) },
    defer: (cleanup) => cleanups.push(cleanup),
  });
  placePicks.picked({ lat: 59.6113, lon: 16.5443, source: 'typed' });
  assert.deepEqual(asks, [[{ lat: 59.6113, lon: 16.5443 }]]);
  assert.deepEqual(meshReads, []);
  // The controls' end takes the waiting pin down, timer and all.
  for (const cleanup of cleanups.reverse()) cleanup();
});

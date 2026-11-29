// Swedish fork: Live Flights for one airline (airlineFilter.js). Only its
// aircraft come in, the tracked one and one to be followed again aside; a
// narrower filter takes the others off the map at once, and a wider one, or
// none, reads the feed again, live or at the clock's time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlightSnapshotRenderer } from './snapshotRenderer.js';
import { createMotion } from './motion.js';
import { createFlightState } from './state.js';
import { createLifecycle } from './lifecycle.js';
import { FlightRecords } from './records.js';
import { airframeFacts, createAirlineFilter } from './airlineFilter.js';
import { createCivilFlightLayer } from './index.js';
import { createMilitaryFlightLayer } from '../military/index.js';
import {
  createDefaultLayerState,
  layerOptionsForRestore,
} from '../../data/layerState.js';
import { setLocale } from '../../i18n/index.js';

const SAS = 'SAS-SZS-SVS';

/** Any property is a no-op function unless given. */
function stub(overrides = {}) {
  return new Proxy(overrides, {
    get: (target, key) => (key in target ? target[key] : () => undefined),
  });
}

/**
 * The snapshot renderer over an icon set of ids, with the filter in front
 * of it as the layer puts it (index.js), and a layer whose polls and a
 * timeline whose reloads are counted. The Military layer is on and takes
 * the `military` hexes.
 */
function harness({ military = [] } = {}) {
  const iconIds = new Set();
  const updates = [];
  const reloads = [];
  const groundFloor = stub({
    cachedGroundFloor: () => null,
    floorAltitudeM: (altitude) => altitude,
    GROUND_FLOOR_LIFT_M: 0.5,
  });
  const militaryRegistry = stub({
    isMilitaryIcao: (id) => military.includes(id),
  });
  const services = stub({
    geoid: { geoidHeight: () => 0 },
    camera: stub(),
    focus: stub(),
    groundFloor,
    meshFloor: stub(),
    groundSnap: stub({ createGroundSnap: () => stub() }),
    placement: null,
    militaryRegistry,
  });
  const flightState = createFlightState({
    services,
    source: { label: 'Fixture aircraft' },
  });
  flightState._viewer = { id: 'viewer' };
  flightState._icons = {
    show: true,
    has: (id) => iconIds.has(id),
    ids: () => [...iconIds],
    get count() {
      return iconIds.size;
    },
  };
  let following = false;
  flightState.timeline = {
    active: () => following,
    reload: () => reloads.push(true),
  };
  const parts = {
    rendering: stub({ _modelOwnsVisual: () => false }),
    icons: stub({
      _addIcon: (id) => iconIds.add(id),
      _forgetContact: (id) => {
        iconIds.delete(id);
        flightState.records.forget(id);
      },
    }),
    // As tracking.js: the tracked aircraft stays this layer's.
    tracking: stub({
      _militaryLayerSuppresses: (id) => id !== flightState._trackedIcao,
    }),
  };
  parts.motion = createMotion({ flightState, services, parts, layer: {} });
  const layer = {
    update: async (viewer) => {
      updates.push(viewer);
      return true;
    },
  };
  const filter = createAirlineFilter({ flightState, services, parts, layer });
  const apply = createFlightSnapshotRenderer({
    flightState,
    records: flightState.records,
    militaryRegistry,
    groundFloor,
    rendering: parts.rendering,
    tracking: parts.tracking,
    motion: parts.motion,
    icons: parts.icons,
    enrichment: stub(),
    queries: stub({ _likelyLanded: () => false }),
  });
  return {
    flightState,
    filter,
    updates,
    reloads,
    follow: (value) => {
      following = value;
    },
    drawn: () => [...iconIds].sort(),
    /** Deliver `[id, callsign, fields]` records, as a poll does. */
    deliver(rows) {
      const answer = {
        observedAtMs: Date.now(),
        complete: true,
        records: rows.map(([id, callsign, fields], k) => ({
          id,
          reference: id,
          longitude: 16 + k / 10,
          latitude: 59,
          callsign,
          baroAltitudeM: 9_000,
          onGround: false,
          speedMps: 220,
          courseDeg: 90,
          positionTimeMs: Date.now() - 5_000,
          ...fields,
        })),
      };
      const accepted = apply(filter.narrow(answer), null);
      flightState.feed._count = accepted.count;
      return accepted;
    },
  };
}

/** A mixed sky: two SAS operators, Norwegian, Ryanair, Lufthansa, no callsign. */
const MIXED = [
  ['a00001', 'SAS1415'],
  ['a00002', 'SZS22  '],
  ['a00003', 'NOZ7C'],
  ['a00004', 'RYR9QV'],
  ['a00005', 'DLH4AB'],
  ['a00006', ''],
];

test('only the airline’s aircraft come in, and the tracked one and the one to be followed', () => {
  const h = harness();
  h.flightState._trackedIcao = 'a00004';
  h.flightState._pendingTrackingRestore = {
    id: 'a00005',
    generation: 0,
    origin: 'share-restore',
  };
  h.filter.set(SAS);
  const accepted = h.deliver([
    ...MIXED,
    // An emergency is no exception: the filter is the user's own choice.
    ['a00007', 'FIN7MV', { squawk: '7700' }],
    // Not a flight number: a designator, a digit, up to four more.
    ['a00008', 'SASX1'],
  ]);
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00004', 'a00005']);
  assert.equal(accepted.count, 4);
  assert.deepEqual([...accepted.ids].sort(), h.drawn());
  assert.deepEqual(
    [...h.flightState.records.data.keys()].sort(),
    h.drawn(),
    'nothing else is loaded, so no answer about loaded aircraft names it',
  );
  assert.deepEqual(h.filter.current(), {
    airlines: SAS,
    airline: 'SAS',
    hidden: 4,
  });
});

test('a poll without an aircraft’s callsign keeps it by the callsign it had', () => {
  const h = harness();
  h.filter.set(SAS);
  h.deliver([['a00001', 'SAS1415']]);
  h.deliver([['a00001', '']]);
  assert.deepEqual(h.drawn(), ['a00001']);
  assert.equal(h.flightState.records.data.get('a00001').callsign, 'SAS1415');
});

test('a narrower filter takes the other airlines’ aircraft off the map at once and reads nothing', () => {
  const h = harness();
  h.deliver(MIXED);
  assert.equal(h.drawn().length, 6, 'every airline without a filter');
  h.flightState._trackedIcao = 'a00004';
  // SAS and Norwegian together, then SAS alone.
  h.filter.set('SAS-SZS-SVS-NOZ-NSZ');
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00003', 'a00004']);
  assert.equal(h.flightState.feed._count, 4);
  assert.equal(h.flightState.records.data.has('a00005'), false);
  assert.equal(h.filter.current().hidden, 2);
  h.filter.set(SAS);
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00004']);
  assert.equal(h.flightState.feed._count, 3);
  assert.equal(h.filter.current().hidden, 3, 'of six read, three left out');
  assert.deepEqual(h.updates, []);
  assert.deepEqual(h.reloads, []);
  // The same airline in another order is the same filter.
  h.filter.set('SVS-SAS-SZS');
  assert.equal(h.filter.current().airline, 'SAS');
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00004']);
  assert.deepEqual(h.updates, []);
});

test('a wider filter, or none, reads the feed again at once; following the clock, the time shown', () => {
  const h = harness();
  h.filter.set(SAS);
  h.deliver(MIXED);
  h.filter.set('NOZ-NSZ');
  assert.deepEqual(
    h.drawn(),
    [],
    'the SAS aircraft go at once; the Norwegian come with the poll',
  );
  assert.deepEqual(h.updates, [h.flightState._viewer]);
  h.filter.set(null);
  assert.equal(h.filter.current(), null);
  assert.equal(h.updates.length, 2);
  h.filter.set(null);
  h.filter.set('garbage');
  assert.equal(h.updates.length, 2, 'no filter again is no change');
  // Following the clock, the time shown is loaded again instead.
  h.follow(true);
  h.filter.set(SAS);
  h.filter.set(null);
  assert.equal(h.updates.length, 2);
  assert.deepEqual(h.reloads, [true]);
  // Off, nothing is read; it is read as the layer comes on.
  h.follow(false);
  h.flightState._icons.show = false;
  h.filter.set(SAS);
  h.filter.set(null);
  assert.equal(h.updates.length, 2);
  assert.deepEqual(h.reloads, [true]);
});

test('an aircraft no longer tracked leaves with the next answer', () => {
  const h = harness();
  h.flightState._trackedIcao = 'a00004';
  h.filter.set(SAS);
  h.deliver([
    ['a00001', 'SAS1415'],
    ['a00004', 'RYR9QV'],
  ]);
  assert.deepEqual(h.drawn(), ['a00001', 'a00004']);
  h.flightState._trackedIcao = null;
  h.deliver([
    ['a00001', 'SAS1415'],
    ['a00004', 'RYR9QV'],
  ]);
  assert.deepEqual(h.drawn(), ['a00001']);
  assert.equal(h.flightState.records.data.has('a00004'), false);
});

test('what was looked up of an airframe stays while the filter keeps it off the map', () => {
  const h = harness();
  h.deliver([
    ['a00005', 'DLH4AB'],
    ['a00006', 'DLH7'],
  ]);
  Object.assign(h.flightState.records.data.get('a00005'), {
    typeCode: 'A20N',
    typeLookedUp: true,
    typeName: 'Airbus A320neo',
    registration: 'D-AINA',
  });
  h.filter.set(SAS);
  assert.deepEqual(h.drawn(), []);
  assert.equal(h.flightState.records.data.size, 0);
  assert.equal(
    h.flightState.records.airframes.has('a00006'),
    false,
    'nothing looked up, nothing kept',
  );
  h.filter.set(null);
  h.deliver([['a00005', 'DLH4AB']]);
  const back = h.flightState.records.data.get('a00005');
  assert.equal(back.typeName, 'Airbus A320neo');
  assert.equal(back.registration, 'D-AINA');
  assert.equal(back.typeCode, 'A20N');
});

test('the airframe kept is what a jump in time keeps', () => {
  const records = new FlightRecords({
    geoidHeight: () => 0,
    cachedGroundFloor: () => null,
    floorAltitudeM: (altitude) => altitude,
  });
  const meta = {
    callsign: 'SAS1415',
    altitude: 11_000,
    typeCode: 'A20N',
    typeLookedUp: true,
    typeName: 'Airbus A320neo',
    registration: 'SE-ROM',
    airline: 'SAS',
    route: { origin: { code: 'ARN' }, destination: { code: 'CPH' } },
    routeCallsign: 'SAS1415',
    photo: { src: 'https://t.plnspttrs.net/1/2_280.jpg' },
  };
  records.data.set('4ac9e1', meta);
  const kept = airframeFacts(meta);
  records.reset();
  assert.deepEqual(records.airframes.get('4ac9e1'), kept);
});

test('an airline the table does not name shows its designators', () => {
  const h = harness();
  h.filter.set('NSZ-NOZ');
  assert.equal(h.filter.current().airline, 'Norwegian');
  h.filter.set('ABC-DEF');
  assert.deepEqual(h.filter.current(), {
    airlines: 'ABC-DEF',
    airline: 'ABC, DEF',
    hidden: 0,
  });
});

test('aircraft the Military layer shows anyway are not counted as left out', () => {
  const h = harness({ military: ['ae0001'] });
  h.filter.set(SAS);
  h.deliver([
    ['a00001', 'SAS1415'],
    ['a00003', 'NOZ7C'],
    ['ae0001', 'RCH123'],
  ]);
  assert.deepEqual(h.drawn(), ['a00001']);
  assert.equal(
    h.filter.current().hidden,
    1,
    'only the Norwegian; the military one is the Military layer’s',
  );
  // Followed, it stays this layer's, and is no other airline left out.
  h.flightState._trackedIcao = 'ae0001';
  h.deliver([
    ['a00001', 'SAS1415'],
    ['ae0001', 'RCH123'],
  ]);
  assert.deepEqual(h.drawn(), ['a00001', 'ae0001']);
  assert.equal(h.filter.current().hidden, 0);
});

test('the row is drawn again as the filter changes, and as the answer a re-read brings comes in', () => {
  const h = harness();
  let paints = 0;
  h.flightState._panel = {
    invalidate: () => {
      paints += 1;
    },
  };
  h.filter.set(SAS);
  assert.equal(paints, 1);
  h.deliver(MIXED);
  assert.equal(paints, 1, 'an ordinary poll is told by the manager');
  h.filter.set(null);
  assert.equal(paints, 2);
  h.deliver(MIXED);
  assert.equal(paints, 3, 'the answer the re-read brings');
  h.deliver(MIXED);
  assert.equal(paints, 3, 'once');
  // Following the clock, the time shown loaded again.
  h.follow(true);
  h.filter.set(SAS);
  h.filter.set(null);
  assert.deepEqual(h.reloads, [true]);
  assert.equal(paints, 5);
  h.deliver(MIXED);
  assert.equal(paints, 6);
  // The same filter again draws nothing again.
  h.filter.set(null);
  assert.equal(paints, 6);
});

test('the layer keeps the panel handle its manager gives it at init, and lets it go at destroy', (t) => {
  // init reads the page for Cockpit and listens on the window. It loads no
  // fleet model (they are asked for once one could be drawn); were one
  // asked for, no network would answer it here.
  const page = {
    document: globalThis.document,
    window: globalThis.window,
    fetch: globalThis.fetch,
  };
  globalThis.document = Object.assign(new EventTarget(), {
    body: { classList: { contains: () => false } },
  });
  globalThis.window = new EventTarget();
  globalThis.fetch = async () => {
    throw new TypeError('no network in this test');
  };
  t.after(() => {
    for (const [name, value] of Object.entries(page)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  });
  t.mock.method(console, 'log', () => {});
  const services = stub({
    focus: stub(),
    militaryRegistry: stub(),
    geoid: stub(),
    picking: stub(),
    groundSnap: stub({ createGroundSnap: () => stub() }),
    placement: null,
  });
  const flightState = createFlightState({
    services,
    source: { label: 'Fixture aircraft', getSnapshot() {} },
  });
  const parts = new Proxy(
    {},
    {
      get: (made, name) =>
        (made[name] ??= stub({ _ambientBudgetKnobs: () => ({ ceil: 1 }) })),
    },
  );
  const { methods } = createLifecycle({
    flightState,
    services,
    parts,
    layer: {},
    resolveAsset: (url) => url,
  });
  const panel = { invalidate() {} };
  methods.init({}, { signal: new AbortController().signal, panel });
  assert.equal(flightState._panel, panel);
  methods.destroy({});
  assert.equal(flightState._panel, null);
  methods.init({});
  assert.equal(flightState._panel, null, 'a host without a panel');
  methods.destroy({});
});

test('each answer is read once, nothing more is asked, and no timer or frame runs', (t) => {
  const h = harness();
  const timers = [
    t.mock.method(globalThis, 'setTimeout'),
    t.mock.method(globalThis, 'setInterval'),
  ];
  let reads = 0;
  const answer = {
    records: Array.from({ length: 500 }, (_, k) => ({
      id: `b${String(k).padStart(5, '0')}`,
      get callsign() {
        reads += 1;
        return k % 5 ? `NOZ${k}` : `SAS${k}`;
      },
    })),
  };
  h.filter.set(SAS);
  const narrowed = h.filter.narrow(answer);
  assert.equal(reads, 500, 'one read of each callsign');
  assert.equal(narrowed.records.length, 100);
  assert.equal(h.filter.current().hidden, 400);
  // Without a filter, the answer itself, unread.
  h.filter.set(null);
  reads = 0;
  assert.equal(h.filter.narrow(answer), answer);
  assert.equal(reads, 0);
  for (const timer of timers) assert.equal(timer.mock.callCount(), 0);
});

/** The services a layer is built with, none of them asked. */
function services() {
  const names = [
    'picking',
    'sprites',
    'trails',
    'aircraftPresentation',
    'camera',
    'militaryRegistry',
    'labels',
    'groundFloor',
    'meshFloor',
    'geoid',
    'focus',
    'readout',
    'context',
    'render',
    'recession',
  ];
  return {
    ...Object.fromEntries(names.map((name) => [name, {}])),
    groundSnap: { createGroundSnap: () => ({ clear() {} }) },
  };
}

test('Live Flights takes `airlines` beside its own params and narrows each answer it is given', async (t) => {
  setLocale('en');
  let requests = 0;
  const source = {
    label: 'Fixture aircraft',
    async getSnapshot() {
      requests += 1;
      return {
        source: 'Fixture aircraft',
        observedAtMs: Date.now(),
        freshness: 'current',
        complete: true,
        records: [
          { id: 'a00001', callsign: 'SAS1415' },
          { id: 'a00002', callsign: 'NOZ7C' },
          { id: 'a00003', callsign: 'RYR9QV' },
        ],
      };
    },
  };
  const layer = createCivilFlightLayer({ source, services: services() });
  assert.equal(layer.getParams().airlines, null);
  assert.equal(
    layer.setParams({ airlines: SAS, models3dMode: 'all' }, { origin: 'user' }),
    true,
  );
  assert.deepEqual(layer.getParams(), {
    models3d: true,
    models3dMode: 'all',
    irBoost: false,
    selectedFlightsTrackingId: null,
    airlines: SAS,
  });
  layer.setParams({ models3dMode: 'proximity' }, { origin: 'user' });
  assert.equal(layer.getParams().airlines, SAS, 'another param leaves it');
  assert.equal(requests, 0, 'set before the layer starts, nothing is read');
  t.mock.method(console, 'log', () => {});
  await layer.update(null);
  assert.equal(requests, 1);
  // Before init no aircraft is drawn, but the answer came in narrowed: two
  // of its three were left out.
  assert.deepEqual(
    layer.getRowControls().chips.map((chip) => chip.label),
    ['SAS only · 0 of 2', 'Show all airlines'],
  );
  for (const bad of ['sas', 'SAS-', 'SAS_SZS', 42, {}]) {
    layer.setParams({ airlines: SAS });
    layer.setParams({ airlines: bad });
    assert.equal(layer.getParams().airlines, null, String(bad));
  }
  assert.equal(layer.getRowControls(), null);
});

test('Military Flights, handed the same options, takes no `airlines`', () => {
  const state = createDefaultLayerState();
  state.enabledLayerIds = ['flights', 'military'];
  state.options.flights.airlines = SAS;
  const mirrored = layerOptionsForRestore(state, 'military');
  assert.equal(mirrored.airlines, SAS);
  const military = createMilitaryFlightLayer({
    source: { label: 'Fixture aircraft', getSnapshot() {} },
    services: services(),
  });
  const before = military.getParams();
  assert.equal(military.setParams(mirrored, { origin: 'share-restore' }), true);
  assert.deepEqual(military.getParams(), before);
  assert.equal(Object.hasOwn(military.getParams(), 'airlines'), false);
});

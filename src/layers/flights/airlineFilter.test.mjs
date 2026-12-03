// Swedish fork: Live Flights for one airline (airlineFilter.js), on the
// layer's own airline and type filter (categories.js). Only its aircraft are
// drawn, the tracked one and one to be followed again aside; a narrower
// filter takes the others off the map at once, and a wider one, or none,
// reads the feed again, live or at the clock's time. The Layers row names
// the airline and how many of the aircraft read it shows, and `airlines:
// null` is every airline.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCategories } from './categories.js';
import { createControls } from './controls.js';
import { createFlightSnapshotRenderer } from './snapshotRenderer.js';
import { createMotion } from './motion.js';
import { createFlightState } from './state.js';
import { createLifecycle } from './lifecycle.js';
import { createAirlineFilter } from './airlineFilter.js';
import { createCivilFlightLayer } from './index.js';
import { createMilitaryFlightLayer } from '../military/index.js';
import {
  createDefaultLayerState,
  layerOptionsForRestore,
} from '../../data/layerState.js';
import { setLocale } from '../../i18n/index.js';

const SAS = ['SAS', 'SZS', 'SVS'];

/** Any property is a no-op function unless given. */
function stub(overrides = {}) {
  return new Proxy(overrides, {
    get: (target, key) => (key in target ? target[key] : () => undefined),
  });
}

/**
 * The snapshot renderer over an icon set of ids, with the layer's categories
 * and the airline filter beside them as the layer puts them (index.js), and
 * a layer whose polls and a timeline whose reloads are counted. The Military
 * layer is on and takes the `military` hexes.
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
  const context = { flightState, services, parts, layer };
  parts.categories = createCategories(context);
  // The two methods of queries.js the filter goes through.
  parts.queries = {
    methods: {
      setParams: (params) => {
        parts.categories.setCategories(params);
        return true;
      },
      getRowControls: () => parts.categories.rowControls(),
    },
  };
  parts.controls = createControls(context);
  const filter = createAirlineFilter(context);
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
    categories: parts.categories,
  });
  return {
    flightState,
    filter,
    updates,
    reloads,
    follow: (value) => {
      following = value;
    },
    /** Set the filter as the layer's params are set. */
    set: (airlines) => filter.methods.setParams({ airlines }),
    drawn: () => [...iconIds].sort(),
    /** Deliver `[id, callsign, fields]` records, as a poll does. */
    deliver(rows) {
      const accepted = apply(
        {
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
        },
        null,
      );
      flightState.feed._count = accepted.count;
      flightState.feed._lastUpdate = Date.now();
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

test('only the airline’s aircraft are drawn, and the tracked one and the one to be followed', () => {
  const h = harness();
  h.flightState._trackedIcao = 'a00004';
  h.flightState._pendingTrackingRestore = {
    id: 'a00005',
    generation: 0,
    origin: 'share-restore',
  };
  assert.equal(h.set('SAS-SZS-SVS'), true);
  const accepted = h.deliver([
    ...MIXED,
    // An emergency is no exception: the filter is the user's own choice.
    ['a00007', 'FIN7MV', { squawk: '7700' }],
    // Not a flight number: a designator, then a digit.
    ['a00008', 'SASX1'],
  ]);
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00004', 'a00005']);
  assert.equal(accepted.count, 4);
  assert.deepEqual(
    [...h.flightState.records.data.keys()].sort(),
    h.drawn(),
    'nothing else is loaded, so no answer about loaded aircraft names it',
  );
  assert.deepEqual(h.filter.current(), {
    airlines: 'SAS-SZS-SVS',
    airline: 'SAS',
    hidden: 4,
  });
});

test('a poll without an aircraft’s callsign keeps it by the callsign it had', () => {
  const h = harness();
  h.set(SAS);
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
  h.set('SAS-SZS-SVS-NOZ-NSZ');
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00003', 'a00004']);
  assert.equal(h.flightState.feed._count, 4);
  assert.equal(h.flightState.records.data.has('a00005'), false);
  assert.equal(h.filter.current().hidden, 2);
  h.set(SAS);
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00004']);
  assert.equal(h.flightState.feed._count, 3);
  assert.equal(h.filter.current().hidden, 3, 'of six read, three left out');
  assert.deepEqual(h.updates, []);
  assert.deepEqual(h.reloads, []);
  // The same airline in another order names it the same, and reads nothing.
  h.set('SVS-SAS-SZS');
  assert.equal(h.filter.current().airline, 'SAS');
  assert.deepEqual(h.drawn(), ['a00001', 'a00002', 'a00004']);
  assert.deepEqual(h.updates, []);
});

test('a wider filter, or none, reads the feed again at once; following the clock, the time shown', () => {
  const h = harness();
  h.set(SAS);
  h.deliver(MIXED);
  h.set('NOZ-NSZ');
  assert.deepEqual(
    h.drawn(),
    [],
    'the SAS aircraft go at once; the Norwegian come with the poll',
  );
  assert.deepEqual(h.updates, [h.flightState._viewer]);
  // null, as the row's chips send it, is every airline.
  h.set(null);
  assert.equal(h.filter.current(), null);
  assert.deepEqual(h.flightState._flightFilter.airlines, []);
  assert.equal(h.updates.length, 2);
  h.set(null);
  h.set('garbage');
  assert.equal(h.updates.length, 2, 'no filter again is no change');
  // Following the clock, the time shown is loaded again instead.
  h.follow(true);
  h.set(SAS);
  h.set(null);
  assert.equal(h.updates.length, 2);
  assert.deepEqual(h.reloads, [true]);
  // Off, nothing is read; it is read as the layer comes on.
  h.follow(false);
  h.flightState._icons.show = false;
  h.set(SAS);
  h.set(null);
  assert.equal(h.updates.length, 2);
  assert.deepEqual(h.reloads, [true]);
});

test('an aircraft no longer tracked leaves with the next answer', () => {
  const h = harness();
  h.flightState._trackedIcao = 'a00004';
  h.set(SAS);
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
  h.deliver([['a00005', 'DLH4AB']]);
  Object.assign(h.flightState.records.data.get('a00005'), {
    typeCode: 'A20N',
    typeLookedUp: true,
    typeName: 'Airbus A320neo',
    registration: 'D-AINA',
  });
  h.set(SAS);
  assert.deepEqual(h.drawn(), []);
  assert.equal(h.flightState.records.data.size, 0);
  h.set(null);
  h.deliver([['a00005', 'DLH4AB']]);
  const back = h.flightState.records.data.get('a00005');
  assert.equal(back.typeName, 'Airbus A320neo');
  assert.equal(back.registration, 'D-AINA');
  assert.equal(back.typeCode, 'A20N');
});

test('an airline the table does not name shows its designators', () => {
  const h = harness();
  h.set('NSZ-NOZ');
  assert.equal(h.filter.current().airline, 'Norwegian');
  h.set('ABC-DEF');
  assert.deepEqual(h.filter.current(), {
    airlines: 'ABC-DEF',
    airline: 'ABC, DEF',
    hidden: 0,
  });
});

test('aircraft the Military layer shows anyway are not counted as left out', () => {
  const h = harness({ military: ['ae0001'] });
  h.set(SAS);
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

test('the row is drawn again as the filter changes, and not for the same filter', () => {
  const h = harness();
  let paints = 0;
  h.flightState._panel = {
    invalidate: () => {
      paints += 1;
    },
  };
  h.set(SAS);
  assert.ok(paints > 0, 'a new filter draws the row');
  const before = paints;
  h.set([...SAS]);
  assert.equal(paints, before, 'the same filter draws nothing again');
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
  // The layer always sets its timeline (index.js); lifecycle stops it.
  flightState.timeline = { start() {}, stop() {} };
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

test('Live Flights takes `airlines` beside its own params, and its row names the airline', () => {
  setLocale('en');
  let requests = 0;
  const source = {
    label: 'Fixture aircraft',
    getSnapshot() {
      requests += 1;
    },
  };
  const layer = createCivilFlightLayer({ source, services: services() });
  const ids = () => layer.getRowControls().chips.map((chip) => chip.id);
  const categories = ids();
  assert.equal(categories.length, 7, 'a chip per category');
  assert.deepEqual(layer.getParams().airlines, []);
  assert.equal(
    layer.setParams(
      { airlines: 'SAS-SZS-SVS', models3dMode: 'all' },
      { origin: 'user' },
    ),
    true,
  );
  assert.deepEqual(layer.getParams().airlines, SAS);
  assert.equal(layer.getParams().models3dMode, 'all');
  layer.setParams({ models3dMode: 'proximity' }, { origin: 'user' });
  assert.deepEqual(layer.getParams().airlines, SAS, 'another param leaves it');
  assert.equal(requests, 0, 'set before the layer starts, nothing is read');
  // The airline by its name, and of the aircraft read how many are shown,
  // in place of the filter's own chip and line.
  const row = layer.getRowControls();
  assert.deepEqual(ids(), [
    ...categories,
    'airline-filter',
    'airline-filter-clear',
  ]);
  assert.equal(row.chips.at(-2).label, 'SAS only · 0 of 0');
  assert.equal(row.info, undefined);
  // With a type as well, the filter's own chip and line tell both, and the
  // airline's chips, which would say all its flights, give way.
  layer.setParams({ types: ['A320'] }, { origin: 'user' });
  assert.deepEqual(ids(), [...categories, 'flights-filter-clear']);
  assert.equal(layer.getRowControls().info, 'Only SAS, SZS, SVS, A320');
  // null is every airline; the type stays.
  layer.setParams({ airlines: null }, { origin: 'user' });
  assert.deepEqual(layer.getParams().airlines, []);
  assert.deepEqual(layer.getParams().types, ['A320']);
  assert.deepEqual(ids(), [...categories, 'flights-filter-clear']);
  layer.setParams({ types: [] }, { origin: 'user' });
  assert.deepEqual(ids(), categories);
  // A value that is no list of designators changes nothing.
  layer.setParams({ airlines: 'SAS' }, { origin: 'user' });
  for (const bad of ['SAS-', 'SAS_SZS', 'SA1', 42, {}]) {
    layer.setParams({ airlines: bad }, { origin: 'user' });
    assert.deepEqual(layer.getParams().airlines, ['SAS'], String(bad));
  }
});

test('from adsb.lol the row keeps its line, and a type filter is said ahead of it', () => {
  setLocale('en');
  const layer = createCivilFlightLayer({
    source: { label: 'adsb.lol', getSnapshot() {} },
    services: services(),
  });
  const row = () => layer.getRowControls();
  const ids = () => row().chips.map((chip) => chip.id);
  const categories = ids();
  const line = row().info;
  assert.match(line, /^adsb\.lol · /);
  // An airline alone: its chips name it, and the line is adsb.lol's.
  layer.setParams({ airlines: 'SAS-SZS-SVS' }, { origin: 'user' });
  assert.deepEqual(ids(), [
    ...categories,
    'airline-filter',
    'airline-filter-clear',
  ]);
  assert.equal(row().info, line);
  // A type, kept from an earlier visit or asked by voice, is always said.
  layer.setParams({ airlines: [], types: ['A320'] }, { origin: 'user' });
  assert.deepEqual(ids(), [...categories, 'flights-filter-clear']);
  assert.equal(row().info, `Only A320 · ${line}`);
  layer.setParams({ airlines: 'SAS-SZS-SVS' }, { origin: 'user' });
  assert.deepEqual(ids(), [...categories, 'flights-filter-clear']);
  assert.equal(row().info, `Only SAS, SZS, SVS, A320 · ${line}`);
  // No filter: the line alone again.
  layer.setParams({ airlines: [], types: [] }, { origin: 'user' });
  assert.deepEqual(ids(), categories);
  assert.equal(row().info, line);
});

test('Military Flights, handed the same options, takes no `airlines`', () => {
  const state = createDefaultLayerState();
  state.enabledLayerIds = ['flights', 'military'];
  state.options.flights.airlines = 'SAS-SZS-SVS';
  const mirrored = layerOptionsForRestore(state, 'military');
  assert.equal(mirrored.airlines, 'SAS-SZS-SVS');
  const military = createMilitaryFlightLayer({
    source: { label: 'Fixture aircraft', getSnapshot() {} },
    services: services(),
  });
  const before = military.getParams();
  assert.equal(military.setParams(mirrored, { origin: 'share-restore' }), true);
  assert.deepEqual(military.getParams(), before);
  assert.equal(Object.hasOwn(military.getParams(), 'airlines'), false);
});

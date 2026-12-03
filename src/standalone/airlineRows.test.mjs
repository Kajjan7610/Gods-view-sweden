// Swedish fork: the search box's airline rows (airlineRows.js) over a fake
// Live Flights layer that honours the airline filter's contract
// (categories.js: its `airlines` parameter is a list of ICAO designators, []
// for every airline, set as a list or joined by "-") and the shell's layer
// actions: which row a line gets in each state of the
// layer, what Enter may run, what running a row does, and what is read.
// Offline: nothing here asks any service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAirlineRows } from './airlineRows.js';
import { createOmnibar } from '../ui/omnibarRows.js';
import { formatNumber, setLocale } from '../i18n/index.js';
import { normalizeFlightFilter } from '../layers/flights/categories.js';

/** A loaded aircraft as the Flights layer's `getAnalystRecords` lists it. */
const aircraft = (icao24, callsign) => ({
  id: callsign || icao24,
  icao24,
  callsign,
  lat: 59.65,
  lon: 17.92,
});

const LOADED = [
  aircraft('4ac9e1', 'SAS1415'),
  aircraft('4ac9e2', 'SZS22'),
  aircraft('4ac9e3', ' svs1 '),
  aircraft('47a1b2', 'NOZ7C'),
  aircraft('4ca9f0', 'RYR9QV'),
  aircraft('4ac9e4', 'SASX1'),
  aircraft('4ac9e5', null),
];

/**
 * The filter as the layer keeps it (categories.js): a list of designators,
 * [] for every airline; a value it does not take keeps the one it has.
 */
const taken = (value, current = []) =>
  normalizeFlightFilter({ airlines: value }, { airlines: current, types: [] })
    .airlines;

/** SAS's designators, as the layer keeps them. */
const SAS = ['SAS', 'SZS', 'SVS'];

/** When the fake layer's answer was observed (its stats' `lastUpdate`). */
const ANSWERED_AT = Date.UTC(2026, 10, 29, 12);

/**
 * A Live Flights layer with `records` loaded, on or off, and its filter, and
 * whether it has answered since it came on (`answered`, its stats'
 * `lastUpdate`); the shell's actions on it; and what was read and done: how
 * often its module and its state were asked for, each `getAnalystRecords`
 * call, and each action in order.
 */
function flightsLayer({
  records = LOADED,
  on = true,
  airlines = [],
  answered = true,
} = {}) {
  const state = { on, airlines: taken(airlines), answered };
  const reads = { module: 0, records: [], layerOn: 0 };
  const done = [];
  const module = {
    getParams: () => ({
      models3d: true,
      airlines: [...state.airlines],
      types: [],
    }),
    // Lists nothing while off, as the layer does.
    getAnalystRecords(maxCount) {
      reads.records.push(maxCount);
      return state.on ? records.slice(0, maxCount) : [];
    },
    getStats: () => ({
      count: state.on ? records.length : 0,
      lastUpdate: state.answered ? ANSWERED_AT : null,
    }),
  };
  const actions = {
    isLayerOn(id) {
      reads.layerOn += 1;
      return id === 'flights' && state.on;
    },
    async setLayer(id, enabled) {
      done.push(['setLayer', id, enabled]);
      if (id === 'flights') state.on = enabled;
      return true;
    },
    setLayerParams(id, params) {
      done.push(['setLayerParams', id, params]);
      if (id === 'flights' && Object.hasOwn(params, 'airlines'))
        state.airlines = taken(params.airlines, state.airlines);
      return true;
    },
  };
  const airlineRows = createAirlineRows({
    flights: () => {
      reads.module += 1;
      return module;
    },
  });
  return {
    airlineRows,
    actions,
    state,
    reads,
    done,
    rows: (text) => airlineRows.rows(text, actions),
    run: (row, options) => airlineRows.run(row, { ...actions, ...options }),
  };
}

/** A row as the test reads it. */
const outline = ({ id, label, enter, disabled, position, airlines }) => ({
  id,
  label,
  enter,
  ...(disabled && { disabled }),
  position,
  airlines,
});

test('a line that names no airline answers nothing and reads no layer', () => {
  const layer = flightsLayer();
  for (const text of [
    '',
    '   ',
    'Västerås',
    'show flights',
    // A code in lower case is a word ("fin", "sk"), and a name that is also
    // an everyday word or place names nothing.
    'sk',
    'fin',
    'hop',
    'Delta',
    'United',
    // A flight number or callsign is the flight number lookup's.
    'SK1415',
    'SAS1415',
    'SASX',
    'SAS '.repeat(20),
    null,
    undefined,
    42,
  ])
    assert.deepEqual(layer.rows(text), [], String(text));
  assert.deepEqual(layer.reads, { module: 0, records: [], layerOn: 0 });
});

test('with Live Flights off: one row that shows the airline on the map', () => {
  const layer = flightsLayer({ on: false });
  assert.deepEqual(layer.rows('SAS').map(outline), [
    {
      id: 'airlines:SAS-SZS-SVS',
      label: 'Show SAS flights on the map',
      enter: true,
      position: 'first',
      airlines: 'SAS-SZS-SVS',
    },
  ]);
  const [row] = layer.rows('Norwegian');
  assert.equal(row.hint, 'Live Flights · airline filter');
  assert.equal(row.icon, 'flight');
  assert.equal(row.airlines, 'NOZ-NSZ');
  // Off, a filter already set is no reason to say otherwise.
  layer.state.airlines = SAS;
  assert.equal(layer.rows('SAS')[0].label, 'Show SAS flights on the map');
  assert.deepEqual(
    layer.reads.records,
    [],
    'an off layer’s records are not read',
  );
});

test('a name in words leads and runs on Enter; a code comes after the place row', () => {
  const layer = flightsLayer({ on: false });
  for (const [text, enter, airlines] of [
    ['SAS', true, 'SAS-SZS-SVS'],
    ['sas', true, 'SAS-SZS-SVS'],
    ['Scandinavian Airlines', true, 'SAS-SZS-SVS'],
    ['SAS-flyg', true, 'SAS-SZS-SVS'],
    ['Norwegian', true, 'NOZ-NSZ'],
    ['Ryanair flights', true, 'RYR-MAY-RYS-RUK-LDA'],
    ['SK', false, 'SAS-SZS-SVS'],
    ['SZS', false, 'SAS-SZS-SVS'],
    ['D8', false, 'NOZ-NSZ'],
    ['FIN', false, 'FIN'],
  ]) {
    const [row] = layer.rows(text);
    assert.equal(row.enter, enter, text);
    assert.equal(row.position, enter ? 'first' : 'after-place', text);
    assert.equal(row.airlines, airlines, text);
  }
});

test('with Live Flights on and no filter: the count of the airline’s loaded aircraft', () => {
  const layer = flightsLayer();
  // SAS1415, SZS22 and " svs1 ": SASX1 is no airline callsign.
  assert.deepEqual(layer.rows('SAS').map(outline), [
    {
      id: 'airlines:SAS-SZS-SVS',
      label: 'Show all 3 SAS flights here',
      enter: true,
      position: 'first',
      airlines: 'SAS-SZS-SVS',
    },
  ]);
  assert.equal(
    layer.rows('Norwegian')[0].label,
    'Show 1 Norwegian flight here',
  );
  assert.equal(layer.rows('FR')[0].label, 'Show 1 Ryanair flight here');
  assert.equal(layer.rows('FR')[0].enter, false);
  // One read of every loaded record per line.
  assert.deepEqual(layer.reads.records, [100_000, 100_000, 100_000, 100_000]);
});

test('the count is written as the page’s language writes numbers', (t) => {
  t.after(() => setLocale('en'));
  const many = Array.from({ length: 1200 }, (_, index) =>
    aircraft(`4a${String(index).padStart(4, '0')}`, `SAS${index + 1}`),
  );
  const label = () => flightsLayer({ records: many }).rows('SAS')[0].label;
  assert.equal(label(), 'Show all 1,200 SAS flights here');
  for (const locale of ['sv', 'de', 'ar']) {
    setLocale(locale);
    const written = formatNumber(1200);
    assert.notEqual(written, '1200', locale);
    assert.ok(label().includes(written), `${locale}: ${label()}`);
    assert.ok(!label().includes('1200'), `${locale}: ${label()}`);
  }
});

test('with Live Flights on but nothing come in yet: the row that shows the airline on the map', () => {
  // Just switched on, its first answer still to come: nothing loaded says
  // nothing about the airline.
  const waiting = flightsLayer({ records: [], answered: false });
  assert.deepEqual(waiting.rows('Finnair').map(outline), [
    {
      id: 'airlines:FIN',
      label: 'Show Finnair flights on the map',
      enter: true,
      position: 'first',
      airlines: 'FIN',
    },
  ]);
  // A code, or a name that is also a place ("Emirates" just after the page
  // loads): the same row, after the place row.
  for (const [text, airline] of [
    ['AY', 'Finnair'],
    ['Emirates', 'Emirates'],
    ['EK', 'Emirates'],
  ]) {
    const [row] = waiting.rows(text);
    assert.equal(row.label, `Show ${airline} flights on the map`, text);
    assert.equal(row.disabled, undefined, text);
    assert.equal(row.enter, false, text);
    assert.equal(row.position, 'after-place', text);
  }
  // Answered with nothing at all, or with others only: none here.
  assert.equal(
    flightsLayer({ records: [] }).rows('Emirates')[0].disabled,
    true,
  );
  assert.equal(
    flightsLayer({ answered: false }).rows('Emirates')[0].disabled,
    true,
  );
  // A layer that keeps no stats, with nothing loaded: nothing tells it has
  // answered, so the airline is offered on the map.
  const [statless] = createAirlineRows({
    flights: () => ({
      getParams: () => ({ airlines: [] }),
      getAnalystRecords: () => [],
    }),
  }).rows('Emirates', { isLayerOn: () => true });
  assert.equal(statless.label, 'Show Emirates flights on the map');
  assert.equal(statless.disabled, undefined);
});

test('with none of the airline’s aircraft loaded: a row that says so, after the place row, and never runs', () => {
  const layer = flightsLayer();
  // Named in words or by a code alike: after the place row, which keeps
  // Enter.
  for (const text of ['Finnair', 'AY']) {
    const [row, ...more] = layer.rows(text);
    assert.deepEqual(more, [], text);
    assert.deepEqual(outline(row), {
      id: 'airlines:FIN:none',
      label: 'No Finnair flights loaded here',
      enter: false,
      disabled: true,
      position: 'after-place',
      airlines: undefined,
    });
    assert.equal(row.icon, 'info');
  }
  const [empty] = flightsLayer({ records: [] }).rows('SAS');
  assert.equal(empty.disabled, true);
  assert.equal(empty.position, 'after-place');
});

test('with this airline’s filter set: a row that shows every airline again', () => {
  // Its designators in any order are the same filter.
  for (const airlines of ['SAS-SZS-SVS', 'SVS-SAS-SZS']) {
    const layer = flightsLayer({ airlines });
    assert.deepEqual(layer.rows('SAS').map(outline), [
      {
        id: 'airlines:all',
        label: 'Show all airlines again',
        enter: true,
        position: 'first',
        airlines: [],
      },
    ]);
    assert.equal(layer.rows('SK')[0].enter, false);
    assert.equal(layer.rows('SK')[0].icon, 'close');
    assert.deepEqual(layer.reads.records, [], 'nothing is counted');
  }
});

test('with another airline’s filter set: a row that shows this one instead', () => {
  const layer = flightsLayer({ airlines: 'NOZ-NSZ' });
  assert.deepEqual(layer.rows('SAS').map(outline), [
    {
      id: 'airlines:SAS-SZS-SVS',
      label: 'Show SAS flights on the map',
      enter: true,
      position: 'first',
      airlines: 'SAS-SZS-SVS',
    },
  ]);
  // Part of SAS's designators only is another filter too.
  layer.state.airlines = ['SAS'];
  assert.equal(layer.rows('SAS')[0].airlines, 'SAS-SZS-SVS');
  assert.deepEqual(layer.reads.records, []);
});

test('a missing layer, one without the filter, one that throws, or no layer state, answer nothing', () => {
  const actions = { isLayerOn: () => true };
  const rowsOf = (flights, given = actions) =>
    createAirlineRows({ flights }).rows('SAS', given);
  assert.deepEqual(createAirlineRows().rows('SAS', actions), []);
  assert.deepEqual(
    rowsOf(() => null),
    [],
  );
  assert.deepEqual(
    rowsOf(() => ({ getParams: () => ({ models3d: true }) })),
    [],
  );
  assert.deepEqual(
    rowsOf(() => ({})),
    [],
  );
  assert.deepEqual(
    rowsOf(() => {
      throw new Error('no catalog');
    }),
    [],
  );
  assert.deepEqual(
    rowsOf(() => ({
      getParams: () => ({ airlines: [] }),
      getAnalystRecords() {
        throw new Error('broken');
      },
    })),
    [],
  );
  const layer = flightsLayer();
  assert.deepEqual(layer.airlineRows.rows('SAS'), []);
  assert.deepEqual(layer.airlineRows.rows('SAS', {}), []);
  assert.deepEqual(layer.reads, { module: 0, records: [], layerOn: 0 });
});

test('running a row sets the filter, then switches Live Flights on if need be', async () => {
  const layer = flightsLayer({ on: false });
  assert.equal(await layer.run(layer.rows('SAS')[0]), true);
  // The filter first: the layer's first answer is narrowed already.
  assert.deepEqual(layer.done, [
    ['setLayerParams', 'flights', { airlines: 'SAS-SZS-SVS' }],
    ['setLayer', 'flights', true],
  ]);
  assert.equal(layer.state.on, true);
  assert.deepEqual(layer.state.airlines, SAS);
  // Now this airline's filter is set: its row shows every airline again.
  const [clear] = layer.rows('SAS');
  assert.equal(clear.label, 'Show all airlines again');
  assert.equal(await layer.run(clear), true);
  assert.deepEqual(layer.done.at(-1), [
    'setLayerParams',
    'flights',
    { airlines: [] },
  ]);
  assert.deepEqual(layer.state.airlines, []);
  // On and showing every airline: the count, and the filter it sets.
  assert.equal(
    layer.rows('Norwegian')[0].label,
    'Show 1 Norwegian flight here',
  );
  assert.equal(await layer.run(layer.rows('Norwegian')[0]), true);
  assert.deepEqual(layer.state.airlines, ['NOZ', 'NSZ']);
  // Another airline's filter set: this one's takes its place.
  assert.equal(await layer.run(layer.rows('SK')[0]), true);
  assert.deepEqual(layer.state.airlines, SAS);
  assert.equal(
    layer.done.filter(([name]) => name === 'setLayer').length,
    1,
    'a layer already on is not switched again',
  );
});

test('showing every airline again leaves a layer that is off as it is', async () => {
  const layer = flightsLayer({ on: false, airlines: 'SAS-SZS-SVS' });
  assert.equal(await layer.run({ id: 'airlines:all', airlines: [] }), true);
  assert.deepEqual(layer.done, [
    ['setLayerParams', 'flights', { airlines: [] }],
  ]);
  assert.equal(layer.state.on, false);
});

test('a row that cannot run sets nothing; a filter taken stays when the layer then will not come on', async () => {
  const none = flightsLayer().rows('Finnair')[0];
  const off = flightsLayer({ on: false });
  const show = off.rows('SAS')[0];
  // A disabled row, a row of no filter, and no actions.
  for (const row of [
    none,
    null,
    {},
    { airlines: '' },
    { airlines: null },
    { airlines: 42 },
    { airlines: ['SAS'] },
  ])
    assert.equal(await off.run(row), false, JSON.stringify(row));
  assert.equal(await off.airlineRows.run(show), false);
  assert.equal(
    await off.airlineRows.run(show, { isLayerOn: () => false }),
    false,
  );
  // Off, with no way to switch it on: no filter is set either.
  assert.equal(
    await off.airlineRows.run(show, {
      isLayerOn: () => false,
      setLayerParams: off.actions.setLayerParams,
    }),
    false,
  );
  assert.deepEqual(off.done, []);
  // Live Flights would not switch on: the filter set stays, and the layer's
  // row shows it once it is on.
  const refused = flightsLayer({ on: false });
  refused.actions.setLayer = async () => false;
  assert.equal(await refused.run(show), false);
  assert.deepEqual(refused.done, [
    ['setLayerParams', 'flights', { airlines: 'SAS-SZS-SVS' }],
  ]);
  assert.deepEqual(refused.state.airlines, SAS);
  assert.equal(refused.state.on, false);
  // The layer refuses the parameter: it is not switched on for it.
  const refusing = flightsLayer({ on: false });
  refusing.actions.setLayerParams = () => false;
  assert.equal(await refusing.run(show), false);
  assert.deepEqual(refusing.done, []);
  assert.equal(refusing.state.on, false);
  // Refused, or throwing, on a layer that is on.
  const rejecting = flightsLayer();
  rejecting.actions.setLayerParams = () => false;
  assert.equal(await rejecting.run(show), false);
  rejecting.actions.setLayerParams = () => {
    throw new Error('refused');
  };
  assert.equal(await rejecting.run(show), false);
});

test('a run superseded before it starts changes nothing; once started, its filter stays', async () => {
  const layer = flightsLayer({ on: false });
  const [show] = layer.rows('SAS');
  // Aborted before it starts: nothing.
  const early = new AbortController();
  early.abort();
  assert.equal(await layer.run(show, { signal: early.signal }), false);
  assert.deepEqual(layer.done, []);
  // Aborted while Live Flights switches on: the filter was set first and
  // stays, and the layer comes on (the field shows nothing of the answer).
  const late = new AbortController();
  const setLayer = layer.actions.setLayer;
  layer.actions.setLayer = async (...args) => {
    const result = await setLayer(...args);
    late.abort();
    return result;
  };
  await layer.run(show, { signal: late.signal });
  assert.deepEqual(layer.done, [
    ['setLayerParams', 'flights', { airlines: 'SAS-SZS-SVS' }],
    ['setLayer', 'flights', true],
  ]);
  assert.deepEqual(layer.state.airlines, SAS);
  assert.equal(layer.state.on, true);
});

test('in the search box, a name leads and is what Enter runs; a code follows the place row', () => {
  const omnibar = createOmnibar({
    layers: [{ id: 'flights', name: 'Live Flights', enabled: true }],
  });
  const layer = flightsLayer();
  const rowsFor = (text, context = {}) =>
    omnibar.rows(text, {
      entities: () => [],
      ...context,
      hostRows: layer.rows(text),
    });
  const named = rowsFor('Norwegian');
  assert.equal(named.rows[0].kind, 'host');
  assert.equal(named.rows[0].label, 'Show 1 Norwegian flight here');
  assert.equal(named.defaultIndex, 0);
  // A code with a place row: offered after it, and Enter searches the place.
  const coded = rowsFor('FIN', {
    places: [{ name: 'Fin', detail: 'Iran', latitude: 27.6, longitude: 55.9 }],
  });
  assert.deepEqual(coded.rows.map((row) => row.kind).slice(0, 2), [
    'place',
    'host',
  ]);
  assert.equal(coded.defaultIndex, 0);
  // A code too short for a place: right after the list's own first row,
  // never what Enter runs.
  const short = rowsFor('SK');
  assert.deepEqual(
    short.rows.map((row) => row.kind),
    ['ask', 'host'],
  );
  assert.equal(short.defaultIndex, -1);
  // None loaded: listed after the place row, and Enter searches the place
  // as it did before, named in words or not.
  for (const text of ['Finnair', 'Finnair flights']) {
    const none = rowsFor(text);
    assert.equal(none.rows[0].kind, 'place', text);
    assert.equal(none.rows[1].kind, 'host', text);
    assert.equal(none.rows[1].label, 'No Finnair flights loaded here', text);
    assert.equal(none.rows[1].disabled, true, text);
    assert.equal(none.defaultIndex, 0, text);
  }
  // With looked-up places, right after the first.
  const placed = rowsFor('Finnair', {
    places: ['Helsinki', 'Vantaa'].map((name, index) => ({
      name,
      detail: 'Finland',
      latitude: 60.2 + index,
      longitude: 24.9,
    })),
  });
  assert.deepEqual(placed.rows.map((row) => row.kind).slice(0, 3), [
    'place',
    'host',
    'place',
  ]);
  assert.equal(placed.defaultIndex, 0);
});

test('the rows speak the page’s language; the airline’s name is shown as is', (t) => {
  setLocale('sv');
  t.after(() => setLocale('en'));
  const label = (options, text = 'SAS') =>
    flightsLayer(options).rows(text)[0].label;
  assert.equal(label({ on: false }), 'Visa SAS-flyg på kartan');
  assert.equal(label({}), 'Visa alla 3 SAS-flyg här');
  assert.equal(label({}, 'Norwegian'), 'Visa 1 Norwegian-flyg här');
  assert.equal(label({}, 'Finnair'), 'Inga Finnair-flyg laddade här');
  assert.equal(label({ airlines: 'SAS-SZS-SVS' }), 'Visa alla flygbolag igen');
  assert.equal(
    flightsLayer().rows('SAS')[0].hint,
    'Liveflyg · flygbolagsfilter',
  );
});

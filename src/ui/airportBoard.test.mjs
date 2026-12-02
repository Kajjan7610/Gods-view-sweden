// The airport board: its search, tones, "now" line and queue lengths, the
// card offered over an airport, and the board's opening, filtering,
// details, day switch and closing against a stubbed /api/airport-board.
import assert from 'node:assert/strict';
import test from 'node:test';
import { fromDegrees } from '../geo/ellipsoid.js';
import { bindFakeDraw } from '../testSupport/fakeDrawPort.mjs';
import { fakeCameraPort } from '../testSupport/fakeCameraPort.mjs';
import { createAirportBoard } from './airportBoard.js';
import {
  aircraftFor,
  aircraftIndex,
  aircraftMatch,
  airportUnder,
  flightTone,
  matchesQuery,
  nowIndex,
  queueLevel,
  queueMarkers,
} from './airportBoardModel.js';

const NOW = Date.parse('2026-11-07T12:00:00Z');
const at = (hhmm) => Date.parse(`2026-11-07T${hhmm}:00Z`);

function flight(id, hhmm, extra = {}) {
  return {
    id: `${id}:${at(hhmm)}`,
    flight: id,
    callsign: null,
    airline: 'SAS',
    place: { sv: 'Köpenhamn', en: 'Copenhagen' },
    placeIata: 'CPH',
    via: [],
    codeshares: [],
    planned: at(hhmm),
    expected: at(hhmm),
    actual: null,
    delayMinutes: 0,
    statusCode: 'SCH',
    status: { sv: 'Planerad', en: 'Scheduled' },
    remark: null,
    canceled: false,
    terminal: 'T5',
    gate: 'F39',
    checkIn: null,
    baggage: null,
    scope: 'S',
    ...extra,
  };
}

test('a search matches flight numbers, places in either language and airlines', () => {
  const sas = flight('SK1427', '13:00', {
    codeshares: ['LH6060'],
    via: [{ sv: 'Visby', en: 'Visby' }],
  });
  for (const query of [
    'sk1427',
    'SK 1427',
    'köpen',
    'kopenhamn',
    'copenhagen',
    'cph',
    'sas',
    'lh6060',
    'visby',
    'sas köp',
  ])
    assert.equal(matchesQuery(sas, query), true, query);
  for (const query of ['oslo', 'sk 99', 'sas oslo'])
    assert.equal(matchesQuery(sas, query), false, query);
  assert.equal(matchesQuery(sas, '  '), true);
});

test("a row's tone: cancelled, gone, bad news, good news", () => {
  const kind = 'departures';
  assert.equal(
    flightTone(flight('A', '13:00', { canceled: true }), kind, NOW),
    'canceled',
  );
  assert.equal(
    flightTone(flight('A', '11:00', { statusCode: 'ACT' }), kind, NOW),
    'gone',
  );
  assert.equal(
    flightTone(flight('A', '11:00', { actual: at('11:05') }), kind, NOW),
    'gone',
  );
  assert.equal(
    flightTone(flight('A', '13:00', { delayMinutes: 20 }), kind, NOW),
    'negative',
  );
  assert.equal(
    flightTone(
      flight('A', '13:00', {
        remark: { sv: 'Försenad', en: 'Delayed', tone: 'negative' },
      }),
      kind,
      NOW,
    ),
    'negative',
  );
  assert.equal(
    flightTone(
      flight('A', '12:10', {
        remark: { sv: 'Boarding', en: 'Boarding', tone: 'positive' },
      }),
      kind,
      NOW,
    ),
    'positive',
  );
  assert.equal(
    flightTone(flight('A', '13:00', { delayMinutes: 5 }), kind, NOW),
    'neutral',
  );
  // An arrival is gone once landed.
  assert.equal(
    flightTone(flight('A', '11:00', { statusCode: 'LAN' }), 'arrivals', NOW),
    'gone',
  );
});

test('"now" falls before the first flight scheduled from now on', () => {
  const day = [
    flight('A', '10:00', { statusCode: 'ACT' }),
    flight('B', '11:00', { delayMinutes: 300 }),
    flight('C', '12:00'),
    flight('D', '13:00'),
  ];
  assert.equal(nowIndex(day, NOW), 2);
  assert.equal(nowIndex(day.slice(0, 2), NOW), 2, 'none still to come');
});
test('queue lengths: short, medium, long', () => {
  assert.equal(queueLevel(0), 'short');
  assert.equal(queueLevel(5), 'medium');
  assert.equal(queueLevel(15), 'long');
  assert.equal(
    queueLevel(2, true),
    'long',
    'Swedavia says the queue overflows',
  );
});

test('the airport under the view: near its point and low enough', () => {
  assert.equal(
    airportUnder({ lat: 59.65, lon: 17.93, height: 8000 })?.iata,
    'ARN',
  );
  assert.equal(airportUnder({ lat: 59.65, lon: 17.93, height: 40_000 }), null);
  assert.equal(airportUnder({ lat: 59.33, lon: 18.07, height: 3000 }), null);
  assert.equal(
    airportUnder({ lat: 59.355, lon: 17.94, height: 3000 })?.iata,
    'BMA',
  );
  assert.equal(airportUnder(null), null);
});

/**
 * A scene object with the renderer's camera and query bound to it: the
 * ground under the canvas centre is `camera`'s `lat` and `lon`, and
 * `settle` ends a move.
 */
function fakeViewer(lat, lon, height) {
  const camera = { lat, lon };
  const port = fakeCameraPort({ pose: { lon, lat, height } });
  const flights = [];
  port.port.flyTo = (destination, options) => {
    flights.push({ destination, options });
    return { done: Promise.resolve('complete'), cancel() {} };
  };
  const viewer = {
    camera,
    flights,
    canvas: { clientWidth: 800, clientHeight: 600 },
    settle: () => port.emit('moveEnd'),
  };
  bindFakeDraw(viewer, {
    camera: port.port,
    query: { pickEllipsoid: () => fromDegrees(camera.lon, camera.lat) },
  });
  return viewer;
}

const boardBody = (date = '2026-11-07') => ({
  airport: { iata: 'ARN', name: 'Stockholm Arlanda', queues: true },
  date,
  flights: true,
  departures: [
    flight('SK1', '10:00', { statusCode: 'ACT', actual: at('10:05') }),
    flight('SK2', '12:30', {
      delayMinutes: 25,
      expected: at('12:55'),
      remark: {
        sv: 'Försenad till 13:55',
        en: 'Delayed to 13:55',
        tone: 'negative',
      },
      checkIn: { from: 71, to: 82, status: { sv: 'Öppen', en: 'Open' } },
      gateOpen: at('12:00'),
      gateClose: at('12:20'),
      callsign: 'SAS2',
      registration: 'SEROH',
    }),
    flight('DY3', '14:00', {
      airline: 'Norwegian',
      place: { sv: 'Oslo', en: 'Oslo' },
    }),
  ],
  arrivals: [
    flight('SK4', '12:40', { baggage: { belt: '7', first: null, last: null } }),
  ],
  security: [
    {
      id: '5',
      name: 'Security Terminal 2',
      terminal: 'T2',
      fastTrack: false,
      minutes: 3,
      overflow: false,
    },
    {
      id: '6',
      name: 'Security Terminal 2 FastTrack',
      terminal: 'T2',
      fastTrack: true,
      minutes: 0,
      overflow: false,
    },
  ],
  updatedAt: NOW - 60_000,
  stale: false,
  fetchedAt: NOW,
});

function board(viewer = fakeViewer(59.33, 18.07, 3000), dataManager = null) {
  const published = [];
  const urls = [];
  let actions = null;
  const controller = createAirportBoard({
    viewer,
    dataManager,
    publish: (view) => published.push(view),
    connect: (next) => ((actions = next), () => {}),
    fetchImpl: async (url) => {
      urls.push(url);
      return new Response(
        JSON.stringify(
          boardBody(url.includes('tomorrow') ? '2026-11-08' : '2026-11-07'),
        ),
      );
    },
    now: () => NOW,
    documentRef: null,
  });
  return {
    controller,
    urls,
    act: (name, ...args) => actions[name](...args),
    latest: () => published.at(-1),
  };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 20));

test('the board opens on a day of rows, "now" before the first to go', async () => {
  const { controller, act, latest, urls } = board();
  act('open', 'arn');
  await settled();
  const view = latest().board;
  assert.equal(urls[0], '/api/airport-board?iata=ARN&date=today');
  assert.equal(view.name, 'Stockholm Arlanda');
  assert.deepEqual(
    view.tabs.map((tab) => tab.id),
    ['departures', 'arrivals', 'security', 'weather'],
  );
  assert.deepEqual(
    view.rows.map((row) => [row.flight, row.tone, row.nowBefore]),
    [
      ['SK1', 'gone', false],
      ['SK2', 'negative', true],
      ['DY3', 'neutral', false],
    ],
  );
  const late = view.rows[1];
  assert.ok(late.newTime, 'the new time shows beside the old');
  assert.match(late.status, /13:55/);
  assert.equal(late.where, 'T5 · F39');
  controller.destroy();
});

test('search, details, tabs, the day and closing', async () => {
  const { controller, act, latest, urls } = board();
  act('open', 'ARN');
  await settled();
  act('setQuery', 'oslo');
  assert.deepEqual(
    latest().board.rows.map((row) => row.flight),
    ['DY3'],
  );
  act('setQuery', 'nowhere');
  assert.equal(latest().board.rows.length, 0);
  assert.ok(latest().board.empty);
  act('setQuery', '');
  act('toggle', latest().board.rows[1].key);
  const details = latest().board.rows[1].details;
  assert.ok(details.some((item) => item.value === 'SAS2'));
  assert.ok(details.some((item) => /71/.test(item.value)));
  assert.ok(details.some((item) => item.value === 'SEROH'));
  act('setTab', 'arrivals');
  assert.equal(latest().board.rows[0].flight, 'SK4');
  assert.match(latest().board.rows[0].where, /7/);
  act('setTab', 'security');
  const queues = latest().board.rows;
  assert.deepEqual(
    queues.map((row) => [row.level, row.fastTrack]),
    [
      ['short', false],
      ['short', true],
    ],
  );
  act('setTab', 'departures');
  act('setDate', 'tomorrow');
  await settled();
  assert.equal(urls.at(-1), '/api/airport-board?iata=ARN&date=tomorrow');
  assert.equal(
    latest().board.rows.some((row) => row.nowBefore),
    false,
    'no "now" line on tomorrow\'s board',
  );
  act('close');
  assert.equal(latest().board, null);
  controller.destroy();
});

test('an airport without queue readings has no security tab', async () => {
  const { controller, act, latest } = board();
  act('open', 'VBY', 'security');
  await settled();
  assert.equal(latest().board.tab, 'departures');
  assert.deepEqual(
    latest().board.tabs.map((tab) => tab.id),
    ['departures', 'arrivals', 'weather'],
  );
  act('open', 'CPH');
  assert.equal(latest().board.iata, 'VBY', 'not a Swedavia airport: no change');
  controller.destroy();
});

test('a card is offered over the airport until closed there', async () => {
  const viewer = fakeViewer(59.65, 17.93, 8000);
  const { controller, act, latest } = board(viewer);
  viewer.settle();
  await new Promise((resolve) => setTimeout(resolve, 700));
  assert.equal(latest().card?.iata, 'ARN');
  act('dismissCard');
  assert.equal(latest().card, null);
  // Flying away and back offers it again.
  viewer.camera.lat = 59.33;
  viewer.camera.lon = 18.07;
  viewer.settle();
  await new Promise((resolve) => setTimeout(resolve, 700));
  assert.equal(latest().card, null);
  viewer.camera.lat = 59.65;
  viewer.camera.lon = 17.93;
  viewer.settle();
  await new Promise((resolve) => setTimeout(resolve, 700));
  assert.equal(latest().card?.iata, 'ARN');
  // An open board for the airport replaces its card.
  act('open', 'ARN');
  await settled();
  assert.equal(latest().card, null);
  controller.destroy();
});

test('queue markers: one per door, the ordinary lane leading', () => {
  const at = (lat, lon, extra) => ({ lat, lon, overflow: false, ...extra });
  const markers = queueMarkers([
    at(59.64442, 17.92809, { terminal: 'T2', fastTrack: false, minutes: 18 }),
    at(59.64442, 17.92809, { terminal: 'T2', fastTrack: true, minutes: 2 }),
    at(59.64775, 17.92761, { terminal: 'T4', fastTrack: true, minutes: 0 }),
    at(59.65176, 17.93376, { terminal: 'T5', fastTrack: false, minutes: 6 }),
    { terminal: 'T3', fastTrack: false, minutes: 1, lat: null, lon: null },
  ]);
  assert.deepEqual(
    markers.map((m) => [
      m.terminal,
      m.minutes,
      m.fastTrack,
      m.onlyFastTrack,
      m.level,
    ]),
    [
      ['T2', 18, 2, false, 'long'],
      ['T4', 0, null, true, 'short'],
      ['T5', 6, null, false, 'medium'],
    ],
  );
  assert.deepEqual(queueMarkers(null), []);
});

test('the airport under the view, with a wider reach for the queue labels', () => {
  const view = { lat: 59.55, lon: 17.95, height: 30_000 };
  assert.equal(airportUnder(view), null, 'too far and too high for the card');
  assert.equal(
    airportUnder(view, undefined, { km: 20, height: 40_000 })?.iata,
    'ARN',
  );
});

test("a row's aircraft: by callsign, else by registration", () => {
  const index = aircraftIndex([
    { id: '4ac9e1', label: 'SAS1427', registration: 'SE-ROH' },
    { id: '4ac9e2', label: 'SE-DOX', registration: 'SE-DOX' },
    { id: '4ac9e3', label: '4ac9e3', registration: null },
    null,
  ]);
  assert.equal(aircraftFor({ callsign: 'SAS1427' }, index), '4ac9e1');
  assert.equal(aircraftFor({ callsign: 'sas 1427' }, index), '4ac9e1');
  assert.equal(
    aircraftFor({ callsign: 'NOPE1', registration: 'SEDOX' }, index),
    '4ac9e2',
    'a tail number matches with or without its dash',
  );
  assert.equal(
    aircraftFor({ callsign: 'SEDOX' }, index),
    null,
    'a registration label is no callsign',
  );
  assert.equal(
    aircraftFor({ callsign: '4AC9E3' }, index),
    null,
    'nor is a hex label',
  );
  assert.equal(
    aircraftFor({ callsign: null, registration: null }, index),
    null,
  );
  assert.equal(aircraftFor({ callsign: 'SAS1427' }, null), null);
  assert.deepEqual(aircraftMatch({ callsign: 'SAS1427' }, index), {
    id: '4ac9e1',
    by: 'callsign',
  });
  assert.deepEqual(aircraftMatch({ registration: 'SE-DOX' }, index), {
    id: '4ac9e2',
    by: 'registration',
  });
});

test('a row whose aircraft is in the air follows it; the board offers the layer when it is off', async () => {
  let enabled = false;
  const tracked = [];
  const turnedOn = [];
  const dataManager = {
    isEnabled: (id) => id === 'flights' && enabled,
    setEnabled: async (id, on, options) => {
      turnedOn.push([id, on, options.origin]);
      enabled = on;
      return true;
    },
    layers: new Map([
      [
        'flights',
        {
          module: {
            getAllPositions: (max) => {
              assert.ok(Number.isFinite(max) && max > 500);
              return [{ id: 'abc123', label: 'SAS2', registration: 'SE-ROH' }];
            },
            trackById: (id, options) => (
              tracked.push([id, options.origin]),
              true
            ),
          },
        },
      ],
    ]),
  };
  const { controller, act, latest } = board(undefined, dataManager);
  act('open', 'ARN');
  await settled();
  assert.equal(latest().board.flightsOff, true);
  assert.equal(
    latest().board.rows.some((row) => row.live),
    false,
  );
  await act('enableFlights');
  assert.deepEqual(turnedOn, [['flights', true, 'user']]);
  assert.equal(latest().board.flightsOff, false);
  const live = latest().board.rows.filter((row) => row.live);
  assert.deepEqual(
    live.map((row) => row.flight),
    ['SK2'],
  );
  act('follow', live[0].key);
  assert.deepEqual(tracked, [['abc123', 'user']]);
  assert.equal(latest().board, null, 'the board makes way for the aircraft');
  assert.equal(latest().card, null, "and so does the airport's card");
  controller.destroy();
});

test("the weather tab: the airport's METAR decoded, and a line under the title", async () => {
  const urls = [];
  let actions = null;
  const published = [];
  const controller = createAirportBoard({
    viewer: fakeViewer(59.33, 18.07, 3000),
    publish: (view) => published.push(view),
    connect: (next) => ((actions = next), () => {}),
    fetchImpl: async (url) => {
      urls.push(url);
      if (url.startsWith('/api/aviation-weather'))
        return new Response(
          JSON.stringify({
            reports: [
              {
                icao: 'ESSA',
                observed: NOW,
                windDir: 260,
                windVariable: false,
                windKt: 7,
                gustKt: null,
                visibilityM: 10000,
                cavok: true,
                clouds: [],
                temperatureC: 2,
                dewpointC: -1,
                qnhHpa: 1024,
                weather: null,
                category: 'VFR',
                metar: 'METAR ESSA 071120Z 26007KT CAVOK 02/M01 Q1024',
                taf: 'TAF ESSA 071100Z 0712/0818 26008KT CAVOK',
              },
            ],
          }),
        );
      return new Response(JSON.stringify(boardBody()));
    },
    now: () => NOW,
    documentRef: null,
  });
  actions.open('ARN');
  await settled();
  assert.ok(urls.includes('/api/aviation-weather?ids=ESSA'));
  const board = published.at(-1).board;
  assert.equal(board.weather.category, 'VFR');
  assert.match(board.weather.line, /260° 7 kt · 10 km or more · CAVOK · 2 °C/);
  actions.setTab('weather');
  const tab = published.at(-1).board;
  assert.equal(tab.kind, 'weather');
  assert.ok(tab.rows.some((row) => row.label === 'Wind'));
  assert.match(tab.metar, /^METAR ESSA/);
  assert.match(tab.taf, /^TAF ESSA/);
  assert.ok(tab.tabs.some((row) => row.id === 'weather'));
  controller.destroy();
});

test('the weather tab says the weather is loading, then that it could not be read', async () => {
  let actions = null;
  const published = [];
  const answers = [];
  const controller = createAirportBoard({
    viewer: fakeViewer(59.33, 18.07, 3000),
    publish: (view) => published.push(view),
    connect: (next) => ((actions = next), () => {}),
    fetchImpl: async (url) => {
      if (!url.startsWith('/api/aviation-weather'))
        return new Response(JSON.stringify(boardBody()));
      // The METAR waits for the test to answer it.
      return new Promise((resolve) => answers.push(resolve));
    },
    now: () => NOW,
    documentRef: null,
  });
  const warn = console.warn;
  console.warn = () => {};
  try {
    actions.open('ARN', 'weather');
    await settled();
    // The board is in; its weather is still on its way.
    assert.equal(published.at(-1).board.kind, 'weather');
    assert.equal(published.at(-1).board.empty, 'Loading the weather report…');
    answers.shift()(
      new Response(JSON.stringify({ error: 'upstream_failed' }), {
        status: 502,
      }),
    );
    await settled();
    const failed = published.at(-1).board;
    assert.equal(failed.empty, 'The weather report could not be read');
    assert.deepEqual(failed.rows, []);
    assert.equal(failed.weather, null, 'no line under the title');
    // The next read is not held back ten minutes by the failed one.
    actions.refresh();
    await settled();
    assert.equal(answers.length, 1, 'the weather is asked for again');
    answers.shift()(new Response(JSON.stringify({ reports: [] })));
    await settled();
    assert.equal(published.at(-1).board.empty, 'No weather report right now');
  } finally {
    console.warn = warn;
    controller.destroy();
  }
});

test('a destination opens the board filtered on it; the routes leave the board', async () => {
  const shown = [];
  let actions = null;
  const published = [];
  const controller = createAirportBoard({
    viewer: fakeViewer(59.33, 18.07, 3000),
    publish: (view) => published.push(view),
    connect: (next) => ((actions = next), () => {}),
    onShowRoutes: (iata) => shown.push(iata),
    fetchImpl: async () => new Response(JSON.stringify(boardBody())),
    now: () => NOW,
    documentRef: null,
  });
  controller.open('ARN', 'departures', 'OSL');
  await settled();
  assert.equal(published.at(-1).board.query, 'OSL');
  assert.equal(published.at(-1).board.routes, true);
  actions.showRoutes();
  assert.deepEqual(shown, ['ARN']);
  assert.equal(published.at(-1).board, null);
  controller.destroy();
});

test('a checkpoint is looked at from the south, its terminal ahead', async () => {
  let actions = null;
  const published = [];
  const viewer = fakeViewer(59.33, 18.07, 3000);
  const body = boardBody();
  body.security[0] = { ...body.security[0], lat: 59.6489, lon: 17.9293 };
  const controller = createAirportBoard({
    viewer,
    publish: (view) => published.push(view),
    connect: (next) => ((actions = next), () => {}),
    fetchImpl: async () => new Response(JSON.stringify(body)),
    now: () => NOW,
    documentRef: null,
  });
  actions.open('ARN');
  await settled();
  // A checkpoint without a position: nowhere to look.
  actions.showQueue('6');
  assert.equal(viewer.flights.length, 0);
  actions.showQueue('5');
  assert.equal(published.at(-1).board, null, 'the board makes way');
  assert.equal(viewer.flights.length, 1);
  const [{ destination, options }] = viewer.flights;
  assert.equal(destination.lon, 17.9293);
  assert.ok(Math.abs(destination.lat - (59.6489 - 0.0105)) < 1e-9);
  assert.equal(destination.height, 900);
  assert.equal(Math.round((options.orientation.pitch * 180) / Math.PI), -35);
  assert.equal(options.orientation.heading, 0);
  assert.equal(options.durationS, 2);
  controller.destroy();
});

test('showing a checkpoint on the map turns the queues layer on', async () => {
  for (const on of [false, true]) {
    let actions = null;
    const turnedOn = [];
    const viewer = fakeViewer(59.33, 18.07, 3000);
    const body = boardBody();
    body.security[0] = { ...body.security[0], lat: 59.6489, lon: 17.9293 };
    const controller = createAirportBoard({
      viewer,
      // Its label shows only with Köer och restider on (airportQueues.js).
      dataManager: {
        isEnabled: (id) => id === 'road-queues' && on,
        setEnabled: async (id, enabled, { origin }) =>
          turnedOn.push([id, enabled, origin]),
      },
      publish: () => {},
      connect: (next) => ((actions = next), () => {}),
      fetchImpl: async () => new Response(JSON.stringify(body)),
      now: () => NOW,
      documentRef: null,
    });
    actions.open('ARN');
    await settled();
    actions.showQueue('5');
    assert.deepEqual(turnedOn, on ? [] : [['road-queues', true, 'user']]);
    assert.equal(viewer.flights.length, 1);
    controller.destroy();
  }
});

// Swedish fork: SMHI's Swedish stations are one of the layer's networks,
// read from /api/air-quality-se without any key and rated as every other
// station is: the US AQI the layer computes (particles on their 12-hour
// NowCast) or a pollutant's EEA hourly bands. Where OpenAQ also reports a
// Swedish site, SMHI's own reading is the one shown. Each station's details
// name SMHI and its licence; the city dossier reads the stations on the
// European index.
import assert from 'node:assert/strict';
import test from 'node:test';

import { createAirQualityLayer } from './index.js';
import { createAirQualitySource } from './providers.js';
import {
  createSmhiAirQualityProvider,
  createSmhiAirQualitySource,
  normalizeSmhiReadings,
  smhiHourlyReadings,
} from './source.js';
import { EEA_HOURLY_BANDS, interpretHourly } from './interpretation.js';
import { aqiStations, stationIndex } from './usAqi.js';
import { AIR_QUALITY_UNRATED_COLOR } from './model.js';
import { createReferenceSources } from '../../sources/reference.js';
import { DATA_CREDITS } from '../../data/dataCredits.js';
import { setLocale, t as translate } from '../../i18n/index.js';
import { fromDegrees } from '../../geo/ellipsoid.js';
import { bindFakeDraw } from '../../testSupport/fakeDrawPort.mjs';
import { onAqiPeriods } from '../../testSupport/airQualityViewer.mjs';

const HOUR = 3600_000;
/** A heading that is a pick id (src/layers/swedishCardHeadings.test.mjs). */
const RAW_ID = /^[a-z][a-z0-9.,]*(?:[-_:][a-z0-9.,]+)+$/;
const LICENCE = {
  name: 'CC BY 4.0',
  attribution: 'SMHI',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};

/**
 * A station as the route answers it: each pollutant's hourly means, oldest
 * first, the newest ending `endAgo` before `now`.
 */
function routeStation(name, lat, lon, series, now, endAgo = 20 * 60_000) {
  const end = now - endAgo;
  const hours = Object.fromEntries(
    Object.entries(series).map(([parameter, values]) => [
      parameter,
      values.map((value, i) => ({
        value,
        at: end - (values.length - 1 - i) * HOUR,
      })),
    ]),
  );
  return {
    id: `${lat.toFixed(4)},${lon.toFixed(4)}`,
    name,
    lat,
    lon,
    pollutants: Object.fromEntries(
      Object.entries(hours).map(([parameter, list]) => [
        parameter,
        list.at(-1),
      ]),
    ),
    hours,
  };
}

/** Hornsgatan: twelve hours of fine particles, cleaner in the last seven. */
const hornsgatan = (now) =>
  routeStation(
    'Stockholm Hornsgatan',
    59.317,
    18.049,
    {
      'PM2.5': [30, 30, 30, 30, 30, 6, 6, 6, 6, 6, 6, 6],
      PM10: [20, 20, 20],
      NO2: [50, 55, 59.3],
    },
    now,
  );
const pitea = (now) =>
  routeStation('Piteå Hamnplan', 65.317, 21.479, { PM10: [110, 121.9] }, now);
const femman = (now) =>
  routeStation(
    'Göteborg Femman',
    57.7087,
    11.9702,
    { O3: [60, 62, 64], NO2: [12, 14, 15] },
    now,
  );

/** Let every settled provider answer land. */
const flush = () => new Promise((resolve) => setImmediate(resolve));

/**
 * The layer on `source`, its camera over Sweden on an 800 × 600 canvas
 * (`project` and `isOccluded` replace the renderer's, when given), with a
 * panel handle that counts its invalidations.
 */
function layerOn(source, { project, isOccluded = () => false, rect } = {}) {
  const moveEnd = new Set();
  const viewer = { canvas: { clientWidth: 800, clientHeight: 600 } };
  bindFakeDraw(viewer, {
    camera: {
      on(event, listener) {
        if (event !== 'moveEnd') return () => {};
        moveEnd.add(listener);
        return () => moveEnd.delete(listener);
      },
      viewRectangle: () => rect ?? { west: 10, south: 55, east: 25, north: 69 },
    },
    query: {
      pickEllipsoid: (x, y) =>
        fromDegrees(18.06 + (x - 400) * 0.001, 59.33 + (300 - y) * 0.001),
      isOccluded,
      ...(project ? { project } : {}),
    },
  });
  const panel = { invalidated: 0, invalidate: () => (panel.invalidated += 1) };
  const layer = createAirQualityLayer({
    source,
    overlayHost: { setEntries() {}, setVisible() {}, clearSource() {} },
  });
  layer.init(viewer, { panel });
  layer.enable();
  return {
    layer,
    panel,
    settle: () => [...moveEnd].forEach((listener) => listener()),
    listeners: () => moveEnd.size,
  };
}

/** SMHI alone, its route answering `answer` (a body, or a function of none). */
function smhiOnly(answer) {
  const asked = [];
  const source = createAirQualitySource({
    providers: [
      createSmhiAirQualityProvider({
        fetchImpl: async (url, init) => {
          asked.push({ url, redirect: init?.redirect });
          return Response.json(
            typeof answer === 'function' ? answer() : answer,
          );
        },
      }),
    ],
  });
  return { source, asked };
}

test('the route’s stations become SMHI’s hourly rows, in µg/m³ and with its licence', () => {
  const end = Date.parse('2026-11-28T12:00:00Z');
  const rows = smhiHourlyReadings(
    [
      {
        id: '59.3170,18.0490',
        name: 'Stockholm Hornsgatan',
        lat: 59.317,
        lon: 18.049,
        pollutants: { NO2: { value: 40, at: end } },
        hours: {
          NO2: [
            { value: 38, at: end - HOUR },
            { value: 40, at: end },
          ],
          // No air holds a negative concentration: a missing hour.
          PM10: [
            { value: 12, at: end - HOUR },
            { value: -0.4, at: end },
          ],
          // SMHI's route reads no SO2; a pollutant it does not offer is not read.
          SO2: [{ value: 3, at: end }],
        },
      },
      // From a route that gave only each pollutant's newest value.
      {
        id: '57.7087,11.9702',
        name: 'Göteborg Femman',
        lat: 57.7087,
        lon: 11.9702,
        pollutants: { O3: { value: 60, at: end } },
      },
      // Without an id or a place, and ahead of the clock: not read.
      { id: '', name: 'Utan id', lat: 60, lon: 15, hours: { NO2: [] } },
      {
        id: 'x',
        name: 'Utan läge',
        lat: '60',
        lon: 15,
        pollutants: { NO2: { value: 5, at: end } },
      },
      {
        id: 'later',
        name: 'Framtid',
        lat: 61,
        lon: 16,
        pollutants: { NO2: { value: 5, at: end + HOUR } },
      },
    ],
    end,
  );
  assert.deepEqual(
    rows.map((row) => `${row.name} ${row.parameter} ${row.value}`),
    [
      'Stockholm Hornsgatan PM10 12',
      'Stockholm Hornsgatan NO2 38',
      'Stockholm Hornsgatan NO2 40',
      'Göteborg Femman O3 60',
    ],
  );
  assert.deepEqual(rows[0], {
    stationId: '59.3170,18.0490',
    name: 'Stockholm Hornsgatan',
    lat: 59.317,
    lon: 18.049,
    id: 'smhi:59.3170,18.0490:PM10',
    provider: 'smhi',
    country: 'SE',
    zone: 'Sweden',
    network: 'SMHI',
    licenses: [LICENCE],
    parameter: 'PM10',
    scale: 'PM10',
    units: 'µg/m³',
    value: 12,
    observedMs: end - HOUR,
    kind: 'observation',
    averagingMinutes: 60,
    color: AIR_QUALITY_UNRATED_COLOR,
    label: '',
  });
});

test('one answer serves both views: every hour for the US AQI, the newest rated for a pollutant', async () => {
  let clock = Date.parse('2026-11-28T12:00:00Z');
  const asked = [];
  const source = createSmhiAirQualitySource({
    now: () => clock,
    fetchImpl: async (url, init) => {
      asked.push([url, init.redirect]);
      return Response.json({ stations: [hornsgatan(clock), pitea(clock)] });
    },
  });
  const aqi = await source.getSnapshot({ mode: 'aqi' });
  // Hours older than the six a reading is drawn for: the NowCast reads them.
  assert.equal(aqi.filter((row) => row.parameter === 'PM2.5').length, 12);
  assert.ok(aqi.some((row) => clock - row.observedMs > 6 * HOUR));
  const no2 = await source.getSnapshot({ parameter: 'NO2' });
  assert.deepEqual(
    no2.map((row) => [row.name, row.value, row.assessment.label]),
    [['Stockholm Hornsgatan', 59.3, 'Moderate']],
  );
  assert.equal(no2[0].assessment.method, 'EEA hourly pollutant bands');
  const pm10 = await source.getSnapshot({ parameter: 'PM10' });
  assert.deepEqual(
    pm10.map((row) => [row.name, row.assessment.label]),
    [
      ['Piteå Hamnplan', 'Poor'],
      ['Stockholm Hornsgatan', 'Fair'],
    ],
  );
  assert.deepEqual(asked, [['/api/air-quality-se', 'error']]);
  assert.deepEqual(source.getCoverage(), {
    stale: false,
    partial: false,
    atMs: null,
  });
  // The route answers now only: a past hour asks nothing and gets nothing.
  assert.deepEqual(
    await source.getSnapshot({ mode: 'aqi', atMs: clock - 3 * HOUR }),
    [],
  );
  assert.equal(source.getCoverage().atMs, null);
  assert.equal(asked.length, 1);
  // Five minutes on, the route is read again.
  clock += 5 * 60_000;
  await source.getSnapshot({ mode: 'aqi' });
  assert.equal(asked.length, 2);
});

test('an answer the route marks stale is said so, and serves as a fresh one does', async () => {
  let clock = Date.parse('2026-11-28T12:00:00Z');
  let reads = 0;
  let stale = true;
  const source = createSmhiAirQualitySource({
    now: () => clock,
    fetchImpl: async () => {
      reads += 1;
      return Response.json({ stations: [femman(clock)], stale });
    },
  });
  await source.getSnapshot({ mode: 'aqi' });
  assert.equal(source.getCoverage().stale, true);
  // While SMHI fails the route keeps its last stations: asking again within
  // the five minutes would only have it ask SMHI again.
  clock += 4 * 60_000;
  await source.getSnapshot({ parameter: 'O3' });
  assert.equal(reads, 1);
  assert.equal(source.getCoverage().stale, true);
  // Then it is asked again, and a recovery shows.
  stale = false;
  clock += 60_000;
  await source.getSnapshot({ mode: 'aqi' });
  assert.equal(reads, 2);
  assert.equal(source.getCoverage().stale, false);
});

test('a failed read is said again for five minutes without asking the route', async () => {
  let clock = Date.parse('2026-11-28T12:00:00Z');
  let reads = 0;
  let answer = () =>
    Response.json({ error: 'smhi_air_quality_unavailable' }, { status: 502 });
  const source = createSmhiAirQualitySource({
    now: () => clock,
    fetchImpl: async () => {
      reads += 1;
      return answer();
    },
  });
  const failure = await source.getSnapshot({ mode: 'aqi' }).catch((e) => e);
  assert.equal(failure.code, 'unavailable');
  clock += 4 * 60_000 + 59_000;
  assert.equal(
    await source.getSnapshot({ parameter: 'NO2' }).catch((e) => e),
    failure,
    'the same failure, unasked',
  );
  assert.equal(reads, 1);
  clock += 1_000;
  answer = () => Response.json({ stations: [hornsgatan(clock)] });
  assert.equal((await source.getSnapshot({ parameter: 'NO2' })).length, 1);
  assert.equal(reads, 2);
  // The route's request budget holds only until its own time.
  answer = () =>
    Response.json(
      { error: 'rate_limited' },
      { status: 429, headers: { 'Retry-After': '60' } },
    );
  clock += 5 * 60_000;
  assert.equal(
    (await source.getSnapshot({ mode: 'aqi' }).catch((e) => e)).code,
    'rate_limited',
  );
  clock += 60_000;
  await source.getSnapshot({ mode: 'aqi' }).catch(() => {});
  assert.equal(reads, 4);
  // A request its caller let go of is no failure: the next one asks.
  const gone = new AbortController();
  clock += 5 * 60_000;
  answer = () => {
    gone.abort();
    return Response.json({ stations: [] });
  };
  await source
    .getSnapshot({ mode: 'aqi', signal: gone.signal })
    .catch(() => {});
  answer = () => Response.json({ stations: [hornsgatan(clock)] });
  assert.ok((await source.getSnapshot({ mode: 'aqi' })).length > 0);
  assert.equal(reads, 6);
});

test('a Swedish station’s US AQI is the layer’s own, its particles on their 12-hour NowCast', async () => {
  const now = Date.now();
  const stations = [hornsgatan(now)];
  const { source } = smhiOnly({ stations });
  const { layer } = layerOn(source);
  await layer.update();
  await flush();
  const [record] = layer.getAnalystRecords();
  // What the layer's own rating makes of SMHI's rows.
  const rows = smhiHourlyReadings(stations, now);
  const [station] = aqiStations(rows);
  const expected = stationIndex(station);
  assert.equal(record.provider, 'smhi');
  assert.equal(record.name, 'Stockholm Hornsgatan');
  assert.equal(record.parameter, 'aqi');
  assert.equal(record.aqi.index, expected.aqi.index);
  assert.equal(record.aqi.leading, 'pm25');
  assert.equal(record.aqi.values.pm25, expected.used.pm25);
  assert.equal(station.valueMethods.pm25, 'nowcast');
  // The NowCast takes in the older, dirtier hours too.
  const [recent] = aqiStations(
    rows.filter((row) => now - row.observedMs <= 6 * HOUR),
  );
  assert.ok(expected.used.pm25 > stationIndex(recent).used.pm25);
  assert.equal(record.band, 'Good');
  assert.equal(layer.getStats().error, null);
});

test('a pollutant view rates each Swedish station on the EEA hourly bands', async () => {
  const now = Date.now();
  const { source } = smhiOnly({
    stations: [hornsgatan(now), pitea(now), femman(now)],
  });
  const { layer } = layerOn(source, {
    rect: { west: 5, south: 54, east: 25, north: 70 },
  });
  layer.setParams({ view: 'NO2' });
  await layer.update();
  await flush();
  assert.deepEqual(
    layer
      .getAnalystRecords()
      .map((record) => [record.name, record.value, record.band]),
    [
      ['Göteborg Femman', 15, 'Fair'],
      ['Stockholm Hornsgatan', 59.3, 'Moderate'],
    ],
  );
  // SMHI measures no SO2 or CO: those views are not on offer from it.
  assert.equal(layer.setParams({ view: 'SO2' }), false);
  assert.equal(layer.setParams({ view: 'CO' }), false);
});

test('the app’s air quality needs no key for Sweden; only OpenAQ asks for one', async (t) => {
  const now = Date.now();
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(String(url));
    if (String(url) === '/api/air-quality-se')
      return Response.json({ stations: [hornsgatan(now)] });
    // OpenAQ's route without its key.
    return Response.json({ error: 'no_key' }, { status: 428 });
  });
  const source = createReferenceSources()['air-quality'];
  assert.deepEqual(
    source.definitions.map((entry) => [
      entry.id,
      entry.requiresKeyId ?? null,
      entry.direct,
    ]),
    [
      ['openaq', 'openaq', false],
      ['smhi', null, true],
    ],
  );
  assert.equal(urls.length, 0, 'nothing is read before the layer asks');
  const { layer } = layerOn(source);
  await layer.update();
  await flush();
  assert.ok(urls.includes('/api/air-quality-se'));
  assert.ok(urls.some((url) => url.startsWith('/api/air-quality/openaq')));
  const stats = layer.getStats();
  assert.equal(stats.count, 1);
  assert.equal(stats.error, null);
  assert.equal(stats.keyRequired, false, 'SMHI drew: no key stands between');
  const controls = layer.getRowControls();
  assert.equal(controls.summary.status, '1 station');
  assert.deepEqual(
    controls.summary.lines.map((line) => line.text),
    ['OpenAQ: add a key in Provider Settings'],
  );
  assert.match(controls.summary.detail, /^SMHI · updated /);
  assert.equal(controls.summary.coverage, 'Sweden · SMHI');
  // OpenAQ answered that it has no key: the row names the network that did.
  assert.equal(stats.source, 'SMHI · Sweden');
  assert.equal(layer.source, stats.source);
});

test('a network without its key is named while no other network has answered', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) =>
    String(url) === '/api/air-quality-se'
      ? Response.json({ error: 'upstream' }, { status: 502 })
      : Response.json({ error: 'no_key' }, { status: 428 }),
  );
  const { layer } = layerOn(createReferenceSources()['air-quality']);
  await layer.update();
  await flush();
  const stats = layer.getStats();
  assert.equal(stats.count, 0);
  assert.equal(stats.source, 'OpenAQ · Worldwide · SMHI · Sweden');
});

/** OpenAQ's copy of the Hornsgatan site, ten metres off, from the EEA's feed. */
const OPENAQ_COPY = (now, parameter, value) => ({
  id: `openaq:77:${parameter}`,
  provider: 'openaq',
  stationId: '77',
  name: 'Hornsgatan 108',
  zone: 'Stockholm',
  lat: 59.31709,
  lon: 18.04908,
  parameter,
  scale: parameter,
  units: 'µg/m³',
  value,
  kind: 'observation',
  averagingMinutes: 60,
  observedMs: now - 20 * 60_000,
  network: 'EEA',
  monitor: true,
  color: AIR_QUALITY_UNRATED_COLOR,
  label: '',
});

test('where OpenAQ also reports a Swedish site, SMHI’s own reading is the one shown', async () => {
  const now = Date.now();
  const openaq = {
    id: 'openaq',
    title: 'Worldwide · OpenAQ',
    label: 'Air quality · Worldwide',
    network: 'OpenAQ',
    direct: false,
    worldwide: true,
    parameters: ['PM2.5', 'PM10', 'NO2', 'SO2', 'O3', 'CO'],
    source: {
      getSnapshot: async ({ mode, parameter }) =>
        mode === 'aqi'
          ? onAqiPeriods([
              OPENAQ_COPY(now, 'NO2', 61),
              OPENAQ_COPY(now, 'SO2', 4),
            ])
          : parameter === 'NO2'
            ? [interpretHourly(OPENAQ_COPY(now, 'NO2', 61))]
            : [],
    },
  };
  const smhi = createSmhiAirQualityProvider({
    fetchImpl: async () => Response.json({ stations: [hornsgatan(now)] }),
  });
  const { layer } = layerOn(
    createAirQualitySource({ providers: [openaq, smhi] }),
  );
  layer.setParams({ view: 'NO2' });
  await layer.update();
  await flush();
  // Both rated, both monitors: the network's own reading over the copy.
  assert.deepEqual(
    layer
      .getAnalystRecords()
      .map((record) => [record.provider, record.name, record.value]),
    [['smhi', 'Stockholm Hornsgatan', 59.3]],
  );
  // In the US AQI view the site's one station is SMHI's, taking in OpenAQ's
  // SO2, which SMHI does not measure, and naming where it came from.
  layer.setParams({ view: 'aqi' });
  await layer.update();
  await flush();
  const [record] = layer.getAnalystRecords();
  assert.equal(record.provider, 'smhi');
  assert.equal(record.aqi.values.no2, 59.3);
  assert.equal(record.aqi.values.so2, 4);
  layer.setParams({ station: record.id });
  assert.match(
    layer.getRowControls().summary.result.title,
    /SO2 4\.0 µg\/m³ \(EEA\)/,
  );
});

test('the selected Swedish station heads the card by name, naming SMHI and its licence', async () => {
  const now = Date.now();
  const { source } = smhiOnly({ stations: [hornsgatan(now)] });
  const { layer } = layerOn(source);
  await layer.update();
  await flush();
  layer.setParams({ station: 'smhi:59.3170,18.0490:aqi' });
  const controls = layer.getRowControls();
  const { result } = controls.summary;
  assert.equal(result.label, 'Stockholm Hornsgatan');
  assert.doesNotMatch(result.label, RAW_ID);
  assert.match(result.lines[0].text, /^Measured · SMHI · \d+m ago$/);
  assert.deepEqual(result.lines[1], {
    id: 'station-licence',
    muted: true,
    text: 'Licence: CC BY 4.0 (SMHI)',
  });
  assert.match(result.title, / · SMHI · Licence: CC BY 4\.0 \(SMHI\)$/);
  const [row] = controls.list.items;
  assert.equal(row.text, 'Stockholm Hornsgatan');
  assert.match(
    row.title,
    /^Good · Stockholm Hornsgatan · Sweden · SMHI · .* · Provisional data · SMHI · Licence: CC BY 4\.0 \(SMHI\)$/,
  );
});

test('a Swedish station’s tooltip names Sweden in the reader’s language; its record keeps the data', async () => {
  const now = Date.now();
  const { source } = smhiOnly({ stations: [hornsgatan(now)] });
  const { layer } = layerOn(source);
  await layer.update();
  await flush();
  const title = () => layer.getRowControls().list.items[0].title;
  assert.match(title(), / · Stockholm Hornsgatan · Sweden · SMHI · /);
  for (const [locale, sweden] of [
    ['sv', 'Sverige'],
    ['de', 'Schweden'],
    ['fr', 'Suède'],
  ]) {
    await setLocale(locale);
    try {
      assert.match(
        title(),
        new RegExp(` · Stockholm Hornsgatan · ${sweden} · SMHI · `),
        locale,
      );
      assert.doesNotMatch(title(), / · Sweden · /, locale);
    } finally {
      await setLocale('en');
    }
  }
  // The analyst records (the voice queries' `zone`) stay English data.
  assert.equal(layer.getAnalystRecords()[0].zone, 'Sweden');
  // A zone that is not the country's name stays as its source gave it.
  const elsewhere = createAirQualityLayer({
    source: {
      definitions: [
        {
          id: 'national',
          title: 'Kenya',
          label: 'Air quality · Kenya',
          network: 'KMD',
          parameters: ['NO2'],
        },
      ],
      getSnapshot: async () => [
        interpretHourly({
          id: 'national:1:NO2',
          provider: 'national',
          stationId: '1',
          name: 'Nairobi Station',
          zone: 'Nairobi',
          country: 'KE',
          lat: -1.28,
          lon: 36.82,
          parameter: 'NO2',
          scale: 'NO2',
          units: 'µg/m³',
          value: 20,
          kind: 'observation',
          averagingMinutes: 60,
          observedMs: Date.now() - 20 * 60_000,
          label: '',
        }),
      ],
    },
    overlayHost: { setEntries() {}, setVisible() {}, clearSource() {} },
  });
  const viewer = {};
  bindFakeDraw(viewer);
  elsewhere.init(viewer);
  elsewhere.setParams({ view: 'NO2' });
  elsewhere.enable();
  await elsewhere.update();
  await flush();
  await setLocale('sv');
  try {
    assert.match(
      elsewhere.getRowControls().list.items[0].title,
      / · Nairobi Station · Nairobi · /,
    );
  } finally {
    await setLocale('en');
  }
  elsewhere.destroy();
});

test('SMHI is credited in the data credits with its licence', () => {
  const credit = DATA_CREDITS.find((entry) => entry.key === 'smhi-air-quality');
  assert.ok(credit, 'an SMHI air quality credit');
  assert.match(credit.html, /SMHI/);
  assert.match(credit.html, /CC BY 4\.0/);
});

test('the card lists the Swedish stations on screen and on the near side of the globe', async () => {
  // Projected by latitude: north of 65° is above the canvas; a station at
  // 120° E is behind the horizon.
  const project = (position) => {
    const lat =
      (Math.asin(position.z / Math.hypot(position.x, position.y, position.z)) *
        180) /
      Math.PI;
    return { x: 100, y: (65 - lat) * 10 };
  };
  const now = Date.now();
  const at = (name, lat, lon) =>
    routeStation(name, lat, lon, { NO2: [20, 22] }, now);
  const { source } = smhiOnly({
    stations: [
      at('Gävle Staketgatan', 60.6745, 17.1426),
      pitea(now),
      at('Göteborg Femman', 57.7087, 11.9702),
      at('Bakom horisonten', 60, 120),
    ],
  });
  const { layer } = layerOn(source, {
    project,
    isOccluded: (position) => position.y > 0 && position.x < 0,
    rect: { west: -180, south: -90, east: 180, north: 90 },
  });
  await layer.update();
  await flush();
  assert.deepEqual(
    layer
      .getRowControls()
      .list.items.map((item) => item.text)
      .sort(),
    ['Gävle Staketgatan', 'Göteborg Femman'],
  );
});

test('a settled camera re-reads the card while the layer is on', async () => {
  const now = Date.now();
  const { source } = smhiOnly({ stations: [hornsgatan(now)] });
  const { layer, panel, settle, listeners } = layerOn(source);
  await layer.update();
  await flush();
  panel.invalidated = 0;
  settle();
  assert.equal(panel.invalidated, 1);
  layer.disable();
  panel.invalidated = 0;
  settle();
  assert.equal(panel.invalidated, 0, 'off: the camera is not followed');
  layer.destroy();
  assert.equal(listeners(), 0, 'destroy lets go of the camera');
});

test('the city dossier reads each station on the European index: its worst pollutant’s EEA band', async () => {
  const now = Date.parse('2026-11-10T12:00:00Z');
  const rows = normalizeSmhiReadings(
    [
      {
        id: '55.6000,13.0000',
        name: 'Malmö Dalaplan',
        lat: 55.6,
        lon: 13,
        pollutants: {
          NO2: { value: 59.3, at: now - HOUR },
          'PM2.5': { value: 4, at: now - HOUR },
        },
      },
      {
        id: '65.3170,21.4790',
        name: 'Piteå Hamnplan',
        lat: 65.317,
        lon: 21.479,
        pollutants: {
          PM10: { value: 121.9, at: now - HOUR },
          // Seven hours old: left out, though it would be the worst.
          O3: { value: 400, at: now - 7 * HOUR },
        },
      },
      {
        id: '60.0000,15.0000',
        name: 'Bara gamla',
        lat: 60,
        lon: 15,
        pollutants: { NO2: { value: 20, at: now - 7 * HOUR } },
      },
    ],
    now,
  );
  assert.deepEqual(
    rows.map((row) => [row.name, row.scale, row.label, row.risk, row.color]),
    [
      ['Piteå Hamnplan', 'EAQI', '4', 'Poor', EEA_HOURLY_BANDS[3].color],
      ['Malmö Dalaplan', 'EAQI', '3', 'Moderate', EEA_HOURLY_BANDS[2].color],
    ],
  );
  assert.equal(rows[1].observedMs, now - HOUR);
  // The dossier shows the band in the reader's language.
  await setLocale('sv');
  try {
    assert.equal(translate(rows[1].risk), 'Måttlig');
  } finally {
    await setLocale('en');
  }
});

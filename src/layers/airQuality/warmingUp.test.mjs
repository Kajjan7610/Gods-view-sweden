// Swedish fork: while the SMHI route gathers its list of stations it answers
// 503 `warming_up` with a Retry-After. The layer says SMHI is starting up,
// in the reader's language, as guidance and not a failed feed, shows the
// stations of the networks that answered, and asks SMHI again once the
// Retry-After has passed (at a refresh: the layer keeps no timer for it);
// switched off, or in a hidden page, it does not ask. Before SMHI first
// answers the row shows loading: KEY REQUIRED only once no network that
// needs no key can show anything.
import assert from 'node:assert/strict';
import test from 'node:test';

import { createAirQualityLayer } from './index.js';
import { createAirQualitySource } from './providers.js';
import {
  createSmhiAirQualityProvider,
  createSmhiAirQualitySource,
} from './source.js';
import { createReferenceSources } from '../../sources/reference.js';
import { LayerPanel, layerKeyRequirementTooltip } from '../../ui/layerPanel.js';
import { setLocale } from '../../i18n/index.js';
import { LayerLifecycle } from '../../data/lifecycle.js';
import {
  aggregateLayerLoading,
  createLoadingFeedbackState,
  presentLoadingFeedback,
  reduceLoadingFeedback,
} from '../../loadingFeedback.js';
import { translateStatusMessage } from '../../ui/statusText.js';
import { fromDegrees } from '../../geo/ellipsoid.js';
import { bindFakeDraw } from '../../testSupport/fakeDrawPort.mjs';
import { onAqiPeriods } from '../../testSupport/airQualityViewer.mjs';

const NOW = Date.parse('2026-11-28T12:10:00Z');
const STARTING_UP = 'SMHI air quality is starting up';
const warmingUp = (headers = { 'Retry-After': '120' }) =>
  Response.json({ error: 'warming_up' }, { status: 503, headers });
/** The route's answer once its stations are in, timed at the clock. */
const stations = () =>
  Response.json({
    stations: [
      {
        id: '59.3170,18.0490',
        name: 'Stockholm Hornsgatan',
        lat: 59.317,
        lon: 18.049,
        pollutants: { NO2: { value: 30, at: Date.now() - 20 * 60_000 } },
        hours: { NO2: [{ value: 30, at: Date.now() - 20 * 60_000 }] },
      },
    ],
  });
/** Let every settled provider answer land. */
const flush = async () => {
  for (let i = 0; i < 10; i += 1)
    await new Promise((resolve) => setImmediate(resolve));
};

/** Another network beside SMHI, with one Finnish station that answered. */
const NEIGHBOUR = {
  id: 'neighbour',
  title: 'Finland',
  label: 'Air quality · Finland',
  network: 'FMI',
  direct: true,
  parameters: ['NO2'],
  source: {
    getSnapshot: async ({ mode }) => {
      const row = {
        id: 'neighbour:1:NO2',
        provider: 'neighbour',
        stationId: '1',
        name: 'Helsinki Mannerheimintie',
        zone: 'Uusimaa',
        lat: 60.17,
        lon: 24.94,
        parameter: 'NO2',
        scale: 'NO2',
        units: 'µg/m³',
        value: 20,
        kind: 'observation',
        averagingMinutes: 60,
        observedMs: Date.now() - 20 * 60_000,
        label: '',
      };
      return mode === 'aqi' ? onAqiPeriods([row]) : [row];
    },
  },
};
/** OpenAQ as a host without its key sees it. */
const OPENAQ_WITHOUT_KEY = {
  id: 'openaq',
  title: 'Worldwide · OpenAQ',
  label: 'Air quality · Worldwide',
  network: 'OpenAQ',
  direct: false,
  worldwide: true,
  requiresKeyId: 'openaq',
  parameters: ['NO2'],
  source: {
    getSnapshot: async () => {
      throw Object.assign(new Error('Provider API key required'), {
        code: 'no_key',
      });
    },
  },
};

/** A scene over the Baltic: an 800 × 600 canvas, its camera port's events. */
function scene() {
  const viewer = { canvas: { clientWidth: 800, clientHeight: 600 } };
  bindFakeDraw(viewer, {
    camera: {
      on: () => () => {},
      viewRectangle: () => ({ west: 10, south: 55, east: 30, north: 69 }),
    },
    query: {
      pickEllipsoid: (x, y) =>
        fromDegrees(18.06 + (x - 400) * 0.001, 59.33 + (300 - y) * 0.001),
      isOccluded: () => false,
    },
  });
  return viewer;
}

/**
 * The layer on SMHI beside `others`; SMHI's route answers in turn from
 * `answers` (the last one again when they run out).
 */
function warmingLayer(t, answers, others = [NEIGHBOUR]) {
  t.mock.method(console, 'warn', () => {});
  const asked = [];
  const smhi = createSmhiAirQualityProvider({
    fetchImpl: async (url) => {
      asked.push(url);
      return (answers.length > 1 ? answers.shift() : answers[0])();
    },
  });
  const layer = createAirQualityLayer({
    source: createAirQualitySource({ providers: [...others, smhi] }),
    overlayHost: { setEntries() {}, setVisible() {}, clearSource() {} },
  });
  layer.init(scene());
  layer.enable();
  t.after(() => layer.destroy());
  return { layer, asked };
}
const lineText = (layer, id) =>
  layer.getRowControls().summary.lines.find((line) => line.id === id)?.text;

test('the route’s warm-up answer is its own error, with its Retry-After', async () => {
  const source = (response) =>
    createSmhiAirQualitySource({
      now: () => NOW,
      fetchImpl: async () => response(),
    });
  const error = await source(() => warmingUp())
    .getSnapshot({ mode: 'aqi' })
    .catch((e) => e);
  assert.equal(error.message, STARTING_UP);
  assert.equal(error.code, 'warming_up');
  assert.equal(error.retryAt, NOW + 120_000);
  // No header: the route's own two minutes. A zero is not a spin, and an
  // hour is not a wait the layer keeps.
  for (const [headers, wait] of [
    [{}, 120_000],
    [{ 'Retry-After': '0' }, 5_000],
    [{ 'Retry-After': '30' }, 30_000],
    [{ 'Retry-After': '3600' }, 300_000],
  ]) {
    const late = await source(() => warmingUp(headers))
      .getSnapshot({ mode: 'aqi' })
      .catch((e) => e);
    assert.equal(late.retryAt, NOW + wait, JSON.stringify(headers));
  }
  // A discovery that failed, or SMHI down: unavailable. The route's own
  // request budget: rate limited, with its Retry-After.
  for (const [response, code, retryAt] of [
    [
      () =>
        Response.json(
          { error: 'discovery_failed' },
          { status: 503, headers: { 'Retry-After': '600' } },
        ),
      'unavailable',
      undefined,
    ],
    [
      () =>
        Response.json(
          { error: 'smhi_air_quality_unavailable' },
          { status: 502 },
        ),
      'unavailable',
      undefined,
    ],
    [
      () =>
        Response.json(
          { error: 'rate_limited' },
          { status: 429, headers: { 'Retry-After': '60' } },
        ),
      'rate_limited',
      NOW + 60_000,
    ],
  ]) {
    const failed = await source(response)
      .getSnapshot({ mode: 'aqi' })
      .catch((e) => e);
    assert.equal(failed.code, code);
    assert.equal(failed.retryAt, retryAt);
  }
  const offline = await source(() => {
    throw new TypeError('fetch failed');
  })
    .getSnapshot({ mode: 'aqi' })
    .catch((e) => e);
  assert.equal(offline.code, 'unavailable');
  const malformed = await source(() => Response.json({ stations: 'none' }))
    .getSnapshot({ mode: 'aqi' })
    .catch((e) => e);
  assert.equal(malformed.code, 'malformed');
});

test('while SMHI starts up the layer says so, as guidance, and shows what else it has', async (t) => {
  const { layer, asked } = warmingLayer(t, [() => warmingUp()]);
  assert.equal(await layer.update(), true);
  await flush();
  assert.equal(asked.length, 1);
  const stats = layer.getStats();
  assert.equal(stats.count, 1, 'the other network’s station is drawn');
  // A notice, not a failed feed: guidance the Layers row shows.
  assert.equal(stats.error, null);
  assert.equal(stats.status, 'idle');
  assert.equal(stats.statusMessage, STARTING_UP);
  assert.equal(lineText(layer, 'provider-smhi'), STARTING_UP);
  await setLocale('sv');
  try {
    assert.equal(
      translateStatusMessage(layer.getStats().statusMessage),
      'SMHI-luftkvalitet startar upp',
    );
    assert.equal(
      lineText(layer, 'provider-smhi'),
      'SMHI-luftkvalitet startar upp',
    );
  } finally {
    await setLocale('en');
  }
});

test('with nothing else to show and no OpenAQ key, the row says SMHI is starting up, not KEY REQUIRED', async (t) => {
  const { layer } = warmingLayer(
    t,
    [() => warmingUp(), stations],
    [OPENAQ_WITHOUT_KEY],
  );
  await layer.update();
  await flush();
  let stats = layer.getStats();
  assert.equal(stats.keyRequired, false, 'SMHI’s stations need no key');
  assert.equal(stats.loadingLabel, undefined);
  assert.equal(stats.error, null);
  assert.equal(stats.statusMessage, STARTING_UP);
  assert.deepEqual(
    layer.getRowControls().summary.lines.map((line) => line.text),
    ['OpenAQ: add a key in Provider Settings', STARTING_UP],
  );
  assert.equal(layer.getRowControls().summary.status, '');
});

/**
 * The app's own air quality (the reference composition), on a fresh server:
 * OpenAQ's route says it has no key, SMHI's answers `smhi()` (a response, or
 * a promise of one).
 */
function freshApp(t, smhi) {
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (url) =>
    String(url) === '/api/air-quality-se'
      ? smhi()
      : Response.json({ error: 'no_key' }, { status: 428 }),
  );
  const layer = createAirQualityLayer({
    source: createReferenceSources()['air-quality'],
    overlayHost: { setEntries() {}, setVisible() {}, clearSource() {} },
  });
  layer.init(scene());
  layer.enable();
  t.after(() => layer.destroy());
  /** The Layers row as the layer manager publishes it (getAll). */
  const row = () => ({
    id: layer.id,
    name: layer.name,
    enabled: true,
    requiresKeyId: layer.requiresKeyId || null,
    stats: { count: 0, lastUpdate: null, ...layer.getStats() },
  });
  return { layer, row };
}

test('while SMHI’s first answer is pending the row says loading, never KEY REQUIRED', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let answer;
  const pending = new Promise((resolve) => (answer = resolve));
  const { layer, row } = freshApp(t, () => pending);
  const first = layer.update();
  await flush();
  // OpenAQ has said it needs its key; SMHI's request is still open. The
  // first update resolves after its five seconds, as the manager sees it.
  t.mock.timers.tick(5_000);
  assert.equal(await first, true);
  let stats = layer.getStats();
  assert.equal(stats.keyRequired, false);
  assert.equal(stats.loadingLabel, undefined);
  assert.equal(stats.loading, true);
  assert.equal(stats.error, null);
  assert.equal(
    LayerPanel.prototype._buildMetaText(row()),
    'OpenAQ · Worldwide · SMHI · Sweden · loading...',
  );
  assert.equal(layerKeyRequirementTooltip(row()), '');
  assert.equal(layer.getRowControls().summary.status, 'Loading');
  // SMHI says it is starting up: the row says so, still no KEY REQUIRED.
  answer(warmingUp());
  await flush();
  stats = layer.getStats();
  assert.equal(stats.keyRequired, false);
  assert.equal(stats.loading, false);
  assert.equal(stats.statusMessage, STARTING_UP);
  assert.equal(
    LayerPanel.prototype._buildMetaText(row()),
    `OpenAQ · Worldwide · SMHI · Sweden · ${STARTING_UP}`,
  );
  assert.equal(layerKeyRequirementTooltip(row()), '');
});

test('asked again after its warm-up, SMHI still reads as starting up until it answers', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  let answer = () => warmingUp();
  const { layer, row } = freshApp(t, () => answer());
  await layer.update();
  await flush();
  // The Retry-After has passed and SMHI's second answer is on its way.
  t.mock.timers.tick(120_000);
  let release;
  answer = () => new Promise((resolve) => (release = resolve));
  const again = layer.update();
  await flush();
  assert.equal(layer.getStats().keyRequired, false);
  assert.equal(layer.getStats().statusMessage, STARTING_UP);
  assert.equal(layer.getRowControls().summary.lines.at(-1).text, STARTING_UP);
  release(stations());
  await again;
  await flush();
  assert.equal(layer.getStats().count, 1);
  assert.equal(layer.getStats().statusMessage, undefined);
  assert.equal(layer.getStats().keyRequired, false);
  assert.doesNotMatch(
    LayerPanel.prototype._buildMetaText(row()),
    /KEY REQUIRED/,
  );
});

test('KEY REQUIRED once no network that needs no key can show anything', async (t) => {
  const { layer, row } = freshApp(t, () =>
    Response.json({ error: 'smhi_air_quality_unavailable' }, { status: 502 }),
  );
  await layer.update();
  await flush();
  const stats = layer.getStats();
  assert.equal(stats.keyRequired, true);
  assert.equal(stats.loadingLabel, 'KEY REQUIRED');
  assert.equal(stats.loading, false);
  // SMHI's failure is said too; the toggle names the key to add.
  assert.equal(stats.error, 'Air quality provider unavailable');
  assert.equal(
    layerKeyRequirementTooltip(row()),
    'Needs OPENAQ_API_KEY — add it in Provider Settings',
  );
});

test('SMHI is asked again only once its Retry-After has passed; its stations end the notice', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const { layer, asked } = warmingLayer(t, [
    () => warmingUp({ 'Retry-After': '120' }),
    stations,
  ]);
  await layer.update();
  await flush();
  assert.equal(asked.length, 1);
  // The layer's refreshes before the Retry-After leave SMHI alone.
  t.mock.timers.tick(119_000);
  await layer.update();
  await flush();
  assert.equal(asked.length, 1, 'not before its two minutes');
  assert.equal(layer.getStats().statusMessage, STARTING_UP);
  // A view switch in the meantime does not ask it either, and still says so.
  layer.setParams({ view: 'NO2' });
  await flush();
  assert.equal(asked.length, 1);
  assert.equal(lineText(layer, 'provider-smhi'), STARTING_UP);
  layer.setParams({ view: 'aqi' });
  await flush();
  t.mock.timers.tick(1_000);
  await layer.update();
  await flush();
  assert.equal(asked.length, 2, 'asked again after the Retry-After');
  const stats = layer.getStats();
  assert.equal(stats.count, 2, 'SMHI’s station beside the other one');
  assert.equal(stats.statusMessage, undefined, 'the notice ends');
  assert.equal(stats.status, undefined);
  assert.equal(lineText(layer, 'provider-smhi'), undefined);
});

test('a layer switched off asks SMHI nothing more', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const { layer, asked } = warmingLayer(t, [() => warmingUp()]);
  await layer.update();
  await flush();
  layer.disable();
  t.mock.timers.tick(10 * 60_000);
  assert.equal(await layer.update(), false);
  await flush();
  assert.equal(asked.length, 1);
});

/**
 * The layer under the real manager, fed to the loading chip as the shell
 * feeds it; SMHI's route answers `answer()` (warming up unless given).
 */
function managed(t, { hidden = false, answer = () => warmingUp() } = {}) {
  t.mock.timers.enable({
    apis: ['setTimeout', 'setInterval', 'Date'],
    now: NOW,
  });
  t.mock.method(console, 'warn', () => {});
  const asked = [];
  const layer = createAirQualityLayer({
    source: createAirQualitySource({
      providers: [
        NEIGHBOUR,
        createSmhiAirQualityProvider({
          fetchImpl: async (url) => {
            asked.push(url);
            return answer();
          },
        }),
      ],
    }),
    overlayHost: { setEntries() {}, setVisible() {}, clearSource() {} },
  });
  const manager = new LayerLifecycle(scene(), {
    visibilityTarget: {
      hidden,
      visibilityState: hidden ? 'hidden' : 'visible',
      addEventListener() {},
      removeEventListener() {},
    },
  });
  manager.register(layer);
  t.after(() => manager.destroyAll());
  let feedback = createLoadingFeedbackState();
  const shown = [];
  const failed = [];
  manager.subscribe((change) => {
    if (/failed/.test(change?.type)) failed.push(change.type);
    const summary = aggregateLayerLoading(manager.getAll());
    feedback = reduceLoadingFeedback(feedback, summary, Date.now(), change);
    shown.push(presentLoadingFeedback(feedback, summary, Date.now()));
  });
  return { layer, manager, asked, failed, shown, feedback: () => feedback };
}

test('under the real manager a warm-up fails nothing, and its minute refresh asks SMHI after the Retry-After', async (t) => {
  const { layer, manager, asked, failed, shown, feedback } = managed(t);
  await manager.setEnabled(layer.id, true);
  await flush();
  assert.equal(asked.length, 1);
  assert.deepEqual(failed, [], 'no failed load or refresh');
  assert.notEqual(feedback().terminal, 'error');
  assert.ok(
    shown.every((presented) => presented?.state !== 'error'),
    JSON.stringify(shown),
  );
  const [row] = manager.getAll();
  assert.equal(row.stats.error, null);
  assert.equal(row.stats.managerRefreshError, null);
  assert.equal(row.stats.status, 'idle');
  assert.equal(row.stats.statusMessage, STARTING_UP);
  // The first minute's refresh is inside the two minutes; the second is not.
  t.mock.timers.tick(60_000);
  await flush();
  assert.equal(asked.length, 1);
  t.mock.timers.tick(60_000);
  await flush();
  assert.equal(asked.length, 2);
  assert.deepEqual(failed, []);
});

/**
 * The route's requests of ten minutes of the manager's minute refreshes,
 * one count per tick, the first for turning the layer on.
 */
async function tenMinutes(t, answer) {
  const { layer, manager, asked, failed } = managed(t, { answer });
  await manager.setEnabled(layer.id, true);
  await flush();
  const counts = [asked.length];
  for (let minute = 1; minute <= 10; minute += 1) {
    t.mock.timers.tick(60_000);
    await flush();
    counts.push(asked.length);
  }
  return { layer, manager, counts, failed };
}
/** The route asked once on, then once every five minutes, not every minute. */
const EVERY_FIVE_MINUTES = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3];

test('while SMHI fails the minute refreshes ask its route once in five minutes, not each minute', async (t) => {
  let down = true;
  const { manager, counts } = await tenMinutes(t, () =>
    down
      ? Response.json(
          { error: 'smhi_air_quality_unavailable' },
          { status: 502 },
        )
      : stations(),
  );
  assert.deepEqual(counts, EVERY_FIVE_MINUTES);
  // Meanwhile the row names the failure only through SMHI's card line:
  // the other network answers.
  const [row] = manager.getAll();
  assert.equal(row.stats.error, null);
  assert.equal(row.stats.count, 1);
  // Back up: the next read after the five minutes shows SMHI's station.
  down = false;
  for (let minute = 1; minute <= 5; minute += 1) {
    t.mock.timers.tick(60_000);
    await flush();
  }
  assert.equal(manager.getAll()[0].stats.count, 2);
});

test('while the route serves its last stations as stale, they serve five minutes, as fresh ones do', async (t) => {
  const stale = async () => {
    const answer = await stations().json();
    return Response.json({ ...answer, stale: true });
  };
  const { manager, counts } = await tenMinutes(t, stale);
  assert.deepEqual(counts, EVERY_FIVE_MINUTES);
  assert.equal(manager.getAll()[0].stats.count, 2);
});

test('a healthy route is asked as before: once in five minutes', async (t) => {
  const { counts } = await tenMinutes(t, stations);
  assert.deepEqual(counts, EVERY_FIVE_MINUTES);
});

test('in a hidden page the manager makes no refresh, so SMHI is not asked again', async (t) => {
  const { layer, manager, asked } = managed(t, { hidden: true });
  await manager.setEnabled(layer.id, true);
  await flush();
  const first = asked.length;
  t.mock.timers.tick(10 * 60_000);
  await flush();
  assert.equal(asked.length, first);
});

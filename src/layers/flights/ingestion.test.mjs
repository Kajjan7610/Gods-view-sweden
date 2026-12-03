import test from 'node:test';
import assert from 'node:assert/strict';
import { fromDegrees } from '../../geo/ellipsoid.js';
import { setLocale } from '../../i18n/index.js';
import { bindRenderer } from '../../render/rendererOf.js';
import { fakeCameraPort } from '../../testSupport/fakeCameraPort.mjs';
import { flightsQuotaRow } from './controls.js';
import { createFlightFeed, createIngestion } from './ingestion.js';
import { flightQuery } from './queries.js';

function setup(
  source,
  { getQuery = () => ({ latitude: 39 }), clearContacts, dropOlderThan } = {},
) {
  const feed = {
    _source: source,
    _activeUpdateControllers: new Set(),
    _trackingRefreshEpoch: 0,
    _lastSource: 'Fixture',
    _lastCoverage: 'local',
    _retryAt: 0,
  };
  const accepted = [];
  const labels = [];
  const restores = [];
  const { methods } = createIngestion({
    feed,
    getQuery,
    applySnapshot: (snapshot) => {
      accepted.push(snapshot);
      return { count: 2, ids: new Set(['abc123']) };
    },
    setSourceLabel: (label) => labels.push(label),
    applyPendingTrackingRestore: () => restores.push(true),
    ...(clearContacts ? { clearContacts } : {}),
    ...(dropOlderThan ? { dropOlderThan } : {}),
  });
  return {
    feed,
    accepted,
    labels,
    restores,
    update: methods.update,
    refill: methods.refill,
  };
}

const MINUTE = 60_000;
const STOCKHOLM = { latitude: 59.33, longitude: 18.07 };
/** Stockholm's own disc, and Uppsala's 71 km away. */
const STOCKHOLM_DISC = { latitude: 59.25, longitude: 18.0 };
const UPPSALA = { latitude: 59.86, longitude: 17.64 };
const KIRUNA = { latitude: 67.85, longitude: 20.22 };
/** What the server says with an adsb.lol answer (standalone.js). */
const said = (fields = {}) => ({
  used: 5,
  limit: 450,
  keyed: false,
  keyRefused: false,
  lockedUntil: null,
  cache: 'MISS',
  gapMs: null,
  anchor: STOCKHOLM_DISC,
  asked: STOCKHOLM,
  ...fields,
});
/** A flights refusal as the live source throws it. */
const refusal = (status, fields = {}) =>
  Object.assign(new Error(`Flights HTTP ${status}`), {
    name: 'LiveSourceError',
    status,
    retryAfterMs: 20_000,
    ...fields,
  });

test('civil acquisition rejects late completion after cancellation without publishing records', async () => {
  let release;
  const probe = setup({
    getSnapshot: () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  });
  const request = probe.update(null);
  assert.equal(probe.feed._activeUpdateControllers.size, 1);
  for (const controller of probe.feed._activeUpdateControllers)
    controller.abort();
  release({ records: [] });
  await assert.rejects(request, { name: 'AbortError' });
  assert.equal(probe.accepted.length, 0);
  assert.equal(probe.restores.length, 0);
  assert.equal(probe.feed._activeUpdateControllers.size, 0);
});

test('civil acquisition publishes source time and uses a replaced source on the next request', async () => {
  let calls = 0;
  const probe = setup({
    async getSnapshot(query) {
      assert.equal(query.latitude, 39);
      calls += 1;
      return {
        records: [],
        source: 'First',
        observedAtMs: 1234,
        freshness: 'fresh',
        coverage: 'worldwide',
      };
    },
  });
  await probe.update(null);
  assert.equal(probe.feed._lastUpdate, 1234);
  assert.equal(probe.feed._count, 2);
  assert.deepEqual([...probe.feed._lastTrackingRefreshOutcome.ids], ['abc123']);
  probe.feed._source = {
    async getSnapshot() {
      return {
        records: [],
        source: 'Second',
        observedAtMs: 1250,
        freshness: 'unknown',
      };
    },
  };
  await probe.update(null);
  assert.equal(calls, 1);
  assert.equal(probe.feed._lastUpdate, 1250);
  assert.equal(probe.feed._backoff, true);
  assert.equal(probe.feed._lastError, 'Source snapshot time unavailable');
  assert.deepEqual(probe.labels, ['First', 'Second']);
  assert.equal(probe.restores.length, 2);
});

// Swedish fork: the flights server tells of adsb.lol's daily quota with each
// answer and with a refusal, which also says how long to wait before asking.
test('civil acquisition keeps the server’s word on its quota and waits as long as it asks', async (t) => {
  const NOW = 1_800_000_000_000;
  t.mock.method(Date, 'now', () => NOW);
  const locked = said({
    used: 450,
    lockedUntil: NOW + 3_600_000,
    cache: null,
    anchor: null,
  });
  let answer = {
    records: [],
    source: 'adsb.lol',
    observedAtMs: NOW - 1000,
    quota: said({ used: 449, cache: 'PACED', gapMs: 267_000 }),
  };
  let calls = 0;
  const probe = setup(
    {
      async getSnapshot() {
        calls += 1;
        if (answer instanceof Error) throw answer;
        return answer;
      },
    },
    { getQuery: () => STOCKHOLM },
  );
  await probe.update(null);
  assert.equal(probe.feed._lastQuota.cache, 'PACED');
  answer = refusal(503, { retryAfterMs: 3_600_000, quota: locked });
  await probe.update(null);
  // The refusal's budget and lock; of the disc still shown, its anchor.
  assert.deepEqual(probe.feed._lastQuota, {
    ...locked,
    anchor: STOCKHOLM_DISC,
    failed: true,
  });
  assert.equal(probe.feed._retryAt, NOW + 3_600_000);
  await probe.update(null);
  assert.equal(calls, 2, 'nothing is asked before the wait is over');
  // A failure without word of the quota keeps the last word on the budget,
  // but a paced disc it no longer is: the row stops saying so.
  probe.feed._retryAt = 0;
  answer = {
    records: [],
    source: 'adsb.lol',
    observedAtMs: NOW - 1000,
    quota: said({ cache: 'PACED', gapMs: 267_000 }),
  };
  await probe.update(null);
  assert.equal(probe.feed._lastQuota.cache, 'PACED');
  assert.equal(probe.feed._lastQuota.failed, undefined);
  probe.feed._retryAt = 0;
  answer = new Error('network');
  await probe.update(null);
  assert.deepEqual(probe.feed._lastQuota, {
    ...said({ cache: null }),
    failed: true,
  });
  // An answer without one clears it.
  probe.feed._retryAt = 0;
  answer = { records: [], source: 'OpenSky Network', observedAtMs: NOW };
  await probe.update(null);
  assert.equal(probe.feed._lastQuota, null);
});

test('after a failed poll the disc still shown keeps where it was read and whether it was older data, judged against that poll’s place', async (t) => {
  t.after(() => setLocale('en'));
  setLocale('sv');
  const NOW = 1_800_000_000_000;
  let now = NOW;
  t.mock.method(Date, 'now', () => now);
  let place = STOCKHOLM;
  let answer = {
    records: [],
    source: 'adsb.lol',
    observedAtMs: NOW,
    quota: said({ cache: 'STALE', asked: UPPSALA }),
  };
  const probe = setup(
    {
      async getSnapshot() {
        if (answer instanceof Error) throw answer;
        return answer;
      },
    },
    { getQuery: () => place },
  );
  const rowNow = (cockpit = false) =>
    flightsQuotaRow({
      source: probe.feed._lastSource,
      count: probe.feed._count,
      observedAtMs: probe.feed._lastUpdate,
      quota: probe.feed._lastQuota,
      cockpit,
      now,
    });
  place = UPPSALA;
  await probe.update(null);
  assert.equal(
    rowNow().info,
    'adsb.lol · äldre data från närheten · 2 plan',
    'Stockholm’s disc, served STALE for Uppsala',
  );
  // STALE, then a 502 that says only the budget.
  now += 3 * MINUTE;
  answer = refusal(502, {
    quota: said({ used: 6, cache: null, anchor: null, asked: UPPSALA }),
  });
  await probe.update(null);
  assert.deepEqual(probe.feed._lastQuota, {
    ...said({ used: 6, cache: 'STALE', asked: UPPSALA }),
    failed: true,
  });
  const outage = rowNow();
  assert.equal(
    outage.info,
    'adsb.lol svarar inte · äldre data · 2 plan · för 3 min sedan',
  );
  assert.match(outage.infoTitle, /Läst runt en plats 71 km bort\./);

  // A jump far away, then a 502: judged against where this poll asked.
  probe.feed._retryAt = 0;
  now += MINUTE;
  place = KIRUNA;
  answer = refusal(502, {
    quota: said({ used: 7, cache: null, anchor: null, asked: KIRUNA }),
  });
  await probe.update(null);
  assert.deepEqual(probe.feed._lastQuota.asked, KIRUNA);
  assert.deepEqual(probe.feed._lastQuota.anchor, STOCKHOLM_DISC);
  // In Cockpit, the pose's place, the same way.
  for (const cockpit of [false, true]) {
    const far = rowNow(cockpit);
    assert.equal(
      far.info,
      'adsb.lol svarar inte · äldre data · 2 plan · för 4 min sedan',
    );
    assert.match(far.infoTitle, /Läst runt en plats 964 km bort\./);
  }
  // No answer at all: still this poll's place, and the last word on the budget.
  probe.feed._retryAt = 0;
  place = STOCKHOLM;
  answer = new Error('network');
  await probe.update(null);
  assert.deepEqual(probe.feed._lastQuota.asked, STOCKHOLM);
  assert.equal(probe.feed._lastQuota.used, 7);
  assert.equal(rowNow().infoTitle.includes('km bort'), false);
});

test('aircraft read from an adsb.lol disc leave the map once older than 30 minutes; OpenSky’s frames stay as they were', async (t) => {
  const NOW = 1_800_000_000_000;
  let now = NOW;
  t.mock.method(Date, 'now', () => now);
  const cleared = [];
  let answer;
  const run = () => {
    now = NOW;
    cleared.length = 0;
    return setup(
      {
        async getSnapshot() {
          if (answer instanceof Error) throw answer;
          return answer;
        },
      },
      { getQuery: () => STOCKHOLM, clearContacts: () => cleared.push(now) },
    );
  };
  const disc = (observedAtMs) => ({
    records: [],
    source: 'adsb.lol',
    observedAtMs,
    quota: said(),
  });

  // Failed polls: kept for 30 minutes, then gone.
  let probe = run();
  answer = disc(NOW);
  await probe.update(null);
  answer = refusal(502, { quota: said({ anchor: null, cache: null }) });
  now = NOW + 30 * MINUTE;
  await probe.update(null);
  assert.equal(cleared.length, 0);
  assert.equal(probe.feed._count, 2);
  probe.feed._retryAt = 0;
  now = NOW + 30 * MINUTE + 1;
  await probe.update(null);
  assert.equal(cleared.length, 1);
  assert.equal(probe.feed._count, 0);
  assert.equal(probe.feed._lastUpdate, null);
  assert.equal(probe.feed._lastQuota.anchor, null, 'no disc is shown');
  probe.feed._retryAt = 0;
  now += MINUTE;
  await probe.update(null);
  assert.equal(cleared.length, 1, 'once');

  // Waiting out a refusal, the aircraft still age.
  probe = run();
  answer = disc(NOW);
  await probe.update(null);
  answer = refusal(503, {
    retryAfterMs: 16 * 60 * MINUTE,
    quota: said({ lockedUntil: NOW + 16 * 60 * MINUTE, anchor: null }),
  });
  await probe.update(null);
  now = NOW + 31 * MINUTE;
  await probe.update(null);
  assert.equal(probe.feed._backoff, true, 'not asked: still waiting');
  assert.equal(cleared.length, 1);
  assert.equal(probe.feed._count, 0);

  // An answer that old is not drawn.
  probe = run();
  answer = disc(NOW - 31 * MINUTE);
  await probe.update(null);
  assert.equal(probe.accepted.length, 0);
  assert.equal(cleared.length, 1);
  assert.equal(probe.feed._count, 0);
  assert.equal(probe.feed._lastUpdate, null);

  // OpenSky mode's own frames name no adsb.lol disc: they stay.
  probe = run();
  answer = { records: [], source: 'OpenSky Network', observedAtMs: NOW };
  await probe.update(null);
  answer = new Error('network');
  now = NOW + 45 * MINUTE;
  await probe.update(null);
  assert.equal(cleared.length, 0);
  assert.equal(probe.feed._count, 2);
});

// Swedish fork: a whole view's discs are read at different times; its
// aircraft leave the map each on its own once older than 30 min.
test('a whole view’s aircraft go each on its own once past 30 minutes: after an answer, a failed poll and while waiting', async (t) => {
  const NOW = 1_800_000_000_000;
  let now = NOW;
  t.mock.method(Date, 'now', () => now);
  const cutoffs = [];
  let left = 2;
  let answer;
  const probe = setup(
    {
      async getSnapshot() {
        if (answer instanceof Error) throw answer;
        return answer;
      },
    },
    {
      getQuery: () => STOCKHOLM,
      dropOlderThan: (cutoff) => {
        cutoffs.push(cutoff);
        return left;
      },
    },
  );
  const whole = (fields = {}) => ({
    records: [],
    source: 'adsb.lol',
    observedAtMs: now,
    quota: said({ discs: { shown: 3, total: 6 }, ...fields }),
  });
  answer = whole();
  left = 1;
  await probe.update(null);
  assert.deepEqual(cutoffs, [NOW - 30 * MINUTE]);
  assert.equal(probe.feed._count, 1, 'what is left of the contacts');
  // A failed poll, and the wait it asks for.
  now += MINUTE;
  answer = refusal(502, { retryAfterMs: 5 * MINUTE });
  await probe.update(null);
  now += MINUTE;
  await probe.update(null);
  assert.deepEqual(cutoffs.slice(1), [
    NOW + MINUTE - 30 * MINUTE,
    NOW + 2 * MINUTE - 30 * MINUTE,
  ]);
  // One disc is one age: nothing to drop on its own.
  probe.feed._retryAt = 0;
  answer = { ...whole(), quota: said() };
  await probe.update(null);
  assert.equal(cutoffs.length, 3);
});

test('the feed is asked for the flights around the camera port’s ground point', () => {
  let pose = { lon: -97.04, lat: 32.9, height: 9000 };
  const viewer = {};
  const unbind = bindRenderer(viewer, { camera: { pose: () => pose } });
  try {
    assert.deepEqual(flightQuery(viewer), {
      latitude: 32.9,
      longitude: -97.04,
    });
    pose = { lon: NaN, lat: NaN, height: NaN };
    assert.deepEqual(flightQuery(viewer), {}, 'no ground point: no area');
    pose = { lon: -97.04, lat: NaN, height: 9000 };
    assert.deepEqual(flightQuery(viewer), {}, 'half a ground point: none');
  } finally {
    unbind();
  }
});

test('with no viewer or camera the query names no area', () => {
  assert.deepEqual(flightQuery(null), {});
  assert.deepEqual(flightQuery(undefined), {});
  assert.deepEqual(flightQuery({}), {}, 'a viewer with no camera');
  assert.deepEqual(
    flightQuery({ isDestroyed: () => true, camera: {} }),
    {},
    'a destroyed viewer',
  );
});

test('an older live poll that fails after a newer one applied leaves the feed healthy', async (t) => {
  const pending = [];
  const source = {
    label: 'Fixture',
    getSnapshot: () =>
      new Promise((resolve, reject) => pending.push({ resolve, reject })),
  };
  const feed = createFlightFeed(source);
  const accepted = [];
  const { methods } = createIngestion({
    feed,
    getQuery: () => ({}),
    applySnapshot: (snapshot) => {
      accepted.push(snapshot);
      return { count: 3, ids: new Set() };
    },
    setSourceLabel: () => {},
    applyPendingTrackingRestore: () => {},
  });
  const warn = t.mock.method(console, 'warn', () => {});
  t.mock.method(console, 'log', () => {});
  const older = methods.update(null);
  const newer = methods.update(null);
  pending[1].resolve({ records: [], observedAtMs: 2000, freshness: 'fresh' });
  await newer;
  const failure = Object.assign(new Error('upstream 503'), {
    status: 503,
    retryAfterMs: 60_000,
  });
  pending[0].reject(failure);
  await older;
  assert.equal(accepted.length, 1);
  assert.equal(feed._count, 3);
  assert.equal(feed._lastUpdate, 2000);
  assert.equal(feed._backoff, false);
  assert.equal(feed._retryAt, 0);
  assert.equal(feed._lastError, null);
  assert.equal(feed._lastStatus, 200);
  assert.equal(warn.mock.callCount(), 0);
  assert.equal(feed._activeUpdateControllers.size, 0);
});

test('a refill says whether a poll drew the layer, not just that none was made', async () => {
  let fail = false;
  const probe = setup({
    getSnapshot: async () => {
      if (fail) throw new Error('down');
      return { records: [], observedAtMs: Date.now() };
    },
  });
  assert.equal(await probe.refill(null), true);
  fail = true;
  assert.equal(await probe.refill(null), false, 'the poll failed');
  // Backing off after the failure: no poll is made, and none drew the layer.
  fail = false;
  assert.ok(probe.feed._retryAt > Date.now());
  const accepted = probe.accepted.length;
  assert.equal(await probe.refill(null), false);
  assert.equal(probe.accepted.length, accepted, 'nothing was polled');
});

/** A camera at `eye` (lon, lat, height) whose line of sight meets `ground`. */
function looking(eye, ground) {
  const position = fromDegrees(...eye);
  const target = fromDegrees(ground[0], ground[1], 0);
  const d = {
    x: target.x - position.x,
    y: target.y - position.y,
    z: target.z - position.z,
  };
  const length = Math.hypot(d.x, d.y, d.z);
  return fakeCameraPort({
    pose: {
      lon: eye[0],
      lat: eye[1],
      height: eye[2],
      position,
      direction: { x: d.x / length, y: d.y / length, z: d.z / length },
    },
  });
}

// Swedish fork: the flights are read around the look-at point, the map's
// centre, as the GNSS layer reads; before, around the point under the eye.
test('the feed is asked for the flights around the look-at point, the map’s centre', () => {
  const viewer = {};
  // The eye 80 km over Uppsala, looking at Stockholm.
  const camera = looking([17.64, 59.86, 80_000], [18.07, 59.33]);
  const unbind = bindRenderer(viewer, { camera: camera.port });
  try {
    const query = flightQuery(viewer);
    assert.ok(Math.abs(query.latitude - 59.33) < 1e-8, String(query.latitude));
    assert.ok(Math.abs(query.longitude - 18.07) < 1e-8);
    // Looking past the globe, the ground under the line of sight's closest
    // approach to the earth's centre (looking up and away, under the eye),
    // never the middle of a view rectangle that may be the whole globe.
    camera.setPose({ direction: { x: 0, y: 0, z: 1 } });
    camera.setViewRectangle({ west: -180, south: -90, east: 180, north: 90 });
    const under = flightQuery(viewer);
    assert.ok(Math.abs(under.latitude - 59.86) < 1e-8);
    assert.ok(Math.abs(under.longitude - 17.64) < 1e-8);
    // With no ground point under the eye, no area.
    camera.setPose({ lon: NaN, lat: NaN });
    assert.deepEqual(flightQuery(viewer), {}, 'no ground point');
  } finally {
    unbind();
  }
});

test('in Cockpit the flights are read around the camera’s ground point, the aircraft flown', () => {
  const viewer = {};
  // From the cockpit the line of sight runs to the horizon, far ahead.
  const camera = looking([18.07, 59.33, 11_000], [21, 60]);
  const unbind = bindRenderer(viewer, { camera: camera.port });
  try {
    const cockpit = { cockpit: true };
    assert.deepEqual(flightQuery(viewer, cockpit), {
      latitude: 59.33,
      longitude: 18.07,
    });
    camera.setPose({ lon: 18.07, lat: NaN });
    assert.deepEqual(
      flightQuery(viewer, cockpit),
      {},
      'half a ground point: none',
    );
    assert.deepEqual(flightQuery({}, cockpit), {}, 'no camera: none');
    // Leaving the cockpit, the look-at point again.
    camera.setPose({ lat: 59.33 });
    assert.ok(Math.abs(flightQuery(viewer).longitude - 21) < 1e-8);
  } finally {
    unbind();
  }
});

// Swedish fork: a wider view is asked for too, around the look-at point.
test('with a view rectangle the query names the ground in view around the look-at point; in Cockpit it never does', () => {
  const viewer = {};
  // High over Sweden, looking straight down at it.
  const camera = looking([16, 62, 2_000_000], [16, 62]);
  camera.setViewRectangle({ west: 4, south: 54, east: 30, north: 70 });
  const unbind = bindRenderer(viewer, { camera: camera.port });
  try {
    const query = flightQuery(viewer);
    assert.ok(Math.abs(query.latitude - 62) < 1e-6);
    assert.deepEqual(query.bbox, { west: 4, south: 54, east: 30, north: 70 });
    // A view of the whole globe says nothing of where it is: no box.
    camera.setViewRectangle({ west: -180, south: -90, east: 180, north: 90 });
    assert.equal('bbox' in flightQuery(viewer), false);
    camera.setViewRectangle({ west: 4, south: 54, east: 30, north: 70 });
    assert.deepEqual(flightQuery(viewer, { cockpit: true }), {
      latitude: 62,
      longitude: 16,
    });
  } finally {
    unbind();
  }
});

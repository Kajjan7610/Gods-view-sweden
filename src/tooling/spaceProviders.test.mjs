import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fsp, readdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import {
  celestrakProxy,
  rocketLaunchesProxy,
} from 'gods-eye-view/server/providers/space';
import {
  celestrakGpUrl,
  celestrakTleUrl,
  launchLibraryRecentUrl,
} from 'gods-eye-view/sources/space';
import { sharedCelestrakUpstream } from '../../server/providers/space/celestrakUpstream.js';
import { CELESTRAK_GP_FIELDS } from '../../server/providers/space/celestrak.js';
import { launchLibraryAppBody } from '../../server/providers/space/launch-library.js';
import { createLaunchSource } from 'gods-eye-view/layers/launches/source';
import { normalizeRocketLaunches } from '../layers/launches/model.js';
import { GP_REQUIRED_FIELDS } from '../sources/gp.js';
import { gpCsv } from '../testSupport/gpFixtures.mjs';

// One GP answer: the documented CSV header and a row (src/sources/gp.js).
const ISS_FIELDS = Object.freeze({
  OBJECT_NAME: 'ISS (ZARYA)',
  OBJECT_ID: '1998-067A',
  EPOCH: '2024-01-01T12:00:00.000000',
  MEAN_MOTION: '15.50377579',
  ECCENTRICITY: '.0006703',
  INCLINATION: '51.6416',
  RA_OF_ASC_NODE: '247.4627',
  ARG_OF_PERICENTER: '130.5360',
  MEAN_ANOMALY: '325.0288',
  EPHEMERIS_TYPE: '0',
  CLASSIFICATION_TYPE: 'U',
  NORAD_CAT_ID: '25544',
  ELEMENT_SET_NO: '999',
  REV_AT_EPOCH: '43232',
  BSTAR: '.30370E-3',
  MEAN_MOTION_DOT: '.00016717',
  MEAN_MOTION_DDOT: '0',
});
const GP = gpCsv(ISS_FIELDS);
const MINUTE = 60_000;

function install(plugin, preview = false) {
  const routes = new Map();
  plugin[preview ? 'configurePreviewServer' : 'configureServer']({
    middlewares: {
      use(route, handler) {
        routes.set(route, handler);
      },
    },
  });
  return async (route, url = '/', method = 'GET', headers = {}) => {
    const res = {
      headersSent: false,
      headers: {},
      writeHead(status, headers) {
        Object.assign(this, { status, headers, headersSent: true });
      },
      // The same-site gates answer 403 through statusCode + setHeader.
      setHeader(name, value) {
        this.headers[name] = value;
      },
      end(body) {
        this.body = body;
        this.status ??= this.statusCode;
      },
    };
    await routes.get(route)({ url, method, headers, socket: {} }, res);
    return res;
  };
}
function isolateDisk(t) {
  t.mock.method(fsp, 'readFile', async () => {
    throw Error('no cache');
  });
  t.mock.method(fsp, 'stat', async () => {
    throw Error('no cache');
  });
  t.mock.method(fsp, 'mkdir', async () => {});
  t.mock.method(fsp, 'writeFile', async () => {});
  t.mock.method(fsp, 'rename', async () => {});
}

/** A response that streams 1 MiB chunks of `text` well past every cap, then ends. */
function oversizedResponse(text) {
  const state = { pulled: 0, cancelled: false };
  const chunk = new TextEncoder().encode(
    text.repeat(Math.ceil((1 << 20) / text.length)),
  );
  const response = new Response(
    new ReadableStream(
      {
        pull(controller) {
          if (++state.pulled > 40) controller.close();
          else controller.enqueue(chunk);
        },
        cancel() {
          state.cancelled = true;
        },
      },
      { highWaterMark: 0 },
    ),
  );
  return { response, state };
}

test('portable requests keep fixed origins, encode group data and preserve the 30-day UTC window', () => {
  const gp = celestrakGpUrl('stations&FORMAT=json');
  assert.equal(gp.origin, 'https://celestrak.org');
  assert.equal(gp.pathname, '/NORAD/elements/gp.php');
  assert.equal(gp.searchParams.get('GROUP'), 'stations&FORMAT=json');
  // As CelesTrak's GP documentation writes it (gp-data-formats.php).
  assert.deepEqual(gp.searchParams.getAll('FORMAT'), ['CSV']);
  // The old name stays, deprecated, for consumers and upstream merges.
  assert.equal(celestrakTleUrl, celestrakGpUrl);
  const end = new Date('2026-03-01T12:34:56.000Z');
  const url = launchLibraryRecentUrl(end);
  assert.equal(url.origin, 'https://ll.thespacedevs.com');
  assert.equal(url.pathname, '/2.3.0/launches/');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    net__gte: '2026-01-30T12:34:00.000Z',
    net__lte: '2026-03-01T12:34:00.000Z',
    limit: '100',
    mode: 'detailed',
  });
  assert.equal(end.toISOString(), '2026-03-01T12:34:56.000Z');
});

test('exported CelesTrak plugin coalesces refreshes, retains stale GP data, and reads disk in a new instance', async (t) => {
  isolateDisk(t);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  t.mock.method(console, 'warn', () => {});
  let calls = 0,
    release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls++;
    assert.equal(new URL(url).searchParams.get('GROUP'), 'stations');
    await gate;
    return new Response(GP);
  });
  const request = install(celestrakProxy());
  assert.equal((await request('/api/celestrak', '/../bad')).status, 400);
  assert.equal(calls, 0);
  const first = request('/api/celestrak', '/stations');
  const second = request('/api/celestrak', '/stations');
  release();
  for (const res of await Promise.all([first, second]))
    assert.equal(res.body, GP);
  assert.equal(calls, 1);
  assert.equal(
    (await request('/api/celestrak', '/stations')).headers['x-tle-cache'],
    'HIT',
  );
  now += 6 * 3600_000;
  t.mock.method(globalThis, 'fetch', async () => new Response('not GP CSV'));
  const stale = await request('/api/celestrak', '/stations');
  assert.equal(stale.body, GP);
  assert.equal(stale.headers['x-tle-cache'], 'STALE-ERROR');
  t.mock.method(fsp, 'readFile', async () =>
    JSON.stringify({ at: now, body: GP }),
  );
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('fresh disk must prevent fetch');
  });
  const disk = await install(celestrakProxy())('/api/celestrak', '/stations');
  assert.equal(disk.headers['x-tle-cache'], 'HIT');
  assert.equal(disk.body, GP);
});

// Swedish fork: GP data comes as CSV, which carries objects numbered 100000
// and up; the TLE format does not. One format only, asked for every group.
test('every GP group is asked for as CSV, cached under its own file, and an answer without GP rows is refused', async (t) => {
  isolateDisk(t);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  t.mock.method(console, 'warn', () => {});
  const formats = [];
  const written = [];
  // The cache is written to a temporary sibling, then renamed over the file.
  t.mock.method(fsp, 'writeFile', async (file) => {
    written.push(
      String(file)
        .split(/[\\/]/)
        .pop()
        .replace(/\.[0-9a-f-]{36}\.tmp$/, ''),
    );
  });
  t.mock.method(fsp, 'rename', async () => {});
  let answer = () => new Response(GP);
  t.mock.method(globalThis, 'fetch', async (url) => {
    formats.push(new URL(url).searchParams.getAll('FORMAT').join('&'));
    return answer();
  });
  const request = install(celestrakProxy());
  const groups = [
    'stations',
    'visual',
    'gps-ops',
    'glo-ops',
    'galileo',
    'geo',
    'resource',
    'weather',
    'planet',
    'sar',
    'science',
    'starlink',
    'active',
  ];
  for (const group of groups)
    assert.equal((await request('/api/celestrak', `/${group}`)).status, 200);
  assert.deepEqual(
    formats,
    groups.map(() => 'CSV'),
  );
  assert.deepEqual(
    written,
    groups.map((group) => `celestrak-gp-csv-${group}.json`),
  );
  // An object numbered past 99999 passes through as CelesTrak sent it.
  const big = gpCsv({ ...ISS_FIELDS, NORAD_CAT_ID: '412345' });
  for (const [body, usable] of [
    [big, true],
    // A header with no row under it, an error page, the TLE format, SATCAT.
    [gpCsv(), false],
    ['<!DOCTYPE html><html><body>busy</body></html>', false],
    [
      'ISS (ZARYA)\n1 25544U 98067A   24001.50000000  .00016717  00000-0  30370-3 0  9993\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.50377579432323\n',
      false,
    ],
    [
      'OBJECT_NAME,OBJECT_ID,NORAD_CAT_ID,OBJECT_TYPE,OPS_STATUS_CODE,OWNER\nISS (ZARYA),1998-067A,25544,PAY,+,ISS\n',
      false,
    ],
    // OMM JSON, which the proxy does not ask for, and CelesTrak's JSON error.
    [
      JSON.stringify([
        {
          OBJECT_NAME: 'ISS (ZARYA)',
          NORAD_CAT_ID: 25544,
          EPOCH: '2024-01-01T12:00:00.000000',
        },
      ]),
      false,
    ],
    [JSON.stringify({ error: 'throttled' }), false],
  ]) {
    // Past the 6 h cache, the URL's 2 h and any 15-minute pause.
    now += 7 * 3600_000;
    answer = () => new Response(body);
    const res = await request('/api/celestrak', '/stations');
    assert.equal(res.status, 200);
    assert.equal(res.body, usable ? body : big, body.slice(0, 30));
    assert.equal(res.headers['x-tle-cache'], usable ? 'MISS' : 'STALE-ERROR');
  }
  assert.equal(formats.length, groups.length + 7);
  assert.ok(formats.every((format) => format === 'CSV'));
});

test('CelesTrak answers 502 to an oversized GP body without caching it', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  const bodies = [];
  t.mock.method(globalThis, 'fetch', async () => {
    const oversized = oversizedResponse(GP);
    bodies.push(oversized.state);
    return oversized.response;
  });
  const request = install(celestrakProxy());
  const first = await request('/api/celestrak', '/stations');
  assert.equal(first.status, 502);
  assert.equal(bodies[0].cancelled, true);
  assert.ok(bodies[0].pulled <= 17, 'reading stops at the 16 MiB cap');
  assert.equal(fsp.writeFile.mock.callCount(), 0);
  assert.equal((await request('/api/celestrak', '/stations')).status, 502);
  assert.equal(
    bodies.length,
    1,
    'failed bodies are not cached but a cooldown bounds retry work',
  );
});

for (const preview of [false, true])
  test(`exported launch plugin preserves optional server auth and cache in ${preview ? 'preview' : 'development'}`, async (t) => {
    isolateDisk(t);
    const prior = process.env.LL2_API_TOKEN;
    t.after(() => {
      if (prior === undefined) delete process.env.LL2_API_TOKEN;
      else process.env.LL2_API_TOKEN = prior;
    });
    process.env.LL2_API_TOKEN = ' fixture-token ';
    let calls = 0;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      calls++;
      assert.equal(url.searchParams.get('limit'), '100');
      assert.equal(options.headers.Authorization, 'Token fixture-token');
      return Response.json({ results: [{ id: 'launch-fixture' }] });
    });
    const request = install(rocketLaunchesProxy(), preview);
    assert.equal((await request('/api/launches', '/', 'POST')).status, 405);
    const first = await request('/api/launches');
    assert.equal(first.headers['X-GEV-Cache'], 'MISS');
    assert.doesNotMatch(first.body, /fixture-token/);
    const hit = await request('/api/launches');
    assert.equal(hit.headers['X-GEV-Cache'], 'HIT');
    assert.equal(hit.body, first.body);
    assert.equal(calls, 1);
  });

test('space providers honor Retry-After, gate groups, preserve stale dates and recover', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  for (const kind of ['gp', 'launches']) {
    // Swedish fork: CelesTrak's usage policy pauses every call at least 2 h
    // after a 403, whatever shorter Retry-After it gives; Launch Library
    // waits at least 4 minutes after a failure (15 calls an hour without a
    // token), longer when its Retry-After asks.
    const pauseS = kind === 'gp' ? 7200 : 240;
    for (const retryAfter of ['90', new Date(now + 90000).toUTCString()]) {
      let calls = 0;
      let fail = false;
      let cancelled = false;
      t.mock.method(globalThis, 'fetch', async () => {
        calls++;
        if (fail)
          return new Response(
            new ReadableStream({
              cancel() {
                cancelled = true;
              },
            }),
            {
              status: kind === 'gp' ? 403 : 429,
              headers: { 'Retry-After': retryAfter },
            },
          );
        return new Response(kind === 'gp' ? GP : '{"results":[]}');
      });
      const request = install(
        kind === 'gp' ? celestrakProxy() : rocketLaunchesProxy(),
      );
      const route = kind === 'gp' ? '/api/celestrak' : '/api/launches';
      const url = kind === 'gp' ? '/stations' : '/';
      if (kind === 'gp') {
        assert.equal(
          (await request(route, '/not-a-supported-group')).status,
          400,
        );
        assert.equal(calls, 0);
      }
      const first = await request(route, url);
      now += 7 * 3600000;
      // Recompute the HTTP-date relative to the clock at the failed refresh.
      const originalFetch = globalThis.fetch;
      t.mock.method(globalThis, 'fetch', async (...args) => {
        const response = await originalFetch(...args);
        if (fail && !/^\d+$/.test(retryAfter))
          response.headers.set(
            'Retry-After',
            new Date(now + 90000).toUTCString(),
          );
        return response;
      });
      fail = true;
      const stale = await request(route, url);
      assert.equal(stale.status, 200);
      assert.equal(stale.body, first.body);
      assert.equal(stale.headers['Retry-After'], String(pauseS));
      assert.ok(
        stale.headers[kind === 'gp' ? 'X-TLE-Cached-At' : 'X-GEV-Cached-At'],
      );
      if (kind === 'gp')
        assert.equal(
          stale.headers['X-CelesTrak-Held-Until'],
          new Date(now + pauseS * 1000).toISOString(),
        );
      assert.equal(cancelled, true);
      await request(route, url);
      if (kind === 'gp')
        assert.equal((await request(route, '/visual')).status, 502);
      assert.equal(calls, 2, 'cooldown applies across GP groups');
      now += pauseS * 1000 + 1000;
      fail = false;
      assert.equal((await request(route, url)).status, 200);
      assert.equal(calls, 3);
    }
  }
});

test('Space Missions reads the active catalog through the real proxy while unknown groups stay rejected', async (t) => {
  isolateDisk(t);
  const fetched = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    fetched.push(new URL(url).searchParams.get('GROUP'));
    return new Response(GP);
  });
  const request = install(celestrakProxy());
  // Route the browser source's real request into the middleware.
  const source = createLaunchSource({
    fetchImpl: async (url) => {
      const prefix = '/api/celestrak';
      assert.ok(url.startsWith(`${prefix}/`));
      const res = await request(prefix, url.slice(prefix.length));
      return new Response(res.body, { status: res.status });
    },
  });
  assert.equal(await source.getActiveTle(), GP);
  assert.deepEqual(fetched, ['active']);
  for (const group of ['/not-a-group', '/active-extra', '/../active'])
    assert.equal((await request('/api/celestrak', group)).status, 400);
  assert.deepEqual(fetched, ['active'], 'rejected groups never reach upstream');
});

test('SATCAT is proxied per core group for a day, separately from GP data, and served stale on failure', async (t) => {
  isolateDisk(t);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  t.mock.method(console, 'warn', () => {});
  const csv =
    'OBJECT_NAME,OBJECT_ID,NORAD_CAT_ID,OBJECT_TYPE,OPS_STATUS_CODE,OWNER\nSL-16 R/B,1992-093B,22285,R/B,,CIS\n';
  const fetched = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const parsed = new URL(url);
    fetched.push(`${parsed.pathname}?${parsed.searchParams.get('GROUP')}`);
    return new Response(csv);
  });
  const written = [];
  t.mock.method(fsp, 'rename', async (temporary, file) => {
    assert.ok(temporary.startsWith(file + '.') && temporary.endsWith('.tmp'));
    written.push(String(file).split(/[\\/]/).pop());
  });
  const request = install(celestrakProxy());
  for (const group of ['/starlink', '/active', '/../visual', '/nope'])
    assert.equal(
      (await request('/api/celestrak-satcat', group)).status,
      400,
      group,
    );
  assert.deepEqual(fetched, [], 'rejected groups never reach upstream');

  const first = await request('/api/celestrak-satcat', '/visual');
  assert.equal(first.status, 200);
  assert.equal(first.body, csv);
  assert.equal(first.headers['x-satcat-cache'], 'MISS');
  assert.deepEqual(fetched, ['/satcat/records.php?visual']);
  assert.deepEqual(
    written,
    ['celestrak-satcat-visual.json'],
    'its own disk cache',
  );

  now += 23 * 3600_000;
  assert.equal(
    (await request('/api/celestrak-satcat', '/visual')).headers[
      'x-satcat-cache'
    ],
    'HIT',
    'a day-long cache, unlike the 6 h GP data',
  );
  now += 2 * 3600_000;
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('<html>busy</html>'),
  );
  const stale = await request('/api/celestrak-satcat', '/visual');
  assert.equal(stale.body, csv, 'an error page never replaces good records');
  assert.equal(stale.headers['x-satcat-cache'], 'STALE-ERROR');
});

// Swedish fork: CelesTrak's usage policy asks a client to stop on any answer
// but 200, so a bad SATCAT answer now pauses the GP route too (it used to hold
// off only SATCAT, for 60 s).
test('any CelesTrak failure pauses both routes, and the answers say until when', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  let satcatAnswer = () => new Response('<html>not csv</html>');
  const fetched = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const parsed = new URL(url);
    fetched.push(parsed.pathname);
    return parsed.pathname.startsWith('/satcat/')
      ? satcatAnswer()
      : new Response(GP);
  });
  const request = install(celestrakProxy());
  const satcat = await request('/api/celestrak-satcat', '/sar');
  assert.equal(satcat.status, 502);
  // The group that failed is asked again only after its own 2 h…
  assert.equal(
    satcat.headers['X-CelesTrak-Held-Until'],
    new Date(now + 120 * MINUTE).toISOString(),
  );
  // …and every other call waits the 15-minute pause.
  const until = new Date(now + 15 * MINUTE).toISOString();
  const held = await request('/api/celestrak', '/starlink');
  assert.equal(held.status, 502);
  assert.equal(held.headers['x-tle-cache'], 'NONE');
  assert.equal(held.headers['X-CelesTrak-Held-Until'], until);
  assert.equal(held.headers['Retry-After'], '900');
  assert.deepEqual(fetched, ['/satcat/records.php'], 'nothing more was sent');
  now += 15 * MINUTE;
  const starlink = await request('/api/celestrak', '/starlink');
  assert.equal(starlink.status, 200);
  assert.equal(starlink.body, GP);
  assert.equal(starlink.headers['X-CelesTrak-Held-Until'], undefined);

  // A 429 is CelesTrak throttling this client: both routes wait 2 h.
  satcatAnswer = () =>
    new Response('slow down', {
      status: 429,
      headers: { 'Retry-After': '120' },
    });
  const throttled = install(celestrakProxy());
  await throttled('/api/celestrak-satcat', '/visual');
  const before = fetched.length;
  const geo = await throttled('/api/celestrak', '/geo');
  assert.equal(geo.status, 502);
  assert.equal(geo.headers['Retry-After'], '7200');
  assert.equal(fetched.length, before, 'nothing went upstream');
});

test('while paused, a group is served from its last copy, however old, with the time it was fetched', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const fetchedAt = now - 3 * 24 * 60 * MINUTE;
  t.mock.method(fsp, 'readFile', async () =>
    JSON.stringify({ at: fetchedAt, body: GP }),
  );
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response('', { status: 503 });
  });
  const request = install(celestrakProxy());
  const failed = await request('/api/celestrak', '/stations');
  const held = await request('/api/celestrak', '/visual');
  // The group that failed waits its own 2 h, the other the 15-minute pause.
  for (const [res, minutes] of [
    [failed, 120],
    [held, 15],
  ]) {
    assert.equal(res.status, 200);
    assert.equal(res.body, GP);
    assert.equal(res.headers['x-tle-cache'], 'STALE-ERROR');
    assert.equal(
      res.headers['X-TLE-Cached-At'],
      new Date(fetchedAt).toISOString(),
      'its real age',
    );
    assert.equal(
      res.headers['X-CelesTrak-Held-Until'],
      new Date(now + minutes * MINUTE).toISOString(),
    );
  }
  assert.equal(calls, 1);
});

// Swedish fork: one CelesTrak call at a time must not hold the browser's
// connections; a group with a copy is answered at once.
test('a refresh waiting its turn is answered from the last copy at once, and lands in the cache for the next poll', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  const now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const fetchedAt = now - 7 * 60 * MINUTE;
  t.mock.method(fsp, 'readFile', async () =>
    JSON.stringify({ at: fetchedAt, body: GP }),
  );
  const fresh = gpCsv({ ...ISS_FIELDS, EPOCH: '2024-01-02T00:00:00.000000' });
  const sent = [];
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  t.mock.method(globalThis, 'fetch', async (url) => {
    sent.push(new URL(url).searchParams.get('GROUP'));
    await gate;
    return new Response(fresh);
  });
  const request = install(celestrakProxy());
  // Its call can start at once: the answer waits for it.
  const first = request('/api/celestrak', '/stations');
  while (sent.length < 1) await new Promise(setImmediate);
  // Queued behind it: the last copy now, with its real age, no pause.
  const queued = await request('/api/celestrak', '/visual');
  assert.equal(queued.status, 200);
  assert.equal(queued.body, GP);
  assert.equal(queued.headers['x-tle-cache'], 'STALE');
  assert.equal(
    queued.headers['X-TLE-Cached-At'],
    new Date(fetchedAt).toISOString(),
  );
  assert.equal(queued.headers['X-CelesTrak-Held-Until'], undefined);
  assert.deepEqual(sent, ['stations'], 'one call at a time');
  release();
  assert.equal((await first).headers['x-tle-cache'], 'MISS');
  while (sent.length < 2) await new Promise(setImmediate);
  for (let turn = 0; turn < 10; turn++) await new Promise(setImmediate);
  const next = await request('/api/celestrak', '/visual');
  assert.equal(next.headers['x-tle-cache'], 'HIT');
  assert.equal(next.body, fresh);
  assert.deepEqual(sent, ['stations', 'visual']);
});

test('a group CelesTrak answered 404 for is marked as no longer asked, with its copy or without', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const fetchedAt = now - 7 * 60 * MINUTE;
  t.mock.method(fsp, 'readFile', async (file) => {
    if (String(file).endsWith('celestrak-gp-csv-stations.json'))
      return JSON.stringify({ at: fetchedAt, body: GP });
    throw Error('no cache');
  });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response(null, { status: 404 });
  });
  const request = install(celestrakProxy());
  const copy = await request('/api/celestrak', '/stations');
  assert.equal(copy.status, 200);
  assert.equal(copy.headers['x-tle-cache'], 'STALE-ERROR');
  assert.equal(copy.headers['X-CelesTrak-Gone'], '404');
  assert.equal(copy.headers['X-CelesTrak-Held-Until'], undefined);
  // A 404 pauses nothing else: the next group is asked, and gone too.
  const none = await request('/api/celestrak', '/visual');
  assert.equal(none.status, 502);
  assert.equal(none.headers['X-CelesTrak-Gone'], '404');
  assert.equal(calls, 2);
  now += 25 * 60 * MINUTE;
  const later = await request('/api/celestrak', '/stations');
  assert.equal(later.headers['X-CelesTrak-Gone'], '404');
  assert.equal(calls, 2, 'never asked again in this process');
});

test('the composition’s shared transport keeps a pause across an in-process restart', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response('', { status: 403 });
  });
  // Never written: isolateDisk keeps every write off the disk.
  const statePath = path.join(
    os.tmpdir(),
    `gev-celestrak-restart-${process.pid}-${Date.now()}`,
    'celestrak-policy.json',
  );
  const composed = () =>
    celestrakProxy({ upstream: sharedCelestrakUpstream({ statePath }) });
  assert.equal(
    (await install(composed())('/api/celestrak', '/stations')).status,
    502,
  );
  // KOPPLA PÅ restarts the dev server in this process: new plugins, the
  // same pause.
  const after = await install(composed())('/api/celestrak-satcat', '/visual');
  assert.equal(after.status, 502);
  assert.ok(after.headers['X-CelesTrak-Held-Until']);
  assert.equal(calls, 1);
});

test('CelesTrak admits a same-origin request behind the documented reverse proxy and refuses foreign origins', async (t) => {
  isolateDisk(t);
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response(GP);
  });
  const request = install(celestrakProxy());
  const proxied = {
    host: 'gev.example.test',
    'x-forwarded-for': '203.0.113.7',
    'x-forwarded-host': 'gev.example.test',
    'x-forwarded-proto': 'https',
    via: '1.1 proxy',
  };
  const app = await request('/api/celestrak', '/stations', 'GET', {
    ...proxied,
    origin: 'https://gev.example.test',
    'sec-fetch-site': 'same-origin',
  });
  assert.equal(app.status, 200);
  assert.equal(app.headers['x-tle-cache'], 'MISS');
  assert.equal(calls, 1);
  for (const headers of [
    { ...proxied, origin: 'https://unrelated.example' },
    { ...proxied, origin: 'null' },
    { ...proxied, 'sec-fetch-site': 'cross-site' },
  ]) {
    const refused = await request('/api/celestrak', '/visual', 'GET', headers);
    assert.equal(refused.status, 403);
  }
  assert.equal(calls, 1, 'refused requests do no provider or cache work');
});

// Swedish fork: CelesTrak calls no longer run side by side (they used to,
// and two failures finishing in either order had to keep the longer of a
// 30 min and a 60 s cooldown). One goes at a time and the first failure
// answers the rest of the burst, so no second failure follows it.
test('a burst reaches CelesTrak one call at a time, and the first failure answers the rest', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const sent = [];
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  t.mock.method(globalThis, 'fetch', async (url) => {
    sent.push(new URL(url).searchParams.get('GROUP'));
    await gate;
    return new Response('slow down', {
      status: 429,
      headers: { 'Retry-After': '1800' },
    });
  });
  const request = install(celestrakProxy());
  const answers = Promise.all(
    ['stations', 'visual', 'geo'].map((group) =>
      request('/api/celestrak', `/${group}`),
    ),
  );
  while (sent.length < 1) await new Promise(setImmediate);
  for (let turn = 0; turn < 10; turn++) await new Promise(setImmediate);
  assert.deepEqual(sent, ['stations'], 'one call at a time');
  release();
  for (const res of await answers) {
    assert.equal(res.status, 502);
    assert.equal(
      res.headers['Retry-After'],
      '7200',
      'at least 2 h after a 429',
    );
  }
  assert.deepEqual(sent, ['stations'], 'the first failure stopped the rest');
  now += 7200_000;
  t.mock.method(globalThis, 'fetch', async () => new Response(GP));
  assert.equal((await request('/api/celestrak', '/geo')).status, 200);
});

// Swedish fork: CelesTrak gives objects numbered 100000 and up no TLE, and
// warns that asking its GP pages for that format leads to 404s. No code in
// the checkout may ask for it (TLE, 2LE or 3LE), however it is written, and
// CSV is asked for as CelesTrak documents it, `FORMAT=CSV`.
test('the proxy checks a GP header for the fields the parser needs', () => {
  assert.deepEqual(CELESTRAK_GP_FIELDS, GP_REQUIRED_FIELDS);
});

test('no code asks CelesTrak for the TLE format, and CSV is asked for as documented', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const files = [];
  const visit = (dir) => {
    for (const entry of readdirSync(path.join(root, dir), {
      withFileTypes: true,
    })) {
      const name = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && !entry.name.startsWith('.'))
          visit(name);
      } else if (
        /\.(?:[cm]?js|vue|html)$/.test(entry.name) &&
        !/\.test\.[cm]?js$/.test(entry.name)
      )
        files.push(name);
    }
  };
  for (const dir of ['src', 'server', 'scripts', 'tools', 'dev', 'build'])
    visit(dir);
  const tleFormat = /FORMAT\W{0,6}(?:tle|[23]le)\b/i;
  for (const written of [
    'gp.php?GROUP=active&FORMAT=tle',
    'format=TLE',
    "url.searchParams.set('FORMAT', 'tle')",
    'FORMAT: "3le"',
    'FORMAT=2LE&',
  ])
    assert.match(written, tleFormat, written);
  assert.doesNotMatch("url.searchParams.set('FORMAT', 'CSV')", tleFormat);
  // Case-sensitive: `FORMAT` with a lowercase `csv`, not `outputFormat`.
  const lowercaseCsv = /FORMAT\W{0,6}csv\b/;
  for (const written of [
    'gp.php?GROUP=active&FORMAT=csv',
    "url.searchParams.set('FORMAT', 'csv')",
  ])
    assert.match(written, lowercaseCsv, written);
  for (const written of [
    'gp.php?GROUP=GPS-OPS&FORMAT=CSV',
    "outputFormat: 'csv'",
    "format === 'csv'",
  ])
    assert.doesNotMatch(written, lowercaseCsv, written);
  assert.ok(files.includes('src/data/spaceProviderRequests.js'));
  assert.ok(files.includes('server/providers/space/celestrak.js'));
  const offenders = (pattern) =>
    files.filter((file) =>
      pattern.test(readFileSync(path.join(root, file), 'utf8')),
    );
  assert.deepEqual(offenders(tleFormat), []);
  assert.deepEqual(offenders(lowercaseCsv), []);
});

// Swedish fork: the layer panel's satellite count, read from the GP rows the
// proxy holds for the core groups (server/providers/space/celestrak.js), each
// object once, without warming a route or asking CelesTrak.
const gpObject = (id) => ({
  ...ISS_FIELDS,
  OBJECT_NAME: `SAT ${id}`,
  NORAD_CAT_ID: String(id),
});

test('the satellite count reads the core groups’ GP rows, each object once', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  const bodies = {
    stations: gpCsv(gpObject(25544), gpObject(100000), gpObject(42)),
    visual: gpCsv(gpObject(25544), gpObject(42), gpObject(20580)),
  };
  t.mock.method(
    globalThis,
    'fetch',
    async (url) => new Response(bodies[new URL(url).searchParams.get('GROUP')]),
  );
  const plugin = celestrakProxy();
  const request = install(plugin);
  assert.equal(await plugin.api.readLayerCount(), null, 'nothing cached yet');
  assert.equal((await request('/api/celestrak', '/stations')).status, 200);
  assert.equal((await plugin.api.readLayerCount())?.count, 3);
  assert.equal((await request('/api/celestrak', '/visual')).status, 200);
  const both = await plugin.api.readLayerCount();
  assert.equal(both.count, 4, '25544 and 42 counted once');
  assert.ok(Number.isFinite(both.at));
  assert.equal(both.complete, false, 'nine core groups hold no copy yet');
});

test('a cold satellite count reads the cached GP files and asks CelesTrak nothing', async (t) => {
  const savedAt = 1_790_000_000_000;
  t.mock.method(fsp, 'readFile', async (file) => {
    if (String(file).endsWith('celestrak-gp-csv-stations.json'))
      return JSON.stringify({
        at: savedAt,
        body: gpCsv(gpObject(25544), gpObject(48274)),
      });
    throw Error('no cache');
  });
  const upstream = t.mock.method(globalThis, 'fetch', async () =>
    assert.fail('the count asks CelesTrak nothing'),
  );
  const plugin = celestrakProxy();
  assert.deepEqual(await plugin.api.readLayerCount(), {
    count: 2,
    at: savedAt,
    complete: false,
  });
  assert.equal(upstream.mock.callCount(), 0);
});

// Swedish fork: the layer count's warm-up (server/providers/common/
// layerCounts.js) asks through the same transport as the routes, one call
// at a time, and only for a core group the proxy holds no copy of.
test('the count warm-up asks only for core groups without a copy, one call at a time', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  const now = Date.now();
  t.mock.method(Date, 'now', () => now);
  // A week-old copy still counts, so stations is not asked for again.
  t.mock.method(fsp, 'readFile', async (file) => {
    if (String(file).endsWith('celestrak-gp-csv-stations.json'))
      return JSON.stringify({
        at: now - 7 * 24 * 60 * MINUTE,
        body: gpCsv(gpObject(25544)),
      });
    throw Error('no cache');
  });
  const sent = [];
  let open = 0;
  let most = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    sent.push(new URL(url).searchParams.get('GROUP'));
    most = Math.max(most, ++open);
    await new Promise(setImmediate);
    open--;
    return new Response(gpCsv(gpObject(40000 + sent.length)));
  });
  const { readLayerCount, warmLayerCount } = celestrakProxy().api;
  assert.equal((await readLayerCount()).complete, false);
  await warmLayerCount();
  assert.deepEqual(
    [...sent].sort(),
    [
      'galileo',
      'geo',
      'glo-ops',
      'gps-ops',
      'planet',
      'resource',
      'sar',
      'science',
      'visual',
      'weather',
    ],
    'neither stations nor active or starlink',
  );
  assert.equal(most, 1, 'one call at a time');
  const count = await readLayerCount();
  assert.equal(count.count, 11);
  assert.equal(count.complete, true);
  await warmLayerCount();
  assert.equal(sent.length, 10, 'a copy, however old, is not asked for again');
});

test('while CelesTrak pauses every call, the count warm-up declines and sends nothing', async (t) => {
  isolateDisk(t);
  t.mock.method(console, 'warn', () => {});
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response('', { status: 503 });
  });
  const plugin = celestrakProxy();
  const request = install(plugin);
  // A 503 pauses every call for 15 minutes.
  assert.equal((await request('/api/celestrak', '/stations')).status, 502);
  assert.equal(plugin.api.warmLayerCount(), null, 'declined, tried later');
  assert.equal(calls, 1);
  now += 15 * MINUTE + 1000;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response(GP);
  });
  await plugin.api.warmLayerCount();
  // Stations was asked for less than 2 h ago: its URL waits its own 2 h.
  assert.equal(calls, 11);
  const count = await plugin.api.readLayerCount();
  assert.equal(count.count, 1);
  assert.equal(count.complete, false);
});

test('CelesTrak gzips GP data for clients that accept it and caches the gzip per body', async (t) => {
  isolateDisk(t);
  // Enough rows for gzip to pay: a body under 1 KiB goes as it is.
  const body = gpCsv(
    ...Array.from({ length: 50 }, (_, index) => gpObject(100000 + index)),
  );
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response(body);
  });
  const request = install(celestrakProxy());
  const gzip = { 'accept-encoding': 'gzip, br' };
  const first = await request('/api/celestrak', '/stations', 'GET', gzip);
  assert.equal(first.status, 200);
  assert.equal(first.headers['Content-Encoding'], 'gzip');
  assert.equal(first.headers.Vary, 'Accept-Encoding');
  assert.ok(first.body.byteLength < body.length);
  assert.equal(gunzipSync(first.body).toString(), body);
  const again = await request('/api/celestrak', '/stations', 'GET', gzip);
  assert.equal(again.headers['x-tle-cache'], 'HIT');
  assert.equal(again.body, first.body, 'one gzip per cached body');
  const plain = await request('/api/celestrak', '/stations');
  assert.equal(plain.headers['Content-Encoding'], undefined);
  assert.equal(plain.body, body);
  assert.equal(calls, 1);
});

// Swedish fork: the Launch Library answer keeps only the fields the app reads
// (server/providers/space/launch-library.js); the launch card names a launch
// date known only to the month, so its precision is one of them.
test('the trimmed Launch Library answer keeps how precise a launch date is', () => {
  const [launch] = launchLibraryAppBody({
    results: [
      {
        id: 'coarse-fixture',
        name: 'Fixture | Coarse',
        net: '2026-11-01T00:00:00Z',
        net_precision: {
          id: 7,
          name: 'Month',
          abbrev: 'MON',
          description: 'The T-0 is accurate to the month.',
        },
        pad: { name: 'Fixture pad', latitude: 28.5, longitude: -80.6 },
      },
    ],
  }).results;
  assert.deepEqual(launch.net_precision, { name: 'Month' });
  const [record] = normalizeRocketLaunches(
    { results: [launch] },
    new Date('2026-11-20T00:00:00Z'),
  );
  assert.equal(record.launchPrecision, 'month');
});

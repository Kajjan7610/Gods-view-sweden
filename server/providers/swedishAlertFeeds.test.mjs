// The shared Krisinformation and SMHI warnings readers: one read for every
// part, each part's own rule for an answer that can no longer be confirmed.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FEED_RETRY_AFTER_FAILURE_MS,
  KRISINFORMATION_URL,
  SMHI_WARNINGS_URL,
  createKrisinformationFeed,
  createSmhiWarningsFeed,
} from './swedishAlertFeeds.js';
import { krisinformationProxy } from './krisinformation.js';
import { smhiWarningsProxy } from './smhiWarnings.js';
import { fetchSwedishAlerts } from './regional/sweden.js';

const T0 = Date.parse('2026-11-13T15:00:00Z');
const VMA = {
  identifier: 'v1',
  headline: 'VMA: Brand i Västerås',
  published: '2026-11-13T15:50:00+01:00',
  area: [{ type: 'Municipality', description: 'Västerås' }],
};

/** A fetch answering Krisinformation and SMHI, counting each URL. */
function upstream(state) {
  return async (url) => {
    const key = String(url);
    state.calls[key] = (state.calls[key] ?? 0) + 1;
    if (key.startsWith(KRISINFORMATION_URL)) {
      if (state.crisisDown) return new Response('down', { status: 503 });
      const path = key.includes('/vmas') ? '/vmas' : '/news';
      // An answer of another shape or status, for one list.
      const odd = state.answers?.[path];
      if (odd) return odd();
      return Response.json(
        path === '/vmas' ? (state.vmas ?? [VMA]) : (state.news ?? []),
      );
    }
    if (key === SMHI_WARNINGS_URL) return Response.json([]);
    return new Response('unknown', { status: 404 });
  };
}

/** Drive a route plugin once, as the dev server would. */
async function get(plugin) {
  let handler;
  plugin.configureServer({ middlewares: { use: (_p, fn) => (handler = fn) } });
  const res = {
    destroyed: false,
    writeHead(status) {
      this.status = status;
    },
    end(body) {
      this.body = JSON.parse(body);
    },
  };
  await handler({ method: 'GET', url: '/', headers: {}, socket: {} }, res);
  return res;
}

test('the banner, the warnings layer and the cockpit share one read of each source', async (t) => {
  t.mock.method(console, 'log', () => {});
  const state = { calls: {} };
  let clock = T0;
  const now = () => clock;
  const fetchImpl = upstream(state);
  const crisisFeed = createKrisinformationFeed({ fetchImpl, now });
  const warningsFeed = createSmhiWarningsFeed({ fetchImpl, now });
  const banner = await get(krisinformationProxy({ feed: crisisFeed, now }));
  const layer = await get(
    smhiWarningsProxy({ crisisFeed, warningsFeed, now }),
  );
  const cockpit = await fetchSwedishAlerts(
    { latitude: 59.61, longitude: 16.55 },
    { now, crisisFeed, warningsFeed },
  );
  assert.equal(banner.body.vmas[0].headline, VMA.headline);
  assert.deepEqual(
    layer.body.crisis.map((row) => row.id),
    ['vma:v1'],
  );
  assert.equal(cockpit.status, 'ready');
  assert.equal(cockpit.alerts[0]?.kind, 'vma');
  assert.equal(state.calls[`${KRISINFORMATION_URL}/vmas`], 1);
  assert.equal(state.calls[`${KRISINFORMATION_URL}/news?days=3`], 1);
  assert.equal(state.calls[SMHI_WARNINGS_URL], 1);
  // Two minutes on, Krisinformation is read again; SMHI keeps five.
  clock += 2 * 60_000;
  await get(krisinformationProxy({ feed: crisisFeed, now }));
  await fetchSwedishAlerts(
    { latitude: 59.61, longitude: 16.55 },
    { now, crisisFeed, warningsFeed },
  );
  assert.equal(state.calls[`${KRISINFORMATION_URL}/vmas`], 2);
  assert.equal(state.calls[SMHI_WARNINGS_URL], 1);
});

test('while Krisinformation is down each part keeps its own rule', async (t) => {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  const state = { calls: {} };
  let clock = T0;
  const now = () => clock;
  const fetchImpl = upstream(state);
  const crisisFeed = createKrisinformationFeed({ fetchImpl, now });
  const warningsFeed = createSmhiWarningsFeed({ fetchImpl, now });
  const point = { latitude: 59.61, longitude: 16.55 };
  const cockpit = () =>
    fetchSwedishAlerts(point, { now, crisisFeed, warningsFeed });
  await crisisFeed.read();
  state.crisisDown = true;
  // 40 minutes without an answer: every part still shows the VMA.
  clock += 40 * 60_000;
  const banner = await get(krisinformationProxy({ feed: crisisFeed, now }));
  assert.equal(banner.body.stale, true);
  assert.equal(banner.body.vmas.length, 1);
  assert.equal((await cockpit()).alerts[0]?.kind, 'vma');
  // Past the hour the map and the cockpit let it go; the banner keeps it,
  // marked stale, and says when it was last confirmed.
  clock += 21 * 60_000;
  assert.equal((await cockpit()).alerts.length, 0);
  const later = await get(krisinformationProxy({ feed: crisisFeed, now }));
  assert.equal(later.body.stale, true);
  assert.equal(later.body.vmas.length, 1);
  assert.equal(later.body.updatedAt, T0);
});

/** A route over a reader of its own; `clock` moves its time. */
function krisRoute(state) {
  const clock = { now: T0 };
  const now = () => clock.now;
  const feed = createKrisinformationFeed({ fetchImpl: upstream(state), now });
  return { clock, route: krisinformationProxy({ feed, now }) };
}

const NEWS = {
  identifier: 'n1',
  headline: 'Höga flöden i Dalälven',
  published: '2026-11-13T14:00:00+01:00',
};
const VMA2 = { ...VMA, identifier: 'v2', headline: 'VMA: Gasutsläpp i Gävle' };

test('a VMA answer that is not a list is a failed read, never "no VMAs"', async (t) => {
  t.mock.method(console, 'log', () => {});
  const warnings = [];
  t.mock.method(console, 'warn', (...args) => warnings.push(args.join(' ')));
  for (const body of [{}, { message: 'x' }, 'x', 1]) {
    const label = JSON.stringify(body);
    const state = { calls: {} };
    const { clock, route } = krisRoute(state);
    assert.equal((await get(route)).body.vmas.length, 1, label);
    // Two minutes on Krisinformation answers 200, but not with a list: the
    // VMA read before is kept, marked stale, and said when it was confirmed.
    state.answers = { '/vmas': () => Response.json(body) };
    clock.now += 2 * 60_000;
    const kept = await get(route);
    assert.equal(kept.status, 200, label);
    assert.equal(kept.body.stale, true, label);
    assert.equal(kept.body.vmas[0]?.headline, VMA.headline, label);
    assert.equal(kept.body.updatedAt, T0, label);
  }
  assert.ok(warnings.some((line) => /not a list/.test(line)));
  // Without a read before it, the answer is the error, not an empty list.
  const first = await get(
    krisRoute({ calls: {}, answers: { '/vmas': () => Response.json({}) } })
      .route,
  );
  assert.equal(first.status, 502);
});

test('an empty VMA answer (null, no body, 204) is no VMA in effect, not a failure', async (t) => {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  for (const [label, answer] of [
    ['null', () => Response.json(null)],
    ['no body', () => new Response('', { status: 200 })],
    ['204', () => new Response(null, { status: 204 })],
  ]) {
    const state = { calls: {} };
    const { clock, route } = krisRoute(state);
    assert.equal((await get(route)).body.vmas.length, 1, label);
    state.answers = { '/vmas': answer, '/news': answer };
    clock.now += 2 * 60_000;
    const empty = await get(route);
    assert.equal(empty.status, 200, label);
    assert.equal(empty.body.stale, false, label);
    assert.deepEqual(empty.body.vmas, [], label);
    assert.deepEqual(empty.body.news, [], label);
    assert.equal(empty.body.updatedAt, clock.now, label);
  }
});

test('news that cannot be read keeps the last news and never holds back new VMAs', async (t) => {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  for (const [label, answer] of [
    ['news {}', () => Response.json({})],
    ['news 502', () => new Response('bad gateway', { status: 502 })],
  ]) {
    const state = { calls: {}, news: [NEWS] };
    const { clock, route } = krisRoute(state);
    assert.equal((await get(route)).body.news[0]?.headline, NEWS.headline);
    // Two minutes on a new VMA is out, and the news list does not answer.
    state.vmas = [VMA2];
    state.answers = { '/news': answer };
    clock.now += 2 * 60_000;
    const fresh = await get(route);
    assert.equal(fresh.status, 200, label);
    assert.equal(fresh.body.stale, false, label);
    assert.deepEqual(
      fresh.body.vmas.map((row) => row.headline),
      [VMA2.headline],
      label,
    );
    assert.equal(fresh.body.updatedAt, clock.now, label);
    assert.deepEqual(
      fresh.body.news.map((row) => row.headline),
      [NEWS.headline],
      `${label}: the last news kept`,
    );
    // Without news read before, the new VMAs come with no news.
    const firstState = {
      calls: {},
      vmas: [VMA2],
      answers: { '/news': answer },
    };
    const first = await get(krisRoute(firstState).route);
    assert.equal(first.status, 200, label);
    assert.equal(first.body.stale, false, label);
    assert.equal(first.body.vmas[0]?.headline, VMA2.headline, label);
    assert.deepEqual(first.body.news, [], label);
  }
});

test('the route says when the news was last read: null until it is, kept through a failure', async (t) => {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  const down = () => new Response('bad gateway', { status: 502 });
  const state = { calls: {}, news: [NEWS], answers: { '/news': down } };
  const { clock, route } = krisRoute(state);
  // The first news read fails: no news, and never read.
  const unread = await get(route);
  assert.equal(unread.status, 200);
  assert.deepEqual(unread.body.news, []);
  assert.equal(unread.body.newsUpdatedAt, null);
  assert.equal(unread.body.updatedAt, T0, 'the VMAs were read');
  // Two minutes on the news is read: when, as a number.
  delete state.answers;
  clock.now += 2 * 60_000;
  const read = await get(route);
  const readAt = clock.now;
  assert.equal(read.body.newsUpdatedAt, readAt);
  assert.equal(read.body.news[0]?.headline, NEWS.headline);
  // Read and empty: a time with no news, not "could not be read".
  state.news = [];
  clock.now += 2 * 60_000;
  const empty = await get(route);
  assert.deepEqual(empty.body.news, []);
  assert.equal(empty.body.newsUpdatedAt, clock.now);
  const emptyAt = clock.now;
  // A later failed news read keeps the earlier time and list; the VMAs,
  // read anew, are what `updatedAt` and `stale` speak of.
  state.answers = { '/news': () => Response.json({}) };
  clock.now += 2 * 60_000;
  const failed = await get(route);
  assert.deepEqual(failed.body.news, []);
  assert.equal(failed.body.newsUpdatedAt, emptyAt);
  assert.equal(failed.body.updatedAt, clock.now);
  assert.equal(failed.body.stale, false);
  // A failed VMA read serves the kept read stale, its news time with it.
  state.answers = { '/vmas': down };
  const keptAt = clock.now;
  clock.now += 2 * 60_000;
  const stale = await get(route);
  assert.equal(stale.body.stale, true);
  assert.equal(stale.body.updatedAt, keptAt);
  assert.equal(stale.body.newsUpdatedAt, emptyAt);
});

test('a failed read leaves the source alone for a minute', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const state = { calls: {}, crisisDown: true };
  let clock = T0;
  const feed = createKrisinformationFeed({
    fetchImpl: upstream(state),
    now: () => clock,
  });
  await assert.rejects(feed.read(), /503/);
  await assert.rejects(feed.read(), /503/);
  assert.equal(state.calls[`${KRISINFORMATION_URL}/vmas`], 1);
  clock += FEED_RETRY_AFTER_FAILURE_MS;
  state.crisisDown = false;
  const back = await feed.read();
  assert.equal(back.fresh, true);
  assert.equal(back.vmas.length, 1);
  assert.equal(state.calls[`${KRISINFORMATION_URL}/vmas`], 2);
});

test('readers waiting on one read share it', async () => {
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  let calls = 0;
  const feed = createKrisinformationFeed({
    fetchImpl: async () => {
      calls += 1;
      await gate;
      return Response.json([]);
    },
    now: () => T0,
  });
  const waiting = [feed.read(), feed.read(), feed.read()];
  release();
  await Promise.all(waiting);
  assert.equal(calls, 2, 'VMAs and news, once');
});

test("a read that never reached its source says why by the cause's code, never the address", async (t) => {
  // Swedish fork: Node's fetch says only "fetch failed"; its cause's code
  // tells a timeout from a refused connection or a name not found.
  const warnings = [];
  t.mock.method(console, 'warn', (...args) => warnings.push(args.join(' ')));
  const feed = createSmhiWarningsFeed({
    fetchImpl: async () => {
      throw new TypeError('fetch failed', {
        cause: Object.assign(
          new Error('Connect Timeout Error (attempted address: 192.0.2.1:443)'),
          { code: 'UND_ERR_CONNECT_TIMEOUT' },
        ),
      });
    },
    now: () => T0,
  });
  await assert.rejects(feed.read(), /fetch failed/);
  assert.deepEqual(warnings, [
    '[smhi-warnings-feed] read failed: fetch failed (UND_ERR_CONNECT_TIMEOUT)',
  ]);
});

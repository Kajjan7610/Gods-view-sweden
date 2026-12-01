import assert from 'node:assert/strict';
import test from 'node:test';
import { createPowerGridSource } from './source.js';

const AT = Date.UTC(2026, 10, 10, 9, 0);

/** A source whose proxy answers `body` for every route. */
const sourceAnswering = (body, status = 200) =>
  createPowerGridSource({
    fetchImpl: async () => new Response(JSON.stringify(body), { status }),
  });

test('the week says when the server answered from an older read', async () => {
  const days = [{ date: '2026-11-10', points: [{ at: AT }, { at: 'x' }] }];
  const stale = await sourceAnswering({ days, stale: true }).getWeek();
  assert.equal(stale.stale, true);
  assert.deepEqual(stale.days, [{ date: '2026-11-10', points: [{ at: AT }] }]);
  const fresh = await sourceAnswering({ days }).getWeek();
  assert.equal(fresh.stale, false);
});

test('the day keeps its stale mark and drops points without a time', async () => {
  const day = await sourceAnswering({
    date: '2026-11-10',
    points: [{ at: AT }, { at: null }],
    stale: true,
  }).getDay();
  assert.deepEqual(day, {
    date: '2026-11-10',
    points: [{ at: AT }],
    stale: true,
  });
});

test('a failed day or week read throws with the status', async () => {
  const source = sourceAnswering({ error: 'power_grid_day_unavailable' }, 502);
  await assert.rejects(source.getDay(), { status: 502 });
  await assert.rejects(source.getWeek(), { status: 502 });
});

test('the snapshot and the day say when production is not offered', async () => {
  const entsoe = await sourceAnswering({
    links: [],
    areas: [],
    production: null,
    source: 'entsoe',
    productionOffered: false,
  }).getSnapshot();
  assert.equal(entsoe.productionOffered, false);
  const offered = await sourceAnswering({ links: [], areas: [] }).getSnapshot();
  assert.equal('productionOffered' in offered, false);
  const day = await sourceAnswering({
    date: '2026-11-11',
    points: [],
    source: 'entsoe',
    productionOffered: false,
  }).getDay();
  assert.equal(day.productionOffered, false);
});

test('the snapshot says when the proxy is reading ENTSO-E anew for a stale answer', async () => {
  const base = { links: [], areas: [] };
  const refreshing = await sourceAnswering({
    ...base,
    stale: true,
    refreshing: true,
  }).getSnapshot();
  assert.equal(refreshing.stale, true);
  assert.equal(refreshing.refreshing, true);
  const paused = await sourceAnswering({ ...base, stale: true }).getSnapshot();
  assert.equal(paused.refreshing, false);
  // Only a stale answer is refreshing.
  const fresh = await sourceAnswering({
    ...base,
    refreshing: true,
  }).getSnapshot();
  assert.equal(fresh.refreshing, false);
});

test('a missing or refused ENTSO-E key says what to do', async () => {
  const missing = sourceAnswering({ error: 'not_configured' }, 503);
  await assert.rejects(missing.getSnapshot(), {
    message: 'ENTSO-E key not configured (set ENTSOE_SECURITY_TOKEN)',
    notConfigured: true,
  });
  const refused = sourceAnswering(
    { error: 'power_grid_unavailable', keyRefused: true },
    502,
  );
  await assert.rejects(refused.getSnapshot(), {
    message: 'ENTSO-E refused the key (check ENTSOE_SECURITY_TOKEN)',
  });
  const down = sourceAnswering({ error: 'power_grid_unavailable' }, 502);
  await assert.rejects(down.getSnapshot(), {
    message: 'Power grid unavailable (HTTP 502)',
  });
});

test('a proxy still warming up is no failure: the snapshot says when to ask again', async () => {
  const warming = (retryAfter) =>
    createPowerGridSource({
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: 'power_grid_warming_up' }), {
          status: 503,
          headers: retryAfter === null ? {} : { 'Retry-After': retryAfter },
        }),
    });
  await assert.rejects(warming('15').getSnapshot(), {
    code: 'warming_up',
    retryAfterMs: 15_000,
  });
  // Kept between 5 s and a minute; 15 s without one.
  await assert.rejects(warming('1').getSnapshot(), { retryAfterMs: 5_000 });
  await assert.rejects(warming('3600').getSnapshot(), {
    retryAfterMs: 60_000,
  });
  await assert.rejects(warming(null).getSnapshot(), { retryAfterMs: 15_000 });
  // Another 503 is still a failure.
  const other = sourceAnswering({ error: 'power_grid_unavailable' }, 503);
  await assert.rejects(other.getSnapshot(), (error) => {
    assert.equal(error.message, 'Power grid unavailable (HTTP 503)');
    assert.equal(error.code, undefined);
    return true;
  });
});

test('a read that hangs gives up after 25 s; the caller can still let go first', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'AbortSignal.timeout'] });
  const asked = [];
  // A proxy that never answers: only the read's signal ends the wait.
  const source = createPowerGridSource({
    fetchImpl: (url, { signal }) => {
      asked.push(url);
      return new Promise((_, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason), {
          once: true,
        }),
      );
    },
  });
  for (const [read, message] of [
    [() => source.getSnapshot(), 'Power grid unavailable'],
    [() => source.getDay(), 'Power day unavailable'],
    [() => source.getWeek(), 'Power day unavailable'],
  ]) {
    let settled = false;
    const reading = read().finally(() => (settled = true));
    t.mock.timers.tick(24_999);
    await Promise.resolve();
    assert.equal(settled, false, 'still waiting just before the deadline');
    t.mock.timers.tick(1);
    await assert.rejects(reading, { message, code: 'timeout' });
  }
  assert.deepEqual(asked, [
    '/api/power-grid',
    '/api/power-grid/day',
    '/api/power-grid/week',
  ]);

  // The caller's own abort stays an abort, before the deadline.
  const caller = new AbortController();
  const reading = source.getSnapshot({ signal: caller.signal });
  caller.abort();
  await assert.rejects(reading, { name: 'AbortError' });
});

test('the day and the week say when the proxy is still warming up', async () => {
  const warming = createPowerGridSource({
    fetchImpl: async () =>
      new Response(JSON.stringify({ error: 'power_grid_warming_up' }), {
        status: 503,
        headers: { 'Retry-After': '15' },
      }),
  });
  await assert.rejects(warming.getDay(), {
    status: 503,
    code: 'warming_up',
    retryAfterMs: 15_000,
  });
  await assert.rejects(warming.getWeek(), {
    status: 503,
    code: 'warming_up',
    retryAfterMs: 15_000,
  });
  // Another 503 is a failure, as before.
  const other = sourceAnswering({ error: 'power_grid_unavailable' }, 503);
  for (const read of [() => other.getDay(), () => other.getWeek()])
    await assert.rejects(read(), (error) => {
      assert.equal(error.status, 503);
      assert.equal(error.code, undefined);
      return true;
    });
});

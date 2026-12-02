// Swedish fork: the one adsb.lol transport flights, GNSS and /v2/mil share.
import assert from 'node:assert/strict';
import fsModule, {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  ADSBLOL_BUDGET_KEYED,
  ADSBLOL_BUDGET_KEYLESS,
  adsbLolRetryAfterMs,
  createAdsbLolUpstream,
  sharedAdsbLolUpstream,
} from './adsbLolUpstream.js';

const START = Date.parse('2026-11-22T08:00:00Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A transport over a fake clock and fetch; `answer(call)` gives each reply. */
function harness({
  env = {},
  answer = () => Response.json({ ac: [] }),
  statePath = null,
  legacyPath = null,
} = {}) {
  const clock = { now: START };
  const calls = [];
  const warnings = [];
  const upstream = createAdsbLolUpstream({
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return answer({ url, init, index: calls.length });
    },
    now: () => clock.now,
    env,
    statePath,
    legacyPath,
    warn: (...args) => warnings.push(args.join(' ')),
  });
  const ask = (kind, options = {}) =>
    upstream.request(kind, '/v2/mil', {
      read: (response) => response.json(),
      ...options,
    });
  return { upstream, clock, calls, warnings, ask };
}

const refusal = (reason) => (error) => {
  assert.equal(error.name, 'AdsbLolRefusal');
  assert.equal(error.reason, reason);
  return true;
};

/** fetch() as undici rejects it when the name or connection fails. */
const unreachable = (code) => {
  throw new TypeError('fetch failed', {
    cause: Object.assign(new Error(`${code} api.adsb.lol`), { code }),
  });
};

function tempFile(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'gev-adsblol-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, '.gev-cache', 'adsblol-budget.json');
}

test('the key goes in x-api-key only when set, trimmed, and never into logs, status or the file', async (t) => {
  const keyless = harness();
  await keyless.ask('flights', { userAgent: 'test/1.0' });
  assert.equal(keyless.calls[0].url, 'https://api.adsb.lol/v2/mil');
  assert.equal('x-api-key' in keyless.calls[0].init.headers, false);
  assert.equal(keyless.calls[0].init.headers['User-Agent'], 'test/1.0');
  assert.equal(keyless.calls[0].init.redirect, 'error');
  assert.ok(keyless.calls[0].init.signal instanceof AbortSignal);
  assert.equal(keyless.upstream.status().keyed, false);

  const SECRET = 'fixture-secret-key-123';
  const statePath = tempFile(t);
  const replies = [
    () => Response.json({ ac: [] }),
    () => new Response('nope', { status: 401 }),
    () => new Response('', { status: 503 }),
    () => {
      throw new DOMException('timed out', 'TimeoutError');
    },
    () => unreachable('ENOTFOUND'),
    () => new Response('', { status: 429, headers: { 'Retry-After': '60' } }),
  ];
  const keyed = harness({
    env: { ADSBLOL_API_KEY: `  ${SECRET}  ` },
    statePath,
    answer: ({ index }) => replies[index - 1](),
  });
  await keyed.ask('flights');
  assert.equal(keyed.calls[0].init.headers['x-api-key'], SECRET);
  assert.equal(keyed.upstream.status().keyed, true);
  await assert.rejects(keyed.ask('gnss'), refusal('upstream'));
  // Swedish fork: the refused key is left out of the calls that follow.
  await assert.rejects(keyed.ask('mil'), refusal('upstream'));
  assert.equal('x-api-key' in keyed.calls[2].init.headers, false);
  await assert.rejects(keyed.ask('flights'), refusal('timeout'));
  keyed.clock.now += 2 * MINUTE;
  await assert.rejects(keyed.ask('flights'), refusal('failed'));
  keyed.clock.now += 3 * MINUTE;
  await assert.rejects(keyed.ask('flights'), refusal('locked'));
  await keyed.upstream.flush();
  const status = keyed.upstream.status();
  assert.equal(status.keyed, false);
  assert.equal(status.keyRefused, true);
  assert.ok(
    keyed.warnings.some((line) => /check ADSBLOL_API_KEY/.test(line)),
    'a refused key is named, never shown',
  );
  const said = [
    JSON.stringify(status),
    ...keyed.warnings,
    readFileSync(statePath, 'utf8'),
  ];
  for (const text of said) assert.equal(text.includes(SECRET), false, text);

  // A key a header cannot carry is not sent at all, and not shown either.
  const odd = harness({ env: { ADSBLOL_API_KEY: 'two words' } });
  await odd.ask('flights');
  assert.equal('x-api-key' in odd.calls[0].init.headers, false);
  assert.equal(odd.upstream.status().keyed, false);
  assert.equal(odd.warnings.length, 1);
  assert.equal(odd.warnings[0].includes('two words'), false);
});

test('a 429 locks every caller until its Retry-After, with no call sent meanwhile', async () => {
  const h = harness({
    answer: ({ index }) =>
      index === 1
        ? new Response('slow down', {
            status: 429,
            headers: { 'Retry-After': '120' },
          })
        : Response.json({ ac: [] }),
  });
  await assert.rejects(h.ask('flights'), (error) => {
    assert.equal(error.reason, 'locked');
    assert.equal(error.status, 429);
    assert.equal(error.retryAfterMs, 120_000);
    return true;
  });
  h.clock.now += 119_000;
  for (const kind of ['flights', 'gnss', 'mil']) {
    assert.equal(h.upstream.admit(kind).reason, 'locked', kind);
    await assert.rejects(h.ask(kind), refusal('locked'));
  }
  assert.equal(h.calls.length, 1, 'no call while locked');
  assert.equal(h.upstream.status().lockedUntil, START + 120_000);
  h.clock.now += 1_000;
  assert.equal(h.upstream.admit('gnss'), null);
  await h.ask('mil');
  assert.equal(h.calls.length, 2);
});

test('Retry-After is read as seconds or an HTTP date, up to 25 h; 15 min without one', async () => {
  assert.equal(adsbLolRetryAfterMs('30', START), 30_000);
  assert.equal(
    adsbLolRetryAfterMs(new Date(START + 3 * HOUR).toUTCString(), START),
    3 * HOUR,
  );
  assert.equal(
    adsbLolRetryAfterMs(new Date(START - HOUR).toUTCString(), START),
    null,
    'a past date',
  );
  for (const raw of [null, '', 'soon', '1.5', '-3', '1e309'])
    assert.equal(adsbLolRetryAfterMs(raw, START), null, String(raw));

  const lockFor = async (headers) => {
    const h = harness({
      answer: () => new Response('', { status: 429, headers }),
    });
    await assert.rejects(h.ask('gnss'), refusal('locked'));
    return h.upstream.status().lockedUntil - START;
  };
  // The daily window can be most of a day away: no clamp short of 25 h.
  assert.equal(await lockFor({ 'Retry-After': String(22 * 3600) }), 22 * HOUR);
  assert.equal(
    await lockFor({
      'Retry-After': new Date(START + 23 * HOUR).toUTCString(),
    }),
    23 * HOUR,
  );
  assert.equal(await lockFor({ 'Retry-After': '999999' }), 25 * HOUR);
  assert.equal(await lockFor({}), 15 * MINUTE);
  assert.equal(await lockFor({ 'Retry-After': '1' }), 5_000);
});

test('a 403 that speaks of quota locks every caller, read from at most 2 KB of its body; another 403 without a key holds its caller 15 min', async () => {
  for (const padding of [0, 3000]) {
    const body = `Daily quota exceeded for this API key. ${' '.repeat(padding)}`;
    const quota = harness({
      answer: () => new Response(body, { status: 403 }),
    });
    await assert.rejects(quota.ask('gnss'), refusal('locked'));
    assert.equal(quota.upstream.admit('flights').reason, 'locked', padding);
    assert.equal(quota.upstream.status().lockedUntil, START + 15 * MINUTE);
  }
  // The quota words past the first 2 KB are not read.
  const late = harness({
    answer: () => new Response(`${'x'.repeat(3000)} quota`, { status: 403 }),
  });
  await assert.rejects(late.ask('gnss'), refusal('upstream'));

  const other = harness({
    answer: () => new Response('forbidden', { status: 403 }),
  });
  await assert.rejects(other.ask('gnss'), (error) => {
    assert.equal(error.reason, 'upstream');
    assert.equal(error.retryAfterMs, 15 * MINUTE, 'refused without a key: 15 min');
    return true;
  });
  assert.equal(other.upstream.admit('gnss').reason, 'cooldown');
  assert.equal(other.upstream.admit('flights'), null, 'its caller only');
  assert.equal(other.upstream.status().lockedUntil, null);
});

test('a refused key is left out for 15 min: every caller asks without it, counted as such, then the key is tried again', async () => {
  const env = { ADSBLOL_API_KEY: 'typo-key-123' };
  let reply = () => new Response('{"detail":"invalid api key"}', { status: 401 });
  const h = harness({ env, answer: () => reply() });
  await assert.rejects(h.ask('flights'), (error) => {
    assert.equal(error.reason, 'upstream');
    assert.equal(error.status, 401);
    assert.equal(error.retryAfterMs, 0, 'nothing to wait for');
    return true;
  });
  assert.equal(h.upstream.admit('flights'), null, 'no caller is held');
  assert.deepEqual(h.upstream.status(), {
    keyed: false,
    keyRefused: true,
    used: 0,
    limit: ADSBLOL_BUDGET_KEYLESS,
    lockedUntil: null,
    nextResetHint: null,
  });
  reply = () => Response.json({ ac: [] });
  await h.ask('gnss');
  await h.ask('flights');
  assert.equal('x-api-key' in h.calls[1].init.headers, false);
  assert.equal('x-api-key' in h.calls[2].init.headers, false);
  assert.equal(h.upstream.status().used, 2, 'counted as calls without a key');

  // Once the refusal has run out the key is tried again; refused again, it
  // is not warned of twice.
  h.clock.now += 15 * MINUTE;
  assert.equal(h.upstream.status().keyed, true);
  assert.equal(h.upstream.status().used, 1, 'the refused call was keyed');
  reply = () => new Response('', { status: 403 });
  await assert.rejects(h.ask('flights'), refusal('upstream'));
  assert.equal(h.calls[3].init.headers['x-api-key'], 'typo-key-123');
  const refusedWarnings = () =>
    h.warnings.filter((line) => /the key was refused/.test(line)).length;
  assert.equal(refusedWarnings(), 1);
  // A new key is tried at once, and warned of anew.
  env.ADSBLOL_API_KEY = 'second-try-456';
  assert.equal(h.upstream.status().keyRefused, false);
  reply = () => new Response('', { status: 401 });
  await assert.rejects(h.ask('flights'), refusal('upstream'));
  assert.equal(h.calls[4].init.headers['x-api-key'], 'second-try-456');
  assert.equal(refusedWarnings(), 2);
  for (const line of h.warnings)
    assert.equal(/typo-key-123|second-try-456/.test(line), false, line);

  // A key a header cannot carry is warned of once per key too.
  const odd = harness({ env: { ADSBLOL_API_KEY: 'two words' } });
  odd.upstream.status();
  odd.upstream.status();
  assert.equal(odd.warnings.length, 1);
});

test('a call counts, locks and is refused under the key state it went with, whatever is saved before it answers', async () => {
  const env = {};
  let release;
  const h = harness({
    env,
    answer: ({ index }) =>
      index === 1
        ? new Promise((resolve) => {
            release = resolve;
          })
        : Response.json({ ac: [] }),
  });
  const pending = h.ask('flights').catch((error) => error);
  await new Promise((resolve) => setImmediate(resolve));
  // KOPPLA PÅ saves a key while the call without one is out.
  env.ADSBLOL_API_KEY = 'fresh-key-123';
  h.clock.now += 2_000;
  release(
    new Response('quota', {
      status: 429,
      headers: { 'Retry-After': String(16 * 3600) },
    }),
  );
  assert.equal((await pending).reason, 'locked');
  // The address is locked, the new key is not.
  assert.equal(h.upstream.admit('flights'), null);
  assert.deepEqual(h.upstream.status(), {
    keyed: true,
    keyRefused: false,
    used: 0,
    limit: ADSBLOL_BUDGET_KEYED,
    lockedUntil: null,
    nextResetHint: null,
  });
  delete env.ADSBLOL_API_KEY;
  assert.equal(h.upstream.admit('flights').reason, 'locked');
  assert.equal(h.upstream.status().used, 1);

  // A keyed call refused after its key was replaced refuses only that key.
  const swap = { ADSBLOL_API_KEY: 'old-key-111' };
  let answer;
  const s = harness({
    env: swap,
    answer: () =>
      new Promise((resolve) => {
        answer = resolve;
      }),
  });
  const out = s.ask('flights').catch((error) => error);
  await new Promise((resolve) => setImmediate(resolve));
  swap.ADSBLOL_API_KEY = 'new-key-222';
  answer(new Response('', { status: 401 }));
  assert.equal((await out).status, 401);
  assert.equal(s.upstream.status().keyRefused, false);
  assert.equal(s.upstream.status().keyed, true);
});

test('a new place may be asked at once only while the calls counted keep the pace within twice its even gap', async () => {
  // 450 a day: the flights paced at 324, evenly one every 266.7 s. A burst
  // may spend about half of that at once.
  const burst = harness();
  for (let i = 0; i < 162; i++) await burst.ask('flights');
  assert.equal(burst.upstream.roomForNew('flights'), true);
  await burst.ask('flights');
  assert.equal(burst.upstream.roomForNew('flights'), false);
  assert.equal(burst.upstream.admit('flights'), null, 'the budget is not spent');
  // As the burst nears the end of the window, the pace has room again.
  burst.clock.now += 12 * HOUR;
  assert.equal(burst.upstream.roomForNew('flights'), true);

  // 10 a day: the flights' share 8, paced 7; GNSS's 2 are its own.
  const h = harness({ env: { ADSBLOL_DAILY_BUDGET: '10' } });
  await h.ask('mil');
  for (let i = 0; i < 3; i++) await h.ask('flights');
  await h.ask('gnss');
  assert.equal(h.upstream.roomForNew('flights'), true, 'GNSS does not count');
  await h.ask('flights');
  assert.equal(
    h.upstream.roomForNew('flights'),
    false,
    'the military call counts with the flights',
  );
  h.clock.now = START + DAY + MINUTE;
  assert.equal(h.upstream.roomForNew('flights'), true);
  assert.throws(() => h.upstream.roomForNew('mil'), TypeError);
  // A share too small to pace has no room for a new place at once.
  const tiny = harness({ env: { ADSBLOL_DAILY_BUDGET: '1' } });
  assert.equal(tiny.upstream.roomForNew('flights'), false);
});

test('every failed call holds its caller back, 60 s doubling to 15 min; a call that never reached adsb.lol is not counted', async () => {
  let cancelled = false;
  let reply = () => Response.json({ ac: [] });
  const h = harness({ answer: () => reply() });
  const holdAfter = async (kind, next, reason) => {
    reply = next;
    await assert.rejects(h.ask(kind), refusal(reason));
    return h.upstream.admit(kind).retryAfterMs;
  };
  // A 5xx: its body is dropped unread, and only its caller waits.
  assert.equal(
    await holdAfter(
      'flights',
      () =>
        new Response(
          new ReadableStream({
            cancel() {
              cancelled = true;
            },
          }),
          { status: 503 },
        ),
      'upstream',
    ),
    60_000,
  );
  assert.equal(cancelled, true);
  assert.equal(h.upstream.admit('gnss'), null, 'other callers are not held');
  assert.equal(h.upstream.admit('mil'), null);
  // Each failure in a row doubles the wait, up to 15 minutes.
  for (const expected of [120_000, 240_000, 480_000, 900_000, 900_000]) {
    h.clock.now = h.upstream.admit('flights').until;
    assert.equal(
      await holdAfter(
        'flights',
        () => new Response('', { status: 502 }),
        'upstream',
      ),
      expected,
    );
  }
  // A good answer ends the run.
  h.clock.now = h.upstream.admit('flights').until;
  reply = () => Response.json({ ac: [] });
  await h.ask('flights');
  assert.equal(h.upstream.admit('flights'), null);
  // A server error's longer Retry-After wins, up to an hour.
  assert.equal(
    await holdAfter(
      'gnss',
      () =>
        new Response('', { status: 503, headers: { 'Retry-After': '1800' } }),
      'upstream',
    ),
    30 * MINUTE,
  );
  // A 4xx, an unreadable 200 and a timeout hold back too.
  assert.equal(
    await holdAfter('mil', () => new Response('', { status: 404 }), 'upstream'),
    60_000,
  );
  h.clock.now += 61_000;
  assert.equal(
    await holdAfter('mil', () => new Response('not json'), 'failed'),
    120_000,
  );
  h.clock.now += 121_000;
  assert.equal(
    await holdAfter(
      'mil',
      () => {
        throw new DOMException('timed out', 'TimeoutError');
      },
      'timeout',
    ),
    240_000,
  );
  // Swedish fork: a lost connection was once thrown as it came and held
  // nothing; now it holds its caller back and, never reaching adsb.lol, is
  // taken back from the count.
  let counted = h.upstream.status().used;
  h.clock.now += 241_000;
  for (const code of ['ENOTFOUND', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT']) {
    reply = () => unreachable(code);
    await assert.rejects(h.ask('mil'), (error) => {
      assert.equal(error.reason, 'failed');
      assert.equal(error.cause.cause.code, code);
      return true;
    });
    assert.equal(h.upstream.status().used, counted, code);
    h.clock.now = h.upstream.admit('mil').until;
  }
  // A failure that may have reached adsb.lol stays counted: a reset, a
  // closed socket or a timeout can come after the request went out.
  for (const code of [
    'ECONNRESET',
    'UND_ERR_SOCKET',
    'UND_ERR_CLOSED',
    'ETIMEDOUT',
    null,
  ]) {
    reply = () =>
      code
        ? unreachable(code)
        : (() => {
            throw new TypeError('fetch failed');
          })();
    await assert.rejects(h.ask('mil'), refusal('failed'));
    counted += 1;
    assert.equal(h.upstream.status().used, counted, String(code));
    h.clock.now = h.upstream.admit('mil').until;
  }
});

test('the budget: 450 without a key, 950 with one, or ADSBLOL_DAILY_BUDGET; GNSS has 20 % to itself, /v2/mil stops at 50 %', async () => {
  assert.equal(ADSBLOL_BUDGET_KEYLESS, 450);
  assert.equal(ADSBLOL_BUDGET_KEYED, 950);
  assert.equal(harness().upstream.status().limit, 450);
  assert.equal(
    harness({ env: { ADSBLOL_API_KEY: 'k' } }).upstream.status().limit,
    950,
  );
  const h = harness({ env: { ADSBLOL_DAILY_BUDGET: ' 10 ' } });
  assert.equal(h.upstream.status().limit, 10);
  // GNSS: its own 2 of 10, whatever the others spend.
  await h.ask('gnss');
  h.clock.now += MINUTE;
  await h.ask('gnss');
  await assert.rejects(h.ask('gnss'), (error) => {
    assert.equal(error.reason, 'budget');
    // The oldest of its calls leaves the window a day (and a minute) after.
    assert.equal(error.until, START + DAY + MINUTE);
    return true;
  });
  // /v2/mil: lowest priority, it stops once half the day's budget is used.
  for (let i = 0; i < 3; i++) await h.ask('mil');
  await assert.rejects(h.ask('mil'), refusal('budget'));
  // The flights have the rest, 8, the military calls among them.
  for (let i = 0; i < 5; i++) await h.ask('flights');
  await assert.rejects(h.ask('flights'), refusal('budget'));
  assert.equal(h.upstream.status().used, 10);
  assert.equal(h.calls.length, 10, 'a refused call is never sent');
});

test('calls without a key and with one are counted apart, as adsb.lol counts them', async () => {
  const env = { ADSBLOL_DAILY_BUDGET: '5' };
  const h = harness({ env });
  for (let i = 0; i < 4; i++) await h.ask('flights');
  await assert.rejects(h.ask('flights'), refusal('budget'));
  // A key is metered by itself: its window starts fresh.
  env.ADSBLOL_API_KEY = 'new-free-key';
  assert.equal(h.upstream.status().used, 0);
  await h.ask('flights');
  // Without it again, adsb.lol still counts the address's calls of the day.
  delete env.ADSBLOL_API_KEY;
  assert.equal(h.upstream.status().used, 4);
  assert.equal(h.upstream.admit('flights').reason, 'budget');
});

test('the window rolls: a call is counted for 24 hours, then leaves it', async () => {
  const h = harness({ env: { ADSBLOL_DAILY_BUDGET: '2' } });
  await h.ask('flights');
  h.clock.now += 6 * HOUR;
  await h.ask('flights');
  assert.equal(h.upstream.admit('flights').reason, 'budget');
  assert.equal(h.upstream.status().nextResetHint, START + DAY + MINUTE);
  h.clock.now = START + DAY + MINUTE;
  assert.equal(h.upstream.status().used, 1);
  assert.equal(h.upstream.admit('flights'), null);
});

test('pacing never spends faster than 90 % of the share over the day, and holds back while counted calls would leave too little', async () => {
  // 450 a day: GNSS 90, the flights 360; pacing spends 90 % of each.
  const fresh = harness();
  assert.equal(fresh.upstream.gapMs('flights'), DAY / 324);
  assert.equal(fresh.upstream.gapMs('gnss'), DAY / 81);
  // Swedish fork: the gap once fell to 30 s while yesterday's calls were
  // about to leave the window, and the budget was then gone for hours. Now
  // it never falls below the even spread, whatever leaves the window soon.
  const evening = harness();
  for (let i = 0; i < 14; i++) {
    await evening.ask('flights');
    evening.clock.now += 4.5 * MINUTE;
  }
  evening.clock.now = START + DAY - 5 * MINUTE;
  assert.equal(evening.upstream.gapMs('flights'), DAY / 324);
  // With most of the paced share spent and nothing leaving soon, the gap
  // grows to the most a place waits while its budget lasts.
  const tight = harness({ env: { ADSBLOL_DAILY_BUDGET: '100' } });
  for (let i = 0; i < 60; i++) await tight.ask('flights');
  assert.equal(tight.upstream.gapMs('flights'), 10 * MINUTE);
  // A big budget is paced no faster than every 30 s.
  const loose = harness({ env: { ADSBLOL_DAILY_BUDGET: '100000' } });
  assert.equal(loose.upstream.gapMs('flights'), 30_000);
  assert.equal(loose.upstream.gapMs('gnss'), 60_000);
  assert.throws(() => loose.upstream.gapMs('mil'), TypeError);
});

test('the exact bound: calls counted early in the window slow the pace until they leave it', async () => {
  // 1,000 a day: the flights 800, paced 720, evenly one every 120 s.
  const h = harness({ env: { ADSBLOL_DAILY_BUDGET: '1000' } });
  // 300 calls in a burst at 08:00 leave 420 paced calls until they leave
  // the window a day and a minute later: no more than one per 1/421 of it.
  for (let i = 0; i < 300; i++) await h.ask('flights');
  assert.equal(h.upstream.gapMs('flights'), (DAY + MINUTE) / 421);
  // 400 more, and the 20 left must last most of a day: the most, 10 min.
  for (let i = 0; i < 400; i++) await h.ask('flights');
  h.clock.now += HOUR;
  assert.equal(h.upstream.gapMs('flights'), 10 * MINUTE);
  // Once they have left, the even spread again.
  h.clock.now = START + DAY + MINUTE;
  assert.equal(h.upstream.gapMs('flights'), DAY / 720);
});

test('a lockout belongs to the key state it was earned under', async () => {
  const env = {};
  const h = harness({
    env,
    answer: ({ index }) =>
      index === 1
        ? new Response('', { status: 429 })
        : Response.json({ ac: [] }),
  });
  await assert.rejects(h.ask('flights'), refusal('locked'));
  env.ADSBLOL_API_KEY = 'new-free-key';
  assert.equal(h.upstream.admit('flights'), null, 'a new key is not locked');
  await h.ask('flights');
  delete env.ADSBLOL_API_KEY;
  assert.equal(h.upstream.admit('flights').reason, 'locked');
});

test('counts and lockout persist across a restart, are written only on change, and never hold the key', async (t) => {
  const statePath = tempFile(t);
  const env = { ADSBLOL_API_KEY: 'persist-secret' };
  const first = harness({
    env,
    statePath,
    answer: ({ index }) =>
      index < 3
        ? Response.json({ ac: [] })
        : new Response('', { status: 429, headers: { 'Retry-After': '7200' } }),
  });
  await first.ask('flights');
  await first.ask('gnss');
  await assert.rejects(first.ask('mil'), refusal('locked'));
  await first.upstream.flush();
  const saved = JSON.parse(readFileSync(statePath, 'utf8'));
  assert.equal(JSON.stringify(saved).includes('persist-secret'), false);
  // Swedish fork: a fifth column counts a whole view's outer discs. The
  // fourth format keeps each server's calls in a slot of its own, every
  // slot's together as `calls`, and a lock per key state.
  assert.equal(saved.version, 4);
  const rows = { keyless: [], keyed: [[Math.floor(START / MINUTE), 1, 1, 1, 0]] };
  assert.deepEqual(saved.calls, rows);
  assert.deepEqual(Object.values(saved.slots), [rows]);
  assert.deepEqual(saved.locks, {
    keyless: null,
    keyed: { until: START + 2 * HOUR, status: 429 },
  });

  // A new process: fresh memory, the same file.
  const second = harness({ env, statePath });
  second.clock.now = START + HOUR;
  assert.equal(second.upstream.status().used, 3);
  assert.equal(second.upstream.status().lockedUntil, START + 2 * HOUR);
  assert.equal(second.upstream.admit('flights').reason, 'locked');

  // Reading, admitting and pacing change nothing, so nothing is written.
  rmSync(statePath);
  second.upstream.status();
  second.upstream.admit('gnss');
  second.upstream.gapMs('flights');
  await second.upstream.flush();
  assert.equal(existsSync(statePath), false);
  second.clock.now = START + 3 * HOUR;
  await second.ask('flights');
  await second.upstream.flush();
  const keyedRows = JSON.parse(readFileSync(statePath, 'utf8')).calls.keyed;
  assert.equal(
    keyedRows.reduce(
      (sum, [, flights, gnss, mil]) => sum + flights + gnss + mil,
      0,
    ),
    4,
  );
});

test('a budget file in the first format is read as calls without a key', (t) => {
  const legacy = path.join(
    path.dirname(path.dirname(tempFile(t))),
    'legacy.json',
  );
  writeFileSync(
    legacy,
    JSON.stringify({ version: 1, calls: [[Math.floor(START / MINUTE), 3]] }),
  );
  const h = harness({ statePath: legacy });
  assert.equal(h.upstream.status().used, 3);
  assert.equal(
    harness({
      statePath: legacy,
      env: { ADSBLOL_API_KEY: 'k' },
    }).upstream.status().used,
    0,
  );
});

test('the shared transport keeps its memory on globalThis across a dev-server restart', async (t) => {
  const statePath = tempFile(t);
  const options = {
    statePath,
    fetchImpl: async () => Response.json({ ac: [] }),
    now: () => START,
    env: {},
    warn: () => {},
  };
  const before = sharedAdsbLolUpstream(options);
  await before.request('flights', '/v2/mil', {
    read: (response) => response.json(),
  });
  await before.flush();
  rmSync(statePath);
  // KOPPLA PÅ re-evaluates the config in-process: a new transport, the same
  // memory, kept though the file is gone.
  const after = sharedAdsbLolUpstream(options);
  assert.equal(after.status().used, 1);
  const elsewhere = sharedAdsbLolUpstream({
    ...options,
    statePath: `${statePath}.other`,
  });
  assert.equal(elsewhere.status().used, 0, 'one memory per file');
});

test('two dev servers on one machine share the budget and the lock: together they never spend more than it allows, and a restart keeps the count', async (t) => {
  // adsb.lol counts per address: a checkout and a worktree, each its own
  // process with its own memory, read the machine's one file before every
  // call.
  const statePath = tempFile(t);
  const env = { ADSBLOL_DAILY_BUDGET: '10' };
  const first = harness({ env, statePath });
  const second = harness({ env, statePath });
  let sent = 0;
  for (let round = 0; round < 10; round += 1)
    for (const server of [first, second])
      await server.ask('flights').then(
        () => (sent += 1),
        refusal('budget'),
      );
  // 10 a day, 2 of them GNSS integrity's own: 8 for the flights in all.
  assert.equal(sent, 8);
  assert.equal(first.calls.length + second.calls.length, 8);
  assert.equal(first.upstream.status().used, 8);
  assert.equal(second.upstream.status().used, 8);
  // A restart, a new process: the day's count is still there.
  const restarted = harness({ env, statePath });
  assert.equal(restarted.upstream.status().used, 8);
  await assert.rejects(restarted.ask('flights'), refusal('budget'));
  assert.equal(restarted.calls.length, 0);
  // A lock adsb.lol puts on one server holds the other back too.
  await second.ask('gnss');
  const locking = harness({
    env,
    statePath,
    answer: () =>
      new Response('', { status: 429, headers: { 'Retry-After': '600' } }),
  });
  await assert.rejects(locking.ask('gnss'), refusal('locked'));
  assert.equal(first.upstream.admit('gnss').reason, 'locked');
  assert.equal(first.upstream.status().lockedUntil, START + 10 * MINUTE);
  // A day later every call has left the window: the budget is whole again.
  for (const server of [first, restarted])
    server.clock.now = START + DAY + MINUTE;
  assert.equal(restarted.upstream.status().used, 0);
  await first.ask('flights');
  assert.equal(restarted.upstream.status().used, 1);
  // Written whole and renamed: nothing is left beside the file.
  assert.deepEqual(readdirSync(path.dirname(statePath)), [
    'adsblol-budget.json',
  ]);
});

test('each key state keeps its own lock: a lock another server earned with a key never lifts this one’s without', async (t) => {
  const statePath = tempFile(t);
  const locked = (retryAfter) => () =>
    new Response('', {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    });
  // A worktree without a key, and a checkout with one, on one machine.
  const keyless = harness({ statePath, answer: locked(600) });
  const keyed = harness({
    statePath,
    env: { ADSBLOL_API_KEY: 'fake-key-123' },
    answer: locked(1200),
  });
  await assert.rejects(keyless.ask('flights'), refusal('locked'));
  keyed.clock.now = keyless.clock.now = START + 1_000;
  await assert.rejects(keyed.ask('flights'), refusal('locked'));
  keyed.clock.now = keyless.clock.now = START + 2_000;
  assert.equal(keyless.upstream.status().lockedUntil, START + 600_000);
  assert.equal(keyless.upstream.admit('flights').reason, 'locked');
  await assert.rejects(keyless.ask('flights'), refusal('locked'));
  assert.equal(keyless.calls.length, 1, 'no call within its Retry-After');
  assert.equal(keyed.upstream.status().lockedUntil, START + 1_201_000);
  // A third server sees both, each for its own key state.
  const env = {};
  const third = harness({ statePath, env });
  assert.equal(third.upstream.status().lockedUntil, START + 600_000);
  env.ADSBLOL_API_KEY = 'fake-key-123';
  assert.equal(third.upstream.status().lockedUntil, START + 1_201_000);
});

test('a call taken back stays taken back, whatever another server writes', async (t) => {
  const statePath = tempFile(t);
  let release;
  const first = harness({
    statePath,
    answer: () =>
      new Promise((resolve, reject) => {
        release = () => {
          try {
            unreachable('ECONNREFUSED');
          } catch (error) {
            reject(error);
          }
        };
      }),
  });
  const second = harness({ statePath });
  const pending = first.ask('flights').catch((error) => error);
  await new Promise((resolve) => setImmediate(resolve));
  // The other server reads the call while it is out…
  assert.equal(second.upstream.status().used, 1);
  // …which never reached adsb.lol, and is taken back.
  release();
  assert.equal((await pending).reason, 'failed');
  assert.equal(first.upstream.status().used, 0);
  // The other server's next call writes what it holds: not the call taken
  // back.
  await second.ask('gnss');
  assert.equal(second.upstream.status().used, 1);
  assert.equal(first.upstream.status().used, 1);
  assert.equal(harness({ statePath }).upstream.status().used, 1);
});

test('a write that failed is made again at the next look, and a stale temporary file is swept', async (t) => {
  const dir = path.dirname(path.dirname(tempFile(t)));
  // A file where the folder should be: nothing can be written there.
  const blocked = path.join(dir, 'state');
  writeFileSync(blocked, '');
  const statePath = path.join(blocked, 'adsblol-budget.json');
  const h = harness({
    statePath,
    answer: () =>
      new Response('', { status: 429, headers: { 'Retry-After': '600' } }),
  });
  await assert.rejects(h.ask('flights'), refusal('locked'));
  assert.equal(h.warnings.filter((line) => /could not be saved/.test(line)).length, 1);
  rmSync(blocked);
  // The next look writes what is held: the call and the lock.
  h.upstream.status();
  const other = harness({ statePath });
  assert.equal(other.upstream.status().used, 1);
  assert.equal(other.upstream.admit('flights').reason, 'locked');
  // A temporary file a stopped server left a day ago is swept on start.
  const stale = `${statePath}.99999.tmp`;
  writeFileSync(stale, '{}');
  const dayAgo = new Date(Date.now() - DAY - HOUR);
  utimesSync(stale, dayAgo, dayAgo);
  const fresh = `${statePath}.99998.tmp`;
  writeFileSync(fresh, '{}');
  harness({ statePath }).upstream.status();
  assert.equal(existsSync(stale), false);
  assert.equal(existsSync(fresh), true, 'one being written is left');
});

test('the checkout’s own file of before is taken over while the machine’s has no slot for it', async (t) => {
  const dir = path.dirname(path.dirname(tempFile(t)));
  const legacyPath = path.join(dir, 'checkout', '.gev-cache', 'adsblol-budget.json');
  mkdirSync(path.dirname(legacyPath), { recursive: true });
  const minute = Math.floor(START / MINUTE);
  writeFileSync(
    legacyPath,
    JSON.stringify({
      version: 3,
      calls: { keyless: [[minute - 60, 5, 2, 0, 0]] },
      lock: { until: START + HOUR, status: 429, keyed: false },
    }),
  );
  const statePath = path.join(dir, 'machine', 'adsblol-budget.json');
  const h = harness({ statePath, legacyPath });
  assert.equal(h.upstream.status().used, 7);
  assert.equal(h.upstream.status().lockedUntil, START + HOUR);
  // Written to the machine's file for every server.
  assert.equal(harness({ statePath }).upstream.status().used, 7);
  // Once only: with its slot in the machine's file, it is not taken again.
  writeFileSync(
    legacyPath,
    JSON.stringify({ version: 3, calls: { keyless: [[minute, 50, 0, 0, 0]] } }),
  );
  assert.equal(harness({ statePath, legacyPath }).upstream.status().used, 7);
  // Another checkout's, met when the machine's file is there already, is
  // taken over too: both keep their day's calls.
  const otherPath = path.join(dir, 'worktree', '.gev-cache', 'adsblol-budget.json');
  mkdirSync(path.dirname(otherPath), { recursive: true });
  writeFileSync(
    otherPath,
    JSON.stringify({ version: 3, calls: { keyless: [[minute - 30, 4, 0, 0, 0]] } }),
  );
  assert.equal(
    harness({ statePath, legacyPath: otherPath }).upstream.status().used,
    11,
  );
  assert.equal(harness({ statePath }).upstream.status().used, 11);
});

test('a folder that refuses writes keeps every look quick, and is tried again a minute on', async (t) => {
  const dir = path.dirname(path.dirname(tempFile(t)));
  const denied = path.join(dir, 'denied');
  mkdirSync(denied);
  // As a folder whose permissions refuse new files (an ACL, a read-only
  // disk): nothing may be made in it.
  let refusing = true;
  let opened = 0;
  const realOpen = fsModule.openSync;
  t.mock.method(fsModule, 'openSync', (file, ...rest) => {
    if (String(file).startsWith(denied)) {
      opened += 1;
      if (refusing)
        throw Object.assign(new Error('denied'), { code: 'EACCES' });
    }
    return realOpen(file, ...rest);
  });
  const statePath = path.join(denied, 'adsblol-budget.json');
  const h = harness({ statePath });
  await h.ask('flights');
  assert.equal(h.warnings.filter((line) => /could not be saved/.test(line)).length, 1);
  const tried = opened;
  const started = performance.now();
  for (let i = 0; i < 10; i += 1) {
    h.upstream.status();
    h.upstream.gapMs('flights');
    h.upstream.roomForOuter();
  }
  assert.ok(performance.now() - started < 200, 'no waiting on a lock');
  assert.equal(opened, tried, 'nothing tried while the folder is let be');
  assert.equal(h.upstream.status().used, 1, 'counted in memory');
  // A minute on, the folder takes writes again: the next look saves.
  refusing = false;
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  t.mock.timers.tick(61_000);
  h.upstream.status();
  assert.equal(harness({ statePath }).upstream.status().used, 1);
});

test('a write made again after one that failed is a change of its own: it never puts back an older count of another server', async (t) => {
  const statePath = tempFile(t);
  const first = harness({ statePath });
  const second = harness({ statePath });
  await first.ask('mil');
  await second.ask('mil');
  // The first server's next write fails: it is to be made again.
  let failRenames = 3;
  const realRename = fsModule.renameSync;
  t.mock.method(fsModule, 'renameSync', (...args) => {
    if (failRenames > 0) {
      failRenames -= 1;
      throw Object.assign(new Error('busy'), { code: 'EPERM' });
    }
    return realRename(...args);
  });
  await first.ask('mil');
  await second.ask('mil');
  // While the first reads the file at its next look, the second counts one
  // more call.
  const realRead = fsModule.readFileSync;
  let during = () => second.ask('mil');
  t.mock.method(fsModule, 'readFileSync', function (file, ...rest) {
    const text = realRead.call(this, file, ...rest);
    if (String(file) === statePath && during) {
      const call = during;
      during = null;
      void call();
    }
    return text;
  });
  first.upstream.status();
  assert.equal(during, null, 'the second counted while the first looked');
  assert.equal(harness({ statePath }).upstream.status().used, 5);
});

test('an unreadable or corrupt saved budget starts from zero with one warning; a missing one with none', (t) => {
  const statePath = tempFile(t);
  const missing = harness({ statePath });
  assert.equal(missing.upstream.status().used, 0);
  assert.equal(missing.warnings.length, 0, 'no file yet is no warning');

  const corrupt = path.join(path.dirname(path.dirname(statePath)), 'bad.json');
  writeFileSync(corrupt, '{ not json');
  const h = harness({ statePath: corrupt });
  assert.equal(h.upstream.status().used, 0);
  h.upstream.admit('flights');
  assert.equal(h.warnings.length, 1, 'said once');

  // A directory where the file should be cannot be read as one.
  const dir = mkdtempSync(path.join(os.tmpdir(), 'gev-adsblol-dir-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const blocked = harness({ statePath: dir });
  assert.equal(blocked.upstream.status().used, 0);
  assert.equal(blocked.warnings.length, 1);
});

// Swedish fork: a whole view's outer discs share the flights' pace with the
// disc around the point in view (opensky.js, adsbLolView.js).
test('zoomed out, the centre and its outer discs share the flights’ pace as one place would, the centre weighing two', () => {
  // 950 with a key: the flights paced at 684, one place every 126.3 s.
  const keyed = harness({ env: { ADSBLOL_API_KEY: 'k' } });
  const unit = DAY / 684;
  assert.deepEqual(keyed.upstream.viewPace(0), {
    kept: 0,
    live: 0,
    centreMs: unit,
    outerMs: Infinity,
  });
  const five = keyed.upstream.viewPace(5);
  assert.equal(five.kept, 5);
  assert.ok(Math.abs(five.centreMs - 3.5 * unit) < 1e-6, 'about 7.4 min');
  assert.ok(Math.abs(five.outerMs - 7 * unit) < 1e-6, 'about 14.7 min');
  // Together they ask as often as one place at the flights' gap.
  assert.ok(Math.abs(1 / five.centreMs + 5 / five.outerMs - 1 / unit) < 1e-12);
  const two = keyed.upstream.viewPace(2);
  assert.ok(Math.abs(two.centreMs - 2 * unit) < 1e-6, 'about 4.2 min');
  assert.ok(Math.abs(two.outerMs - 4 * unit) < 1e-6);
  // 450 without a key, one place every 266.7 s: only two outer discs are
  // read again within 20 min.
  const keyless = harness().upstream.viewPace(5);
  assert.equal(keyless.kept, 2);
  assert.ok(Math.abs(keyless.centreMs - (2 * DAY) / 324) < 1e-6);
  assert.ok(Math.abs(keyless.outerMs - (4 * DAY) / 324) < 1e-6);
});

test('a whole view keeps fewer outer discs while the pace is stretched, and none when it is at its longest; the centre never waits longer than the flights do', async () => {
  // 300 calls at once stretch the keyed pace to (1 day + 1 min) / 385.
  const busy = harness({ env: { ADSBLOL_API_KEY: 'k' } });
  for (let i = 0; i < 300; i++) await busy.ask('flights');
  const stretched = busy.upstream.viewPace(5);
  assert.equal(stretched.kept, 3);
  assert.ok(stretched.outerMs <= 20 * MINUTE);
  // With the flights at their longest gap, 10 min, no outer disc is kept and
  // the centre is paced as one place.
  const tight = harness({ env: { ADSBLOL_DAILY_BUDGET: '100' } });
  for (let i = 0; i < 60; i++) await tight.ask('flights');
  assert.deepEqual(tight.upstream.viewPace(5), {
    kept: 0,
    live: 0,
    centreMs: 10 * MINUTE,
    outerMs: Infinity,
  });
  for (const outer of [1, 2, 3, 4, 5]) {
    const { centreMs } = busy.upstream.viewPace(outer);
    assert.ok(centreMs <= 10 * MINUTE, String(outer));
  }
});

test('outer calls count in the flights’ pace, come only from its paced share and wait while the flights are held', async () => {
  const keyed = harness({ env: { ADSBLOL_API_KEY: 'k' } });
  for (let i = 0; i < 40; i++) await keyed.ask('outer');
  assert.equal(keyed.upstream.gapMs('flights'), (DAY + MINUTE) / 645);
  assert.equal(keyed.upstream.status().used, 40);
  // 1,000 a day: the flights 800, paced 720. Past those the outer discs
  // stop, and the rest stays for new places.
  const h = harness({ env: { ADSBLOL_DAILY_BUDGET: '1000' } });
  for (let i = 0; i < 720; i++) await h.ask('flights');
  await assert.rejects(h.ask('outer'), refusal('budget'));
  assert.equal(h.upstream.admit('flights'), null);
  // Held back after a failure: the flights hold the outer discs too, not
  // the other way round.
  const failing = harness({
    answer: () => new Response('', { status: 503 }),
  });
  await assert.rejects(failing.ask('flights'), refusal('upstream'));
  assert.equal(failing.upstream.admit('outer').reason, 'cooldown');
  failing.clock.now += 60_000;
  await assert.rejects(failing.ask('outer'), refusal('upstream'));
  assert.equal(failing.upstream.admit('outer').reason, 'cooldown');
  assert.equal(failing.upstream.admit('flights'), null);
});

test('a saved budget of the second format has no outer calls; the third keeps them, in the flights’ pace, and counted with the flights for an earlier build', async (t) => {
  const dir = path.dirname(path.dirname(tempFile(t)));
  const minute = Math.floor(START / MINUTE);
  const second = path.join(dir, 'second.json');
  writeFileSync(
    second,
    JSON.stringify({ version: 2, calls: { keyless: [[minute, 2, 1, 0]] } }),
  );
  assert.equal(harness({ statePath: second }).upstream.status().used, 3);
  // 22 outer calls, written in the flights' column too.
  const third = path.join(dir, 'third.json');
  writeFileSync(
    third,
    JSON.stringify({ version: 3, calls: { keyless: [[minute, 22, 0, 0, 22]] } }),
  );
  const kept = harness({ statePath: third });
  assert.equal(kept.upstream.status().used, 22, 'not counted twice');
  assert.equal(kept.upstream.gapMs('flights'), (DAY + MINUTE) / 303);
  // What a build writes: an earlier one reading its second column alone
  // counts every outer call.
  const statePath = tempFile(t);
  const h = harness({ statePath });
  await h.ask('flights');
  await h.ask('outer');
  await h.ask('outer');
  await h.upstream.flush();
  assert.deepEqual(JSON.parse(readFileSync(statePath, 'utf8')).calls.keyless, [
    [minute, 3, 0, 0, 2],
  ]);
  assert.equal(harness({ statePath }).upstream.status().used, 3);
});

test('a whole view weighs its centre only against the outer discs read on time, so failing ones do not slow it', () => {
  const keyed = harness({ env: { ADSBLOL_API_KEY: 'k' } });
  const unit = DAY / 684;
  const two = keyed.upstream.viewPace(5, START, () => 2);
  assert.equal(two.kept, 5);
  assert.equal(two.live, 2);
  assert.ok(Math.abs(two.centreMs - 2 * unit) < 1e-6);
  assert.ok(Math.abs(two.outerMs - 7 * unit) < 1e-6, 'their own gap kept');
  // None read on time: the centre as one place.
  assert.ok(
    Math.abs(keyed.upstream.viewPace(5, START, () => 0).centreMs - unit) < 1e-6,
  );
  // More than kept is never counted.
  assert.equal(keyed.upstream.viewPace(5, START, () => 9).live, 5);
});

test('outer discs are asked only while a new place could be asked at once: the places in view come first', async () => {
  // 450 a day: a new place is asked at once while the counted calls keep
  // the pace within twice its even gap, the first 162 of a day at once.
  const h = harness();
  for (let i = 0; i < 162; i++) await h.ask('flights');
  assert.equal(h.upstream.roomForOuter(), true);
  await h.ask('flights');
  assert.equal(h.upstream.roomForNew('flights'), false);
  assert.equal(h.upstream.admit('outer'), null, 'admitted, yet waits');
  assert.equal(h.upstream.roomForOuter(), false);
  // As the burst nears the end of the window, there is room again.
  h.clock.now += 12 * HOUR;
  assert.equal(h.upstream.roomForOuter(), true);
});

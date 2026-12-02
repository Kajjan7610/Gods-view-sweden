// The VMA banner's controller: read when the page is looked at again, and
// an alert that can no longer be confirmed says when it last was.
import assert from 'node:assert/strict';
import test from 'node:test';
import { setLocale } from '../i18n/index.js';
import { bannerRows, createVmaBanner } from './vmaBanner.js';

const NOW = Date.parse('2026-11-05T14:00:00Z');
const POLL_MS = 2 * 60_000;
const VMA = {
  id: 'v1',
  headline: 'Brand i industribyggnad',
  areas: [{ type: 'Municipality', name: 'Arboga' }],
  web: 'https://www.krisinformation.se/v1',
};
const settle = async () => {
  for (let i = 0; i < 6; i += 1)
    await new Promise((resolve) => setImmediate(resolve));
};

function harness(t, { hidden = false, stale = false, updatedAt } = {}) {
  t.mock.timers.enable({ apis: ['setInterval'] });
  t.mock.method(console, 'warn', () => {});
  const state = {
    now: NOW,
    hidden,
    down: false,
    stale,
    updatedAt,
    vmas: [VMA],
    calls: 0,
    rows: null,
    actions: null,
    listeners: new Map(),
  };
  const banner = createVmaBanner({
    publish: (rows) => {
      state.rows = rows;
    },
    connect: (actions) => {
      state.actions = actions;
      return () => {};
    },
    fetchImpl: async () => {
      state.calls += 1;
      if (state.down) return { ok: false, status: 503 };
      return {
        ok: true,
        json: async () => ({
          vmas: state.vmas,
          ...(state.updatedAt !== undefined
            ? { updatedAt: state.updatedAt }
            : {}),
          ...(state.stale ? { stale: true } : {}),
        }),
      };
    },
    documentRef: {
      get visibilityState() {
        return state.hidden ? 'hidden' : 'visible';
      },
      addEventListener: (type, listener) => state.listeners.set(type, listener),
      removeEventListener: (type) => state.listeners.delete(type),
    },
    now: () => state.now,
  });
  t.after(() => banner.destroy());
  const turn = async () => {
    state.now += POLL_MS;
    t.mock.timers.tick(POLL_MS);
    await settle();
  };
  return { state, turn };
}

test('rows name the alert, its area and its link', () => {
  assert.deepEqual(bannerRows({ vmas: [VMA] }), [
    {
      key: 'v1',
      headline: 'Brand i industribyggnad',
      area: 'Arboga',
      url: 'https://www.krisinformation.se/v1',
      note: '',
    },
  ]);
  assert.deepEqual(bannerRows({ vmas: [VMA] }, new Set(['v1'])), []);
  assert.deepEqual(bannerRows(null), []);
});

test('a page looked at again reads the alerts at once', async (t) => {
  const { state, turn } = harness(t, { hidden: true });
  await settle();
  // Hidden: nothing is read, at the start or at a turn.
  await turn();
  assert.equal(state.calls, 0);
  // Back: read now, not at the next turn two minutes away.
  state.hidden = false;
  state.listeners.get('visibilitychange')();
  await settle();
  assert.equal(state.calls, 1);
  assert.equal(state.rows[0].headline, 'Brand i industribyggnad');
});

test('a quick look back reads nothing; one after a turn without a read does', async (t) => {
  const { state } = harness(t);
  await settle();
  assert.equal(state.calls, 1, 'read at the start');
  const lookBack = async (afterMs) => {
    state.hidden = true;
    state.listeners.get('visibilitychange')();
    state.now += afterMs;
    state.hidden = false;
    state.listeners.get('visibilitychange')();
    await settle();
  };
  // Away for half a minute, then a minute more: the read is still fresh.
  await lookBack(30_000);
  await lookBack(60_000);
  assert.equal(state.calls, 1);
  // Two minutes since the last read: read now.
  await lookBack(30_000);
  assert.equal(state.calls, 2);
  // A read that failed is a read too: no second ask straight after it.
  state.down = true;
  await lookBack(POLL_MS);
  assert.equal(state.calls, 3);
  await lookBack(10_000);
  assert.equal(state.calls, 3);
});

test('the two-minute turn skips a read made just before it', async (t) => {
  const { state } = harness(t);
  await settle();
  assert.equal(state.calls, 1);
  // Back after two minutes away: read on the return…
  state.hidden = true;
  state.listeners.get('visibilitychange')();
  state.now += POLL_MS;
  state.hidden = false;
  state.listeners.get('visibilitychange')();
  await settle();
  assert.equal(state.calls, 2);
  // …and the turn ten seconds later asks nothing again.
  state.now += 10_000;
  t.mock.timers.tick(POLL_MS);
  await settle();
  assert.equal(state.calls, 2);
  // The next turn reads as before.
  state.now += POLL_MS;
  t.mock.timers.tick(POLL_MS);
  await settle();
  assert.equal(state.calls, 3);
});

test('an alert that can no longer be confirmed stays, and says when it last was', async (t) => {
  // In Swedish, as the banner is read: a 24-hour clock.
  setLocale('sv');
  t.after(() => setLocale('en'));
  const { state, turn } = harness(t);
  await settle();
  assert.equal(state.rows[0].note, '');
  // Krisinformation stops answering: the alert stays, and from five minutes
  // on it says when it was last confirmed (15:00 Swedish time).
  state.down = true;
  await turn();
  await turn();
  assert.equal(state.rows.length, 1);
  assert.equal(state.rows[0].note, '');
  await turn();
  assert.equal(state.rows[0].note, 'Uppdaterad 15:00');
  // The proxy's last known answer confirms nothing new either.
  state.down = false;
  state.stale = true;
  await turn();
  assert.equal(state.rows[0].note, 'Uppdaterad 15:00');
  // A fresh answer: confirmed again, and an ended alert goes.
  state.stale = false;
  await turn();
  assert.equal(state.rows[0].note, '');
  state.vmas = [];
  await turn();
  assert.deepEqual(state.rows, []);
});

// The proxy's last known answer is as old as its own last read, which the
// answer carries: a page opened at 14:00 UTC is not when an alert read at
// 09:00 UTC was updated.
const READ_AT = Date.parse('2026-11-05T09:00:00Z'); // 10:00 Swedish time

for (const [kind, updatedAt] of [
  ['milliseconds', READ_AT],
  ['an ISO time', '2026-11-05T09:00:00.000Z'],
])
  test(`a stale first answer says when it was read (${kind}), not when the page asked`, async (t) => {
    setLocale('sv');
    t.after(() => setLocale('en'));
    const { state, turn } = harness(t, { stale: true, updatedAt });
    await settle();
    assert.equal(state.rows[0].note, 'Uppdaterad 10:00');
    // Still the proxy's last answer at the next turn: still its time.
    await turn();
    assert.equal(state.rows[0].note, 'Uppdaterad 10:00');
    // A fresh answer confirms the alert again.
    state.stale = false;
    await turn();
    assert.equal(state.rows[0].note, '');
  });

test('a stale answer read on another day says the day too', async (t) => {
  setLocale('sv');
  t.after(() => setLocale('en'));
  const { state } = harness(t, {
    stale: true,
    updatedAt: Date.parse('2026-11-03T09:00:00Z'),
  });
  await settle();
  assert.equal(state.rows[0].note, 'Uppdaterad 3 nov. 10:00');
});

for (const updatedAt of [undefined, null, 'yesterday', {}, 0, -5])
  test(`a stale answer with no readable time (${JSON.stringify(updatedAt)}) shows no time rather than a wrong one`, async (t) => {
    setLocale('sv');
    t.after(() => setLocale('en'));
    const { state, turn } = harness(t, { stale: true, updatedAt });
    await settle();
    assert.equal(state.rows.length, 1, 'the alert stays');
    assert.equal(state.rows[0].note, '');
    await turn();
    assert.equal(state.rows[0].note, '');
  });

test('a stale answer never moves the time back past a fresh confirmation', async (t) => {
  setLocale('sv');
  t.after(() => setLocale('en'));
  // Confirmed fresh at 15:00 Swedish time; the proxy's last read was 14:59.
  const { state, turn } = harness(t);
  await settle();
  state.stale = true;
  state.updatedAt = NOW - 60_000;
  await turn();
  assert.equal(state.rows[0].note, 'Uppdaterad 15:00');
});

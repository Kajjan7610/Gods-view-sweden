// Swedish fork: Smart Layers is opt-in. On a fresh session at the Västerås
// start view it turns nothing on when the welcome closes and its switch reads
// off; turned on, it hands layers on and off as upstream's does, and the
// choice is kept for the next session.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SWEDISH_START_VIEW } from '../camera.js';
import { createSmartLayersController } from './controller.js';
import { LAYER_POLICY, LONG_DWELL_MS, SETTLE_MS } from './policy.js';
import {
  SMART_LAYERS_STORAGE_KEY,
  readSmartLayersEnabled,
} from './preference.js';

/** Timers the test moves by hand, as controller.test.mjs's do. */
function fakeTimers() {
  let now = 1000;
  let nextId = 1;
  const tasks = new Map();
  const flush = async () => {
    for (let i = 0; i < 30; i++) await Promise.resolve();
  };
  return {
    timers: {
      now: () => now,
      setTimeout(fn, ms) {
        const id = nextId++;
        tasks.set(id, { fn, at: now + Math.max(0, ms) });
        return id;
      },
      clearTimeout(id) {
        tasks.delete(id);
      },
    },
    async advance(ms) {
      const target = now + ms;
      for (;;) {
        let earliest = null;
        for (const [id, task] of tasks)
          if (task.at <= target && (!earliest || task.at < earliest.at))
            earliest = { id, ...task };
        if (!earliest) break;
        now = earliest.at;
        tasks.delete(earliest.id);
        earliest.fn();
        await flush();
      }
      now = target;
      await flush();
    },
  };
}

/** A fresh session's layers: every Smart Layers candidate off, none read yet. */
function freshManager() {
  const rows = new Map();
  for (const id of Object.keys(LAYER_POLICY))
    rows.set(id, {
      id,
      enabled: false,
      lifecycleState: 'idle',
      showInTogglePanel: id !== 'military',
      stats: {},
    });
  const calls = [];
  const listeners = new Set();
  const requests = new Set();
  return {
    calls,
    manager: {
      layers: new Map([['cctv', { module: { hasCamerasNear: () => null } }]]),
      getAll: () => [...rows.values()].map((row) => ({ ...row })),
      isEnabled: (id) => Boolean(rows.get(id)?.enabled),
      subscribeVisibilityRequests(fn) {
        requests.add(fn);
        return () => requests.delete(fn);
      },
      subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      async setEnabled(id, next, { origin = 'user' } = {}) {
        calls.push({ id, enabled: next, origin });
        for (const fn of [...requests])
          fn({
            type: 'visibility-requested',
            layerId: id,
            enabled: next,
            origin,
          });
        const row = rows.get(id);
        if (row) {
          row.enabled = Boolean(next);
          row.stats = { lastUpdate: 1 };
        }
        for (const fn of [...listeners])
          fn({
            type: 'visibility',
            layerId: id,
            enabled: Boolean(next),
            origin,
          });
        return true;
      },
    },
  };
}

/** The application's controller at the start view, its welcome showing. */
function startSession(storage, { defaultEnabled = false } = {}) {
  const { timers, advance } = fakeTimers();
  const { manager, calls } = freshManager();
  const camera = {
    flying: false,
    pose: () => ({
      lat: SWEDISH_START_VIEW.lat,
      lon: SWEDISH_START_VIEW.lon,
      height: SWEDISH_START_VIEW.height,
    }),
    viewRectangle: () => null,
    on: () => () => {},
  };
  let welcome = true;
  const controller = createSmartLayersController({
    manager,
    camera,
    timers,
    storage,
    paused: () => welcome,
    startLayerIds: [],
    hasShareState: () => false,
    profile: () => 'desktop',
    // As src/app/tools.js creates it.
    defaultEnabled,
  });
  const closeWelcome = async () => {
    welcome = false;
    controller.syncPause();
    await advance(SETTLE_MS + LONG_DWELL_MS + 1000);
  };
  return { controller, calls, advance, closeWelcome };
}

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    map,
  };
}

test('a fresh session turns no layer on by Smart Layers when the welcome closes, and its switch reads off', async () => {
  const storage = memoryStorage();
  const { controller, calls, advance, closeWelcome } = startSession(storage);
  try {
    await advance(SETTLE_MS + LONG_DWELL_MS);
    await closeWelcome();
    assert.deepEqual(calls, [], 'no layer was switched by Smart Layers');
    const state = controller.getState();
    assert.equal(state.enabled, false, 'the switch reads off');
    assert.deepEqual(state.autoActiveIds, []);
    assert.equal(storage.map.has(SMART_LAYERS_STORAGE_KEY), false);
  } finally {
    controller.destroy();
  }
  // The same session with upstream's default turns layers on by itself.
  const upstream = startSession(memoryStorage(), { defaultEnabled: true });
  try {
    await upstream.closeWelcome();
    assert.ok(
      upstream.calls.some((call) => call.origin === 'smart'),
      'upstream’s default would have turned layers on here',
    );
  } finally {
    upstream.controller.destroy();
  }
});

test('turning the switch on hands layers to Smart Layers, and the next session starts with it on', async () => {
  const storage = memoryStorage();
  const first = startSession(storage);
  try {
    await first.closeWelcome();
    first.controller.setEnabled(true);
    await first.advance(SETTLE_MS + LONG_DWELL_MS + 1000);
    assert.equal(first.controller.getState().enabled, true);
    assert.equal(storage.map.get(SMART_LAYERS_STORAGE_KEY), '1');
    const smart = first.calls.filter((call) => call.origin === 'smart');
    assert.ok(smart.length > 0, 'Smart Layers turned layers on');
    assert.ok(smart.every((call) => call.enabled === true));
  } finally {
    first.controller.destroy();
  }
  const next = startSession(storage);
  try {
    assert.equal(next.controller.getState().enabled, true, 'kept on');
  } finally {
    next.controller.destroy();
  }
});

test('the stored choice decides; without one the application default does', () => {
  for (const [stored, expected] of [
    [null, false],
    ['1', true],
    ['0', false],
    ['yes', false],
  ]) {
    const storage = memoryStorage(
      stored === null ? {} : { [SMART_LAYERS_STORAGE_KEY]: stored },
    );
    assert.equal(
      readSmartLayersEnabled(storage, { fallback: false }),
      expected,
      String(stored),
    );
  }
  const blocked = {
    getItem() {
      throw new Error('blocked');
    },
  };
  assert.equal(readSmartLayersEnabled(blocked, { fallback: false }), false);
  assert.equal(readSmartLayersEnabled(null, { fallback: false }), false);
  // Upstream's default stands for a host that does not ask.
  assert.equal(readSmartLayersEnabled(memoryStorage()), true);
});

test('the application creates Smart Layers off until its switch is turned on', () => {
  const source = readFileSync(
    new URL('../app/tools.js', import.meta.url),
    'utf8',
  );
  const call = source.slice(
    source.indexOf('createSmartLayersController({'),
    source.indexOf('});', source.indexOf('createSmartLayersController({')),
  );
  assert.match(call, /\bdefaultEnabled: false,/);
});

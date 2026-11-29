// createApplicationControls hands the host's entity lookup through the
// shell to the search box.
import '../testSupport/registerDom.mjs';
import '../testSupport/stubMgrs.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApplication } from 'gods-eye-view/application';
import { bindRenderer } from '../render/rendererOf.js';
import { fakeInput } from '../input/testDoubles.mjs';
import { fakeCameraPort } from '../testSupport/fakeCameraPort.mjs';
import { ShareLinkManager } from '../sharelink.js';
import { LocationSearch } from './location.js';
import { useOmnibarStore } from './stores/omnibar.js';
import { applicationPinia } from './vueRuntime.js';

async function shell(t, options) {
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 503 }),
  );
  document.body.replaceChildren();
  const viewer = { scene: {} };
  const input = fakeInput(viewer);
  const noop = () => {};
  const { port } = fakeCameraPort({ pose: { height: 20_000_000 } });
  const unbind = bindRenderer(viewer, {
    camera: { ...port, setView: noop, cancelFlight: noop, flyToBounds: noop },
    frame: { on: () => noop, requestRender: noop },
    globe: { weather: {} },
  });
  const services = {
    ShareLinkManager,
    LocationSearch,
    interruptCameraMotion: noop,
    CITY_POIS: {},
    flightsLayer: {},
    militaryFlightsLayer: {},
    satellitesLayer: {},
    cctvLayer: {},
    radioLayer: { endTuning: noop },
    IntelHUD: class {
      getVariant() {
        return 'tactical';
      }
      setVariant() {}
      setMode() {}
      attachDataManager() {}
      destroy() {}
    },
    CelestialRing: class {
      setEnabled() {}
      destroy() {}
    },
    OrbitController: class {
      stop() {}
    },
    initWorldOverlay: noop,
    subscribeWorldOverlayActions: () => noop,
    initDetection: noop,
    initTrackedReadout: noop,
    setDetectionStyle: noop,
    setDetectionTuning: noop,
    setDetectionModeByLabel: noop,
    setKeyholeFadeTuning: noop,
    getKeyholeFadeTuning: () => ({}),
    getDetectionTuning: () => ({ allocationStrategy: 'ELASTIC' }),
    getDetectionMode: () => 'OFF',
    isScopeMaskEnabled: () => false,
    isCelestialRingStyleSupported: () => false,
    getScopeMaskFeather: () => 0,
    getScopeTerminusOverride: () => null,
    governorRequestRender: noop,
    holdContinuousRender: noop,
    releaseContinuousRender: noop,
    destroyTrackedReadout: noop,
    destroyDetection: noop,
    destroyWorldOverlay: noop,
  };
  const app = createApplication({
    createScene: () => ({
      viewer,
      operations: { surface: { controlServices: {} }, requests: {} },
    }),
    // The real hand-off: createApplicationControls builds the shell.
    createControls: async ({ scene, defer }) => {
      const { createApplicationControls } =
        await import('gods-eye-view/application/controls');
      return createApplicationControls({
        scene,
        defer,
        services,
        catalog: {
          get: (id) =>
            id === 'wildlife-sightings'
              ? { subscribeSelection: () => noop }
              : { id, endTuning: noop },
        },
        loaderStatus: document.createElement('span'),
        ...options,
      });
    },
    createData: noop,
    createTools: noop,
  });
  t.after(async () => {
    try {
      await app.destroy();
    } finally {
      unbind();
      input.destroy();
    }
  });
  await app.start();
  return useOmnibarStore(applicationPinia()).controls;
}

test("the shell gives the search box the host's entity lookup", async (t) => {
  const asked = [];
  const lookup = async (request) => {
    asked.push(request);
    return [{ kind: 'vessel', id: '353136000', lat: 1, lon: 2 }];
  };
  const controls = await shell(t, { entityLookup: lookup });
  const signal = new AbortController().signal;
  const answer = await controls.lookupEntities({ text: 'Ever Given', signal });
  assert.deepEqual(asked, [{ text: 'Ever Given', signal }]);
  assert.equal(answer[0].id, '353136000');
  assert.equal(typeof controls.findLookedUp, 'function');
});

test('without a lookup the search box has none', async (t) => {
  const controls = await shell(t, {});
  assert.equal(controls.lookupEntities, null);
});

// Swedish fork: the host's own rows (the `hostRows` option) reach the search
// box through the shell, each given what a user's click on a layer does.
test("the shell gives the search box the host's own rows, with a user's layer actions", async (t) => {
  const { StyleManager } = await import('./applicationShell.js');
  let built = null;
  class Shell extends StyleManager {
    constructor(...args) {
      super(...args);
      built = this;
    }
  }
  const asked = [];
  const offered = [{ id: 'a', label: 'A' }];
  const hostRows = {
    rows(text, actions) {
      asked.push({ text, actions });
      return offered;
    },
    async run(row, actions) {
      asked.push({ row, actions });
      return true;
    },
  };
  const controls = await shell(t, { hostRows, Controls: Shell });
  assert.ok(built, 'the shell was built through the given Controls');
  const calls = [];
  const manager = {
    isEnabled: (id) => id === 'flights',
    async setEnabled(...args) {
      calls.push(['setEnabled', ...args]);
      return true;
    },
    setLayerParams(...args) {
      calls.push(['setLayerParams', ...args]);
      return true;
    },
  };
  const original = built._dataManager;
  built._dataManager = manager;
  try {
    assert.equal(controls.hostRows.rows('SAS'), offered);
    const [{ text, actions }] = asked;
    assert.equal(text, 'SAS');
    assert.equal(actions.isLayerOn('flights'), true);
    assert.equal(actions.isLayerOn('rail'), false);
    await actions.setLayer('flights', true);
    assert.equal(
      actions.setLayerParams('flights', { airlines: 'SAS-SZS-SVS' }),
      true,
    );
    assert.deepEqual(calls, [
      ['setEnabled', 'flights', true, { origin: 'user' }],
      [
        'setLayerParams',
        'flights',
        { airlines: 'SAS-SZS-SVS' },
        { origin: 'user' },
      ],
    ]);
    // A refused parameter reads as false.
    manager.setLayerParams = () => false;
    assert.equal(actions.setLayerParams('flights', { airlines: null }), false);
    // `run` gets the row as given, the same actions and the field's signal.
    const row = { id: 'a', label: 'A' };
    const signal = new AbortController().signal;
    assert.equal(await controls.hostRows.run(row, { signal }), true);
    const ran = asked.at(-1);
    assert.equal(ran.row, row);
    assert.equal(ran.actions.signal, signal);
    for (const name of ['isLayerOn', 'setLayer', 'setLayerParams'])
      assert.equal(ran.actions[name], actions[name], name);
  } finally {
    built._dataManager = original;
  }
  // Without a data manager nothing is on and nothing is set.
  const { actions } = asked[0];
  assert.equal(actions.isLayerOn('flights'), false);
  assert.equal(actions.setLayerParams('flights', { airlines: null }), false);
});

test('half a host rows provider is none', async (t) => {
  const controls = await shell(t, { hostRows: { rows: () => [] } });
  assert.equal(controls.hostRows, null);
});

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import '../testSupport/stubMgrs.mjs';
import { installVueDom } from '../testSupport/vueDom.mjs';
import { bindFakeCesiumCamera } from '../testSupport/fakeCameraPort.mjs';

const { createApplicationControls } = await import('./controls.js');

let uninstallDom;
before(() => {
  uninstallDom = installVueDom();
});
after(() => uninstallDom());

test('the application controls start and stop with the host weather service', () => {
  let shellServices;
  const weather = {
    getConditions(lat, lon) {
      assert.equal(this, weather);
      return { lat, lon };
    },
  };
  class Controls {
    constructor(_viewer, { services }) {
      shellServices = services;
    }
    hasShareState = true;
    orbitController = { stop() {} };
    hud = { destroy() {} };
    dispose() {}
  }
  const cleanups = [];
  createApplicationControls({
    scene: {
      viewer: bindFakeCesiumCamera({
        isDestroyed: () => false,
        camera: { setView() {} },
      }),
      mapStackController: {},
      operations: {
        surface: { controlServices: {} },
        searchAndFlyTo() {},
        requests: { regional: {}, weather },
      },
    },
    loaderStatus: {},
    Controls,
    catalog: { get: (id) => ({ id }) },
    defer: (cleanup) => cleanups.push(cleanup),
  });
  for (const cleanup of cleanups.reverse()) cleanup();
  assert.deepEqual(shellServices.fetchSpotWeather(48.5, -123.1), {
    lat: 48.5,
    lon: -123.1,
  });
});

test("the host's entity lookup reaches the shell beside its place search", () => {
  let options;
  class Controls {
    constructor(_viewer, given) {
      options = given;
    }
    hasShareState = true;
    orbitController = { stop() {} };
    hud = { destroy() {} };
    dispose() {}
  }
  const entityLookup = async () => [];
  const placeSearch = { geocode: async () => null };
  const cleanups = [];
  createApplicationControls({
    scene: {
      viewer: bindFakeCesiumCamera({
        isDestroyed: () => false,
        camera: { setView() {} },
      }),
      mapStackController: {},
      operations: {
        surface: { controlServices: {} },
        searchAndFlyTo() {},
        requests: { regional: {}, weather: {} },
      },
    },
    loaderStatus: {},
    Controls,
    catalog: { get: (id) => ({ id }) },
    placeSearch,
    entityLookup,
    defer: (cleanup) => cleanups.push(cleanup),
  });
  for (const cleanup of cleanups.reverse()) cleanup();
  assert.equal(options.entityLookup, entityLookup);
  assert.equal(options.placeSearch, placeSearch);
});

// Swedish fork: the host's own rows in the search box reach the shell beside
// its entity lookup, and none are given unless the host gives them.
test("the host's own rows reach the shell beside its entity lookup", () => {
  const optionsOf = (given) => {
    let options;
    class Controls {
      constructor(_viewer, settings) {
        options = settings;
      }
      hasShareState = true;
      orbitController = { stop() {} };
      hud = { destroy() {} };
      dispose() {}
    }
    const cleanups = [];
    createApplicationControls({
      scene: {
        viewer: bindFakeCesiumCamera({
          isDestroyed: () => false,
          camera: { setView() {} },
        }),
        mapStackController: {},
        operations: {
          surface: { controlServices: {} },
          searchAndFlyTo() {},
          requests: { regional: {}, weather: {} },
        },
      },
      loaderStatus: {},
      Controls,
      catalog: { get: (id) => ({ id }) },
      defer: (cleanup) => cleanups.push(cleanup),
      ...given,
    });
    for (const cleanup of cleanups.reverse()) cleanup();
    return options;
  };
  const hostRows = { rows: () => [], run: async () => true };
  const entityLookup = async () => [];
  const options = optionsOf({ hostRows, entityLookup });
  assert.equal(options.hostRows, hostRows);
  assert.equal(options.entityLookup, entityLookup);
  assert.equal(optionsOf({}).hostRows, null);
});

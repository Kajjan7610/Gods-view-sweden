// Swedish fork: the Live Flights, Military Flights and Local ADS-B layers
// fetch the fleet models (the whole set: its catalog, types and every GLB)
// only once an aircraft could be drawn as one, under the DISPLAY 3D toggle
// and within the models' keep distance (with true-size handoffs, where its
// model could be pre-warmed), or once the aircraft followed could be, never
// when the layer is turned on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCivilFlightLayer } from './index.js';
import { createMilitaryFlightLayer } from '../military/index.js';
import { createLocalAdsbModels } from '../localAdsb/models.js';
import { MODEL_KEEP_M } from './policy.js';
import {
  fleetModelSet,
  fleetModelSetLoading,
  resetFleetModelSet,
} from '../../data/fleetModels.js';
import * as aircraftPresentation from '../../data/tr3bRegistry.js';
import { createGroundFloor } from '../../services/groundFloor.js';
import { fetchPublicFile } from '../../testSupport/fleetGlb.mjs';
import { bindFakeDraw } from '../../testSupport/fakeDrawPort.mjs';
import { eastNorthUp } from '../../geo/frames.js';
import { fromDegrees } from '../../geo/ellipsoid.js';
import { scale } from '../../geo/vector.js';

const noop = () => {};
/** Over Arlanda. */
const SKY = Object.freeze({ lat: 59.65, lon: 17.92 });
const ENU = eastNorthUp(fromDegrees(SKY.lon, SKY.lat, 0));
/** The aircraft's altitude: the camera stands `eye.height - ALT_M` above it. */
const ALT_M = 1_000;

/** Any property is a no-op function unless given. */
function stub(overrides = {}) {
  return new Proxy(overrides, {
    get: (target, key) => (key in target ? target[key] : noop),
  });
}

/** One airborne aircraft standing still at SKY, as a snapshot row. */
function snapshotOf(id, fields) {
  return {
    observedAtMs: Date.now(),
    complete: true,
    records: [
      {
        id,
        reference: id,
        latitude: SKY.lat,
        longitude: SKY.lon,
        callsign: 'SAS1415',
        baroAltitudeM: ALT_M,
        onGround: false,
        speedMps: 0,
        courseDeg: 90,
        positionTimeMs: Date.now() - 5_000,
        ...fields,
      },
    ],
  };
}

/**
 * A Live Flights layer (or Military Flights, `military`) on fake renderer
 * ports, turned on and polled once: its feed answers one airliner at SKY
 * (`fields` add to its row), the camera `eye.height` metres up, straight
 * above it, the DISPLAY 3D toggle on as it starts (`models3d()` sets it as
 * the rail does). Every fetch is served from public/ (503 while `network.up`
 * is false) and listed in `requests`; no fleet set is loaded at the start.
 * `trueSize` gives a renderer with true-size handoffs and a 1300 px tall
 * view.
 */
async function aircraftBelow(
  t,
  { height, military = false, trueSize = false, fields = {} },
) {
  let clock = 1_000_000;
  t.mock.method(console, 'log', noop);
  t.mock.method(console, 'info', noop);
  resetFleetModelSet();
  const requests = [];
  const network = { up: true };
  const page = {
    fetch: globalThis.fetch,
    document: globalThis.document,
    window: globalThis.window,
  };
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    return network.up ? fetchPublicFile(url) : { ok: false, status: 503 };
  };
  globalThis.document = Object.assign(new EventTarget(), {
    body: { classList: { contains: () => false } },
    getElementById: () => null,
  });
  globalThis.window = new EventTarget();
  const id = military ? 'ae1234' : '4ac9e1';
  const services = stub({
    picking: stub(),
    sprites: stub({ spriteDrawOrder: () => 0 }),
    trails: stub(),
    aircraftPresentation,
    camera: stub(),
    militaryRegistry: stub({
      isMilitaryIcao: () => military,
      isMilitaryLayerActive: () => false,
      onMilitaryLayerActiveChange: () => noop,
    }),
    labels: stub(),
    // The ground under it is never known here: no height is asked for.
    groundFloor: createGroundFloor({
      terrain: {
        cachedRealEllipsoidalGround: () => null,
        resolveEllipsoidalGround: async () => [],
      },
    }),
    meshFloor: stub(),
    geoid: { ensureGeoidReady: async () => {}, geoidHeight: () => 0 },
    focus: stub({
      focusNowMs: () => clock,
      getFocusTarget: () => null,
      focusPassIsNeeded: () => false,
    }),
    readout: stub(),
    context: stub(),
    render: stub(),
    groundSnap: { createGroundSnap: () => stub({ heightFor: () => null }) },
    recession: stub(),
    placement: null,
  });
  const create = military ? createMilitaryFlightLayer : createCivilFlightLayer;
  const layer = create({
    source: {
      label: 'Fixture aircraft',
      getSnapshot: async () => snapshotOf(id, fields),
    },
    services,
    resolveAsset: (url) => url,
  });
  const eye = { height };
  const frames = { preRender: new Set(), preUpdate: new Set() };
  const stock = () => ({ enabled: true, suppress: () => () => {} });
  const viewer = trueSize
    ? { canvas: { clientWidth: 1300, clientHeight: 1300 } }
    : {};
  const { draw, unbind } = bindFakeDraw(viewer, {
    ...(trueSize ? { capabilities: new Set(['iconTrueSize']) } : {}),
    camera: {
      pose: () => ({
        lon: SKY.lon,
        lat: SKY.lat,
        height: eye.height,
        heading: 0,
        pitch: -Math.PI / 2,
        roll: 0,
        position: fromDegrees(SKY.lon, SKY.lat, eye.height),
        direction: scale(ENU.z, -1),
        up: ENU.y,
        right: ENU.x,
        fovy: Math.PI / 3,
        aspectRatio: 1,
        near: 1,
        far: 5e8,
      }),
      viewRectangle: () => null,
      on: () => noop,
      // Following an aircraft: the camera stays where the test puts it.
      cancelFlight: noop,
      follow: noop,
    },
    frame: {
      on(phase, cb) {
        frames[phase]?.add(cb);
        return () => frames[phase]?.delete(cb);
      },
      requestRender: noop,
    },
    input: {
      on: () => noop,
      isPointerFree: () => true,
      suspendCameraControls: () => noop,
      behaviours: { select: stock(), dblclickFollow: stock() },
    },
  });
  t.after(() => {
    layer.destroy(viewer);
    unbind();
    for (const [name, value] of Object.entries(page)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
    resetFleetModelSet();
  });
  // The icons, the model sets, the passes before each frame.
  layer.init(viewer);
  layer.enable(viewer);
  // Its first poll brings the aircraft.
  await layer.update(viewer);
  assert.ok(layer.testing._iconForTest(id), 'the aircraft is drawn');
  const frame = () => {
    clock += 100;
    for (const cb of [...frames.preUpdate]) cb();
    for (const cb of [...frames.preRender]) cb();
  };
  const fleetSet = () =>
    draw.find(`${military ? 'military' : 'flights'}-models:`);
  return {
    id,
    layer,
    viewer,
    eye,
    network,
    requests,
    /** How many times `file` (catalog.json, a GLB) was fetched. */
    fetched: (file) =>
      requests.filter((url) => url.endsWith(`/models/fleet/${file}`)).length,
    /** The DISPLAY rail's 3D toggle, as it tells the layer. */
    models3d: (on) =>
      layer.setParams({ models3d: on, models3dMode: 'proximity' }),
    /** Every fleet model the layer has written, loaded. */
    ready() {
      const models = fleetSet();
      for (const key of [...models.items.keys()])
        draw.ready(models.spec.id, key);
    },
    /** Whether the aircraft is drawn as its model, its icon handed over. */
    drawnAsModel: () =>
      fleetSet()?.items.get(id)?.show === true &&
      layer.testing._iconForTest(id)?.shown === false,
    /** One frame, 100 ms after the last. */
    frame,
    /** `seconds` of frames, ten a second. */
    run(seconds) {
      for (let i = 0; i < seconds * 10; i += 1) frame();
    },
  };
}

test('Live Flights fetches no fleet model while no aircraft is near enough to draw as one', async (t) => {
  const app = await aircraftBelow(t, { height: 600_000 });
  app.run(5);
  assert.deepEqual(app.requests, [], 'turned on, 600 km up: nothing fetched');
  app.eye.height = ALT_M + 4_500;
  app.run(5);
  assert.deepEqual(
    app.requests,
    [],
    '4.5 km, past the 3.6 km keep distance and its margin: nothing',
  );
  app.models3d(false);
  app.eye.height = ALT_M + 800;
  app.run(5);
  assert.deepEqual(app.requests, [], '3D off: nothing');
  assert.equal(fleetModelSetLoading(), null, 'no load was started');
});

test('an aircraft is looked for with a margin: 4 km is near enough to ask', async (t) => {
  // 1.2 × the 3.6 km keep distance: the set is in by the time it is nearer.
  const app = await aircraftBelow(t, { height: ALT_M + 4_000 });
  app.run(1);
  assert.equal(app.fetched('catalog.json'), 1);
});

test('an aircraft within the keep distance loads the fleet set once, and its model then draws', async (t) => {
  const app = await aircraftBelow(t, { height: 600_000 });
  app.run(2);
  app.eye.height = ALT_M + 800;
  app.run(1);
  assert.equal(app.fetched('catalog.json'), 1, 'the set is asked for');
  app.run(5);
  assert.equal(app.fetched('catalog.json'), 1, 'and only once');
  await fleetModelSetLoading();
  const count = Object.keys(fleetModelSet().catalog).length;
  assert.equal(
    app.requests.length,
    count + 2,
    'its catalog, its types and every model, each once',
  );
  app.run(1);
  app.ready();
  app.run(1);
  assert.equal(app.drawnAsModel(), true, 'drawn as its model');
  app.run(5);
  assert.equal(app.requests.length, count + 2, 'nothing fetched again');
});

// With true-size handoffs an aircraft takes its model by its size on screen,
// so the set is asked for as far out as its icon could be pre-warmed: a jumbo
// (an 80 m icon) about 9 km away in a 1300 px view with a 60° field of view.
test('with true-size handoffs a jumbo asks for the set from where its model could be pre-warmed', async (t) => {
  const app = await aircraftBelow(t, {
    height: ALT_M + 8_000,
    trueSize: true,
    fields: { typeCode: 'B744' },
  });
  app.run(1);
  assert.equal(app.fetched('catalog.json'), 1, 'a Boeing 747 8 km away');
});

test('with true-size handoffs a jumbo past its pre-warm range asks for nothing', async (t) => {
  const app = await aircraftBelow(t, {
    height: ALT_M + 10_000,
    trueSize: true,
    fields: { typeCode: 'B744' },
  });
  app.run(2);
  assert.deepEqual(app.requests, [], '10 km away: nothing');
});

test('the aircraft followed asks for the set where its model is pre-warmed, at any height', async (t) => {
  // Above the models' ceiling no aircraft could be drawn as its model; the
  // one followed is pre-warmed all the same (true-size handoffs), and so is
  // the set it is drawn from.
  const app = await aircraftBelow(t, { height: 600_000, trueSize: true });
  app.run(2);
  assert.deepEqual(app.requests, [], 'nothing until one is followed');
  assert.equal(app.layer.trackById(app.id), true);
  app.run(1);
  assert.equal(app.fetched('catalog.json'), 1, 'the followed aircraft asks');
  app.run(5);
  assert.equal(app.fetched('catalog.json'), 1, 'once');
  await fleetModelSetLoading();
});

test('a load that fails is not asked again every frame, only when Live Flights is next turned on', async (t) => {
  const app = await aircraftBelow(t, { height: ALT_M + 800 });
  app.network.up = false;
  app.run(1);
  assert.equal(app.fetched('catalog.json'), 1);
  await assert.rejects(fleetModelSetLoading());
  app.run(5);
  assert.equal(app.fetched('catalog.json'), 1, 'not again while it stays on');
  app.network.up = true;
  app.layer.disable(app.viewer);
  app.layer.enable(app.viewer);
  await app.layer.update(app.viewer);
  app.run(1);
  assert.equal(
    app.fetched('catalog.json'),
    2,
    'turned on again: asked once more',
  );
  await fleetModelSetLoading();
  app.run(1);
  app.ready();
  app.run(1);
  assert.equal(app.drawnAsModel(), true, 'drawn as its model');
});

test('Live Flights turned off before the set is asked for leaves nothing to fetch it', async (t) => {
  const app = await aircraftBelow(t, { height: 600_000 });
  app.run(2);
  app.layer.disable(app.viewer);
  app.eye.height = ALT_M + 800;
  app.run(5);
  assert.deepEqual(app.requests, []);
  assert.equal(fleetModelSetLoading(), null);
});

test('Military Flights fetches no fleet model when turned on, only once an aircraft is near', async (t) => {
  const app = await aircraftBelow(t, { height: 600_000, military: true });
  app.run(5);
  assert.deepEqual(app.requests, [], 'turned on, 600 km up: nothing fetched');
  app.eye.height = ALT_M + 800;
  app.run(1);
  assert.equal(app.fetched('catalog.json'), 1, 'near: the set is asked for');
  app.run(5);
  assert.equal(app.fetched('catalog.json'), 1, 'and only once');
  await fleetModelSetLoading();
  app.run(1);
  app.ready();
  app.run(1);
  assert.equal(app.drawnAsModel(), true, 'drawn as its model');
});

/**
 * Local ADS-B's models over a fake draw port, the camera `eye.height`
 * metres straight above an aircraft at SKY, with every fetch listed in
 * `requests` (none answered: nothing is to be fetched here).
 */
function localAdsbBelow(t, { height }) {
  resetFleetModelSet();
  const requests = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    return { ok: false, status: 503 };
  };
  t.mock.method(console, 'info', noop);
  const eye = { height };
  const viewer = {};
  const { draw, unbind } = bindFakeDraw(viewer);
  const models = createLocalAdsbModels({
    viewer,
    draw,
    camera: {
      pose: () => ({
        height: eye.height,
        position: fromDegrees(SKY.lon, SKY.lat, eye.height),
        direction: scale(ENU.z, -1),
        up: ENU.y,
        right: ENU.x,
        fovy: Math.PI / 3,
        aspectRatio: 1,
      }),
    },
    setId: 'local-adsb:1:models',
    resolveAsset: (url) => url,
  });
  t.after(async () => {
    models.destroy();
    unbind();
    // A load asked for here fails: let it settle before the next test.
    await fleetModelSetLoading()?.catch(noop);
    globalThis.fetch = realFetch;
    resetFleetModelSet();
  });
  const markers = new Map([
    [
      'local-adsb:4ac9e1',
      {
        position: fromDegrees(SKY.lon, SKY.lat, ALT_M),
        courseDeg: 90,
        onGround: false,
        record: { callsign: 'SAS1415' },
      },
    ],
  ]);
  let clock = 0;
  return {
    models,
    eye,
    /** How many times the fleet catalog was asked for. */
    asked: () =>
      requests.filter((url) => url.endsWith('/models/fleet/catalog.json'))
        .length,
    /** `seconds` of frames, ten a second, under the 3D toggle `models3d`. */
    run(seconds, models3d = true) {
      for (let i = 0; i < seconds * 10; i += 1) {
        clock += 100;
        models.frame(markers, { models3d, models3dMode: 'proximity' }, clock);
      }
    },
  };
}

test('Local ADS-B asks for the fleet set only once an aircraft is near, and again once turned on', async (t) => {
  const app = localAdsbBelow(t, { height: 600_000 });
  app.run(2);
  assert.equal(app.asked(), 0, 'created, 600 km up: nothing fetched');
  app.eye.height = ALT_M + MODEL_KEEP_M * 1.2 + 300;
  app.run(2);
  assert.equal(app.asked(), 0, 'past the keep distance and its margin');
  // 4 km: past the 3.6 km keep distance, within its margin.
  app.eye.height = ALT_M + 4_000;
  app.run(2, false);
  assert.equal(app.asked(), 0, '3D off: nothing');
  app.run(1);
  assert.equal(app.asked(), 1, '3D on, 4 km: the set is asked for');
  await assert.rejects(fleetModelSetLoading());
  app.run(5);
  assert.equal(app.asked(), 1, 'a failed load is not asked again while on');
  // Turned off and on again (the layer drops its models as it is turned off).
  app.models.clear();
  app.run(1);
  assert.equal(app.asked(), 2, 'asked once more');
});

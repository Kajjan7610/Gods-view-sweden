import assert from 'node:assert/strict';
import test from 'node:test';
import * as Cesium from 'cesium';
import { setLocale } from '../../i18n/index.js';
import { clearGroundHeightStore } from '../groundHeights.js';
import { POWER_GRID_OVERLAY_SOURCE_ID, createPowerGridLayer } from './index.js';

const LABEL_SOURCE_ID = 'power-grid-labels';
const UPDATED = Date.parse('2026-11-10T10:15:00Z');
const QUARTER_MS = 15 * 60_000;

const STOCKHOLM = [18.07, 59.33];
const LINKS = [
  {
    id: 'DE_SE4',
    from: 'DE',
    to: 'SE4',
    fromPoint: [12.1, 54.1],
    toPoint: [13.0, 55.6],
    mw: 188,
    kind: 'import',
  },
  {
    id: 'FI_SE3',
    from: 'SE3',
    to: 'FI',
    fromPoint: STOCKHOLM,
    toPoint: [21.51, 61.13],
    mw: 387,
    kind: 'export',
  },
  {
    id: 'SE2_SE3',
    from: 'SE2',
    to: 'SE3',
    fromPoint: [17.3, 62.39],
    toPoint: STOCKHOLM,
    mw: 5699,
    kind: 'internal',
  },
];

/** An answer as the source gives it; `extra` replaces whole fields. */
const snapshot = (extra = {}) => ({
  links: LINKS,
  areas: [
    { id: 'SE3', import: 5699, export: 387 },
    { id: 'SE4', import: 188, export: 0 },
  ],
  production: { at: UPDATED, total: 17468, consumption: 17888, wind: 9637 },
  updated: UPDATED,
  stale: false,
  fetchedAt: UPDATED,
  ...extra,
});
const withMw = (id, mw) =>
  LINKS.map((link) => (link.id === id ? { ...link, mw } : link));

/** A camera, as far as the layer looks at one, that a test can point. */
function fakeCamera() {
  const camera = {
    changed: new Cesium.Event(),
    moveEnd: new Cesium.Event(),
    positionWC: new Cesium.Cartesian3(),
    directionWC: new Cesium.Cartesian3(),
    upWC: new Cesium.Cartesian3(),
    frustum: new Cesium.PerspectiveFrustum({
      fov: Math.PI / 3,
      aspectRatio: 1.5,
      near: 1,
      far: 5e7,
    }),
    /** 3,000 km above a place, looking down at it, or up and away from it. */
    hover(lon, lat, { away = false } = {}) {
      Cesium.Cartesian3.fromDegrees(
        lon,
        lat,
        3_000_000,
        undefined,
        camera.positionWC,
      );
      Cesium.Cartesian3.normalize(camera.positionWC, camera.directionWC);
      if (!away)
        Cesium.Cartesian3.negate(camera.directionWC, camera.directionWC);
      const right = Cesium.Cartesian3.cross(
        camera.directionWC,
        Cesium.Cartesian3.UNIT_Z,
        new Cesium.Cartesian3(),
      );
      Cesium.Cartesian3.normalize(right, right);
      Cesium.Cartesian3.cross(right, camera.directionWC, camera.upWC);
    },
    overSweden: () => camera.hover(16, 61),
    farSide: () => camera.hover(-164, -61),
    lookAway: () => camera.hover(16, 61, { away: true }),
  };
  camera.overSweden();
  return camera;
}

/** A viewer, as far as the layer looks at one; it counts the entities added. */
function fakeViewer({ camera = null } = {}) {
  const sources = [];
  const viewer = {
    sources,
    adds: 0,
    picked: undefined,
    dataSources: {
      add(source) {
        const add = source.entities.add.bind(source.entities);
        source.entities.add = (entity) => {
          viewer.adds += 1;
          return add(entity);
        };
        sources.push(source);
      },
      remove: (source) => sources.splice(sources.indexOf(source), 1),
    },
    scene: {
      mode: Cesium.SceneMode.SCENE3D,
      pick: () => viewer.picked,
      requestRender() {},
    },
  };
  if (camera) viewer.camera = camera;
  return viewer;
}

/**
 * The layer with a card host, a click handler and a frame counter; `panel`
 * is the panels' handle the manager passes at init.
 */
function harness(t, source, { camera = null, panel = null, ...options } = {}) {
  const viewer = fakeViewer({ camera });
  const state = {
    cards: [],
    cardPublishes: 0,
    labels: [],
    labelPublishes: 0,
    cardHit: null,
    click: null,
    frames: 0,
  };
  const layer = createPowerGridLayer({
    source,
    overlayHost: {
      setEntries(sourceId, entries) {
        if (sourceId === POWER_GRID_OVERLAY_SOURCE_ID) {
          state.cards = entries;
          state.cardPublishes += 1;
        } else {
          assert.equal(sourceId, LABEL_SOURCE_ID);
          state.labels = entries;
          state.labelPublishes += 1;
        }
      },
      clearSource(sourceId) {
        if (sourceId === POWER_GRID_OVERLAY_SOURCE_ID) state.cards = [];
        else state.labels = [];
      },
      setVisible() {},
      hitTest: () => state.cardHit,
    },
    screenSpaceEventHandlerFactory: () => ({
      setInputAction: (callback) => (state.click = callback),
      destroy: () => (state.click = null),
    }),
    picking: {
      resolvePickId: (picked) => picked?.id ?? null,
      isOwnedByOtherLayer: () => false,
    },
    requestRender: () => (state.frames += 1),
    ...options,
  });
  layer.init(viewer, { panel });
  // A failed assertion must not leave the ticker running.
  t.after(() => layer.destroy(viewer));
  const entities = () => viewer.sources[0].entities.values;
  const dot = (zone) =>
    entities().find((entity) => entity.id.startsWith(`se-kraftnat:${zone}:`));
  return { layer, viewer, state, entities, dot };
}

const CLICK = { position: { x: 10, y: 20 } };
const flowLabels = (state) =>
  state.labels
    .filter((entry) => entry.id.startsWith('power-grid-flow:'))
    .map((entry) => entry.id.slice('power-grid-flow:'.length))
    .sort();
const activeChip = (layer) =>
  layer.getRowControls().chips.find((chip) => chip.active)?.id;
const mockClock = (t) =>
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: UPDATED });

test('a click on a zone shows its card, and a click on the card keeps it', async (t) => {
  const { layer, viewer, state, dot } = harness(t, {
    getSnapshot: async () => snapshot(),
  });
  layer.enable();
  assert.equal(await layer.update(), true);

  viewer.picked = { id: dot('SE3').id };
  state.click(CLICK);
  assert.equal(state.cards.length, 1);
  const [card] = state.cards;
  assert.equal(card.id, 'power-grid-card:SE3');
  assert.equal(card.interactive, true);
  assert.equal(card.activate, undefined, 'no page to open');
  assert.equal(card.accessibilityLabel, undefined);

  // On the card: it stays, and the dot under the card is not picked.
  viewer.picked = { id: dot('SE4').id };
  state.cardHit = { sourceId: POWER_GRID_OVERLAY_SOURCE_ID, entryId: card.id };
  state.click(CLICK);
  assert.equal(state.cards[0]?.id, card.id, 'the selection stays');

  state.cardHit = null;
  state.click(CLICK);
  assert.equal(state.cards[0]?.id, 'power-grid-card:SE4', 'beside the card');

  viewer.picked = undefined;
  state.click(CLICK);
  assert.equal(state.cards.length, 0, 'a click on the ground lets go');
});

test("a click on another layer's card is not a click on the ground", async (t) => {
  const { layer, viewer, state, dot } = harness(t, {
    getSnapshot: async () => snapshot(),
  });
  layer.enable();
  await layer.update();
  viewer.picked = { id: dot('SE3').id };
  state.click(CLICK);

  state.cardHit = { sourceId: 'hospitals', entryId: 'hospitals-card:x' };
  viewer.picked = undefined;
  state.click(CLICK);
  assert.equal(state.cards[0]?.id, 'power-grid-card:SE3', 'still selected');
  viewer.picked = { id: dot('SE4').id };
  state.click(CLICK);
  assert.equal(
    state.cards[0]?.id,
    'power-grid-card:SE3',
    'the zone behind the card is not selected',
  );
});

test('chevrons ask for frames only while lines with a flow are in view', async (t) => {
  mockClock(t);
  const camera = fakeCamera();
  const { layer, state } = harness(
    t,
    { getSnapshot: async () => snapshot() },
    { camera },
  );
  const framesIn = (ms) => {
    state.frames = 0;
    t.mock.timers.tick(ms);
    return state.frames;
  };
  assert.equal(framesIn(1000), 0, 'nothing before the layer is on');
  layer.enable();
  await layer.update();
  assert.equal(framesIn(330), 5);
  framesIn(3000);
  assert.equal(framesIn(660), 10, 'the flow goes on after the lines settled');

  camera.farSide();
  camera.changed.raiseEvent();
  assert.equal(framesIn(5000), 0, 'behind the globe');
  camera.overSweden();
  camera.moveEnd.raiseEvent();
  assert.equal(framesIn(660), 10, 'back in view');
  camera.lookAway();
  camera.changed.raiseEvent();
  assert.equal(framesIn(5000), 0, 'behind the camera');
  camera.overSweden();
  camera.changed.raiseEvent();
  assert.equal(framesIn(660), 10);

  layer.disable();
  assert.equal(framesIn(5000), 0, 'off');
  assert.equal(camera.changed.numberOfListeners, 0);
  assert.equal(camera.moveEnd.numberOfListeners, 0);

  layer.enable();
  assert.equal(camera.changed.numberOfListeners, 1);
  await layer.update();
  assert.equal(framesIn(660), 10, 'on again');
});

test('a hidden page keeps no chevron ticker running', async (t) => {
  mockClock(t);
  // The page, as far as the layer looks at it: whether it is hidden (each
  // look counted) and its visibility listeners.
  const page = { isHidden: false, looks: 0, listeners: new Set() };
  const was = Object.getOwnPropertyDescriptor(globalThis, 'document');
  globalThis.document = {
    get hidden() {
      page.looks += 1;
      return page.isHidden;
    },
    addEventListener: (type, listener) => page.listeners.add(listener),
    removeEventListener: (type, listener) => page.listeners.delete(listener),
  };
  t.after(() => {
    if (was) Object.defineProperty(globalThis, 'document', was);
    else delete globalThis.document;
  });
  const show = (hidden) => {
    page.isHidden = hidden;
    for (const listener of page.listeners) listener();
  };
  const camera = fakeCamera();
  const { layer, state } = harness(
    t,
    { getSnapshot: async () => snapshot() },
    { camera },
  );
  const framesIn = (ms) => {
    state.frames = 0;
    t.mock.timers.tick(ms);
    return state.frames;
  };
  layer.enable();
  await layer.update();
  assert.equal(framesIn(330), 5);
  // Hidden: the interval stops, so nothing runs at all, not even a look.
  show(true);
  page.looks = 0;
  assert.equal(framesIn(5000), 0);
  assert.equal(page.looks, 0, 'no tick while hidden');
  // Shown again: the chevrons move on.
  show(false);
  assert.equal(framesIn(660), 10);
  // The listener goes with the layer.
  layer.disable();
  assert.equal(page.listeners.size, 0);
});

test('the camera is read on its events, never by the tick', async (t) => {
  mockClock(t);
  const camera = fakeCamera();
  let reads = 0;
  const frustum = camera.frustum;
  Object.defineProperty(camera, 'frustum', {
    get() {
      reads += 1;
      return frustum;
    },
  });
  const { layer, state } = harness(
    t,
    { getSnapshot: async () => snapshot() },
    { camera },
  );
  layer.enable();
  await layer.update();
  reads = 0;
  t.mock.timers.tick(10_000);
  assert.ok(state.frames > 100);
  assert.equal(reads, 0);
  camera.changed.raiseEvent();
  assert.equal(reads, 1);
});

test('where the view cannot be told the lines count as in view', async (t) => {
  mockClock(t);
  const camera = fakeCamera();
  camera.farSide();
  const { layer, viewer, state } = harness(
    t,
    { getSnapshot: async () => snapshot() },
    { camera },
  );
  viewer.scene.mode = Cesium.SceneMode.SCENE2D;
  layer.enable();
  await layer.update();
  t.mock.timers.tick(3000);
  state.frames = 0;
  t.mock.timers.tick(660);
  assert.equal(state.frames, 10);
});

test('without a flow to show the frames stop once the lines have settled', async (t) => {
  mockClock(t);
  let answer = snapshot({ links: LINKS.map((link) => ({ ...link, mw: 0 })) });
  const { layer, state } = harness(
    t,
    { getSnapshot: async () => answer },
    { camera: fakeCamera() },
  );
  const framesIn = (ms) => {
    state.frames = 0;
    t.mock.timers.tick(ms);
    return state.frames;
  };
  layer.enable();
  await layer.update();
  assert.equal(framesIn(5000), 0, 'no line drawn');

  answer = snapshot();
  await layer.update();
  framesIn(3000);
  assert.equal(framesIn(660), 10, 'a flow');

  // Exports alone, Germany highlighted: the one line shown is faint and still.
  const controls = layer.getRowControls();
  controls.segmented.options.find((o) => o.id === 'show-export').onClick();
  controls.chips.find((chip) => chip.id === 'country-DE').onClick();
  assert.ok(framesIn(1980) > 0, 'while the new line builds');
  framesIn(200);
  assert.equal(framesIn(5000), 0, 'then nothing moves');
});

test('reduced motion stills the chevrons, and no tick asks for it', async (t) => {
  mockClock(t);
  const query = {
    matches: true,
    listener: null,
    addEventListener: (type, listener) => (query.listener = listener),
    removeEventListener: () => (query.listener = null),
  };
  let asked = 0;
  globalThis.matchMedia = () => {
    asked += 1;
    return query;
  };
  t.after(() => delete globalThis.matchMedia);
  const { layer, viewer, state } = harness(
    t,
    { getSnapshot: async () => snapshot() },
    { camera: fakeCamera() },
  );
  const framesIn = (ms) => {
    state.frames = 0;
    t.mock.timers.tick(ms);
    return state.frames;
  };
  layer.enable();
  await layer.update();
  framesIn(3000);
  asked = 0;
  assert.equal(framesIn(5000), 0, 'still');
  assert.equal(asked, 0, 'the tick does not ask');

  // The reader allows motion: the lines are drawn again, moving.
  const adds = viewer.adds;
  query.matches = false;
  query.listener();
  assert.ok(viewer.adds > adds);
  framesIn(3000);
  assert.equal(framesIn(660), 10);

  layer.disable();
  assert.equal(query.listener, null, 'released');
});

test('an identical answer draws nothing again and leaves the day alone', async (t) => {
  let answer = snapshot();
  let dayLoads = 0;
  let rowCalls = 0;
  const { layer, viewer, state, entities } = harness(
    t,
    {
      // Each answer is a new object read at a new time.
      getSnapshot: async () => ({
        ...structuredClone(answer),
        fetchedAt: Date.now(),
      }),
      getDay: async () => {
        dayLoads += 1;
        return { date: '2026-11-10', points: [], stale: false };
      },
    },
    { panel: { invalidate: () => (rowCalls += 1) } },
  );
  layer.attachDayPanel({ publish() {}, connect: () => () => {} });
  layer.enable();
  await layer.update();
  assert.equal(entities().filter((entity) => entity.polyline).length, 3);
  const counts = () => ({
    adds: viewer.adds,
    labels: state.labelPublishes,
    days: dayLoads,
  });
  const first = counts();
  const firstEntities = [...entities()];
  assert.ok(first.adds > 0 && first.labels > 0 && first.days > 0);

  await layer.update();
  assert.deepEqual(counts(), first);
  assert.deepEqual([...entities()], firstEntities, 'the same entities');
  assert.equal(rowCalls, 2, 'the row still hears of the answer');
  assert.equal(layer.getStats().error, null);

  // Another flow at the same quarter-hour: drawn again, the day is not read.
  answer = snapshot({ links: withMw('FI_SE3', 412) });
  await layer.update();
  const second = counts();
  assert.ok(second.adds > first.adds);
  assert.ok(second.labels > first.labels);
  assert.equal(second.days, first.days);
  assert.ok(
    state.labels.some((entry) => entry.title.includes('412')),
    'the new value is on the map',
  );

  // A new quarter-hour: the day has grown.
  answer = snapshot({
    links: withMw('FI_SE3', 412),
    updated: UPDATED + QUARTER_MS,
    production: { ...snapshot().production, at: UPDATED + QUARTER_MS },
  });
  await layer.update();
  assert.ok(counts().adds > second.adds);
  assert.equal(counts().days, second.days + 1);

  // Only stale now: the row must say so, and it is drawn once.
  answer = { ...answer, stale: true };
  await layer.update();
  assert.equal(layer.getStats().stale, true);
  const stale = counts();
  await layer.update();
  assert.deepEqual(counts(), stale);
});

test('a day that failed or came back old is asked for at the next poll', async (t) => {
  t.mock.method(console, 'warn', () => {});
  // Turning on loads the day and it fails; the first answer, after that,
  // asks again and it fails too.
  const answers = [
    new Error('HTTP 502'),
    new Error('HTTP 502'),
    { date: '2026-11-10', points: [], stale: true },
    { date: '2026-11-10', points: [], stale: false },
  ];
  let dayLoads = 0;
  const { layer } = harness(t, {
    getSnapshot: async () => snapshot(),
    getDay: async () => {
      const answer = answers[Math.min(dayLoads, answers.length - 1)];
      dayLoads += 1;
      if (answer instanceof Error) throw answer;
      return answer;
    },
  });
  layer.attachDayPanel({ publish() {}, connect: () => () => {} });
  layer.enable();
  await new Promise((resolve) => setImmediate(resolve));
  await layer.update();
  await new Promise((resolve) => setImmediate(resolve));
  const failed = dayLoads;
  assert.equal(failed, 2);

  // The same quarter-hour, yet the failed day is read again: it is old.
  await layer.update();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(dayLoads, failed + 1);

  // Old, so once more; this one is fresh and the day is left alone after.
  await layer.update();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(dayLoads, failed + 2);
  await layer.update();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(dayLoads, failed + 2);
});

test('a paused layer draws its next answer again', async (t) => {
  const { layer, viewer, state } = harness(t, {
    getSnapshot: async () => snapshot(),
  });
  layer.enable();
  await layer.update();
  layer.disable();
  assert.equal(state.labels.length, 0);
  const adds = viewer.adds;
  layer.enable();
  await layer.update();
  assert.ok(viewer.adds > adds);
  assert.deepEqual(flowLabels(state), ['DE_SE4', 'FI_SE3', 'SE2_SE3']);
});

test('a highlighted country that leaves the answer is let go', async (t) => {
  let answer = snapshot();
  const { layer, state } = harness(t, { getSnapshot: async () => answer });
  const highlight = (id) =>
    layer
      .getRowControls()
      .chips.find((chip) => chip.id === id)
      .onClick();
  layer.enable();
  await layer.update();
  highlight('country-FI');
  assert.deepEqual(flowLabels(state), ['FI_SE3']);

  // Finland is still there: it stays highlighted.
  answer = snapshot({ links: withMw('SE2_SE3', 5100) });
  await layer.update();
  assert.equal(activeChip(layer), 'country-FI');
  assert.deepEqual(flowLabels(state), ['FI_SE3']);

  highlight('country-FI');
  highlight('country-DE');
  assert.equal(activeChip(layer), 'country-DE');
  answer = snapshot({ links: LINKS.filter((link) => link.id !== 'DE_SE4') });
  await layer.update();
  assert.equal(activeChip(layer), undefined);
  assert.deepEqual(flowLabels(state), ['FI_SE3', 'SE2_SE3'], 'nothing dimmed');
});

test('a change of language words the open card again', async (t) => {
  t.after(() => setLocale('en'));
  const { layer, viewer, state, dot } = harness(t, {
    getSnapshot: async () => snapshot(),
  });
  layer.enable();
  await layer.update();
  viewer.picked = { id: dot('SE3').id };
  state.click(CLICK);
  assert.equal(state.cards[0].title, 'POWER GRID · SE3 STOCKHOLM');

  const publishes = state.cardPublishes;
  await setLocale('sv');
  assert.equal(state.cardPublishes, publishes + 1);
  assert.equal(state.cards[0].title, 'KRAFTSYSTEMET · SE3 STOCKHOLM');

  // No card open: none appears.
  viewer.picked = undefined;
  state.click(CLICK);
  setLocale('en');
  assert.equal(state.cards.length, 0);
});

test('the dots move when the ground heights arrive', async (t) => {
  clearGroundHeightStore();
  t.after(clearGroundHeightStore);
  const { layer, viewer, state, entities, dot } = harness(
    t,
    { getSnapshot: async () => snapshot() },
    {
      terrain: {
        resolveEllipsoidalGround: async (points) =>
          points.map(() => ({ ellipsoid: 250, source: 'reearth' })),
      },
    },
  );
  const heightOf = (entity) =>
    Cesium.Cartographic.fromCartesian(
      entity.position.getValue(Cesium.JulianDate.now()),
    ).height;
  const changes = [];
  layer.enable();
  viewer.sources[0].entities.collectionChanged.addEventListener(
    (collection, added, removed) =>
      changes.push({
        added: added.map((entity) => entity.id),
        removed: removed.map((entity) => entity.id),
      }),
  );
  await layer.update();
  const before = dot('SE3');
  const beforeEnd = entities().find((entity) =>
    entity.id.startsWith('power-grid-end:FI_SE3:'),
  );
  // The heights answer after the first drawing.
  for (let i = 0; i < 5; i += 1)
    await new Promise((resolve) => setImmediate(resolve));

  const after = dot('SE3');
  assert.notEqual(after.id, before.id);
  assert.ok(Math.abs(heightOf(after) - 250) < 1, 'the zone dot is up');
  const afterEnd = entities().find((entity) =>
    entity.id.startsWith('power-grid-end:FI_SE3:'),
  );
  assert.ok(Math.abs(heightOf(afterEnd) - 250) < 1, 'and the far end');
  // Cesium is told: the old dots went, the new ones came.
  const last = changes.at(-1);
  assert.ok(last.removed.includes(before.id));
  assert.ok(last.removed.includes(beforeEnd.id));
  assert.ok(last.added.includes(after.id));
  assert.ok(last.added.includes(afterEnd.id));

  // The new dot is still the zone.
  viewer.picked = { id: after.id };
  state.click(CLICK);
  assert.equal(state.cards[0]?.id, 'power-grid-card:SE3');
});

test('a drawing that failed is reported as one, and drawn again next time', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const { layer, viewer, state } = harness(t, {
    getSnapshot: async () => snapshot(),
  });
  layer.enable();
  t.mock.method(
    viewer.sources[0].entities,
    'add',
    () => {
      throw new Error('no room');
    },
    { times: 1 },
  );
  await layer.update();
  assert.equal(layer.getStats().error, 'no room');
  assert.equal(
    warn.mock.calls.at(-1).arguments[0],
    '[Data:PowerGrid] Draw error:',
  );
  // The same answer five minutes on: drawn all the same, error gone.
  await layer.update();
  assert.equal(layer.getStats().error, null);
  assert.deepEqual(flowLabels(state), ['DE_SE4', 'FI_SE3', 'SE2_SE3']);
});

test('turning the layer off clears its error', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const { layer } = harness(t, {
    getSnapshot: async () => {
      throw new Error('down');
    },
  });
  layer.enable();
  await layer.update();
  assert.equal(layer.getStats().error, 'down');
  layer.disable();
  assert.equal(layer.getStats().error, null);
});

test('a story reads the latest quarter: flows south and north, import, export and net', async (t) => {
  let answer = snapshot({
    links: [
      ...LINKS,
      {
        id: 'SE3_SE4',
        from: 'SE4',
        to: 'SE3',
        fromPoint: [13.0, 55.6],
        toPoint: STOCKHOLM,
        mw: 120,
        kind: 'internal',
      },
    ],
  });
  const { layer } = harness(t, { getSnapshot: async () => answer });
  assert.deepEqual(layer.storyFacts(), {}, 'nothing before the first answer');
  layer.enable();
  await layer.update();
  assert.deepEqual(layer.storyFacts(), {
    'south.SE2_SE3': 5699,
    'north.SE2_SE3': -5699,
    // SE4 sends to SE3: the flow runs north.
    'south.SE3_SE4': -120,
    'north.SE3_SE4': 120,
    import: 188,
    export: 387,
    net: 199,
    netImport: -199,
  });
  // A stale fallback is not quoted as the latest quarter.
  answer = { ...answer, stale: true };
  await layer.update();
  assert.deepEqual(layer.storyFacts(), {});
});

/** A source whose answers are counted; `answer` is the next one it gives. */
function countingSource(answer) {
  const source = {
    answer,
    reads: 0,
    getSnapshot: async () => {
      source.reads += 1;
      return source.answer;
    },
  };
  return source;
}
const settle = () => new Promise((resolve) => setImmediate(resolve));
const mockTimers = (t) =>
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
/** A stale answer while the proxy reads ENTSO-E anew for it. */
const refreshingAnswer = () => snapshot({ stale: true, refreshing: true });

test('a stale answer while the proxy refreshes is read once more 90 s on; a fresh one asks nothing early', async (t) => {
  mockTimers(t);
  const source = countingSource(refreshingAnswer());
  const { layer } = harness(t, source);
  layer.enable();
  await layer.update();
  assert.equal(layer.getStats().stale, true);
  // The proxy reads ENTSO-E behind its stale answer: 90 s on the layer asks
  // once more, and the answer is fresh.
  source.answer = snapshot();
  t.mock.timers.tick(89_000);
  assert.equal(source.reads, 1);
  t.mock.timers.tick(1_000);
  assert.equal(source.reads, 2);
  await settle();
  assert.equal(layer.getStats().stale, false);
  assert.ok(Object.keys(layer.storyFacts()).length > 0, 'a story may quote it');
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 2, 'nothing early after a fresh answer');
});

test('a stale answer with no refresh running is left to the next poll', async (t) => {
  mockTimers(t);
  // A refresh just failed: the proxy pauses, and nothing new comes early.
  const source = countingSource(snapshot({ stale: true }));
  const { layer } = harness(t, source);
  layer.enable();
  await layer.update();
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 1);
  // It also lets go of an early read planned before.
  source.answer = refreshingAnswer();
  await layer.update();
  source.answer = snapshot({ stale: true });
  await layer.update();
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 3);
});

test('still stale 90 s on, the polls take over until a fresh answer', async (t) => {
  mockTimers(t);
  const source = countingSource(refreshingAnswer());
  const { layer } = harness(t, source);
  layer.enable();
  await layer.update();
  t.mock.timers.tick(90_000);
  await settle();
  assert.equal(source.reads, 2, 'one early read');
  // ENTSO-E is slow or down and the proxy still stale: no early read every
  // time, which would ask the proxy more often than the polls do.
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 2);
  await layer.update();
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 3, 'a poll still stale asks nothing early');
  // A fresh answer starts over: the next stale one is read again early.
  source.answer = snapshot();
  await layer.update();
  source.answer = refreshingAnswer();
  await layer.update();
  assert.equal(source.reads, 5);
  t.mock.timers.tick(90_000);
  assert.equal(source.reads, 6);
});

test('turned off before the 90 s are up, the early read is gone', async (t) => {
  mockTimers(t);
  const source = countingSource(refreshingAnswer());
  const { layer } = harness(t, source);
  layer.enable();
  await layer.update();
  t.mock.timers.tick(30_000);
  layer.disable();
  // On again at once: no timer is left from before to read at 90 s.
  layer.enable();
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 1);
  layer.disable();
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 1);
});

test('the early read goes through the data manager when there is one', async (t) => {
  mockTimers(t);
  const source = countingSource(refreshingAnswer());
  const { layer } = harness(t, source);
  const refreshed = [];
  layer.attachDataManager({
    refreshLayer: async (id) => {
      refreshed.push(id);
      return true;
    },
  });
  layer.enable();
  await layer.update();
  t.mock.timers.tick(90_000);
  assert.deepEqual(refreshed, ['power-grid']);
  assert.equal(source.reads, 1, 'not read past the manager');
});

test('the zones and the links drawn are records, the links at their middles', async (t) => {
  const { layer } = harness(t, {
    getSnapshot: async () => snapshot({ links: withMw('DE_SE4', 0) }),
  });
  layer.enable();
  await layer.update();
  const records = layer.getAnalystRecords();
  assert.deepEqual(records.map(({ id, name }) => [id, name]).slice(0, 4), [
    ['SE1', 'SE1 Luleå'],
    ['SE2', 'SE2 Sundsvall'],
    ['SE3', 'SE3 Stockholm'],
    ['SE4', 'SE4 Malmö'],
  ]);
  assert.equal(records[2].importMw, 5699);
  assert.equal(records[0].importMw, null);
  // A link with no flow is not drawn, so not counted.
  const links = records.slice(4);
  assert.deepEqual(
    links.map(({ id }) => id),
    ['FI_SE3', 'SE2_SE3'],
  );
  const internal = links[1];
  assert.equal(internal.name, 'SE2 → SE3');
  assert.equal(internal.mw, 5699);
  assert.ok(Math.abs(internal.lon - (17.3 + 18.07) / 2) < 1e-9);
  assert.ok(Math.abs(internal.lat - (62.39 + 59.33) / 2) < 1e-9);
  assert.equal(layer.getAnalystRecords(4).length, 4);
  layer.disable();
  assert.deepEqual(layer.getAnalystRecords(), []);
});

/** The source's answer while the proxy reads ENTSO-E with nothing kept. */
const warmingUp = () =>
  Object.assign(new Error('Power grid unavailable'), {
    status: 503,
    code: 'warming_up',
    retryAfterMs: 15_000,
  });

test('a proxy still warming up turns the layer on, loading, and it asks again after the wait', async (t) => {
  mockTimers(t);
  const source = countingSource(warmingUp());
  source.getSnapshot = async () => {
    source.reads += 1;
    if (source.answer instanceof Error) throw source.answer;
    return source.answer;
  };
  const { layer, entities } = harness(t, source);
  layer.enable();
  assert.equal(await layer.update(), true, 'on, not failed');
  assert.equal(layer.getStats().error, null);
  assert.equal(layer.getStats().loading, true, 'the row says loading');
  // Once after the proxy's wait, not before.
  t.mock.timers.tick(14_999);
  assert.equal(source.reads, 1);
  t.mock.timers.tick(1);
  assert.equal(source.reads, 2);
  await settle();
  // Still warming: once more after the next wait, then the answer is in.
  source.answer = snapshot();
  t.mock.timers.tick(15_000);
  assert.equal(source.reads, 3);
  await settle();
  assert.equal(layer.getStats().loading, false);
  assert.equal(entities().filter((entity) => entity.polyline).length, 3);
  t.mock.timers.tick(10 * 60_000);
  assert.equal(source.reads, 3, 'nothing early after the answer');
});

test('turned off while the proxy warms up, its read again is gone; a real failure plans none', async (t) => {
  mockTimers(t);
  t.mock.method(console, 'warn', () => {});
  const source = countingSource(null);
  source.getSnapshot = async () => {
    source.reads += 1;
    throw source.answer;
  };
  const { layer } = harness(t, source);
  const refreshed = [];
  layer.attachDataManager({
    refreshLayer: async (id) => {
      refreshed.push(id);
      return true;
    },
  });
  source.answer = warmingUp();
  layer.enable();
  await layer.update();
  // Through the manager, as its own refreshes run.
  t.mock.timers.tick(15_000);
  assert.deepEqual(refreshed, ['power-grid']);
  await layer.update();
  layer.disable();
  assert.equal(layer.getStats().loading, false);
  t.mock.timers.tick(10 * 60_000);
  assert.deepEqual(refreshed, ['power-grid'], 'nothing after turning off');

  // Any other failure is one, as before, and asks nothing early.
  source.answer = new Error('Power grid unavailable (HTTP 502)');
  layer.enable();
  assert.equal(await layer.update(), true);
  assert.equal(layer.getStats().error, 'Power grid unavailable (HTTP 502)');
  assert.equal(layer.getStats().loading, false);
  t.mock.timers.tick(10 * 60_000);
  assert.deepEqual(refreshed, ['power-grid']);
});

test('turning on asks for the day once, whichever answer comes first', async (t) => {
  const days = [];
  let answer = Promise.resolve(snapshot());
  const { layer } = harness(t, {
    getSnapshot: () => answer,
    getDay: (date, { signal }) => {
      const day = { signal, ...Promise.withResolvers() };
      days.push(day);
      return day.promise;
    },
  });
  layer.attachDayPanel({ publish() {}, connect: () => () => {} });
  const today = { date: '2026-11-10', points: [], stale: false };

  // The first answer before the day: the day on its way is its day too.
  layer.enable();
  await layer.update();
  assert.equal(days.length, 1, 'one read of the day');
  assert.equal(days[0].signal.aborted, false, 'not cut off by the answer');
  days[0].resolve(today);
  await settle();

  // The day before the first answer: not asked again either.
  layer.disable();
  const late = Promise.withResolvers();
  answer = late.promise;
  layer.enable();
  const first = layer.update();
  days[1].resolve(today);
  await settle();
  late.resolve(
    snapshot({
      updated: UPDATED + QUARTER_MS,
      production: { ...snapshot().production, at: UPDATED + QUARTER_MS },
    }),
  );
  await first;
  assert.equal(days.length, 2, 'one read for each turning on');

  // A new quarter-hour still grows the day.
  answer = Promise.resolve(
    snapshot({
      updated: UPDATED + 2 * QUARTER_MS,
      production: { ...snapshot().production, at: UPDATED + 2 * QUARTER_MS },
    }),
  );
  await layer.update();
  assert.equal(days.length, 3);
});

test('a day read while the proxy warms up is read again with the first good answer', async (t) => {
  mockTimers(t);
  const source = countingSource(warmingUp());
  source.getSnapshot = async () => {
    source.reads += 1;
    if (source.answer instanceof Error) throw source.answer;
    return source.answer;
  };
  let days = 0;
  source.getDay = async () => {
    days += 1;
    if (days === 1) throw warmingUp();
    return { date: '2026-11-10', points: [], stale: false };
  };
  const views = [];
  const { layer } = harness(t, source);
  layer.attachDayPanel({
    publish: (view) => views.push(view),
    connect: () => () => {},
  });
  layer.enable();
  await layer.update();
  await settle();
  assert.equal(days, 1);
  assert.deepEqual(
    { loading: views.at(-1).loading, failed: views.at(-1).failed },
    { loading: true, failed: false },
    'the day panel says Loading… while the proxy warms up',
  );
  source.answer = snapshot();
  t.mock.timers.tick(15_000);
  await settle();
  assert.equal(days, 2, 'asked again with the first good answer');
  assert.deepEqual(
    { loading: views.at(-1).loading, failed: views.at(-1).failed },
    { loading: false, failed: false },
  );
});

test('a day left warming up when the answer then fails for real is unavailable, not loading', async (t) => {
  t.mock.method(console, 'warn', () => {});
  let days = 0;
  let answer = new Error('Power grid unavailable (HTTP 502)');
  const views = [];
  const { layer } = harness(t, {
    getSnapshot: async () => {
      if (answer instanceof Error) throw answer;
      return answer;
    },
    getDay: async () => {
      days += 1;
      if (days === 1) throw warmingUp();
      return { date: '2026-11-10', points: [], stale: false };
    },
  });
  layer.attachDayPanel({
    publish: (view) => views.push(view),
    connect: () => () => {},
  });
  layer.enable();
  await settle();
  assert.equal(views.at(-1).loading, true, 'the day waits on the proxy');
  await layer.update();
  assert.deepEqual(
    { loading: views.at(-1).loading, failed: views.at(-1).failed },
    { loading: false, failed: true },
  );
  assert.equal(days, 1, 'no extra read for it');
  // The next good answer asks for the day again.
  answer = snapshot();
  await layer.update();
  await settle();
  assert.equal(days, 2);
  assert.equal(views.at(-1).failed, false);
});

test('turned on again after a failed or old day, the day is asked for once', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const days = [];
  const { layer } = harness(t, {
    getSnapshot: async () => snapshot(),
    getDay: (date, { signal }) => {
      const day = { signal, ...Promise.withResolvers() };
      days.push(day);
      return day.promise;
    },
  });
  layer.attachDayPanel({ publish() {}, connect: () => () => {} });
  const fresh = { date: '2026-11-10', points: [], stale: false };
  for (const [end, what] of [
    [(day) => day.reject(new Error('HTTP 502')), 'failed'],
    [(day) => day.resolve({ ...fresh, stale: true }), 'old'],
  ]) {
    layer.enable();
    await layer.update();
    end(days.at(-1));
    await settle();
    layer.disable();
    const before = days.length;
    layer.enable();
    await layer.update();
    assert.equal(days.length, before + 1, `one read after a ${what} day`);
    assert.equal(days.at(-1).signal.aborted, false);
    days.at(-1).resolve(fresh);
    await settle();
    layer.disable();
  }
});

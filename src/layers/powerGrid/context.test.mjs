// The power grid in Context: on a phone the zone's map card is cut off, so a
// tap on a zone's dot, a link's line or its far end opens the zone or the
// link in Context, with its flows, their direction and when they were
// measured (src/data/pickedContext.js, src/data/entityContext.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as Cesium from 'cesium';
import * as picking from '../../data/pickRegistry.js';
import { resolvePickedContext } from '../../data/pickedContext.js';
import { describeEntity } from '../../data/entityContext.js';
import { createPowerGridLayer } from './index.js';

const LAYER = 'power-grid';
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
    // An answer saved before links carried their own time.
  },
  {
    id: 'FI_SE3',
    from: 'SE3',
    to: 'FI',
    fromPoint: STOCKHOLM,
    toPoint: [21.51, 61.13],
    mw: 387,
    kind: 'export',
    // A border whose newest quarter is one older than the others'.
    at: UPDATED - QUARTER_MS,
  },
  {
    id: 'SE2_SE3',
    from: 'SE2',
    to: 'SE3',
    fromPoint: [17.3, 62.39],
    toPoint: STOCKHOLM,
    mw: 5699,
    kind: 'internal',
    at: UPDATED,
  },
];

/** The layer on, drawn from one answer, and Context's data manager. */
async function drawn(t) {
  const sources = [];
  const viewer = {
    dataSources: {
      add: (source) => sources.push(source),
      remove: (source) => sources.splice(sources.indexOf(source), 1),
    },
    scene: {
      mode: Cesium.SceneMode.SCENE3D,
      pick: () => undefined,
      requestRender() {},
    },
  };
  const layer = createPowerGridLayer({
    source: {
      getSnapshot: async () => ({
        links: LINKS,
        areas: [
          { id: 'SE3', import: 5699, export: 387 },
          { id: 'SE4', import: 188, export: 0 },
        ],
        production: {},
        updated: UPDATED,
        stale: false,
        fetchedAt: UPDATED,
      }),
    },
    overlayHost: {
      setEntries() {},
      clearSource() {},
      setVisible() {},
      hitTest: () => null,
    },
    screenSpaceEventHandlerFactory: () => ({
      setInputAction() {},
      destroy() {},
    }),
    picking,
    requestRender() {},
  });
  layer.init(viewer);
  // A failed assertion must not leave the ticker running.
  t.after(() => layer.destroy(viewer));
  layer.enable();
  assert.equal(await layer.update(), true);
  const dataManager = {
    layers: new Map([[LAYER, { module: layer, enabled: true }]]),
    isEnabled: (id) => id === LAYER,
    getAll: () => [{ id: LAYER, name: layer.name, enabled: true }],
  };
  /** The id of the entity drawn for `prefix` (the drawing's number follows). */
  const idOf = (prefix) =>
    sources[0].entities.values.find((entity) => entity.id.startsWith(prefix))
      ?.id;
  /** The card Context opens for a tap on the entity drawn for `prefix`. */
  const cardOf = (prefix) =>
    describeEntity(
      dataManager,
      resolvePickedContext(
        { set: '', id: idOf(prefix), surface: false },
        { dataManager },
      ),
    );
  return { layer, viewer, idOf, cardOf };
}

const factsOf = (card) =>
  Object.fromEntries(card.facts.map(({ label, value }) => [label, value]));

test('a tapped zone opens in Context with its flows in and out and their time', async (t) => {
  const { cardOf } = await drawn(t);
  const zone = cardOf('se-kraftnat:SE3:');
  assert.equal(zone.title, 'SE3 Stockholm');
  // A bidding zone, under its glyph, framed from high up as the price
  // layer's zones are (entityContextBridge.js).
  assert.equal(zone.kind, 'Bidding zone');
  assert.equal(zone.icon, 'bolt');
  // Its sums are no newer than its oldest link: Finland's border is a
  // quarter behind, 10:00 UTC, 11:00 in Stockholm.
  assert.deepEqual(factsOf(zone), {
    Imports: '5,699 MW',
    Exports: '387 MW',
    Measured: '10 Nov 2026 11:00',
  });
  // Each flow named the way it runs, the largest first: the names stay as
  // they are, so no language declines a country after "from" or "to".
  assert.equal(zone.description, 'SE2 → SE3 5,699 MW · SE3 → Finland 387 MW');
  // A link from an answer saved without its own time keeps the answer's.
  assert.equal(
    factsOf(cardOf('se-kraftnat:SE4:')).Measured,
    '10 Nov 2026 11:15',
  );
  // A zone without a link drawn says no flows rather than zero, and no time.
  const north = cardOf('se-kraftnat:SE1:');
  assert.equal(north.title, 'SE1 Luleå');
  assert.deepEqual(factsOf(north), {});
  assert.equal(north.description, null);
});

test('a tapped link line or far end opens the link in Context, named the way it flows', async (t) => {
  const { cardOf } = await drawn(t);
  const line = cardOf('power-grid-line:SE2_SE3:');
  assert.equal(line.title, 'SE2 → SE3');
  assert.equal(line.kind, 'power link');
  assert.equal(line.icon, 'timeline');
  // The way to or from Sweden is the name's arrow, not a fact of its own;
  // 10:15 UTC is 11:15 in Stockholm, the quarter this link's flow is for.
  assert.deepEqual(factsOf(line), {
    'Power flow': '5,699 MW',
    Measured: '10 Nov 2026 11:15',
  });
  // The dot where a link lands abroad is that link, with its own quarter.
  const finland = cardOf('power-grid-end:FI_SE3:');
  assert.equal(finland.title, 'SE3 → Finland');
  assert.equal(factsOf(finland).Measured, '10 Nov 2026 11:00');
  assert.equal(cardOf('power-grid-line:DE_SE4:').title, 'Germany → SE4');
});

test('turned off, the power grid names nothing in Context', async (t) => {
  const { layer, idOf } = await drawn(t);
  const dot = idOf('se-kraftnat:SE3:');
  assert.equal(picking.findPickOwner(dot), LAYER);
  layer.disable();
  assert.equal(picking.findPickOwner(dot), null);
  assert.equal(picking.findPickOwner('power-grid-line:SE2_SE3:1'), null);
});

test('without flows the power grid hands Context nothing to count', async (t) => {
  // The row said "unavailable" (no ENTSO-E key) while Context's "within
  // 250 km" tile counted a zone: the zones were records with no data.
  t.mock.method(console, 'warn', () => {});
  const viewer = {
    dataSources: { add() {}, remove() {} },
    scene: {
      mode: Cesium.SceneMode.SCENE3D,
      pick: () => undefined,
      requestRender() {},
    },
  };
  const layer = createPowerGridLayer({
    source: {
      getSnapshot: async () => {
        throw new Error('ENTSO-E key not configured');
      },
    },
    requestRender() {},
  });
  layer.init(viewer);
  t.after(() => layer.destroy(viewer));
  layer.enable();
  await layer.update();
  assert.ok(layer.getStats().error);
  assert.deepEqual(layer.getAnalystRecords(), []);
});

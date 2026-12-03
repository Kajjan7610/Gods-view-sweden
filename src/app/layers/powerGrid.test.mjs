// Swedish fork: the power grid layer still draws with Cesium itself, so the
// application loads it, Cesium and the fork's viewer bridge only when it is
// first turned on, on the Cesium renderer (scripts/qa-stub-boot.mjs boots the
// whole application on the stub renderer and fails on any Cesium request).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parsers } from 'prettier/plugins/babel.mjs';
import { LayerLifecycle } from '../../data/lifecycle.js';
import { bindRenderer, createSceneHost } from '../../render/rendererOf.js';
import { createStubRenderer } from '../../render/stub/index.js';
import { createApplicationPowerGrid } from './powerGrid.js';

const source = { getSnapshot: async () => ({ links: [], areas: [] }) };

/** A stand-in viewer bound to no renderer: Cesium's own, as tests make one. */
function standInViewer() {
  const added = [];
  return {
    added,
    dataSources: {
      add: (dataSource) => added.push(dataSource),
      remove: (dataSource) => added.splice(added.indexOf(dataSource), 1),
    },
    scene: { requestRender() {} },
  };
}

/** A POWER panel that counts its connections and what it was shown. */
function dayPanel() {
  const panel = { connected: 0, published: [] };
  panel.publish = (view) => panel.published.push(view);
  panel.connect = () => {
    panel.connected += 1;
    return () => {};
  };
  return panel;
}

test('building the layer imports neither Cesium, the adapter nor the layer that draws with them', () => {
  const code = readFileSync(new URL('./powerGrid.js', import.meta.url), 'utf8');
  const statics = [];
  const dynamics = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(walk);
    // `import x from`, `import 'x'`, `export … from` and `export * from`
    // load with the module; `import()` only when it runs.
    if (
      [
        'ImportDeclaration',
        'ExportNamedDeclaration',
        'ExportAllDeclaration',
      ].includes(node.type) &&
      node.source
    )
      statics.push(node.source.value);
    if (node.type === 'ImportExpression') dynamics.push(node.source.value);
    for (const [key, value] of Object.entries(node))
      if (!['loc', 'comments', 'tokens', 'extra'].includes(key)) walk(value);
  };
  walk(parsers.babel.parse(code));
  assert.ok(statics.length > 0);
  for (const specifier of statics) {
    assert.doesNotMatch(specifier, /^(?:cesium|@cesium\/)/, specifier);
    assert.doesNotMatch(specifier, /\/render\/cesium\//, specifier);
    assert.doesNotMatch(
      specifier,
      /layers\/powerGrid\/(?:index|flowMaterial)\.js$/,
      specifier,
    );
  }
  assert.deepEqual(dynamics.sort(), [
    '../../layers/powerGrid/index.js',
    '../../render/cesium/forkViewer.js',
    'cesium',
  ]);
});

test('on the stub renderer, turning the layer on fails with the person told it is unavailable', async (t) => {
  const renderer = createStubRenderer({ container: null });
  const { host, release } = createSceneHost(renderer, { container: null });
  const manager = new LayerLifecycle(host, {});
  t.after(async () => {
    await manager.destroyAll();
    release();
  });
  manager.register(createApplicationPowerGrid({ source }));
  const failures = [];
  manager.subscribe((change) => {
    if (change.type === 'visibility-failed') failures.push(change);
  });
  t.mock.method(console, 'warn', () => {});
  assert.equal(await manager.setEnabled('power-grid', true), false);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].enabled, true);
  // What the Context shell's toast reads (src/ui/contextLayerChanges.js).
  const module = manager.layers.get(failures[0].layerId).module;
  assert.equal(module.enableFailureMessage(), 'Power grid unavailable');
  assert.equal(module.getStats().error, 'Power grid unavailable');
});

test('on another renderer nothing is loaded and the layer answers as off', async () => {
  const layer = createApplicationPowerGrid({ source });
  assert.equal(layer.enableFailureMessage(), null, 'nothing has failed yet');
  const scene = {};
  const unbind = bindRenderer(scene, { id: 'stub' });
  try {
    await assert.rejects(layer.init(scene, {}), {
      message: 'Power grid unavailable',
    });
    assert.equal(layer.getStats().count, 0);
    assert.equal(layer.enable(scene), false);
    assert.equal(await layer.update(scene), false);
    assert.equal(layer.disable(scene), undefined);
  } finally {
    unbind();
  }
});

// Runs before anything else in this file loads the layer, so the first load
// is still on its way when the layer is turned off.
test('turned off during its first load, the layer lets go at once and loads in the background', async (t) => {
  const layer = createApplicationPowerGrid({ source });
  const viewer = standInViewer();
  const off = new AbortController();
  const starting = layer.init(viewer, { signal: off.signal });
  off.abort();
  await assert.rejects(starting, { name: 'AbortError' });
  assert.equal(viewer.added.length, 0, 'nothing was drawn');
  // The load is still on its way: a panel attached now waits for it.
  const panel = dayPanel();
  layer.attachDayPanel(panel);
  assert.equal(panel.connected, 0, 'not loaded when the wait let go');
  // Turned on again, it takes up the load already on its way.
  await layer.init(viewer, { signal: new AbortController().signal });
  t.after(() => layer.destroy(viewer));
  assert.equal(viewer.added.length, 1);
  assert.equal(panel.connected, 1);
});

test('until it loads the layer has nothing to show, and hands the POWER panel on once it does', async (t) => {
  assert.throws(() => createApplicationPowerGrid({}), TypeError);
  const layer = createApplicationPowerGrid({ source });
  assert.equal(layer.id, 'power-grid');
  assert.deepEqual(layer.getRowControls(), {});
  assert.deepEqual(layer.getAnalystRecords(), []);
  assert.equal(layer.findByQuery('se-kraftnat:SE3'), null);
  assert.deepEqual(layer.storyFacts(), {});
  assert.equal(layer.getStats().error, null);
  const panel = dayPanel();
  layer.attachDataManager({});
  layer.attachDayPanel(panel);
  assert.equal(panel.connected, 0, 'nothing is loaded to connect it yet');
  const viewer = standInViewer();
  await layer.init(viewer, { signal: new AbortController().signal });
  t.after(() => layer.destroy(viewer));
  assert.equal(viewer.added.length, 1, 'the loaded layer drew its data source');
  assert.equal(panel.connected, 1, 'the POWER panel was handed on');
  assert.deepEqual(panel.published, [null], 'and told the layer is off');
  assert.deepEqual(layer.getStats(), {
    count: 0,
    lastUpdate: null,
    error: null,
    stale: false,
    loading: false,
  });
});

test('a layer that could not be made is made again the next time it is turned on', async (t) => {
  const layer = createApplicationPowerGrid({ source });
  layer.attachDayPanel({
    publish() {},
    connect() {
      throw new Error('panel gone');
    },
  });
  const viewer = standInViewer();
  await assert.rejects(
    layer.init(viewer, { signal: new AbortController().signal }),
    { message: 'panel gone' },
  );
  assert.equal(viewer.added.length, 0);
  const panel = dayPanel();
  layer.attachDayPanel(panel);
  await layer.init(viewer, { signal: new AbortController().signal });
  t.after(() => layer.destroy(viewer));
  assert.equal(viewer.added.length, 1);
  assert.equal(panel.connected, 1);
});

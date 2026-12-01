// The frost depth row's legend: the depth classes the points fall in, and the
// "no point is reporting" sentence only from a read that found none.
import assert from 'node:assert/strict';
import test from 'node:test';
import { bindFakeDraw } from '../../testSupport/fakeDrawPort.mjs';
import { createFrostDepthLayer } from './index.js';

const NOW = Date.parse('2026-11-05T14:00:00Z');

const point = (id, depth) => ({
  id,
  name: `Point ${id}`,
  point: [17.14, 60.67],
  depth,
  frost: depth > 0 ? { top: 0, bottom: depth } : null,
  sampledAt: NOW - 60 * 60_000,
});

/** A layer on a fake viewer, fed by `feed.points` (or failing on `feed.error`). */
function harness(t) {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  const viewer = {};
  bindFakeDraw(viewer);
  const feed = { points: [], silent: 0, error: null };
  const layer = createFrostDepthLayer({
    source: {
      getSnapshot: async () => {
        if (feed.error) throw feed.error;
        return {
          points: feed.points,
          silent: feed.silent,
          stale: false,
          fetchedAt: NOW,
        };
      },
    },
    now: () => NOW,
  });
  layer.init(viewer);
  t.after(() => layer.destroy());
  const legend = () =>
    layer.getRowControls().legend.map(({ label, count }) => ({ label, count }));
  return { layer, feed, legend };
}

// The row's own UNAVAILABLE already says a read failed; "no point is
// reporting" beside it would claim what nobody read.
test('no "no point is reporting" after a failed read; after a read that found none, without a count', async (t) => {
  const { layer, feed, legend } = harness(t);
  layer.enable();
  feed.error = new Error('Frost depth unavailable (HTTP 502)');
  assert.equal(await layer.update(), true);
  assert.deepEqual(legend(), [], 'a failed first read');
  feed.error = null;
  await layer.update();
  assert.deepEqual(legend(), [{ label: 'No point is reporting', count: null }]);
  feed.error = new Error('down');
  await layer.update();
  assert.deepEqual(legend(), [], 'a failed read after a good one');
});

test('points reporting are counted by depth class', async (t) => {
  const { layer, feed, legend } = harness(t);
  layer.enable();
  feed.points = [point('a', 0), point('b', 20), point('c', 25)];
  await layer.update();
  assert.deepEqual(legend(), [
    { label: 'No frozen ground', count: 1 },
    { label: 'Frozen to 30 cm', count: 2 },
  ]);
});

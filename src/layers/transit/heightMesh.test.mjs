// Swedish fork (2026-11-28): which floor cells a pass asks the drawn 3D mesh
// about. Västerbron's deck stands about 25 m over the water, and the terrain
// model has only the water there; a bus whose cell had no mesh reading was
// drawn on the water under the deck. A pass used to offer the first 40 warm
// cells in the fleet's rotation, each costing a place whether or not it was
// probed, so the deck's cells were seldom read. Now the selected vehicle's
// cells go first, then those of vehicles in view, nearest the camera first;
// the budget counts the probes actually taken; a cell is tried once a poll,
// and one that gave no reading rests a few polls (height.js, policy.js).
// The sampler takes its probes one a frame (services/meshFloorSampler.js):
// it records each cell it probes in the pass's own `attempted`, which is the
// budget spent, and tells the pass of each probe that kept no reading
// (`onMissed`), which rests that cell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHeight } from './height.js';
import { createTrack, insertFix } from '../../data/contactPlayback.js';
import { MESH_SAMPLER_MAX_CAMERA_HEIGHT_M } from '../../services/meshFloorSampler.js';
import { HEIGHT_SAMPLE_MAX_ALTITUDE_M } from '../../data/transitPolicy.js';
import {
  MESH_OFFER_PER_PASS,
  MESH_PROBES_PER_POLL,
  MESH_SAMPLE_MAX_CAMERA_M,
  TRANSIT_POLL_MS,
} from './policy.js';

/** Camera over Västerbron. */
const CAMERA = { lat: 59.3248, lon: 18.0258 };

/** The cell key a point falls in, as the ground floor names it. */
const keyOf = (lat, lon) => `${Number(lat.toFixed(3))},${Number(lon.toFixed(3))}`;

/** The latitude a cell key names. */
const latOf = (cell) => Number(cell.split(',')[0]);

/**
 * A sampler as the real one behaves towards the layer: it walks the cells in
 * order, passes by a cell in `attempted`, one whose spot is already read or
 * one out of `reach`, and probes the rest up to `max`; it adds each cell it
 * looks at to `walked` and each it probes to `attempted`, keeps a
 * reading where `reads(cell)` says the surface can be read, and tells
 * `onMissed` of a probe that kept none. All at once, as with no frames to
 * spread over.
 */
function realisticSampler(reads = () => true, reach = () => true) {
  const readings = new Set();
  const probes = new Map();
  return {
    readings,
    probes,
    probe(cells, max, attempted, walked, onMissed) {
      let taken = 0;
      for (const cell of cells) {
        if (taken >= max) break;
        if (attempted?.has(cell.cell)) continue;
        walked?.add(cell.cell);
        if (readings.has(cell.cell) || !reach(cell)) continue;
        attempted?.add(cell.cell);
        taken += 1;
        probes.set(cell.cell, (probes.get(cell.cell) ?? 0) + 1);
        if (reads(cell)) readings.add(cell.cell);
        else onMissed?.(cell);
      }
    },
    cachedMeshFloor: (lat, lon) => (readings.has(keyOf(lat, lon)) ? 50 : null),
  };
}

/**
 * A fleet with every cell warm (the terrain model answered), each vehicle
 * offering `cellsEach` cells; vehicle 0 is the farthest from the camera, the
 * last one the nearest, so the fleet's own order is the wrong one.
 * `probe(cells, max, attempted, walked, onMissed)` stands in for the
 * sampler. `shown(v)` says which vehicles are in view.
 */
function meshPass(
  t,
  {
    vehicles,
    cellsEach,
    probe,
    selected = null,
    shown = () => true,
    meshAt = undefined,
    globe = 'none',
    cameraM = HEIGHT_SAMPLE_MAX_ALTITUDE_M / 100,
    settled = () => true,
    cold = new Set(),
  },
) {
  let mono = 0;
  t.mock.method(performance, 'now', () => mono);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const state = {
    _enabled: true,
    _viewer: {},
    _vehicles: new Map(),
    _visible: new Set(),
    _selectedKey: selected === null ? null : `trafiklab-sl:${selected}`,
    _viewBounds: null,
    _visibilityDirty: false,
    _floorTimer: null,
    _floorAttempts: 0,
    _floorCursor: 0,
    _heightDirty: new Set(),
  };
  const offers = [];
  const ground = {
    GROUND_FLOOR_LIFT_M: 1.5,
    coarseFloorCoord: (lat, lon) => ({
      lat: Number(lat.toFixed(3)),
      lon: Number(lon.toFixed(3)),
    }),
    cachedGroundFloor: (lat, lon) => (cold.has(keyOf(lat, lon)) ? null : 24),
    cachedMeshFloor: meshAt,
    neighborFloorM: () => null,
    warmGroundFloor() {},
  };
  const parts = {
    rendering: {
      cameraHeightM: () => cameraM,
      globeSurface: () => globe,
      surfaceSettled: settled,
      surfaceVersion: () => 0,
      terrainSettled: () => true,
      terrainLoads: () => 0,
      viewerSubpoint: () => ({ viewerLat: CAMERA.lat, viewerLon: CAMERA.lon }),
      sampleMeshFloors(cells, { max, attempted, walked, onMissed } = {}) {
        offers.push({ cells: cells.map((c) => c.cell), max });
        probe(cells, max, attempted, walked, onMissed);
      },
      requestVisibility() {},
    },
    trails: {
      prepareEntry(entry, collect) {
        if (!collect) return;
        for (const point of entry.path)
          collect(point, parts.height.requestHeight(point.lat, point.lon, entry));
      },
    },
  };
  const services = { render: { governorRequestRender() {} }, ground };
  parts.height = createHeight({ state, services, parts });
  for (let v = 0; v < vehicles; v += 1) {
    // Farther for a lower index: vehicle `vehicles - 1` is beside the camera.
    const away = (vehicles - v) * 0.004;
    const path = Array.from({ length: cellsEach }, (_, c) => ({
      lat: CAMERA.lat + away,
      lon: CAMERA.lon + c * 0.002,
    }));
    // Its newest report is where its path ends (height.js reads the track).
    const track = createTrack();
    insertFix(track, { t: 1, lat: path.at(-1).lat, lon: path.at(-1).lon });
    const entry = { key: `trafiklab-sl:${v}`, path, fixes: [path.at(-1)], track };
    state._vehicles.set(entry.key, entry);
    if (shown(v)) state._visible.add(entry);
  }
  t.after(() => parts.height.clear());
  return {
    height: parts.height,
    offers,
    state,
    /** One poll: a pass now and its rereads, as the layer runs them. */
    poll() {
      parts.height.anchorFloors();
      for (let i = 0; i < 8; i += 1) t.mock.timers.tick(1000);
      mono += TRANSIT_POLL_MS;
    },
  };
}

test('the mesh is asked about the cells nearest the camera first', (t) => {
  const pass = meshPass(t, { vehicles: 50, cellsEach: 1, probe: () => 0 });
  pass.height.anchorFloors();
  const [first] = pass.offers;
  const lats = first.cells.map(latOf);
  assert.deepEqual(
    lats,
    [...lats].sort((a, b) => a - b),
    'nearest first: the fleet here is ordered farthest first',
  );
  assert.equal(first.max, MESH_PROBES_PER_POLL);
});

test('the selected vehicle’s cells come before nearer ones', (t) => {
  const pass = meshPass(t, {
    vehicles: 50,
    cellsEach: 2,
    probe: () => 0,
    selected: 0,
  });
  pass.height.anchorFloors();
  const lats = pass.offers[0].cells.map(latOf);
  const farthest = Math.max(...lats);
  assert.equal(lats[0], farthest);
  assert.equal(lats[1], farthest);
  assert.ok(lats[2] < farthest, 'then the nearest of the rest');
});

test('vehicles in view come before nearer ones out of view', (t) => {
  // The ten nearest are behind the camera, out of view.
  const pass = meshPass(t, {
    vehicles: 30,
    cellsEach: 1,
    probe: () => 0,
    shown: (v) => v < 20,
  });
  pass.height.anchorFloors();
  const lats = pass.offers[0].cells.map(latOf);
  const firstHidden = lats.findIndex((lat) => lat < CAMERA.lat + 10.5 * 0.004);
  assert.equal(firstHidden, 20, 'the twenty in view first');
  assert.deepEqual(lats.slice(0, 20), [...lats.slice(0, 20)].sort((a, b) => a - b));
});

test('the cells offered are the nearest of all, not the first in the fleet', (t) => {
  const pass = meshPass(t, { vehicles: 1200, cellsEach: 1, probe: () => 0 });
  pass.height.anchorFloors();
  const offered = pass.offers[0].cells;
  assert.equal(offered.length, MESH_OFFER_PER_PASS);
  // The 512 nearest vehicles' cells: none farther.
  const farthestOffered = Math.max(...offered.map(latOf));
  assert.ok(farthestOffered < CAMERA.lat + 512.5 * 0.004, 'from the near end');
});

test('a cell already read costs no place: the budget reaches the unread ones', (t) => {
  const sampler = realisticSampler();
  const pass = meshPass(t, {
    vehicles: 900,
    cellsEach: 1,
    probe: sampler.probe,
    meshAt: sampler.cachedMeshFloor,
  });
  for (let poll = 0; poll < 5; poll += 1) pass.poll();
  assert.equal(sampler.readings.size, 5 * MESH_PROBES_PER_POLL, 'a full budget each poll');
  const unread = pass.offers.at(-1).cells.filter((cell) => !sampler.readings.has(cell));
  const nearestUnread = Math.min(...unread.map(latOf));
  assert.ok([...sampler.readings].every((cell) => latOf(cell) <= nearestUnread));
});

test('a partial take leaves only the rest of the budget', (t) => {
  // More cells than one pass offers, so a pass cannot have walked them all.
  // Each call probes the first cells not yet probed this poll.
  let takes = [10, 0, 5];
  const pass = meshPass(t, {
    vehicles: 600,
    cellsEach: 1,
    probe: (cells, max, attempted) => {
      let take = Math.min(max, takes.shift() ?? 0);
      for (const cell of cells)
        if (take > 0 && !attempted.has(cell.cell)) {
          attempted.add(cell.cell);
          take -= 1;
        }
    },
  });
  pass.height.anchorFloors();
  t.mock.timers.tick(1000);
  t.mock.timers.tick(1000);
  t.mock.timers.tick(1000);
  assert.deepEqual(
    pass.offers.map((offer) => offer.max),
    [40, 30, 30, 25],
  );
});

test('probes the sampler takes frames after the call still spend the poll’s budget', (t) => {
  // The sampler takes one probe at once and the rest a frame each: here
  // nine more land before the reread, and its call has the rest.
  let pending = null;
  const pass = meshPass(t, {
    vehicles: 600,
    cellsEach: 1,
    probe: (cells, max, attempted) => {
      const unprobed = cells.filter((cell) => !attempted.has(cell.cell));
      attempted.add(unprobed[0].cell);
      pending = { cells: unprobed.slice(1, max), attempted };
    },
  });
  pass.height.anchorFloors();
  assert.equal(pass.offers.at(-1).max, MESH_PROBES_PER_POLL);
  for (const cell of pending.cells.slice(0, 9)) pending.attempted.add(cell.cell);
  t.mock.timers.tick(1000);
  assert.equal(pass.offers.at(-1).max, MESH_PROBES_PER_POLL - 10);
});

test('a cell is tried once a poll, and one that gives no reading rests', (t) => {
  // Nothing reads here: a quay under a cliff, every reading refused.
  const sampler = realisticSampler(() => false);
  const pass = meshPass(t, {
    vehicles: 10,
    cellsEach: 1,
    probe: sampler.probe,
    meshAt: sampler.cachedMeshFloor,
  });
  const perPoll = [];
  for (let poll = 0; poll < 6; poll += 1) {
    const before = [...sampler.probes.values()].reduce((a, b) => a + b, 0);
    pass.poll();
    perPoll.push([...sampler.probes.values()].reduce((a, b) => a + b, 0) - before);
  }
  // Each of the ten once in polls 1 and 2, then resting 1 poll, then 3.
  assert.deepEqual(perPoll, [10, 10, 0, 10, 0, 0]);
});

test('missed cells near the camera cannot hold a deck farther off unread', (t) => {
  // The 45 nearest cells never read; the 6 farthest are the deck.
  const sampler = realisticSampler((cell) => latOf(cell.cell) > CAMERA.lat + 45.5 * 0.004);
  const pass = meshPass(t, {
    vehicles: 51,
    cellsEach: 1,
    probe: sampler.probe,
    meshAt: sampler.cachedMeshFloor,
  });
  for (let poll = 0; poll < 3; poll += 1) pass.poll();
  assert.equal(sampler.readings.size, 6, 'the deck is read by the third poll');
});

test('globe stacks and high cameras build no mesh queue', (t) => {
  const globe = meshPass(t, {
    vehicles: 10,
    cellsEach: 1,
    probe: () => 0,
    globe: 'terrain',
  });
  globe.poll();
  assert.equal(globe.offers.length, 0);
});

test('a camera above the sampler’s reach builds no mesh queue', (t) => {
  const high = meshPass(t, {
    vehicles: 10,
    cellsEach: 1,
    probe: () => 0,
    cameraM: MESH_SAMPLE_MAX_CAMERA_M + 1,
  });
  high.poll();
  assert.equal(high.offers.length, 0);
});

test('a pass that could not probe leaves the budget to the next one', (t) => {
  let settled = false;
  // Takes as many as it may, as a sampler with cells enough to probe does.
  const probe = (cells, max, attempted) => {
    for (const cell of cells.slice(0, max)) attempted.add(cell.cell);
  };
  const pass = meshPass(t, {
    vehicles: 100,
    cellsEach: 1,
    probe,
    settled: () => settled,
  });
  pass.height.anchorFloors();
  assert.equal(pass.offers.length, 0, 'still streaming: nothing asked');
  settled = true; // the tiles have streamed by the first reread
  t.mock.timers.tick(1000);
  assert.equal(pass.offers.at(-1).max, MESH_PROBES_PER_POLL, 'nothing spent');
  const asked = pass.offers.length;
  t.mock.timers.tick(1000);
  assert.equal(pass.offers.length, asked, 'the budget is spent until the next poll');
});

test('once a pass has walked every cell with budget to spare, the poll rests', (t) => {
  // Everything near is read: the sampler walks it all and takes nothing.
  const sampler = realisticSampler();
  const pass = meshPass(t, {
    vehicles: 300,
    cellsEach: 1,
    probe: sampler.probe,
    meshAt: sampler.cachedMeshFloor,
  });
  for (let v = 0; v < 300; v += 1)
    sampler.readings.add(keyOf(CAMERA.lat + (300 - v) * 0.004, CAMERA.lon));
  pass.poll();
  assert.equal(pass.offers.length, 1, 'one pass, not one per reread');
  pass.poll();
  assert.equal(pass.offers.length, 2, 'and again the next poll');
});

test('where each vehicle is comes before where it has been', (t) => {
  // Three cells a vehicle: two of its path behind, then its newest report.
  const pass = meshPass(t, { vehicles: 50, cellsEach: 3, probe: () => 0 });
  pass.height.anchorFloors();
  const lons = pass.offers[0].cells.slice(0, 50).map((cell) => Number(cell.split(',')[1]));
  const ownLon = Number((CAMERA.lon + 2 * 0.002).toFixed(3));
  assert.ok(lons.every((lon) => lon === ownLon), 'all fifty own cells first');
});

test('cells already read do not hide the ones past the first offer', (t) => {
  // 600 cells read near the camera, and a deck of six farther off.
  const sampler = realisticSampler();
  const pass = meshPass(t, {
    vehicles: 606,
    cellsEach: 1,
    probe: sampler.probe,
    meshAt: sampler.cachedMeshFloor,
  });
  for (let v = 6; v < 606; v += 1)
    sampler.readings.add(keyOf(CAMERA.lat + (606 - v) * 0.004, CAMERA.lon));
  pass.poll();
  assert.equal(sampler.readings.size, 606, 'the deck is read in the first poll');
});

test('a cell out of reach is not rested: it is read as soon as it is near', (t) => {
  let near = false;
  const sampler = realisticSampler(() => true, () => near);
  const pass = meshPass(t, {
    vehicles: 5,
    cellsEach: 1,
    probe: sampler.probe,
    meshAt: sampler.cachedMeshFloor,
  });
  for (let poll = 0; poll < 6; poll += 1) pass.poll();
  assert.equal(sampler.readings.size, 0);
  near = true; // the camera arrives
  pass.poll();
  assert.equal(sampler.readings.size, 5, 'read in the first poll near them');
});

test('no mesh queue while the drawn surface is still streaming', (t) => {
  const pass = meshPass(t, {
    vehicles: 10,
    cellsEach: 1,
    probe: () => 0,
    settled: () => false,
  });
  pass.poll();
  assert.equal(pass.offers.length, 0);
});

test('the layer’s camera gate is the sampler’s own', () => {
  assert.equal(MESH_SAMPLE_MAX_CAMERA_M, MESH_SAMPLER_MAX_CAMERA_HEIGHT_M);
});

test('a cell turned warm in a reread is probed that poll, though another left', (t) => {
  // Everything read but vehicle 0's cell, whose terrain is still on its way.
  const sampler = realisticSampler();
  const first = keyOf(CAMERA.lat + 20 * 0.004, CAMERA.lon);
  const cold = new Set([first]);
  const pass = meshPass(t, {
    vehicles: 20,
    cellsEach: 1,
    probe: sampler.probe,
    meshAt: sampler.cachedMeshFloor,
    cold,
  });
  for (let v = 1; v < 20; v += 1)
    sampler.readings.add(keyOf(CAMERA.lat + (20 - v) * 0.004, CAMERA.lon));
  pass.height.anchorFloors();
  assert.equal(sampler.readings.has(first), false, 'cold: not asked yet');
  // Its terrain lands, and vehicle 19 leaves: as many warm cells as before.
  cold.clear();
  const leaving = pass.state._vehicles.get('trafiklab-sl:19');
  pass.state._vehicles.delete(leaving.key);
  pass.state._visible.delete(leaving);
  t.mock.timers.tick(1000);
  assert.equal(sampler.readings.has(first), true, 'read in the same poll');
});

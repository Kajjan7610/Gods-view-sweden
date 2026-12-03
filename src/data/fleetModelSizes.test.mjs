// Swedish fork: the fleet size table (fleetModelSizes.json) sizes an icon
// before the fleet set, every GLB, is fetched (it is only once a model could
// be drawn). These pin it to the set it is written from
// (scripts/build-fleet-model-sizes.mjs) and to what the loaded set gives.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fleetModelSizes,
  resolveTransit,
  vesselModelLengthM,
  vesselModelSpec,
} from './fleetModels.js';
import { fleetModelSizeTable } from '../../scripts/build-fleet-model-sizes.mjs';

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const DIR = path.join(ROOT, 'public', 'models', 'fleet');
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const catalog = json(path.join(DIR, 'catalog.json'));
const types = json(path.join(DIR, 'types.json'));
const TABLE = path.join(ROOT, 'src', 'data', 'fleetModelSizes.json');

test('the committed table is the one the script writes from the set', () => {
  assert.deepEqual(
    json(TABLE),
    fleetModelSizeTable(catalog, types),
    'run node scripts/build-fleet-model-sizes.mjs',
  );
});

test('the table is a few kilobytes and names no model file to fetch', () => {
  const text = fs.readFileSync(TABLE, 'utf8');
  assert.ok(text.length < 10_000, `${text.length} bytes`);
  assert.doesNotMatch(text, /\.glb/);
});

test('a transit or rail vehicle resolves as the loaded set resolves it', () => {
  const { types: sized } = fleetModelSizes();
  const same = (vehicle) =>
    assert.deepEqual(
      resolveTransit(sized, vehicle),
      resolveTransit(types, vehicle),
      JSON.stringify(vehicle),
    );
  for (const routeType of Object.keys(types.transit.route_types))
    same({ routeType });
  for (const mode of Object.keys(types.transit.modes)) same({ mode });
  for (const railCategory of Object.keys(types.transit.rail))
    for (const railMode of ['rail', 'metro', 'tram', undefined])
      same({ railCategory, railMode });
  same({});
});

test('a vessel is drawn at the length the loaded set gives it', () => {
  const sized = fleetModelSizes();
  const full = { catalog, types };
  for (let code = 0; code < 100; code++)
    for (const length of [undefined, 0, 9, 16, 45, 100, 155, 210, 320, 600])
      for (const beam of [undefined, 10, 25])
        for (const name of ['', 'LNG CARRIER', 'HOEGH TARGET']) {
          const vessel = { type: String(code), mmsi: '265000001', length };
          Object.assign(vessel, { beam, name });
          const spec = vesselModelSpec(full, vessel);
          const want = spec ? spec.length : null;
          for (const set of [sized, full]) {
            const got = vesselModelLengthM(set, vessel);
            if (want === null) assert.equal(got, null);
            else
              assert.ok(
                Math.abs(got - want) < 1e-9 * want,
                `${JSON.stringify(vessel)}: ${got} vs ${want}`,
              );
          }
        }
});

test('a mark, a virtual aid or a station has no ship length', () => {
  const sized = fleetModelSizes();
  assert.equal(vesselModelLengthM(sized, { virtual: true, type: '70' }), null);
  assert.equal(
    vesselModelLengthM(sized, { type: 'Cardinal Mark N', mmsi: '992651001' }),
    null,
  );
  assert.equal(vesselModelLengthM(sized, { mmsi: '002655001' }), null);
  // No type and no length: the default vessel as built.
  assert.equal(
    vesselModelLengthM(sized, {}),
    catalog[types.default_vessel].length,
  );
});

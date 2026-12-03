#!/usr/bin/env node
/**
 * Swedish fork: write `src/data/fleetModelSizes.json`, the part of the fleet
 * model set (`public/models/fleet/`) a vehicle's drawn size is reckoned from:
 * the transit and vessel type tables of its `types.json`, and the built
 * length of every model the vessel table names, from its `catalog.json`
 * (each GLB's own bounds, checked against the GLB by
 * src/data/fleetModels.test.mjs).
 *
 *   node scripts/build-fleet-model-sizes.mjs
 *
 * The layers fetch the set itself, every GLB, only once a model could be
 * drawn (askModelSet in the transit, rail and vessels rendering); with this
 * table an icon grows to its true size before that, so no model is fetched
 * to learn its size (fleetModelSizes in src/data/fleetModels.js). Run it
 * whenever `catalog.json` or `types.json` changes; the unit suite
 * (src/data/fleetModelSizes.test.mjs) fails on a table that no longer
 * matches the set.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { projectRoot } from './project-root.mjs';

/**
 * The size table of a fleet set: `{lengths, transit, vessels,
 * default_vessel}`. `transit` holds what `resolveTransit` reads (the mode,
 * route type and rail tables and the default, each a model and the length it
 * is drawn at); `vessels` and `default_vessel` are the vessel table as
 * `resolveVessel` reads it; `lengths` the catalog length (m) of every model
 * that table names, by name, for a vessel drawn as built.
 * @param {object} catalog Parsed `catalog.json`.
 * @param {object} types Parsed `types.json`.
 * @returns {{lengths: Record<string, number>, transit: object,
 *   vessels: object[], default_vessel: string}}
 */
export function fleetModelSizeTable(catalog, types) {
  const names = new Set([types.default_vessel]);
  for (const group of types.vessels)
    for (const rule of group.rules) names.add(rule.model);
  const lengths = {};
  for (const name of [...names].sort()) {
    const model = catalog[name];
    // A name the catalog lacks is drawn as the default vessel.
    if (!model) continue;
    // fleetModelSpec draws an 'other' model as built whatever its length;
    // vesselModelLengthM reads no category from this table.
    if (model.category === 'other')
      throw new Error(`${name}: a vessel model in category 'other'`);
    if (!(model.length > 0)) throw new Error(`${name}: no length`);
    lengths[name] = model.length;
  }
  if (!lengths[types.default_vessel])
    throw new Error(`${types.default_vessel}: the default vessel has no model`);
  const { modes, route_types, rail } = types.transit;
  return {
    lengths,
    transit: { modes, route_types, rail, default: types.transit.default },
    vessels: types.vessels,
    default_vessel: types.default_vessel,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = projectRoot(import.meta.url);
  const dir = path.join(root, 'public', 'models', 'fleet');
  const read = async (name) =>
    JSON.parse(await readFile(path.join(dir, name), 'utf8'));
  const table = fleetModelSizeTable(
    await read('catalog.json'),
    await read('types.json'),
  );
  const out = path.join(root, 'src', 'data', 'fleetModelSizes.json');
  const text = await prettier.format(JSON.stringify(table), {
    ...(await prettier.resolveConfig(out)),
    filepath: out,
  });
  await writeFile(out, text);
  console.log(
    `Wrote ${path.relative(root, out).split(path.sep).join('/')}: ${Object.keys(table.lengths).length} vessel model lengths, ${(Buffer.byteLength(text) / 1024).toFixed(1)} KB.`,
  );
}

// src/ui/mapTiles.test.mjs — the card maps' tiles use the same Web
// Mercator position as the rest of the app (stories' thumbnails).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cardImagery,
  pinMap,
  legacyPinMap,
  setCardImagery,
  TILE_MAX_LAT,
  tileBlock,
} from './mapTiles.js';
import * as attribution from '../maps/attribution.js';
import {
  ESRI_IMAGERY_CARD_CREDIT,
  ESRI_IMAGERY_CREDIT,
  ESRI_TILES,
  esriCardImagery,
} from '../maps/attribution.js';
import { tilePosition } from '../stories/thumbs.js';

test('the tile block centres on the shared Web Mercator position, to the edge of the map', () => {
  for (const [lat, lon, zoom] of [
    [30.2672, -97.7431, 13],
    [-33.86, 151.21, 9],
    [85.04, 0, 10],
    [-85.04, 179.99, 10],
  ]) {
    const { x, y } = tilePosition(lon, lat, zoom);
    const block = tileBlock(lat, lon, zoom);
    const centre = block.find(
      (tile) =>
        tile.left <= 0 && tile.left > -256 && tile.top <= 0 && tile.top > -256,
    );
    assert.equal(
      centre?.key,
      `${zoom}/${Math.floor(x)}/${Math.floor(y)}`,
      `${lat}, ${lon}`,
    );
  }
  // Near the pole the map's own limit (85.0511°) holds, not a rounder 85°.
  const near = pinMap(85.04, 0, 10);
  const centre = tileBlock(near.lat, near.lon, near.zoom).find(
    (tile) =>
      tile.left <= 0 && tile.left > -256 && tile.top <= 0 && tile.top > -256,
  );
  assert.equal(centre?.key, '10/512/0');
});

test('pin maps retain both tile limits and reject polar positions', () => {
  for (const sign of [-1, 1]) {
    const edge = sign * TILE_MAX_LAT;
    assert.equal(pinMap(edge, 10)?.lat, edge);
    const outside = sign * (TILE_MAX_LAT + 0.000001);
    assert.equal(pinMap(outside, 10), null);
    assert.equal(legacyPinMap(`card-map:13/${outside}/10`), null);
  }
});

// Swedish fork: Esri's imagery only with an ArcGIS key (maps/attribution.js),
// and never its place names. The tests run without a key.
test('card imagery is none without an ArcGIS key until the map sources name other', () => {
  const fallback = cardImagery();
  assert.equal(fallback, null, 'no Esri imagery without a key');
  const releaseCustom = setCardImagery({
    tiles: 'https://imagery.example/{z}/{y}/{x}.jpg',
    credit: 'Example',
  });
  const custom = cardImagery();
  assert.equal(custom.tiles, 'https://imagery.example/{z}/{y}/{x}.jpg');
  assert.equal(custom.labels, null, 'no Esri place names');
  assert.equal(custom.creditFull, 'Example');
  assert.equal(custom.labelsCredit, 'Example');
  assert.equal(custom.labelsCreditFull, 'Example');
  assert.throws(() => setCardImagery({}), TypeError);
  assert.throws(() => setCardImagery({ tiles: 1 }), TypeError);
  assert.equal(cardImagery(), custom);
  const releaseNone = setCardImagery(null);
  assert.equal(cardImagery(), null);
  releaseCustom();
  assert.equal(cardImagery(), null, 'a release once replaced changes nothing');
  releaseNone();
  assert.equal(cardImagery(), fallback);
  const releaseDefault = setCardImagery(undefined);
  assert.equal(cardImagery(), fallback);
  releaseDefault();
  assert.equal(cardImagery(), fallback);
});

test('Esri card imagery is the keyed tiles with Esri’s credit, only with an ArcGIS key', (t) => {
  for (const token of [undefined, null, '', '   '])
    assert.equal(esriCardImagery(token), null, JSON.stringify(token));
  const keyed = esriCardImagery(' test-key ');
  assert.deepEqual(keyed, {
    tiles: `${ESRI_TILES}?token=test-key`,
    credit: ESRI_IMAGERY_CARD_CREDIT,
    creditFull: ESRI_IMAGERY_CREDIT,
  });
  t.after(setCardImagery(keyed));
  const look = cardImagery();
  assert.equal(look.labels, null, 'no place names over it');
  assert.equal(look.labelsCredit, ESRI_IMAGERY_CARD_CREDIT);
  assert.equal(look.labelsCreditFull, ESRI_IMAGERY_CREDIT);
  const block = tileBlock(60, 15, 12, look.tiles);
  assert.equal(block.length, 9);
  for (const tile of block)
    assert.match(
      tile.src,
      /^https:\/\/ibasemaps-api\.arcgis\.com\/arcgis\/rest\/services\/World_Imagery\/MapServer\/tile\/12\/\d+\/\d+\?token=test-key$/,
    );
});

test('no Esri tiles are offered from the keyless service, place names included', () => {
  assert.equal('ESRI_PLACES_TILES' in attribution, false);
  for (const [name, value] of Object.entries(attribution))
    if (typeof value === 'string')
      assert.doesNotMatch(value, /arcgisonline\.com/, name);
});

test('a stopped owner of card imagery leaves the others: the newest still running is drawn', (t) => {
  // Swedish fork: an owner with tiles under the rest, since the default
  // imagery is none without an ArcGIS key, as the owners' null is.
  const base = { tiles: '/base/{z}/{y}/{x}', credit: 'Base' };
  t.after(setCardImagery(base));
  const releaseOld = setCardImagery(null);
  t.after(releaseOld);
  const releaseNew = setCardImagery(null);
  t.after(releaseNew);
  releaseOld();
  assert.equal(cardImagery(), null);
  releaseNew();
  assert.equal(cardImagery().tiles, base.tiles);

  const releaseCustom = setCardImagery({
    tiles: '/a/{z}/{y}/{x}',
    credit: 'A',
  });
  t.after(releaseCustom);
  const releaseNone = setCardImagery(null);
  t.after(releaseNone);
  releaseNone();
  assert.equal(cardImagery().tiles, '/a/{z}/{y}/{x}');
  releaseCustom();
  assert.equal(cardImagery().tiles, base.tiles);
});

test('the expanded label credit falls back to the full imagery credit', (t) => {
  const release = setCardImagery({
    tiles: '/b/{z}/{y}/{x}',
    labels: '/l/{z}/{y}/{x}',
    credit: 'Atlas',
    creditFull: 'Atlas, Survey A and Survey B',
  });
  t.after(release);
  assert.equal(cardImagery().labelsCreditFull, 'Atlas, Survey A and Survey B');
});

test('a tile address fills every repeat of a placeholder', () => {
  const block = tileBlock(35, -108, 8, '/tiles/{z}/{x}/{y}?matrix={z}');
  assert.equal(block.length, 9);
  for (const tile of block) {
    const [z, x, y] = tile.key.split('/');
    assert.equal(tile.src, `/tiles/${z}/${x}/${y}?matrix=${z}`);
  }
});

test('card imagery without a credit is refused', (t) => {
  const before = cardImagery();
  for (const credit of [undefined, '', '  ']) {
    assert.throws(() => {
      t.after(setCardImagery({ tiles: '/t/{z}/{y}/{x}', credit }));
    }, TypeError);
  }
  assert.equal(cardImagery(), before);
});

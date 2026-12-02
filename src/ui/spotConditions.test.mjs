import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  hazardsNear,
  measuresPrecipitation,
  weatherFacts,
  weatherLook,
} from './spotConditions.js';

test('an omitted weather code stays unknown while WMO zero means clear', () => {
  assert.equal(weatherLook(null).label, 'Conditions unknown');
  assert.equal(weatherLook(0).label, 'Clear');
});

test('a wildfire is placed at its card anchor, not its first ring', async (t) => {
  // Two polygons: the larger one, far from the first, carries the anchor.
  const square = (lon, lat, size) => [
    [
      [lon, lat],
      [lon + size, lat],
      [lon + size, lat + size],
      [lon, lat + size],
      [lon, lat],
    ],
  ];
  t.mock.method(globalThis, 'fetch', async (url) =>
    String(url) === '/api/fire-perimeters'
      ? Response.json({
          rows: [
            {
              stableId: 'fire',
              name: 'Fixture Fire',
              acres: 1200,
              containedPct: 30,
              updatedTime: Date.now() - 3600000,
              polygons: [square(-110, 35, 0.01), square(-108, 35, 0.2)],
            },
          ],
        })
      : new Response('down', { status: 503 }),
  );
  const near = await hazardsNear(35.1, -107.9, 30, { force: true });
  const fires = near.filter(({ kind }) => kind === 'wildfire');
  assert.equal(fires.length, 1);
  assert.equal(fires[0].title, 'Fixture Fire');
  assert.ok(fires[0].distanceKm < 5, `${fires[0].distanceKm} km`);
});

test('Swedish fork: a card that measures its own precipitation shows no second reading from the brief', () => {
  // An SMHI station's card read "0,4 mm senaste timmen" from the station and,
  // below it, "0,2 mm" from the weather brief with no period or source.
  const now = { windKph: 18, cloudCoverPct: 40, precipitationMm: 0.2 };
  const labels = (facts) => facts.map((fact) => fact.label);
  assert.deepEqual(labels(weatherFacts(now)), [
    'Wind',
    'Cloud',
    'Precipitation',
  ]);
  assert.deepEqual(labels(weatherFacts(now, { precipitation: false })), [
    'Wind',
    'Cloud',
  ]);
  const station = {
    facts: [
      { field: 'airTempC', label: 'Air temperature', value: '3.9 °C' },
      {
        field: 'precipitationMmLastHour',
        label: 'Precipitation',
        value: '0.4 mm last hour',
      },
    ],
  };
  assert.equal(measuresPrecipitation(station), true);
  assert.equal(
    measuresPrecipitation({ facts: station.facts.slice(0, 1) }),
    false,
  );
  assert.equal(measuresPrecipitation(null), false);
});

test('Swedish fork: the Context card hands the brief its own precipitation flag', () => {
  // The views are read as source, as entityCardControls.test.mjs reads them.
  const view = (file) =>
    readFileSync(new URL(`./views/panels/${file}`, import.meta.url), 'utf8');
  assert.match(
    view('EntityCard.vue'),
    /<SpotConditions\b[^>]*:own-precipitation="measuresPrecipitation\(card\)"/,
  );
  assert.match(
    view('SpotConditions.vue'),
    /weatherFacts\(weather\.value, \{ precipitation: !props\.ownPrecipitation \}\)/,
  );
});

// Swedish fork: OpenAQ's `owner` is "the organization or individual
// responsible for the station". For a low-cost sensor that can be a private
// person, at the exact coordinates of their home, so a sensor's owner is
// neither kept nor shown: not in its tooltips, not in its records. Its
// network, its licence and the licence's holder are, as for every station.
import assert from 'node:assert/strict';
import test from 'node:test';

import { createAirQualityLayer } from './index.js';
import { normalizeOpenAqLatest, normalizeOpenAqLocations } from './openAq.js';
import { interpretHourly } from './interpretation.js';
import { fromDegrees } from '../../geo/ellipsoid.js';
import { bindFakeDraw } from '../../testSupport/fakeDrawPort.mjs';

const NOW = Date.parse('2026-11-28T12:00:00Z');
const PERSON = 'Anna Andersson';
const LICENCE = {
  name: 'CC BY 4.0',
  attribution: { name: 'AirGradient', url: 'https://www.airgradient.com' },
};
/** An OpenAQ location in Uppsala, as its API lists it. */
const location = {
  id: 4711,
  name: 'Uppsala Kvarngärdet',
  coordinates: { latitude: 59.8708, longitude: 17.6501 },
  country: { code: 'SE', name: 'Sweden' },
  locality: 'Uppsala',
  owner: { name: PERSON },
  provider: { name: 'AirGradient' },
  sensors: [{ id: 9, parameter: { name: 'pm25', units: 'µg/m³' } }],
  licenses: [LICENCE],
};

test('OpenAQ keeps a monitor’s owner and never a low-cost sensor’s; network and licence stay', () => {
  for (const [metadata, owner] of [
    [{ isMonitor: true }, PERSON],
    [{ isMonitor: false }, ''],
    // Not said to be a monitor: a sensor, as the layer takes it.
    [{}, ''],
  ]) {
    const [station] = normalizeOpenAqLocations([{ ...location, ...metadata }]);
    assert.equal(station.owner, owner, JSON.stringify(metadata));
    assert.equal(station.network, 'AirGradient');
    assert.deepEqual(station.licenses, [
      {
        name: 'CC BY 4.0',
        attribution: 'AirGradient',
        url: 'https://www.airgradient.com',
      },
    ]);
    const [reading] = normalizeOpenAqLatest(
      station,
      [
        {
          locationsId: 4711,
          sensorsId: 9,
          value: 8,
          datetime: { utc: new Date(NOW - 600_000).toISOString() },
        },
      ],
      NOW,
    );
    assert.equal(reading.owner, owner);
    assert.equal(reading.network, 'AirGradient');
  }
});

/** One PM2.5 hour at a station of a host's network. */
const hour = (id, lat, lon, extra) =>
  interpretHourly({
    id: `community:${id}:PM2.5`,
    provider: 'community',
    stationId: id,
    name: `Station ${id}`,
    zone: 'Uppsala',
    lat,
    lon,
    parameter: 'PM2.5',
    scale: 'PM2.5',
    units: 'µg/m³',
    value: 8,
    kind: 'observation',
    averagingMinutes: 60,
    observedMs: Date.now() - 20 * 60_000,
    network: 'AirGradient',
    licenses: [{ name: 'CC BY 4.0', attribution: 'AirGradient' }],
    label: '',
    ...extra,
  });

test('the layer names no low-cost sensor’s owner, in its tooltips or its records', async () => {
  const viewer = { canvas: { clientWidth: 800, clientHeight: 600 } };
  bindFakeDraw(viewer, {
    camera: {
      on: () => () => {},
      viewRectangle: () => ({ west: 17, south: 59, east: 19, north: 61 }),
    },
    query: {
      pickEllipsoid: (x, y) =>
        fromDegrees(17.65 + (x - 400) * 0.001, 59.87 + (300 - y) * 0.001),
      isOccluded: () => false,
    },
  });
  const rows = [
    // A host's rows that still carry an owner for a sensor.
    hour('sensor', 59.8708, 17.6501, { monitor: false, owner: PERSON }),
    hour('monitor', 59.9, 17.7, { monitor: true, owner: 'Uppsala kommun' }),
  ];
  const layer = createAirQualityLayer({
    source: {
      definitions: [
        {
          id: 'community',
          title: 'Uppsala',
          label: 'Air quality · Uppsala',
          network: 'AirGradient',
          parameters: ['PM2.5'],
        },
      ],
      getSnapshot: async () => rows,
    },
    overlayHost: { setEntries() {}, setVisible() {}, clearSource() {} },
  });
  layer.init(viewer);
  layer.setParams({ view: 'PM2.5' });
  layer.enable();
  await layer.update();
  await new Promise((resolve) => setImmediate(resolve));

  const items = layer.getRowControls().list.items;
  const sensorRow = items.find((item) => item.id === 'community:sensor:PM2.5');
  const monitorRow = items.find(
    (item) => item.id === 'community:monitor:PM2.5',
  );
  assert.doesNotMatch(sensorRow.title, new RegExp(PERSON));
  assert.match(
    sensorRow.title,
    / · Uppsala · AirGradient · Low-cost sensor · /,
  );
  assert.match(
    sensorRow.title,
    /AirGradient · Licence: CC BY 4\.0 \(AirGradient\)$/,
  );
  assert.match(
    monitorRow.title,
    / · Uppsala · Uppsala kommun · Reference monitor · /,
  );

  layer.setParams({ station: 'community:sensor:PM2.5' });
  const { result } = layer.getRowControls().summary;
  assert.doesNotMatch(result.title, new RegExp(PERSON));
  assert.match(
    result.title,
    /AirGradient · Licence: CC BY 4\.0 \(AirGradient\)$/,
  );
  assert.equal(result.lines.length, 2);
  assert.match(result.lines[0].text, /^Low-cost sensor · AirGradient · /);
  assert.equal(result.lines[1].text, 'Licence: CC BY 4.0 (AirGradient)');
  layer.setParams({ station: 'community:monitor:PM2.5' });
  assert.match(
    layer.getRowControls().summary.result.title,
    / · Uppsala kommun · AirGradient · Licence/,
  );

  const records = layer.getAnalystRecords();
  assert.equal(
    records.find((record) => record.id === 'community:sensor:PM2.5').owner,
    null,
  );
  assert.equal(
    records.find((record) => record.id === 'community:monitor:PM2.5').owner,
    'Uppsala kommun',
  );
  layer.destroy();
});

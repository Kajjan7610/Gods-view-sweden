// The Transit selection card follows the UI language. The copy builder
// stays free of i18n (AI tools import policy.js); the browser hands it t().
import test from 'node:test';
import assert from 'node:assert/strict';
import { setLocale, t } from '../../i18n/index.js';
import { buildTransitSelectionCopy, transitDelayBand } from './policy.js';

const feed = { name: 'Metro Transit', region: 'Minneapolis–St Paul, MN' };
const now = 1_788_936_960_000;
const record = {
  id: 'T1',
  label: 'T1',
  routeId: 'Blue',
  lat: 44.9,
  lon: -93.4,
  bearing: 248,
  speedMps: 11.2,
  timestamp: 1_788_936_900,
  timestampSource: 'header',
  stopId: '57458',
  status: 'STOPPED_AT',
  occupancy: 'FEW_SEATS_AVAILABLE',
};

test('en: the copy is unchanged with and without the i18n t()', () => {
  setLocale('en');
  const plain = buildTransitSelectionCopy(feed, record, 'subway', now);
  assert.deepEqual(
    buildTransitSelectionCopy(feed, record, 'subway', now, null, null, t),
    plain,
  );
  assert.deepEqual(plain.details, [
    'Subway · Metro Transit · Minneapolis–St Paul, MN',
    'Reported 60 s ago (feed time)',
    'reported 40 km/h · reported hdg 248°',
    'Last report: stopped at stop 57458 · few seats available',
    'Shown at street level · depth not in the feed',
    'Vehicle T1',
  ]);
});

test('a report 90 seconds old reads as 1 minute, not 2', () => {
  setLocale('en');
  const line = (ageMs) =>
    buildTransitSelectionCopy(
      feed,
      {
        id: 'age',
        lat: 1,
        lon: 1,
        timestamp: Math.floor((now - ageMs) / 1000),
        timestampSource: 'vehicle',
      },
      'bus',
      now,
    ).details[1];
  assert.equal(line(89_000), 'Reported 89 s ago');
  assert.equal(line(90_000), 'Reported 1 min ago');
  assert.equal(line(120_000), 'Reported 2 min ago');
});

for (const locale of ['es', 'ru']) {
  test(`${locale}: the Transit card is in the UI language`, () => {
    setLocale(locale);
    try {
      const copy = buildTransitSelectionCopy(
        feed,
        record,
        'subway',
        now,
        null,
        null,
        t,
      );
      const text = [copy.title, ...copy.details].join(' | ');
      for (const english of [
        'Route',
        'Subway',
        'Reported',
        'reported',
        'Last report',
        'few seats',
        'street level',
        'Vehicle',
        'feed time',
      ])
        assert.ok(
          !text.includes(english),
          `${locale}: "${english}" in ${text}`,
        );
    } finally {
      setLocale('en');
    }
  });
}

test('a Trafikverket train card leads with its delay, last call and destination', () => {
  setLocale('en');
  const train = {
    ...record,
    status: null,
    stopId: null,
    occupancy: null,
    delayMinutes: 7,
    lastStation: 'Stockholm C',
    lastStationDeparted: true,
    destination: 'Uppsala C',
  };
  const { details } = buildTransitSelectionCopy(feed, train, 'rail', now);
  // After the mode line and the report age, which the builder splices in.
  assert.equal(details[2], '7 min late · departed Stockholm C');
  assert.equal(details[3], 'Towards Uppsala C');
  const early = buildTransitSelectionCopy(
    feed,
    { ...train, delayMinutes: -2, lastStationDeparted: false },
    'rail',
    now,
  );
  assert.equal(early.details[2], '2 min early · at Stockholm C');
  const onTime = buildTransitSelectionCopy(
    feed,
    { ...train, delayMinutes: 0, lastStation: null, destination: null },
    'rail',
    now,
  );
  assert.equal(onTime.details[2], 'On time');
  assert.equal(transitDelayBand({ delayMinutes: 2 }), null);
  assert.equal(transitDelayBand({ delayMinutes: 3 }), 'late');
  assert.equal(transitDelayBand({ delayMinutes: 15 }), 'very-late');
  assert.equal(transitDelayBand(record), null);
});

// Swedish fork: an SL vehicle id is a 16-digit number; the card names the
// vehicle by its label, or leaves the line out, never the bare number.
test('a vehicle id that is only a long number is not a card line', () => {
  setLocale('en');
  const sl = { name: 'SL', region: 'Stockholm' };
  const raw = { ...record, id: '9031001001004016', label: null };
  const lines = buildTransitSelectionCopy(sl, raw, 'bus', now).details;
  assert.ok(
    lines.every((line) => !/d{9,}/.test(line)),
    lines.join(' | '),
  );
  assert.ok(!lines.some((line) => line.startsWith('Vehicle')));
  const named = { ...raw, label: '4057' };
  const withLabel = buildTransitSelectionCopy(sl, named, 'bus', now).details;
  assert.ok(withLabel.includes('Vehicle 4057'), withLabel.join(' | '));
  const rawLabel = { ...record, id: 'T7', label: '9031001001004016' };
  const kept = buildTransitSelectionCopy(sl, rawLabel, 'bus', now).details;
  assert.ok(kept.includes('Vehicle T7'), kept.join(' | '));
});

test('Swedish fork: a Nordic feed’s region is said in the reader’s language', (context) => {
  context.after(() => setLocale('en'));
  setLocale('sv');
  const line = (region) =>
    buildTransitSelectionCopy(
      { name: 'Exempeltrafik', region },
      record,
      'bus',
      now,
      null,
      null,
      t,
    ).details[0];
  assert.equal(line('Norway'), 'Buss · Exempeltrafik · Norge');
  assert.equal(
    line('Helsinki, Finland'),
    'Buss · Exempeltrafik · Helsingfors, Finland',
  );
  // A Swedish county is the same in every language; feeds further away
  // keep the region as the catalog gives it.
  assert.equal(line('Uppsala län'), 'Buss · Exempeltrafik · Uppsala län');
  assert.equal(
    line('Minneapolis–St Paul, MN'),
    'Buss · Exempeltrafik · Minneapolis–St Paul, MN',
  );
});

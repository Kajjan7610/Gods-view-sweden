// Swedish fork: IATA flight numbers in the search box (flightNumbers.js),
// over a fake Flights layer whose records have the layer's analyst shape:
// the airline table, what is read as a flight number, which loaded callsigns
// are one, and the answers the search box lists and Enter picks. Offline:
// nothing here asks Wikidata or any other service.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AIRLINE_DESIGNATORS,
  callsignMatches,
  createFlightNumberLookup,
  parseFlightNumber,
} from './flightNumbers.js';
import { lookupMatches } from '../ui/entityLookup.js';
import { createOmnibar } from '../ui/omnibarRows.js';
import { setLocale } from '../i18n/index.js';

/** A loaded aircraft as the Flights layer's `getAnalystRecords` lists it. */
const aircraft = (icao24, callsign, lat = 59.65, lon = 17.92) => ({
  id: callsign || icao24,
  icao24,
  callsign,
  lat,
  lon,
  altitudeM: 3000,
  onGround: false,
});

/**
 * A Flights layer that lists `records`, beside Military Flights and Local
 * ADS-B layers that list theirs, with the counts the lookup reads them by:
 * how often each layer's module was asked for, and each Flights
 * `getAnalystRecords` call.
 */
function flightsLayer(records = [], { military = [], localAdsb = [] } = {}) {
  const reads = { module: 0, calls: [], military: 0, localAdsb: 0 };
  const module = {
    getAnalystRecords(maxCount) {
      reads.calls.push(maxCount);
      return records.slice(0, maxCount);
    },
  };
  const listing = (list) => ({
    getAnalystRecords: (maxCount) => list.slice(0, maxCount),
  });
  const lookup = createFlightNumberLookup({
    flights: () => {
      reads.module += 1;
      return module;
    },
    military: () => {
      reads.military += 1;
      return listing(military);
    },
    localAdsb: () => {
      reads.localAdsb += 1;
      return listing(localAdsb);
    },
  });
  return { lookup, reads, records };
}

const SAS1415 = aircraft('4ac9e1', 'SAS1415');

test('the table maps two-character IATA codes to three-letter ICAO designators, frozen', () => {
  const rows = Object.entries(AIRLINE_DESIGNATORS);
  assert.equal(rows.length, 69);
  assert.ok(Object.isFrozen(AIRLINE_DESIGNATORS));
  for (const [iata, designators] of rows) {
    assert.match(iata, /^[A-Z0-9]{2}$/, iata);
    assert.match(iata, /[A-Z]/, `${iata} holds a letter`);
    assert.ok(Array.isArray(designators) && designators.length, iata);
    assert.ok(Object.isFrozen(designators), `${iata} is frozen`);
    for (const icao of designators) assert.match(icao, /^[A-Z]{3}$/, iata);
    assert.equal(new Set(designators).size, designators.length, iata);
  }
  assert.deepEqual(AIRLINE_DESIGNATORS.SK, ['SAS', 'SZS', 'SVS']);
  assert.deepEqual(AIRLINE_DESIGNATORS.DY, ['NOZ']);
  assert.deepEqual(AIRLINE_DESIGNATORS.D8, ['NSZ']);
  assert.deepEqual(AIRLINE_DESIGNATORS.FR, ['RYR', 'MAY', 'RYS', 'RUK', 'LDA']);
  assert.deepEqual(AIRLINE_DESIGNATORS.U2, ['EZY', 'EJU', 'EZS']);
  assert.deepEqual(AIRLINE_DESIGNATORS.W6, ['WZZ']);
  assert.deepEqual(AIRLINE_DESIGNATORS['6B'], ['BLX']);
  // Left out: Enter Air (the road E4), codes no longer flown, and the
  // designators whose callsigns were not verified.
  for (const iata of ['E4', 'RV', 'KV', 'BO', 'LV', 'TF'])
    assert.ok(!Object.hasOwn(AIRLINE_DESIGNATORS, iata), iata);
  for (const [iata, icao] of [
    ['SK', 'BRX'],
    ['SK', 'BCY'],
    ['AY', 'FCM'],
    ['LH', 'DLA'],
    ['LX', 'OAW'],
    ['BA', 'CFE'],
    ['DY', 'NSZ'],
    ['D8', 'NOZ'],
    ['W6', 'WMT'],
  ])
    assert.ok(!AIRLINE_DESIGNATORS[iata].includes(icao), `${iata} ${icao}`);
});

test('a flight number is read with or without a space, in any case', () => {
  const read = (iata, number, suffix = '') => ({ iata, number, suffix });
  for (const [text, expected] of [
    ['SK1415', read('SK', '1415')],
    ['sk 1415', read('SK', '1415')],
    ['SK 1415', read('SK', '1415')],
    ['  SK1415 ', read('SK', '1415')],
    ['DY4321', read('DY', '4321')],
    ['D8 2860', read('D8', '2860')],
    ['W6 1234', read('W6', '1234')],
    ['U2 1234', read('U2', '1234')],
    ['FR 123', read('FR', '123')],
    // Leading zeros are kept as typed; a callsign is compared without them.
    ['SK0001', read('SK', '0001')],
    ['SK1415A', read('SK', '1415', 'A')],
    // Full-width forms read as the letters and digits they are (NFKC).
    ['ＳＫ１４１５', read('SK', '1415')],
  ])
    assert.deepEqual(parseFlightNumber(text), expected, text);
});

test('anything else is not a flight number', () => {
  assert.ok(!Object.hasOwn(AIRLINE_DESIGNATORS, 'RV'), 'RV is no airline');
  for (const text of [
    'Västerås',
    'SAS1415',
    '4ac9e1',
    'Rv 40',
    'Kv 12',
    'Bo01',
    'E4',
    'E45',
    'SK12345',
    'ZZ123',
    '',
    '   ',
    'SK',
    '12 345',
    'kl 14.15',
    'DK-2770',
    'SK 14:15',
    'SK1415AB',
    // One space at most, between the airline and the number.
    'SK  1415',
    'S K1415',
    'flights near SK1415',
    null,
    undefined,
    1415,
  ])
    assert.equal(parseFlightNumber(text), null, String(text));
  // No more than MAX_LINE_CHARS is read.
  assert.deepEqual(parseFlightNumber(`${' '.repeat(194)}SK1415`), {
    iata: 'SK',
    number: '1415',
    suffix: '',
  });
  assert.equal(parseFlightNumber(`${' '.repeat(195)}SK1415`), null);
});

test('a loaded callsign is the flight number only with its designator, number and letter', () => {
  const sk1415 = parseFlightNumber('SK1415');
  for (const callsign of ['SAS1415', 'SZS1415', 'SVS1415', ' sas1415 '])
    assert.equal(callsignMatches(sk1415, callsign), true, callsign);
  for (const callsign of [
    'SAS14150',
    'SAS1415A',
    'SAS141',
    'SAS 1415',
    'NOZ1415',
    'BRX1415',
    'SK1415',
    '',
    null,
    undefined,
  ])
    assert.equal(callsignMatches(sk1415, callsign), false, String(callsign));
  const lettered = parseFlightNumber('SK1415A');
  assert.equal(callsignMatches(lettered, 'SAS1415A'), true);
  assert.equal(callsignMatches(lettered, 'SAS1415'), false);
  assert.equal(callsignMatches(lettered, 'SAS1415B'), false);
  // A callsign with letters after the number is not the flight number.
  assert.equal(callsignMatches(parseFlightNumber('FR9'), 'RYR9QV'), false);
  assert.equal(callsignMatches(parseFlightNumber('FR9'), 'RYR9'), true);
  // Leading zeros differ by airline: they are removed on both sides.
  assert.equal(callsignMatches(parseFlightNumber('SK0001'), 'SAS1'), true);
  assert.equal(callsignMatches(parseFlightNumber('SK1'), 'SAS0001'), true);
  assert.equal(callsignMatches(parseFlightNumber('AF6'), 'AFR006'), true);
  assert.equal(callsignMatches(parseFlightNumber('AF11'), 'AFR011'), true);
  assert.equal(callsignMatches(parseFlightNumber('SK10'), 'SAS1'), false);
  assert.equal(callsignMatches(null, 'SAS1415'), false);
  assert.equal(callsignMatches({ iata: 'constructor' }, 'SAS1415'), false);
});

test('a flight number finds the loaded aircraft flying under its airline’s callsign', async () => {
  const { lookup, reads } = flightsLayer([
    aircraft('478f43', 'NOZ4321'),
    SAS1415,
    aircraft('4b1814', 'SWR1415'),
  ]);
  const answer = await lookup({ text: 'SK1415' });
  assert.deepEqual(answer, [
    {
      kind: 'aircraft',
      id: '4ac9e1',
      name: 'SAS1415',
      detail: 'Callsign SAS1415 · probably SK1415',
      lat: 59.65,
      lon: 17.92,
      layerId: 'flights',
    },
  ]);
  // The layer's loaded records are read once, all of them.
  assert.deepEqual(reads.calls, [100_000]);
  // The search box keeps it, at its position, as the layer holds it.
  assert.deepEqual(
    lookupMatches(answer).map(({ id, layerId, placed, at }) => [
      id,
      layerId,
      placed,
      at,
    ]),
    [['4ac9e1', 'flights', true, null]],
  );
  for (const text of ['SK 1415', 'sk1415'])
    assert.deepEqual(await lookup({ text }), answer, text);
  assert.deepEqual(
    (await lookup({ text: 'DY 4321' })).map(({ id }) => id),
    ['478f43'],
  );
});

test('the row says what was read, in the page’s language', async (t) => {
  const { lookup } = flightsLayer([SAS1415, aircraft('4ca1f5', 'NSZ2860')]);
  setLocale('sv');
  t.after(() => setLocale('en'));
  const [answer] = await lookup({ text: 'SK 1415' });
  assert.equal(answer.detail, 'Anropssignal SAS1415 · troligen SK1415');
  const [norwegian] = await lookup({ text: 'D8 2860' });
  assert.equal(norwegian.detail, 'Anropssignal NSZ2860 · troligen D82860');
});

test('a callsign that only looks like the flight number is not answered', async () => {
  const { lookup } = flightsLayer([
    aircraft('4ac9e2', 'SAS14150'),
    aircraft('4ac9e3', 'SAS1415A'),
    aircraft('4ca9f0', 'RYR9QV'),
    aircraft('4ca9f1', 'RYR12AB'),
  ]);
  assert.deepEqual(await lookup({ text: 'SK1415' }), []);
  assert.deepEqual(await lookup({ text: 'FR9' }), []);
  assert.deepEqual(await lookup({ text: 'FR 12' }), []);
  assert.deepEqual(
    (await lookup({ text: 'SK1415A' })).map(({ name }) => name),
    ['SAS1415A'],
  );
});

test('a word that is also an airline’s code is answered only with that callsign loaded', async () => {
  for (const [text, callsign] of [
    ['en 3', 'DLA3'],
    ['de 2', 'CFG2'],
    ['to 15', 'TVF15'],
    ['fr 12', 'RYR12'],
    ['kl 1415', 'KLM1415'],
    ['ca 1500', 'CCA1500'],
    ['os 2030', 'AUA2030'],
    ['DK 2770', 'VKG2770'],
  ]) {
    const other = flightsLayer([SAS1415, aircraft('3c0001', `${callsign}0`)]);
    assert.deepEqual(await other.lookup({ text }), [], text);
    const loaded = flightsLayer([aircraft('3c0002', callsign)]);
    assert.deepEqual(
      (await loaded.lookup({ text })).map(({ name }) => name),
      [callsign],
      text,
    );
  }
});

test('leading zeros are not part of the number', async () => {
  const { lookup } = flightsLayer([
    aircraft('4ac001', 'SAS1'),
    aircraft('3944e6', 'AFR006'),
  ]);
  const [sas] = await lookup({ text: 'SK0001' });
  assert.equal(sas.id, '4ac001');
  assert.equal(sas.detail, 'Callsign SAS1 · probably SK0001');
  assert.deepEqual(
    (await lookup({ text: 'AF6' })).map(({ id, name }) => [id, name]),
    [['3944e6', 'AFR006']],
  );
});

test('an airline flying under several designators: in the table’s order, then by callsign', async () => {
  const { lookup } = flightsLayer([
    aircraft('4ac9f1', 'SZS1415'),
    SAS1415,
    aircraft('4ca001', 'LDA123'),
    aircraft('4ca002', 'MAY123'),
    aircraft('4ca003', 'RYR123'),
    aircraft('4ca004', 'RYR0123'),
  ]);
  assert.deepEqual(
    (await lookup({ text: 'SK1415' })).map(({ name }) => name),
    ['SAS1415', 'SZS1415'],
  );
  assert.deepEqual(
    (await lookup({ text: 'FR 123' })).map(({ name }) => name),
    ['RYR0123', 'RYR123', 'MAY123', 'LDA123'],
  );
});

test('each aircraft is answered once, eight at most, and only with an address and a position', async () => {
  const many = Array.from({ length: 10 }, (_, i) =>
    aircraft(`4ac9a${i}`, 'SAS1415'),
  );
  const { lookup } = flightsLayer([SAS1415, SAS1415, ...many]);
  const answer = await lookup({ text: 'SK1415' });
  assert.equal(answer.length, 8);
  assert.equal(new Set(answer.map(({ id }) => id)).size, 8);
  assert.equal(answer[0].id, '4ac9e1');
  const unplaced = flightsLayer([
    aircraft('4ac9e1', 'SAS1415', null, 17.92),
    aircraft('4ac9e2', 'SAS1415', 59.65, Number.NaN),
    aircraft('', 'SAS1415'),
    aircraft(null, 'SAS1415'),
    { callsign: 'SAS1415', lat: 59.65, lon: 17.92 },
  ]);
  assert.deepEqual(await unplaced.lookup({ text: 'SK1415' }), []);
});

test('a line that is not a flight number never reads the layer', async () => {
  const { lookup, reads } = flightsLayer([
    SAS1415,
    aircraft('4ca9f2', 'VKG2770'),
    aircraft('4ca9f3', 'KLM1415'),
  ]);
  for (const text of [
    'Västerås',
    'SAS1415',
    '4ac9e1',
    'Rv 40',
    'E45',
    'kl 14.15',
    'DK-2770',
    'ZZ123',
    '',
    undefined,
  ])
    assert.deepEqual(await lookup({ text }), [], String(text));
  assert.deepEqual(await lookup(), []);
  assert.equal(reads.module, 0);
  assert.deepEqual(reads.calls, []);
  assert.deepEqual([reads.military, reads.localAdsb], [0, 0]);
});

test('no layer, one that lists nothing, or one that throws, answers nothing', async () => {
  const lookups = [
    createFlightNumberLookup(),
    createFlightNumberLookup({ flights: () => null }),
    createFlightNumberLookup({ flights: () => ({}) }),
    createFlightNumberLookup({
      flights: () => ({ getAnalystRecords: () => null }),
    }),
    // An off layer lists none: nothing is on the map.
    createFlightNumberLookup({
      flights: () => ({ getAnalystRecords: () => [] }),
    }),
    createFlightNumberLookup({
      flights: () => {
        throw new Error('no catalog');
      },
    }),
    createFlightNumberLookup({
      flights: () => ({
        getAnalystRecords() {
          throw new Error('not loaded');
        },
      }),
    }),
  ];
  for (const [i, lookup] of lookups.entries())
    assert.deepEqual(await lookup({ text: 'SK1415' }), [], `lookup ${i}`);
  // Another aircraft layer that throws while a hex line is checked answers
  // nothing; a line that is no hex code never reads it.
  const throwing = createFlightNumberLookup({
    flights: () => ({
      getAnalystRecords: () => [aircraft('3944e7', 'AFR1234'), SAS1415],
    }),
    military: () => {
      throw new Error('not loaded');
    },
  });
  assert.deepEqual(await throwing({ text: 'af1234' }), []);
  assert.deepEqual(
    (await throwing({ text: 'SK1415' })).map(({ name }) => name),
    ['SAS1415'],
  );
});

test('an aborted request answers nothing and reads nothing', async () => {
  const { lookup, reads } = flightsLayer([SAS1415]);
  const controller = new AbortController();
  controller.abort();
  assert.deepEqual(
    await lookup({ text: 'SK1415', signal: controller.signal }),
    [],
  );
  assert.deepEqual(
    await lookup({ text: 'af1234', signal: controller.signal }),
    [],
  );
  assert.deepEqual([reads.module, reads.military, reads.localAdsb], [0, 0, 0]);
});

test('each request reads the layer as it is then: nothing is kept between them', async () => {
  const { lookup, records } = flightsLayer([SAS1415]);
  assert.equal((await lookup({ text: 'SK1415' })).length, 1);
  records.length = 0;
  assert.deepEqual(await lookup({ text: 'SK1415' }), []);
  records.push(aircraft('4ac9e4', 'SVS1415'));
  assert.deepEqual(
    (await lookup({ text: 'SK1415' })).map(({ id }) => id),
    ['4ac9e4'],
  );
});

test('a line that is also a loaded aircraft’s hex code is left to that aircraft', async () => {
  // aa1234 reads as AA1234 (American Airlines) and is the ICAO24 address of
  // N812AA: the search box picks N812AA by its hex code, so nothing is
  // answered for the flight number.
  const american = aircraft('a5b6c7', 'AAL1234');
  const named = flightsLayer([american, aircraft('aa1234', 'N812AA')]);
  for (const text of ['aa1234', 'AA1234', 'AA 1234'])
    assert.deepEqual(await named.lookup({ text }), [], text);
  // With no aircraft at that address, the line is the flight number.
  assert.deepEqual(
    (await flightsLayer([american]).lookup({ text: 'aa1234' })).map(
      ({ name }) => name,
    ),
    ['AAL1234'],
  );
  // "D8 2860" is d82860 without its space, and three digits and a letter
  // a–f after a code of hex characters are six of them too; case aside.
  const norwegian = aircraft('4ca1f5', 'NSZ2860');
  assert.deepEqual(
    await flightsLayer([norwegian, aircraft('D82860', null)]).lookup({
      text: 'D8 2860',
    }),
    [],
  );
  assert.deepEqual(
    (await flightsLayer([norwegian]).lookup({ text: 'D8 2860' })).map(
      ({ name }) => name,
    ),
    ['NSZ2860'],
  );
  const french = aircraft('39a12b', 'AFR123B');
  assert.deepEqual(
    await flightsLayer([french, aircraft('af123b', null)]).lookup({
      text: 'AF123B',
    }),
    [],
  );
  assert.deepEqual(
    (await flightsLayer([french]).lookup({ text: 'af123b' })).map(
      ({ name }) => name,
    ),
    ['AFR123B'],
  );
});

test('a hex code an aircraft on Military Flights or Local ADS-B has is left to that aircraft', async () => {
  // af1234 reads as AF1234 (Air France) and is a US military address.
  const french = aircraft('3944e7', 'AFR1234');
  const military = [aircraft('af1234', 'RCH123')];
  for (const text of ['af1234', 'AF1234', 'AF 1234'])
    assert.deepEqual(
      await flightsLayer([french], { military }).lookup({ text }),
      [],
      text,
    );
  // The same address received locally only, in either case.
  assert.deepEqual(
    await flightsLayer([french], {
      localAdsb: [aircraft('AF1234', null)],
    }).lookup({ text: 'af1234' }),
    [],
  );
  // No aircraft anywhere at that address: the line is the flight number.
  assert.deepEqual(
    (
      await flightsLayer([french], {
        military: [aircraft('af1235', 'RCH124')],
        localAdsb: [aircraft('af1233', null)],
      }).lookup({ text: 'af1234' })
    ).map(({ name }) => name),
    ['AFR1234'],
  );
});

test('only a line of six hex characters reads Military Flights and Local ADS-B', async () => {
  const { lookup, reads } = flightsLayer(
    [SAS1415, aircraft('3944e7', 'AFR1234')],
    { military: [aircraft('af1235', 'RCH124')] },
  );
  for (const text of ['SK1415', 'SK 1415', 'AF123', 'D8 286', 'FR 123'])
    await lookup({ text });
  assert.equal(reads.module, 5);
  assert.deepEqual([reads.military, reads.localAdsb], [0, 0]);
  assert.deepEqual(
    (await lookup({ text: 'AF 1234' })).map(({ name }) => name),
    ['AFR1234'],
  );
  assert.deepEqual([reads.military, reads.localAdsb], [1, 1]);
});

test('SK1415 leads the search box’s rows and Enter picks the loaded SAS1415', async () => {
  const omnibar = createOmnibar({
    layers: [{ id: 'flights', name: 'Live Flights', enabled: true }],
  });
  const { lookup } = flightsLayer([SAS1415, aircraft('4ca1f5', 'NSZ2860')]);
  for (const [text, key] of [
    ['SK1415', 'found:flights:4ac9e1'],
    ['SK 1415', 'found:flights:4ac9e1'],
    ['D8 2860', 'found:flights:4ca1f5'],
  ]) {
    // The search box asks the lookup with the line as typed.
    assert.equal(omnibar.lookupQuery(text), text);
    const found = lookupMatches(await lookup({ text }));
    const { rows, defaultIndex } = omnibar.rows(text, {
      entities: () => [],
      found,
    });
    assert.equal(rows[defaultIndex]?.key, key, text);
  }
});

test('a hex code typed picks the aircraft it names, not a flight number it reads like', async () => {
  const omnibar = createOmnibar({
    layers: [{ id: 'flights', name: 'Live Flights', enabled: true }],
  });
  const { lookup } = flightsLayer([
    aircraft('a5b6c7', 'AAL1234'),
    aircraft('aa1234', 'N812AA'),
  ]);
  // The search box's own search of loaded items has N812AA by its hex code.
  const loaded = () => [
    {
      key: 'flights:aa1234',
      icon: 'flight',
      identity: { layerId: 'flights', id: 'aa1234' },
      title: 'N812AA',
      layerName: 'Live Flights',
      exact: true,
    },
  ];
  const rowsWith = (found) =>
    omnibar.rows('aa1234', { entities: loaded, found });
  const picked = rowsWith(lookupMatches(await lookup({ text: 'aa1234' })));
  assert.equal(picked.rows[picked.defaultIndex]?.label, 'N812AA');
  // Had AAL1234 been answered, its row would lead and be Enter's.
  const answered = rowsWith(
    lookupMatches([
      { kind: 'aircraft', id: 'a5b6c7', name: 'AAL1234', lat: 59.6, lon: 17.9 },
    ]),
  );
  assert.equal(
    answered.rows[answered.defaultIndex]?.key,
    'found:flights:a5b6c7',
  );
});

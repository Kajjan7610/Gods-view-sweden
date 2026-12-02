// Swedish fork: the transit layer's map labels and card speak the reader's
// language and never show a raw id. The detection field ("BUS WAITING",
// "RAIL STOPPED") was built in English whatever the language; a vehicle
// without a route or fleet number went by its database key
// ("90310059900001…"); and the card's first line said "Stockholm, Sweden".
import assert from 'node:assert/strict';
import test from 'node:test';
import { createQueries } from './queries.js';
import {
  TRANSIT_MODE_COLORS,
  buildTransitSelectionCopy,
  transitDetectionClass,
  transitDetectionId,
  transitDetectionMetric,
  transitModeAbbr,
} from './policy.js';
import {
  getRegisteredTransitFeed,
  getTransitFeed,
} from '../../data/transitFeeds.js';
import { setLocale, t } from '../../i18n/index.js';
import { describeEntity } from '../../data/entityContext.js';

const SL = getRegisteredTransitFeed('trafiklab-sl');
/** English mode and motion words, as the detection field wrote them. */
const ENGLISH_WORDS =
  /\b(BUS|TROLLEY|TRAM|CABLE|METRO|MONO|RAIL|FUNI|GONDOLA|FERRY|TRANSIT|EN ROUTE|STOPPED|WAITING|NO FIX)\b/;

/** The playback sample behind each motion word (movement.js, displayMotion). */
const SAMPLES = Object.freeze({
  'EN ROUTE': { phase: 'playing', motion: 'moving', latestReportAgeMs: 5_000 },
  STOPPED: { phase: 'playing', motion: 'stopped', latestReportAgeMs: 5_000 },
  // No sample yet: the vehicle waits for its next report.
  WAITING: undefined,
  // A newest report older than 90 s.
  'NO FIX': {
    phase: 'playing',
    motion: 'moving',
    latestReportAgeMs: 300_000,
  },
});

/** An SL vehicle on screen, doing what `word` says. */
function vehicle(id, mode, word, record = {}) {
  return {
    key: `trafiklab-sl:${id}`,
    feedId: 'trafiklab-sl',
    mode,
    record: { id, ...record },
    sample: SAMPLES[word],
    marker: {
      position: { x: 1, y: 2, z: 3 },
      show: true,
      width: 20,
      height: 20,
    },
  };
}

/** The layer state with these vehicles drawn, as the detection overlay sees it. */
function stateOf(vehicles) {
  return {
    _enabled: true,
    _markersShown: true,
    _vehicles: new Map(vehicles.map((entry) => [entry.key, entry])),
    _visible: new Set(vehicles),
    _activeFeeds: new Map(),
    _detectBuiltAt: -Infinity,
    _detectRevision: 0,
    _detectCache: null,
    _selectedKey: null,
  };
}

/** What the detection overlay is handed for these vehicles, as it pulls it. */
function detections(vehicles) {
  return createQueries({
    state: stateOf(vehicles),
    parts: {},
  }).methods.getDetectableObjects();
}

const fleet = () => [
  vehicle('1', 'bus', 'WAITING', { label: '4057' }),
  vehicle('2', 'tram', 'EN ROUTE', { routeId: 'tram:7' }),
  vehicle('3', 'subway', 'STOPPED', { routeId: 'subway:17' }),
  vehicle('4', 'rail', 'NO FIX', { routeId: 'rail:41' }),
  vehicle('5', 'ferry', 'EN ROUTE', { routeId: 'ferry:80' }),
];

test('Swedish map labels carry no English mode or motion word', () => {
  setLocale('sv');
  try {
    const contacts = detections(fleet());
    assert.equal(contacts.length, 5);
    for (const contact of contacts)
      assert.doesNotMatch(
        `${contact.id} ${contact.klass} ${contact.metric}`,
        ENGLISH_WORDS,
      );
    assert.deepEqual(
      contacts.map((contact) => contact.metric),
      [
        'BUSS VÄNTAR PÅ DATA',
        'SPÅRVAGN PÅ VÄG',
        'T-BANA STÅR STILL',
        'TÅG INAKTUELL',
        'FÄRJA PÅ VÄG',
      ],
    );
    assert.equal(contacts[0].klass, 'BUSS SL');
  } finally {
    setLocale('en');
  }
  // In English the field reads as it always has.
  assert.deepEqual(
    detections(fleet()).map((contact) => contact.metric),
    [
      'BUS WAITING',
      'TRAM EN ROUTE',
      'METRO STOPPED',
      'RAIL NO FIX',
      'FERRY EN ROUTE',
    ],
  );
});

test('the translated words start from the shared English table', () => {
  // The fork's word list follows TRANSIT_MODE_ABBR: a mode added there
  // without a word here would read "TRANSIT".
  for (const mode of [...Object.keys(TRANSIT_MODE_COLORS), 'spaceship'])
    assert.equal(transitDetectionClass(mode, null), transitModeAbbr(mode));
  // An operator's own word is a name and stays as it is.
  const ttc = getTransitFeed('ttc-toronto');
  setLocale('sv');
  try {
    assert.equal(
      transitDetectionMetric({ mode: 'tram' }, 'tram', 0, ttc, t),
      'STREETCAR VÄNTAR PÅ DATA',
    );
    assert.equal(transitDetectionClass('bus', ttc, t), 'BUSS TTC');
  } finally {
    setLocale('en');
  }
});

test('a bare long number never names a vehicle on the map or its card', () => {
  const key = '9031005990000123';
  const unjoined = '9011001000400000';
  // No route a rider knows and no fleet number: the operator.
  assert.equal(transitDetectionId({ id: key, routeId: unjoined }, SL), 'SL');
  assert.equal(transitDetectionId({ id: key }, SL), 'SL');
  // The fleet number before an unjoined route key.
  assert.equal(
    transitDetectionId({ id: key, label: '4057', routeId: unjoined }, SL),
    '4057',
  );
  // A joined route and a short id are names, as before.
  assert.equal(transitDetectionId({ id: key, routeId: 'bus:177' }, SL), '177');
  assert.equal(transitDetectionId({ id: '4400' }, null), '4400');
  const title = (record, translate) =>
    buildTransitSelectionCopy(
      SL,
      { timestamp: 0, ...record },
      'bus',
      0,
      null,
      null,
      translate,
    ).title;
  assert.equal(title({ id: key, routeId: unjoined }), '🚌 SL');
  assert.equal(
    title({ id: key, label: '4057', routeId: unjoined }),
    '🚌 Vehicle 4057',
  );
  assert.equal(title({ id: key, routeId: 'bus:177' }), '🚌 Route 177');
  setLocale('sv');
  try {
    assert.equal(
      title({ id: key, label: '4057', routeId: unjoined }, t),
      '🚌 Fordon 4057',
    );
  } finally {
    setLocale('en');
  }
});

test('a Swedish card names the county, not "…, Sweden"', () => {
  setLocale('sv');
  try {
    const copy = buildTransitSelectionCopy(
      SL,
      { id: '9031005990000123', routeId: 'bus:177', timestamp: 0 },
      'bus',
      0,
      null,
      null,
      t,
    );
    assert.equal(copy.details[0], 'Buss · SL · Stockholm');
    assert.doesNotMatch(copy.details.join(' | '), /Sweden/);
    // Trafikverket's national feed names no region, and leaves no " · ".
    const train = buildTransitSelectionCopy(
      getRegisteredTransitFeed('trafikverket-trains'),
      { id: '2861-20261121', routeId: '2861', timestamp: 0 },
      'rail',
      0,
      null,
      null,
      t,
    );
    assert.equal(train.details[0], 'Tåg · Trafikverket');
    assert.doesNotMatch(train.details.join(' | '), /Sweden/);
  } finally {
    setLocale('en');
  }
});

test('Chinese and Japanese labels keep the Latin words their box is sized for', () => {
  // detectionDraw.js sizes the label box per character for the Latin
  // monospace; CJK glyphs fall back to a wider font and overflowed it.
  for (const locale of ['ja', 'zh-CN', 'zh-Hant']) {
    setLocale(locale);
    try {
      assert.deepEqual(
        detections(fleet()).map((contact) => contact.metric),
        [
          'BUS WAITING',
          'TRAM EN ROUTE',
          'METRO STOPPED',
          'RAIL NO FIX',
          'FERRY EN ROUTE',
        ],
        locale,
      );
    } finally {
      setLocale('en');
    }
  }
});

test('the label words are looked up once per language, however many vehicles', () => {
  const lookups = [];
  const translate = (text, values) => {
    lookups.push(text);
    return t(text, values);
  };
  /** A refreshed detection list for `count` buses, waiting and moving. */
  const refreshFor = (count) => {
    const buses = Array.from({ length: count }, (_, i) =>
      vehicle(String(i), 'bus', i % 2 ? 'WAITING' : 'EN ROUTE', {
        routeId: `bus:${i}`,
      }),
    );
    const state = stateOf(buses);
    const queries = createQueries({ state, parts: {}, translate });
    lookups.length = 0;
    queries.methods.getDetectableObjects();
    // The label refresh between polls, as the overlay pulls it again.
    for (let pass = 0; pass < 3; pass += 1) {
      state._detectBuiltAt = -Infinity;
      queries.refreshDetectCache();
    }
    return lookups.length;
  };
  setLocale('sv');
  try {
    const few = refreshFor(4);
    assert.equal(few, 3, 'BUS, WAITING and EN ROUTE, once each');
    assert.equal(refreshFor(2_600), few, 'not one more for 2,600 buses');
  } finally {
    setLocale('en');
  }
  // A new language looks the words up again, once.
  assert.equal(refreshFor(40), 3);
});

test('a raw number is no fleet number for Context either', () => {
  const state = stateOf([
    vehicle('9031005990000777', 'bus', 'WAITING', {
      label: '9031005990000777',
      lat: 59.33,
      lon: 18.07,
    }),
  ]);
  const [record] = createQueries({
    state,
    parts: {},
  }).methods.getAnalystRecords();
  assert.equal(record.label, null);
  assert.equal(record.operator, 'SL');
});

test('Context heads a vehicle by its line, as the map card does, and credits Trafiklab and the operator', () => {
  /** A vehicle of `feedId` with a database id only, at Uppsala. */
  const onFeed = (feedId, id, mode, record) => ({
    ...vehicle(id, mode, 'EN ROUTE', { lat: 59.86, lon: 17.64, ...record }),
    key: `${feedId}:${id}`,
    feedId,
  });
  const state = stateOf([
    onFeed('trafiklab-ul', '9031003000000011', 'bus', { routeId: 'bus:11' }),
    // No line a rider knows: the fleet number, then the operator, as before.
    onFeed('trafiklab-ul', '9031003000000012', 'bus', {
      label: '4057',
      routeId: '9011001000400000',
    }),
    onFeed('trafiklab-ul', '9031003000000013', 'bus', {}),
    // Trafikverket names its trains itself; their ids carry the date.
    onFeed('trafikverket-trains', '2861-20261121', 'rail', {
      label: 'Tåg 2861',
      routeId: '2861',
    }),
    // A line and a fleet number: the line heads, the fleet number follows.
    onFeed('trafiklab-ul', '9031003000000014', 'bus', {
      label: '4058',
      routeId: 'bus:11',
    }),
    onFeed('trafiklab-sl', '9031001000000080', 'ferry', {
      routeId: 'ferry:80',
    }),
    onFeed('capmetro-austin', 'M634', 'bus', { routeId: '801' }),
  ]);
  const queries = createQueries({ state, parts: {} });
  const [line, fleet, bare, train, numbered, ferry, austin] =
    queries.methods.getAnalystRecords();
  assert.equal(line.title, 'Route 11');
  assert.equal(line.source, 'Trafiklab · UL');
  assert.equal('description' in line, false, 'no fleet number to name');
  assert.equal(numbered.title, 'Route 11');
  assert.equal(numbered.description, 'Vehicle 4058');
  assert.equal(fleet.title, null);
  assert.equal('description' in fleet, false, 'its title is the fleet number');
  assert.equal(bare.title, null);
  assert.equal(bare.source, 'Trafiklab · UL');
  // Trafikverket's trains are its own open API, not GTFS-RT, and keep the
  // name it gives them, with no internal id shown.
  assert.equal(train.source, 'Trafikverket');
  assert.equal(train.title, null);
  assert.equal('description' in train, false);
  // A feed outside Sweden keeps the layer's own credit.
  assert.equal('source' in austin, false);
  // As Context reads them: the line, not "UL", heads the card and its
  // "Ask GEV about" button; the credit is the source line.
  const manager = {
    layers: new Map([
      [
        'transit',
        {
          id: 'transit',
          name: 'Transit',
          enabled: true,
          module: queries.methods,
        },
      ],
    ]),
    isEnabled: () => true,
    getAll: () => [],
  };
  const card = (record) =>
    describeEntity(manager, {
      layerId: 'transit',
      id: record.key,
      lat: record.lat,
      lon: record.lon,
    });
  assert.equal(card(line).title, 'Route 11');
  assert.equal(card(line).source, 'Trafiklab · UL');
  assert.equal(card(train).source, 'Trafikverket');
  assert.equal(card(train).title, 'Tåg 2861');
  assert.equal(card(train).description, null);
  // Said once, as the source line, not again among the facts.
  assert.ok(!card(line).facts.some((fact) => fact.field === 'source'));
  assert.ok(!card(train).facts.some((fact) => fact.field === 'source'));
  // A bus is drawn as a bus, a train as a train.
  assert.equal(card(line).icon, 'directions_bus');
  assert.equal(card(ferry).icon, 'directions_boat');
  assert.equal(card(train).icon, 'train');
  assert.equal(card(line).kind, 'vehicle');
  assert.equal(card(line).moving, true);
  assert.equal(card(fleet).title, '4057');
  assert.equal(card(bare).title, 'UL');
  assert.equal(card(numbered).description, 'Vehicle 4058');
  setLocale('sv');
  try {
    const records = queries.methods.getAnalystRecords();
    assert.equal(records[0].title, 'Linje 11');
    assert.equal(records[4].description, 'Fordon 4058');
  } finally {
    setLocale('en');
  }
  assert.equal(queries.methods.getAnalystRecords()[0].title, 'Route 11');
});

test('Context’s vehicle phrases are looked up once, in a cache that stays bounded', () => {
  /** `count` UL buses on line 11, each with its own fleet number. */
  const readWith = (count) => {
    const lookups = [];
    const translate = (text, values) => {
      lookups.push(text);
      return t(text, values);
    };
    const buses = Array.from({ length: count }, (_, i) => ({
      ...vehicle(String(9031003000000000 + i), 'bus', 'EN ROUTE', {
        label: `L${i}`,
        routeId: 'bus:11',
        lat: 59.86,
        lon: 17.64,
      }),
      key: `trafiklab-ul:${i}`,
      feedId: 'trafiklab-ul',
    }));
    const queries = createQueries({
      state: stateOf(buses),
      parts: {},
      translate,
    });
    queries.methods.getAnalystRecords();
    const first = lookups.length;
    lookups.length = 0;
    queries.methods.getAnalystRecords();
    return { first, again: lookups.length };
  };
  // A few hundred buses: each phrase once, and none on the next read.
  assert.deepEqual(readWith(300), { first: 301, again: 0 });
  // More fleet numbers than the cache keeps: it starts over rather than
  // growing with every vehicle a long session has seen.
  assert.ok(readWith(5_001).again > 0);
});

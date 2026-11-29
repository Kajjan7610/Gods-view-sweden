// Swedish fork: the search box tells its host where a place pick took the
// camera (the `placePicks` option, src/app/controls.js), by both Enter
// paths: a picked suggestion's own spot and kinds, and a line looked up
// before suggestions came, as the place lookup found it; typed coordinates
// and a recent place too. Picks that are no place tell nothing. Over
// happy-dom; Photon is a stub.
import '../testSupport/registerDom.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinia } from 'pinia';
import { createApp, h, nextTick } from 'vue';
import { useGlobeActionsStore } from './stores/globeActions.js';
import { useLocationStore } from './stores/location.js';
import { useOmnibarStore } from './stores/omnibar.js';
import { useVoiceStore } from './stores/voice.js';
import { LocationControls } from './locationControls.js';
import CommandDockView from './views/CommandDockView.vue';
import SceneChromeView from './views/SceneChromeView.vue';

const settle = (ms = 800) => new Promise((resolve) => setTimeout(resolve, ms));

/** Photon answers with `features(q)`; nothing leaves the test. */
function stubPhoton(t, features = () => []) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) =>
    Response.json({
      features: features(new URL(String(url)).searchParams.get('q')),
    });
  t.after(() => {
    globalThis.fetch = realFetch;
  });
}

/** A house as Photon gives one: no name of its own, its street and number. */
const EXEMPEL_HOUSE = Object.freeze({
  geometry: { type: 'Point', coordinates: [16.5443, 59.6113] },
  properties: {
    housenumber: '79',
    street: 'Exempelgata',
    city: 'Västerås',
    state: 'Västmanlands län',
    country: 'Sverige',
    countrycode: 'se',
    osm_key: 'place',
    osm_value: 'house',
    type: 'house',
  },
});

/**
 * The search box with a recording runner (unless `runner` is false: then
 * places go through the place lookup alone) and host. `search(query)`
 * answers a place lookup (true: found); `lookup()` is the lookup's state the
 * field reads back, as the shell hands it (src/ui/locationSearch.js).
 */
function omnibar(
  t,
  {
    search = () => true,
    lookup = () => null,
    picked = null,
    runner = true,
  } = {},
) {
  document.body.replaceChildren();
  const host = document.body.appendChild(document.createElement('div'));
  const pinia = createPinia();
  const app = createApp({
    render: () => [h(SceneChromeView), h(CommandDockView)],
  }).use(pinia);
  app.mount(host);
  t.after(() => app.unmount());
  const location = useLocationStore(pinia);
  const searched = [];
  const controls = new LocationControls({
    cities: {},
    getExpandedCity: () => null,
    onCity() {},
    onPoi() {},
    onReset() {},
    onSearch: (query) => {
      controls.setSearching(true);
      searched.push(query);
      return search(query);
    },
    onSearchEdit: () => controls.setSearchError(null),
    publish: (view) => location.publish(view),
  });
  t.after(() => controls.destroy());
  location.connect(controls);
  const picks = [];
  const switched = [];
  useOmnibarStore(pinia).connect({
    layers: () => [{ id: 'flights', name: 'Flights', enabled: false }],
    setLayer: (...args) => switched.push(args),
    placePicks: {
      picked: picked ?? ((place) => picks.push(place)),
      lastLookup: () => lookup(),
    },
  });
  const calls = [];
  if (runner)
    useOmnibarStore(pinia).connectRunner(async (name, args) => {
      calls.push([name, args]);
      return { ok: true };
    });
  useVoiceStore(pinia).connect({ emit() {} });
  useGlobeActionsStore(pinia).connect({});
  const input = document.querySelector('#gev-omnibar-input');
  async function type(text) {
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
  }
  async function enter() {
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await nextTick();
    await settle(0);
    await nextTick();
  }
  const rows = () =>
    [...document.querySelectorAll('#gev-omnibar-list [role="option"]')].map(
      (row) => row.textContent.replace(/\s+/g, ' ').trim(),
    );
  return { picks, calls, searched, switched, type, enter, rows };
}

test('a picked suggestion tells the host its own spot, kinds and town, once the camera goes there', async (t) => {
  stubPhoton(t, (q) => (q === 'Exempelgata 79' ? [EXEMPEL_HOUSE] : []));
  const m = omnibar(t);
  await m.type('Exempelgata 79');
  await settle();
  assert.match(m.rows()[0], /Exempelgata 79/);
  await m.enter();
  assert.deepEqual(m.calls, [
    [
      'fly_to_location',
      { latitude: 59.6113, longitude: 16.5443, placeTypes: [] },
    ],
  ]);
  assert.deepEqual(m.picks, [
    {
      name: 'Exempelgata 79',
      detail: 'Västerås, Västmanlands län, Sverige',
      lat: 59.6113,
      lon: 16.5443,
      types: [],
      source: 'photon',
    },
  ]);
});

test('Enter before suggestions come tells where the place lookup found the line, and how it framed it', async (t) => {
  stubPhoton(t);
  let state = null;
  const m = omnibar(t, {
    search(query) {
      // As LocationSearch holds it once found (src/ui/locationSearch.js).
      state = {
        status: 'found',
        query,
        destination: {
          label: 'Storgatan 5, Västerås, Västmanlands län, Sverige',
          latitude: 59.6105,
          longitude: 16.5449,
          navigationMode: 'precise-place',
          rangeM: 250,
          // The geocoder that found it (src/search/defaults.js).
          provider: 'photon',
        },
      };
      return true;
    },
    lookup: () => state,
  });
  await m.type('storgatan 5 västerås');
  await m.enter();
  assert.deepEqual(m.searched, ['storgatan 5 västerås']);
  assert.deepEqual(m.calls, []);
  assert.deepEqual(m.picks, [
    {
      // As the row named it, not as the service that found it wrote it.
      name: 'Storgatan 5 Västerås',
      lat: 59.6105,
      lon: 16.5449,
      navigationMode: 'precise-place',
      provider: 'photon',
      source: 'lookup',
    },
  ]);
});

test('a lookup that names no geocoder tells its place with none, for the host to show no pin', async (t) => {
  stubPhoton(t);
  let state = null;
  const m = omnibar(t, {
    search(query) {
      state = {
        status: 'found',
        query,
        destination: {
          latitude: 59.6105,
          longitude: 16.5449,
          navigationMode: 'precise-place',
        },
      };
      return true;
    },
    lookup: () => state,
  });
  await m.type('storgatan 5 västerås');
  await m.enter();
  assert.equal(m.picks.length, 1);
  assert.equal(m.picks[0].provider, null);
});

test('a lookup that holds another line by now, or found nothing, tells no place', async (t) => {
  stubPhoton(t);
  let found = true;
  const m = omnibar(t, {
    search: () => found,
    lookup: () => ({
      status: 'found',
      query: 'another line',
      destination: {
        latitude: 1,
        longitude: 2,
        navigationMode: 'precise-place',
      },
    }),
  });
  await m.type('storgatan 5 västerås');
  await m.enter();
  assert.deepEqual(m.picks, []);
  found = undefined;
  await m.type('kungsgatan 3 västerås');
  await m.enter();
  assert.deepEqual(m.picks, []);
});

test('a host that cannot say what its lookup found tells nothing, and the field shows no error for it', async (t) => {
  stubPhoton(t);
  const m = omnibar(t, {
    lookup() {
      throw new Error('the host failed');
    },
  });
  await m.type('storgatan 5 västerås');
  await m.enter();
  assert.deepEqual(m.searched, ['storgatan 5 västerås']);
  assert.deepEqual(m.picks, []);
  assert.equal(
    document.querySelector('#gev-omnibar [role="alert"]')?.textContent.trim() ||
      '',
    '',
  );
});

test('typed coordinates tell their spot as typed', async (t) => {
  stubPhoton(t);
  const m = omnibar(t);
  await m.type('59.6113, 16.5443');
  await m.enter();
  assert.equal(m.calls[0][0], 'fly_to_location');
  assert.deepEqual(m.picks, [
    {
      name: '59.6113, 16.5443',
      detail: null,
      lat: 59.6113,
      lon: 16.5443,
      source: 'typed',
    },
  ]);
});

test('a recent place’s chip tells its kept place, kinds and source once flown to', async (t) => {
  const store = globalThis.localStorage;
  store.setItem(
    'gev:omnibar:recent-places',
    JSON.stringify([
      {
        name: 'Shibuya 109',
        latitude: 35.6595,
        longitude: 139.6987,
        placeTypes: [],
        source: 'photon',
      },
    ]),
  );
  t.after(() => store.removeItem('gev:omnibar:recent-places'));
  stubPhoton(t);
  const m = omnibar(t);
  await m.type('Tokyo');
  const chip = [...document.querySelectorAll('.omnibar-strip__chip')].find(
    (each) => each.textContent.includes('Shibuya 109'),
  );
  assert.ok(chip);
  chip.click();
  await settle(0);
  assert.deepEqual(m.picks, [
    {
      name: 'Shibuya 109',
      lat: 35.6595,
      lon: 139.6987,
      types: [],
      source: 'photon',
    },
  ]);
});

test('picks that are no place tell nothing: a layer, a plan, a question', async (t) => {
  stubPhoton(t);
  const m = omnibar(t);
  await m.type('turn on flights');
  await m.enter();
  assert.deepEqual(m.switched, [['flights', true]]);
  await m.type('go to Austin and show flights');
  await m.enter();
  assert.equal(m.calls.at(-1)?.[0], 'fly_to_location', 'the plan ran');
  await m.type('how far is paris');
  await m.enter();
  assert.deepEqual(m.picks, []);
});

test('a preset landmark’s or city’s chip tells its place as a preset, so the last pin goes', async (t) => {
  // The chips picked are kept as recent places: none before, none after.
  const store = globalThis.localStorage;
  store.removeItem('gev:omnibar:recent-places');
  t.after(() => store.removeItem('gev:omnibar:recent-places'));
  // A region Photon finds, which offers the preset cities inside it.
  stubPhoton(t, (q) =>
    q === 'Kanto'
      ? [
          {
            geometry: { type: 'Point', coordinates: [139.7, 36.0] },
            properties: {
              name: 'Kanto',
              country: 'Japan',
              countrycode: 'jp',
              osm_key: 'boundary',
              osm_value: 'administrative',
              type: 'state',
              extent: [138.4, 37.2, 140.9, 34.8],
            },
          },
        ]
      : [],
  );
  const m = omnibar(t);
  // A preset city's landmark, from the strip.
  await m.type('Tokyo');
  const landmark = document.querySelector('.omnibar-strip__chip');
  assert.ok(landmark);
  landmark.click();
  await settle(0);
  assert.equal(m.picks.length, 1);
  assert.equal(m.picks[0].source, 'preset');
  assert.ok(Number.isFinite(m.picks[0].lat) && Number.isFinite(m.picks[0].lon));
  // A preset city, offered in a region.
  await m.type('Kanto');
  await settle();
  // The city's own chip, not the landmark now kept as a recent place.
  const city = [...document.querySelectorAll('.omnibar-strip__chip')].find(
    (chip) => chip.textContent.trim().endsWith('Tokyo'),
  );
  assert.ok(city);
  city.click();
  await settle(0);
  assert.equal(m.picks.length, 2);
  assert.equal(m.picks[1].name, 'Tokyo');
  assert.equal(m.picks[1].source, 'preset');
});

test('without a runner a place chip whose search is refused tells nothing; one found tells its place', async (t) => {
  const store = globalThis.localStorage;
  store.setItem(
    'gev:omnibar:recent-places',
    JSON.stringify([
      {
        name: 'Shibuya 109',
        latitude: 35.6595,
        longitude: 139.6987,
        placeTypes: [],
        source: 'photon',
      },
    ]),
  );
  t.after(() => store.removeItem('gev:omnibar:recent-places'));
  stubPhoton(t);
  let answer;
  const m = omnibar(t, { runner: false, search: () => answer });
  const chip = () =>
    [...document.querySelectorAll('.omnibar-strip__chip')].find((each) =>
      each.textContent.includes('Shibuya 109'),
    );
  await m.type('Tokyo');
  chip().click();
  await settle(0);
  assert.deepEqual(m.searched, ['35.6595, 139.6987']);
  assert.deepEqual(m.picks, [], 'a refused search went nowhere');
  answer = true;
  await m.type('Tokyo');
  chip().click();
  await settle(0);
  assert.deepEqual(
    m.picks.map(({ name, source }) => [name, source]),
    [['Shibuya 109', 'photon']],
  );
});

test('a lookup still out is overtaken by the next place pick, never by a pick that is no place', async (t) => {
  stubPhoton(t);
  let finish;
  const state = {
    status: 'found',
    query: null,
    destination: {
      latitude: 59.6105,
      longitude: 16.5449,
      navigationMode: 'precise-place',
    },
  };
  const m = omnibar(t, {
    search(query) {
      state.query = query;
      return new Promise((resolve) => (finish = resolve));
    },
    lookup: () => state,
  });
  // A layer picked while the lookup is out: the lookup still tells.
  await m.type('storgatan 5 västerås');
  await m.enter();
  await m.type('turn on flights');
  await m.enter();
  finish(true);
  await settle(0);
  assert.deepEqual(
    m.picks.map(({ name, source }) => [name, source]),
    [['Storgatan 5 Västerås', 'lookup']],
  );
  // Typed coordinates picked while another lookup is out: they win, and the
  // lookup tells nothing when it comes in.
  await m.type('kungsgatan 3 västerås');
  await m.enter();
  await m.type('59.6113, 16.5443');
  await m.enter();
  finish(true);
  await settle(0);
  assert.deepEqual(
    m.picks.map(({ name, source }) => [name, source]),
    [
      ['Storgatan 5 Västerås', 'lookup'],
      ['59.6113, 16.5443', 'typed'],
    ],
  );
});

test('a host that throws changes nothing in the field', async (t) => {
  stubPhoton(t);
  const m = omnibar(t, {
    picked() {
      throw new Error('the host failed');
    },
  });
  await m.type('turn on flights');
  await m.enter();
  assert.deepEqual(m.switched, [['flights', true]]);
  await m.type('59.6113, 16.5443');
  await m.enter();
  assert.equal(m.calls.length, 1);
  assert.equal(
    document.querySelector('#gev-omnibar [role="alert"]')?.textContent.trim() ||
      '',
    '',
  );
});

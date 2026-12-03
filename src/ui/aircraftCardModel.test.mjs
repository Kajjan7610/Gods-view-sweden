// src/ui/aircraftCardModel.test.mjs — a selected aircraft's card offers its
// 3D model view: the card reads what picks the fleet model from the entity
// description and hands it to the renderer's card preview. Over happy-dom.
import '../testSupport/registerDom.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinia } from 'pinia';
import { createApp, nextTick } from 'vue';
import {
  fleetModelSetLoading,
  loadFleetModelSet,
  resetFleetModelSet,
} from '../data/fleetModels.js';
import { fetchPublicFile } from '../testSupport/fleetGlb.mjs';
import ContextView from './views/ContextView.vue';
import { useEntityCardStore } from './stores/entityCard.js';
import { usePanelChromeStore } from './stores/panelChrome.js';

// The card's model view draws only once the fleet model set has loaded.
const silentInfo = console.info;
console.info = () => {};
await loadFleetModelSet({ fetchImpl: fetchPublicFile });
console.info = silentInfo;

const AIRLINER = Object.freeze({
  icao24: 'a1b2c3',
  callsign: 'DAL1',
  typeCode: 'B738',
  category: 'A3',
  lat: 30.27,
  lon: -97.74,
  altitudeM: 9000,
  heading: 90,
});

/**
 * The Context panel over happy-dom with Live Flights on and one airliner in
 * it, the renderer's card previews listed in `asked`; every fetch is
 * answered by `fetch`. `photo` is the tracked plane's photo the layer has
 * looked up, if any. `open()` selects the airliner, as a click does.
 */
function contextWithFlights(t, fetch, { photo = null } = {}) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = fetch;
  document.body.replaceChildren();
  const host = document.body.appendChild(document.createElement('div'));
  const pinia = createPinia();
  const app = createApp(ContextView).use(pinia);
  const cards = useEntityCardStore(pinia);
  const chrome = usePanelChromeStore(pinia);
  let owner = null;
  t.after(() => {
    cards.connect(null);
    if (owner) chrome.detach(owner);
    app.unmount();
    globalThis.fetch = realFetch;
  });
  app.mount(host);
  owner = chrome.connect({});
  const asked = [];
  const previews = {
    model(_host, model) {
      asked.push(model);
      return { setActive() {}, destroy() {} };
    },
  };
  const flights = {
    id: 'flights',
    name: 'Live Flights',
    enabled: true,
    stats: { count: 1, lastUpdate: Date.now() },
    module: {
      getAnalystRecords: () => [AIRLINER],
      getTrackedSubject: () => (photo ? { id: AIRLINER.icao24, photo } : null),
    },
  };
  const dataManager = {
    layers: new Map([['flights', flights]]),
    isEnabled: (id) => id === 'flights',
    getAll: () => [flights],
  };
  cards.connect({
    dataManager: () => dataManager,
    regionalBrief: async () => null,
    previews: () => previews,
    canFollow: () => false,
  });
  chrome.publish(owner, 'global-context-panel', { collapsed: false });
  return {
    cards,
    asked,
    open: () =>
      cards.select({
        layerId: 'flights',
        id: AIRLINER.icao24,
        record: AIRLINER,
      }),
  };
}

test('a selected aircraft card shows its 3D model view and asks the renderer for its model', async (t) => {
  const { cards, asked, open } = contextWithFlights(
    t,
    async () => new Response('', { status: 503 }),
  );
  assert.ok(open());
  await nextTick();
  await nextTick();
  assert.equal(cards.card?.kind, 'aircraft');
  assert.ok(
    document.querySelector('.aircraft-hero'),
    'the card shows the aircraft model view',
  );
  assert.equal(asked.length, 1, 'the renderer was asked for the model');
  assert.ok(asked[0].gltf, 'with the fleet model the globe draws');
});

/**
 * A fetch serving the fleet set's files from public/ and refusing anything
 * else a card asks for, each address listed in `requests`; `catalog()` is
 * how often the set's catalog was asked for. No fleet set is loaded.
 */
function fleetFilesOnly(t) {
  resetFleetModelSet();
  t.after(resetFleetModelSet);
  t.mock.method(console, 'info', () => {});
  const requests = [];
  return {
    fetch: async (url) => {
      requests.push(String(url));
      return String(url).includes('/models/fleet/')
        ? fetchPublicFile(url)
        : new Response('', { status: 503 });
    },
    catalog: () =>
      requests.filter((url) => url.endsWith('/models/fleet/catalog.json'))
        .length,
  };
}

// Swedish fork: the fleet set loads the first time a model could be drawn, so
// a card can open before any layer has asked for it. The card offers its 3D
// view but opens on another, asks for the set only once 3D is chosen, and
// shows its model once the set is in.
test('a card opened before the fleet set is loaded asks for nothing until its 3D view is chosen, then shows its model', async (t) => {
  const { fetch, catalog } = fleetFilesOnly(t);
  const { asked, open } = contextWithFlights(t, fetch);
  await nextTick();
  assert.ok(open());
  await nextTick();
  await nextTick();
  assert.equal(
    document.querySelector('.aircraft-hero'),
    null,
    'it does not open on its model',
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(catalog(), 0, 'nothing is fetched as the card opens');
  document
    .querySelector('.entity-card__preview-switch button[title="3D model"]')
    .click();
  await nextTick();
  await nextTick();
  assert.ok(
    document.querySelector('.aircraft-hero'),
    'chosen, the model view waits for the set rather than giving up',
  );
  assert.equal(catalog(), 1, 'the card asks for the set');
  assert.equal(asked.length, 0, 'no model to draw yet');
  await fleetModelSetLoading();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(asked.length, 1, 'the renderer was asked for the model');
  assert.ok(asked[0].gltf, 'with the fleet model the globe draws');
  assert.equal(catalog(), 1, 'the set was fetched once');
});

// Swedish fork: a card that shows its photo first makes its model view only
// once that is chosen (EntityPreview makes a view as it first shows), and the
// view asks for the fleet set only then.
test('a model view behind the card’s photo asks for nothing until it is chosen', async (t) => {
  const { fetch, catalog } = fleetFilesOnly(t);
  const { asked, open } = contextWithFlights(t, fetch, {
    // An address that never resolves; happy-dom loads no image anyway.
    photo: {
      src: 'https://photos.example.invalid/plane.jpg',
      photographer: 'A. Spotter',
    },
  });
  assert.ok(open());
  await nextTick();
  await nextTick();
  assert.ok(document.querySelector('.entity-hero__photo'), 'the photo shows');
  assert.equal(
    document.querySelector('.aircraft-hero'),
    null,
    'its model view is not made behind it',
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(catalog(), 0, 'a model view not shown asks for nothing');
  document
    .querySelector('.entity-card__preview-switch button[title="3D model"]')
    .click();
  await nextTick();
  await nextTick();
  assert.ok(document.querySelector('.aircraft-hero'), 'chosen, it shows');
  assert.equal(catalog(), 1, 'shown, it asks for the set');
  await fleetModelSetLoading();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(asked.length, 1, 'the renderer was asked for the model');
  assert.ok(asked[0].gltf, 'with the fleet model the globe draws');
});

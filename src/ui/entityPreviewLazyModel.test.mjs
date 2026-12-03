// Swedish fork: the fleet set (every model file) is fetched only once a model
// could be drawn on the globe or a card's 3D view is picked. A card opened
// before then keeps "3D" in its switch but neither opens on it nor turns to
// it (entityHeroViews.js), offers Play only while other views can take turns,
// and shows its placeholder while no other view can show.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { installVueDom } from '../testSupport/vueDom.mjs';
import {
  fleetModelSetLoading,
  loadFleetModelSet,
  resetFleetModelSet,
} from '../data/fleetModels.js';
import { fetchPublicFile } from '../testSupport/fleetGlb.mjs';

// Vue is loaded after the test DOM is in place: it reads `document` as it
// loads.
let h;
let mount;
let createPinia;
let EntityPreview;
let uninstall;
let HERO_AUTOPLAY_MS;
before(async () => {
  uninstall = installVueDom();
  ({ h } = await import('vue'));
  ({ mount } = await import('@vue/test-utils'));
  ({ createPinia } = await import('pinia'));
  EntityPreview = (await import('./views/panels/EntityPreview.vue')).default;
  ({ HERO_AUTOPLAY_MS } = await import('./entityHeroViews.js'));
});
after(() => uninstall());

const STUBS = {
  AircraftModelHero: true,
  CctvPreview: true,
  StreetViewHero: true,
  CloseUpMap: true,
  FlightCockpitView: true,
  FeedDot: true,
  RouteGlobe: true,
  SatelliteGroundView: true,
};

/** A regional train on the map: its model views are 3D and Map. */
const TRAIN = Object.freeze({
  key: 'rail:1',
  kind: 'train',
  layerId: 'rail',
  identity: { id: '1' },
  lat: 59.61,
  lon: 16.54,
  modelSubject: {
    fleet: 'transit',
    railCategory: 'regional',
    railMode: 'rail',
  },
});

function mountPreview(t, card) {
  const wrapper = mount(EntityPreview, {
    props: { card, title: 'TEST' },
    global: { plugins: [createPinia()], stubs: STUBS },
    slots: {
      placeholder: () => h('div', { class: 'entity-hero__placeholder' }),
    },
  });
  t.after(() => wrapper.unmount());
  return wrapper;
}

const settle = async (wrapper) => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await wrapper.vm.$nextTick();
};
const shown = (wrapper) =>
  wrapper
    .findAll('.entity-card__preview-switch button.active')
    .map(
      (button) =>
        button.attributes('aria-label') ||
        button.attributes('title') ||
        button.text(),
    );
const playButton = (wrapper) => wrapper.find('.entity-card__preview-play');

/** No fleet set loaded or loading, and the console kept quiet, for one test. */
function noFleetSet(t) {
  resetFleetModelSet();
  t.after(resetFleetModelSet);
  t.mock.method(console, 'info', () => {});
}

test('opened before the set is fetched, a card offers no Play when only its map could take turns', async (t) => {
  noFleetSet(t);
  const wrapper = mountPreview(t, TRAIN);
  await settle(wrapper);
  assert.deepEqual(shown(wrapper), ['Map'], 'it opens on its map');
  assert.ok(wrapper.find('button[title="3D model"]').exists(), '3D is offered');
  assert.equal(playButton(wrapper).exists(), false, 'no Play to press in vain');
  assert.equal(fleetModelSetLoading(), null, 'nothing is fetched');
});

test('once a layer has loaded the set, the card offers Play and its model takes its turn', async (t) => {
  noFleetSet(t);
  const wrapper = mountPreview(t, TRAIN);
  await settle(wrapper);
  // A layer asks for the set meanwhile, and the card refreshes.
  await loadFleetModelSet({ fetchImpl: fetchPublicFile });
  await wrapper.setProps({ card: { ...TRAIN, heading: 10 } });
  await settle(wrapper);
  assert.deepEqual(shown(wrapper), ['Map'], 'the view does not turn by itself');
  assert.ok(playButton(wrapper).exists(), 'Play is offered');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  wrapper.findComponent({ name: 'CloseUpMap' }).vm.$emit('state', 'ready');
  await playButton(wrapper).trigger('click');
  await wrapper.vm.$nextTick();
  t.mock.timers.tick(HERO_AUTOPLAY_MS);
  await wrapper.vm.$nextTick();
  assert.deepEqual(shown(wrapper), ['3D model'], 'the model takes its turn');
});

test('with no other view to show, the card shows its placeholder behind "3D" until it is picked', async (t) => {
  noFleetSet(t);
  // A train with no position: no map, its model the only view.
  const wrapper = mountPreview(t, {
    ...TRAIN,
    key: 'rail:2',
    lat: NaN,
    lon: NaN,
  });
  await settle(wrapper);
  assert.deepEqual(shown(wrapper), [], 'no view opens the card');
  assert.ok(
    wrapper.find('.entity-hero__placeholder').exists(),
    'the placeholder, not an empty tile',
  );
  assert.ok(wrapper.find('button[title="3D model"]').exists(), '3D is offered');
  assert.equal(playButton(wrapper).exists(), false);
  await wrapper.get('button[title="3D model"]').trigger('click');
  await settle(wrapper);
  assert.deepEqual(shown(wrapper), ['3D model'], 'picked, the model shows');
  assert.equal(wrapper.find('.entity-hero__placeholder').exists(), false);
  assert.ok(playButton(wrapper).exists(), 'and Play turns it round');
});

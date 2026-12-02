// The CITY panel's NOW tab as it renders a presented dossier, over happy-dom.
import '../testSupport/registerDom.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { useCityDossierStore } from './stores/cityDossier.js';
import CityDossierPanel from './views/panels/CityDossierPanel.vue';

/** A dossier on its NOW tab with only the weather in. */
const nowView = (weather) => ({
  code: '1984',
  name: 'Arboga',
  subtitle: 'Arboga municipality',
  visits: '',
  status: 'ready',
  error: '',
  tab: 'now',
  tabs: [],
  now: {
    loading: false,
    pending: '',
    failed: '',
    weather,
    alerts: [],
    alertsNote: '',
    air: null,
    sun: '07:45–15:30',
    aurora: null,
    kris: null,
    wastewater: null,
    cameras: null,
    trains: null,
    local: null,
    queues: null,
    incidents: null,
    flights: [],
    police: null,
    radio: null,
  },
  arrival: null,
  source: 'SMHI · Open-Meteo',
});

test('"Weather now" shows its source as a link beside the values', async (t) => {
  document.body.replaceChildren();
  const host = document.body.appendChild(document.createElement('div'));
  const pinia = createPinia();
  setActivePinia(pinia);
  const app = createApp(CityDossierPanel);
  app.use(pinia);
  app.mount(host);
  t.after(() => {
    app.unmount();
    document.body.replaceChildren();
  });
  useCityDossierStore().publish(
    nowView({
      value: '3°C',
      detail: 'Overcast · wind 3.0 m/s',
      credit: {
        text: 'Weather data by Open-Meteo.com',
        url: 'https://open-meteo.com/',
      },
    }),
  );
  await nextTick();
  const row = [...document.querySelectorAll('.city-dossier-rows > div')].find(
    (node) => node.querySelector('dt')?.textContent === 'Weather now',
  );
  assert.ok(row, 'the weather row shows');
  const link = row.querySelector('dd a');
  assert.ok(link, 'the credit sits in the row, beside the values');
  assert.equal(link.textContent, 'Weather data by Open-Meteo.com');
  assert.equal(link.getAttribute('href'), 'https://open-meteo.com/');
  assert.equal(link.getAttribute('target'), '_blank');
});

test('the air station is named in the air-quality row, not under the police list', async (t) => {
  document.body.replaceChildren();
  const host = document.body.appendChild(document.createElement('div'));
  const pinia = createPinia();
  setActivePinia(pinia);
  const app = createApp(CityDossierPanel);
  app.use(pinia);
  app.mount(host);
  t.after(() => {
    app.unmount();
    document.body.replaceChildren();
  });
  const view = nowView(null);
  useCityDossierStore().publish({
    ...view,
    now: {
      ...view.now,
      air: {
        value: 'EAQI Good',
        risk: 'Low risk',
        color: '#50f0e6',
        station: 'Measured at Arboga Centrum',
      },
      police: {
        summary: '1 notice in the last 24 hours',
        items: [
          {
            key: 'p1',
            title: 'Stöld/inbrott',
            time: '4 Nov, 20:33',
            url: 'https://polisen.se/p1',
          },
        ],
      },
    },
  });
  await nextTick();
  const row = [...document.querySelectorAll('.city-dossier-rows > div')].find(
    (node) => node.querySelector('dt')?.textContent === 'Air quality',
  );
  assert.ok(row, 'the air-quality row shows');
  assert.match(
    row.querySelector('dd').textContent,
    /Measured at Arboga Centrum/,
  );
  // Said once, in its own row: nothing after the police list names it.
  const section = document.querySelector('[role="tabpanel"]');
  assert.equal(
    section.textContent.split('Measured at Arboga Centrum').length - 1,
    1,
  );
  const police = document.querySelector('.city-dossier-police');
  assert.doesNotMatch(
    police.nextElementSibling?.textContent ?? '',
    /Measured at/,
  );
});

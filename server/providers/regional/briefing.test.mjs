// The cockpit's regional briefing: over Sweden SMHI gives the conditions and
// Open-Meteo is asked only when SMHI has no reading. Fake fetch; no network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { regionalBriefProxy } from './briefing.js';

const GAVLE = { latitude: 60.67, longitude: 17.14 };
const SWEDISH_PLACE = {
  label: 'Gävle, Gävleborgs län',
  locality: 'Gävle',
  region: 'Gävleborgs län',
  country: 'Sverige',
  countryCode: 'SE',
  source: 'Wikidata',
};
const SMHI_READING = { temperatureC: -3, source: 'smhi' };
const OPEN_METEO = {
  current: { time: '2026-12-02T10:00', temperature_2m: -2 },
  utc_offset_seconds: 3600,
  timezone: 'Europe/Stockholm',
};

/** The route over a fake fetch that counts what it is asked. */
function briefing(t, { smhi }) {
  const asked = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    asked.push(new URL(url).hostname);
    if (new URL(url).hostname === 'api.open-meteo.com')
      return Response.json(OPEN_METEO);
    throw new TypeError('fetch failed');
  });
  const smhiAsked = [];
  const proxy = regionalBriefProxy({
    placeProvider: async () => null,
    swedish: {
      place: () => SWEDISH_PLACE,
      weather: async (point) => {
        smhiAsked.push(point);
        return smhi;
      },
      alerts: async () => ({ status: 'ready', alerts: [] }),
    },
  });
  let handler = null;
  proxy.configureServer({
    middlewares: { use: (route, fn) => (handler = fn) },
  });
  const get = async ({ latitude, longitude }) => {
    const res = {
      writeHead(status) {
        this.status = status;
      },
      end(body) {
        this.body = JSON.parse(body);
      },
    };
    await handler(
      {
        method: 'GET',
        url: `/?latitude=${latitude}&longitude=${longitude}`,
        headers: {},
        socket: {},
      },
      res,
    );
    return res;
  };
  return { get, asked, smhiAsked };
}

test('over Sweden SMHI gives the conditions and Open-Meteo is not asked', async (t) => {
  const { get, asked, smhiAsked } = briefing(t, { smhi: SMHI_READING });
  const res = await get(GAVLE);
  assert.equal(res.status, 200);
  assert.equal(res.body.weatherSource, 'SMHI');
  assert.equal(res.body.weather.temperatureC, -3);
  assert.equal(smhiAsked.length, 1);
  assert.deepEqual(asked, [], 'no Open-Meteo call');
});

test('over Sweden Open-Meteo stands in when SMHI has no reading', async (t) => {
  const { get, asked } = briefing(t, { smhi: null });
  const res = await get(GAVLE);
  assert.equal(res.status, 200);
  assert.equal(res.body.weatherSource, 'Open-Meteo');
  assert.equal(res.body.weather.temperatureC, -2);
  assert.deepEqual(asked, ['api.open-meteo.com']);
});

test('outside Sweden Open-Meteo is asked and SMHI is not', async (t) => {
  const { get, asked, smhiAsked } = briefing(t, { smhi: SMHI_READING });
  const res = await get({ latitude: 48.85, longitude: 2.35 });
  assert.equal(res.body.weatherSource, 'Open-Meteo');
  assert.equal(smhiAsked.length, 0);
  assert.deepEqual(asked, ['api.open-meteo.com']);
});

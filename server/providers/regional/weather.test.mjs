// Swedish fork: Open-Meteo's free allowance, counted for every dev server on
// the machine, and the short keep of an exact point's answer. Fake fetch and
// clock; no network.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  OPEN_METEO_DAILY_CAP,
  OPEN_METEO_HOURLY_CAP,
  OPEN_METEO_POINT_TTL_MS,
  createOpenMeteoGate,
  fetchRegionalWeather,
  setSharedOpenMeteoGate,
} from './weather.js';

const ANSWER = {
  current: { time: '2026-12-02T10:00', temperature_2m: -2, weather_code: 3 },
  utc_offset_seconds: 3600,
  timezone: 'Europe/Stockholm',
};
const NOON = Date.UTC(2026, 11, 2, 12);

/** A fake Open-Meteo that lists the points it is asked about. */
function openMeteo(t) {
  const asked = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const { hostname, searchParams } = new URL(url);
    assert.equal(hostname, 'api.open-meteo.com');
    asked.push(
      `${searchParams.get('latitude')},${searchParams.get('longitude')}`,
    );
    return Response.json(ANSWER);
  });
  return asked;
}

/** A gate of the test's own, put back to the default afterwards. */
function gate(t, options) {
  const warned = [];
  const own = createOpenMeteoGate({
    warn: (...args) => warned.push(args.join(' ')),
    ...options,
  });
  setSharedOpenMeteoGate(own);
  t.after(() => setSharedOpenMeteoGate(null));
  return { own, warned };
}

function tempDir(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'gev-open-meteo-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('the caps stay under the free allowance of 10,000 a day and 5,000 an hour', () => {
  assert.ok(OPEN_METEO_DAILY_CAP < 10_000);
  assert.ok(OPEN_METEO_HOURLY_CAP < 5_000);
  assert.ok(OPEN_METEO_HOURLY_CAP < OPEN_METEO_DAILY_CAP);
});

test("over the hour's calls Open-Meteo is not asked, and the next hour asks again", async (t) => {
  let now = NOON;
  t.mock.method(Date, 'now', () => now);
  const asked = openMeteo(t);
  const { own, warned } = gate(t, { now: () => now, hourlyCap: 2 });
  const point = { latitude: 59.33, longitude: 18.06 };
  assert.equal((await fetchRegionalWeather(point)).temperatureC, -2);
  assert.equal((await fetchRegionalWeather(point)).source, 'open-meteo');
  assert.equal(await fetchRegionalWeather(point), null, 'unavailable');
  assert.equal(await fetchRegionalWeather(point), null);
  assert.equal(asked.length, 2, 'the refused calls were not sent');
  assert.equal(warned.length, 1, 'said once for the hour');
  assert.match(warned[0], /2 calls for the hour are used/);
  assert.deepEqual(own.used(), { day: 2, hour: 2 });
  now += 60 * 60_000;
  assert.equal((await fetchRegionalWeather(point)).temperatureC, -2);
  assert.equal(asked.length, 3);
  assert.deepEqual(own.used(), { day: 3, hour: 1 });
});

test("over the day's calls nothing is sent until the next UTC day", async (t) => {
  let now = NOON;
  t.mock.method(Date, 'now', () => now);
  const asked = openMeteo(t);
  const { warned } = gate(t, { now: () => now, dailyCap: 2 });
  const point = { latitude: 57.71, longitude: 11.97 };
  await fetchRegionalWeather(point);
  now += 60 * 60_000;
  await fetchRegionalWeather(point);
  now += 60 * 60_000;
  assert.equal(await fetchRegionalWeather(point), null);
  assert.equal(asked.length, 2);
  assert.match(warned.at(-1), /2 calls for the day are used/);
  now = Date.UTC(2026, 11, 3, 0, 5);
  assert.equal((await fetchRegionalWeather(point)).temperatureC, -2);
  assert.equal(asked.length, 3);
});

test('the dev servers on one machine share the counts through the state folder', async (t) => {
  let now = NOON;
  t.mock.method(Date, 'now', () => now);
  const asked = openMeteo(t);
  const dir = tempDir(t);
  const quiet = () => {};
  const first = createOpenMeteoGate({
    stateDir: dir,
    now: () => now,
    hourlyCap: 3,
    warn: quiet,
  });
  const second = createOpenMeteoGate({
    now: () => now,
    hourlyCap: 3,
    warn: quiet,
  });
  // Another server's gate, given the machine's folder as the composition
  // gives it (server/providers/local.js).
  second.persistUsage(dir);
  setSharedOpenMeteoGate(first);
  t.after(() => setSharedOpenMeteoGate(null));
  const point = { latitude: 63.83, longitude: 20.26 };
  await fetchRegionalWeather(point);
  await fetchRegionalWeather(point);
  assert.deepEqual(second.used(), { day: 2, hour: 2 });
  assert.equal(second.admit(), true, 'the third call, on the other server');
  assert.equal(first.admit(), false, 'the hour is used on both');
  assert.equal(asked.length, 2);
});

test("an exact point's answer serves its ~1 km cell for ten minutes; other reads are not kept", async (t) => {
  let now = NOON;
  t.mock.method(Date, 'now', () => now);
  const asked = openMeteo(t);
  gate(t, { now: () => now });
  const exact = { exactPoint: true };
  // Both in the cell 55.60, 13.00; the third in the cell north of it.
  const here = { latitude: 55.60312, longitude: 13.00071 };
  const near = { latitude: 55.60488, longitude: 13.00404 };
  const away = { latitude: 55.61512, longitude: 13.00071 };
  const first = await fetchRegionalWeather(here, exact);
  assert.equal(first.timeZone, 'Europe/Stockholm');
  assert.equal(first.latitude, undefined, 'no coordinates are kept');
  assert.deepEqual(await fetchRegionalWeather(near, exact), first);
  assert.deepEqual(asked, ['55.60312,13.00071'], 'the cell answered once');
  await fetchRegionalWeather(away, exact);
  assert.equal(asked.length, 2, 'another cell is asked');
  // Coarse reads keep their own caches in the routes, not here.
  await fetchRegionalWeather(here);
  assert.equal(asked.length, 3);
  now += OPEN_METEO_POINT_TTL_MS;
  await fetchRegionalWeather(near, exact);
  assert.equal(asked.at(-1), '55.60488,13.00404', 'asked after ten minutes');
});

// The cockpit's headlines outside Sweden come from GDELT, one request every
// 5.5 s: a 429 leaves GDELT alone for a minute, also for the requests
// already waiting their turn, and only a few may wait. Fake clock and fetch.
import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchRegionalNews } from './news.js';

const paris = (n) => ({ locality: `Paris ${n}`, countryCode: 'FR' });
/** Lets the promise chains run on without moving the fake clock. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** A fake clock (a day on from the last test's) and a fake GDELT. */
function gdelt(t, answer) {
  t.mock.timers.enable({
    apis: ['setTimeout', 'Date'],
    now: Date.parse('2026-12-02T10:00:00Z') + (gdelt.day += 86_400_000),
  });
  const asked = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(new URL(url).hostname, 'api.gdeltproject.org');
    asked.push(url);
    return answer(asked.length);
  });
  return asked;
}
gdelt.day = 0;

test('a 429 holds back the requests already waiting their turn', async (t) => {
  const asked = gdelt(t, (n) =>
    n === 1 ? new Response('', { status: 429 }) : Response.json({ articles: [] }),
  );
  const first = fetchRegionalNews(paris(1));
  const second = fetchRegionalNews(paris(2));
  const third = fetchRegionalNews(paris(3));
  await settle();
  assert.equal((await first).status, 'unavailable');
  assert.equal(asked.length, 1);
  // The second's turn comes 5.5 s on, inside the minute GDELT is left alone.
  t.mock.timers.tick(5_500);
  await settle();
  assert.equal((await second).status, 'unavailable');
  assert.equal((await third).status, 'unavailable');
  assert.equal(asked.length, 1, 'no call while GDELT is left alone');
  // A minute on GDELT is asked again.
  t.mock.timers.tick(60_000);
  const later = fetchRegionalNews(paris(4));
  await settle();
  assert.equal((await later).status, 'empty');
  assert.equal(asked.length, 2);
});

test('only a few requests wait their turn; one more is answered at once', async (t) => {
  const asked = gdelt(t, () => Response.json({ articles: [] }));
  const first = fetchRegionalNews(paris(1));
  await settle();
  const waiting = [2, 3, 4].map((n) => fetchRegionalNews(paris(n)));
  const turnedAway = await Promise.race([
    fetchRegionalNews(paris(5)),
    settle().then(() => ({ status: 'still waiting' })),
  ]);
  assert.equal(turnedAway.status, 'unavailable');
  assert.equal((await first).status, 'empty');
  for (let turn = 0; turn < 3; turn += 1) {
    t.mock.timers.tick(5_500);
    await settle();
  }
  for (const request of waiting) assert.equal((await request).status, 'empty');
  assert.equal(asked.length, 4);
});

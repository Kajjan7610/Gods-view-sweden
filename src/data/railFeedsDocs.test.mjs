// The rail registry's counts, and one DATA_SOURCES.md row per feed, none for a feed the registry does not hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  RAIL_ENABLED_FEEDS,
  RAIL_FEED_REGISTRY,
  railFeedNeedsSchedulePack,
  railFeedPositions,
} from './railFeeds.js';

const read = (file) =>
  readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

const counts = {
  registry: RAIL_FEED_REGISTRY.length,
  gps: RAIL_FEED_REGISTRY.filter((feed) => railFeedPositions(feed) === 'gps')
    .length,
  stationReports: RAIL_FEED_REGISTRY.filter(
    (feed) => railFeedPositions(feed) === 'event',
  ).length,
  // Swedish fork: a feed that needs a key (Trafikverket) is not out of the
  // box either.
  outOfTheBox: RAIL_ENABLED_FEEDS.filter(
    (feed) => !railFeedNeedsSchedulePack(feed) && !feed.requiresKey,
  ).length,
  tripUpdates: RAIL_FEED_REGISTRY.filter(
    (feed) => typeof feed.tripUpdatesUrl === 'string',
  ).length,
  staticGtfs: RAIL_FEED_REGISTRY.filter(
    (feed) => typeof feed.staticGtfsUrl === 'string',
  ).length,
};

test('the rail registry holds the pinned feed counts', () => {
  // Swedish fork: the seven feeds with no licence for their positions (MARC
  // since 2026-11-22, SEPTA's two since 2026-11-25) are not polled, and
  // Trafikverket's trains are added (they need the free key).
  assert.deepEqual(counts, {
    registry: 31,
    gps: 30,
    stationReports: 1,
    outOfTheBox: 21,
    tripUpdates: 22,
    staticGtfs: 29,
  });
  assert.equal(
    RAIL_ENABLED_FEEDS.length,
    24,
    'all but the seven unlicensed, with Trafikverket',
  );
  assert.deepEqual(
    RAIL_FEED_REGISTRY.filter(
      (feed) => railFeedPositions(feed) === 'event',
    ).map((feed) => feed.id),
    ['irish-rail'],
    'the station reports are Irish Rail’s',
  );
});

test('DATA_SOURCES.md has one row per rail feed', () => {
  const sources = read('DATA_SOURCES.md');
  const { registry } = counts;
  const rows = sources
    .split('\n')
    .filter((line) => /^\| \*\*.+\| Rail layer trains, /.test(line));
  assert.equal(rows.length, registry, 'one row per feed');
  for (const feed of RAIL_FEED_REGISTRY)
    assert.ok(
      rows.some((row) =>
        // Swedish fork: Trafikverket's national feed names no region; its
        // row is found by its operator.
        feed.region
          ? row.includes(`| Rail layer trains, ${feed.region}:`)
          : row.includes(`: ${feed.operator}.`),
      ),
      `${feed.id} has a row`,
    );
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  easterSunday,
  openingState,
  parseOpeningHours,
  swedishHolidays,
} from './openingHours.js';

// 9 November 2026 is a Monday; Stockholm is UTC+1 then.
const at = (iso) => new Date(iso);

test('common opening hours read into a week of intervals', () => {
  const week = parseOpeningHours(
    'Mo-Fr 08:00-21:00; Sa,Su 09:00-20:00; PH off',
  );
  assert.deepEqual(week[0], [[480, 1260]]);
  assert.deepEqual(week[5], [[540, 1200]]);
  assert.deepEqual(week[6], [[540, 1200]]);
  assert.deepEqual(parseOpeningHours('24/7')[3], [[0, 1440]]);
  assert.deepEqual(parseOpeningHours('07:00-22:00')[2], [[420, 1320]]);
  // Later rules win for the days they name.
  assert.deepEqual(parseOpeningHours('Mo-Su 07:00-22:00; Su 10:00-18:00')[6], [
    [600, 1080],
  ]);
  assert.deepEqual(parseOpeningHours('Mo-Su 07:00-22:00; Su off')[6], []);
  // A span past midnight runs into the next morning.
  assert.deepEqual(parseOpeningHours('Fr 18:00-02:00')[5], [[0, 120]]);
});

test('hours read as mappers often write them', () => {
  // A comma where a semicolon belongs, between two rules.
  const comma = parseOpeningHours('Mo-Fr 07:00-20:00, Sa-Su 08:00-20:00');
  assert.deepEqual(comma[0], [[420, 1200]]);
  assert.deepEqual(comma[4], [[420, 1200]]);
  assert.deepEqual(comma[5], [[480, 1200]]);
  assert.deepEqual(comma[6], [[480, 1200]]);
  // A space in a day list.
  const spaced = parseOpeningHours('Mo-Fr 08:00-20:00; Sa, Su 09:00-19:00');
  assert.deepEqual(spaced[0], [[480, 1200]]);
  assert.deepEqual(spaced[5], [[540, 1140]]);
  assert.deepEqual(spaced[6], [[540, 1140]]);
  // Spaces around the dash of a span.
  assert.deepEqual(
    parseOpeningHours('07:00 - 23:00'),
    Array.from({ length: 7 }, () => [[420, 1380]]),
  );
  assert.deepEqual(parseOpeningHours('Mo-Fr 08:00 - 17:00')[4], [[480, 1020]]);
  // All three at once, and a rule that closes a day.
  const mixed = parseOpeningHours('Mo-Fr 07:00 - 20:00, Sa, Su 08:00-20:00');
  assert.deepEqual(mixed[0], [[420, 1200]]);
  assert.deepEqual(mixed[5], [[480, 1200]]);
  assert.deepEqual(mixed[6], [[480, 1200]]);
  const closed = parseOpeningHours('Mo-Sa 08:00-20:00, Su off');
  assert.deepEqual(closed[5], [[480, 1200]]);
  assert.deepEqual(closed[6], []);
  assert.deepEqual(parseOpeningHours('Sa off, Su 10:00-16:00')[6], [
    [600, 960],
  ]);
  // A comma between two spans of one rule is still that.
  const lunch = parseOpeningHours('Mo-Fr 08:00-12:00,13:00-17:00; Sa off');
  assert.deepEqual(lunch[0], [
    [480, 720],
    [780, 1020],
  ]);
  assert.deepEqual(lunch[5], []);
  assert.deepEqual(
    openingState(
      'Mo-Fr 07:00-20:00, Sa-Su 08:00-20:00',
      at('2026-11-14T06:30:00Z'),
    ),
    { open: false, opens: '08:00', inDays: 0 },
  );
});

test('forms it does not read are unknown, not guessed', () => {
  assert.equal(parseOpeningHours(''), null);
  assert.equal(parseOpeningHours(null), null);
  assert.equal(parseOpeningHours('Jan-Mar Mo-Fr 08:00-17:00'), null);
  assert.equal(parseOpeningHours('May 13-Sep 06 Mo-Su 10:00-18:00'), null);
  assert.equal(parseOpeningHours('Mo-Fr sunrise-sunset'), null);
  assert.equal(parseOpeningHours('sunrise-sunset'), null);
  assert.equal(parseOpeningHours('by appointment'), null);
  assert.equal(
    parseOpeningHours('Mo-Fr 08:00-17:00, Jan-Mar Sa 10:00-14:00'),
    null,
  );
  assert.equal(openingState('by appointment'), null);
});

test('Easter falls where the Gregorian computus puts it', () => {
  const easter = (year) => new Date(easterSunday(year)).toISOString();
  assert.equal(easter(2019), '2019-04-21T00:00:00.000Z');
  assert.equal(easter(2024), '2024-03-31T00:00:00.000Z');
  assert.equal(easter(2025), '2025-04-20T00:00:00.000Z');
  assert.equal(easter(2026), '2026-04-05T00:00:00.000Z');
  assert.equal(easter(2027), '2027-03-28T00:00:00.000Z');
  assert.equal(easter(2038), '2038-04-25T00:00:00.000Z');
});

test('the Swedish holidays a PH rule covers, eves shops keep included', () => {
  const days = [...swedishHolidays(2026)]
    .sort((a, b) => a - b)
    .map((ms) => new Date(ms).toISOString().slice(0, 10));
  assert.deepEqual(days, [
    '2026-01-01',
    '2026-01-06',
    '2026-04-03',
    '2026-04-05',
    '2026-04-06',
    '2026-05-01',
    '2026-05-14',
    '2026-05-24',
    '2026-06-06',
    '2026-06-19',
    '2026-06-20',
    '2026-10-31',
    '2026-12-24',
    '2026-12-25',
    '2026-12-26',
    '2026-12-31',
  ]);
  // Midsummer is the Saturday of 20–26 June, All Saints' the one of 31
  // October to 6 November.
  assert.ok(swedishHolidays(2027).has(Date.UTC(2027, 5, 26)));
  assert.ok(swedishHolidays(2027).has(Date.UTC(2027, 10, 6)));
});

test('a PH rule withholds the state on a Swedish holiday, and only then', () => {
  const hours = 'Mo-Su 07:00-22:00; PH off';
  // An ordinary Wednesday, 11:00 in Stockholm.
  assert.deepEqual(openingState(hours, at('2026-11-11T10:00:00Z')), {
    open: true,
    closes: '22:00',
  });
  assert.equal(openingState(hours, at('2026-12-25T11:00:00Z')), null);
  // Långfredagen 2027, in summer time (UTC+2).
  assert.equal(openingState(hours, at('2027-03-26T10:00:00Z')), null);
  assert.equal(openingState(hours, at('2026-06-19T10:00:00Z')), null);
  // The holiday is Stockholm's date: 22:30 UTC on 18 June is already 00:30
  // on midsommarafton there.
  assert.equal(openingState(hours, at('2026-06-18T22:30:00Z')), null);
  // 23:30 on the Thursday before: closed, and the morning it would open is
  // midsommarafton's.
  assert.deepEqual(openingState(hours, at('2026-06-18T21:30:00Z')), {
    open: false,
    opens: null,
    inDays: null,
  });
  // Holiday hours of their own are not read either.
  assert.equal(
    openingState(
      'Mo-Fr 08:00-21:00; Sa,Su,PH 10:00-18:00',
      at('2026-12-25T11:00:00Z'),
    ),
    null,
  );
  // Hours without a PH rule keep their state on a holiday.
  assert.deepEqual(
    openingState('Mo-Su 07:00-22:00', at('2026-12-25T11:00:00Z')),
    {
      open: true,
      closes: '22:00',
    },
  );
  // The week itself still reads.
  assert.deepEqual(parseOpeningHours(hours)[4], [[420, 1320]]);
});

test('no opening time is given that falls on a holiday', () => {
  const hours = 'Mo-Su 07:00-22:00; PH off';
  // 23 December, 23:00 in Stockholm: tomorrow is julafton.
  assert.deepEqual(openingState(hours, at('2026-12-23T22:00:00Z')), {
    open: false,
    opens: null,
    inDays: null,
  });
  // Before opening on 23 December, the morning's opening still stands.
  assert.deepEqual(openingState(hours, at('2026-12-23T05:00:00Z')), {
    open: false,
    opens: '07:00',
    inDays: 0,
  });
});

test('a span into a holiday follows only its own rule’s night', () => {
  // 23 December, 23:00: the evening's span runs on to 02:00 on julafton.
  const night = 'Mo-Su 18:00-02:00; PH off';
  assert.deepEqual(openingState(night, at('2026-12-23T22:00:00Z')), {
    open: true,
    closes: '02:00',
  });
  // 01:30 after annandag jul: what ran on from the holiday is not known.
  assert.equal(openingState(night, at('2026-12-27T00:30:00Z')), null);
  // An ordinary night keeps its closing time.
  assert.deepEqual(openingState(night, at('2026-12-22T00:30:00Z')), {
    open: true,
    closes: '02:00',
  });
  // Open around the clock up to a holiday: open, its closing not known, from
  // a week before it (17 December) to the eve before (23 December).
  const allDay = 'Mo-Su 00:00-24:00; PH off';
  for (const iso of ['2026-12-17T11:00:00Z', '2026-12-23T22:00:00Z'])
    assert.deepEqual(
      openingState(allDay, at(iso)),
      { open: true, closes: null, holidayAhead: true },
      iso,
    );
  // With no holiday in the week ahead, around the clock as before.
  assert.deepEqual(openingState(allDay, at('2026-11-11T10:00:00Z')), {
    open: true,
    closes: null,
  });
});

test('a school-holiday rule cannot be dated: no state on any day', () => {
  assert.equal(
    openingState('Mo-Fr 08:00-17:00; SH off', at('2026-11-11T10:00:00Z')),
    null,
  );
});

test('the state says when an open store closes and a closed one opens', () => {
  const hours = 'Mo-Fr 08:00-21:00; Sa,Su 09:00-20:00';
  assert.deepEqual(openingState(hours, at('2026-11-09T10:00:00Z')), {
    open: true,
    closes: '21:00',
  });
  assert.deepEqual(openingState(hours, at('2026-11-09T06:00:00Z')), {
    open: false,
    opens: '08:00',
    inDays: 0,
  });
  assert.deepEqual(openingState(hours, at('2026-11-09T21:30:00Z')), {
    open: false,
    opens: '08:00',
    inDays: 1,
  });
  assert.deepEqual(openingState('24/7', at('2026-11-09T03:00:00Z')), {
    open: true,
    closes: null,
  });
  assert.deepEqual(
    openingState('Mo-Su 07:00-24:00', at('2026-11-09T21:30:00Z')),
    {
      open: true,
      closes: '00:00',
    },
  );
  assert.deepEqual(openingState('Mo-Su off', at('2026-11-09T10:00:00Z')), {
    open: false,
    opens: null,
    inDays: null,
  });
});

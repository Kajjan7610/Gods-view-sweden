/**
 * The common forms of OpenStreetMap `opening_hours` ("Mo-Fr 08:00-21:00;
 * Sa,Su 09:00-20:00", "24/7", "Mo-Su 07:00-22:00; PH off"), read into a
 * week of open intervals, and whether a store is open at a moment. Also as
 * mappers often write them: a comma between rules ("Mo-Fr 07:00-20:00, Sa-Su
 * 08:00-20:00"), a space in a day list ("Sa, Su 09:00-19:00") and spaces
 * around the dash of a time span ("07:00 - 23:00"). Anything richer (months,
 * week numbers, "sunrise", fallbacks) reads as unknown, so the card says
 * nothing rather than guessing. A rule for public holidays ("PH off") leaves
 * the week as it is; on a Swedish public holiday, and on the three eves shops
 * keep as one, whether a store is open is unknown. A school-holiday rule
 * ("SH") cannot be dated, so with one it is never known. Pure — no Cesium,
 * no Node built-ins.
 */

const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const DAY = '(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)';
const DAY_LIST = new RegExp(
  `^(${DAY}(?:-${DAY})?(?:,\\s*${DAY}(?:-${DAY})?)*)\\s+(.+)$`,
);
const SPAN = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/;
/** A rule for public holidays. */
const PUBLIC_HOLIDAY_RULE = /\bPH\b/;
/** A rule for school holidays, which differ by municipality and year. */
const SCHOOL_HOLIDAY_RULE = /\bSH\b/;
const DAY_MS = 86_400_000;
/** A comma after a time, before a day: the next rule begins there. */
const RULE_COMMA = new RegExp(
  `(\\d|off|closed)\\s*,\\s*(?=${DAY}(?![A-Za-z]))`,
  'gi',
);

/** The weekday indexes (Monday 0) a day list like "Mo-Fr,Su" names. */
function dayIndexes(list) {
  const days = [];
  for (const part of list.split(',')) {
    const [from, to = from] = part.trim().split('-');
    // Public and school holidays are not on the calendar this reads.
    if (!DAYS.includes(from) || !DAYS.includes(to)) continue;
    for (let i = DAYS.indexOf(from); ; i = (i + 1) % 7) {
      days.push(i);
      if (i === DAYS.indexOf(to)) break;
    }
  }
  return days;
}

/**
 * The week as each day's own spans (`own`) and the morning a span past
 * midnight runs on into (`spill`, by the day it runs into), or null.
 */
function readWeek(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  if (value.trim() === '24/7')
    return {
      own: Array.from({ length: 7 }, () => [[0, 1440]]),
      spill: Array.from({ length: 7 }, () => []),
    };
  const week = Array.from({ length: 7 }, () => []);
  const spill = Array.from({ length: 7 }, () => []);
  for (const raw of value.replace(RULE_COMMA, '$1;').split(';')) {
    const rule = raw.trim();
    if (!rule) continue;
    const match = rule.match(DAY_LIST);
    const days = match ? dayIndexes(match[1]) : [0, 1, 2, 3, 4, 5, 6];
    const times = (match ? match[2] : rule).trim();
    if (match && !days.length) continue;
    const spans = [];
    if (!/^(off|closed)$/i.test(times))
      for (const part of times.split(',')) {
        const span = part.trim().match(SPAN);
        if (!span) return null;
        const start = Number(span[1]) * 60 + Number(span[2]);
        const end = Number(span[3]) * 60 + Number(span[4]);
        if (start > 1440 || end > 1440 || span[2] > '59' || span[4] > '59')
          return null;
        spans.push([start, end]);
      }
    for (const day of days) {
      week[day] = [];
      spill[(day + 1) % 7] = spill[(day + 1) % 7].filter(
        (entry) => entry.from !== day,
      );
      for (const [start, end] of spans) {
        if (end > start) week[day].push([start, end]);
        else {
          week[day].push([start, 1440]);
          if (end > 0) spill[(day + 1) % 7].push({ from: day, span: [0, end] });
        }
      }
    }
  }
  return {
    own: week,
    spill: spill.map((entries) => entries.map((entry) => entry.span)),
  };
}

/** A day's own spans and the morning run on into it, in order. */
const dayOf = (read, day) =>
  [...read.own[day], ...read.spill[day]].sort((a, b) => a[0] - b[0]);

/**
 * A week of open intervals in minutes after midnight, `week[0]` Monday, or
 * null when the value is missing or in a form this does not read. Later
 * rules replace earlier ones for the days they name; a span past midnight
 * runs on into the next morning.
 */
export function parseOpeningHours(value) {
  const read = readWeek(value);
  return read && Array.from({ length: 7 }, (_, day) => dayOf(read, day));
}

/**
 * Easter Sunday of `year` by the Gregorian computus (Meeus/Jones/Butcher),
 * as the UTC midnight of its date.
 */
export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(year, month - 1, day);
}

/** The Saturday in the week of days from `first` (a UTC midnight). */
const saturdayFrom = (first) =>
  first + ((6 - new Date(first).getUTCDay() + 7) % 7) * DAY_MS;

const holidaysByYear = new Map();

/**
 * The days a "PH" rule is read to cover in Sweden in `year`, as the UTC
 * midnights of their dates: the public holidays, and the eves shops keep as
 * them (midsommarafton, julafton, nyårsafton).
 * @returns {Set<number>}
 */
export function swedishHolidays(year) {
  let days = holidaysByYear.get(year);
  if (days) return days;
  const date = (month, day) => Date.UTC(year, month - 1, day);
  const easter = easterSunday(year);
  const midsummer = saturdayFrom(date(6, 20));
  days = new Set([
    date(1, 1), // nyårsdagen
    date(1, 6), // trettondedag jul
    easter - 2 * DAY_MS, // långfredagen
    easter, // påskdagen
    easter + DAY_MS, // annandag påsk
    date(5, 1), // första maj
    easter + 39 * DAY_MS, // Kristi himmelsfärdsdag
    date(6, 6), // nationaldagen
    easter + 49 * DAY_MS, // pingstdagen
    midsummer - DAY_MS, // midsommarafton
    midsummer, // midsommardagen
    saturdayFrom(date(10, 31)), // alla helgons dag
    date(12, 24), // julafton
    date(12, 25), // juldagen
    date(12, 26), // annandag jul
    date(12, 31), // nyårsafton
  ]);
  holidaysByYear.set(year, days);
  return days;
}

/** Whether the date `dayMs` (a UTC midnight) is one of `swedishHolidays`. */
const isSwedishHoliday = (dayMs) =>
  swedishHolidays(new Date(dayMs).getUTCFullYear()).has(dayMs);

/**
 * The weekday (Monday 0), the minute of the day and the date (`dayMs`, the
 * UTC midnight of the calendar date) at `date` in `timeZone`.
 */
function localClock(date, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return {
    day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(
      parts.weekday,
    ),
    minute: Number(parts.hour) * 60 + Number(parts.minute),
    dayMs: Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
    ),
  };
}

const clock = (minute) =>
  `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

/**
 * Whether a store is open at `date` by its `opening_hours`, or null when they
 * are not readable, have a school-holiday rule, or have a public-holiday rule
 * and `date` falls on a Swedish holiday ("PH off" read "open now" on
 * Christmas Day):
 * `{open: true, closes: 'HH:MM' | null}` (null: open around the clock, or,
 * with `holidayAhead`, open on into a holiday whose hours this does not
 * read) or `{open: false, opens: 'HH:MM' | null, inDays}` (null: no opening
 * this week, or none known before such a holiday).
 */
export function openingState(
  value,
  date = new Date(),
  timeZone = 'Europe/Stockholm',
) {
  if (typeof value === 'string' && SCHOOL_HOLIDAY_RULE.test(value)) return null;
  const read = readWeek(value);
  if (!read) return null;
  const { day, minute, dayMs } = localClock(date, timeZone);
  if (day < 0) return null;
  // With a public-holiday rule, a holiday's own hours are unknown: no state
  // on one, and none that leans on them.
  const holidays = PUBLIC_HOLIDAY_RULE.test(value);
  const holidayIn = (step) =>
    holidays && isSwedishHoliday(dayMs + step * DAY_MS);
  if (holidayIn(0)) return null;
  const within = ([start, end]) => start <= minute && minute < end;
  // The night after a holiday: what ran on from its evening is not known.
  const afterHoliday = holidayIn(-1);
  const current = (afterHoliday ? read.own[day] : dayOf(read, day)).find(
    within,
  );
  if (!current && afterHoliday && read.spill[day].some(within)) return null;
  if (current) {
    // Follow a span that runs on past midnight into the next days.
    let end = current[1];
    let step = 0;
    while (end === 1440 && step < 7) {
      step++;
      const next = (day + step) % 7;
      // Into a holiday only the night the same rule runs on into is known.
      if (holidayIn(step)) {
        const night = read.spill[next].find(([start]) => start === 0);
        return night
          ? { open: true, closes: clock(night[1]) }
          : { open: true, closes: null, holidayAhead: true };
      }
      const span = dayOf(read, next).find(([start]) => start === 0);
      if (!span) break;
      end = span[1];
    }
    return {
      open: true,
      closes: end === 1440 && step >= 7 ? null : clock(end),
    };
  }
  for (let step = 0; step < 7; step++) {
    // Closed now; when it opens on or after a holiday is not known.
    if (holidayIn(step)) return { open: false, opens: null, inDays: null };
    const next = dayOf(read, (day + step) % 7).find(
      ([start]) => step > 0 || start > minute,
    );
    if (next) return { open: false, opens: clock(next[0]), inDays: step };
  }
  return { open: false, opens: null, inDays: null };
}

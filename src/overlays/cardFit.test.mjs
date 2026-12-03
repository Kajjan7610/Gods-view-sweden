// Swedish fork: a selected map card is fitted to a phone's width.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { setLocale } from '../i18n/index.js';
import { CARD_FIT_MARGIN_PX, fitOverlayCard } from './cardFit.js';
import { measureOverlayEntry } from './worldOverlayDraw.js';
import { NATIVE_CARD_STYLE } from './worldOverlayTokens.js';
import { buildPoliceCard } from '../layers/policeEvents/cards.js';
import { buildWeatherCard } from '../layers/smhiWeather/cards.js';

/** A monospace canvas: every glyph 6px wide, whatever the font. */
const ctx = {
  font: '',
  measureText: (text) => ({ width: Array.from(String(text)).length * 6 }),
};

/** Measure, fit to `width`, and measure again if the lines changed. */
function fitted(entry, width) {
  const layout = measureOverlayEntry(ctx, entry, {});
  const changed = fitOverlayCard(ctx, entry, layout, width);
  if (changed) measureOverlayEntry(ctx, entry, layout);
  return { layout, changed };
}

const words = (lines) => lines.join(' ').split(/ +/).join(' ');

const card = (details, title = 'STÖLD/INBROTT · UPPSALA') => ({
  selected: true,
  variant: 'label',
  title,
  details,
});

test('a card wider than a phone wraps its lines to fit, every word kept in order', () => {
  const own = [
    'Ritad nära mitten av Upplands Väsby; Polisen anger ingen exakt plats för händelsen',
    '2026-12-01 21:04',
  ];
  const entry = card(own);
  const { layout, changed } = fitted(entry, 375);
  assert.equal(changed, true);
  assert.ok(
    layout.w <= 375 - CARD_FIT_MARGIN_PX * 2,
    `${layout.w}px in a 375px screen`,
  );
  assert.ok(entry.details.length > own.length, 'wrapped onto more lines');
  assert.equal(words(entry.details), words(own));
  assert.equal(entry.title, 'STÖLD/INBROTT · UPPSALA', 'a short title stays');
});

test('a card that fits is left as it is', () => {
  const own = ['Mätt 21:00 · SMHI'];
  const entry = card(own);
  const { changed } = fitted(entry, 375);
  assert.equal(changed, false);
  assert.equal(entry.details, own);
  // On a desktop a line the card holds is left whole. A selected card is
  // capped at NATIVE_CARD_STYLE.maxWidth there too (upstream #2089), so a
  // longer line is wrapped rather than cut off with "…".
  const holds = card([`${'ord '.repeat(8)}slut`]);
  assert.equal(fitted(holds, 1920).changed, false);
  const own2 = [`${'ord '.repeat(40)}slut`];
  const wide = card(own2);
  assert.equal(fitted(wide, 1920).changed, true);
  assert.equal(words(wide.details), words(own2));
});

test('a fitted card costs nothing more at the same width, and gets its own lines back on a wider one', () => {
  // A line the card holds at its cap (186px) but a 200px screen does not:
  // above about 250px every screen gives the card the same room.
  const own = ['Lång rad med ord, lång rad slut'];
  const entry = card(own);
  fitted(entry, 200);
  const wrapped = entry.details;
  assert.notEqual(wrapped, own, 'narrow: wrapped');
  assert.equal(fitted(entry, 200).changed, false, 'same width: no change');
  assert.equal(entry.details, wrapped);
  assert.equal(fitted(entry, 1280).changed, true, 'wider: its own lines');
  assert.deepEqual(entry.details, own);
  const again = fitted(entry, 200);
  assert.equal(again.changed, true, 'narrower again: wrapped again');
  assert.ok(again.layout.w <= 200 - CARD_FIT_MARGIN_PX * 2);
});

test('lines given after a fit are the card’s own', () => {
  const entry = card([`${'ord '.repeat(30)}slut`]);
  fitted(entry, 375);
  const fresh = ['Kort rad'];
  entry.details = fresh;
  assert.equal(fitted(entry, 375).changed, false);
  assert.equal(entry.details, fresh);
});

/** A fitted card's room for text, at a screen `width` wide: the screen less
    its margins, no more than the card's cap, less the card's padding. */
const textRoom = (width) =>
  Math.min(width - CARD_FIT_MARGIN_PX * 2, NATIVE_CARD_STYLE.maxWidth) -
  NATIVE_CARD_STYLE.padX * 2;
/** No line may start or end with the " · " separator. */
const assertNoLoneSeparator = (lines) => {
  for (const line of lines)
    assert.doesNotMatch(line, /^\s*·|·\s*$/, `separator at an edge: "${line}"`);
};

test('a long title wraps its rest into the card, keeping the place, and breaks at its separator', () => {
  // 44 letters, 264px: more than a 300px screen leaves (260px).
  const title = 'SAMMANFATTNING KVÄLL OCH NATT · UPPLANDS-BRO';
  const entry = card(['21:04'], title);
  const { layout } = fitted(entry, 300);
  assert.ok(layout.w <= 300 - CARD_FIT_MARGIN_PX * 2, `${layout.w}px`);
  assert.equal(entry.title, 'SAMMANFATTNING KVÄLL OCH NATT');
  assert.equal(entry.details[0], 'UPPLANDS-BRO', 'the place, whole');
  assert.equal(entry.details[1], '21:04');
  assert.doesNotMatch(
    [entry.title, ...entry.details].join(' '),
    /…/,
    'nothing cut off',
  );
});

test('a word breaks at its hyphen before anywhere else', () => {
  // The line has room for "Polisen i Upplands-" but not for the whole word.
  const room = textRoom(300);
  const lead = 'Polisen i ';
  const line = `${lead}${'x'.repeat(Math.floor(room / 6) - lead.length - 12)} Upplands-Bro kommun`;
  const entry = card([line], 'KORT');
  fitted(entry, 300);
  assert.ok(
    entry.details.some((part) => part.endsWith('Upplands-')),
    entry.details.join(' | '),
  );
  assert.ok(entry.details.some((part) => part.startsWith('Bro')));
});

test('a separator never starts or ends a wrapped line', () => {
  const line = Array.from({ length: 12 }, (_, i) => `plats${i}`).join(' · ');
  const entry = card([line], 'KORT');
  fitted(entry, 260);
  assert.ok(entry.details.length > 1);
  assertNoLoneSeparator(entry.details);
  assert.equal(
    entry.details.join(' ').replace(/ · /g, ' '),
    line.replace(/ · /g, ' '),
  );
});

test('a word longer than a line is broken inside it, never inside a letter', () => {
  const entry = card(['x'.repeat(120)], 'KORT');
  const { layout } = fitted(entry, 300);
  assert.ok(layout.w <= 300 - CARD_FIT_MARGIN_PX * 2, `${layout.w}px`);
  assert.equal(entry.details.join(''), 'x'.repeat(120));
  // An e and its combining acute accent are one letter: never split.
  const accented = 'é'.repeat(60);
  const marks = card([accented], 'KORT');
  fitted(marks, 300);
  assert.ok(marks.details.length > 1);
  assert.equal(marks.details.join(''), accented);
  for (const part of marks.details)
    assert.ok(!part.startsWith('́'), 'a line starts with a bare accent');
});

test('only selected cards are fitted, and not before the screen is laid out', () => {
  const long = [`${'ord '.repeat(40)}slut`];
  for (const entry of [
    { ...card(long), selected: false },
    { ...card(long), variant: 'thumbnail' },
  ])
    assert.equal(fitted(entry, 375).changed, false);
  assert.equal(fitted(card(long), 0).changed, false, 'a 0px canvas');
});

test('the police and SMHI weather cards fit a 375px phone', () => {
  setLocale('sv');
  const police = buildPoliceCard({
    id: 'p1',
    type: 'Stöld/inbrott',
    place: 'Upplands Väsby',
    county: 'Stockholms län',
    precision: 'municipality',
    summary:
      'En person har gripits misstänkt för inbrott i en villa under natten. Polisen söker vittnen som sett något i området.',
    time: Date.UTC(2026, 10, 30, 20, 48),
    category: 'property',
  });
  const weather = buildWeatherCard(
    {
      id: 's1',
      name: 'Stockholm-Observatoriekullen A',
      airTemp: 3.2,
      wind: 4.1,
      gust: 7,
      precipitation: 0,
      updated: Date.UTC(2026, 11, 1, 20, 0),
    },
    {
      forecastState: 'ready',
      forecast: {
        next24: {
          symbol: 18,
          min: -2.4,
          max: 4.1,
          gust: 12,
          precipitation: 3.2,
        },
        days: [1, 2, 3].map((day) => ({
          at: Date.UTC(2026, 11, 1 + day, 12),
          symbol: 5,
          min: -3.1,
          max: 2.6,
        })),
      },
      nowMs: Date.UTC(2026, 11, 1, 21, 0),
    },
  );
  setLocale('en');
  // The card is capped below a phone's width (upstream #2089): a line wider
  // than its room would be cut off with "…", so it must be wrapped instead.
  const room = 375 - CARD_FIT_MARGIN_PX * 2;
  const widest = (entry) =>
    Math.max(...entry.details.map((line) => ctx.measureText(line).width));
  for (const entry of [police, weather]) {
    assert.ok(
      widest(entry) > textRoom(375),
      `${entry.id} needs fitting (${widest(entry)}px)`,
    );
    const { layout } = fitted(entry, 375);
    assert.ok(layout.w <= room, `${entry.id}: ${layout.w}px`);
    assert.ok(widest(entry) <= textRoom(375), `${entry.id}: nothing cut off`);
  }
});

test('the overlay fits every selected card as it measures it for placement', () => {
  const source = readFileSync(
    new URL('./worldOverlay.js', import.meta.url),
    'utf8',
  );
  assert.ok(
    /import \{ fitOverlayCard \} from '\.\/cardFit\.js';/.test(source),
    'worldOverlay.js imports fitOverlayCard',
  );
  assert.ok(
    /measureOverlayEntry\(_ctx, entry, record\.layout\);\s*(?:\/\/[^\n]*\n\s*)*if \(\s*entry\.selected &&\s*fitOverlayCard\(\s*_ctx,\s*entry,\s*record\.layout,\s*_canvasWidth \/ record\.paintScale,?\s*\)\s*\)\s*measureOverlayEntry\(_ctx, entry, record\.layout\);/.test(
      source,
    ),
    'a selected card is fitted, then measured again, before it is placed',
  );
});

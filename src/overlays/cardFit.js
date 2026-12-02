/**
 * @module overlays/cardFit
 * @description Swedish fork: a selected map card no wider than the screen.
 * The overlay draws each of a card's lines on one row and makes the card as
 * wide as its longest (worldOverlayDraw.js), so on a phone the police and
 * SMHI cards ran past the right edge ("…Polisen anger ingen exak"). A
 * selected card wider than the screen, less a margin each side, has its
 * lines wrapped to fit: between words, after a word's hyphen, at a " · "
 * between parts rather than inside a part where that leaves the line at
 * least half full, and inside a word only when the word is longer than a
 * whole line, never inside a letter. A separator does not begin or end a
 * line. A title too long for its row keeps what fits and its rest goes on
 * the first lines below, so a notice's place stays readable. On a wider
 * screen the card is drawn from its own lines again. The lines are measured
 * as the overlay measures them, in the card's own fonts.
 */
import { measureWorldOverlayText } from './worldOverlayDraw.js';
import { WORLD_OVERLAY_STYLE } from './worldOverlayTokens.js';

/** Clear air each side of a fitted card, CSS px. */
export const CARD_FIT_MARGIN_PX = 8;
/** Below this the screen is not yet laid out: nothing is wrapped. */
const MIN_ROOM_PX = 120;
/** Between the parts of a line ("Stöld · Uppsala"): never at a line's edge. */
const SEPARATORS = new Set(['·']);
/** After a hyphen between letters ("Upplands-Bro"), not in "2026-12-01". */
const HYPHEN_BREAK = /(?<=\p{L}[-‐])(?=\p{L})/u;

const measureTitle = (ctx, text) =>
  measureWorldOverlayText(ctx, text, WORLD_OVERLAY_STYLE.fontSelected);
const measureDetail = (ctx, text) =>
  measureWorldOverlayText(ctx, text, WORLD_OVERLAY_STYLE.fontDetail);

/** A selected card's width from its lines, as measureOverlayEntry has it. */
function cardWidth(ctx, entry, padX) {
  let width = measureTitle(ctx, entry.title);
  for (const line of entry.details)
    width = Math.max(width, measureDetail(ctx, line));
  return Math.ceil(width) + padX * 2;
}

/** Made when a word first has to be broken; false without Intl.Segmenter. */
let letterSegmenter = null;

/** `text`'s letters as a reader sees them: an accent stays with its letter. */
function letters(text) {
  letterSegmenter ??=
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : false;
  return letterSegmenter
    ? Array.from(letterSegmenter.segment(text), (part) => part.segment)
    : Array.from(text);
}

/** The longest start of `parts` (at least one) no wider than `room`. */
function longestStart(ctx, parts, room, measure) {
  let low = 1;
  let high = parts.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (measure(ctx, parts.slice(0, mid).join('')) <= room) low = mid;
    else high = mid - 1;
  }
  return low;
}

/** `line`'s words, each split after its hyphens; `glued` when no space precedes. */
function tokenize(line) {
  const tokens = [];
  for (const word of line.split(/ +/)) {
    if (!word) continue;
    let glued = false;
    for (const text of word.split(HYPHEN_BREAK)) {
      tokens.push({ text, glued, separator: SEPARATORS.has(text) });
      glued = true;
    }
  }
  return tokens;
}

const joinTokens = (tokens) =>
  tokens
    .map((token, i) => (i && !token.glued ? ` ${token.text}` : token.text))
    .join('');

/**
 * The longest line no wider than `room` from `tokens[from]` on, with where
 * the next begins; null when none is left. A word wider than the whole line
 * leaves the rest of itself in `tokens` for the next.
 */
function fillLine(ctx, tokens, from, room, measure) {
  let start = from;
  while (start < tokens.length && tokens[start].separator) start++;
  if (start >= tokens.length) return null;
  let line = '';
  let end = start;
  for (; end < tokens.length; end++) {
    const token = tokens[end];
    const next =
      end === start
        ? token.text
        : `${line}${token.glued ? '' : ' '}${token.text}`;
    if (measure(ctx, next) > room) break;
    line = next;
  }
  if (end === start) {
    // A word longer than a whole line is broken between its letters.
    const parts = letters(tokens[start].text);
    const cut = longestStart(ctx, parts, room, measure);
    if (cut >= parts.length)
      return { text: tokens[start].text, next: start + 1 };
    tokens[start] = { ...tokens[start], text: parts.slice(cut).join('') };
    return { text: parts.slice(0, cut).join(''), next: start };
  }
  let placed = tokens.slice(start, end);
  // Broken inside a part: back to the last separator, if that leaves the
  // line at least half full.
  if (end < tokens.length && !tokens[end].separator && !placed.at(-1).separator)
    for (let k = placed.length - 1; k > 0; k--) {
      if (!placed[k].separator) continue;
      if (measure(ctx, joinTokens(placed.slice(0, k))) >= room / 2) {
        placed = placed.slice(0, k);
        end = start + k;
      }
      break;
    }
  while (placed.length > 1 && placed.at(-1).separator)
    placed = placed.slice(0, -1);
  return { text: joinTokens(placed), next: end };
}

/** `tokens` from `from` on as lines no wider than `room`, pushed onto `out`. */
function wrapTokens(ctx, tokens, from, room, measure, out) {
  for (
    let line = fillLine(ctx, tokens, from, room, measure);
    line;
    line = fillLine(ctx, tokens, line.next, room, measure)
  )
    out.push(line.text);
}

/** `line` as lines no wider than `room`, pushed onto `out`. */
function wrapLine(ctx, line, room, out) {
  if (measureDetail(ctx, line) <= room) out.push(line);
  else wrapTokens(ctx, tokenize(line), 0, room, measureDetail, out);
}

/**
 * What of `title` fits `room` on the title's row; the rest of it, as
 * detail lines, pushed onto `out`.
 */
function fitTitle(ctx, title, room, out) {
  if (measureTitle(ctx, title) <= room) return title;
  const tokens = tokenize(title);
  const first = fillLine(ctx, tokens, 0, room, measureTitle);
  if (!first) return title;
  wrapTokens(ctx, tokens, first.next, room, measureDetail, out);
  return first.text;
}

/**
 * Fit a selected card, just measured into `layout`, to a screen `width` CSS
 * px wide: wrap its lines when it is wider than the screen less
 * CARD_FIT_MARGIN_PX each side, and give it its own lines back when the
 * screen has room for them again. Called with every measure; a card that
 * fits, or is already fitted to this width, costs a comparison.
 * @param {CanvasRenderingContext2D} ctx The overlay's context.
 * @param {object} entry A normalized overlay entry.
 * @param {{w: number, padX: number}} layout Its measure.
 * @param {number} width The screen's width, CSS px at the card's scale.
 * @returns {boolean} Whether its lines changed, so it must be measured again.
 */
export function fitOverlayCard(ctx, entry, layout, width) {
  if (!entry?.selected || entry.variant === 'thumbnail') return false;
  const room = Math.floor(width - CARD_FIT_MARGIN_PX * 2);
  let fit = entry._cardFit;
  // Lines given since they were fitted are the card's own.
  if (fit && (entry.details !== fit.details || entry.title !== fit.title))
    entry._cardFit = fit = null;
  if (fit) {
    if (fit.room === room) return false;
    // Another width: start again from the card's own lines.
    entry.title = fit.ownTitle;
    entry.details = fit.ownDetails;
    entry._cardFit = null;
    if (!(room >= MIN_ROOM_PX) || cardWidth(ctx, entry, layout.padX) <= room)
      return true;
  } else if (!(room >= MIN_ROOM_PX) || layout.w <= room) return false;
  const textRoom = room - layout.padX * 2;
  // The rest of a long title comes first, then the card's own lines.
  const details = [];
  const title = fitTitle(ctx, entry.title, textRoom, details);
  for (const line of entry.details) wrapLine(ctx, line, textRoom, details);
  entry._cardFit = {
    room,
    ownTitle: entry.title,
    ownDetails: entry.details,
    title,
    details,
  };
  entry.title = title;
  entry.details = details;
  return true;
}

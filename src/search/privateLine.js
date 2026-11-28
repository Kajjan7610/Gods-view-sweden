/**
 * Swedish fork: the narrow check that keeps a line which may hold something
 * private from going to the place service while it is typed (Photon, in
 * placeSuggestions.js). The original removed its own, broader check (#1940);
 * a submitted search and Ask GEV send the line as the original does.
 *
 * It reads one keystroke's line: what was typed before a rule matches may
 * already have been asked (the part of an e-mail before its "@", a phone
 * number's first eight digits). It does not know a password from a word.
 */

/** Joins a run of digits: spaces and the marks numbers are written with. */
const LONG_NUMBER = /\d(?:[\s\-./()+]*\d)*/g;
/** The fewest digits in one run that may be a phone, card or account number. */
const LONG_NUMBER_DIGITS = 9;
/**
 * A house's number (a range, or a flat after "/") and the postcode after it,
 * as an address writes them: "12-14 111 35", "846/1 110 00", "12/34 00-238",
 * "1578 01310-200", "123 560001". A number starting with 0 is a phone's.
 */
const HOUSE_AND_POSTCODE =
  /^[1-9]\d{0,3}(?:[-/]\d{1,4})?\s+(?:\d{3}\s+\d{2}|\d{2}-\d{3}|\d{5}(?:-\d{3})?|\d{6})$/;
/** A US ZIP+4 code ("20500-0003"). */
const ZIP_PLUS_FOUR = /^\d{5}-\d{4}$/;
/** What an address's numbers follow: a word ("Kungsgatan", "ul.") and a space. */
const AFTER_WORD = /\p{L}\p{P}*\s+$/u;
/**
 * What an address's postcode is followed by: its town's name. A number still
 * being typed is never read as an address ("SEB 5000 123456").
 */
const BEFORE_TOWN = /^\s+\p{L}/u;
/** What a ZIP+4 code follows: a state's two letters ("DC", "NY,"). */
const AFTER_STATE = /(?<!\p{L})\p{Lu}{2},?\s+$/u;
/**
 * Words that say a number is no address: an account, a card or a phone.
 * Whole words only, so "Kortedala" and "Telefonplan" stay places.
 */
const NUMBER_WORD =
  /(?<!\p{L})(?:konto|kontot|kontonr|kontonummer|account|kort|kortet|kortnr|kortnummer|card|clearing|clearingnr|clearingnummer|bankgiro|plusgiro|iban|tel|telnr|telefon|telefonnr|telefonnummer|phone|mobil|mobilnr|mobilnummer|mobile|pnr|personnr|personnummer|nr|nummer|number|pin|kod|code)(?!\p{L})/iu;

/** A month and a day, the day 61–91 for a coordination number. */
const MONTH_DAY = String.raw`(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]|6[1-9]|[78]\d|9[01])`;
/**
 * A Swedish personal or coordination number being typed: its date (six or
 * eight digits) and the "-" or "+" after it.
 */
const PERSONAL_NUMBER = new RegExp(
  String.raw`(?<!\d)(?:19|20)?\d{2}${MONTH_DAY}[-+]`,
);
/** A twelve-digit personal number's first eight: a date with its century. */
const BIRTH_DATE = new RegExp(
  String.raw`(?<!\d)(?:19|20)\d{2}${MONTH_DAY}(?!\d)`,
);

/** A key's or token's known start, as its service writes it. */
const KEY_PREFIX =
  /^(?:sk-|sk_|rk_|pk_live|ghp_|gho_|github_pat_|xox[abprs]-|AIza|AKIA|eyJ)/;
const KEY_PREFIX_MIN_CHARS = 10;
/** A word made only of what keys and tokens are written with. */
const KEY_CHARACTERS = /^[A-Za-z0-9_\-.+/=~]+$/;
const KEY_MIN_CHARS = 16;
/**
 * A letter right beside a digit, or a digit beside a letter: a random key
 * has many ("a1b2c3"), a name with a number few ("Skolgatan-Norra-12").
 */
const LETTER_DIGIT = /(?=[A-Za-z]\d|\d[A-Za-z])/g;
const KEY_MIN_MIXES = 3;

/**
 * The value of a decimal digit of another script ("٨" is 8): Unicode keeps
 * each script's digits together, zero to nine, in runs of ten.
 * @param {string} digit
 */
function digitValue(digit) {
  const point = digit.codePointAt(0);
  let zero = point;
  while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
  return String((point - zero) % 10);
}

/**
 * The line as the rules read it: compatibility forms folded ("＠", "４"),
 * format characters dropped (zero-width spaces), every dash and the minus
 * sign read as "-" and the digits of other scripts as the digits they are.
 * @param {string} text
 */
function foldLine(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/[\p{Pd}\u2212]/gu, '-')
    .replace(/(?![0-9])\p{Nd}/gu, digitValue);
}

/**
 * Whether a run of nine digits or more is an address's house number and
 * postcode between a street's and a town's names, or a US ZIP+4 code after
 * its state, and not a phone's, card's or account's number.
 * @param {string} line
 * @param {string} run
 * @param {number} index Where the run starts in the line.
 */
function addressNumbers(line, run, index) {
  if (NUMBER_WORD.test(line)) return false;
  const before = line.slice(0, index);
  return (
    (HOUSE_AND_POSTCODE.test(run) &&
      AFTER_WORD.test(before) &&
      BEFORE_TOWN.test(line.slice(index + run.length))) ||
    (ZIP_PLUS_FOUR.test(run) && AFTER_STATE.test(before))
  );
}

/** Whether a word is shaped as a key or token. */
function keyShaped(word) {
  const bare = word.replace(/^[,;:!?'"()[\]{}<>]+|[,;:!?'"()[\]{}<>]+$/g, '');
  if (KEY_PREFIX.test(bare) && bare.length >= KEY_PREFIX_MIN_CHARS) return true;
  if (bare.length < KEY_MIN_CHARS || !KEY_CHARACTERS.test(bare)) return false;
  return (bare.match(LETTER_DIGIT)?.length ?? 0) >= KEY_MIN_MIXES;
}

/**
 * Whether a line may hold something private and is not sent for place
 * suggestions: an e-mail address ("@" right after a character), a Swedish
 * personal or coordination number (from the "-" after its date, or a
 * twelve-digit one's first eight digits), nine digits or more joined only by
 * spaces and number marks (phone, card, account and IBAN numbers) unless
 * they are an address's house number and postcode, an international phone
 * prefix ("+46"), or a word shaped as a key or token. Callsigns, flight
 * numbers, postcodes and most addresses pass.
 * @param {string} text
 * @returns {boolean}
 */
export function mayBePrivateLine(text) {
  const line = foldLine(text);
  if (/[^\s@]@/u.test(line)) return true;
  if (PERSONAL_NUMBER.test(line) || BIRTH_DATE.test(line)) return true;
  if (/(?<![\p{L}\p{N}])\+\d/u.test(line)) return true;
  for (const { 0: run, index } of line.matchAll(LONG_NUMBER))
    if (
      run.replace(/\D/g, '').length >= LONG_NUMBER_DIGITS &&
      !addressNumbers(line, run, index)
    )
      return true;
  return line.split(/\s+/).some(keyShaped);
}

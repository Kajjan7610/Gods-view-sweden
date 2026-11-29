// Airline designators, IATA (two characters) to ICAO (three letters), for
// airlines common in Nordic airspace. Compiled by God's Eye View Sverige from
// individual facts, checked against Wikidata (CC0, P229/P230) and
// cross-checked against the Virtual Radar Server standing-data airline list
// (CC0 1.0, github.com/vradarserver/standing-data) on 2026-11-28. Codes are
// facts assigned by IATA and ICAO; this is not an official IATA or ICAO list.
// IATA codes are not unique and change, and a flight's ATC callsign can
// differ from its flight number.

/**
 * Swedish fork: the airlines the search box knows, shared by the flight
 * number lookup (src/standalone/flightNumbers.js), the airline rows of the
 * search box (src/standalone/airlineRows.js) and the Live Flights airline
 * filter (src/layers/flights/airlineFilter.js). Data only: no imports, no
 * network. The table should be re-checked at each IATA season change (late
 * March, late October); the compiled list with its Wikidata items is
 * verktyg/specs/flygbolagskoder-2026-11-28.md.
 */

/** A table frozen through: the table and each row's designators. */
const frozenTable = (rows) =>
  Object.freeze(
    Object.fromEntries(
      Object.entries(rows).map(([iata, icao]) => [iata, Object.freeze(icao)]),
    ),
  );

/**
 * 69 IATA airline codes and the ICAO designators the flights under each fly
 * as, the most common first; a code can cover several operators (SK: SAS,
 * SAS Connect, SAS Link). Only airlines with an IATA code, and only
 * designators whose callsigns were verified; E4 (Enter Air) is left out, as
 * it reads like the road E4 ("E45").
 */
export const AIRLINE_DESIGNATORS = frozenTable({
  SK: ['SAS', 'SZS', 'SVS'], // Scandinavian Airlines, SAS Connect, SAS Link
  DY: ['NOZ'], // Norwegian Air Shuttle
  D8: ['NSZ'], // Norwegian Air Sweden
  WF: ['WIF'], // Widerøe
  AY: ['FIN'], // Finnair
  FI: ['ICE'], // Icelandair
  BT: ['BTI'], // airBaltic
  RC: ['FLI'], // Atlantic Airways
  GL: ['GRL'], // Air Greenland
  EZ: ['SUS'], // Sun-Air of Scandinavia
  DK: ['VKG'], // Sunclass Airlines
  '6B': ['BLX'], // TUI fly Nordic
  LH: ['DLH'], // Lufthansa
  EN: ['DLA'], // Air Dolomiti
  VL: ['LHX'], // Lufthansa City Airlines
  EW: ['EWG', 'EWL'], // Eurowings, Eurowings Europe
  '4Y': ['OCN'], // Discover Airlines
  DE: ['CFG'], // Condor
  OS: ['AUA'], // Austrian Airlines
  LX: ['SWR'], // SWISS
  WK: ['EDW'], // Edelweiss Air
  SN: ['BEL'], // Brussels Airlines
  KL: ['KLM', 'KLC'], // KLM, KLM Cityhopper
  AF: ['AFR', 'HOP'], // Air France, Air France Hop
  HV: ['TRA'], // Transavia
  TO: ['TVF'], // Transavia France
  BA: ['BAW'], // British Airways
  EI: ['EIN'], // Aer Lingus
  IB: ['IBE'], // Iberia
  VY: ['VLG'], // Vueling
  TP: ['TAP'], // TAP Air Portugal
  AZ: ['ITY'], // ITA Airways
  LO: ['LOT'], // LOT Polish Airlines
  QS: ['TVS'], // Smartwings
  A3: ['AEE'], // Aegean Airlines
  OU: ['CTN'], // Croatia Airlines
  JU: ['ASL'], // Air Serbia
  LG: ['LGL'], // Luxair
  // Ryanair DAC, Malta Air, Buzz, Ryanair UK, Lauda Europe
  FR: ['RYR', 'MAY', 'RYS', 'RUK', 'LDA'],
  U2: ['EZY', 'EJU', 'EZS'], // easyJet, easyJet Europe, easyJet Switzerland
  EC: ['EJU'], // easyJet Europe
  DS: ['EZS'], // easyJet Switzerland
  W6: ['WZZ'], // Wizz Air
  W4: ['WMT'], // Wizz Air Malta
  W9: ['WUK'], // Wizz Air UK
  PC: ['PGT'], // Pegasus
  XQ: ['SXS'], // SunExpress
  XC: ['CAI'], // Corendon Airlines
  XR: ['CXI'], // Corendon Airlines Europe
  EK: ['UAE'], // Emirates
  QR: ['QTR'], // Qatar Airways
  TK: ['THY'], // Turkish Airlines
  EY: ['ETD'], // Etihad
  CA: ['CCA'], // Air China
  MU: ['CES'], // China Eastern
  CZ: ['CSN'], // China Southern
  HU: ['CHH'], // Hainan Airlines
  TG: ['THA'], // Thai Airways
  SQ: ['SIA'], // Singapore Airlines
  NH: ['ANA'], // All Nippon Airways
  JL: ['JAL'], // Japan Airlines
  KE: ['KAL'], // Korean Air
  UA: ['UAL'], // United Airlines
  DL: ['DAL'], // Delta Air Lines
  AA: ['AAL'], // American Airlines
  AC: ['ACA'], // Air Canada
  ET: ['ETH'], // Ethiopian Airlines
  AI: ['AIC'], // Air India
  FZ: ['FDB'], // flydubai
});

/**
 * The airlines as people name them: a shown name (data, never translated),
 * the names that may be typed for it (lower case; only names that are not
 * also an everyday word or place, so "Delta", "United", "Thai", "LOT",
 * "Swiss", "Austrian", "Hop" and "Tui" (a town in Galicia) alone are not
 * among them) and its IATA codes. One airline per code;
 * every code of AIRLINE_DESIGNATORS belongs to exactly one.
 */
export const AIRLINES = Object.freeze(
  [
    ['SAS', ['sas', 'scandinavian', 'scandinavian airlines'], ['SK']],
    [
      'Norwegian',
      [
        'norwegian',
        'norwegian air',
        'norwegian air shuttle',
        'norwegian air sweden',
      ],
      ['DY', 'D8'],
    ],
    ['Widerøe', ['widerøe', 'wideroe'], ['WF']],
    ['Finnair', ['finnair'], ['AY']],
    ['Icelandair', ['icelandair'], ['FI']],
    ['airBaltic', ['airbaltic', 'air baltic'], ['BT']],
    ['Atlantic Airways', ['atlantic airways'], ['RC']],
    ['Air Greenland', ['air greenland'], ['GL']],
    ['Sun-Air', ['sun-air', 'sun air', 'sun-air of scandinavia'], ['EZ']],
    ['Sunclass', ['sunclass', 'sunclass airlines'], ['DK']],
    ['TUI fly Nordic', ['tui fly', 'tuifly', 'tui fly nordic'], ['6B']],
    ['Lufthansa', ['lufthansa'], ['LH']],
    ['Air Dolomiti', ['air dolomiti'], ['EN']],
    [
      'Lufthansa City Airlines',
      ['lufthansa city airlines', 'lufthansa city'],
      ['VL'],
    ],
    ['Eurowings', ['eurowings'], ['EW']],
    ['Discover Airlines', ['discover airlines'], ['4Y']],
    ['Condor', ['condor'], ['DE']],
    ['Austrian Airlines', ['austrian airlines'], ['OS']],
    ['SWISS', ['swiss air lines', 'swiss international air lines'], ['LX']],
    ['Edelweiss', ['edelweiss', 'edelweiss air'], ['WK']],
    ['Brussels Airlines', ['brussels airlines'], ['SN']],
    ['KLM', ['klm', 'klm royal dutch airlines', 'klm cityhopper'], ['KL']],
    ['Air France', ['air france', 'air france hop'], ['AF']],
    ['Transavia', ['transavia', 'transavia france'], ['HV', 'TO']],
    ['British Airways', ['british airways'], ['BA']],
    ['Aer Lingus', ['aer lingus'], ['EI']],
    ['Iberia', ['iberia'], ['IB']],
    ['Vueling', ['vueling'], ['VY']],
    ['TAP Air Portugal', ['tap air portugal', 'tap portugal'], ['TP']],
    ['ITA Airways', ['ita airways'], ['AZ']],
    ['LOT Polish Airlines', ['lot polish airlines', 'polish airlines'], ['LO']],
    ['Smartwings', ['smartwings'], ['QS']],
    ['Aegean', ['aegean airlines'], ['A3']],
    ['Croatia Airlines', ['croatia airlines'], ['OU']],
    ['Air Serbia', ['air serbia'], ['JU']],
    ['Luxair', ['luxair'], ['LG']],
    ['Ryanair', ['ryanair', 'ryanair uk', 'malta air', 'lauda europe'], ['FR']],
    [
      'easyJet',
      ['easyjet', 'easy jet', 'easyjet europe', 'easyjet switzerland'],
      ['U2', 'EC', 'DS'],
    ],
    [
      'Wizz Air',
      ['wizz', 'wizz air', 'wizzair', 'wizz air malta', 'wizz air uk'],
      ['W6', 'W4', 'W9'],
    ],
    ['Pegasus', ['pegasus airlines'], ['PC']],
    ['SunExpress', ['sunexpress', 'sun express'], ['XQ']],
    ['Corendon', ['corendon', 'corendon airlines'], ['XC', 'XR']],
    ['Emirates', ['emirates'], ['EK']],
    ['Qatar Airways', ['qatar airways'], ['QR']],
    ['Turkish Airlines', ['turkish airlines'], ['TK']],
    ['Etihad', ['etihad', 'etihad airways'], ['EY']],
    ['Air China', ['air china'], ['CA']],
    ['China Eastern', ['china eastern'], ['MU']],
    ['China Southern', ['china southern'], ['CZ']],
    ['Hainan Airlines', ['hainan airlines'], ['HU']],
    ['Thai Airways', ['thai airways'], ['TG']],
    ['Singapore Airlines', ['singapore airlines'], ['SQ']],
    ['All Nippon Airways', ['all nippon airways'], ['NH']],
    ['Japan Airlines', ['japan airlines'], ['JL']],
    ['Korean Air', ['korean air'], ['KE']],
    ['United Airlines', ['united airlines'], ['UA']],
    ['Delta Air Lines', ['delta air lines'], ['DL']],
    ['American Airlines', ['american airlines'], ['AA']],
    ['Air Canada', ['air canada'], ['AC']],
    ['Ethiopian Airlines', ['ethiopian airlines'], ['ET']],
    ['Air India', ['air india'], ['AI']],
    ['flydubai', ['flydubai', 'fly dubai'], ['FZ']],
  ].map(([name, names, iata]) => {
    const designators = [
      ...new Set(iata.flatMap((code) => AIRLINE_DESIGNATORS[code] ?? [])),
    ];
    return Object.freeze({
      name,
      names: Object.freeze(names),
      iata: Object.freeze(iata),
      designators: Object.freeze(designators),
    });
  }),
);

/** Each airline by every name, IATA code and ICAO designator it answers to. */
const BY_NAME = new Map();
const BY_CODE = new Map();
for (const airline of AIRLINES) {
  for (const name of airline.names) BY_NAME.set(name, airline);
  for (const code of [...airline.iata, ...airline.designators])
    if (!BY_CODE.has(code)) BY_CODE.set(code, airline);
}

/**
 * Names that are also a place or an everyday word ("Condor", "Edelweiss",
 * "Iberia", "Emirates"): they name the airline, but as a code does, so the
 * search box offers the airline after the place and Enter keeps the place.
 */
const PLACE_LIKE_NAMES = new Set(['condor', 'edelweiss', 'iberia', 'emirates']);

/** The longest line read, in characters: an airline's name is far shorter. */
const MAX_LINE_CHARS = 60;
/**
 * A word for flights after the airline ("SAS flyg", "SAS-flyg", "SAS-plan",
 * "SAS flygplan", "SAS flights").
 */
const FLIGHTS_WORD_ANY_CASE =
  /(?:\s+|-)(?:flyg|flygen|flygplan|flygplanen|plan|planen|flights?|planes?)$/iu;

/**
 * The airline a typed line names, or null: one of its names ("Norwegian",
 * "Scandinavian Airlines"), its IATA code ("SK", "D8") or one of its ICAO
 * designators ("SAS", "NSZ"), alone or followed by a word for flights
 * ("SAS-flyg", "Ryanair flights"). A code counts only typed in capitals, as
 * codes are written ("FIN", "SK"): in lower case it is a word ("fin", "hop",
 * "en", "to"). `byName` is true when the line names the airline in words (a
 * name, not only a code), a clearer wish than a code that may also be a word;
 * a name that is also a place ("Emirates", PLACE_LIKE_NAMES) counts as a code.
 * @param {string} text
 * @returns {?{airline: object, byName: boolean}}
 */
export function airlineInLine(text) {
  const raw = String(text ?? '');
  if (raw.length > MAX_LINE_CHARS) return null;
  const typed = raw
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(FLIGHTS_WORD_ANY_CASE, '')
    .trim();
  if (!typed) return null;
  const lower = typed.toLowerCase();
  const named = BY_NAME.get(lower);
  if (named) return { airline: named, byName: !PLACE_LIKE_NAMES.has(lower) };
  const coded = /^[A-Z0-9]{2,3}$/.test(typed) ? BY_CODE.get(typed) : null;
  return coded ? { airline: coded, byName: false } : null;
}

/** An airline's callsign: a designator, a digit, and up to four letters or digits. */
const AIRLINE_CALLSIGN = /^([A-Z]{3})\d[A-Z0-9]{0,4}$/;

/**
 * Whether a callsign is flown by one of the given ICAO designators: the
 * designator, then a flight number that starts with a digit, numeric or not
 * (SAS1415, RYR9QV, NOZ7C), in any case and with surrounding spaces.
 * @param {unknown} callsign
 * @param {Iterable<string>|ReadonlySet<string>} designators
 */
export function callsignOfAirline(callsign, designators) {
  const found = AIRLINE_CALLSIGN.exec(
    String(callsign ?? '')
      .trim()
      .toUpperCase(),
  );
  if (!found) return false;
  const set = designators instanceof Set ? designators : new Set(designators);
  return set.has(found[1]);
}

/**
 * The airline whose designators are exactly the given ones (a filter's
 * designators back to the name it shows), or null.
 * @param {Iterable<string>} designators
 */
export function airlineByDesignators(designators) {
  const wanted = [...new Set(designators)].sort().join('-');
  return (
    AIRLINES.find(
      (airline) => [...airline.designators].sort().join('-') === wanted,
    ) ?? null
  );
}

// Airline designators, IATA (two characters) to ICAO (three letters), for
// airlines common in Nordic airspace. Compiled by God's Eye View Sverige from
// individual facts, checked against Wikidata (CC0, P229/P230) and
// cross-checked against the Virtual Radar Server standing-data airline list
// (CC0 1.0, github.com/vradarserver/standing-data) on 2026-11-28. Codes are
// facts assigned by IATA and ICAO; this is not an official IATA or ICAO list.
// IATA codes are not unique and change, and a flight's ATC callsign can
// differ from its flight number.

/**
 * Swedish fork: an IATA flight number typed in the search box ("SK1415",
 * "SK 1415", "D8 2860") finds the aircraft already loaded in the Flights
 * layer whose ADS-B callsign is one of that airline's ICAO designators with
 * the same number (SAS1415, NSZ2860). It is the standalone app's entity
 * lookup (the `entityLookup` option of createApplicationControls,
 * src/app/controls.js), handed over by src/standalone/controls.js.
 *
 * The search box asks it with every bare line once typing pauses, and for a
 * line shaped like a callsign every aircraft it answers leads the rows and is
 * what Enter runs (withLookup in src/ui/omnibarRows.js). So it answers exact
 * matches only, and a line that is not a flight number of an airline in the
 * table is answered at once without reading the layer. Otherwise the layer's
 * loaded records are read once: no network requests, and no timers,
 * listeners or caches of its own. A line that is also the hex code of an
 * aircraft loaded in Live Flights, Military Flights or Local ADS-B ("af1234"
 * for AF1234) is left to that aircraft; only such a line reads the other two.
 *
 * A callsign is often not the flight number (call-sign de-confliction gives
 * RYR12AB or NOZ7C, which cannot be found from a flight number), and one with
 * the same number is a strong sign, not proof, that it is that flight: the
 * row says "probably". The table should be re-checked at each IATA season
 * change (late March, late October).
 */
import { t } from '../i18n/index.js';
import { MAX_LOOKUP_MATCHES } from '../ui/entityLookup.js';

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

/** The longest line read, in characters: a flight number is far shorter. */
const MAX_LINE_CHARS = 200;
/**
 * A flight number as typed, in upper case: the airline's two characters, at
 * most one space, one to four digits and a letter or none (SK1415, "D8 2860",
 * SK1415A). A line with a ".", ":" or "-", or five digits or more, is none.
 */
const TYPED = /^([A-Z0-9]{2})\s?(\d{1,4})([A-Z]?)$/;
/**
 * A loaded callsign that is a designator and a number, in upper case: three
 * letters, the number without its leading zeros, and a letter or none
 * (SAS1415, AFR006 as AFR and 6).
 */
const NUMBERED = /^([A-Z]{3})0*(\d{1,4})([A-Z]?)$/;
/** An ICAO24 address as a hex code, in upper case (AA1234, D82860). */
const HEX_CODE = /^[0-9A-F]{6}$/;
/**
 * As many records as src/data/entityContext.js asks a layer for when it
 * wants them all (its ALL_RECORDS).
 */
const ALL_RECORDS = 100_000;

/** Digits without their leading zeros, one kept for a zero. */
const withoutZeros = (digits) => String(digits).replace(/^0+(?=\d)/, '');

/**
 * The flight number a typed line is, or null. The line is read after NFKC
 * normalization, trimmed and in upper case: an airline code of two letters
 * and digits, at least one a letter, that the table holds, then the number
 * and a letter or none. Place names, sentences, ICAO callsigns (SAS1415),
 * hex codes, "Rv 40", "E45" and lines over MAX_LINE_CHARS are not.
 * @param {unknown} text The typed line.
 * @returns {?{iata: string, number: string, suffix: string}} `number` as
 *   typed (leading zeros kept); `suffix` is '' when no letter was typed.
 */
export function parseFlightNumber(text) {
  if (typeof text !== 'string' || text.length > MAX_LINE_CHARS) return null;
  const found = TYPED.exec(text.normalize('NFKC').trim().toUpperCase());
  if (!found) return null;
  const [, iata, number, suffix] = found;
  if (!/[A-Z]/.test(iata) || !Object.hasOwn(AIRLINE_DESIGNATORS, iata))
    return null;
  return { iata, number, suffix };
}

/**
 * Whether a loaded callsign, trimmed and in upper case, is a flight number's:
 * one of its airline's designators, the same number with leading zeros
 * removed on both sides (SK0001 is SAS1, AF6 is AFR006), and the same letter
 * after it, or none when none was typed. A callsign of letters after the
 * number (RYR9QV) is never one.
 * @param {?{iata: string, number: string, suffix: string}} parsed What
 *   parseFlightNumber read.
 * @param {unknown} callsign
 * @returns {boolean}
 */
export function callsignMatches(parsed, callsign) {
  if (
    typeof callsign !== 'string' ||
    !Object.hasOwn(AIRLINE_DESIGNATORS, parsed?.iata)
  )
    return false;
  const found = NUMBERED.exec(callsign.trim().toUpperCase());
  return (
    found !== null &&
    AIRLINE_DESIGNATORS[parsed.iata].includes(found[1]) &&
    found[2] === withoutZeros(parsed.number) &&
    found[3] === (parsed.suffix ?? '')
  );
}

/** Designator order first, then the callsign's letters and digits. */
const answerOrder = (a, b) =>
  a.rank - b.rank || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

/** Whether a record is the aircraft at a (lower-case) ICAO24 address. */
const atAddress = (record, hex) =>
  typeof record?.icao24 === 'string' &&
  record.icao24.trim().toLowerCase() === hex;

/**
 * Whether an aircraft layer (a function giving its module, or none) has an
 * aircraft loaded at a (lower-case) ICAO24 address, read from its records
 * (`getAnalystRecords`, which lists none while the layer is off).
 */
function holdsAddress(layer, hex) {
  const records = layer?.()?.getAnalystRecords?.(ALL_RECORDS);
  return (
    Array.isArray(records) && records.some((record) => atAddress(record, hex))
  );
}

/**
 * The search box's lookup of flight numbers (`entityLookup`,
 * src/app/controls.js): `({text, signal}) => Promise<answers>`. A line that
 * is not a flight number (parseFlightNumber) is answered with [] before the
 * layer is read, and so is an aborted request. Otherwise the Flights layer's
 * loaded records are read in one call (`getAnalystRecords`, which lists none
 * while the layer is off: nothing is on the map then), and each aircraft
 * whose callsign is the flight number (callsignMatches) and that has an
 * ICAO24 address and a position is answered once, in its airline's
 * designator order and then by callsign, MAX_LOOKUP_MATCHES at most:
 * `{kind: 'aircraft', id: icao24, name: callsign, detail, lat, lon, layerId:
 * 'flights'}`, `id` being what the layer holds it under. A line whose
 * characters without the space are six hex digits answers [] when an
 * aircraft loaded in Military Flights or Local ADS-B (one read of each) or in
 * Live Flights (in the pass that looks for the flight number) has that ICAO24
 * address: the search box's own search of
 * loaded items picks that aircraft by its hex code. Only such a line reads
 * Military Flights and Local ADS-B, from their records (`getAnalystRecords`,
 * none while a layer is off). No layer, or one that throws, answers [].
 * `at` (the world time asked for) is not read: the answer is where the layer
 * has the aircraft.
 * @param {{flights?: () => ?object, military?: () => ?object, localAdsb?:
 *   () => ?object}} [options] Each gives that aircraft layer's module (Live
 *   Flights, Military Flights, Local ADS-B), read at each request.
 * @returns {(request?: {text?: string, signal?: AbortSignal}) => Promise<Array<object>>}
 */
export function createFlightNumberLookup({
  flights,
  military,
  localAdsb,
} = {}) {
  return async ({ text, signal } = {}) => {
    const parsed = parseFlightNumber(text);
    if (!parsed || signal?.aborted) return [];
    try {
      // The line without its space ("SK1415"). Six hex characters ("af1234",
      // "D8 2860") may also be the ICAO24 address of an aircraft loaded in
      // Live Flights, Military Flights or Local ADS-B: the search box picks
      // that aircraft by its hex code, so nothing is answered then. Only such
      // a line reads Military Flights and Local ADS-B.
      const flight = `${parsed.iata}${parsed.number}${parsed.suffix}`;
      const hex = HEX_CODE.test(flight) ? flight.toLowerCase() : null;
      if (
        hex !== null &&
        (holdsAddress(military, hex) || holdsAddress(localAdsb, hex))
      )
        return [];
      const records = flights?.()?.getAnalystRecords?.(ALL_RECORDS);
      if (!Array.isArray(records)) return [];
      const designators = AIRLINE_DESIGNATORS[parsed.iata];
      const found = [];
      for (const record of records) {
        if (hex !== null && atAddress(record, hex)) return [];
        if (!callsignMatches(parsed, record?.callsign)) continue;
        const id =
          typeof record.icao24 === 'string' ? record.icao24.trim() : '';
        if (!id || !Number.isFinite(record.lat) || !Number.isFinite(record.lon))
          continue;
        // The callsign as the feed gives it; its upper case orders the rows.
        const callsign = record.callsign.trim();
        const key = callsign.toUpperCase();
        found.push({
          id,
          callsign,
          key,
          rank: designators.indexOf(key.slice(0, 3)),
          lat: record.lat,
          lon: record.lon,
        });
      }
      found.sort(answerOrder);
      const seen = new Set();
      const answers = [];
      for (const { id, callsign, lat, lon } of found) {
        if (seen.has(id)) continue;
        seen.add(id);
        answers.push({
          kind: 'aircraft',
          id,
          name: callsign,
          detail: t('Callsign {callsign} · probably {flight}', {
            callsign,
            flight,
          }),
          lat,
          lon,
          layerId: 'flights',
        });
        if (answers.length === MAX_LOOKUP_MATCHES) break;
      }
      return answers;
    } catch {
      return [];
    }
  };
}

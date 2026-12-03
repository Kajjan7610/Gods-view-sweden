// The airline table and its provenance: src/data/airlines.js.

/**
 * Swedish fork: a line in the search box that names an airline ("SAS",
 * "Norwegian", "Ryanair flights", "SAS-flyg", or one of its codes: "SK",
 * "D8", "NSZ") offers one row that shows only that airline's aircraft on Live
 * Flights, or, once they are all it shows, one that shows every airline
 * again. It is the standalone app's host rows (the `hostRows` option of
 * createApplicationControls, src/app/controls.js), handed over by
 * src/standalone/controls.js; the filter is the Live Flights layer's
 * `airlines` parameter (src/layers/flights/categories.js: the airline's ICAO
 * designators, set joined by "-", or [] for every airline), set as a user's
 * click sets it.
 *
 * The search box asks with every line as it is typed, so a line that names no
 * airline (airlineInLine) is answered [] at once, without reading any layer.
 * A line that names one reads the layer's parameters and, while it is on with
 * no filter, its loaded records once, to count the airline's aircraft: no
 * network requests, and no timers, listeners or caches of its own.
 *
 * Enter runs the row only when the line names the airline in words ("SAS",
 * "Norwegian"): a code ("SK", "FIN") may be something else, so its row comes
 * after the place row and runs only when picked. A row saying none of the
 * airline's aircraft is loaded runs never and comes after the place row
 * however the airline is named, so Enter still searches the place.
 */
import { formatNumber, t, tn } from '../i18n/index.js';
import { airlineInLine, callsignOfAirline } from '../data/airlines.js';

/** The layer the rows filter. */
const FLIGHTS = 'flights';
/**
 * As many records as src/data/entityContext.js asks a layer for when it
 * wants them all (its ALL_RECORDS).
 */
const ALL_RECORDS = 100_000;

/**
 * The filter an `airlines` parameter holds, its designators joined by "-",
 * or null for every airline: the layer gives a list, a link or a host the
 * joined string.
 */
function filterOf(value) {
  const codes = Array.isArray(value)
    ? value
    : typeof value === 'string' && value
      ? value.split('-')
      : [];
  return codes.length ? codes.join('-') : null;
}

/** Whether a filter (designators joined by "-") is exactly these designators. */
const isFilterOf = (filter, designators) =>
  typeof filter === 'string' &&
  [...new Set(filter.split('-'))].sort().join('-') ===
    [...designators].sort().join('-');

/**
 * The layer's loaded aircraft, read once: how many there are, and how many
 * fly under one of the designators.
 */
function countLoaded(layer, designators) {
  const records = layer.getAnalystRecords?.(ALL_RECORDS);
  if (!Array.isArray(records)) return { loaded: 0, count: 0 };
  let count = 0;
  for (const record of records)
    if (callsignOfAirline(record?.callsign, designators)) count += 1;
  return { loaded: records.length, count };
}

/**
 * Whether the layer has answered since it came on: its stats carry the time
 * of the answer it shows (`lastUpdate`), none before the first.
 */
const hasAnswered = (layer) => Number.isFinite(layer.getStats?.()?.lastUpdate);

/**
 * The search box's airline rows (`hostRows`, src/app/controls.js): `rows`
 * answers [] for a line that names no airline, before any layer is read, and
 * for a Flights layer that is missing or has no `airlines` parameter
 * (`getParams`). Otherwise one row, `airlines` being the filter it sets:
 * - the layer off, showing another airline only, or on without its first
 *   answer yet: "Show SAS flights on the map";
 * - the layer showing this airline only: "Show all airlines again" ([]);
 * - the layer on and showing every airline: "Show all 12 SAS flights here",
 *   the count from one read of its loaded records (`getAnalystRecords`), or,
 *   with none of them among what it has loaded, "No SAS flights loaded
 *   here", disabled.
 * Each row leads the list and is what Enter runs (`enter`) when the line
 * names the airline in words, and comes after the place row, run only when
 * picked, when it names a code; the disabled one always comes after the
 * place row, so it never takes Enter from the place. The airline's name is
 * data, shown as is.
 * `run` sets the filter first, so the layer's first answer is narrowed
 * already, then switches the layer on if it is off; a filter set stays when
 * the layer then would not come on (or the run is superseded), and the
 * layer's row shows it once it is on. Showing every airline again leaves the
 * layer as it is. It resolves false when it could not: no layer actions, a
 * filter refused, or a layer that would not come on. Anything that throws
 * answers [] or false.
 * @param {{flights?: () => ?object}} [options] Gives the Live Flights
 *   layer's module, read at each call.
 * @returns {{
 *   rows: (text: string, actions?: {isLayerOn?: (id: string) => boolean}) => Array<object>,
 *   run: (row: object, actions?: object) => Promise<boolean>,
 * }}
 */
export function createAirlineRows({ flights } = {}) {
  return {
    rows(text, { isLayerOn } = {}) {
      const named = airlineInLine(text);
      if (!named || typeof isLayerOn !== 'function') return [];
      try {
        const layer = flights?.();
        const params = layer?.getParams?.();
        if (!params || !Object.hasOwn(params, 'airlines')) return [];
        const { airline, byName } = named;
        const designators = new Set(airline.designators);
        const filter = airline.designators.join('-');
        const shown = { airline: airline.name };
        const row = {
          hint: t('Live Flights · airline filter'),
          enter: byName,
          position: byName ? 'first' : 'after-place',
        };
        const on = isLayerOn(FLIGHTS) === true;
        const current = filterOf(params.airlines);
        if (on && isFilterOf(current, designators))
          return [
            {
              ...row,
              id: 'airlines:all',
              icon: 'close',
              label: t('Show all airlines again'),
              airlines: [],
            },
          ];
        const show = {
          ...row,
          id: `airlines:${filter}`,
          icon: 'flight',
          label: t('Show {airline} flights on the map', shown),
          airlines: filter,
        };
        if (!on || current !== null) return [show];
        const { loaded, count } = countLoaded(layer, designators);
        if (count > 0)
          return [
            {
              ...show,
              label: tn(
                count,
                'Show {count} {airline} flight here',
                'Show all {count} {airline} flights here',
                { ...shown, count: formatNumber(count) },
              ),
            },
          ];
        // Nothing has come in yet: nothing loaded says nothing about the
        // airline, so the filter is offered as for a layer that is off.
        if (!loaded && !hasAnswered(layer)) return [show];
        // None among what has come in: said after the place row, which
        // keeps Enter.
        return [
          {
            ...row,
            id: `airlines:${filter}:none`,
            icon: 'info',
            label: t('No {airline} flights loaded here', shown),
            enter: false,
            disabled: true,
            position: 'after-place',
          },
        ];
      } catch {
        return [];
      }
    },

    async run(row, { isLayerOn, setLayer, setLayerParams, signal } = {}) {
      try {
        const airlines = row?.airlines;
        // Every airline again ([]), or one airline's designators.
        const all = Array.isArray(airlines) && airlines.length === 0;
        if (
          row?.disabled === true ||
          (!all && (typeof airlines !== 'string' || !airlines)) ||
          typeof setLayerParams !== 'function' ||
          signal?.aborted
        )
          return false;
        // A filter needs the layer on; showing every airline does not.
        const switchOn = !all && isLayerOn?.(FLIGHTS) !== true;
        if (switchOn && typeof setLayer !== 'function') return false;
        // The filter first, so the first answer after switching on is
        // narrowed already. It stays if the layer then would not come on.
        if (setLayerParams(FLIGHTS, { airlines }) !== true) return false;
        return !switchOn || (await setLayer(FLIGHTS, true)) !== false;
      } catch {
        return false;
      }
    },
  };
}

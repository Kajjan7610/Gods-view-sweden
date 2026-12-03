import { airlineByDesignators } from '../../data/airlines.js';

/**
 * Swedish fork: Live Flights for one airline, set from the search box
 * (src/standalone/airlineRows.js) or a share link, on the layer's own
 * airline and type filter (categories.js): its `airlines` param, the
 * airline's ICAO designators (SAS, SZS and SVS for SAS). The filter is the
 * layer's: only those airlines' aircraft are drawn, the tracked one and one
 * waiting to be followed aside, a narrower filter takes the others off the
 * map at once and a wider one reads the feed again. This adds what the
 * Swedish Layers row shows of it: the airline by its name and, of the
 * aircraft the last answer had, how many are shown (controls.js), in place
 * of the filter's own chip and line while it names airlines only. It reads
 * `airlines: null`, which those chips send, as every airline. Nothing runs
 * per frame and nothing is asked of the network. Military Flights, handed
 * the same options, takes no `airlines` (military/queries.js).
 */
export function createAirlineFilter({ flightState, parts }) {
  /**
   * The filter for the Layers row: its designators, the airline's name (or
   * its designators: data, never translated), and how many of the aircraft
   * the last answer had are not shown (categories.js counts them, drawn or
   * not, those the Military layer shows aside); null for every airline.
   * @returns {{airlines: string, airline: string, hidden: number}|null}
   */
  function current() {
    const codes = flightState._flightFilter?.airlines ?? [];
    if (!codes.length) return null;
    let read = 0;
    for (const count of flightState._categoryCounts?.values() ?? [])
      read += count;
    const shown = Number.isFinite(flightState.feed?._count)
      ? flightState.feed._count
      : 0;
    return {
      airlines: codes.join('-'),
      airline: airlineByDesignators(codes)?.name ?? codes.join(', '),
      hidden: Math.max(0, read - shown),
    };
  }

  // The layer's own methods (queries.js), which index.js assigns first.
  const methods = {
    setParams: (params = {}, options) =>
      parts.queries.methods.setParams(
        params?.airlines === null ? { ...params, airlines: [] } : params,
        options,
      ),

    /**
     * The Layers row: the category chips and the airline and type filter's
     * own chip and line (categories.js), with the adsb.lol line and, while
     * the filter names airlines only, the airline's chips (controls.js).
     * Those name the airline and clear it, in place of the filter's own
     * chip and line. With a type filter they would say all the airline's
     * flights, so they give way, and the filter's own line, which names
     * airlines and types alike, leads the adsb.lol line: a filter kept from
     * an earlier visit is always said.
     */
    getRowControls: () => {
      const own = parts.queries.methods.getRowControls();
      const fork = parts.controls.methods.getRowControls();
      if (!fork) return own;
      const airlineChips = flightState._flightFilter.types.length
        ? []
        : fork.chips;
      const chips = airlineChips.length
        ? own.chips.filter((chip) => chip.id !== 'flights-filter-clear')
        : own.chips;
      const info = [airlineChips.length ? null : own.info, fork.info]
        .filter(Boolean)
        .join(' · ');
      const row = { ...own, ...fork, chips: [...chips, ...airlineChips] };
      if (info) row.info = info;
      else delete row.info;
      return row;
    },
  };

  return { current, methods };
}

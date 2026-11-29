import { stickyText } from '../../data/aircraftMeta.js';
import {
  airlineByDesignators,
  callsignOfAirline,
} from '../../data/airlines.js';
import { normalizeAirlineFilter } from '../../data/layerState.js';

/**
 * What an airframe is, as a jump in time keeps it (FlightRecords.reset in
 * records.js; airlineFilter.test.mjs holds the two together).
 * @param {object} meta The aircraft's record.
 */
export function airframeFacts(meta) {
  return {
    typeCode: meta.typeCode,
    typeLookedUp: meta.typeLookedUp,
    typeName: meta.typeName,
    registration: meta.registration,
    airline: meta.airline,
    route: meta.route,
    routeCallsign: meta.routeCallsign,
    photo: meta.photo,
  };
}

/** Whether a lookup told anything of the airframe (enrichment.js). */
const lookedUp = (meta) =>
  meta.typeLookedUp === true ||
  Boolean(
    meta.typeName || meta.registration || meta.routeCallsign || meta.photo,
  );

/**
 * Swedish fork: Live Flights for one airline, the layer param `airlines`
 * (the airline's ICAO designators joined by "-", or null for every airline;
 * set from the search box, src/standalone/airlineRows.js, or a share link).
 * While it is set the layer holds only the aircraft whose callsign is one of
 * the designators and a flight number (callsignOfAirline), and the tracked
 * aircraft and one waiting to be followed again: the map, the counts,
 * Context, detection and every answer about the loaded aircraft tell of them
 * alone. Each answer is narrowed in one pass as it comes in and nothing runs
 * per frame. An aircraft the filter leaves out is not kept, so a filter that
 * lets more in reads the feed again: live at once, as the Military layer's
 * hand-off does (tracking.js), following the clock by loading the time shown
 * again; the Layers row is drawn again as that answer comes in. Military
 * Flights and Local ADS-B are not filtered.
 */
export function createAirlineFilter({ flightState, services, parts, layer }) {
  /** The param: the designators joined by "-", or null. */
  let airlines = null;
  /** Its designators, or null for every airline. */
  let designators = null;
  /** The airline's name, or its designators: data, never translated. */
  let airline = null;
  /**
   * How many aircraft of the last answer (or of those drawn) it left out,
   * those the Military layer shows instead aside.
   */
  let hidden = 0;
  /** Whether the feed is read again: its answer draws the row again. */
  let reread = false;

  /** Whether an aircraft stays: the tracked one, the one to be followed, or the airline's. */
  function keeps(id, callsign) {
    return (
      id === flightState._trackedIcao ||
      id === flightState._pendingTrackingRestore?.id ||
      callsignOfAirline(callsign, designators)
    );
  }

  /** Whether the Military layer shows this aircraft anyway (snapshotRenderer.js). */
  const military = (id) =>
    services?.militaryRegistry?.isMilitaryIcao?.(id) === true &&
    parts.tracking?._militaryLayerSuppresses?.(id) === true;

  /** The Layers panel looks at the row again on its next frame. */
  const repaint = () => flightState._panel?.invalidate();

  /**
   * Drop an aircraft with everything the layer keeps for it (its icon,
   * model, record and fixes), as a military duplicate is dropped. What its
   * airframe is stays, as across a jump in time: a lookup is asked once a
   * session, so an aircraft back after the filter has what was found.
   */
  function forget(id) {
    const meta = flightState.records.data.get(id);
    parts.icons._forgetContact(id);
    if (meta && lookedUp(meta))
      flightState.records.airframes.set(id, airframeFacts(meta));
  }

  /**
   * The answer with only the aircraft the filter keeps, matched by the
   * callsign each gives, else the one kept for it (records.js). One drawn
   * that no longer matches (its callsign changed, or it is no longer
   * tracked) goes at once. Without a filter, the answer itself. The answer
   * a re-read brings draws the row again: the panel paints on its next
   * frame, once the answer is drawn and counted.
   * @param {{records: Array<{id: string, callsign?: string}>}} snapshot
   */
  function narrow(snapshot) {
    if (reread) {
      reread = false;
      repaint();
    }
    if (!designators || !Array.isArray(snapshot?.records)) return snapshot;
    const { data } = flightState.records;
    const records = [];
    let left = 0;
    for (const observation of snapshot.records) {
      const id = observation.id;
      if (keeps(id, stickyText(observation.callsign, data.get(id)?.callsign))) {
        records.push(observation);
        continue;
      }
      if (data.has(id) || flightState._icons?.has(id)) forget(id);
      if (!military(id)) left += 1;
    }
    hidden = left;
    return { ...snapshot, records };
  }

  /** Take the aircraft of other airlines off the map now. */
  function sweep() {
    const icons = flightState._icons;
    if (!icons) return;
    const { data } = flightState.records;
    const gone = new Set();
    for (const id of [...icons.ids(), ...data.keys()])
      if (!keeps(id, data.get(id)?.callsign)) gone.add(id);
    for (const id of gone) {
      forget(id);
      if (!military(id)) hidden += 1;
    }
    flightState.feed._count = icons.count;
  }

  /** Read the aircraft the filter left out before, while the layer is on. */
  function reload() {
    const viewer = flightState._viewer;
    if (!viewer || !flightState._icons?.show) return;
    reread = true;
    if (flightState.timeline?.active()) {
      flightState.timeline.reload();
      return;
    }
    Promise.resolve(layer.update(viewer)).catch(() => {
      /* dropped for a newer poll, or the layer went off */
    });
  }

  /** Apply the param: sweep for a narrower filter, read again for a wider one. */
  function set(value) {
    const next = normalizeAirlineFilter(value);
    if (next === airlines) return;
    const before = designators;
    airlines = next;
    designators = next ? new Set(next.split('-')) : null;
    airline = designators
      ? (airlineByDesignators(designators)?.name ?? [...designators].join(', '))
      : null;
    if (!before) hidden = 0;
    if (designators) sweep();
    if (
      before &&
      (!designators || [...designators].some((code) => !before.has(code)))
    )
      reload();
    repaint();
  }

  // The layer's own params (queries.js), then `airlines`. Arrow functions:
  // its own getParams() stays the first of the folder, which the scene
  // policy reads for the keys a layer publishes (scenePolicy.test.mjs).
  const methods = {
    setParams: (params = {}, options) => {
      const accepted = parts.queries.methods.setParams(params, options);
      if (params && Object.hasOwn(params, 'airlines')) set(params.airlines);
      return accepted;
    },
    getParams: () => ({ ...parts.queries.methods.getParams(), airlines }),
  };

  return {
    narrow,
    set,
    methods,
    /**
     * The filter for the Layers row: the airline, and how many aircraft it
     * left out; null for every airline.
     * @returns {{airlines: string, airline: string, hidden: number}|null}
     */
    current: () => (airlines ? { airlines, airline, hidden } : null),
  };
}

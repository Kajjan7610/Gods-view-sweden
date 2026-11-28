import { msg, onLocaleChange, t } from '../../i18n/index.js';
import { fromDegrees } from '../../geo/ellipsoid.js';
import { drawOf, findFrame } from '../../render/rendererOf.js';
import { inputFor } from '../../input/dispatcher.js';
import { createGroundHeights } from '../groundHeights.js';
import { analystPick, analystRows } from '../analystRows.js';
import { FLOW_CLASSES, flowClass, flowsOutdated } from './records.js';
import {
  RIVER_FLOW_OVERLAY_SOURCE_ID,
  buildFlowCard,
  flowColor,
  formatFlow,
} from './cards.js';
export * from './records.js';
export * from './cards.js';
export { createRiverFlowSource } from './source.js';

export const RIVER_FLOW_LAYER_ID = 'river-flow';
const PICK_PREFIX = 'se-flow:';
const LABEL_SOURCE_ID = 'river-flow-labels';
/** White at 0.85, round each dot. */
const OUTLINE_COLOR = 'rgba(255, 255, 255, 0.85)';
const CARD_HOST_OPTIONS = Object.freeze({
  cohortLimit: 1,
  collisionCapacity: 1,
  moving: false,
});
const LABEL_HOST_OPTIONS = Object.freeze({
  cohortLimit: 300,
  collisionCapacity: 40,
  moving: false,
});
const CLASS_LABELS = Object.freeze({
  brook: msg('Under 1 m³/s'),
  stream: msg('1 to 10 m³/s'),
  river: msg('10 to 50 m³/s'),
  large: msg('50 to 150 m³/s'),
  major: msg('150 m³/s or more'),
});

/**
 * Own one Swedish river flow display: SMHI's discharge stations sized and
 * coloured by the latest published flow, the largest flows written beside
 * them, and click-to-card selection. Share links carry it as token 0o.
 */
export function createRiverFlowLayer({
  source,
  overlayHost = null,
  picking = null,
  pointer = null,
  terrain = null,
  now = () => Date.now(),
  // The clicks on the globe: the application's input dispatcher.
  input = (viewer) => inputFor(viewer),
} = {}) {
  if (typeof source?.getSnapshot !== 'function')
    throw new TypeError('River flow requires a snapshot source');
  // With ground heights the dots clamp to terrain only (see groundHeights.js).
  const _ground = createGroundHeights(terrain, (ids) => lift(ids));
  const position = (row) => ({
    lon: row.point[0],
    lat: row.point[1],
    height: _ground.heightOf(row.id),
  });
  /** Where a card or label on the station sits, in ECEF. */
  const anchorOf = (row) => {
    const at = position(row);
    return fromDegrees(at.lon, at.lat, at.height);
  };
  let _viewer = null;
  let _dots = null;
  let _request = null;
  let _enabled = false;
  let _clickHandler = null;
  /** @type {{ invalidate: () => void } | null} the panels' handle, from init */
  let _panel = null;
  let _signature = null;
  let _lastUpdate = null;
  let _lastError = null;
  let _stale = false;
  let _selectedId = null;
  let _offLocale = null;
  let _stations = [];
  let _values = true;
  const _stationById = new Map();

  const canSelect = () => overlayHost && picking;
  const requestRender = () =>
    _viewer && findFrame(_viewer)?.requestRender(RIVER_FLOW_LAYER_ID);

  /** A station's dot as the set draws it. */
  const dotOf = (row) => ({
    id: `${PICK_PREFIX}${row.id}`,
    pos: position(row),
    height: 'clampGround',
    pixelSize: flowClass(row.flow)?.size ?? 6,
    color: flowColor(row.flow),
    outlineColor: OUTLINE_COLOR,
    outlineWidth: 1.5,
    disableDepthTest: Number.POSITIVE_INFINITY,
  });

  function publishSelectedCard() {
    if (!canSelect()) return;
    const row = _selectedId ? _stationById.get(_selectedId) : null;
    if (!row) {
      _selectedId = null;
      overlayHost.setEntries(
        RIVER_FLOW_OVERLAY_SOURCE_ID,
        [],
        CARD_HOST_OPTIONS,
      );
      return;
    }
    const card = buildFlowCard(row, now());
    card.position = anchorOf(row);
    overlayHost.setEntries(
      RIVER_FLOW_OVERLAY_SOURCE_ID,
      [card],
      CARD_HOST_OPTIONS,
    );
  }

  function pickedStation(pickId) {
    if (typeof pickId !== 'string' || !pickId.startsWith(PICK_PREFIX))
      return null;
    const id = pickId.slice(PICK_PREFIX.length);
    return _stationById.has(id) ? id : null;
  }

  function installClickHandler() {
    if (!canSelect() || _clickHandler || !_viewer) return;
    picking.registerPickOwner?.(
      RIVER_FLOW_LAYER_ID,
      (pickedId) =>
        typeof pickedId === 'string' && pickedId.startsWith(PICK_PREFIX),
    );
    // A viewer with no renderer input bound takes no clicks.
    let clicks = null;
    try {
      clicks = input(_viewer) ?? null;
    } catch {
      clicks = null;
    }
    if (!clicks) return;
    _clickHandler = clicks.onClick((click) => {
      if (pointer && !pointer.isPointerFree()) return;
      const at = click.screenPosition;
      // A card under the click, this layer's or another's, is not the ground.
      if (overlayHost.hitTest?.(at?.x, at?.y)) return;
      const picked = click.topHit;
      const pickId = picked ? (picking.resolvePickId(picked) ?? null) : null;
      const hit = pickedStation(pickId);
      if (hit) {
        _selectedId = hit;
        publishSelectedCard();
        requestRender();
        return;
      }
      if (pickId && picking.isOwnedByOtherLayer(RIVER_FLOW_LAYER_ID, pickId))
        return;
      if (_selectedId) {
        _selectedId = null;
        publishSelectedCard();
        requestRender();
      }
    });
  }

  function removeClickHandler() {
    _clickHandler?.();
    _clickHandler = null;
    picking?.unregisterPickOwner?.(RIVER_FLOW_LAYER_ID);
  }

  function clearOverlays() {
    _selectedId = null;
    if (!overlayHost) return;
    for (const id of [RIVER_FLOW_OVERLAY_SOURCE_ID, LABEL_SOURCE_ID]) {
      overlayHost.clearSource(id);
      overlayHost.setVisible?.(id, false);
    }
  }

  function publishLabels() {
    if (!overlayHost) return;
    const entries = [];
    if (_enabled && _values) {
      for (const row of _stations) {
        entries.push({
          id: `river-flow-label:${row.id}`,
          position: anchorOf(row),
          variant: 'label',
          title: `${formatFlow(row.flow)} m³/s`, // i18n-ignore: unit
          accent: flowColor(row.flow),
          // The largest rivers win the label budget.
          priority: Math.round(row.flow * 100),
          collisionGroup: 'ambient-label',
          paintLane: 'ambient-label',
          interactive: false,
          edgeFade: 'keyhole',
          horizonCull: true,
          terrainOcclusion: false,
          gapPx: 10,
          verticalOnly: true,
          placement: 'above',
        });
      }
    }
    overlayHost.setEntries(LABEL_SOURCE_ID, entries, LABEL_HOST_OPTIONS);
  }

  /** New ground heights: the dots already drawn move where they are. */
  function lift(ids) {
    if (!_dots) return;
    const rows = ids.map((id) => _stationById.get(id)).filter(Boolean);
    if (!rows.length) return;
    _dots.upsert(rows.map(dotOf));
    publishLabels();
    if (_selectedId && ids.includes(_selectedId)) publishSelectedCard();
    requestRender();
  }

  function render() {
    if (!_dots) return;
    _dots.set(_stations.map(dotOf));
    publishLabels();
    if (_selectedId) publishSelectedCard();
    requestRender();
  }

  const layer = {
    id: RIVER_FLOW_LAYER_ID,
    name: 'River Flow (Sweden)',
    icon: '🏞️',
    source: 'SMHI',
    updateInterval: 900000,

    init(viewer, { panel = null } = {}) {
      if (_viewer) throw new Error('River flow layer is already initialized');
      _viewer = viewer;
      _panel = panel;
      _dots = drawOf(viewer).points({
        id: RIVER_FLOW_LAYER_ID,
        // Terrain only once the dots have their ground heights: clamping
        // dots to 3D tiles freezes the app (groundHeights.js).
        clampTo: _ground.enabled ? 'terrain' : 'both',
        horizonCull: true,
        show: false,
      });
      // An open card follows the reader's language.
      _offLocale = onLocaleChange(() => {
        if (_selectedId) publishSelectedCard();
      });
    },

    enable() {
      _enabled = true;
      if (_dots) _dots.show = true;
      overlayHost?.setVisible?.(RIVER_FLOW_OVERLAY_SOURCE_ID, true);
      overlayHost?.setVisible?.(LABEL_SOURCE_ID, true);
      installClickHandler();
      publishLabels();
      requestRender();
    },

    disable() {
      _request?.abort();
      _request = null;
      _ground.cancel();
      _enabled = false;
      _lastError = null;
      if (_dots) _dots.show = false;
      removeClickHandler();
      clearOverlays();
      requestRender();
    },

    async update() {
      if (!_enabled || !_dots) return false;
      _request?.abort();
      const request = new AbortController();
      _request = request;
      try {
        const snapshot = await source.getSnapshot({ signal: request.signal });
        if (request.signal.aborted || _request !== request || !_enabled)
          return false;
        // Stale by the proxy's word, or because even the newest reading is
        // too old to pass for the current flow.
        _stale = snapshot.stale || flowsOutdated(snapshot.stations, now());
        _lastUpdate =
          snapshot.stale && Number.isFinite(snapshot.fetchedAt)
            ? snapshot.fetchedAt
            : now();
        _lastError = null;
        const signature = JSON.stringify(
          snapshot.stations.map((row) => [row.id, row.updated, row.flow]),
        );
        if (signature !== _signature) {
          // Not trusted until drawn: a drawing that fails is made again.
          _signature = null;
          _stations = snapshot.stations;
          _stationById.clear();
          for (const row of _stations) _stationById.set(row.id, row);
          // Heights first: the ones this browser kept are drawn at once.
          _ground.place(_stations);
          try {
            render();
          } catch (e) {
            console.warn('[Data:RiverFlow] Draw error:', e?.message || e);
            _lastError = e?.message || msg('River flow unavailable');
            _panel?.invalidate();
            return true;
          }
          _signature = signature;
          console.log(`[Data:RiverFlow] Updated: ${_stations.length} stations`);
        } else {
          // Takes up again what a switched-off layer had left to ask.
          _ground.place(_stations);
        }
        _panel?.invalidate();
        return true;
      } catch (e) {
        if (request.signal.aborted || _request !== request || !_enabled)
          return false;
        console.warn('[Data:RiverFlow] Fetch error:', e?.message || e);
        _lastError = e?.message || msg('River flow unavailable');
        _stale = false;
        _panel?.invalidate();
        return true;
      } finally {
        if (_request === request) _request = null;
      }
    },

    destroy() {
      _offLocale?.();
      _offLocale = null;
      layer.disable();
      _ground.clear();
      _stationById.clear();
      _stations = [];
      _signature = null;
      _dots?.dispose();
      _dots = null;
      _viewer = null;
      _panel = null;
      _lastUpdate = null;
      _lastError = null;
      _stale = false;
    },

    getRowControls() {
      const legend = FLOW_CLASSES.map((entry) => ({
        label: t(CLASS_LABELS[entry.id]),
        color: entry.color,
        count: _stations.filter((row) => flowClass(row.flow) === entry).length,
      })).filter((item) => item.count > 0);
      return {
        chips: [
          {
            id: 'values',
            label: t('VALUES'),
            active: _values,
            title: t('Write the flow beside the largest rivers'),
            onClick: () => {
              _values = !_values;
              publishLabels();
              _panel?.invalidate();
            },
          },
        ],
        legend: legend.map((item, index) =>
          index === 0
            ? {
                ...item,
                blurb: t(
                  'Dots are SMHI’s discharge stations, sized and coloured by the latest published flow in cubic metres per second. Click a station for its river basin, the area upstream of it and whether the flow is rising or falling.',
                ),
              }
            : item,
        ),
      };
    },

    /** The stations with their latest flow, river and measuring time. */
    getAnalystRecords(maxCount = 1000) {
      if (!_enabled) return [];
      return analystRows(_stations, maxCount, {
        extra: (row) => ({
          flow: t('{flow} m³/s', { flow: formatFlow(row.flow) }),
          river: row.river,
          measured: Number.isFinite(row.updated)
            ? new Date(row.updated).toISOString()
            : null,
        }),
      });
    },

    /** What a picked station is called, and where it is. */
    findByQuery(pickId) {
      const id = pickedStation(pickId);
      return id ? analystPick(_stationById.get(id)) : null;
    },

    getStats() {
      return {
        count: _stations.length,
        lastUpdate: _lastUpdate,
        error: _lastError,
        stale: _stale,
      };
    },
  };
  return layer;
}

import { ENTSOE_CREDIT } from '../../layers/powerGrid/cards.js';
import * as overlays from '../../overlays/worldOverlay.js';
import { isPointerFree } from '../../data/inputOwnership.js';
import { governorRequestRender } from '../../renderGovernor.js';
import { rendererOf } from '../../render/rendererOf.js';
import { waitForSignal } from '../../sources/requestDeadline.js';
import { msg, t } from '../../i18n/index.js';

/**
 * Wire Sweden's power flows (ENTSO-E) into the application catalog.
 *
 * Swedish fork: the layer still draws with Cesium itself
 * (src/render/cesiumForkList.json), so it, Cesium and the fork's viewer
 * bridge load only when it is first turned on, on the Cesium renderer.
 * Building the catalog loads none of them, so the application on another
 * renderer (the stub's) never loads Cesium for it, and turning the layer on
 * there says it is unavailable. Until it loads, the layer answers as one
 * with nothing drawn, and keeps the data manager and the POWER panel to hand
 * on. Turned off while the first load is on its way, it lets go at once; the
 * load finishes in the background for the next time.
 */
export function createApplicationPowerGrid(options = {}) {
  if (typeof options.source?.getSnapshot !== 'function')
    throw new TypeError('Power grid requires a snapshot source');
  /** The loaded layer, once turned on; its load. */
  let loaded = null;
  let loading = null;
  let manager = null;
  /** The POWER panel to attach; undefined until one is attached. */
  let dayPanel;
  let unavailable = null;
  let destroyed = false;

  const load = () =>
    (loading ??= Promise.all([
      import('cesium'),
      import('../../render/cesium/forkViewer.js'),
      import('../../layers/powerGrid/index.js'),
    ])
      .then(
        ([
          { ScreenSpaceEventHandler },
          { cesiumPicking, onCesiumViewer },
          { createPowerGridLayer },
        ]) => {
          const layer = onCesiumViewer(
            createPowerGridLayer({
              overlayHost: {
                setEntries: overlays.setOverlayEntries,
                setVisible: overlays.setOverlaySourceVisible,
                clearSource: overlays.clearOverlaySource,
                hitTest: overlays.hitTestWorldOverlay,
              },
              screenSpaceEventHandlerFactory: (viewer) =>
                new ScreenSpaceEventHandler(viewer.scene.canvas),
              picking: cesiumPicking,
              pointer: { isPointerFree },
              requestRender: governorRequestRender,
              ...options,
            }),
          );
          if (manager) layer.attachDataManager(manager);
          if (dayPanel !== undefined) layer.attachDayPanel(dayPanel);
          loaded = layer;
          return layer;
        },
      )
      .catch((error) => {
        // A load that failed, or a layer that could not be made, is tried
        // again the next time the layer is turned on.
        loading = null;
        throw error;
      }));

  return {
    id: 'power-grid',
    name: 'Power Grid (Sweden)',
    icon: '🔌',
    source: ENTSOE_CREDIT,
    // ENTSO-E publishes quarter-hours; the proxy keeps an answer a while.
    updateInterval: 300000,

    attachDataManager(next) {
      manager = next;
      loaded?.attachDataManager(next);
    },

    async init(viewer, context) {
      // A renderer bound to the scene that is not Cesium's draws none of it;
      // a scene with none bound (a test's stand-in viewer) is Cesium's own.
      const renderer = rendererOf(viewer);
      if (renderer && renderer.id !== 'cesium') {
        unavailable = msg('Power grid unavailable');
        throw new Error(unavailable);
      }
      // Turned off meanwhile (a slow first chunk on a phone, say), the wait
      // ends at once; the load goes on for the next time.
      const layer = await waitForSignal(load(), context?.signal);
      if (destroyed) {
        // Let go of what the load made; nothing of it was drawn.
        layer.destroy();
        return false;
      }
      context?.signal?.throwIfAborted();
      return layer.init(viewer, context);
    },

    /**
     * Why turning it on failed, for the person: the renderer draws no
     * Cesium. Null when it is not that (the application then names it).
     * @returns {?string}
     */
    enableFailureMessage() {
      return unavailable ? t(unavailable) : null;
    },

    enable(viewer, context) {
      return loaded ? loaded.enable(viewer, context) : false;
    },

    update(viewer, context) {
      return loaded ? loaded.update(viewer, context) : false;
    },

    disable(viewer) {
      return loaded?.disable(viewer);
    },

    destroy(viewer) {
      destroyed = true;
      return loaded?.destroy(viewer);
    },

    /** The POWER panel: kept until the layer loads, then handed on. */
    attachDayPanel(panel) {
      dayPanel = panel;
      loaded?.attachDayPanel(panel);
    },

    getRowControls() {
      return loaded ? loaded.getRowControls() : {};
    },

    storyFacts() {
      return loaded ? loaded.storyFacts() : {};
    },

    getAnalystRecords(maxCount) {
      return loaded ? loaded.getAnalystRecords(maxCount) : [];
    },

    findByQuery(pickId) {
      return loaded ? loaded.findByQuery(pickId) : null;
    },

    getStats() {
      return loaded
        ? loaded.getStats()
        : {
            count: 0,
            lastUpdate: null,
            error: unavailable,
            stale: false,
            loading: false,
          };
    },
  };
}

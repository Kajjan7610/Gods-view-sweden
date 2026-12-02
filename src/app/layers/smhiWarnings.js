import { createSmhiWarningsLayer } from '../../layers/smhiWarnings/index.js';
import * as picking from '../../data/pickRegistry.js';
import * as context from '../../data/contextStore.js';
import * as overlays from '../../overlays/worldOverlay.js';
import { isPointerFree } from '../../data/inputOwnership.js';

/** Wire SMHI weather warnings into the application catalog. */
export function createApplicationSmhiWarnings(options) {
  return createSmhiWarningsLayer({
    overlayHost: {
      setEntries: overlays.setOverlayEntries,
      setVisible: overlays.setOverlaySourceVisible,
      clearSource: overlays.clearOverlaySource,
      hitTest: overlays.hitTestWorldOverlay,
    },
    openExternal: (url) => window.open(url, '_blank', 'noopener,noreferrer'),
    picking,
    // A clicked area is named in Context through the shared selection.
    context,
    pointer: { isPointerFree },
    ...options,
  });
}

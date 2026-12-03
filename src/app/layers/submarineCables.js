import { createSubmarineCableLayer } from '../../layers/submarineCables/index.js';
import { overlayHost } from './overlayHost.js';
import * as picking from '../../data/pickRegistry.js';
import { subscribeMapStack } from '../mapStackEvents.js';
/** Wire cable source geometry to the application overlay host. */
export function createApplicationCables(options) {
  const layer = createSubmarineCableLayer({
    overlayHost,
    picking,
    subscribeMapStack,
    ...options,
  });
  // Swedish fork: kept for the code that reads it, never listed; its source
  // has no cables (see bundledSource.js).
  layer.showInTogglePanel = false;
  return layer;
}

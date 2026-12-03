export const SMART_LAYERS_STORAGE_KEY = 'gev:smart-layers:v1';

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Read the persisted Smart Layers switch. `'1'` turns it on and `'0'` off;
 * absent, unknown or unreadable values default to `fallback` (enabled unless
 * the host says otherwise). Swedish fork: the application passes `false`
 * (src/app/tools.js), so Smart Layers is on only once its switch has been
 * turned on.
 *
 * @param {Pick<Storage, 'getItem'>|null} [storage]
 * @param {{ fallback?: boolean }} [options]
 * @returns {boolean}
 */
export function readSmartLayersEnabled(
  storage = defaultStorage(),
  { fallback = true } = {},
) {
  if (!storage || typeof storage.getItem !== 'function') return fallback;
  try {
    const stored = storage.getItem(SMART_LAYERS_STORAGE_KEY);
    if (stored === '1') return true;
    if (stored === '0') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Persist the Smart Layers switch (`'1'` or `'0'`). Storage failures are
 * swallowed so private browsing and locked storage never break the toggle.
 *
 * @param {boolean} enabled
 * @param {Pick<Storage, 'setItem'>|null} [storage]
 */
export function writeSmartLayersEnabled(enabled, storage = defaultStorage()) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    storage.setItem(SMART_LAYERS_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // storage unavailable
  }
}

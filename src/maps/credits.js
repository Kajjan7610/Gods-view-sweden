import { creditFromMarkup } from '../render/creditMarkup.js';
import { findCredits } from '../render/rendererOf.js';

/**
 * The credit of the map source actually on screen, including fallback,
 * through the renderer's credits port, while the source is shown. A source's
 * credit is markup with one link, read as the port's plain data.
 *
 * Swedish fork: on the map's credit line, not only in "Data attribution".
 * Esri wants its data sources "on or at the bottom of the map where it is
 * always visible", and OpenStreetMap's tile policy says not to hide the
 * attribution "beneath UI, behind toggles, or off-screen" (DATA_SOURCES.md).
 */
export function createMapCredits(viewer) {
  let off = null;
  let markup = null;
  return {
    show(html) {
      if (html === markup) return;
      const credits = findCredits(viewer);
      if (!credits) return;
      off?.();
      off = html
        ? credits.addStatic({ ...creditFromMarkup(html), inline: true })
        : null;
      markup = html;
    },
    destroy() {
      this.show(null);
    },
  };
}

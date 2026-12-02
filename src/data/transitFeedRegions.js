import { msg } from '../i18n/marker.js';

/**
 * Swedish fork: the regions the Nordic transit feeds name in English
 * (src/data/transitFeeds.js), as catalog keys, so a card says them in the
 * reader's language: "Norge", not "Norway". A Swedish feed names its county,
 * the same in every language; feeds further away keep their region as the
 * catalog gives it.
 */
const NORDIC_FEED_REGIONS = new Set([msg('Norway'), msg('Helsinki, Finland')]);

/**
 * Whether a feed's region is said through the catalog.
 * @param {unknown} region A feed's `region`.
 * @returns {boolean}
 */
export const isTranslatedFeedRegion = (region) =>
  NORDIC_FEED_REGIONS.has(region);

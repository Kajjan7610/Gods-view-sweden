/**
 * @module maps/attribution
 * @description The on-map credits of the map stacks' sources, and Esri
 * World Imagery's tile address, which the globe and the card previews share.
 */

// Attribution and service rights are documented in DATA_SOURCES.md.
/**
 * Esri World Imagery's tiles; Stories' card images draw from the same.
 * Swedish fork: the keyed service, asked only with a key (see esriTiles).
 */
export const ESRI_TILES =
  'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
/** Esri World Imagery's credit line, as plain text. */
export const ESRI_IMAGERY_CREDIT =
  'Powered by Esri — Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community';
/**
 * The same source names for a card's single-line attribution. Swedish fork:
 * no Esri place names are drawn over a card's imagery (the keyless World
 * Boundaries and Places tiles are not used), so there is no labels credit.
 */
export const ESRI_IMAGERY_CARD_CREDIT =
  'Powered by Esri · Vantor, Earthstar Geographics, GIS User Community';
/**
 * The card maps' credit (the close-up map and pinned map stills, drawn from
 * OpenFreeMap's OpenStreetMap tiles), shown on screen while one shows; the
 * wording is the Data attribution entries' (data/dataCredits.js).
 */
export const OPENFREEMAP_CARD_CREDIT =
  '© OpenStreetMap contributors · © OpenMapTiles';
/** The same credit in full, the short one's title. */
export const OPENFREEMAP_CARD_CREDIT_FULL =
  'Map data © OpenStreetMap contributors (ODbL) · Vector tiles: OpenFreeMap © OpenMapTiles';
// Esri's attribution rules want "Powered by Esri" and the data sources on
// the map itself. The no-break space keeps "·" from starting a line
// (render/creditMarkup.js keeps it on the map's credit line).
export const ESRI_ATTRIBUTION_HTML =
  '<a href="https://www.esri.com" target="_blank" rel="noopener">Powered by Esri</a>\u00a0· Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community';

/**
 * OpenStreetMap's tile policy wants the licence attribution visible on the
 * map itself, not behind a toggle (operations.osmfoundation.org/policies/tiles).
 */
export const OSM_ATTRIBUTION_HTML =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>';

/**
 * Swedish fork: Esri's satellite basemap needs an ArcGIS Location Platform
 * key (free tier, "Basemaps" only). The key is public by design, injected
 * into the browser like the Cesium ion token, and restricted at Esri to this
 * app's addresses. Without it the keyless map is OpenStreetMap, and nothing
 * else asks Esri for tiles.
 */
export function arcgisApiKey() {
  return String(import.meta.env?.ARCGIS_API_KEY ?? '').trim();
}

/**
 * Esri World Imagery's tile address with the key on it, or '' without a key:
 * then a caller draws no Esri tile at all.
 */
export function esriTiles(token = arcgisApiKey()) {
  return token ? `${ESRI_TILES}?token=${encodeURIComponent(token)}` : '';
}

/**
 * Swedish fork: Esri World Imagery for the card maps (a hazard's close-up
 * and a satellite's ground view), through the same key guard as the map:
 * the keyed tiles and Esri's credit, or null without a key. With null the
 * cards ask Esri for nothing: hazard cards draw the OpenFreeMap vector map
 * and the ground view only its label. No place-name tiles go over it.
 * @param {string} [token] The ArcGIS key; the configured one by default.
 * @returns {{tiles: string, credit: string, creditFull: string}|null} As a
 *   map registry's `cardImagery` (ui/mapTiles.js).
 */
export function esriCardImagery(token = arcgisApiKey()) {
  const tiles = esriTiles(String(token ?? '').trim());
  return tiles
    ? {
        tiles,
        credit: ESRI_IMAGERY_CARD_CREDIT,
        creditFull: ESRI_IMAGERY_CREDIT,
      }
    : null;
}

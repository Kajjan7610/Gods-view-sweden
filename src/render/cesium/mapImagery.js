/**
 * @module render/cesium/mapImagery
 * @description The map stacks' imagery for the Cesium renderer: OSM, Esri
 * World Imagery and Cesium ion's world imagery (Bing over HTTPS).
 */
import * as Cesium from 'cesium';
import { ESRI_IMAGERY_CREDIT, arcgisApiKey } from '../../maps/attribution.js';

export {
  ESRI_ATTRIBUTION_HTML,
  OSM_ATTRIBUTION_HTML,
  arcgisApiKey,
} from '../../maps/attribution.js';

export function createOsmImagery() {
  return new Cesium.OpenStreetMapImageryProvider({
    url: 'https://tile.openstreetmap.org/',
    credit: '© OpenStreetMap contributors',
  });
}

// Async, so a caller without a key (the card previews) gets a refusal to
// handle rather than a throw.
export async function createEsriImagery(token = arcgisApiKey()) {
  if (!token) throw new Error('Esri imagery requires ARCGIS_API_KEY');
  // The keyed World Imagery service (ibasemaps-api.arcgis.com).
  return Cesium.ArcGisMapServerImageryProvider.fromBasemapType(
    Cesium.ArcGisBaseMapType.SATELLITE,
    {
      token,
      credit: new Cesium.Credit(ESRI_IMAGERY_CREDIT, true),
      enablePickFeatures: false,
      // Swedish fork: without a policy Cesium fetches tile 23/0/0 per
      // provider to learn what a "missing" tile looks like. The keyed
      // service answers that probe with 404, and after a failed probe
      // Cesium's policy never discards anything. So the probe changed
      // nothing on screen but cost one request per provider: in the app
      // that is the cockpit preview on aircraft cards (cardPreviews.js);
      // the map stacks' own Esri layer goes through the globe port and has
      // its own probe in maps/globeEngine.js.
      tileDiscardPolicy: new Cesium.NeverTileDiscardPolicy(),
    },
  );
}

export function createIonImagery(style, accessToken) {
  accessToken = String(accessToken || '').trim();
  if (!accessToken) throw new Error('Ion imagery requires an explicit token');
  if (
    style === Cesium.IonWorldImageryStyle.AERIAL ||
    style === Cesium.IonWorldImageryStyle.AERIAL_WITH_LABELS
  ) {
    return createBingIonImagery(style, accessToken);
  }
  return Cesium.IonImageryProvider.fromAssetId(style, { accessToken });
}

async function createBingIonImagery(style, accessToken) {
  const endpoint = await new Cesium.Resource({
    url: `https://api.cesium.com/v1/assets/${style}/endpoint`,
    queryParameters: { access_token: accessToken },
  }).fetchJson();
  if (
    endpoint?.type !== 'IMAGERY' ||
    endpoint.externalType !== 'BING' ||
    typeof endpoint.options?.url !== 'string'
  ) {
    throw new Error('Ion world imagery did not return a Bing imagery endpoint');
  }
  // Bing otherwise follows the page's HTTP scheme on localhost. Resolve its
  // ion-issued credentials through public APIs so tiles use HTTPS without
  // weakening CSP, changing SDK defaults or touching provider internals.
  const { url, ...options } = endpoint.options;
  const provider = await Cesium.BingMapsImageryProvider.fromUrl(url, {
    ...options,
    tileProtocol: 'https',
  });
  const ionCredits = (endpoint.attributions ?? []).map(
    ({ html, collapsible }) => new Cesium.Credit(html, collapsible === false),
  );
  const getTileCredits = provider.getTileCredits.bind(provider);
  provider.getTileCredits = (x, y, level) => [
    ...ionCredits,
    ...(getTileCredits(x, y, level) ?? []),
  ];
  return provider;
}

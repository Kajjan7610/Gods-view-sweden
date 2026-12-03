import { MAP_STACKS } from './catalog.js';
import { photorealUnavailableReason } from './availability.js';
import { keySetupRequirementEnvVars } from '../keySetupCore.mjs';
import { t } from '../i18n/index.js';
import { mapEngine } from './engine.js';
import {
  ESRI_ATTRIBUTION_HTML,
  OSM_ATTRIBUTION_HTML,
  arcgisApiKey as configuredArcgisKey,
  esriCardImagery,
} from './attribution.js';

/**
 * Select sources and setup guidance without putting provider branches in the
 * controller. Each source builds its imagery and terrain through the
 * `engine` given (the scene's map engine, `engine.js`), else the one the
 * adapter provided for viewers with no renderer, when it is first shown.
 */
export function createDefaultMapSources({
  googleTileset = null,
  cesiumToken = '',
  googleApiKey = '',
  arcgisApiKey = configuredArcgisKey(),
  engine = null,
} = {}) {
  const engineOf = () => engine ?? mapEngine();
  const ionToken = String(cesiumToken || '').trim();
  const hasIon = Boolean(ionToken);
  const esriToken = String(arcgisApiKey || '').trim();
  const hasEsri = Boolean(esriToken);
  const hasGoogle = Boolean(String(googleApiKey || '').trim());
  const terrain = {
    id: hasIon ? 'world' : 'keyless',
    create: hasIon
      ? (request) => engineOf().terrain.world(ionToken, request)
      : (request) => engineOf().terrain.keyless(request),
  };
  return {
    defaultId: googleTileset ? 'photoreal' : hasEsri ? 'esri-imagery' : 'osm',
    unknownId: 'photoreal',
    recoveryId: googleTileset ? 'photoreal' : null,
    state: { hasCesiumIonToken: hasIon },
    // Swedish fork: the card maps' Esri World Imagery through the same key
    // guard: keyed tiles with the ArcGIS key; without it null, so hazard
    // cards draw the OpenFreeMap vector map and nothing asks Esri.
    cardImagery: esriCardImagery(esriToken),
    sources: MAP_STACKS.map((descriptor) => {
      const common = {
        descriptor,
        available: !descriptor.requiresIon || hasIon,
        // Read when shown, so it follows the locale.
        unavailableReason: descriptor.requiresIon
          ? () =>
              t('Needs {envVars} — add it in Provider Settings', {
                envVars: keySetupRequirementEnvVars('cesium-ion'),
              })
          : null,
      };
      if (descriptor.kind === 'photoreal')
        return {
          ...common,
          available: Boolean(googleTileset),
          unavailableReason: () =>
            photorealUnavailableReason(hasIon || hasGoogle),
          tileset: googleTileset,
        };
      const imagery =
        descriptor.kind === 'ion'
          ? () => engineOf().imagery.ion(descriptor.style, ionToken)
          : descriptor.id === 'osm'
            ? () => engineOf().imagery.osm()
            : () => engineOf().imagery.esri(esriToken);
      return {
        ...common,
        ...(descriptor.id === 'esri-imagery'
          ? {
              available: hasEsri,
              unavailableReason: () =>
                t('Needs {envVars} — add it in Provider Settings', {
                  envVars: keySetupRequirementEnvVars('arcgis'),
                }),
            }
          : {}),
        imagery,
        terrain,
        ...(descriptor.id === 'esri-imagery'
          ? {
              // Esri is credited by its imagery layer, "Powered by Esri —
              // Source: …", in Data attribution while it is shown. Swedish
              // fork: and on the map, as Esri's attribution rules ask.
              credit: ESRI_ATTRIBUTION_HTML,
              constructionFallback: {
                id: 'osm',
                message: 'Esri Satellite is unavailable; using OSM',
              },
              tileFailureFallback: {
                id: 'osm',
                threshold: 2,
                message: 'Esri Satellite tile requests failed; using OSM',
              },
            }
          : descriptor.id === 'osm'
            ? { credit: OSM_ATTRIBUTION_HTML }
            : {}),
      };
    }),
  };
}

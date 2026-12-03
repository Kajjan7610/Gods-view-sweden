import path from 'node:path';

import { openAqProxy } from './openAq.js';
import { airQualityFieldProxy } from './airQualityField.js';
import { openSkyProxy } from './aircraft/opensky.js';
import { sharedAdsbLolUpstream } from './aircraft/adsbLolUpstream.js';
import { celestrakProxy, rocketLaunchesProxy } from './space.js';
import { sharedCelestrakUpstream } from './space/celestrakUpstream.js';
import { issTelemetryProxy } from './space/issTelemetry.js';
import { tomtomProxy } from './traffic.js';
import { firmsProxy } from './firms.js';
import { terrainHeightsProxy } from './terrain.js';
import { adsbdbProxy } from './aircraft/enrichment.js';
import { overpassProxy } from './overpass.js';
import { militaryInstallationsProxy } from './military-installations.js';
import { regionalBriefProxy } from './regional/briefing.js';
import { geocodeProxy, NOMINATIM_CACHE_DIR } from './regional/place.js';
import { weatherEffectsProxy } from './regional/weather-effects.js';
import { sharedOpenMeteoGate } from './regional/weather.js';
import { cctvProxy } from './cctv.js';
import { defaultSourceRoot } from './common/source-root.js';
import { gevStateDir } from './common/sharedState.js';
import { radioBrowserProxy } from './radio.js';
import { gbfsProxy } from './gbfs.js';
import { localReceiversProxy } from './local-receivers.js';
import { transitProxy } from './transit.js';
import { railProxy } from './rail.js';
import { adsbLolProxy } from './aircraft/adsb-lol.js';
import { aisLiveProxy } from './vessels/ais-live.js';
import { trackBackfillProxies } from './aircraft/tracks.js';
import { openAiRealtimeProxy } from './openai.js';
import { geminiLiveProxy } from './gemini.js';
import { googlePlacesContextProxy } from './places.js';
import { mapillaryProxy } from './mapillary.js';
import { keySetupEndpoint } from '../standalone/key-setup.js';
import { weatherProxy } from './weather.js';
import { firePerimetersProxy } from './firePerimeters.js';
import { gnssIntegrityProxy } from './gnssIntegrity.js';
import { trafikverketRoadsProxy } from './trafikverketRoads.js';
import { trafikverketWeatherProxy } from './trafikverketWeather.js';
import { trafikverketFerriesProxy } from './trafikverketFerries.js';
import { trafikverketQueuesProxy } from './trafikverketQueues.js';
import { trafikverketFrostDepthProxy } from './trafikverketFrostDepth.js';
import { trafikverketRestAreasProxy } from './trafikverketRestAreas.js';
import { wastewaterProxy } from './wastewater.js';
import { emscNordicProxy } from './emscNordic.js';
import { kirunaAllskyProxy } from './kirunaAllsky.js';
import { smhiWarningsProxy } from './smhiWarnings.js';
import { polisenEventsProxy } from './polisenEvents.js';
import { electricityPricesProxy } from './electricityPrices.js';
import { srTrafficProxy } from './srTraffic.js';
import { seaWeatherProxy } from './seaWeather.js';
import { municipalitiesProxy } from './municipalities.js';
import { electionDistrictsProxy } from './electionDistricts.js';
import { protectedNatureProxy } from './protectedNature.js';
import { heritageRemainsProxy } from './heritageRemains.js';
import { naturvardsverketTrailsProxy } from './naturvardsverketTrails.js';
import { populationGridProxy } from './populationGrid.js';
import { hospitalsProxy } from './hospitals.js';
import { policeStationsProxy } from './policeStations.js';
import { sheltersProxy } from './shelters.js';
import { companyStoresProxy } from './companyStores.js';
import { lightningStrikesProxy } from './lightningStrikes.js';
import { fireStationsProxy } from './fireStations.js';
import { speedCamerasProxy } from './speedCameras.js';
import { riverFlowProxy } from './riverFlow.js';
import { cityDossierProxy } from './cityDossier.js';
import { cityTransitProxy } from './cityTransit.js';
import { aviationWeatherProxy } from './aviationWeather.js';
import { krisinformationProxy } from './krisinformation.js';
import { auroraOutlookProxy } from './auroraOutlook.js';
import { citySightsProxy } from './citySights.js';
import { gammaRadiationProxy } from './gammaRadiation.js';
import { auroraProxy } from './aurora.js';
import { smhiWeatherProxy } from './smhiWeather.js';
import { smhiAirQualityProxy } from './smhiAirQuality.js';
// Sweden's power flows from ENTSO-E's Transparency Platform.
import { powerGridEntsoeProxy } from './powerGridEntsoe.js';
import { windTurbinesProxy } from './windTurbines.js';
// Lantmäteriet's historical orthophotos (CC0) for the "Då och nu" layer.
import { historicalOrthoProxy } from './historicalOrtho.js';
import { transitAlertsProxy } from './transitAlerts.js';
import { ghostMapsProxy } from './ghostMaps.js';
import { shipwrecksProxy } from './shipwrecks.js';
import { droneAirspaceProxy } from './droneAirspace.js';
import { newsProxy } from './news.js';
import { inaturalistProxy } from './inaturalist/observations.js';
import { acartiaProxy } from './acartia.js';
import { cycloneProxy } from './cyclones.js';
import { windProxy } from './wind.js';
import { libraryProxy } from './library.js';
import { layerCountsEndpoint } from './common/layerCounts.js';
import { guardProviderPlugin } from './common/guardMiddleware.js';

/**
 * Construct the local provider plugins in their established order.
 * `realtime` configures OpenAI; `gemini` explicitly opts into Gemini Live.
 * `nominatimStorageDir` is the absolute geocode cache directory; it defaults
 * to NOMINATIM_CACHE_DIR. `layerCountWarmup: true` lets `/api/layer-counts`
 * fill an empty cache in the background. Swedish fork: off unless asked
 * for, so the counts come from cached data only: the fill would spend
 * OpenSky's credits, read CelesTrak's core groups and build the whole
 * camera catalog for layers nobody has turned on.
 * `stateDir` is the machine's state folder (Swedish fork,
 * common/sharedState.js: GEV_STATE_DIR, else per platform), where the
 * budgets and pauses of sources that count per address or per key are kept
 * for every dev server on the machine: Swedavia's and Trafiklab's day's
 * counts, Open-Meteo's day's and hour's counts, `adsbLolBudgetFile` (the
 * adsb.lol callers' shared daily budget and lockout) and
 * `celestrakPolicyFile` (CelesTrak's pause, error count and 404s). With
 * neither the folder nor a file given, the checkout's own files
 * of before (`.gev-cache/`) are taken over when the machine's have no slot
 * for them yet.
 */
function localProviderPlugins({
  realtime,
  gemini,
  nominatimStorageDir = NOMINATIM_CACHE_DIR,
  layerCountWarmup = false,
  stateDir: givenStateDir,
  adsbLolBudgetFile: givenAdsbLolFile,
  celestrakPolicyFile: givenCelestrakFile,
} = {}) {
  const stateDir = givenStateDir ?? gevStateDir();
  const adsbLolBudgetFile =
    givenAdsbLolFile ?? path.join(stateDir, 'adsblol-budget.json');
  const celestrakPolicyFile =
    givenCelestrakFile ?? path.join(stateDir, 'celestrak-policy.json');
  // Swedish fork: the checkout's own file of before, taken over once; never
  // for a folder or a file given (tests, embedders).
  const legacy = (given, name) =>
    givenStateDir === undefined && given === undefined
      ? path.join(defaultSourceRoot, '.gev-cache', name)
      : null;
  if (typeof stateDir !== 'string' || !path.isAbsolute(stateDir))
    throw new TypeError('stateDir must be an absolute directory');
  if (
    typeof adsbLolBudgetFile !== 'string' ||
    !path.isAbsolute(adsbLolBudgetFile)
  )
    throw new TypeError('adsbLolBudgetFile must be an absolute file path');
  if (
    typeof celestrakPolicyFile !== 'string' ||
    !path.isAbsolute(celestrakPolicyFile)
  )
    throw new TypeError('celestrakPolicyFile must be an absolute file path');
  // Swedish fork: flights, GNSS integrity and /v2/mil spend one adsb.lol
  // quota, so they share one transport: one key, lockout and daily budget,
  // kept across a KOPPLA PÅ restart. Nothing is read before the first call.
  const adsbLol = sharedAdsbLolUpstream({
    statePath: adsbLolBudgetFile,
    legacyPath: legacy(givenAdsbLolFile, 'adsblol-budget.json'),
  });
  // One snapshot of Trafikverket's measured traffic for the queues layer and
  // the city dossier.
  const queues = trafikverketQueuesProxy();
  // The road conditions layer's snapshot, shared with the city dossier too.
  const roads = trafikverketRoadsProxy();
  // Respiratory viruses in wastewater, for the city dossier.
  const wastewater = wastewaterProxy();
  // Swedish fork: Open-Meteo's free allowance is per address, so the
  // regional weather and briefing count their calls with every dev server on
  // the machine (regional/weather.js). Nothing is read before the first call.
  sharedOpenMeteoGate().persistUsage(stateDir);
  const countReaders = {};
  function withCount(layerId, provider) {
    const { readLayerCount: read, warmLayerCount: warm } = provider.api;
    countReaders[layerId] = { read, warm: layerCountWarmup ? warm : undefined };
    return provider;
  }
  // Swedish fork: every plugin's middleware is guarded here, once, so a
  // request a handler throws or rejects on is answered (400/500) instead of
  // ending the dev or preview server (common/guardMiddleware.js).
  return [
    withCount('flights', openSkyProxy({ adsbLol })),
    // Swedish fork: CelesTrak's usage policy is followed across a KOPPLA PÅ
    // restart too: one transport, its pause and counts kept on globalThis
    // and in its file. Nothing is read before the first call.
    withCount(
      'satellites',
      celestrakProxy({
        upstream: sharedCelestrakUpstream({
          statePath: celestrakPolicyFile,
          legacyPath: legacy(givenCelestrakFile, 'celestrak-policy.json'),
        }),
      }),
    ),
    issTelemetryProxy(),
    tomtomProxy(),
    withCount('local-firms', firmsProxy()),
    rocketLaunchesProxy(),
    terrainHeightsProxy(),
    adsbdbProxy(),
    overpassProxy(),
    militaryInstallationsProxy(),
    regionalBriefProxy(),
    geocodeProxy({ storageDir: nominatimStorageDir }),
    weatherEffectsProxy(),
    withCount('cctv', cctvProxy({ sourceRoot: defaultSourceRoot })),
    radioBrowserProxy(),
    gbfsProxy(),
    localReceiversProxy(),
    transitProxy(),
    railProxy(),
    adsbLolProxy({ adsbLol }),
    withCount('ais-live-vessels', aisLiveProxy()),
    trackBackfillProxies(),
    openAiRealtimeProxy({ realtime }),
    ...(gemini ? [geminiLiveProxy({ realtime: gemini })] : []),
    googlePlacesContextProxy(),
    windProxy(),
    weatherProxy(),
    cycloneProxy(),
    openAqProxy(),
    airQualityFieldProxy(),
    mapillaryProxy(),
    firePerimetersProxy(),
    gnssIntegrityProxy({ adsbLol }),
    roads,
    trafikverketWeatherProxy(),
    trafikverketFerriesProxy(),
    queues,
    trafikverketFrostDepthProxy(),
    trafikverketRestAreasProxy(),
    wastewater,
    emscNordicProxy(),
    kirunaAllskyProxy(),
    smhiWarningsProxy(),
    polisenEventsProxy(),
    electricityPricesProxy(),
    srTrafficProxy(),
    seaWeatherProxy(),
    municipalitiesProxy(),
    electionDistrictsProxy(),
    protectedNatureProxy(),
    heritageRemainsProxy(),
    naturvardsverketTrailsProxy(),
    populationGridProxy(),
    hospitalsProxy(),
    policeStationsProxy(),
    sheltersProxy(),
    companyStoresProxy(),
    lightningStrikesProxy(),
    fireStationsProxy(),
    speedCamerasProxy(),
    riverFlowProxy(),
    cityDossierProxy(),
    cityTransitProxy({ queues: queues.read, roads: roads.read, stateDir }),
    aviationWeatherProxy(),
    krisinformationProxy(),
    auroraOutlookProxy(),
    citySightsProxy(),
    gammaRadiationProxy(),
    auroraProxy(),
    smhiWeatherProxy(),
    smhiAirQualityProxy(),
    powerGridEntsoeProxy(),
    windTurbinesProxy(),
    historicalOrthoProxy(),
    transitAlertsProxy(),
    libraryProxy(),
    ghostMapsProxy(),
    shipwrecksProxy(),
    droneAirspaceProxy(),
    // Swedish fork: the news layer is not offered; without GEV_NEWS_ORIGIN
    // its routes answer "not configured" and nothing is read.
    newsProxy({ builtIn: false }),
    inaturalistProxy(),
    acartiaProxy(),
    layerCountsEndpoint(countReaders),
    keySetupEndpoint(),
  ].map(guardProviderPlugin);
}

export { localProviderPlugins };

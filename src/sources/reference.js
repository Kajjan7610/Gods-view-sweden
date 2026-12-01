import { createNordicEarthquakeSource } from '../layers/earthquakes/nordicSource.js';
import {
  createAirQualitySource,
  createDefaultAirQualityProviders,
} from '../layers/airQuality/providers.js';
import { createSmhiAirQualityProvider } from '../layers/airQuality/source.js';
import { createWfigsPerimeterSource } from '../layers/perimeters/source.js';
import { createDroneAirspaceSource } from '../layers/droneAirspace/source.js';
import { createEmptyCableSource } from '../layers/submarineCables/bundledSource.js';
import { createAdsbGnssSource } from '../layers/gnss/source.js';
import { createTrafikverketRoadsSource } from '../layers/roadConditions/source.js';
import { createTrafikverketWeatherSource } from '../layers/roadWeather/source.js';
import { createSmhiWarningsSource } from '../layers/smhiWarnings/source.js';
import { createPolisenEventsSource } from '../layers/policeEvents/source.js';
import { createElectricityPricesSource } from '../layers/electricity/source.js';
import { createPowerGridSource } from '../layers/powerGrid/source.js';
import { createWindTurbinesSource } from '../layers/windTurbines/source.js';
import { createHistoricalOrthoSource } from '../layers/historicalOrtho/source.js';
import { createTransitAlertsSource } from '../layers/transitAlerts/source.js';
import { createEmptySrTrafficSource } from '../layers/srTraffic/source.js';
import { createSeaWeatherSource } from '../layers/seaWeather/source.js';
import { createMunicipalitiesSource } from '../layers/municipalities/source.js';
import { createElectionDistrictsSource } from '../layers/electionDistricts/source.js';
import { createProtectedNatureSource } from '../layers/protectedNature/source.js';
import { createHeritageRemainsSource } from '../layers/heritageRemains/source.js';
import { createHospitalsSource } from '../layers/hospitals/source.js';
import { createSheltersSource } from '../layers/shelters/source.js';
import { createPoliceStationsSource } from '../layers/policeStations/source.js';
import { createCompanyStoresSource } from '../layers/companyStores/source.js';
import { createLightningStrikesSource } from '../layers/lightningStrikes/source.js';
import { createFireStationsSource } from '../layers/fireStations/source.js';
import { createSpeedCamerasSource } from '../layers/speedCameras/source.js';
import { createRiverFlowSource } from '../layers/riverFlow/source.js';
import { createGammaRadiationSource } from '../layers/gammaRadiation/source.js';
import { createRoadFerriesSource } from '../layers/roadFerries/source.js';
import { createRoadQueuesSource } from '../layers/roadQueues/source.js';
import { createFrostDepthSource } from '../layers/frostDepth/source.js';
import { createRestAreasSource } from '../layers/restAreas/source.js';
import { createOutdoorTrailsSource } from '../layers/outdoorTrails/source.js';
import { createPopulationGridSource } from '../layers/populationGrid/source.js';
import { createAuroraSource } from '../layers/aurora/source.js';
import { createSmhiWeatherSource } from '../layers/smhiWeather/source.js';
import { createWildlifeSightingsSource } from '../layers/wildlifeSightings/source.js';

/**
 * Air quality as a reference feed: a call naming a provider asks that one; a
 * call naming none asks every network and returns the stations of those
 * that answer, so a network switched off or without its key does not stand
 * for the whole feed. Every network failing rejects with the first failure.
 *
 * Swedish fork: SMHI's Swedish stations are a network beside the bundled
 * ones, keyless (`createSmhiAirQualityProvider`).
 */
function createReferenceAirQualitySource() {
  const source = createAirQualitySource({
    providers: [
      ...createDefaultAirQualityProviders(),
      createSmhiAirQualityProvider(),
    ],
  });
  return {
    ...source,
    async getSnapshot(request = {}) {
      if (request.provider !== undefined) return source.getSnapshot(request);
      const answers = await Promise.allSettled(
        source.definitions.map(({ id: provider }) =>
          source.getSnapshot({ ...request, provider }),
        ),
      );
      if (!answers.some((answer) => answer.status === 'fulfilled'))
        throw answers[0].reason;
      return answers.flatMap((answer) =>
        answer.status === 'fulfilled' ? answer.value : [],
      );
    },
  };
}

/** Construct the existing reference feeds independently of application setup. */
export function createReferenceSources() {
  return {
    // Swedish fork: USGS's world feed with the EMSC's Nordic quakes, small
    // ones included, in place of USGS's own inside the Nordic box.
    earthquakes: createNordicEarthquakeSource(),
    'air-quality': createReferenceAirQualitySource(),
    'fire-perimeters': createWfigsPerimeterSource(),
    'drone-airspace': createDroneAirspaceSource(),
    // Swedish fork: Acartia's API asks for an account and key, and live
    // positions of endangered orcas beside AIS ship tracks are a risk to
    // them, so its sightings are not read.
    'wildlife-sightings': createWildlifeSightingsSource({ acartia: false }),
    // Swedish fork: TeleGeography's cable files are not distributed.
    cables: createEmptyCableSource(),
    'gnss-integrity': createAdsbGnssSource(),
    'trafikverket-roads': createTrafikverketRoadsSource(),
    'trafikverket-weather': createTrafikverketWeatherSource(),
    'smhi-warnings': createSmhiWarningsSource(),
    'polisen-events': createPolisenEventsSource(),
    'electricity-prices': createElectricityPricesSource(),
    'power-grid': createPowerGridSource(),
    'wind-turbines': createWindTurbinesSource(),
    'historical-ortho': createHistoricalOrthoSource(),
    'transit-alerts': createTransitAlertsSource(),
    'sr-traffic': createEmptySrTrafficSource(),
    'sea-weather': createSeaWeatherSource(),
    'company-stores': createCompanyStoresSource(),
    'lightning-strikes': createLightningStrikesSource(),
    'fire-stations': createFireStationsSource(),
    'police-stations': createPoliceStationsSource(),
    shelters: createSheltersSource(),
    hospitals: createHospitalsSource(),
    municipalities: createMunicipalitiesSource(),
    'election-districts': createElectionDistrictsSource(),
    'protected-nature': createProtectedNatureSource(),
    'population-grid': createPopulationGridSource(),
    'heritage-remains': createHeritageRemainsSource(),
    'speed-cameras': createSpeedCamerasSource(),
    'river-flow': createRiverFlowSource(),
    'gamma-radiation': createGammaRadiationSource(),
    'road-ferries': createRoadFerriesSource(),
    'road-queues': createRoadQueuesSource(),
    'frost-depth': createFrostDepthSource(),
    'rest-areas': createRestAreasSource(),
    'outdoor-trails': createOutdoorTrailsSource(),
    aurora: createAuroraSource(),
    'smhi-weather': createSmhiWeatherSource(),
  };
}

import { createApplicationControls } from '../app/controls.js';
import { applicationServices } from '../services/application.js';
import { getStandaloneCatalog } from './catalog.js';
// Swedish fork: the driver's view on buses, trams and trains.
import { createCockpitRides } from './cockpitRides.js';
// Swedish fork: flight numbers in the search box.
import { createFlightNumberLookup } from './flightNumbers.js';
// Swedish fork: an airline's flights alone on the map, from the search box.
import { createAirlineRows } from './airlineRows.js';
// Swedish fork: a pin on the house address picked in the search box.
import { createAddressPin } from './addressPin.js';
import { requestWorldFocus } from '../worldFocus.js';
export function createStandaloneControls(options) {
  const catalog = options?.catalog ?? getStandaloneCatalog();
  const given = options?.services?.cockpitSubjects;
  // Swedish fork: inert until a place is picked; the ground under it from the
  // terrain service, the pin's own request for its cell made through the
  // ground floor when the service lacks it (addressPin.js).
  const surface = options?.scene?.operations?.surface;
  const addressPin = createAddressPin({
    viewer: options?.scene?.viewer,
    terrain: surface?.terrain ?? null,
    ground: surface?.groundFloor ?? null,
  });
  const controls = createApplicationControls({
    catalog,
    // Swedish fork: no startView here, so the camera starts and the title's
    // logo returns to Västerås (SWEDISH_START_VIEW in app/controls.js), not
    // to the visitor's country (homeCountryView).
    spotWeatherService: applicationServices.weather,
    // Swedish fork: an IATA flight number typed in the search box (SK1415)
    // finds the aircraft loaded in the catalog's Flights layer under its
    // airline's callsign (SAS1415), from the loaded records only
    // (flightNumbers.js); a line that is also the hex code of an aircraft in
    // any of the three aircraft layers is left to that aircraft. A caller's
    // own entityLookup wins.
    entityLookup: createFlightNumberLookup({
      flights: () => catalog?.get?.('flights'),
      military: () => catalog?.get?.('military'),
      localAdsb: () => catalog?.get?.('local-adsb'),
    }),
    // Swedish fork: a line naming an airline ("SAS", "Norwegian", "SK")
    // offers a row that shows only its aircraft on the catalog's Live Flights
    // layer, or every airline again (airlineRows.js). A caller's own hostRows
    // wins.
    hostRows: createAirlineRows({ flights: () => catalog?.get?.('flights') }),
    // Swedish fork: a picked house address, shop or typed spot gets a pin
    // until the next place pick (addressPin.js). A caller's own placePicks
    // wins.
    placePicks: addressPin,
    ...options,
    // Swedish fork: the Cockpit also rides the bus, tram or train selected
    // on the map (cockpitRides.js), after any subjects a caller gives.
    services: {
      ...options?.services,
      cockpitSubjects: [
        ...(Array.isArray(given) ? given : []),
        ...createCockpitRides({
          rail: catalog?.get?.('rail'),
          transit: catalog?.get?.('transit'),
          requestWorldFocus,
        }),
      ],
    },
  });
  // Swedish fork: registered last, so the pin goes before the shell it
  // draws into is disposed.
  options?.defer?.(() => addressPin.destroy());
  return controls;
}

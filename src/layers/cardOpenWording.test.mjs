// A Swedish card that opens its source's page says where it opens, in words
// that fit a tap as well as a click ("Open at SMHI ↗"), never "click card to
// open", in every language: on a phone there is no click.
import assert from 'node:assert/strict';
import test from 'node:test';
import { getLocale, setLocale, t } from '../i18n/index.js';
import { buildStoreCard } from './companyStores/cards.js';
import { describeEarthquake } from './earthquakes/model.js';
import {
  buildBuildingCard,
  buildRemainCard,
  buildWorldSiteCard,
} from './heritageRemains/cards.js';
import { buildPoliceCard } from './policeEvents/cards.js';
import { buildPoliceStationCard } from './policeStations/cards.js';
import { buildIncidentCard } from './roadConditions/cards.js';
import { buildCrisisCard, buildWarningCard } from './smhiWarnings/cards.js';
import { buildSrCard } from './srTraffic/cards.js';

const NOW = Date.parse('2026-11-04T17:00:00Z');

/** Each card with a page to open, and the line that says where it opens. */
const CARDS = [
  {
    // The original's card, which the Swedish fork also draws EMSC's quakes on.
    name: 'earthquake',
    open: 'Open the source ↗',
    sv: 'Öppna källan ↗',
    build: (linkable) =>
      describeEarthquake(
        {
          usgsId: 'us7000abcd',
          mag: 2.5,
          depthKm: 10,
          place: 'Exempel',
          time: NOW,
          source: 'EMSC',
        },
        { t, canOpen: linkable },
      ),
  },
  {
    name: 'store',
    open: 'Open the store’s web page ↗',
    sv: 'Öppna butikens webbsida ↗',
    build: (linkable) =>
      buildStoreCard(
        {
          id: 'n1',
          company: 'ica',
          brand: 'ICA Nära',
          name: 'ICA Nära Exempel',
          point: [18.06, 59.33],
          address: 'Storgatan 1',
          hours: null,
          website: 'https://www.ica.se/butiker/1/',
        },
        {},
        { linkable },
      ),
  },
  {
    name: 'heritage remain',
    open: 'Open at RAÄ ↗',
    sv: 'Öppna hos RAÄ ↗',
    build: (linkable) =>
      buildRemainCard(
        {
          id: 'r1',
          type: 'Gravfält',
          name: null,
          number: 'L1:1',
          raa: null,
          municipality: 'Västerås',
          assessment: 'fl',
          confirmed: true,
        },
        { linkable },
      ),
  },
  {
    name: 'protected building',
    open: 'Open at RAÄ ↗',
    sv: 'Öppna hos RAÄ ↗',
    build: (linkable) =>
      buildBuildingCard(
        {
          id: 'b1',
          name: 'Exempelkyrkan',
          protection: 'kbm',
          decided: 1999,
          built: null,
          purpose: 'Kyrka',
          municipality: 'Västerås',
        },
        { linkable },
      ),
  },
  {
    name: 'World Heritage site',
    open: 'Open at UNESCO ↗',
    sv: 'Öppna hos UNESCO ↗',
    build: (linkable) =>
      buildWorldSiteCard(
        {
          id: 'se-1',
          nameEn: 'Engelsberg Ironworks',
          nameSv: 'Engelsbergs bruk',
          inscribed: 1993,
          schematic: false,
        },
        { linkable },
      ),
  },
  {
    name: 'police notice',
    open: 'Open at polisen.se ↗',
    sv: 'Öppna på polisen.se ↗',
    build: (linkable) =>
      buildPoliceCard(
        {
          id: '1',
          time: NOW,
          type: 'Trafikolycka',
          category: 'traffic',
          summary: null,
          place: 'Göteborg',
          county: 'Västra Götalands län',
          precision: 'municipality',
          link: 'https://polisen.se/aktuellt/handelser/1',
        },
        { linkable },
      ),
  },
  {
    name: 'police station',
    open: 'Opening hours on polisen.se ↗',
    sv: 'Öppettider på polisen.se ↗',
    build: (linkable) =>
      buildPoliceStationCard(
        {
          id: '1',
          name: 'Exempelstaden',
          address: 'Polisgatan 1',
          services: ['report'],
          url: 'https://polisen.se/om-polisen/kontakt/polisstationer/1/',
        },
        { linkable },
      ),
  },
  {
    name: 'road incident',
    open: 'Open at Trafikverket ↗',
    sv: 'Öppna hos Trafikverket ↗',
    build: (linkable) =>
      buildIncidentCard(
        {
          id: 'i1',
          type: 'Vägarbete',
          code: null,
          header: null,
          message: null,
          road: 'E4',
          location: null,
          severityText: null,
          restriction: null,
          start: null,
          end: null,
          link: 'https://www.trafikverket.se/trafikinformation/',
        },
        { linkable },
      ),
  },
  {
    name: 'SMHI warning',
    open: 'Open at SMHI ↗',
    sv: 'Öppna hos SMHI ↗',
    build: (linkable) =>
      buildWarningCard(
        {
          id: '1:1',
          level: 'YELLOW',
          event: { sv: 'Vind', en: 'Wind' },
          description: null,
          area: { sv: 'Fjälltrakterna', en: 'The mountain regions' },
          counties: [],
          start: NOW,
          end: null,
          published: null,
          texts: [],
        },
        { linkable },
      ),
  },
  {
    name: 'crisis message',
    open: 'Open at krisinformation.se ↗',
    sv: 'Öppna på krisinformation.se ↗',
    build: (linkable) =>
      buildCrisisCard(
        {
          id: 'v',
          kind: 'news',
          headline: 'Exempel',
          scope: 'country',
          place: 'Sverige',
          preamble: null,
          published: NOW,
          sender: 'MCF',
          link: 'https://www.krisinformation.se/nyheter/v',
        },
        { linkable },
      ),
  },
  {
    name: 'SR traffic report',
    open: 'Open at sverigesradio.se ↗',
    sv: 'Öppna på sverigesradio.se ↗',
    build: (linkable) =>
      buildSrCard(
        {
          id: '1',
          kind: 'Olycka',
          title: 'E4 Exempel',
          location: 'E4',
          description: 'En olycka.',
          priority: 3,
          created: NOW,
        },
        { linkable },
      ),
  },
];

test('a card with a page says where it opens, not to click it', () => {
  for (const { name, open, build } of CARDS) {
    const linked = build(true);
    assert.ok(linked.details.includes(open), `${name}: ${linked.details}`);
    assert.ok(
      !linked.details.some((line) => /click/i.test(line)),
      `${name}: ${linked.details}`,
    );
    // Without a page to open, no line says there is one.
    assert.ok(!build(false).details.includes(open), name);
  }
});

test('where a card opens is said in the reader’s language', (t) => {
  const was = getLocale();
  t.after(() => setLocale(was));
  setLocale('sv');
  for (const { name, sv, build } of CARDS) {
    const linked = build(true);
    assert.ok(linked.details.includes(sv), `${name}: ${linked.details}`);
    assert.ok(
      !linked.details.some((line) => /klick/i.test(line)),
      `${name}: ${linked.details}`,
    );
  }
});

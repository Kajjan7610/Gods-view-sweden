import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AIRLINE_DESIGNATORS,
  AIRLINES,
  airlineByDesignators,
  airlineInLine,
  callsignOfAirline,
} from './airlines.js';

test('every IATA code belongs to exactly one airline, frozen through', () => {
  assert.equal(Object.keys(AIRLINE_DESIGNATORS).length, 69);
  const owners = new Map();
  for (const airline of AIRLINES) {
    assert.ok(Object.isFrozen(airline), airline.name);
    assert.ok(airline.designators.length > 0, airline.name);
    for (const name of airline.names)
      assert.equal(name, name.toLowerCase(), `${airline.name}: ${name}`);
    for (const code of airline.iata) {
      assert.ok(Object.hasOwn(AIRLINE_DESIGNATORS, code), code);
      assert.ok(!owners.has(code), `${code} twice`);
      owners.set(code, airline.name);
    }
  }
  assert.deepEqual(
    [...owners.keys()].sort(),
    Object.keys(AIRLINE_DESIGNATORS).sort(),
  );
});

test("an airline's designators gather every code it flies", () => {
  const byName = (name) => AIRLINES.find((airline) => airline.name === name);
  assert.deepEqual(byName('SAS').designators, ['SAS', 'SZS', 'SVS']);
  assert.deepEqual(byName('Norwegian').designators, ['NOZ', 'NSZ']);
  assert.deepEqual(byName('easyJet').designators, ['EZY', 'EJU', 'EZS']);
  assert.deepEqual(byName('Wizz Air').designators, ['WZZ', 'WMT', 'WUK']);
});

test('a line names an airline by name, IATA code or ICAO designator', () => {
  const named = (line) => airlineInLine(line)?.airline.name ?? null;
  for (const [line, name] of [
    ['SAS', 'SAS'],
    ['sas', 'SAS'],
    ['SK', 'SAS'],
    ['SZS', 'SAS'],
    ['Scandinavian Airlines', 'SAS'],
    ['  norwegian  ', 'Norwegian'],
    ['D8', 'Norwegian'],
    ['NOZ', 'Norwegian'],
    ['Ryanair', 'Ryanair'],
    ['RYR', 'Ryanair'],
    ['easyJet', 'easyJet'],
    ['Wizz', 'Wizz Air'],
    ['SAS-flyg', 'SAS'],
    ['SAS flyg', 'SAS'],
    ['Norwegian flights', 'Norwegian'],
    ['Widerøe', 'Widerøe'],
    ['wideroe', 'Widerøe'],
    ['TUI fly', 'TUI fly Nordic'],
    ['ＳＡＳ', 'SAS'],
    ['FIN', 'Finnair'],
    ['SAS FLYG', 'SAS'],
  ])
    assert.equal(named(line), name, line);
  // Names in words are a clearer wish than codes that may be words.
  assert.equal(airlineInLine('Norwegian').byName, true);
  assert.equal(airlineInLine('SAS').byName, true);
  assert.equal(airlineInLine('SK').byName, false);
  assert.equal(airlineInLine('FIN').byName, false);
  // A name that is also a place or word names the airline as a code does.
  for (const line of ['Emirates', 'Iberia', 'Condor', 'Edelweiss'])
    assert.equal(airlineInLine(line)?.byName, false, line);
  assert.equal(airlineInLine('SAS-plan')?.airline.name, 'SAS');
  assert.equal(airlineInLine('Norwegian flygplan')?.airline.name, 'Norwegian');
});

test('places, words and other lines name no airline', () => {
  for (const line of [
    '',
    'Västerås',
    'Delta',
    'United',
    'Thai',
    'Hop',
    'hop',
    'fin',
    'ice',
    'en',
    'to',
    'sk',
    'Fin',
    'Swiss',
    'Tui',
    'Austrian',
    'SAS1415',
    'SK 1415',
    'E4',
    'Rv 40',
    'flyg',
    'SAS airlines please',
    'x'.repeat(61),
  ])
    assert.equal(airlineInLine(line), null, line);
});

test("a callsign is the airline's when its designator starts it and a digit follows", () => {
  const sas = ['SAS', 'SZS', 'SVS'];
  for (const callsign of ['SAS1415', 'sas1415 ', 'SZS533', 'SAS51J', 'SVS1'])
    assert.equal(callsignOfAirline(callsign, sas), true, callsign);
  for (const callsign of [
    'SASX1',
    'SAS',
    'NOZ1356',
    'SAS1415ABCD',
    '',
    null,
    'SE-ABC',
  ])
    assert.equal(callsignOfAirline(callsign, sas), false, String(callsign));
  assert.equal(callsignOfAirline('RYR9QV', new Set(['RYR'])), true);
});

test("a filter's designators name their airline", () => {
  assert.equal(airlineByDesignators(['SVS', 'SAS', 'SZS'])?.name, 'SAS');
  assert.equal(airlineByDesignators(['NOZ', 'NSZ'])?.name, 'Norwegian');
  assert.equal(airlineByDesignators(['NOZ']), null);
  assert.equal(airlineByDesignators([]), null);
});

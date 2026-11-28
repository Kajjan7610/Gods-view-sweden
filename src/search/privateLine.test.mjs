import assert from 'node:assert/strict';
import test from 'node:test';
import { mayBePrivateLine } from './privateLine.js';

const held = (line) =>
  assert.equal(mayBePrivateLine(line), true, `held: ${JSON.stringify(line)}`);
const passed = (line) =>
  assert.equal(
    mayBePrivateLine(line),
    false,
    `passed: ${JSON.stringify(line)}`,
  );

test('an e-mail address is held from its "@", full-width too', () => {
  held('kaj@');
  held('kaj@example.se');
  held('Kaj Andersson kaj@example.se');
  held('ｋａｊ＠ｅｘａｍｐｌｅ．ｓｅ');
  // A spaced "@" joins a village to its other name.
  passed('Nanjampeta @ Chandambylu');
});

test('a Swedish personal or coordination number is held from the "-" after its date', () => {
  held('800101-1234');
  held('800101-');
  held('800101-12');
  held('800101+1234');
  held('19800101-1234');
  held('198001011234');
  held('19800101');
  // A coordination number's day is the birth day plus 60.
  held('800161-1234');
  // Six digits alone may be a postcode ("201203" in Shanghai).
  passed('201203');
  // A Brazilian CEP has a hyphen after five digits.
  passed('20031-010');
});

test('nine digits or more joined by spaces or number marks are held', () => {
  held('070-123 45 67');
  held('0701234567');
  held('4111 1111 1111 1111');
  held('SE45 5000 0000 0583 9825 7466');
  held('(08) 123 456 78');
  // Zero-width spaces and other scripts' digits count as what they are.
  held('0701\u200b234567');
  held('٠٧٠١٢٣٤٥٦٧');
  passed('Storgatan 12, 722 15 Västerås');
  passed('Drottninggatan 108 113 60 Stockholm');
  passed('Hauptstraße 12 10115 Berlin');
  passed('Москва, ул. Тверская, д. 13, 125009');
  passed('722 15');
  passed('72215');
});

test('an international phone prefix is held', () => {
  held('+46 70 123');
  held('+4670');
  held('(+46) 70 1');
  held('tel:+46 70');
  passed('UTC+1');
  passed('1+1 Bistro');
});

test('a dash or minus of any kind reads as "-"', () => {
  held('800101\u20131234');
  held('800101\u20101234');
  held('800101\u22121234');
  held('070\u2011123 45 67');
  held('08\u2012123 456 78');
  passed('Stratford\u2010upon\u2010Avon');
  passed('Oslo\u2013Bergen');
});

test("other scripts' digits are read as the digits they are", () => {
  held('٨٠٠١٠١-١٢');
  held('١٩٨٠٠١٠١');
  held('۱۹۸۰۰۱۰۱');
  held('१९८००१०१');
});

test("an address's house number and postcode are no long number", () => {
  passed('Kungsgatan 12-14 111 35 Stockholm');
  passed('Box 7849 103 99 Stockholm');
  passed('Storgatan 12 lgh 1102 722 15 Västerås');
  passed('Kortedalavägen 12-14 415 05 Göteborg');
  passed('Václavské náměstí 846/1 110 00 Praha');
  passed('ul. Długa 12/34 00-238 Warszawa');
  passed('Friedrichstraße 123-125 10117 Berlin');
  passed('Av Paulista 1578 01310-200 São Paulo');
  passed('Ленинский проспект 123 119991 Москва');
  passed('MG Road 123 560001 Bengaluru');
  passed('1600 Pennsylvania Ave NW, Washington, DC 20500-0003');
  // A phone's starts with 0, and a word can say what a number is.
  held('ring 070 123 45 67');
  held('konto 1234 567890');
  held('kort 1234 56789');
  held('12-14 111 35');
  // Until its town is typed, a number after a word may be an account's.
  held('Kungsgatan 12-14 111 35');
  held('Kaj 3300 800101');
  held('SEB 5000 123456');
  held('Swedbank 8327-9 123 45');
  held('Kontonr 6789 123 45 Stockholm');
  held('Amex 3782 822463');
});

test('a word shaped as a key or token is held', () => {
  held('sk-abc123def456');
  held('ghp_ABCDEFGHIJ12');
  held('AIzaSyA1b2C3d4E5f6');
  held('eyJhbGciOiJIUzI1NiJ9');
  held('a1b2c3d4e5f6a7b8c9d0');
  held('nyckel: "a1b2c3d4e5f6a7b8c9d0",');
  passed('Llanfairpwllgwyngyll');
  passed('Stratford-upon-Avon');
  passed('Skolgatan-Norra-12');
});

test('callsigns, flight numbers, registrations and places pass', () => {
  for (const line of [
    'Västerås',
    'BAW15K',
    'SAS123',
    'SE-ABC',
    'N123AB',
    'EC1A 1BB',
    'E4',
    'Route 66',
    'Kungsgatan 44',
    'Göteborg',
    '',
  ])
    passed(line);
  assert.equal(mayBePrivateLine(undefined), false);
});

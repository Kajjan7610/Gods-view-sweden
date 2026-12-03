import assert from 'node:assert/strict';
import test from 'node:test';
import { creditFromMarkup, splitLink } from './creditMarkup.js';

test('text, the first link and the first logo are read from markup', () => {
  assert.deepEqual(
    creditFromMarkup(
      'Map data <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap</a> (<a href="https://opendatacommons.org/">ODbL</a>)',
    ),
    {
      text: 'Map data © OpenStreetMap (ODbL)',
      href: 'https://www.openstreetmap.org/copyright',
      linkText: '© OpenStreetMap',
    },
  );
  assert.deepEqual(
    creditFromMarkup(
      '<a href=\'https://cesium.com/\'><img src="/ion.png" title="Cesium ion"/></a>',
    ),
    { text: 'Cesium ion', href: 'https://cesium.com/', logoUrl: '/ion.png' },
  );
  assert.deepEqual(creditFromMarkup('<img src=x.png alt="Logo">'), {
    text: 'Logo',
    logoUrl: 'x.png',
  });
});

test('character references decode; tags, comments and scripts drop', () => {
  assert.deepEqual(
    creditFromMarkup(
      '  A&nbsp;&amp;&#39;B&#x2014;&unknown; <!-- c --><script>x</script>\n  <b>C</b>',
    ),
    { text: "A &'B—&unknown; C" },
  );
  assert.deepEqual(creditFromMarkup('<a data-href="no" href="yes">x</a>'), {
    text: 'x',
    href: 'yes',
  });
  assert.deepEqual(
    creditFromMarkup(
      '<a title="A > B" href="https://example.com/?q=>">Provider</a>',
    ),
    { text: 'Provider', href: 'https://example.com/?q=>' },
  );
  assert.deepEqual(
    creditFromMarkup(
      '<a href="javascript:alert(1)"><img src="javascript:x" alt="L"></a>',
    ),
    { text: 'L' },
  );
  assert.deepEqual(creditFromMarkup('<img src="data:text/html,x" alt="L">'), {
    text: 'L',
  });
  assert.deepEqual(creditFromMarkup(''), { text: '' });
  assert.deepEqual(creditFromMarkup(undefined), { text: '' });
});

test('a link around some of the words keeps those words as the linked ones', () => {
  const credit = creditFromMarkup(
    'Street Level: imagery © <a href="https://www.mapillary.com" target="_blank" rel="noopener">Mapillary</a> contributors, CC BY-SA 4.0',
  );
  assert.equal(
    credit.text,
    'Street Level: imagery © Mapillary contributors, CC BY-SA 4.0',
  );
  assert.equal(credit.linkText, 'Mapillary');
  assert.deepEqual(splitLink(credit), [
    'Street Level: imagery © ',
    'Mapillary',
    ' contributors, CC BY-SA 4.0',
  ]);
});

// Swedish fork: a no-break space keeps the words either side of it on one
// line on screen (Esri's "Powered by Esri · Source: …", maps/attribution.js).
test('a no-break space is kept, other white space still reads as one space', () => {
  const NO_BREAK = '\u00a0';
  const credit = creditFromMarkup(
    `<a href="https://www.esri.com">Powered by Esri</a>${NO_BREAK}· Source:\n  Esri,\tVantor`,
  );
  assert.deepEqual(credit, {
    text: `Powered by Esri${NO_BREAK}· Source: Esri, Vantor`,
    href: 'https://www.esri.com',
    linkText: 'Powered by Esri',
  });
  assert.deepEqual(splitLink(credit), [
    '',
    'Powered by Esri',
    `${NO_BREAK}· Source: Esri, Vantor`,
  ]);
  // As a number reference too; linked words keep it, so they are still found.
  assert.deepEqual(
    creditFromMarkup(
      '© <a href="https://example.com/">Example&#160;Maps</a>  contributors',
    ),
    {
      text: `© Example${NO_BREAK}Maps contributors`,
      href: 'https://example.com/',
      linkText: `Example${NO_BREAK}Maps`,
    },
  );
});

test('a link around all of the words needs no linked words', () => {
  const credit = creditFromMarkup('<a href="https://example.com/">Example</a>');
  assert.equal(credit.linkText, undefined);
  assert.deepEqual(splitLink(credit), ['', 'Example', '']);
});

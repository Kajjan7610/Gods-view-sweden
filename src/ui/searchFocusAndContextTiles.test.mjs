// Swedish fork: the search field shows the app's keyboard focus ring, and a
// Context tile's name breaks a word only where it hyphenates.
import assert from 'node:assert/strict';
import test from 'node:test';
import { applyDocumentLanguage } from '../i18n/locale.js';
import { readStylesheet } from '../testSupport/readStylesheet.mjs';

const css = readStylesheet(new URL('../../style.css', import.meta.url)).replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

const tidy = (selector) =>
  selector
    .replace(/\s+/g, ' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .trim();

/** Split a selector list on its own commas, not those inside :is() and the like. */
function selectorList(text) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === ',' && depth === 0) {
      parts.push(tidy(current));
      current = '';
    } else current += char;
  }
  parts.push(tidy(current));
  return parts;
}

/** The stylesheet's top-level rules, in order: none inside @media and the like. */
function topLevelRules() {
  const rules = [];
  let depth = 0;
  let start = 0;
  let head = '';
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') {
      if (depth === 0) {
        head = css.slice(start, i);
        start = i + 1;
      }
      depth++;
    } else if (css[i] === '}') {
      depth--;
      if (depth === 0) {
        if (!head.trim().startsWith('@'))
          rules.push([head.trim(), css.slice(start, i)]);
        start = i + 1;
      }
    } else if (css[i] === ';' && depth === 0) start = i + 1;
  }
  return rules;
}
const RULES = topLevelRules();

/** The last value a top-level rule holding exactly `selector` gives `property`. */
function declared(selector, property) {
  const wanted = tidy(selector);
  let found = null;
  for (const [selectors, body] of RULES) {
    if (!selectorList(selectors).includes(wanted)) continue;
    for (const declaration of body.split(';')) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      if (declaration.slice(0, colon).trim() === property)
        found = tidy(declaration.slice(colon + 1));
    }
  }
  return found;
}

test("the search field draws the app's focus ring round the whole field", () => {
  // foundation.css's ring, which the Omnibar takes off its input.
  const field =
    '#gev-omnibar .omnibar-field:has(> #gev-omnibar-input:focus-visible)';
  assert.equal(declared(field, 'outline'), '2px solid var(--text-primary)');
  assert.equal(declared(field, 'outline-offset'), '2px');
});

test("a Context tile's name hyphenates in the page's language instead of splitting a word anywhere", () => {
  const name = "html:not([lang='en']) .view-context__tile-name";
  assert.equal(declared(name, 'hyphens'), 'auto');
  assert.equal(declared(name, 'hyphenate-limit-chars'), '8 4 4');
  // Hyphenation follows <html lang>, which the locale sets.
  const doc = { documentElement: {} };
  applyDocumentLanguage(doc, 'sv');
  assert.equal(doc.documentElement.lang, 'sv');
});

test("on a phone a Context tile's name takes the tile's whole width", () => {
  assert.equal(
    declared('body.mobile-shell .view-context__tile-name', 'flex-wrap'),
    'wrap',
  );
  assert.equal(
    declared(
      'body.mobile-shell .view-context__tile-name > span:last-child',
      'flex',
    ),
    '1 1 100%',
  );
});

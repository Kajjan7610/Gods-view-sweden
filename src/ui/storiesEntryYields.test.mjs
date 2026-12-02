// Swedish fork: on a phone the Stories button and its first-visit note give
// way to the welcome and to an open sheet instead of lying on top of them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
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

const assertHidden = (selector) => {
  assert.equal(declared(selector, 'visibility'), 'hidden', selector);
  assert.equal(declared(selector, 'pointer-events'), 'none', selector);
};

test('on a phone the Stories button gives way to the welcome', () => {
  // `.launcher-shown` is the page-root class while the welcome is on the page.
  assertHidden(
    'body.mobile-shell:is(.launcher-shown *, #first-run-launcher) #gev-stories .gs-entry',
  );
  // Its note already does, at every width (first-run.css).
  assertHidden(
    'body:is(.launcher-shown *, #first-run-launcher) #gev-stories #hPop',
  );
});

test("on a phone the Stories note lies under a town's arrival card", () => {
  // Level with the card: the card comes later in the page (placed at the end
  // of body from the Context view; the Stories host is in index.html), so it
  // draws over the note, its close button and name included.
  const note = declared('body.mobile-shell #gev-stories .gs-pop', 'z-index');
  assert.equal(note, declared('.city-arrival', 'z-index'));
  const page = readFileSync(
    new URL('../../index.html', import.meta.url),
    'utf8',
  );
  const city = readFileSync(
    new URL('./views/panels/CityDossierPanel.vue', import.meta.url),
    'utf8',
  );
  assert.match(page, /<body>[\s\S]*id="gev-stories-host"[\s\S]*<\/body>/);
  assert.match(city, /<Teleport to="body">\s*<Transition name="city-arrival">/);
});

test('on a phone the Stories button, its note and its back-to-story toast give way to an open sheet', () => {
  assertHidden('body.mobile-shell[data-mobile-sheet] #gev-stories .gs-entry');
  assertHidden('body.mobile-shell[data-mobile-sheet] #gev-stories .gs-pop');
  // #hToast, "Back to story".
  assertHidden(
    'body.mobile-shell[data-mobile-sheet] #gev-stories .gs-opened-toast',
  );
});

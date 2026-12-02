// Swedish fork: the attribution line wraps instead of running off the
// screen or under "Sources", and its credits keep their own direction in
// a right-to-left interface.
import assert from 'node:assert/strict';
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

/**
 * The value the application's stylesheet gives `property` on `selector` in
 * the end: the last declaration by a top-level rule whose selector list
 * holds it exactly (later rules of the same selector win). Null when none.
 */
function declared(selector, property) {
  const wanted = tidy(selector);
  let found = null;
  for (const [selectors, body] of RULES) {
    if (!selectors.split(',').map(tidy).includes(wanted)) continue;
    for (const declaration of body.split(';')) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      if (declaration.slice(0, colon).trim() === property)
        found = tidy(declaration.slice(colon + 1));
    }
  }
  return found;
}

test('the line flows as text: it wraps between words, each separator stays with the credit before it, and "Sources" follows the last credit', () => {
  // One run of text, not a row of boxes: "Sources" is in it.
  assert.equal(declared('#gev-credits', 'display'), 'block');
  assert.equal(declared('#gev-credits .gev-credits-line', 'display'), 'inline');
  assert.equal(
    declared('#gev-credits .gev-credits-line', 'white-space'),
    'normal',
  );
  // " · " cannot be broken away from the word before it, so no row holds
  // only a separator.
  assert.equal(
    declared('#gev-credits .gev-credits-sep', 'white-space'),
    'nowrap',
  );
});

test('right to left, each credit takes its direction from its own first letter', () => {
  for (const selector of [
    "html[dir='rtl'] .gev-credit",
    "html[dir='rtl'] #gev-credits .gev-credits-suppliers",
    "html[dir='rtl'] .gev-credits-popover-text",
    "html[dir='rtl'] .gev-credits-active-suppliers",
    "html[dir='rtl'] .gev-credits-list > li",
  ])
    assert.equal(declared(selector, 'unicode-bidi'), 'plaintext', selector);
});

/** `text` with each var() replaced by `vars[name]`, else its fallback. */
function resolveVars(text, vars) {
  let out = '';
  let i = 0;
  for (;;) {
    const at = text.indexOf('var(', i);
    if (at < 0) return out + text.slice(i);
    out += text.slice(i, at);
    let depth = 0;
    let end = at + 3;
    for (; end < text.length; end++) {
      if (text[end] === '(') depth++;
      else if (text[end] === ')' && --depth === 0) break;
    }
    const inner = text.slice(at + 4, end);
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const value = vars[name] ?? (comma < 0 ? null : inner.slice(comma + 1));
    assert.ok(value != null, `${name} is given`);
    out += `(${resolveVars(value, vars)})`;
    i = end + 1;
  }
}

/** A length in px from px, calc(), min(), max() and the var()s in `vars`. */
function pixels(value, vars) {
  const expression = resolveVars(value, vars)
    .replace(/(-?\d*\.?\d+)px/g, '($1)')
    .replace(/\bcalc\(/g, '(')
    .replace(/\bmin\(/g, 'Math.min(')
    .replace(/\bmax\(/g, 'Math.max(');
  assert.match(
    expression,
    /^(?:[\d\s.+\-*/(),]|Math\.min|Math\.max)*$/,
    `only lengths and math in ${value}`,
  );
  return new Function(`return ${expression};`)();
}

/**
 * `value` on a phone (58px tab bar) under a credit line `lineHeight` px
 * tall: one line is about 14px, three about 42px.
 */
function onPhone(value, lineHeight) {
  return pixels(value, {
    '--mobile-tab-space': '58px',
    '--world-timeline-lift': '0px',
    '--credit-line-height': `${lineHeight}px`,
    '--mobile-credit-band': declared(
      'body.mobile-shell',
      '--mobile-credit-band',
    ),
  });
}

test('on a phone the credit band grows with a line wrapped taller than it', () => {
  const band = declared('body.mobile-shell', '--mobile-credit-band');
  assert.ok(band, 'the band is declared');
  assert.equal(onPhone(band, 14), 32, 'one line: the 32px band');
  assert.equal(onPhone(band, 42), 52, 'three lines: 10px above them');
});

test('on a phone the dock, the view switcher and the scrim follow the band', () => {
  const placed = [
    [
      'body.mobile-shell:not(.cockpit-mode):not(.scene-playback-mode):not(.ui-clean-view):not(.recording-mode):where(.has-omnibar.dock-has-voice *)',
      '--omnibar-dock-bottom',
      58 + 32,
    ],
    ['body.mobile-shell:not(.cockpit-mode) #view-switcher', 'bottom', 58 + 96],
    [
      'body.mobile-shell:not([data-mobile-sheet]):not(.mobile-keyboard-open):not(.recording-mode):not(.cockpit-mode):not(.ui-clean-view) #gev-credits::before',
      'height',
      36,
    ],
  ];
  for (const [selector, property, oneLine] of placed) {
    const value = declared(selector, property);
    assert.ok(value, `${selector} has a ${property}`);
    assert.equal(onPhone(value, 14), oneLine, `${property}: as before`);
    assert.equal(onPhone(value, 42), oneLine + 20, `${property}: 20px more`);
  }
});

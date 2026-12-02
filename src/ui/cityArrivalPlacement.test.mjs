// Swedish fork: the city arrival card stays clear of an open left panel
// and of the middle of the map, where the town is; where it cannot, it
// lies above the panel, so its close button and offer stay reachable.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readStylesheet } from '../testSupport/readStylesheet.mjs';

const css = readStylesheet(new URL('../../style.css', import.meta.url)).replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

const tidy = (selector) => selector.replace(/\s+/g, ' ').trim();

/**
 * The rules of `text` in order, each with the @media preludes around it;
 * rules in other at-rules (@keyframes, @supports …) are left out.
 */
function parseRules(text, media = []) {
  const rules = [];
  let depth = 0;
  let start = 0;
  let head = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      if (depth === 0) {
        head = text.slice(start, i).trim();
        start = i + 1;
      }
      depth++;
    } else if (text[i] === '}') {
      depth--;
      if (depth === 0) {
        const body = text.slice(start, i);
        if (head.startsWith('@media'))
          rules.push(...parseRules(body, [...media, head]));
        else if (!head.startsWith('@')) rules.push({ head, body, media });
        start = i + 1;
      }
    } else if (text[i] === ';' && depth === 0) start = i + 1;
  }
  return rules;
}
const RULES = parseRules(css);

/**
 * Whether every @media prelude holds in a window `vw` pixels wide. Only
 * min-width and max-width in px are modelled; a query on anything else
 * (motion, hover, height) is taken not to hold.
 */
function mediaHolds(media, vw) {
  return media.every((prelude) => {
    const features = [...prelude.matchAll(/\(([^()]*)\)/g)].map(([, f]) => f);
    if (/\b(?:not|or|only)\b|,/.test(prelude.replace(/\([^()]*\)/g, '')))
      return false;
    return features.every((feature) => {
      const width = /^\s*(min|max)-width:\s*(\d*\.?\d+)px\s*$/.exec(feature);
      if (!width) return false;
      return width[1] === 'max'
        ? vw <= Number(width[2])
        : vw >= Number(width[2]);
    });
  });
}

/**
 * The value the application's stylesheet gives `property` on `selector` in
 * a window `vw` pixels wide: the last declaration by a rule whose selector
 * list holds it exactly, in a @media that holds. Null when none does.
 */
function declared(selector, property, vw = 1280) {
  const wanted = tidy(selector);
  let found = null;
  for (const { head, body, media } of RULES) {
    if (!head.split(',').map(tidy).includes(wanted)) continue;
    if (!mediaHolds(media, vw)) continue;
    for (const declaration of body.split(';')) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      if (declaration.slice(0, colon).trim() === property)
        found = declaration.slice(colon + 1).trim();
    }
  }
  return found;
}

/** A custom property's value on the page root (`:root`). */
const rootVariable = (name) => declared(':root', name);

/** `text` with each var() replaced by `lookup(name)`, else its fallback. */
function resolveVars(text, lookup) {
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
    const value = lookup(name) ?? (comma < 0 ? null : inner.slice(comma + 1));
    assert.ok(value != null, `${name} is declared`);
    out += `(${resolveVars(value, lookup)})`;
    i = end + 1;
  }
}

/**
 * A length in CSS pixels at a window `vw` pixels wide: px, vw, calc(),
 * min(), max(), clamp() and var() of `own` (the element's own and what it
 * inherits) or of the root's custom properties.
 */
function pixels(value, vw, own = {}) {
  const text = resolveVars(value, (name) => own[name] ?? rootVariable(name));
  const expression = text
    .replace(/(-?\d*\.?\d+)px/g, '($1)')
    .replace(/(-?\d*\.?\d+)vw/g, `($1 * ${vw} / 100)`)
    .replace(/\bcalc\(/g, '(')
    .replace(/\bclamp\(/g, 'clamp(')
    .replace(/\bmin\(/g, 'Math.min(')
    .replace(/\bmax\(/g, 'Math.max(');
  assert.match(
    expression,
    /^(?:[\d\s.+\-*/(),]|Math\.min|Math\.max|clamp)*$/,
    `only lengths and math in ${value}`,
  );
  const clamp = (low, middle, high) => Math.max(low, Math.min(middle, high));
  return new Function('clamp', `return ${expression};`)(clamp);
}

const OPEN = ':root.left-panel-open body:not(.mobile-shell) .city-arrival';

test('the card is placed from the reading side, so right to left it mirrors with the left column', () => {
  assert.equal(declared('.city-arrival', 'left'), null);
  assert.equal(declared('.city-arrival', 'inset-inline-start'), '28px');
  assert.equal(declared('body.mobile-shell .city-arrival', 'left'), null);
  assert.equal(
    declared('body.mobile-shell .city-arrival', 'inset-inline-start'),
    '12px',
  );
  // Its close button sits at its far end, away from the column.
  assert.equal(declared('.city-arrival-close', 'right'), null);
  assert.equal(declared('.city-arrival-close', 'inset-inline-end'), '8px');
});

test('with a left panel open the card clears the panel, or lies above it, and stays off the middle of the map', () => {
  const stackX = pixels(rootVariable('--left-stack-x'), 1280);
  const panelEnd =
    stackX + pixels(rootVariable('--side-panel-min-expanded-width'), 1280);
  const stackEnd =
    stackX + pixels(declared('#left-panel-stack', 'width'), 1280);
  const stackZ = Number(declared('#left-panel-stack', 'z-index'));
  const rightRailZ = Number(declared('#right-context-rail', 'z-index'));
  // The card's text starts this far in (.city-arrival-body's padding).
  const inset = 18;
  // 820: a tablet upright; 960: 1920 at 200 % zoom.
  for (const vw of [820, 960, 1024, 1280, 1366, 1440, 1600, 1920]) {
    const own = {
      '--city-arrival-width': declared(OPEN, '--city-arrival-width', vw),
    };
    assert.ok(own['--city-arrival-width'], `${vw}px: the card is sized`);
    const width = pixels(declared(OPEN, 'width', vw), vw, own);
    const start = pixels(declared(OPEN, 'inset-inline-start', vw), vw, own);
    const z = Number(
      declared(OPEN, 'z-index', vw) ?? declared('.city-arrival', 'z-index'),
    );
    assert.ok(width >= 240, `${vw}px: wide enough to read (${width})`);
    assert.ok(width <= 300, `${vw}px: no wider than the card (${width})`);
    assert.ok(
      start + width <= vw / 2 - 8,
      `${vw}px: ends before the middle (${start + width} of ${vw / 2})`,
    );
    if (z > stackZ) {
      // Above the panel: the rail beside it stays free, and the right
      // column still goes over the card.
      assert.ok(start >= stackX, `${vw}px: clear of the rail (${start})`);
      assert.ok(z < rightRailZ, `${vw}px: under the right column (${z})`);
    } else {
      assert.ok(
        start + inset >= panelEnd,
        `${vw}px: under the column, its text must clear the Data Layers panel (${start} vs ${panelEnd})`,
      );
      if (vw >= 1440)
        assert.ok(
          start >= stackEnd,
          `${vw}px: clear of the widest left panel (${start} vs ${stackEnd})`,
        );
    }
    if (vw <= 1024)
      assert.ok(z > stackZ, `${vw}px: no room beside it, so above it (${z})`);
  }
});

test("the town's name fits a narrowed card", () => {
  const size = declared(`${OPEN} strong`, 'font-size');
  assert.ok(size, 'the open-panel rule sizes the name');
  const own = {
    '--city-arrival-width': declared(OPEN, '--city-arrival-width'),
  };
  // A 12-letter name (ÖRNSKÖLDSVIK) in the mono face: 0.6em a letter and
  // 0.2em spacing, inside the body's 18px padding on each side.
  const width = pixels(declared(OPEN, 'width'), 1280, own);
  const px = pixels(size, 1280, own);
  assert.ok(
    12 * 0.8 * px <= width - 36 + 0.01,
    `${px}px letters in ${width}px`,
  );
});

test('on a phone the card rises with a credit line wrapped taller than its band', () => {
  const band = declared('body.mobile-shell', '--mobile-credit-band');
  assert.ok(band, 'the phone credit band is declared');
  const bottom = declared('body.mobile-shell .city-arrival', 'bottom');
  const at = (lineHeight) =>
    pixels(bottom, 375, {
      '--mobile-tab-space': '58px',
      '--credit-line-height': `${lineHeight}px`,
      '--mobile-credit-band': band,
    });
  assert.equal(at(14), 58 + 90, 'one line: where it always was');
  assert.equal(at(42), 58 + 90 + 20, 'three lines: 20px higher');
});

test("on a narrow screen the airport chips wait while a town's arrival card is up", () => {
  // Centred at the bottom, they lay over the card's foot (its photo credit).
  for (const vw of [375, 820, 1000]) {
    assert.equal(
      declared('.city-arrival ~ .airport-card', 'visibility', vw),
      'hidden',
      `${vw}px`,
    );
    assert.equal(
      declared('.city-arrival ~ .airport-card', 'pointer-events', vw),
      'none',
      `${vw}px`,
    );
  }
  // Wide, they are clear of each other and both show.
  assert.equal(
    declared('.city-arrival ~ .airport-card', 'visibility', 1280),
    null,
  );
  // The card comes before the chips in the page: both are placed at the end
  // of body from the Context view, the town's panel first.
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const context = read('./views/ContextView.vue');
  assert.ok(
    context.indexOf('<CityDossierPanel />') <
      context.indexOf('<AirportBoardPanel />'),
  );
  for (const panel of ['CityDossierPanel', 'AirportBoardPanel'])
    assert.match(read(`./views/panels/${panel}.vue`), /<Teleport to="body">/);
});

test('on a phone the airport chips stand above the search dock', () => {
  const dockHeight = 56;
  for (const raised of ['90px', 'calc(58px + 32px + 40px)']) {
    const own = {
      '--omnibar-dock-raised': raised,
      '--mobile-tab-space': '58px',
      '--mobile-credit-band': '32px',
    };
    const dockTop = pixels(raised, 375) + dockHeight;
    const chip = pixels(
      declared('body.mobile-shell .airport-card', 'bottom', 375),
      375,
      own,
    );
    const routes = pixels(
      declared(
        'body.mobile-shell .airport-card.airport-routes-chip',
        'bottom',
        375,
      ),
      375,
      own,
    );
    assert.ok(
      chip >= dockTop + 8,
      `the chip at ${chip}, the dock to ${dockTop}`,
    );
    assert.ok(routes >= chip + 56, `the routes chip at ${routes} over ${chip}`);
  }
});

test("right to left the offer's arrow points the reading way", () => {
  assert.equal(
    declared("html[dir='rtl'] .city-arrival-offer i", 'transform'),
    'scaleX(-1)',
  );
  assert.equal(
    declared("html[dir='rtl'] .city-arrival-offer:hover i", 'transform'),
    'scaleX(-1) translateX(4px)',
  );
});

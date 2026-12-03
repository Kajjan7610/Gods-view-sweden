import { renderApplicationHtml } from './testSupport/applicationHtml.mjs';
import { readStylesheet } from './testSupport/readStylesheet.mjs';
import { createVisionState } from './ui/cockpitInstrumentState.js';
import { COCKPIT_VISION_MODES } from './cockpitVisionPolicy.js';
import { createBriefState } from './ui/cockpitBriefPages.js';
import { publishBriefView, setBriefAutoRotate } from './ui/cockpitBriefing.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const html = await renderApplicationHtml(
  fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'),
);
const css = readStylesheet(path.join(ROOT, 'style.css'));

test('Cockpit has one reset action beside its bottom exit path', () => {
  // The Swedish fork keeps a map-side entry beside the exit path, shown while
  // an aircraft, vessel or satellite can be entered.
  assert.equal((html.match(/id="cockpit-quick-entry"/g) || []).length, 1);
  // Swedish fork: and no second one under the Intel HUD readout.
  assert.doesNotMatch(html, /id="cockpit-entry-readout"/);
  assert.doesNotMatch(html, /id="cockpit-exit"/);
  // The exit button's attributes, in whatever order the button renders them.
  const exit = html.match(
    /<button\b(?=[^>]*\sid="map-view-switch")([^>]*)>([\s\S]*?)<\/button>/,
  );
  assert.ok(exit, 'Cockpit exit is missing');
  assert.match(exit[1], /\saria-label="Exit cockpit view"/);
  assert.match(exit[1], /\saria-keyshortcuts="Escape"/);
  assert.match(exit[2], /close_fullscreen[\s\S]*?EXIT COCKPIT/);
  const topCenterActions = html.match(
    /<nav id="top-center-actions"[\s\S]*?<\/nav>/,
  );
  assert.ok(topCenterActions, 'Top-center globe actions are missing');
  assert.match(
    topCenterActions[0],
    /id="clear-selected-layers"[\s\S]*?id="share-btn"[\s\S]*?id="tilt-map-view"[\s\S]*?id="north-up-view"[\s\S]*?id="reset-globe-view"/,
  );
  assert.equal(
    (html.match(/id="clear-selected-layers"/g) || []).length,
    1,
    'Clear Layers must have one DOM owner',
  );
  assert.equal(
    (html.match(/id="reset-globe-view"/g) || []).length,
    1,
    'Reset Globe must have one DOM owner',
  );
  assert.equal(
    (html.match(/id="cockpit-reset-globe"/g) || []).length,
    1,
    'Cockpit Reset must have one DOM owner',
  );
  const viewSwitcher = html.match(/<nav id="view-switcher"[\s\S]*?<\/nav>/);
  assert.ok(viewSwitcher, 'View switcher is missing');
  assert.doesNotMatch(
    viewSwitcher[0],
    /id="reset-globe-view"/,
    'map-only reset must stay outside Cockpit',
  );
  // Swedish fork: the quick entry's attributes, in whatever order the button
  // renders them; it sits before Cockpit Reset.
  const quickEntry = viewSwitcher[0].match(
    /<button\b(?=[^>]*\sid="cockpit-quick-entry")([^>]*)>([\s\S]*?)<\/button>/,
  );
  assert.ok(
    quickEntry,
    'Cockpit quick entry is missing from the view switcher',
  );
  assert.match(quickEntry[1], /\saria-keyshortcuts="C"/);
  assert.match(quickEntry[1], /\stitle="Enter cockpit view"/);
  assert.match(quickEntry[1], /\shidden(?=[\s>=]|$)/);
  assert.match(quickEntry[2], /flight[\s\S]*?COCKPIT/);
  assert.ok(
    viewSwitcher[0].indexOf('id="cockpit-reset-globe"') > quickEntry.index,
    'the quick entry must sit before Cockpit Reset',
  );
  // The reset button's attributes, in whatever order the button renders them.
  const reset = viewSwitcher[0].match(
    /<button\b(?=[^>]*\sid="cockpit-reset-globe")([^>]*)>([\s\S]*?)<\/button>/,
  );
  assert.ok(reset, 'Cockpit Reset is missing from the view switcher');
  assert.match(reset[1], /\stype="button"/);
  assert.match(reset[1], /\saria-label="Reset cockpit to full globe view"/);
  assert.match(reset[1], /\shidden(?=[\s>=]|$)/);
  assert.match(reset[2], /public[\s\S]*?RESET/);
  assert.ok(
    viewSwitcher[0].indexOf('id="map-view-switch"') > reset.index,
    'Cockpit Reset must sit before the exit button',
  );
});

test('Cockpit heading tape leaves the bottom exit row unobstructed', () => {
  const compass = html.match(
    /<div class="cockpit-compass"[\s\S]*?<div class="cockpit-position-readout">/,
  );
  assert.ok(compass, 'Cockpit compass markup is missing');
  assert.match(compass[0], /id="cockpit-speed-value"/);
  assert.match(compass[0], /id="cockpit-heading-value"/);
  assert.match(compass[0], /id="cockpit-altitude-value"/);
  assert.match(compass[0], /id="cockpit-compass-tape"/);
  assert.doesNotMatch(html, /cockpit-compass-label|>TRACK<\/span>/);
});

test('Cockpit vision cycle exposes every map preset exactly once', () => {
  assert.deepEqual(
    COCKPIT_VISION_MODES.map((mode) => createVisionState(mode).label),
    ['NORMAL', 'CRT', 'NVG', 'FLIR', 'ANIME', 'NOIR'],
  );
  assert.match(html, /id="cockpit-vision-current-label"[^>]*>NORMAL<\/strong>/);
});

test('Cockpit owns a focused shared Display portal and compact Radio controls', () => {
  assert.match(
    html,
    /id="cockpit-display-toggle-btn"[^>]*aria-controls="cockpit-display-panel"/,
  );
  assert.match(html, /id="cockpit-display-toggle-btn"[^>]*>◀<\/button>/);
  assert.match(
    html,
    /data-cockpit-launcher="display"[\s\S]*?id="cockpit-display-toggle-btn"/,
  );
  assert.match(html, /data-cockpit-display-slot="hud"/);
  assert.match(
    html,
    /data-cockpit-display-slot="detection"[\s\S]*?data-cockpit-display-slot="parameters"[\s\S]*?data-cockpit-display-slot="models3d"/,
  );
  assert.doesNotMatch(html, /data-cockpit-display-slot="presets"/);
  assert.match(
    html,
    /<button\b(?=[^>]*\bid="clear-selected-layers")[^>]*aria-label="Clear selected data layers"/,
  );
  assert.match(
    html,
    /<button\b(?=[^>]*\bid="reset-globe-view")[^>]*aria-label="Reset to full globe view"/,
  );
  assert.equal(
    (html.match(/id="hud-toggle"/g) || []).length,
    1,
    'HUD control must have one stateful DOM owner',
  );
  assert.equal(
    (html.match(/id="detection-toggle"/g) || []).length,
    1,
    'Detection control must have one stateful DOM owner',
  );
  assert.equal(
    (html.match(/id="models3d-toggle"/g) || []).length,
    1,
    '3D control must have one stateful DOM owner',
  );
  assert.doesNotMatch(html, /id="cockpit-(?:hud|detection|models3d)-toggle"/);
  assert.match(
    html,
    /id="cockpit-radio-toggle-btn"[^>]*aria-controls="cockpit-radio-panel"/,
  );
  assert.match(html, /id="cockpit-radio-toggle-btn"[^>]*>◀<\/button>/);
  assert.match(
    html,
    /data-cockpit-launcher="radio"[\s\S]*?id="cockpit-radio-toggle-btn"/,
  );
  const cockpitRadio = html.match(
    /id="cockpit-radio-panel"[\s\S]*?<\/div>\s*<\/div>\s*<div class="cockpit-utility-rail/,
  );
  assert.ok(cockpitRadio, 'Cockpit compact Radio controls are missing');
  assert.doesNotMatch(cockpitRadio[0], /radio-filter|radio-tuner/);
  assert.doesNotMatch(
    html,
    /id="stack-panel"/,
    'the retired Map Stack panel must not remain in Cockpit layout',
  );
});

test('Visual orders Parameters below Detection, 3D below them, and Clean UI above the Effects', () => {
  const display = html.match(/id="pp-toggles"[\s\S]*?id="clean-view-exit"/);
  assert.ok(display, 'Display markup is missing');
  assert.match(
    display[0],
    /id="detection-toggle"[\s\S]*?id="param-slider-panel"[\s\S]*?id="models3d-toggle"[\s\S]*?id="scope-toggle"[\s\S]*?id="clean-view-toggle"[\s\S]*?class="pp-section-heading">Effects<[\s\S]*?id="celestial-toggle"/,
  );
  assert.equal(
    (html.match(/id="param-slider-panel"/g) || []).length,
    1,
    'Parameters must have one DOM owner',
  );
  // The markup places Parameters below Detection; nothing re-homes it.
  assert.match(
    html,
    /id="detection-toggle"[\s\S]*?id="param-slider-panel"[\s\S]*?id="models3d-toggle"/,
  );
});

test('Cockpit Display portals shared HUD, Detection, Parameters, and 3D controls', () => {
  assert.equal((html.match(/class="visual-presets"/g) || []).length, 1);
  assert.equal((html.match(/id="param-slider-panel"/g) || []).length, 1);
  assert.match(
    html,
    /data-cockpit-display-slot="detection"[\s\S]*?data-cockpit-display-slot="parameters"[\s\S]*?data-cockpit-display-slot="models3d"/,
  );
});

// Swedish fork: the map's Cockpit entry shows the view switcher outside
// Cockpit. Up to 767.98px the corner buttons stand in a column at the bottom
// right (bottom left, right to left), as tall as the buttons it shows (the
// Power Up chip comes and goes), so in the desktop shell the switcher stands
// beside it, level with its bottom; and the right panel column stops above
// the switcher.
test('the view switcher stands beside the corner column, and the right column stops above it', () => {
  const rem = 16;
  const read = (file) =>
    fs.readFileSync(path.join(ROOT, 'src/ui/styles', file), 'utf8');
  const picker = read('locale-picker.css');
  // The column: its inline offset and bottom, and the width the desktop shell
  // sets, all from locale-picker.css.
  const declared = picker.match(/--corner-column-width: ([\d.]+)rem;/g) ?? [];
  assert.equal(declared.length, 1, 'the column width is declared once');
  const width = Number(declared[0].match(/([\d.]+)rem/)[1]) * rem;
  const columnBlock = picker.match(
    /@media \(max-width: (767\.98)px\) \{([\s\S]*?)\n\}/,
  );
  assert.ok(columnBlock, 'the corner column breakpoint is missing');
  const column = columnBlock[2].match(
    /\n {2}#corner-actions \{\s*inset-inline-end: (\d+)px;\s*inset-block-end: max\((\d+)px, env\(safe-area-inset-bottom\)\);\s*flex-direction: column;\s*\}/,
  );
  assert.ok(column, 'the corner column is missing');
  const offset = Number(column[1]);
  const bottom = Number(column[2]);
  assert.match(
    columnBlock[2],
    /body:not\(\.mobile-shell\) #corner-actions \{\s*inline-size: var\(--corner-column-width\);\s*\}/,
  );
  // That width holds the column's widest buttons, 3D and the text size, as
  // their own rules size them (sverige-legibility.css); the mono face is
  // JetBrains Mono, whose glyphs advance 0.6em.
  const legibility = read('sverige-legibility.css');
  const value = (pattern) => Number(legibility.match(pattern)[1]);
  const padX = value(
    /#text-size-button,\s*#globe-saver-button \{[^}]*?padding: [\d.]+rem ([\d.]+)rem;/,
  );
  const gap = value(
    /#text-size-button,\s*#globe-saver-button \{[^}]*?gap: ([\d.]+)rem;/,
  );
  const icon = value(
    /#globe-saver-button \.material-symbols-outlined \{[^}]*?font-size: ([\d.]+)rem;/,
  );
  const label = value(/\.globe-saver-label \{[^}]*?font-size: ([\d.]+)rem;/);
  const tracking = value(
    /\.globe-saver-label \{[^}]*?letter-spacing: ([\d.]+)em;/,
  );
  const glyph = value(/\.text-size-glyph \{[^}]*?font-size: ([\d.]+)rem;/);
  const small = value(/\.text-size-glyph small \{[^}]*?font-size: ([\d.]+)rem;/);
  const bars = 3 * value(/\.text-size-level i \{[^}]*?width: (\d+)px;/);
  const barGaps = 2 * value(/\.text-size-level \{[^}]*?gap: (\d+)px;/);
  const border = 2;
  const threeD =
    (2 * padX + icon + gap + 2 * (0.6 + tracking) * label) * rem + border;
  const textSize =
    (2 * padX + 0.6 * glyph + 0.6 * small + gap) * rem +
    bars +
    barGaps +
    border;
  for (const [name, need] of [
    ['3D', threeD],
    ['text size', textSize],
  ])
    assert.ok(need <= width, `${name} needs ${need}px of the ${width}px column`);
  // The switcher: beside the column at the same breakpoint, level with its
  // bottom, in the desktop shell only, outside Cockpit.
  const beside = css.match(
    /@media \(max-width: (767\.98)px\) \{\s*body:not\(\.mobile-shell\):not\(\.cockpit-mode\) #view-switcher \{\s*inset-inline: auto calc\((\d+)px \+ var\(--corner-column-width\) \+ ([\d.]+)rem\);\s*bottom: calc\(\s*max\((\d+)px, env\(safe-area-inset-bottom\)\) \+ var\(--world-timeline-lift, 0px\)\s*\);\s*\}\s*\}/,
  );
  assert.ok(beside, 'the switcher beside the corner column is missing');
  assert.equal(beside[1], columnBlock[1], 'the column’s breakpoint');
  assert.equal(Number(beside[2]), offset, 'the column’s inline offset');
  assert.ok(Number(beside[3]) * rem >= 8, 'at least 8px from the column');
  assert.equal(Number(beside[4]), bottom, 'level with the column’s bottom');
  // So its end edge stands this far in from the screen's: the column's
  // offset, its width and the gap.
  assert.equal(offset + width + Number(beside[3]) * rem, 10 + 56 + 8);
  // Cockpit and the phone shell keep their own places.
  const narrow = css.match(
    /@media \(max-width: 760px\) \{([\s\S]*?)\n\}\n\n@media \(prefers-reduced-motion/,
  );
  assert.ok(narrow, 'the 760px rules are missing');
  assert.match(
    narrow[1],
    /body\.cockpit-mode #view-switcher \{[\s\S]*?bottom:\s*max\(76px, env\(safe-area-inset-bottom\)\);/,
  );
  assert.match(
    fs.readFileSync(path.join(ROOT, 'src/ui/styles/mobile-shell.css'), 'utf8'),
    // Upstream's phone dock (one row above the tab bar) sets the height, and
    // since 2026-11-28 the credit line under the search field (96 px).
    /body\.mobile-shell:not\(\.cockpit-mode\) #view-switcher \{\s*right: 12px;\s*bottom: calc\(\s*var\(--mobile-tab-space\) \+ 96px \+ var\(--world-timeline-lift, 0px\)\s*\);\s*\}/,
  );
  // The right panel column stops above it.
  const layout = fs.readFileSync(
    new URL('./ui/panelLayoutController.js', import.meta.url),
    'utf8',
  );
  const right = layout.match(
    /const RIGHT_STACK_OBSTACLE_SELECTOR = \[([\s\S]*?)\]\.join/,
  );
  assert.ok(right, 'the right column obstacles are missing');
  assert.match(right[1], /'#view-switcher'/);
});

test('cockpit route direction uses self-contained vector artwork, not a font ligature', () => {
  const match = html.match(/<div id="cockpit-route-direction"[\s\S]*?<\/div>/);
  assert.ok(match, 'cockpit route-direction markup is missing');
  assert.match(match[0], /<svg class="cockpit-route-chevron"/);
  assert.match(match[0], /<path d="[^"]+"/);
  assert.doesNotMatch(match[0], />navigation</);
  assert.doesNotMatch(match[0], /material-icons-round/);
});

test('cockpit weather control is off before JavaScript restores an explicit opt-in', () => {
  const match = html.match(
    /<button[^>]*\sid="cockpit-weather-toggle"[\s\S]*?<\/button>/,
  );
  assert.ok(match, 'cockpit weather toggle markup is missing');
  assert.match(match[0], /aria-label="Enable cockpit weather effects"/);
  assert.match(match[0], /aria-pressed="false"/);
  assert.match(match[0], /id="cockpit-weather-state">OFF</);
});

test('cockpit summary presents the focused item as Contact', () => {
  const match = html.match(/<aside id="cockpit-context"[\s\S]*?<\/aside>/);
  assert.ok(match, 'cockpit Contact summary is missing');
  assert.match(match[0], /aria-label="Contact cockpit summary"/);
  assert.match(
    match[0],
    /class="cockpit-card-kicker cockpit-context-kicker">CONTACT</,
  );
  assert.match(match[0], /aria-label="Contact navigation"/);
  assert.match(
    match[0],
    /aria-label="Previous — prior visited contact in the 250 km window"/,
  );
  assert.match(
    match[0],
    /aria-label="Next — nearest unvisited contact in the 250 km window"/,
  );
  assert.match(match[0], /aria-label="Collapse Contact panel"/);
  assert.doesNotMatch(match[0], />GLOBAL CONTEXT</);
});

test('Cockpit Contact navigation omits the redundant Focus camera action', () => {
  assert.match(html, /id="cockpit-context-previous"/);
  assert.match(html, /id="cockpit-context-next"/);
  assert.doesNotMatch(html, /id="cockpit-context-focus"/);
});

test('Global Context has no Contacts control, and Space Missions no panel of its own', () => {
  assert.match(html, /id="global-context-panel"/);
  assert.doesNotMatch(html, /id="global-context-flights-btn"/);
  assert.doesNotMatch(html, /id="global-context-missions-btn"/);
  // Space Missions' list is a tab in Context.
  assert.doesNotMatch(html, /id="space-missions-panel"/);
});

test('cockpit briefing cycle control keeps its state as the accessible name', () => {
  const match = html.match(
    /<button[^>]*\sid="cockpit-brief-auto"[\s\S]*?<\/button>/,
  );
  assert.ok(match, 'cockpit briefing cycle toggle is missing');
  assert.match(match[0], /aria-label="CYCLE OFF"/);
  assert.match(match[0], /aria-pressed="false"/);
  assert.match(match[0], />CYCLE OFF<\/button>/);
  assert.match(
    match[0],
    /title="Cycle briefing pages automatically every 9 seconds \(Signals → News → Local\)\./,
  );

  // The presented label is the state; the help is only the tooltip.
  const views = [];
  const owner = {
    brief: createBriefState(),
    publishBrief: (view) => views.push(view),
    publishBriefView,
    startBriefRotation() {},
    stopBriefRotation() {},
  };
  setBriefAutoRotate.call(owner, true);
  assert.equal(views.at(-1).autoLabel, 'CYCLE ON');
  assert.equal(views.at(-1).autoRotate, true);
  assert.match(views.at(-1).autoHelp, /^Stop automatic page cycling\./);
  setBriefAutoRotate.call(owner, false);
  assert.equal(views.at(-1).autoLabel, 'CYCLE OFF');
  assert.match(views.at(-1).autoHelp, /^Cycle briefing pages automatically/);
});

test('Contact folded for one Cockpit left panel comes back only once neither is open', async () => {
  const { PanelChrome } = await import('./ui/panelChrome.js');
  const previous = globalThis.document;
  const panels = {};
  globalThis.document = { getElementById: (id) => panels[id] ?? null };
  const panel = (...classes) => ({
    classList: { contains: (name) => classes.includes(name) },
  });
  try {
    const otherOpen = (id) =>
      PanelChrome.prototype._otherCockpitLeftPanelOpen(id);
    panels['data-panel'] = panel('collapsed');
    assert.equal(
      otherOpen('utilities-panel'),
      false,
      'Data Layers closed: restore',
    );
    panels['data-panel'] = panel('collapsed', 'layout-auto-collapsed');
    assert.equal(
      otherOpen('utilities-panel'),
      true,
      'Data Layers comes back: keep Contact folded',
    );
    panels['data-panel'] = panel();
    assert.equal(
      otherOpen('utilities-panel'),
      true,
      'Data Layers open: keep it folded',
    );
  } finally {
    globalThis.document = previous;
  }
});

test('Cockpit hides the whole bottom-right corner row and the Stories entry', () => {
  // Power up, the language picker and the Stories button go together, as
  // the top row and the dock do; none is left half shown or pushed off screen.
  assert.match(
    css,
    /body\.cockpit-mode #corner-actions,[^{]*\{\s*display: none;\s*\}/,
  );
  assert.match(
    css,
    /body\.cockpit-mode #gev-stories \.gs-entry,\s*body\.cockpit-mode #gev-stories \.gs-pop\s*\{\s*display: none;\s*\}/,
  );
  assert.match(css, /body\.cockpit-mode #key-setup-chip,/);
  assert.doesNotMatch(
    css,
    /body\.cockpit-mode[^{,]*(?:#corner-actions|\.locale-picker|\.gs-entry)[^{,]*\{[^}]*display:\s*(?:flex|block|inline)/,
    'no cockpit rule brings part of the corner back',
  );
  assert.doesNotMatch(
    css,
    /bottom: max\(clamp\(22px, 4vh, 42px\), 3\.5rem\)/,
    'the readout no longer steps up for a picker the cockpit hides',
  );
});

test('the Cockpit keyboard hint and position readout clear the map credits', () => {
  const REM = 16;
  const CREDIT_HEIGHT_PX = 28;
  const CLEARANCE_PX = 8;
  // From 1200px the credit row sits on the bottom edge.
  const edgeCredit = css.match(
    /body:not\(\.ui-clean-view\):not\(\.recording-mode\) #cesium-credits,[\s\S]*?\{\s*right: auto;\s*bottom: ([\d.]+)rem;/,
  );
  assert.ok(edgeCredit, 'the bottom-edge credit row is where it was');
  const wide = css.match(
    /@media \(min-width: 1200px\) \{\s*body\.cockpit-mode :is\(\.cockpit-help, \.cockpit-position-readout\) \{\s*bottom: ([\d.]+)rem;\s*\}\s*\}/,
  );
  assert.ok(wide, 'the hint steps above the credit row from 1200px');
  const creditTop = Number(edgeCredit[1]) * REM + CREDIT_HEIGHT_PX;
  assert.ok(Number(wide[1]) * REM - creditTop >= CLEARANCE_PX);
  // Below 1200px the credits sit at 2vh + 5rem, over the hint's own place
  // (at most 42px up, two 12px lines tall) at every height the phone and
  // laptop sizes reach.
  assert.match(
    css,
    /@media \(max-width: 1199px\) \{\s*body:not\(\.ui-clean-view\):not\(\.recording-mode\) #cesium-credits,[\s\S]*?bottom: calc\(2vh \+ 5rem \+ var\(--world-timeline-lift, 0px\)\);/,
  );
  assert.match(
    css,
    /\.cockpit-help \{[^}]*bottom: clamp\(22px, 4vh, 42px\);/,
  );
  for (const height of [500, 720, 844, 900]) {
    const creditBottom = 0.02 * height + 5 * REM;
    const hintTop = Math.min(42, Math.max(22, 0.04 * height)) + 2 * 12;
    assert.ok(creditBottom - hintTop >= CLEARANCE_PX, `at ${height}px tall`);
  }
});

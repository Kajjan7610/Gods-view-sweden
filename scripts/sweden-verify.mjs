#!/usr/bin/env node
/**
 * The Swedish fork's one check command: every routine check CI runs (ci.yml's
 * `verify` job and sweden-checks.yml) that works offline, without keys and
 * without a browser, quickest first, stopping at the first failure.
 *
 * Usage (repo root):
 *   node scripts/sweden-verify.mjs [--quick] [--base-ref <ref>]
 *
 * Full (before a commit or push): catalogs, Swedish sources, layer tokens,
 * Data Library, import directions, formatting, package boundaries, the whole
 * unit-test suite and the production build.
 * --quick (after each edit): the same first five, then formatting of the
 * changed files (all files when the format setup changed) and the unit tests
 * beside, importing or switching to the language of a changed file. It leaves
 * out package boundaries, the rest of the suite and the build.
 *
 * "Changed" means changed since the branch left the base ref, committed or
 * not, new or deleted. The layer-token and Data Library checks compare against
 * the base ref's tip: `--base-ref`, else GEV_VERIFY_BASE_REF, else
 * `sweden/main` (as fresh as the last fetch; nothing is fetched). Not
 * `origin/main`: in this checkout that is the original project, the wrong base.
 *
 * Left out, to run by hand when they apply: `npm run doctor` (checks this
 * computer's setup, not the code), CI's browser gate and the `qa:*` scripts
 * (headless Chrome), CI's Windows onboarding job (installs), `npm run
 * test:track` and `test:perf` (dev server, browser, live feeds).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOCATION_TEST_FILES,
  UNIT_TEST_NODE_FLAGS,
  allocationTestArgs,
  batchTestFiles,
  discoverUnitTestFiles,
} from './run-unit-tests.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const USAGE =
  'Usage: node scripts/sweden-verify.mjs [--quick] [--base-ref <ref>]';

/** CI commands of the covered jobs that this script deliberately skips, and why. */
export const CI_LEFT_OUT = Object.freeze({
  'npm ci': 'installs dependencies',
  'npm run doctor -- --json': "checks this computer's setup, not the code",
});

/** The options, or { error } for anything but --quick and --base-ref <ref>. */
export function parseVerifyArgs(args, environment = process.env) {
  let quick = false;
  let flagRef = null;
  for (let at = 0; at < args.length; at += 1) {
    if (args[at] === '--quick' && !quick) quick = true;
    else if (
      args[at] === '--base-ref' &&
      flagRef === null &&
      at + 1 < args.length
    ) {
      flagRef = args[(at += 1)];
    } else return { error: USAGE };
  }
  const baseRef = flagRef ?? (environment.GEV_VERIFY_BASE_REF || 'sweden/main');
  if (!baseRef || baseRef.startsWith('-')) return { error: USAGE };
  return { quick, baseRef };
}

/** The checks every run starts with: each finishes in seconds. */
function quickChecks(baseRef) {
  return [
    ['Catalogs in all languages', ['scripts/i18n.mjs', '--check']],
    [
      'Swedish sources in SVERIGE.md',
      ['scripts/sweden-sources.mjs', '--check'],
    ],
    [
      'Layer tokens',
      ['scripts/check-layer-state-tokens.mjs', '--base-ref', baseRef],
    ],
    ['Data Library', ['scripts/library.mjs', 'check', '--base-ref', baseRef]],
    ['Import directions', ['scripts/check-import-directions.mjs']],
  ];
}

/** The full run in order: [name, Node arguments]. */
export function verifySteps(baseRef) {
  return [
    ...quickChecks(baseRef),
    ['Formatting', ['scripts/format.mjs', '--check']],
    ['Package boundaries', ['scripts/check-package-boundaries.mjs']],
    ['Unit tests', ['scripts/run-unit-tests.mjs']],
    ['Production build', ['node_modules/vite/bin/vite.js', 'build']],
  ];
}

/** Files whose change can alter what the whole format check finds. */
export const FORMAT_SETUP_FILES = Object.freeze([
  '.prettierrc.json',
  '.prettierignore',
  'package-lock.json',
  'scripts/format-runtime.json',
  'scripts/format-scope.json',
]);

/** Whether `scripts/format.mjs --check` covers this repository path. */
export function inFormatScope(name, scope, runtimeRoots) {
  if (scope.includes(name)) return true;
  return (
    runtimeRoots.some((root) => name.startsWith(`${root}/`)) &&
    /\.([cm]?js|vue)$/.test(name) &&
    !/\.test\.[cm]?js$/.test(name)
  );
}

/** Each file package.json exports, to the quoted names tests import it by. */
export function exportNames(manifest) {
  const names = {};
  const targets = (value) =>
    typeof value === 'string'
      ? [value]
      : Object.values(value ?? {}).flatMap(targets);
  for (const [key, value] of Object.entries(manifest.exports ?? {})) {
    const name = `${manifest.name}${key.slice(1)}`;
    for (const target of targets(value)) {
      const file = target.replace(/^\.\//, '');
      (names[file] ??= []).push(`'${name}'`, `"${name}"`);
    }
  }
  return names;
}

/**
 * The unit tests a quick run picks for the changed files (deleted ones
 * included): changed tests, tests in the same folder named after a changed
 * file, tests that import one (by relative path or by the package's exported
 * name), and for a changed catalog the tests that switch to its language.
 * @param {string[]} changed Changed repository paths.
 * @param {string[]} tests Every unit-test path.
 * @param {(test: string) => string} source A test's source text.
 * @param {Record<string, string[]>} [exported] From exportNames.
 */
export function testsForChanges(changed, tests, source, exported = {}) {
  const touched = changed.filter((name) => !tests.includes(name));
  const needles = (name, folder) => {
    const dir = path.posix.dirname(name);
    const base = path.posix.basename(name);
    const locale = name.match(/^src\/i18n\/locales\/([\w-]+)\.json$/);
    return [
      dir === '.' ? `/${base}` : `/${path.posix.basename(dir)}/${base}`,
      ...(dir === folder ? [`./${base}`] : []),
      ...(exported[name] ?? []),
      ...(locale
        ? [`setLocale('${locale[1]}')`, `setLocale("${locale[1]}")`]
        : []),
    ];
  };
  return tests.filter((test) => {
    if (changed.includes(test)) return true;
    const folder = path.posix.dirname(test);
    const base = path.posix.basename(test);
    if (
      touched.some(
        (name) =>
          path.posix.dirname(name) === folder &&
          base.startsWith(path.posix.parse(name).name),
      )
    ) {
      return true;
    }
    const text = source(test);
    return touched.some((name) =>
      needles(name, folder).some((needle) => text.includes(needle)),
    );
  });
}

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
}

/**
 * Paths changed since this branch left the base (not since the base's tip,
 * which other pushes move), committed or not, new files and deleted ones.
 */
function changedFiles(baseRef) {
  const names = [
    ...git([
      'diff',
      '--name-only',
      '--no-renames',
      '-z',
      '--merge-base',
      baseRef,
      '--',
    ]).split('\0'),
    ...git(['ls-files', '-z', '--others', '--exclude-standard']).split('\0'),
  ];
  return [...new Set(names)].filter(Boolean);
}

/** The quick run: [name, list of Node argument lists (empty: nothing to check)]. */
function quickSteps(baseRef) {
  const changed = changedFiles(baseRef);
  const exists = (name) => existsSync(path.join(ROOT, name));
  const read = (name) => readFileSync(path.join(ROOT, name), 'utf8');
  const scope = JSON.parse(read('scripts/format-scope.json'));
  const { roots } = JSON.parse(read('scripts/format-runtime.json'));
  const inScope = changed.filter((name) => inFormatScope(name, scope, roots));
  // A changed setup, or a file the scope covered gone, can fail files that did
  // not change: then the whole format check runs, as in a full run.
  const whole =
    changed.some((name) => FORMAT_SETUP_FILES.includes(name)) ||
    inScope.some((name) => !exists(name));
  const formatting = whole
    ? [
        'Formatting (setup changed: all files)',
        [['scripts/format.mjs', '--check']],
      ]
    : [
        `Formatting of ${inScope.length} changed file(s)`,
        batchTestFiles(inScope).map((batch) => [
          'node_modules/prettier/bin/prettier.cjs',
          '--check',
          // Exactly the ignore file and settings scripts/format.mjs uses.
          '--ignore-path',
          '.prettierignore',
          '--no-editorconfig',
          ...batch,
        ]),
      ];
  const tests = testsForChanges(
    changed,
    discoverUnitTestFiles(ROOT),
    read,
    exportNames(JSON.parse(read('package.json'))),
  );
  const allocations = tests.filter((test) =>
    ALLOCATION_TEST_FILES.includes(test),
  );
  const ordinary = tests.filter((test) => !allocations.includes(test));
  return [
    ...quickChecks(baseRef).map(([name, args]) => [name, [args]]),
    formatting,
    [
      `Unit tests for the changes (${tests.length} file(s))`,
      [
        ...batchTestFiles(ordinary).map((batch) => [
          ...UNIT_TEST_NODE_FLAGS,
          '--test',
          ...batch,
        ]),
        ...allocations.map((test) => [
          ...UNIT_TEST_NODE_FLAGS,
          ...allocationTestArgs(test),
        ]),
      ],
    ],
  ];
}

function run(args) {
  const result = spawnSync(process.execPath, args, {
    cwd: ROOT,
    stdio: 'inherit',
    // As on CI's pinned leg: an uncalibrated Node fails the allocation
    // probes instead of skipping them unnoticed.
    env: {
      ...process.env,
      GEV_REQUIRE_ALLOCATION_GATE:
        process.env.GEV_REQUIRE_ALLOCATION_GATE ?? '1',
    },
  });
  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  return result.status ?? 1;
}

function main() {
  const options = parseVerifyArgs(process.argv.slice(2));
  if (options.error) {
    console.error(options.error);
    return 2;
  }
  const { quick, baseRef } = options;
  const resolves =
    spawnSync(
      'git',
      ['rev-parse', '--verify', '--quiet', `${baseRef}^{commit}`],
      { cwd: ROOT, stdio: 'ignore' },
    ).status === 0;
  if (!resolves) {
    console.error(
      `[verify] Base ref "${baseRef}" does not resolve (or git is missing). ` +
        'Fetch the fork (git fetch sweden) or pass --base-ref <ref>.',
    );
    return 1;
  }

  const steps = quick
    ? quickSteps(baseRef)
    : verifySteps(baseRef).map(([name, args]) => [name, [args]]);
  const started = Date.now();
  const done = [];
  for (const [name, runs] of steps) {
    console.log(`\n[verify] ${name}`);
    const stepStarted = Date.now();
    let status = 0;
    for (const args of runs) {
      status = run(args);
      if (status !== 0) break;
    }
    const seconds = (Date.now() - stepStarted) / 1000;
    done.push({ name, status, seconds, empty: runs.length === 0 });
    if (status !== 0) break;
  }

  const failed = done.find((step) => step.status !== 0);
  console.log(
    `\n[verify] Summary (${quick ? 'quick' : 'full'}, against ${baseRef})`,
  );
  for (const step of done) {
    const mark = step.status !== 0 ? 'FAIL' : step.empty ? 'none' : 'ok  ';
    console.log(`  ${mark} ${step.name} (${step.seconds.toFixed(1)} s)`);
  }
  const total = ((Date.now() - started) / 1000).toFixed(1);
  if (!failed) {
    const empty = done.filter((step) => step.empty).length;
    console.log(
      `[verify] All ${done.length} checks passed in ${total} s` +
        (empty ? ` (${empty} had nothing to check).` : '.'),
    );
    return 0;
  }
  const skipped = steps.length - done.length;
  console.log(
    `[verify] FAILED at "${failed.name}" after ${total} s` +
      (skipped ? `; ${skipped} later check(s) did not run.` : '.'),
  );
  return failed.status;
}

if (import.meta.main) process.exitCode = main();

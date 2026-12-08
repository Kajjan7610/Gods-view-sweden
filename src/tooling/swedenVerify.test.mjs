import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CI_LEFT_OUT,
  exportNames,
  inFormatScope,
  parseVerifyArgs,
  testsForChanges,
  verifySteps,
} from '../../scripts/sweden-verify.mjs';

const read = (file) =>
  readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

/** Every `run:` value; a block script fails, so a check cannot hide in one. */
const runLines = (yaml) =>
  [...yaml.matchAll(/^\s*(?:-\s+)?run:\s*(.*)$/gm)].map(([, value]) => {
    assert.doesNotMatch(
      value,
      /^[|>]/,
      `block run in a covered CI job; extend this test: ${value}`,
    );
    return value.trim();
  });

/** The commands of ci.yml's `verify` job and of sweden-checks.yml. */
function coveredCiCommands() {
  const ci = read('.github/workflows/ci.yml');
  const start = ci.indexOf('\n  verify:\n');
  assert.ok(start !== -1, 'ci.yml still has a verify job');
  const end = ci.slice(start + 1).search(/\n {2}[a-z][\w-]*:\n/);
  const job = end === -1 ? ci.slice(start) : ci.slice(start, start + 1 + end);
  return [
    ...runLines(job),
    ...runLines(read('.github/workflows/sweden-checks.yml')),
  ];
}

/** A CI command as the Node argument lists it runs, through package.json's scripts. */
function nodeCommands(command, scripts) {
  const npm = command.match(/^npm (?:run )?([\w:-]+)(?: -- (.+))?$/);
  const line = npm
    ? `${scripts[npm[1]]}${npm[2] ? ` ${npm[2]}` : ''}`
    : command;
  return line.split('&&').map((part) => {
    const words = part.trim().split(/\s+/);
    if (words[0] === 'vite')
      return ['node_modules/vite/bin/vite.js', ...words.slice(1)];
    assert.equal(words[0], 'node', `CI runs a Node script: ${part}`);
    return words.slice(1);
  });
}

test('every routine CI check runs, or is left out with a reason', () => {
  const { scripts } = JSON.parse(read('package.json'));
  const ours = verifySteps('origin/main').map(([, args]) => args.join(' '));
  const commands = coveredCiCommands();
  assert.ok(commands.includes('npm test'), 'the CI jobs were read');
  for (const command of commands) {
    if (CI_LEFT_OUT[command]) continue;
    for (const args of nodeCommands(command, scripts)) {
      assert.ok(
        ours.includes(args.join(' ')),
        `not run by sweden-verify: ${command}`,
      );
    }
  }
});

test('only --quick and --base-ref <ref> are understood', () => {
  const env = { GEV_VERIFY_BASE_REF: 'c/d' };
  assert.deepEqual(parseVerifyArgs([], {}), {
    quick: false,
    baseRef: 'sweden/main',
  });
  assert.deepEqual(parseVerifyArgs([], env), { quick: false, baseRef: 'c/d' });
  assert.deepEqual(parseVerifyArgs(['--quick', '--base-ref', 'a/b'], env), {
    quick: true,
    baseRef: 'a/b',
  });
  for (const args of [
    ['--base-ref'],
    ['--base-ref=a/b'],
    ['--base-ref', '-x'],
    ['--help'],
    ['--quick', '--quick'],
    ['--base-ref', 'a', '--base-ref', 'b'],
  ]) {
    assert.ok(parseVerifyArgs(args, {}).error, args.join(' '));
  }
});

test('the quick format check covers what the full one covers', () => {
  const scope = ['src/a.test.mjs', 'docs/x.md'];
  const roots = ['src', 'server'];
  assert.equal(inFormatScope('src/a.test.mjs', scope, roots), true);
  assert.equal(inFormatScope('src/ui/b.vue', scope, roots), true);
  assert.equal(inFormatScope('server/c.js', scope, roots), true);
  assert.equal(inFormatScope('src/b.test.mjs', scope, roots), false);
  assert.equal(inFormatScope('scripts/d.mjs', scope, roots), false);
  assert.equal(inFormatScope('srcx/e.js', scope, roots), false);
});

test('a quick run picks the tests beside, importing or localising a changed file', () => {
  const sources = {
    'src/ui/flagEmoji.test.mjs': "import { flagEmoji } from './flagEmoji.js';",
    'src/tooling/swedenVerify.test.mjs':
      "import x from '../../scripts/sweden-verify.mjs';",
    'src/data/other.test.mjs': "import x from './other.js';",
    'src/geo/where.test.mjs': "import x from '../geo/index.js';",
    'src/views/shell.test.mjs': "import x from 'gods-eye-view/ui/shell';",
    'src/layers/labels.test.mjs': "setLocale('sv'); import x from './a.js';",
  };
  const tests = Object.keys(sources);
  const exported = {
    'src/ui/applicationShell.js': ["'gods-eye-view/ui/shell'"],
  };
  const pick = (changed) =>
    testsForChanges(changed, tests, (test) => sources[test], exported);
  assert.deepEqual(pick(['src/ui/flagEmoji.js']), [
    'src/ui/flagEmoji.test.mjs',
  ]);
  assert.deepEqual(pick(['scripts/sweden-verify.mjs']), [
    'src/tooling/swedenVerify.test.mjs',
  ]);
  assert.deepEqual(pick(['src/data/other.test.mjs']), [
    'src/data/other.test.mjs',
  ]);
  // Another folder's index.js is not this one, though the file name is shared.
  assert.deepEqual(pick(['src/layers/rail/index.js']), []);
  assert.deepEqual(pick(['src/geo/index.js']), ['src/geo/where.test.mjs']);
  assert.deepEqual(pick(['src/ui/applicationShell.js']), [
    'src/views/shell.test.mjs',
  ]);
  assert.deepEqual(pick(['src/i18n/locales/sv.json']), [
    'src/layers/labels.test.mjs',
  ]);
  assert.deepEqual(pick(['README.md']), []);
});

test("the package's exported names lead to the files they export", () => {
  const names = exportNames({
    name: 'pkg',
    exports: {
      '.': './src/main.js',
      './ui/shell': {
        import: './src/ui/shell.js',
        default: './src/ui/shell.js',
      },
    },
  });
  assert.deepEqual(names['src/main.js'], ["'pkg'", '"pkg"']);
  assert.ok(names['src/ui/shell.js'].includes("'pkg/ui/shell'"));
});

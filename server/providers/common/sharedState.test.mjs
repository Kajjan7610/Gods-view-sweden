// Swedish fork: the machine's state folder and the files in it that every
// dev server on the machine reads before it spends a budget.
import assert from 'node:assert/strict';
import fsModule, {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  createDailyCounts,
  gevStateDir,
  keyFingerprint,
  sharedStateFile,
} from './sharedState.js';

function tempDir(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'gev-state-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('the state folder: GEV_STATE_DIR, else the platform’s place for it, never the checkout', () => {
  assert.equal(
    gevStateDir({
      env: { GEV_STATE_DIR: ' /srv/gev/../state ' },
      platform: 'linux',
      home: '/home/a',
    }),
    '/srv/state',
  );
  assert.equal(
    gevStateDir({
      env: { LOCALAPPDATA: 'C:\\Users\\a\\AppData\\Local' },
      platform: 'win32',
      home: 'C:\\Users\\a',
    }),
    'C:\\Users\\a\\AppData\\Local\\gev-state',
  );
  assert.equal(
    gevStateDir({ env: {}, platform: 'win32', home: 'C:\\Users\\a' }),
    'C:\\Users\\a\\AppData\\Local\\gev-state',
  );
  assert.equal(
    gevStateDir({ env: {}, platform: 'darwin', home: '/Users/a' }),
    '/Users/a/.local/state/gev',
  );
  assert.equal(
    gevStateDir({
      env: { XDG_STATE_HOME: '/var/state' },
      platform: 'linux',
      home: '/home/a',
    }),
    '/var/state/gev',
  );
  // A relative XDG_STATE_HOME is not one, by the spec.
  assert.equal(
    gevStateDir({
      env: { XDG_STATE_HOME: 'state' },
      platform: 'linux',
      home: '/home/a',
    }),
    '/home/a/.local/state/gev',
  );
});

test('a key’s fingerprint is short, stable and not the key', () => {
  const print = keyFingerprint('secret-key-123');
  assert.equal(print, keyFingerprint('secret-key-123'));
  assert.notEqual(print, keyFingerprint('secret-key-124'));
  assert.match(print, /^[\w-]{16}$/);
  assert.equal(print.includes('secret'), false);
});

test('a shared file is read only when another wrote it, and written whole', (t) => {
  const file = path.join(tempDir(t), 'nested', 'budget.json');
  const mine = sharedStateFile(file);
  const theirs = sharedStateFile(file);
  assert.equal(mine.read(), undefined, 'none yet');
  assert.equal(mine.write({ n: 1 }), true);
  assert.equal(mine.read(), undefined, 'its own write is not read again');
  assert.deepEqual(theirs.read(), { n: 1 });
  assert.equal(theirs.read(), undefined, 'nor one read already');
  theirs.write({ n: 2 });
  assert.deepEqual(mine.read(), { n: 2 });
  // Nothing is left beside it.
  assert.deepEqual(readdirSync(path.dirname(file)), ['budget.json']);
});

test('an unreadable file and an unwritable place are told, never thrown', (t) => {
  const dir = tempDir(t);
  const errors = [];
  const onError = (kind, error) => errors.push([kind, error.code ?? 'parse']);
  const corrupt = path.join(dir, 'corrupt.json');
  writeFileSync(corrupt, '{ not json');
  assert.equal(sharedStateFile(corrupt, { onError }).read(), undefined);
  assert.deepEqual(errors, [['read', 'parse']]);
  // A folder where the file should be: it can be neither read nor replaced.
  const blocked = sharedStateFile(dir, { onError });
  assert.equal(blocked.read(), undefined);
  assert.equal(blocked.write({ n: 1 }), false);
  assert.deepEqual(
    errors.map(([kind]) => kind),
    ['read', 'read', 'write'],
  );
  assert.equal(
    existsSync(`${dir}.${process.pid}.tmp`),
    false,
    'the temporary file is removed',
  );
});

test('daily counts: two servers on one file never spend past the cap; a restart keeps the day, a new day starts afresh', (t) => {
  const statePath = path.join(tempDir(t), 'budget.json');
  let day = '2026-12-02';
  const make = () =>
    createDailyCounts({
      statePath,
      dayOf: () => day,
      label: 'test',
      warn: () => assert.fail('no warning'),
    });
  const first = make();
  const second = make();
  let sent = 0;
  for (let round = 0; round < 5; round += 1)
    for (const server of [first, second]) if (server.spend('key', 4)) sent += 1;
  assert.equal(sent, 4);
  assert.equal(first.used('key'), 4);
  assert.equal(make().used('key'), 4, 'a restart keeps the count');
  assert.equal(make().spend('other', 4), true, 'each id counts apart');
  day = '2026-12-03';
  assert.equal(second.spend('key', 4), true, 'a new day starts afresh');
  assert.deepEqual(JSON.parse(readFileSync(statePath, 'utf8')).days, {
    key: ['2026-12-03', 1],
  });
  // Without a file the count is the memory's own.
  const alone = createDailyCounts({ dayOf: () => day, label: 'test' });
  assert.equal(alone.spend('key', 1), true);
  assert.equal(alone.spend('key', 1), false);
  assert.equal(make().used('key'), 1);
});

test('a version of the file that could not be read is read again next time', (t) => {
  const file = path.join(tempDir(t), 'budget.json');
  writeFileSync(file, '{ half');
  const errors = [];
  const shared = sharedStateFile(file, {
    onError: (kind) => errors.push(kind),
  });
  assert.equal(shared.read(), undefined);
  assert.equal(shared.read(), undefined);
  assert.deepEqual(errors, ['read', 'read']);
});

test('daily counts: a slot another server wrote back stale is written again, and each server’s slot adds up', (t) => {
  const statePath = path.join(tempDir(t), 'budget.json');
  const make = () =>
    createDailyCounts({
      statePath,
      dayOf: () => '2026-12-02',
      label: 'test',
      warn: () => assert.fail('no warning'),
    });
  const first = make();
  const second = make();
  for (let i = 0; i < 3; i += 1) first.spend('key', 100);
  second.spend('key', 100);
  const saved = JSON.parse(readFileSync(statePath, 'utf8'));
  assert.equal(Object.keys(saved.slots).length, 2);
  assert.deepEqual(saved.days, { key: ['2026-12-02', 4] });
  // A third server writes the file back with the first's slot as it was
  // after one call (it read it then, and wrote it just after).
  const [firstSlot] = Object.entries(saved.slots).find(
    ([, [, counts]]) => counts.key === 3,
  );
  saved.slots[firstSlot] = ['2026-12-02', { key: 1 }];
  writeFileSync(statePath, JSON.stringify(saved));
  assert.equal(make().used('key'), 2, 'what the file says now');
  // The first server's next look puts its own slot right again.
  assert.equal(first.used('key'), 4);
  assert.equal(make().used('key'), 4);
});

// A child process spending from one daily count: its module, when to start
// and how many calls to try against which cap, in the machine's state folder
// (GEV_STATE_DIR).
const SPENDER = `
const [moduleUrl, startAt, tries, cap] = process.argv.slice(1);
const { createDailyCounts, gevStateDir } = await import(moduleUrl);
const { join } = await import('node:path');
const counts = createDailyCounts({
  statePath: join(gevStateDir(), 'budget.json'),
  dayOf: () => '2026-12-02',
  label: 'child',
  warn: () => {},
});
while (Date.now() < Number(startAt));
let sent = 0;
for (let i = 0; i < Number(tries); i += 1)
  if (counts.spend('key', Number(cap))) sent += 1;
process.stdout.write(String(sent));
`;

test('two real processes spending as fast as they can never pass the cap together, and every call is counted', { timeout: 30_000 }, async (t) => {
  const stateDir = tempDir(t);
  const moduleUrl = new URL('./sharedState.js', import.meta.url).href;
  const startAt = Date.now() + 800;
  const spend = () =>
    new Promise((resolve, reject) => {
      const child = spawn(
        process.execPath,
        ['--input-type=module', '-e', SPENDER, moduleUrl, String(startAt), '200', '300'],
        { env: { ...process.env, GEV_STATE_DIR: stateDir } },
      );
      let out = '';
      let err = '';
      child.stdout.on('data', (chunk) => (out += chunk));
      child.stderr.on('data', (chunk) => (err += chunk));
      child.on('error', reject);
      child.on('close', (code) =>
        code === 0 ? resolve(Number(out)) : reject(new Error(err)),
      );
    });
  const sent = await Promise.all([spend(), spend()]);
  assert.equal(sent[0] + sent[1], 300, `sent ${sent}`);
  const saved = JSON.parse(
    readFileSync(path.join(stateDir, 'budget.json'), 'utf8'),
  );
  assert.deepEqual(saved.days, { key: ['2026-12-02', 300] });
  assert.equal(Object.keys(saved.slots).length, 2);
  assert.deepEqual(readdirSync(stateDir), ['budget.json']);
});

test('a lock dated ahead of the clock is taken over, and a lock is let go only by the server that took it', (t) => {
  const file = path.join(tempDir(t), 'budget.json');
  const lockPath = `${file}.lock`;
  // Left by a server whose clock ran an hour ahead.
  writeFileSync(lockPath, 'stopped-server');
  const ahead = new Date(Date.now() + 60 * 60_000);
  utimesSync(lockPath, ahead, ahead);
  const shared = sharedStateFile(file);
  const started = performance.now();
  shared.locked(() => shared.write({ n: 1 }));
  assert.ok(performance.now() - started < 90, 'not waited for');
  assert.equal(existsSync(lockPath), false, 'taken over and let go');
  // Held too long, it was taken over by another server meanwhile: that
  // server's lock stays.
  shared.locked(() => writeFileSync(lockPath, 'another-server'));
  assert.equal(readFileSync(lockPath, 'utf8'), 'another-server');
});

test('a lock being let go (EPERM with no lock in sight, as on Windows) is tried for again; only a lasting refusal means the folder', (t) => {
  const file = path.join(tempDir(t), 'budget.json');
  const lockPath = `${file}.lock`;
  const realOpen = fsModule.openSync;
  let refusals = 2;
  let lockOpens = 0;
  t.mock.method(fsModule, 'openSync', function (target, flags, ...rest) {
    if (String(target) === lockPath && flags === 'wx') lockOpens += 1;
    if (String(target) === lockPath && flags === 'wx' && refusals > 0) {
      refusals -= 1;
      throw Object.assign(new Error('pending delete'), { code: 'EPERM' });
    }
    return realOpen.call(this, target, flags, ...rest);
  });
  const memo = {};
  const shared = sharedStateFile(file, { memo });
  let heldDuring = false;
  shared.locked(() => (heldDuring = existsSync(lockPath)));
  assert.equal(refusals, 0);
  assert.equal(heldDuring, true, 'the change ran under the lock');
  assert.ok(!memo.deniedUntil, 'the folder is not let be');
  assert.equal(existsSync(lockPath), false, 'and the lock was let go');
  // A folder that keeps refusing is let be, after a short while only.
  refusals = Infinity;
  const started = performance.now();
  let ran = false;
  shared.locked(() => (ran = true));
  assert.equal(ran, true, 'the change goes ahead without a lock');
  assert.ok(memo.deniedUntil > Date.now(), 'the folder is let be');
  assert.ok(performance.now() - started < 90, 'not waited for the whole lock wait');
  // While it is let be, a change tries the lock once and goes ahead.
  lockOpens = 0;
  shared.locked(() => {});
  assert.equal(lockOpens, 1);
  // A wall clock that stands still (a test's mock), a minute on so the folder
  // is tried anew, does not stop the wait from ending.
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 61_000 });
  let ranFrozen = false;
  shared.locked(() => (ranFrozen = true));
  assert.equal(ranFrozen, true);
});

test('daily counts: a write made again after one that failed reads the file again under the lock', (t) => {
  const statePath = path.join(tempDir(t), 'budget.json');
  const make = () =>
    createDailyCounts({
      statePath,
      dayOf: () => '2026-12-02',
      label: 'test',
      warn: () => {},
    });
  const first = make();
  const second = make();
  first.spend('key', 5);
  second.spend('key', 5);
  // The first server's next write fails: it is to be made again.
  let failRenames = 3;
  const realRename = fsModule.renameSync;
  t.mock.method(fsModule, 'renameSync', (...args) => {
    if (failRenames > 0) {
      failRenames -= 1;
      throw Object.assign(new Error('busy'), { code: 'EPERM' });
    }
    return realRename(...args);
  });
  first.spend('key', 5);
  second.spend('key', 5);
  // While the first reads the file at its next look, the second spends the
  // fifth and last call.
  const realRead = fsModule.readFileSync;
  let during = () => assert.equal(second.spend('key', 5), true);
  t.mock.method(fsModule, 'readFileSync', function (file, ...rest) {
    const text = realRead.call(this, file, ...rest);
    if (String(file) === statePath && during) {
      const spend = during;
      during = null;
      spend();
    }
    return text;
  });
  first.used('key');
  assert.equal(during, null, 'the second spent while the first looked');
  assert.deepEqual(JSON.parse(realRead(statePath, 'utf8')).days, {
    key: ['2026-12-02', 5],
  });
  assert.equal(make().spend('key', 5), false, 'the cap holds');
});

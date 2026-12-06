import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Swedish fork: adsb.lol, CelesTrak, Swedavia and Trafiklab count calls per
// address or per key, not per checkout, while a checkout and each of its
// worktrees run a dev server of their own. The budgets and pauses that keep
// to their limits therefore live in one folder for the whole machine:
//
// - Each server counts in a slot of its own in the source's file (a slot per
//   start, never reused) and reads the others' slots as the file has them;
//   what is spent is the sum. A count taken back stays taken back, and a
//   server that finds its own slot out of date in the file writes it again.
// - A change (read, check, count, write) holds a lock file beside the state
//   file, so two servers never spend the last call twice. A lock held longer
//   than LOCK_WAIT_MS is not waited for further, and one older than
//   LOCK_STALE_MS was left by a server that stopped: it is taken over.
// - A file is read again only when it changed since this server last read or
//   wrote it, and written whole, beside and then renamed, so no reader ever
//   sees half a file. A write that fails is tried again at the next look,
//   as a change of its own; a folder that refuses writes is let be for a
//   minute (but for changes), so the looks stay quick.
// - Keys are never written, a fingerprint at most.

/** Renaming over a file another process is reading fails on Windows… */
const RENAME_TRIES = 3;
/** …so it is tried again after this long, then twice as long. */
const RENAME_WAIT_MS = 5;
/** A change waits this long at most for another server's to end. */
const LOCK_WAIT_MS = 100;
/**
 * Between two tries for a lock. Spun, not slept: on Windows a 1 ms sleep
 * lasts about a timer tick (often 9–16 ms), and a server that tries that
 * seldom loses the lock to one that takes it again at once, and then goes
 * ahead without it.
 */
const LOCK_POLL_MS = 0.2;
/**
 * A lock this old was left by a server that stopped mid-change; one dated
 * this far ahead came from a clock not to be believed.
 */
const LOCK_STALE_MS = 2_000;
/** A temporary file this old was left by a server that stopped. */
const TEMP_STALE_MS = 24 * 60 * 60_000;
/** Failures that mean the lock is held by another server. */
const LOCK_BUSY = new Set(['EEXIST', 'EBUSY']);
/**
 * Failures that mean the folder may not be written to, unless a lock is
 * there (on Windows a lock being let go answers EPERM).
 */
const DENIED = new Set(['EPERM', 'EACCES', 'EROFS']);
/**
 * On Windows a lock being let go also answers EPERM with no file in sight,
 * for a moment: only a refusal that lasts this long means the folder.
 */
const DENIED_CONFIRM_MS = 10;
/** A folder that refused a write is tried again by a look after this long. */
const DENIED_RETRY_MS = 60_000;

/**
 * The machine's state folder: GEV_STATE_DIR when set, else
 * %LOCALAPPDATA%\gev-state on Windows and $XDG_STATE_HOME/gev
 * (~/.local/state/gev) elsewhere.
 * @param {{env?: Record<string, string|undefined>, platform?: string,
 *   home?: string}} [options]
 * @returns {string} An absolute path.
 */
export function gevStateDir({
  env = process.env,
  platform = process.platform,
  home = os.homedir(),
} = {}) {
  const paths = platform === 'win32' ? path.win32 : path.posix;
  const set = String(env.GEV_STATE_DIR ?? '').trim();
  if (set) return paths.resolve(set);
  if (platform === 'win32') {
    const local = String(env.LOCALAPPDATA ?? '').trim();
    return paths.resolve(
      local || paths.join(home, 'AppData', 'Local'),
      'gev-state',
    );
  }
  const xdg = String(env.XDG_STATE_HOME ?? '').trim();
  return paths.resolve(
    xdg && paths.isAbsolute(xdg) ? xdg : paths.join(home, '.local', 'state'),
    'gev',
  );
}

/** A short one-way fingerprint, so a budget is kept per key without the key. */
export const keyFingerprint = (key) =>
  createHash('sha256').update(String(key)).digest('base64url').slice(0, 16);

/** A new slot's name: one per server start (or memory), never reused. */
export const newSlot = () =>
  `${process.pid.toString(36)}-${randomBytes(4).toString('hex')}`;

/**
 * A file a checkout kept its state in before the machine's folder, or null
 * when there is none to read.
 * @param {string|null} filePath
 */
export function readLegacyState(filePath) {
  if (!filePath) return null;
  try {
    const saved = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return saved && typeof saved === 'object' ? saved : null;
  } catch {
    return null;
  }
}

/** Which file is at a path, and which version of it: a rename swaps files. */
const stampOf = (stats) => `${stats.ino}:${stats.size}:${stats.mtimeNs}`;

/** Wait without giving up the thread: only for a rename. */
const pause = (ms) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/**
 * Wait less than a timer tick, by spinning: only while a lock is busy or
 * being let go.
 */
const spin = (ms) => {
  const until = performance.now() + ms;
  while (performance.now() < until);
};

function renameOver(from, to, tries) {
  for (let tried = 1; ; tried += 1) {
    try {
      fs.renameSync(from, to);
      return;
    } catch (error) {
      if (tried >= tries || !['EPERM', 'EBUSY', 'EACCES'].includes(error?.code))
        throw error;
      pause(RENAME_WAIT_MS * 2 ** (tried - 1));
    }
  }
}

/**
 * One JSON state file the dev servers on this machine share. Every call is
 * synchronous, so a change reads, checks and writes in one turn. `memo`
 * keeps which version of the file this server last read or wrote, whether
 * its last write failed (`dirty`), until when the folder is let be after it
 * refused a write (`deniedUntil`) and its lock; a transport that outlives a
 * dev-server restart passes its own memory. `onError(kind, error)` hears of a
 * file that could not be read or written ('read' or 'write'). A missing file
 * is no error.
 * @param {string} filePath
 * @param {{memo?: object,
 *   onError?: (kind: 'read'|'write', error: Error) => void}} [options]
 */
export function sharedStateFile(
  filePath,
  { memo = {}, onError = () => {} } = {},
) {
  const lockPath = `${filePath}.lock`;
  const tempPrefix = `${path.basename(filePath)}.`;

  /** Temporary files a stopped server left beside the file, once, on start. */
  function sweep() {
    if (memo.swept) return;
    memo.swept = true;
    const dir = path.dirname(filePath);
    let names = [];
    try {
      names = fs.readdirSync(dir);
    } catch {
      return;
    }
    for (const name of names)
      if (name.startsWith(tempPrefix) && name.endsWith('.tmp'))
        try {
          const temp = path.join(dir, name);
          if (Date.now() - fs.statSync(temp).mtimeMs > TEMP_STALE_MS)
            fs.rmSync(temp, { force: true });
        } catch {
          // Another server's to remove.
        }
  }

  /**
   * The file's content when it changed since it was last read or written
   * here, else undefined (also when it is missing or cannot be read now; a
   * version not read whole is read again next time).
   */
  function read() {
    sweep();
    let stats;
    try {
      stats = fs.statSync(filePath, { bigint: true, throwIfNoEntry: false });
    } catch (error) {
      onError('read', error);
      return undefined;
    }
    if (!stats) {
      memo.stamp = null;
      return undefined;
    }
    const stamp = stampOf(stats);
    if (stamp === memo.stamp) return undefined;
    let value;
    try {
      value = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (error) {
      if (error?.code !== 'ENOENT') onError('read', error);
      return undefined;
    }
    memo.stamp = stamp;
    return value;
  }

  /**
   * Write `value` whole: beside the file, then renamed over it. False when
   * it could not be (onError was told, and `memo.dirty` asks for another
   * try); what is held stays in memory. `tries` renames at most.
   */
  function write(value, { tries = RENAME_TRIES } = {}) {
    const temp = `${filePath}.${process.pid}.tmp`;
    let created = false;
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const fd = fs.openSync(temp, 'w');
      created = true;
      let stamp;
      try {
        fs.writeFileSync(fd, JSON.stringify(value), 'utf8');
        // The renamed file keeps this identity, size and time, so this
        // server does not read its own write again.
        stamp = stampOf(fs.fstatSync(fd, { bigint: true }));
      } finally {
        fs.closeSync(fd);
      }
      renameOver(temp, filePath, tries);
      memo.stamp = stamp;
      memo.dirty = false;
      memo.deniedUntil = 0;
      return true;
    } catch (error) {
      try {
        fs.rmSync(temp, { force: true });
      } catch {
        // Left for the next write to replace, or a later start to sweep.
      }
      memo.dirty = true;
      // No file could even be made: the folder refuses writes.
      if (!created && DENIED.has(error?.code))
        memo.deniedUntil = Date.now() + DENIED_RETRY_MS;
      onError('write', error);
      return false;
    }
  }

  /**
   * Run `change` while no other server on the machine changes the file, so
   * its read, its check and its write are one. Without a lock to be had in
   * LOCK_WAIT_MS the change goes ahead all the same.
   * @template T
   * @param {() => T} change
   * @returns {T}
   */
  function locked(change) {
    if (memo.locking) return change();
    // Whose lock it is: only the server that took it lets it go.
    const token = `${process.pid}-${randomBytes(4).toString('hex')}`;
    // Timed on the monotonic clock: a wall clock that is set back or stood
    // still (a test's mock) would keep the wait going.
    const started = performance.now();
    let held = false;
    /** Since when the folder has refused with no lock in sight. */
    let refusedSince = null;
    while (!held && performance.now() - started <= LOCK_WAIT_MS) {
      let lock;
      try {
        const fd = fs.openSync(lockPath, 'wx');
        try {
          fs.writeSync(fd, token);
        } finally {
          fs.closeSync(fd);
        }
        held = true;
        break;
      } catch (error) {
        if (error?.code === 'ENOENT') {
          // No folder yet.
          try {
            fs.mkdirSync(path.dirname(lockPath), { recursive: true });
          } catch {
            break;
          }
          continue;
        }
        try {
          lock = fs.statSync(lockPath, { throwIfNoEntry: false });
        } catch {
          lock = null;
        }
        if (DENIED.has(error?.code) && !lock) {
          refusedSince ??= performance.now();
          // A folder known to refuse is not given the benefit of the doubt
          // again until it is tried anew; a write that succeeds clears it.
          if (
            Date.now() >= (memo.deniedUntil ?? 0) &&
            performance.now() - refusedSince < DENIED_CONFIRM_MS
          ) {
            // Most likely a lock being let go: try again at once.
            spin(LOCK_POLL_MS);
            continue;
          }
          // The folder refuses writes: no lock to wait for.
          memo.deniedUntil = Date.now() + DENIED_RETRY_MS;
          break;
        }
        refusedSince = null;
        if (!LOCK_BUSY.has(error?.code) && !DENIED.has(error?.code)) break;
      }
      if (lock && Math.abs(Date.now() - lock.mtimeMs) > LOCK_STALE_MS) {
        try {
          fs.rmSync(lockPath, { force: true });
        } catch {
          // Being let go: wait a moment.
        }
        continue;
      }
      spin(LOCK_POLL_MS);
    }
    memo.locking = true;
    try {
      return change();
    } finally {
      memo.locking = false;
      if (held)
        try {
          // Not one another server took over as stale meanwhile.
          if (fs.readFileSync(lockPath, 'utf8') === token)
            fs.rmSync(lockPath, { force: true });
        } catch {
          // Gone already.
        }
    }
  }

  /**
   * Write again after a write that failed, as a change of its own: under the
   * lock `rewrite` reads the file again and writes. Not while the folder is
   * let be after refusing a write.
   * @param {() => void} rewrite
   */
  function retry(rewrite) {
    if (!memo.dirty || Date.now() < (memo.deniedUntil ?? 0)) return;
    locked(rewrite);
  }

  return { read, write, locked, retry };
}

/** One slot of daily counts from the file: `[day, {id: calls}]`. */
function readDaySlot(value) {
  if (!Array.isArray(value)) return null;
  const [day, counts] = value;
  if (typeof day !== 'string' || !counts || typeof counts !== 'object')
    return null;
  const read = new Map();
  for (const [id, calls] of Object.entries(counts))
    if (Number.isSafeInteger(calls) && calls > 0) read.set(id, calls);
  return { day, counts: read };
}

const daySlotText = ({ day, counts }) =>
  JSON.stringify([day, Object.fromEntries([...counts].sort())]);

/**
 * Calls counted per day against a cap, per id (a key's fingerprint), kept in
 * `statePath` for every dev server on the machine, or in memory without one.
 * `dayOf(ms)` names the day a moment falls on ("YYYY-MM-DD"); a new day
 * starts every count afresh. `label` names the budget in a warning.
 * @param {{statePath?: string|null, now?: () => number,
 *   dayOf: (ms: number) => string, label: string,
 *   warn?: (...args: unknown[]) => void}} options
 */
export function createDailyCounts({
  statePath = null,
  now = () => Date.now(),
  dayOf,
  label,
  warn = (...args) => console.warn(...args),
}) {
  const slot = newSlot();
  /** This server's own counts, for one day. */
  let own = { day: '', counts: new Map() };
  /** The other servers' slots as the file last had them. */
  let peers = new Map();
  const memo = {};
  const warned = new Set();
  const file = statePath
    ? sharedStateFile(statePath, {
        memo,
        onError(kind, error) {
          if (warned.has(kind)) return;
          warned.add(kind);
          warn(
            kind === 'read'
              ? `[${label}] the day's saved call count could not be read (${error?.code || 'error'}); counting without it`
              : `[${label}] the day's call count could not be saved (${error?.code || 'error'}); it is kept in memory and saved again`,
          );
        },
      })
    : null;

  /** Today's own counts, started afresh on a new day. */
  function ownToday() {
    const day = dayOf(now());
    if (own.day !== day) own = { day, counts: new Map() };
    return own;
  }

  /** Every server's calls for `id` today. */
  function total(id) {
    const { day, counts } = ownToday();
    let calls = counts.get(id) ?? 0;
    for (const peer of peers.values())
      if (peer.day === day) calls += peer.counts.get(id) ?? 0;
    return calls;
  }

  function persist(tries) {
    const { day } = ownToday();
    const slots = {};
    const days = {};
    for (const [name, held] of [...peers, [slot, own]]) {
      if (held.day !== day || !held.counts.size) continue;
      slots[name] = JSON.parse(daySlotText(held));
      for (const [id, calls] of held.counts)
        days[id] = [day, (days[id]?.[1] ?? 0) + calls];
    }
    // `days` is every slot's count together, for a reader of the file.
    file.write({ version: 2, days, slots }, { tries });
  }

  /** Take in the others' slots; mark this one's for writing when it is off. */
  function adopt(saved) {
    const slots = saved?.slots;
    if (slots && typeof slots === 'object') {
      const next = new Map();
      for (const [name, value] of Object.entries(slots)) {
        const read = readDaySlot(value);
        if (!read) continue;
        if (name !== slot) next.set(name, read);
        else if (daySlotText(read) !== daySlotText(ownToday()))
          memo.dirty = true;
      }
      peers = next;
    }
  }

  /** Take in the file; write again when the file lacks this server's slot. */
  function refresh() {
    if (!file) return;
    adopt(file.read());
    if (ownToday().counts.size)
      file.retry(() => {
        adopt(file.read());
        persist(1);
      });
  }

  return {
    /**
     * Count one call for `id`, unless `cap` are counted today already, by
     * every server on the machine together.
     * @param {string} id
     * @param {number} cap
     * @returns {boolean} Whether the call may be sent.
     */
    spend(id, cap) {
      const change = () => {
        refresh();
        if (total(id) >= cap) return false;
        const { counts } = ownToday();
        counts.set(id, (counts.get(id) ?? 0) + 1);
        if (file) persist();
        return true;
      };
      return file ? file.locked(change) : change();
    },
    /** Calls counted for `id` today, by every server together. */
    used(id) {
      refresh();
      return total(id);
    },
  };
}

import { createHash } from 'node:crypto';
import {
  keyFingerprint,
  newSlot,
  readLegacyState,
  sharedStateFile,
} from '../common/sharedState.js';

// Swedish fork: one transport for every adsb.lol call, the flights disc
// (server/providers/aircraft/opensky.js), the GNSS integrity sample
// (server/providers/gnssIntegrity.js) and /v2/mil (adsb-lol.js). adsb.lol
// meters its point and mil endpoints: without a key 500 calls a day per IP, a
// free key 1,000 a day. All three callers share that quota, so they share
// one key, one lockout and one daily budget here.
//
// - The key, ADSBLOL_API_KEY (read on every call), goes in `x-api-key`. It
//   is never logged, saved or echoed: status() says only whether one is set.
//   A key adsb.lol refuses is left out for 15 min: meanwhile every caller
//   asks without one, counted as such, and then the key is tried again. A
//   new key is tried at once, and its warnings come anew.
// - A 429, or a 403 that speaks of quota, locks every adsb.lol path until its
//   Retry-After (delay-seconds or an HTTP date, 5 s to 25 h), else for 15
//   min, for the key state the call was sent with. Any other failed call
//   holds back only its caller: 60 s, doubling with each failure in a row up
//   to 15 min (a server error's longer Retry-After, up to an hour, wins), and
//   15 min when a call without a key is refused. A call that never reached
//   adsb.lol (no address, no connection made) is not counted.
// - Every call counts in a rolling 24 h window, per minute, against 450
//   calls without a key and 950 with one (headroom under adsb.lol's 500 and
//   1,000); ADSBLOL_DAILY_BUDGET overrides. GNSS integrity has 20 % of it to
//   itself; the flights have the rest, and /v2/mil, lowest priority, draws on
//   the flights' part and stops once half the day's budget is used. Calls
//   without a key and with one are counted apart, as adsb.lol counts them:
//   per address, and per key.
// - The outer discs of a whole view (`outer`, opensky.js) share the flights'
//   pace with the disc around the point in view: counted with the flights,
//   they never take the rest the new places keep (they stop once the
//   flights' part holds its paced share), they wait while the flights are
//   held back after a failure, and while the pace is too stretched for a
//   new place to be asked at once (roomForOuter). Zoomed out, the centre
//   weighs as much as two outer discs, and the view keeps as many outer
//   discs as are read again within 20 min at that pace (viewPace): together
//   they spend the pace as one place would.
// - The same place is asked again only after a gap that spends 90 % of the
//   caller's share evenly over the window (the rest is for new places), and
//   longer while calls already counted would otherwise leave too little of
//   it before they leave the window: the flights within 30 s to 10 min,
//   GNSS within 1 to 30 min. A new place is asked at once only while that
//   10 % is still unspent (roomForNew).
// - The composition's transport keeps this state on globalThis, so a KOPPLA
//   PÅ save, which restarts the dev server in this same process, keeps it,
//   and writes the counts and the locks (never the key) to its file when
//   they change. adsb.lol counts per address and per key, not per checkout,
//   so the file is the machine's (common/sharedState.js): each dev server
//   counts in a slot of its own and adds the others' as the file has them,
//   reads it again before it counts or asks (when another changed it), and
//   counts and writes under the file's lock. Each key state has its own lock,
//   the later one kept. The checkout's own file of before (`legacyPath`) is
//   taken over when the machine's file has no slot for it yet. A transport
//   made without a file (tests, embedders) keeps its own.

export const ADSBLOL_ORIGIN = 'https://api.adsb.lol';
/** Calls a day without a key: adsb.lol allows 500 per IP. */
export const ADSBLOL_BUDGET_KEYLESS = 450;
/** Calls a day with a key: adsb.lol allows 1,000 for a free one. */
export const ADSBLOL_BUDGET_KEYED = 950;
/** While its budget lasts, a place's flights are asked at least this often. */
export const ADSBLOL_FLIGHTS_MAX_GAP_MS = 10 * 60_000;

const WINDOW_MS = 24 * 60 * 60_000;
const BUCKET_MS = 60_000;
const LOCK_DEFAULT_MS = 15 * 60_000;
const LOCK_MIN_MS = 5_000;
const LOCK_MAX_MS = 25 * 60 * 60_000;
/** After a failed call its caller waits this long, doubling in a row… */
const HOLD_FIRST_MS = 60_000;
/** …up to this. */
const HOLD_LONGEST_MS = 15 * 60_000;
/** A server error's own Retry-After is honoured up to an hour. */
const SERVER_RETRY_MAX_MS = 60 * 60_000;
/** A key adsb.lol refuses is left out this long; a refused call without a
 * key holds its caller as long. */
const REFUSED_KEY_MS = 15 * 60_000;
/** A 403's body is read this far to see whether it speaks of quota. */
const REFUSAL_BODY_BYTES = 2048;
/** GNSS integrity's own slice of the day's budget; the rest is the flights'. */
const GNSS_RESERVE = 0.2;
/** /v2/mil stops once this much of the day's budget is used. */
const MIL_SHARE = 0.5;
/** Pacing spends this much of a caller's share, leaving room for new places. */
const PACED_SHARE = 0.9;
/**
 * A new place is asked at once while the calls counted keep the pace within
 * this many times its even gap: a burst may spend about half the paced share
 * at once, and new places come no faster than the pace after that.
 */
const NEW_PLACE_SLACK = 2;
/** Least and most time between two calls for the same place. */
const PACING = Object.freeze({
  flights: Object.freeze([30_000, ADSBLOL_FLIGHTS_MAX_GAP_MS]),
  gnss: Object.freeze([60_000, 30 * 60_000]),
});
/** The callers each pace counts: a whole view's outer discs share the flights'. */
const PACED_KINDS = Object.freeze({
  flights: Object.freeze(['flights', 'mil', 'outer']),
  gnss: Object.freeze(['gnss']),
});
/** Zoomed out, the disc around the point in view weighs this many outer discs. */
const CENTRE_WEIGHT = 2;
/**
 * A whole view keeps no more outer discs than are read again within this at
 * its pace: two thirds of the 30 min an outer disc may be shown, so a failed
 * call or two still leave it on the map.
 */
const OUTER_GAP_MAX_MS = 20 * 60_000;
const KINDS = Object.freeze(['flights', 'gnss', 'mil', 'outer']);
/**
 * Failures before any connection was made, so adsb.lol never saw the call.
 * A reset, a closed socket or a timeout may come after the request went out:
 * those stay counted.
 */
const UNREACHED = new Set([
  'ENOTFOUND',
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ENETUNREACH',
  'ENETDOWN',
  'EHOSTUNREACH',
  'EHOSTDOWN',
  'EADDRNOTAVAIL',
  'UND_ERR_CONNECT_TIMEOUT',
]);
/** Warnings given once per key: another key may earn them again. */
const KEY_WARNINGS = Object.freeze(['key-format', 'refused-key']);
const SHARED_STATES = '__GEV_ADSBLOL_UPSTREAM_STATES';
const REFUSALS = Object.freeze({
  locked: 'adsb.lol quota locked',
  budget: 'adsb.lol daily budget used',
  cooldown: 'adsb.lol held back after a failure',
  upstream: 'adsb.lol refused the request',
  failed: 'adsb.lol call failed',
  timeout: 'adsb.lol did not answer in time',
});

/**
 * Milliseconds a Retry-After asks for (delay-seconds or a future HTTP date),
 * or null when it is absent, unreadable or already past.
 * @param {string|null|undefined} raw Header value.
 * @param {number} nowMs Epoch ms.
 * @returns {number|null}
 */
export function adsbLolRetryAfterMs(raw, nowMs) {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  if (/^\d+$/.test(text))
    return Math.min(Number(text) * 1000, Number.MAX_SAFE_INTEGER);
  // A numeric-looking value that is not delay-seconds is not read as a date.
  if (!/[a-z]/i.test(text)) return null;
  const at = Date.parse(text);
  return Number.isFinite(at) && at > nowMs ? at - nowMs : null;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const minuteOf = (ms) => Math.floor(ms / BUCKET_MS);
/** When the calls counted in a minute have all left the window. */
const bucketLeavesAt = (minute) => (minute + 1) * BUCKET_MS + WINDOW_MS;
const total = (rows) => rows.reduce((sum, [, calls]) => sum + calls, 0);
/** One minute's calls, every caller at none. */
const emptyRow = () => ({ flights: 0, gnss: 0, mil: 0, outer: 0 });

/** Whether a fetch failure left no answer (see UNREACHED), causes included. */
function unreached(error, depth = 0) {
  if (!error || depth > 3) return false;
  if (UNREACHED.has(error.code)) return true;
  if (unreached(error.cause, depth + 1)) return true;
  return Array.isArray(error.errors)
    ? error.errors.some((inner) => unreached(inner, depth + 1))
    : false;
}

/** The first REFUSAL_BODY_BYTES of a body as text; the rest is dropped. */
async function bodyStart(response, signal) {
  const reader = response.body?.getReader?.();
  if (!reader) return '';
  const stop = () => void reader.cancel().catch(() => {});
  signal?.addEventListener('abort', stop, { once: true });
  const parts = [];
  let size = 0;
  try {
    while (size < REFUSAL_BODY_BYTES && !signal?.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      const part = value.subarray(0, REFUSAL_BODY_BYTES - size);
      parts.push(part);
      size += part.byteLength;
    }
  } catch {
    // What was read is all there is to go by.
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** No calls yet, in either key state. */
const noCalls = () => ({ keyless: new Map(), keyed: new Map() });
const KEY_STATES = Object.freeze(['keyless', 'keyed']);

/**
 * Saved calls as `{keyless|keyed: Map<minute, row>}`: the rows of a slot, or
 * of a file before slots. The third format counts the outer discs with the
 * flights, so an earlier build reading it counts every call, and apart in a
 * fifth column; the second had none; the first kept one count a minute
 * without a key, read as the flights'. Counts from a clock more than a
 * window ahead are not believed.
 */
function readCalls(saved, at) {
  const out = noCalls();
  const add = (keyState, minute, byKind) => {
    if (!Number.isSafeInteger(minute) || minute > minuteOf(at + WINDOW_MS))
      return;
    if (bucketLeavesAt(minute) <= at) return;
    const row = emptyRow();
    for (const kind of KINDS) {
      const n = byKind[kind];
      if (Number.isSafeInteger(n) && n > 0) row[kind] = n;
    }
    if (KINDS.some((kind) => row[kind] > 0)) out[keyState].set(minute, row);
  };
  if (Array.isArray(saved)) {
    for (const [minute, n] of saved.filter(Array.isArray))
      add('keyless', minute, { flights: n });
    return out;
  }
  for (const keyState of KEY_STATES) {
    const rows = saved?.[keyState];
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!Array.isArray(row)) continue;
      const [minute, calls, gnss, mil, outer] = row;
      const apart = Number.isSafeInteger(outer) && outer > 0 ? outer : 0;
      const flights = Number.isSafeInteger(calls)
        ? Math.max(0, calls - apart)
        : calls;
      add(keyState, minute, { flights, gnss, mil, outer: apart });
    }
  }
  return out;
}

/** Calls as the file keeps them: the outer discs with the flights too. */
const writeCalls = (calls) =>
  Object.fromEntries(
    KEY_STATES.map((keyState) => [
      keyState,
      [...calls[keyState]]
        .sort((a, b) => a[0] - b[0])
        .map(([minute, row]) => [
          minute,
          row.flights + (row.outer ?? 0),
          row.gnss,
          row.mil,
          row.outer ?? 0,
        ]),
    ]),
  );

const hasCalls = (calls) => KEY_STATES.some((state) => calls[state].size > 0);

function newState() {
  return {
    /**
     * This server's own calls (its slot) per key state, per minute, per
     * caller: `{keyless|keyed: Map<minute, {flights, gnss, mil, outer}>}`.
     */
    calls: noCalls(),
    /** Its slot in the machine's file. */
    slot: newSlot(),
    /** The other servers' slots as the file last had them: slot → calls. */
    peers: new Map(),
    /** adsb.lol's lock per key state: `{until, status}`, or null. */
    locks: { keyless: null, keyed: null },
    /** A fingerprint of the key last seen (never the key), '' for none. */
    keyPrint: null,
    /** @type {{print: string, until: number}|null} The key refused, until when. */
    refusedKey: null,
    /** Which version of the shared file was last read or written here. */
    file: {},
    warned: new Set(),
  };
}

/** A short one-way fingerprint, so a refusal is told apart without the key. */
const fingerprint = (key) =>
  createHash('sha256').update(key).digest('base64url').slice(0, 16);

function refusalError({ reason, until, status }, at, cause) {
  const error = new Error(REFUSALS[reason]);
  error.name = 'AdsbLolRefusal';
  error.reason = reason;
  error.status = status;
  error.until = until;
  error.retryAfterMs = Math.max(0, until - at);
  if (cause) error.cause = cause;
  return error;
}

/**
 * One adsb.lol transport. `statePath` names the file its counts and locks
 * are kept in; without it nothing is read or written. `legacyPath` is the
 * file a checkout kept them in before, taken over when `statePath` has no
 * slot for it yet. `state` is the memory it shares (see
 * sharedAdsbLolUpstream); a fresh one by default.
 * @param {object} [options]
 * @param {typeof fetch} [options.fetchImpl]
 * @param {() => number} [options.now] Wall clock, epoch ms.
 * @param {Record<string, string|undefined>} [options.env]
 * @param {string|null} [options.statePath]
 * @param {string|null} [options.legacyPath]
 * @param {(...args: unknown[]) => void} [options.warn]
 */
export function createAdsbLolUpstream({
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
  env = process.env,
  statePath = null,
  legacyPath = null,
  state = newState(),
  warn = (...args) => console.warn(...args),
} = {}) {
  /**
   * Callers held back after a failed call: kind → {until, status, streak}.
   * This transport's own, so a restart (a new key saved) starts afresh.
   */
  const holds = new Map();

  function warnOnce(topic, message) {
    if (state.warned.has(topic)) return;
    state.warned.add(topic);
    warn(message);
  }

  // A memory kept on globalThis by an earlier build may lack the slots and
  // the locks per key state.
  state.file ??= {};
  state.slot ??= newSlot();
  state.peers ??= new Map();
  if (!state.locks) {
    state.locks = { keyless: null, keyed: null };
    if (state.lock)
      state.locks[state.lock.keyed ? 'keyed' : 'keyless'] = state.lock;
  }
  const file = statePath
    ? sharedStateFile(statePath, {
        memo: state.file,
        onError: (kind, error) =>
          kind === 'read'
            ? warnOnce(
                'read',
                '[adsb.lol] the saved daily budget could not be read; counting without it',
              )
            : warnOnce(
                'write',
                `[adsb.lol] the daily budget could not be saved (${error?.code || 'error'}); it is kept in memory and saved again`,
              ),
      })
    : null;

  /** The key set, or '' without a usable one; never logged. */
  function configuredKey() {
    const key = String(env.ADSBLOL_API_KEY ?? '').trim();
    const print = key ? fingerprint(key) : '';
    if (print !== state.keyPrint) {
      // Another key: what was warned of the last one may be said again.
      state.keyPrint = print;
      for (const topic of KEY_WARNINGS) state.warned.delete(topic);
    }
    if (!key) return '';
    // fetch() throws on a header it cannot carry, and its message may hold
    // the value: such a key is not sent at all.
    if (/^[\x21-\x7e]{1,512}$/.test(key)) return key;
    warnOnce(
      'key-format',
      '[adsb.lol] ADSBLOL_API_KEY has characters an HTTP header cannot carry; asking without a key',
    );
    return '';
  }

  /** Whether adsb.lol's refusal of the key last seen still holds. */
  const refusalHolds = (at) =>
    state.refusedKey?.print === state.keyPrint && state.refusedKey.until > at;

  /** The key to send now: none while adsb.lol refuses it. */
  function apiKey(at = now()) {
    const key = configuredKey();
    return key && !refusalHolds(at) ? key : '';
  }

  /** Whether calls are sent with a key now. */
  const keyed = (at = now()) => apiKey(at) !== '';
  /** Whether a key is set that adsb.lol refused, so calls go without it. */
  const keyRefused = (at = now()) => configuredKey() !== '' && refusalHolds(at);
  /** One key state's calls; the other state's are kept apart. */
  const callsOf = (withKey) => state.calls[withKey ? 'keyed' : 'keyless'];

  function limit(at = now()) {
    const raw = String(env.ADSBLOL_DAILY_BUDGET ?? '').trim();
    if (/^\d+$/.test(raw))
      return Math.min(Number(raw), Number.MAX_SAFE_INTEGER);
    return keyed(at) ? ADSBLOL_BUDGET_KEYED : ADSBLOL_BUDGET_KEYLESS;
  }

  /**
   * What a caller may spend in any 24 h: one or more `{kinds, allowed}`,
   * each the callers whose calls count against it and how many it allows.
   */
  function shares(kind, at) {
    const all = limit(at);
    const reserve = Math.floor(all * GNSS_RESERVE);
    const flights = {
      kinds: ['flights', 'mil', 'outer'],
      allowed: all - reserve,
    };
    if (kind === 'flights') return [flights];
    if (kind === 'gnss') return [{ kinds: ['gnss'], allowed: reserve }];
    if (kind === 'mil')
      return [flights, { kinds: KINDS, allowed: Math.floor(all * MIL_SHARE) }];
    if (kind === 'outer')
      // From the flights' paced share only: the rest is for new places.
      return [
        {
          kinds: flights.kinds,
          allowed: Math.floor(flights.allowed * PACED_SHARE),
        },
      ];
    throw new TypeError(`Unknown adsb.lol caller: ${kind}`);
  }

  function prune(at) {
    for (const slot of [state.calls, ...state.peers.values()])
      for (const minutes of Object.values(slot))
        for (const minute of minutes.keys())
          if (bucketLeavesAt(minute) <= at) minutes.delete(minute);
    for (const [slot, peer] of state.peers)
      if (!hasCalls(peer)) state.peers.delete(slot);
  }

  /** Every server's calls together, per key state, minute and caller. */
  function allCalls() {
    const sum = noCalls();
    for (const slot of [state.calls, ...state.peers.values()])
      for (const keyState of KEY_STATES)
        for (const [minute, row] of slot[keyState]) {
          const into = sum[keyState].get(minute) ?? emptyRow();
          for (const kind of KINDS) into[kind] += row[kind] ?? 0;
          sum[keyState].set(minute, into);
        }
    return sum;
  }

  /**
   * These callers' counted calls, every server's together, oldest minute
   * first: `[[minute, n]]`.
   */
  function counted(kinds, at) {
    prune(at);
    const keyState = keyed(at) ? 'keyed' : 'keyless';
    const byMinute = new Map();
    for (const slot of [state.calls, ...state.peers.values()])
      for (const [minute, byKind] of slot[keyState]) {
        let n = 0;
        for (const kind of kinds) n += byKind[kind] ?? 0;
        if (n > 0) byMinute.set(minute, (byMinute.get(minute) ?? 0) + n);
      }
    return [...byMinute].sort((a, b) => a[0] - b[0]);
  }

  /** When fewer than `allowed` of these rows are counted again. */
  function freesAt(rows, allowed, at) {
    let excess = total(rows) - allowed + 1;
    if (excess <= 0) return at;
    for (const [minute, n] of rows) {
      excess -= n;
      if (excess <= 0) return bucketLeavesAt(minute);
    }
    // A share of nothing never frees: ask again in a day.
    return at + WINDOW_MS;
  }

  /** The lock on the key state calls go with now, if any. */
  const lockNow = (at) => state.locks[keyed(at) ? 'keyed' : 'keyless'];

  /** The adsb.lol lock in force for the key state calls go with now, else 0. */
  function lockedUntil(at) {
    const lock = lockNow(at);
    return lock?.until > at ? lock.until : 0;
  }

  /** Take in saved locks, one per key state: the later one is kept. */
  function adoptLocks(saved, at) {
    // The formats before slots kept one lock, with the key state it held.
    const locks =
      saved.locks && typeof saved.locks === 'object'
        ? saved.locks
        : saved.lock
          ? { [saved.lock.keyed === true ? 'keyed' : 'keyless']: saved.lock }
          : {};
    for (const keyState of KEY_STATES) {
      const lock = locks[keyState];
      const until = Number.isFinite(lock?.until)
        ? Math.min(lock.until, at + LOCK_MAX_MS)
        : 0;
      if (until > at && !(state.locks[keyState]?.until >= until))
        state.locks[keyState] = {
          until,
          status: Number.isSafeInteger(lock.status) ? lock.status : 429,
        };
    }
  }

  /**
   * Take in the file when it changed since it was last read or written here
   * (another dev server, or this one before a restart): the other servers'
   * slots as the file has them, and the later lock of each key state. A file
   * whose slot for this server is not what it holds (or a write that
   * failed) is written again. Every check reads it first, and every change.
   */
  function refresh() {
    if (!file) return;
    takeOverLegacy();
    adopt(file.read());
    file.retry(() => {
      adopt(file.read());
      persist({ tries: 1 });
    });
  }

  /** Take in a file read: the others' slots, the locks, this one's check. */
  function adopt(saved) {
    if (saved && typeof saved === 'object') {
      const at = now();
      const peers = new Map();
      if (saved.slots && typeof saved.slots === 'object') {
        for (const [slot, calls] of Object.entries(saved.slots)) {
          const read = readCalls(calls, at);
          if (slot !== state.slot) {
            if (hasCalls(read)) peers.set(slot, read);
          } else {
            prune(at);
            if (
              JSON.stringify(writeCalls(read)) !==
              JSON.stringify(writeCalls(state.calls))
            )
              state.file.dirty = true;
          }
        }
        if (hasCalls(state.calls) && !(state.slot in saved.slots))
          state.file.dirty = true;
      } else {
        // A file of a format before slots: one more server's calls.
        const read = readCalls(saved.calls, at);
        if (hasCalls(read)) peers.set('saved', read);
      }
      state.peers = peers;
      adoptLocks(saved, at);
    }
  }

  /**
   * The checkout's own file of before is taken over, at this server's first
   * look, when the machine's file has no slot for it yet: its calls as one
   * more server's, and its lock. Two checkouts so both keep their day's.
   */
  function takeOverLegacy() {
    if (!legacyPath || state.file.legacyChecked) return;
    state.file.legacyChecked = true;
    const saved = readLegacyState(legacyPath);
    if (!saved) return;
    const slot = `checkout-${keyFingerprint(legacyPath)}`;
    file.locked(() => {
      adopt(file.read());
      if (state.peers.has(slot)) return;
      const at = now();
      const locks = JSON.stringify(state.locks);
      adoptLocks(saved, at);
      const read = readCalls(saved.calls, at);
      if (hasCalls(read)) state.peers.set(slot, read);
      if (hasCalls(read) || JSON.stringify(state.locks) !== locks) persist();
    });
  }

  /** Write every slot and the locks, never the key, after a change. */
  function persist({ tries } = {}) {
    if (!file) return;
    const at = now();
    prune(at);
    const live = (lock) => (lock?.until > at ? lock : null);
    const slots = Object.fromEntries(
      [...state.peers].map(([slot, calls]) => [slot, writeCalls(calls)]),
    );
    if (hasCalls(state.calls)) slots[state.slot] = writeCalls(state.calls);
    file.write(
      {
        version: 4,
        // Every slot's calls together, as the formats before slots kept them.
        calls: writeCalls(allCalls()),
        locks: {
          keyless: live(state.locks.keyless),
          keyed: live(state.locks.keyed),
        },
        slots,
      },
      { tries },
    );
  }

  /**
   * Make a change on the latest file and write it, under the file's lock, so
   * no other server changes it meanwhile; `changed(result)` says whether
   * there is anything to write.
   * @template T
   * @param {() => T} apply
   * @param {(result: T) => boolean} [changed]
   * @returns {T}
   */
  function change(apply, changed = () => true) {
    if (!file) return apply();
    return file.locked(() => {
      refresh();
      const result = apply();
      if (changed(result)) persist();
      return result;
    });
  }

  /** Count one call sent now, with a key or without; the ticket takes it back. */
  function count(kind, at, withKey) {
    const minutes = callsOf(withKey);
    const minute = minuteOf(at);
    const row = minutes.get(minute) ?? emptyRow();
    // A row an earlier version kept in this memory may lack a caller.
    row[kind] = (row[kind] ?? 0) + 1;
    minutes.set(minute, row);
    return { minutes, minute, kind };
  }

  /**
   * Take back a call that never reached adsb.lol: from this server's own
   * slot, which no other server writes, so it stays taken back.
   */
  function uncount({ minutes, minute, kind }) {
    change(
      () => {
        const row = minutes.get(minute);
        if (!row?.[kind]) return false;
        row[kind] -= 1;
        if (!KINDS.some((other) => row[other] > 0)) minutes.delete(minute);
        return true;
      },
      (taken) => taken,
    );
  }

  /**
   * Lock every path for the key state the refused call was sent with (a key
   * saved meanwhile has a quota and a lock of its own); resolves to the
   * lock's end.
   */
  function lockFor(ms, status, at, withKey) {
    const keyState = withKey ? 'keyed' : 'keyless';
    const until = at + clamp(ms, LOCK_MIN_MS, LOCK_MAX_MS);
    let longer = false;
    return change(
      () => {
        // Overlapping refusals keep the longest lock for one key state.
        const held = state.locks[keyState];
        if (held?.until >= until) return held.until;
        state.locks[keyState] = { until, status };
        longer = true;
        warn(
          `[adsb.lol] HTTP ${status}: no adsb.lol call until ${new Date(until).toISOString()}`,
        );
        return until;
      },
      () => longer,
    );
  }

  /**
   * Hold a caller back after a failed call: 60 s, doubling with each failure
   * in a row up to 15 min, or `atLeastMs` when that is longer.
   */
  function holdBack(kind, status, at, atLeastMs = 0) {
    const previous = holds.get(kind);
    const streak = (previous?.streak ?? 0) + 1;
    const backoff = Math.min(
      HOLD_LONGEST_MS,
      HOLD_FIRST_MS * 2 ** (streak - 1),
    );
    const until = Math.max(
      previous?.until ?? 0,
      at + Math.max(backoff, atLeastMs),
    );
    holds.set(kind, { until, status, streak });
    return until;
  }

  /**
   * May this caller ask adsb.lol now? null when it may, else why not and
   * until when: `{reason, until, status, retryAfterMs}`.
   * @param {'flights'|'gnss'|'mil'|'outer'} kind
   * @param {number} [at]
   */
  function admit(kind, at = now()) {
    refresh();
    const lock = lockedUntil(at);
    if (lock) {
      const status = lockNow(at).status;
      return { reason: 'locked', until: lock, status, retryAfterMs: lock - at };
    }
    let until = 0;
    for (const { kinds, allowed } of shares(kind, at)) {
      const rows = counted(kinds, at);
      if (total(rows) >= allowed)
        until = Math.max(until, freesAt(rows, allowed, at));
    }
    if (until)
      return { reason: 'budget', until, status: 429, retryAfterMs: until - at };
    const held = (caller) =>
      holds.get(caller)?.until > at ? holds.get(caller) : null;
    // The outer discs also wait while the flights are held after a failure.
    const hold = held(kind) ?? (kind === 'outer' ? held('flights') : null);
    if (hold)
      return {
        reason: 'cooldown',
        until: hold.until,
        status: hold.status,
        retryAfterMs: hold.until - at,
      };
    return null;
  }

  /**
   * Classify a non-OK answer: lock every path, leave a refused key out, or
   * hold the caller back. `sent` is the key state the call went out with.
   */
  async function refuse(kind, response, signal, sent) {
    const status = response.status;
    // Only a 403 is read, and only its start: it may speak of quota.
    const text = status === 403 ? await bodyStart(response, signal) : '';
    if (status !== 403) void response.body?.cancel().catch(() => {});
    const at = now();
    const asked = adsbLolRetryAfterMs(
      response.headers?.get?.('retry-after'),
      at,
    );
    if (
      status === 429 ||
      (status === 403 && /quota|rate[\s_-]?limit|too many requests/i.test(text))
    ) {
      const until = lockFor(asked ?? LOCK_DEFAULT_MS, status, at, sent.keyed);
      return refusalError({ reason: 'locked', until, status }, at);
    }
    if ((status === 401 || status === 403) && sent.keyed) {
      // The key itself was refused: the next calls go without it, at once,
      // and it is tried again once the refusal has run out.
      state.refusedKey = { print: sent.print, until: at + REFUSED_KEY_MS };
      warnOnce(
        'refused-key',
        `[adsb.lol] HTTP ${status}: the key was refused; check ADSBLOL_API_KEY. Asking without a key meanwhile`,
      );
      return refusalError({ reason: 'upstream', until: at, status }, at);
    }
    if (status === 401 || status === 403)
      warnOnce(
        `refused-keyless-${status}`,
        `[adsb.lol] HTTP ${status}: adsb.lol refused a request without a key`,
      );
    const until = holdBack(
      kind,
      status,
      at,
      status === 401 || status === 403
        ? REFUSED_KEY_MS
        : status >= 500 && asked !== null
          ? Math.min(asked, SERVER_RETRY_MAX_MS)
          : 0,
    );
    return refusalError({ reason: 'upstream', until, status }, at);
  }

  /**
   * Send one call to an adsb.lol path, if this caller may (else it throws an
   * AdsbLolRefusal). `read(response, signal)` reads, and may check, the OK
   * body within the same deadline. Every failure throws an AdsbLolRefusal
   * (its `cause` the error met) and, but for a refused key, holds the caller
   * back; a call that never reached adsb.lol is taken back from the count.
   * Only the requester's own abort is thrown as it came.
   * @param {'flights'|'gnss'|'mil'|'outer'} kind
   * @param {string} pathname e.g. `/v2/mil`
   * @param {{read?: (response: Response, signal: AbortSignal) => Promise<unknown>,
   *   timeoutMs?: number, userAgent?: string, signal?: AbortSignal}} [options]
   */
  async function request(
    kind,
    pathname,
    { read, timeoutMs = 10_000, userAgent, signal } = {},
  ) {
    const at = now();
    let key = '';
    let ticket = null;
    // Admitted and counted as one change, so two servers on the machine
    // never both spend the last call.
    const refused = change(
      () => {
        const why = admit(kind, at);
        if (why) return why;
        // The key state the call goes with is the one it counts, locks and
        // is refused under, whatever is saved before it answers.
        key = apiKey(at);
        // A sent call counts, whatever it answers.
        ticket = count(kind, at, key !== '');
        return null;
      },
      (why) => !why,
    );
    if (refused) throw refusalError(refused, at);
    const sent = { keyed: key !== '', print: key ? state.keyPrint : '' };
    const deadline = AbortSignal.timeout(timeoutMs);
    const requestSignal = signal
      ? AbortSignal.any([signal, deadline])
      : deadline;
    const failed = (error) => {
      const failedAt = now();
      const timedOut =
        error?.name === 'TimeoutError' ||
        (error?.name === 'AbortError' && deadline.aborted);
      const status = timedOut ? 504 : 502;
      const until = holdBack(kind, status, failedAt);
      return refusalError(
        { reason: timedOut ? 'timeout' : 'failed', until, status },
        failedAt,
        error,
      );
    };
    let response;
    try {
      response = await fetchImpl(`${ADSBLOL_ORIGIN}${pathname}`, {
        headers: {
          Accept: 'application/json',
          ...(userAgent ? { 'User-Agent': userAgent } : {}),
          ...(key ? { 'x-api-key': key } : {}),
        },
        redirect: 'error',
        signal: requestSignal,
      });
    } catch (error) {
      // The requester left: that is no failure of adsb.lol's.
      if (signal?.aborted) throw error;
      if (unreached(error)) uncount(ticket);
      throw failed(error);
    }
    if (!response.ok) throw await refuse(kind, response, requestSignal, sent);
    try {
      const value = read ? await read(response, requestSignal) : response;
      // A good answer lifts this caller's own hold.
      holds.delete(kind);
      return value;
    } catch (error) {
      if (signal?.aborted) throw error;
      throw failed(error);
    }
  }

  /**
   * The pace the calls counted allow, unclamped, and its even gap (the
   * paced share spread evenly over the window); both Infinity for a share
   * too small to pace. See gapMs.
   */
  function pace(kind, at) {
    const kinds = PACED_KINDS[kind];
    if (!kinds) throw new TypeError(`adsb.lol does not pace ${kind}`);
    const [{ allowed }] = shares(kind, at);
    const paced = Math.floor(allowed * PACED_SHARE);
    if (paced <= 0) return { gap: Infinity, even: Infinity };
    const rows = counted(kinds, at);
    // Paced calls that fit before the next counted minute leaves the window.
    let room = paced - total(rows);
    const even = WINDOW_MS / paced;
    let gap = even;
    for (const [minute, n] of rows) {
      const span = bucketLeavesAt(minute) - at;
      gap = Math.max(gap, room < 0 ? span : span / (room + 1));
      room += n;
    }
    return { gap, even };
  }

  /**
   * The least time between two calls for the same place (flights or GNSS):
   * never faster than 90 % of the caller's share spread evenly over the
   * window, and slower while the calls already counted would leave too
   * little of it before they leave the window. That is the exact bound: if
   * every later call for the place keeps this gap, no 24 h ever holds more
   * than the 90 %.
   * @param {'flights'|'gnss'} kind
   * @param {number} [at]
   */
  function gapMs(kind, at = now()) {
    refresh();
    const [least, most] = PACING[kind] ?? [];
    return clamp(pace(kind, at).gap, least, most);
  }

  /**
   * Whether a new place may be asked about at once: while the calls counted
   * keep the pace within NEW_PLACE_SLACK times its even gap, which spares
   * the rest of the paced share for the places already asked about. From an
   * empty window that lets a burst spend about half of it at once.
   * @param {'flights'|'gnss'} kind
   * @param {number} [at]
   */
  function roomForNew(kind, at = now()) {
    refresh();
    const { gap, even } = pace(kind, at);
    return Number.isFinite(gap) && gap <= even * NEW_PLACE_SLACK;
  }

  /**
   * Whether an outer disc of a whole view may be asked now (Swedish fork):
   * admitted (no lock, no hold of its own or of the flights', the flights'
   * paced share not spent), and only while a new place could be asked at
   * once (roomForNew): when the pace is too stretched for that, the places
   * around the point in view come first.
   * @param {number} [at]
   */
  function roomForOuter(at = now()) {
    return !admit('outer', at) && roomForNew('flights', at);
  }

  /**
   * The pace of a whole view (Swedish fork): the disc around the point in
   * view and the `outer` discs the view needs, nearest first, share the
   * flights' pace, the centre weighing CENTRE_WEIGHT outer discs. Together
   * they spend it as one place would (gapMs), so its exact bound holds for
   * them as well and the rest stays for new places. The view keeps the
   * nearest outer discs that are read again within OUTER_GAP_MAX_MS at that
   * pace, so the centre waits at most half as long, never past the flights'
   * longest gap. The centre is weighed against only the `live` outer discs,
   * those read on time, so outer discs that fail do not slow it: with none
   * its gap is the flights' own, as for one place.
   * @param {number} outer The outer discs the view needs.
   * @param {number} [at]
   * @param {(kept: number, outerMs: number) => number} [live] How many of the
   *   kept outer discs were read within their gap; all by default.
   * @returns {{kept: number, live: number, centreMs: number, outerMs: number}}
   *   How many outer discs are kept and live, and the gaps (`outerMs`
   *   Infinity with none kept).
   */
  function viewPace(outer, at = now(), live = (kept) => kept) {
    const unit = gapMs('flights', at);
    let kept = Math.max(0, Math.floor(outer) || 0);
    while (kept > 0 && unit * (CENTRE_WEIGHT + kept) > OUTER_GAP_MAX_MS)
      kept -= 1;
    if (!kept) return { kept, live: 0, centreMs: unit, outerMs: Infinity };
    const outerMs = unit * (CENTRE_WEIGHT + kept);
    const read = Math.min(kept, Math.max(0, Math.floor(live(kept, outerMs))));
    return {
      kept,
      live: read,
      centreMs: (unit * (CENTRE_WEIGHT + read)) / CENTRE_WEIGHT,
      outerMs,
    };
  }

  /**
   * What the budget stands at, for headers and logs: never the key. `used`
   * and `limit` are those of the key state calls go with now, every caller
   * together; `keyRefused` says a key is set that adsb.lol refused (calls go
   * without it meanwhile); `lockedUntil` is adsb.lol's own lock;
   * `nextResetHint` is when the oldest counted call leaves the window. Times
   * are epoch ms, or null.
   */
  function status(at = now()) {
    refresh();
    const rows = counted(KINDS, at);
    return {
      keyed: keyed(at),
      keyRefused: keyRefused(at),
      used: total(rows),
      limit: limit(at),
      lockedUntil: lockedUntil(at) || null,
      nextResetHint: rows.length ? bucketLeavesAt(rows[0][0]) : null,
    };
  }

  return {
    admit,
    request,
    gapMs,
    roomForNew,
    roomForOuter,
    viewPace,
    status,
    /**
     * Resolves once the last change is written (tests, shutdown); each is
     * written as it is made.
     */
    flush: () => Promise.resolve(),
  };
}

/**
 * The composition's transport: its memory lives on globalThis, one per file,
 * so every caller and every in-process restart of the dev server shares it.
 * @param {Parameters<typeof createAdsbLolUpstream>[0]} [options]
 */
export function sharedAdsbLolUpstream({ statePath = null, ...options } = {}) {
  const states = (globalThis[SHARED_STATES] ??= new Map());
  const key = statePath ?? '';
  if (!states.has(key)) states.set(key, newState());
  return createAdsbLolUpstream({
    ...options,
    statePath,
    state: states.get(key),
  });
}

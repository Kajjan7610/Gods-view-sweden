/**
 * The public alert banner (Swedish fork): while Krisinformation.se carries an
 * active VMA (Viktigt meddelande till allmänheten) anywhere in Sweden, a red
 * banner across the top of the app names it, its area and a link. Read every
 * two minutes, and at once when the page is looked at again after its last
 * read is that old; a closed alert stays closed for this page's life. An
 * alert that can no longer be confirmed stays, and says when it last was.
 */
import { getLocale, t } from '../i18n/index.js';

const POLL_MS = 2 * 60_000;
/** A turn this soon after a read (a look back at the page) asks nothing. */
const RECENT_READ_MS = 30_000;
/** A banner not confirmed for this long says when it last was. */
const UNCONFIRMED_MS = 5 * 60_000;

/** Swedish calendar day of a moment, to compare two. */
const swedishDay = (ms) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(ms);

/** "15:00" in Swedish time, with the day when it is not today's. */
const clock = (ms, nowMs) =>
  new Intl.DateTimeFormat(getLocale(), {
    timeZone: 'Europe/Stockholm',
    ...(swedishDay(ms) === swedishDay(nowMs)
      ? {}
      : { day: 'numeric', month: 'short' }),
    hour: '2-digit',
    minute: '2-digit',
  }).format(ms);

/**
 * When the proxy last read the answer (its `updatedAt`, milliseconds or an
 * ISO time), no later than `nowMs`; null when it does not say.
 */
function answerReadAt(body, nowMs) {
  const value = body?.updatedAt;
  const ms =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Date.parse(value)
        : NaN;
  return Number.isFinite(ms) && ms > 0 ? Math.min(ms, nowMs) : null;
}

/**
 * The banner's rows from /api/krisinformation, closed ones left out.
 * @param {object} body The route's answer.
 * @param {Set<string>} [closed] The alerts closed on this page.
 * @param {string} [note] Said under each row, as when it was last confirmed.
 */
export function bannerRows(body, closed = new Set(), note = '') {
  return (body?.vmas ?? [])
    .filter((message) => !closed.has(message.id))
    .map((message) => ({
      key: message.id,
      headline: message.headline,
      area: (message.areas ?? [])
        .map((area) =>
          area.type === 'Country' ? t('All of Sweden') : area.name,
        )
        .filter(Boolean)
        .slice(0, 3)
        .join(', '),
      url: message.web,
      note,
    }));
}

/** Own the banner; `publish` receives its rows (an empty list: none). */
export function createVmaBanner({
  publish,
  connect,
  fetchImpl = (...args) => globalThis.fetch(...args),
  documentRef = globalThis.document,
  now = () => Date.now(),
}) {
  let destroyed = false;
  let body = null;
  /**
   * When the alerts were last confirmed: by a fresh answer, or by the proxy's
   * last read that a stale answer names.
   */
  let confirmedAt = null;
  /** When this page last asked, so a quick look back asks nothing again. */
  let askedAt = -Infinity;
  let timer = null;
  const closed = new Set();

  /** "Updated 15:00" once the alerts shown are no longer fresh, else ''. */
  const note = () =>
    confirmedAt !== null &&
    (body?.stale === true || now() - confirmedAt > UNCONFIRMED_MS)
      ? t('Updated {time}', { time: clock(confirmedAt, now()) })
      : '';

  const render = () => {
    if (!destroyed) publish(bannerRows(body, closed, note()));
  };

  async function read() {
    if (documentRef?.visibilityState === 'hidden') return;
    askedAt = now();
    try {
      const response = await fetchImpl('/api/krisinformation');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      body = await response.json();
      if (body?.stale !== true) confirmedAt = now();
      else {
        // The proxy's last known answer confirms nothing new: it is as old
        // as the proxy's last read, and without that time it shows none
        // rather than the time this page asked.
        const readAt = answerReadAt(body, now());
        if (readAt !== null && (confirmedAt === null || readAt > confirmedAt))
          confirmedAt = readAt;
      }
    } catch (error) {
      console.warn('[VmaBanner] read failed:', error?.message || error);
    }
    // Also after a failure: the alert stays, and its age begins to show.
    render();
  }

  // Looked at again after being hidden: read now, not at the next turn,
  // unless the last read is younger than a turn.
  const onVisible = () => {
    if (documentRef?.visibilityState !== 'hidden' && now() - askedAt >= POLL_MS)
      void read();
  };
  documentRef?.addEventListener?.('visibilitychange', onVisible);

  void read();
  timer = setInterval(() => {
    if (now() - askedAt >= RECENT_READ_MS) void read();
  }, POLL_MS);
  const disconnect = connect({
    close(id) {
      closed.add(id);
      render();
    },
  });

  return {
    destroy() {
      destroyed = true;
      clearInterval(timer);
      documentRef?.removeEventListener?.('visibilitychange', onVisible);
      disconnect?.();
      publish([]);
    },
  };
}

// Swedish fork: what a failed upstream read says in a log line. Node's
// fetch rejects with no more than "fetch failed" and keeps why in its
// cause's code (a connection refused or timed out, a name that did not
// resolve). That code is added; never the cause's message, which may name
// the address, nor a URL or a key.

/** A code such as ECONNREFUSED or UND_ERR_CONNECT_TIMEOUT, nothing else. */
const CODE = /^[A-Z][A-Z0-9_]{1,40}$/;

/**
 * An error's message for a log line, with its cause's code when it has one:
 * "fetch failed (UND_ERR_CONNECT_TIMEOUT)".
 * @param {unknown} error
 * @returns {string}
 */
export function failureText(error) {
  const message = String(error?.message || error);
  const cause = error?.cause;
  // A connection tried over several addresses fails with them all.
  const code = cause?.code ?? cause?.errors?.[0]?.code;
  return typeof code === 'string' && CODE.test(code) && !message.includes(code)
    ? `${message} (${code})`
    : message;
}

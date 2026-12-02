// Swedish fork: a failed upstream read's log line says why, by its cause's
// code, and never the address the cause's message names.
import assert from 'node:assert/strict';
import test from 'node:test';
import { failureText } from './failure.js';

/** fetch() as undici rejects it when the connection fails. */
const fetchFailed = (cause) => new TypeError('fetch failed', { cause });

test("a fetch failure names its cause's code, never its message", () => {
  const timeout = fetchFailed(
    Object.assign(
      new Error('Connect Timeout Error (attempted address: 10.0.0.1:443)'),
      { code: 'UND_ERR_CONNECT_TIMEOUT' },
    ),
  );
  assert.equal(failureText(timeout), 'fetch failed (UND_ERR_CONNECT_TIMEOUT)');
  const refused = fetchFailed(
    Object.assign(new AggregateError([], 'connect failed'), {
      errors: [Object.assign(new Error('x'), { code: 'ECONNREFUSED' })],
    }),
  );
  assert.equal(failureText(refused), 'fetch failed (ECONNREFUSED)');
});

test('other failures read as before', () => {
  assert.equal(failureText(new Error('upstream HTTP 503')), 'upstream HTTP 503');
  assert.equal(failureText('plain'), 'plain');
  assert.equal(failureText(undefined), 'undefined');
  // A code already said, or one that is no code, is not added.
  const said = Object.assign(new Error('connect ECONNRESET'), {
    cause: { code: 'ECONNRESET' },
  });
  assert.equal(failureText(said), 'connect ECONNRESET');
  const odd = new Error('fetch failed', {
    cause: { code: 'https://example.test/?key=secret' },
  });
  assert.equal(failureText(odd), 'fetch failed');
});

// One guard around every provider plugin's middleware (Swedish fork). Connect
// ignores the promise an async handler returns, so a handler that rejects (as
// `new URL(req.url, …)` does on a request target like `//[`) is an unhandled
// rejection, and Node ends the dev or preview server for it. Wrapped once,
// where the provider plugins are assembled (local.js), a handler that throws
// or rejects is answered instead: 400 when the request's URL cannot be read
// (or a %-escape in it decoded), else 500, and a response already under way
// is cut off. A request that succeeds passes through untouched: the same
// handler call, `next` and return value.

const SERVER_HOOKS = ['configureServer', 'configurePreviewServer'];
/**
 * Headers a handler may have set for the body it meant to send; they would
 * misdescribe the guard's. Every other header stays, the API headers set
 * before any route runs (build/vite.js) among them.
 */
const BODY_HEADERS = ['content-length', 'content-encoding', 'content-range'];

/** An error's code or name, never its message: that may carry a key. */
const errorCode = (error) =>
  String(error?.code || error?.name || 'error').slice(0, 64);

/** Answer a request its handler failed on, unless the answer is under way. */
function answerFailure(res, error) {
  try {
    if (res.destroyed || res.writableEnded) return;
    // Half an answer sent: cut it off rather than let it pass as whole.
    if (res.headersSent) {
      res.destroy?.();
      return;
    }
    for (const name of BODY_HEADERS) res.removeHeader?.(name);
    // A URL that cannot be parsed, or a %-escape that cannot be decoded.
    const badRequest =
      error?.code === 'ERR_INVALID_URL' || error instanceof URIError;
    res.writeHead(badRequest ? 400 : 500, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    res.end(
      JSON.stringify({ error: badRequest ? 'bad_request' : 'internal_error' }),
    );
  } catch {
    res.destroy?.();
  }
}

/**
 * `handle` guarded: a synchronous throw or a rejected promise is answered,
 * and said in one line with the route and the error's code (never the URL
 * or its query). Once the handler has passed the request on, the response
 * is the next handler's and the failure is only said. Error handlers (four
 * arguments) and mounted apps are left as given, for connect to call.
 */
function guardMiddleware(handle, route) {
  if (
    typeof handle !== 'function' ||
    handle.length >= 4 ||
    typeof handle.handle === 'function'
  )
    return handle;
  return function guardedMiddleware(req, res, next) {
    let passedOn = false;
    const onward =
      typeof next === 'function'
        ? (...args) => {
            passedOn = true;
            return next(...args);
          }
        : next;
    const failed = (error) => {
      console.warn(
        `[providers] ${route}: request failed (${errorCode(error)})`,
      );
      if (!passedOn) answerFailure(res, error);
    };
    let result;
    try {
      result = handle.call(this, req, res, onward);
    } catch (error) {
      failed(error);
      return undefined;
    }
    if (typeof result?.then === 'function')
      Promise.resolve(result).catch(failed);
    return result;
  };
}

/** `middlewares` whose `use` guards each handler it is given. */
function guardMiddlewares(middlewares) {
  let guarded;
  function use(...args) {
    const at = typeof args[0] === 'string' ? 1 : 0;
    args[at] = guardMiddleware(args[at], at ? args[0] : '/');
    const result = middlewares.use(...args);
    // Chained calls stay guarded.
    return result === middlewares ? guarded : result;
  }
  guarded = new Proxy(middlewares, {
    get: (target, key) => (key === 'use' ? use : Reflect.get(target, key)),
  });
  return guarded;
}

/**
 * The server a hook is given, with guarded `middlewares`; everything else is
 * the server's own. A post hook the plugin returns registers through it too.
 */
function guardServer(server) {
  if (server === null || typeof server !== 'object') return server;
  let raw;
  let guarded;
  return new Proxy(server, {
    get(target, key) {
      const value = Reflect.get(target, key);
      if (key !== 'middlewares' || typeof value?.use !== 'function')
        return value;
      if (value !== raw) [raw, guarded] = [value, guardMiddlewares(value)];
      return guarded;
    },
  });
}

/** `hook` (a function, or Vite's `{order, handler}`) given a guarded server. */
function guardHook(hook) {
  const guard = (handler) =>
    function guardedHook(server) {
      return handler.call(this, guardServer(server));
    };
  if (typeof hook === 'function') return guard(hook);
  if (typeof hook?.handler === 'function')
    return { ...hook, handler: guard(hook.handler) };
  return hook;
}

/**
 * A provider plugin whose dev and preview server middleware answers a
 * request it throws or rejects on instead of ending the server. A hook the
 * plugin lacks stays absent; every other field is kept as it is.
 */
export function guardProviderPlugin(plugin) {
  const guarded = { ...plugin };
  for (const name of SERVER_HOOKS)
    if (plugin[name] !== undefined) guarded[name] = guardHook(plugin[name]);
  return guarded;
}

// One guard around every provider plugin's middleware (Swedish fork): a
// request a handler throws or rejects on is answered, never left as an
// unhandled rejection that ends the dev or preview server; a request that
// succeeds passes through untouched.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { guardProviderPlugin } from './guardMiddleware.js';
import { localProviderPlugins } from '../local.js';

/** A response as handlers use it, with Node's bookkeeping. */
function response() {
  const headers = new Map();
  return {
    statusCode: 200,
    headersSent: false,
    writableEnded: false,
    destroyed: false,
    body: '',
    setHeader(name, value) {
      headers.set(name.toLowerCase(), value);
    },
    removeHeader(name) {
      headers.delete(name.toLowerCase());
    },
    header: (name) => headers.get(name.toLowerCase()),
    writeHead(status, extra = {}) {
      this.statusCode = status;
      for (const [name, value] of Object.entries(extra))
        headers.set(name.toLowerCase(), value);
      this.headersSent = true;
      return this;
    },
    write(chunk) {
      this.headersSent = true;
      this.body += chunk;
      return true;
    },
    end(chunk = '') {
      this.headersSent = true;
      this.body += chunk;
      this.writableEnded = true;
    },
    destroy() {
      this.destroyed = true;
    },
  };
}

/** Register a plugin's middleware as the dev (or preview) server would. */
function mount(plugin, hook = 'configureServer') {
  const routes = new Map();
  const httpServer = { name: 'the server' };
  const middlewares = {
    use(route, handle) {
      routes.set(route, handle);
      return this;
    },
  };
  const post = plugin[hook]({ middlewares, httpServer });
  return { routes, post, httpServer };
}

/** One request as connect makes it: what the handler returns is not awaited. */
async function request(handle, url = '/', headers = {}) {
  const res = response();
  for (const [name, value] of Object.entries(headers))
    res.setHeader(name, value);
  const passed = [];
  const returned = handle(
    { method: 'GET', url, headers: {}, socket: {} },
    res,
    (...args) => passed.push(args),
  );
  // A rejection settles, and Node reports it if no one handles it.
  await new Promise((resolve) => setImmediate(resolve));
  return { res, passed, returned };
}

/** Rejections no one handled while the test ran. */
function unhandled(t) {
  const seen = [];
  const listener = (reason) => seen.push(reason);
  process.on('unhandledRejection', listener);
  t.after(() => process.off('unhandledRejection', listener));
  return seen;
}

function quietWarnings(t) {
  const lines = [];
  t.mock.method(console, 'warn', (...args) => lines.push(args.join(' ')));
  return lines;
}

const plugin = (handle, route = '/api/test') =>
  guardProviderPlugin({
    name: 'test',
    configureServer({ middlewares }) {
      middlewares.use(route, handle);
    },
  });

test('a request URL that cannot be read is answered 400, and said without the URL', async (t) => {
  const rejections = unhandled(t);
  const lines = quietWarnings(t);
  const { routes } = mount(
    plugin(async (req, res) => {
      const url = new URL(req.url, 'http://x');
      res.end(url.pathname);
    }, '/api/smhi-weather'),
  );
  const { res, passed } = await request(
    routes.get('/api/smhi-weather'),
    '//[?key=secret',
  );
  assert.equal(res.statusCode, 400);
  assert.equal(res.header('Content-Type'), 'application/json');
  assert.equal(res.header('Cache-Control'), 'no-store');
  assert.deepEqual(JSON.parse(res.body), { error: 'bad_request' });
  assert.deepEqual(passed, []);
  assert.deepEqual(rejections, []);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /\/api\/smhi-weather/);
  assert.match(lines[0], /ERR_INVALID_URL/);
  assert.doesNotMatch(lines[0], /secret|\/\/\[/);
});

test('a broken %-escape in the request is answered 400, thrown or rejected', async (t) => {
  const rejections = unhandled(t);
  const lines = quietWarnings(t);
  for (const handle of [
    (req, res) => res.end(decodeURIComponent(req.url)),
    async (req, res) => res.end(decodeURIComponent(req.url)),
  ]) {
    const { res, passed } = await request(
      mount(plugin(handle)).routes.get('/api/test'),
      '/%E0%A4%A?key=secret',
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.header('Cache-Control'), 'no-store');
    assert.deepEqual(JSON.parse(res.body), { error: 'bad_request' });
    assert.deepEqual(passed, []);
  }
  assert.deepEqual(rejections, []);
  assert.equal(lines.length, 2);
  assert.ok(lines.every((line) => /\/api\/test: .*URIError/.test(line)));
  assert.ok(lines.every((line) => !/secret|%E0/.test(line)));
});

test('a handler that rejects or throws is answered 500, without its message', async (t) => {
  const rejections = unhandled(t);
  const lines = quietWarnings(t);
  for (const handle of [
    async () => {
      throw new Error('upstream said key=secret');
    },
    () => {
      throw new RangeError('key=secret');
    },
    // Half a response set up, then the failure: the answer is the guard's.
    async (req, res) => {
      res.setHeader('Content-Length', '9999');
      res.setHeader('Content-Encoding', 'gzip');
      throw Object.assign(new Error('key=secret'), { code: 'ECONNRESET' });
    },
  ]) {
    const { res, passed, returned } = await request(
      mount(plugin(handle)).routes.get('/api/test'),
      '/',
      // As build/vite.js sets them on every API answer before any route.
      { 'X-Content-Type-Options': 'nosniff' },
    );
    assert.equal(res.statusCode, 500);
    assert.deepEqual(JSON.parse(res.body), { error: 'internal_error' });
    assert.equal(res.header('Cache-Control'), 'no-store');
    assert.equal(res.header('Content-Length'), undefined);
    assert.equal(res.header('Content-Encoding'), undefined);
    assert.equal(res.header('X-Content-Type-Options'), 'nosniff');
    assert.deepEqual(passed, [], 'never passed on as well');
    // A rejected promise is still returned as it was; a throw returns nothing.
    if (returned) await assert.rejects(returned);
  }
  assert.deepEqual(rejections, []);
  assert.equal(lines.length, 3);
  assert.ok(lines.every((line) => line.includes('/api/test')));
  assert.match(lines[0], /\bError\b/);
  assert.match(lines[1], /RangeError/);
  assert.match(lines[2], /ECONNRESET/);
  assert.ok(lines.every((line) => !line.includes('secret')));
});

test('a response under way is cut off; one passed on is left to the next handler', async (t) => {
  const rejections = unhandled(t);
  quietWarnings(t);
  const started = await request(
    mount(
      plugin(async (req, res) => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.write('{"half":');
        throw new Error('broken');
      }),
    ).routes.get('/api/test'),
  );
  assert.equal(started.res.statusCode, 200);
  assert.equal(started.res.body, '{"half":');
  assert.equal(started.res.destroyed, true);
  const passedOn = await request(
    mount(
      plugin(async (req, res, next) => {
        next();
        throw new Error('after next');
      }),
    ).routes.get('/api/test'),
  );
  assert.deepEqual(passedOn.passed, [[]]);
  assert.equal(passedOn.res.headersSent, false);
  assert.equal(passedOn.res.destroyed, false);
  assert.deepEqual(rejections, []);
});

test('requests that succeed pass through untouched', async (t) => {
  const rejections = unhandled(t);
  const lines = quietWarnings(t);
  const value = Promise.resolve('done');
  const routes = mount(
    guardProviderPlugin({
      name: 'test',
      configureServer({ middlewares }) {
        middlewares.use('/api/answers', async (req, res) => {
          res.writeHead(201, { 'X-Test': 'yes' });
          res.end('ok');
        });
        middlewares.use('/api/passes', (req, res, next) => next('route'));
        middlewares.use('/api/returns', () => value);
      },
    }),
  ).routes;
  const answered = await request(routes.get('/api/answers'));
  assert.equal(answered.res.statusCode, 201);
  assert.equal(answered.res.header('X-Test'), 'yes');
  assert.equal(answered.res.body, 'ok');
  assert.deepEqual((await request(routes.get('/api/passes'))).passed, [
    ['route'],
  ]);
  assert.equal((await request(routes.get('/api/returns'))).returned, value);
  // Without a `next` (a test calling the handler) the handler sees none.
  let seen;
  const bare = mount(
    plugin((req, res, next) => {
      seen = next;
      res.end();
    }),
  ).routes.get('/api/test');
  bare({ method: 'GET', url: '/' }, response());
  assert.equal(seen, undefined);
  // Error handlers and mounted apps are connect's to call, as given.
  const errorHandler = (error, req, res, next) => next(error);
  const app = Object.assign(() => {}, { handle() {} });
  const kept = mount(
    guardProviderPlugin({
      name: 'test',
      configureServer({ middlewares }) {
        middlewares.use('/api/error', errorHandler);
        middlewares.use('/api/app', app);
      },
    }),
  ).routes;
  assert.equal(kept.get('/api/error'), errorHandler);
  assert.equal(kept.get('/api/app'), app);
  assert.deepEqual(rejections, []);
  assert.deepEqual(lines, []);
});

test('the preview server, a post hook and an ordered hook are guarded; the plugin keeps the rest', async (t) => {
  const rejections = unhandled(t);
  quietWarnings(t);
  const fail = async (req) => new URL(req.url, 'http://x');
  const closeBundle = () => {};
  const apply = () => true;
  let seenServer;
  const guarded = guardProviderPlugin({
    name: 'hooks',
    apply,
    closeBundle,
    configureServer(server) {
      seenServer = server;
      return () => server.middlewares.use('/api/late', fail);
    },
    configurePreviewServer: {
      order: 'pre',
      handler({ middlewares }) {
        middlewares.use('/api/preview', fail);
      },
    },
  });
  assert.equal(guarded.name, 'hooks');
  assert.equal(guarded.apply, apply);
  assert.equal(guarded.closeBundle, closeBundle);
  assert.equal(guarded.configurePreviewServer.order, 'pre');
  const dev = mount(guarded);
  assert.equal(seenServer.httpServer, dev.httpServer, 'the rest of the server');
  assert.equal(dev.routes.size, 0);
  dev.post();
  const late = await request(dev.routes.get('/api/late'), '//[');
  assert.equal(late.res.statusCode, 400);
  const preview = mount(
    { configurePreviewServer: guarded.configurePreviewServer.handler },
    'configurePreviewServer',
  );
  assert.equal(
    (await request(preview.routes.get('/api/preview'), '//[')).res.statusCode,
    400,
  );
  // A hook a plugin does not have stays absent.
  const devOnly = guardProviderPlugin({ name: 'dev', configureServer() {} });
  assert.equal('configurePreviewServer' in devOnly, false);
  assert.deepEqual(rejections, []);
});

test('the assembled provider plugins answer a malformed request instead of ending the server', async (t) => {
  const rejections = unhandled(t);
  const lines = quietWarnings(t);
  const dir = await mkdtemp(path.join(tmpdir(), 'gev-guard-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const plugins = localProviderPlugins({
    nominatimStorageDir: dir,
    adsbLolBudgetFile: path.join(dir, 'adsblol-budget.json'),
    celestrakPolicyFile: path.join(dir, 'celestrak-policy.json'),
  });
  const routes = new Map();
  const middlewares = { use: (route, handle) => routes.set(route, handle) };
  // Fork routes that read the request URL before anything else.
  for (const name of ['smhi-weather', 'smhi-air-quality', 'power-grid'])
    plugins.find((p) => p.name === name).configureServer({ middlewares });
  // A real socket and response; the routing is connect's in miniature.
  const server = createServer((req, res) => {
    const route = [...routes.keys()].find((key) => req.url.startsWith(key));
    req.url = req.url.slice(route.length) || '/';
    routes.get(route)(req, res, () => {
      res.statusCode = 404;
      res.end();
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  assert.equal(routes.size, 3);
  for (const route of routes.keys()) {
    const answer = await fetch(`${origin}${route}//[`, {
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(answer.status, 400, route);
    assert.equal(answer.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await answer.json(), { error: 'bad_request' });
  }
  assert.deepEqual(rejections, []);
  assert.equal(lines.length, 3);
});

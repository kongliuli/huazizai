import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function createMockCacheStorage() {
  const buckets = new Map();
  const stats = {
    openCalls: 0,
    hasCalls: 0,
    deleteCalls: 0,
    keysCalls: 0,
    matchCalls: 0,
    putCalls: 0,
    openByName: new Map(),
    matchByBucket: new Map(),
  };

  function makeHandle(name) {
    const reqUrl = (req) => typeof req === 'string' ? req : (req.url || req.href);
    return {
      async match(req) {
        stats.matchCalls++;
        stats.matchByBucket.set(name, (stats.matchByBucket.get(name) || 0) + 1);
        const store = buckets.get(name);
        if (!store) return undefined;
        const url = reqUrl(req);
        const resp = store.get(url);
        return resp ? resp.clone() : undefined;
      },
      async put(req, resp) {
        stats.putCalls++;
        let store = buckets.get(name);
        if (!store) {
          store = new Map();
          buckets.set(name, store);
        }
        const url = reqUrl(req);
        store.set(url, resp.clone());
      },
      async delete(req) {
        const store = buckets.get(name);
        if (!store) return false;
        const url = reqUrl(req);
        return store.delete(url);
      },
      async keys() {
        const store = buckets.get(name);
        if (!store) return [];
        return Array.from(store.keys(), u => ({ url: u }));
      },
    };
  }

  const caches = {
    async open(name) {
      stats.openCalls++;
      stats.openByName.set(name, (stats.openByName.get(name) || 0) + 1);
      if (!buckets.has(name)) buckets.set(name, new Map());
      return makeHandle(name);
    },
    async has(name) {
      stats.hasCalls++;
      return buckets.has(name);
    },
    async delete(name) {
      stats.deleteCalls++;
      return buckets.delete(name);
    },
    async keys() {
      stats.keysCalls++;
      return Array.from(buckets.keys());
    },
  };

  function resetStats() {
    stats.openCalls = 0;
    stats.hasCalls = 0;
    stats.deleteCalls = 0;
    stats.keysCalls = 0;
    stats.matchCalls = 0;
    stats.putCalls = 0;
    stats.openByName.clear();
    stats.matchByBucket.clear();
  }

  return { caches, buckets, stats, resetStats };
}

function loadWorker({ scope = 'https://example.test/', fetchImpl, clientsMap = new Map() } = {}) {
  const { caches, buckets, stats, resetStats } = createMockCacheStorage();
  const listeners = new Map();
  let skipWaitingCalled = false;
  let claimCalled = false;
  const fetchCalls = [];

  const selfObj = {
    registration: { scope },
    clients: {
      async claim() {
        claimCalled = true;
      },
      async get(id) {
        return clientsMap.get(id) || null;
      },
    },
    async skipWaiting() {
      skipWaitingCalled = true;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
  };

  const wrappedFetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    fetchCalls.push({ url, init, request: input });
    if (fetchImpl) return fetchImpl(input, init);
    return new Response('network:' + url, { status: 200, headers: { 'content-type': 'text/plain' } });
  };

  const sandbox = {
    self: selfObj,
    caches,
    fetch: wrappedFetch,
    URL,
    Response,
    Headers,
    Request,
    console,
  };
  sandbox.globalThis = sandbox;

  const code = fs.readFileSync(path.join(repoRoot, 'worker.js'), 'utf8');
  vm.runInNewContext(code, sandbox, { filename: 'worker.js' });

  async function dispatchInstall() {
    const promises = [];
    for (const fn of listeners.get('install') || []) {
      fn({ waitUntil(p) { promises.push(p); } });
    }
    await Promise.all(promises);
  }

  async function dispatchActivate() {
    const promises = [];
    for (const fn of listeners.get('activate') || []) {
      fn({ waitUntil(p) { promises.push(p); } });
    }
    await Promise.all(promises);
  }

  async function dispatchMessage(data) {
    let reply = null;
    const port = { postMessage(msg) { reply = msg; } };
    for (const fn of listeners.get('message') || []) {
      fn({ data, ports: [port] });
    }
    return reply;
  }

  async function dispatchFetch(url, { method = 'GET', mode = 'cors', cache = 'default', referrer = '', clientId = '', headers = {} } = {}) {
    const reqHeaders = new Headers(headers);
    const req = {
      url,
      method,
      mode,
      cache,
      referrer,
      headers: reqHeaders,
    };
    let responded = false;
    let responsePromise = null;
    for (const fn of listeners.get('fetch') || []) {
      fn({
        request: req,
        clientId,
        respondWith(p) {
          responded = true;
          responsePromise = p;
        },
      });
    }
    if (!responded) return { intercepted: false, response: null };
    return { intercepted: true, response: await responsePromise };
  }

  async function seedPack(id, bucketName, files, readyHeaders = {}) {
    const meta = await caches.open('hzz-pouch-shell-1');
    await meta.put(scope + 'pocket/ready-' + id, new Response(bucketName, { headers: readyHeaders }));
    const pack = await caches.open(bucketName);
    for (const [relPath, body] of Object.entries(files)) {
      const resp = body instanceof Response ? body : new Response(body, { status: 200, headers: { 'content-type': 'text/plain' } });
      await pack.put(scope + relPath, resp);
    }
  }

  return {
    scope,
    caches,
    buckets,
    stats,
    resetStats,
    fetchCalls,
    clientsMap,
    dispatchInstall,
    dispatchActivate,
    dispatchMessage,
    dispatchFetch,
    seedPack,
    get skipWaitingCalled() { return skipWaitingCalled; },
    get claimCalled() { return claimCalled; },
  };
}

test('worker.js install precaches front shell assets including root scripts and guards bad/HTML responses', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async (url) => {
      if (url.endsWith('pocket/shelf.js')) {
        // Captive portal returning HTML for a JS asset -> must be rejected
        return new Response('<html>captive portal</html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      if (url.endsWith('pocket/icon512.png')) {
        // Transient 503 miss -> must not block install or be cached
        return new Response('unavailable', { status: 503 });
      }
      if (url.endsWith('pocket/icon192.png')) {
        // Simulated opaque response -> must not be cached
        return { ok: true, type: 'opaque', headers: new Headers(), clone() { return this; } };
      }
      if (url.endsWith('pocket/works.js')) {
        throw new Error('network error');
      }
      const isHtml = url.endsWith('.html');
      return new Response('ok:' + url, {
        status: 200,
        headers: { 'content-type': isHtml ? 'text/html' : 'application/javascript' },
      });
    },
  });

  await worker.dispatchInstall();
  assert.equal(worker.skipWaitingCalled, true, 'skipWaiting should run even with transient misses');

  const meta = await worker.caches.open('hzz-pouch-shell-1');
  // Core shell files including newly aligned support.js, return.js, selection.js must be cached
  for (const okFile of ['pocket/index.html', 'pocket/archive.js', 'pocket/storage.js', 'support.js', 'return.js', 'selection.js']) {
    const cached = await meta.match(scope + okFile);
    assert.ok(cached, `expected ${okFile} to be precached`);
  }
  // Guarded responses must NOT be cached
  assert.equal(await meta.match(scope + 'pocket/shelf.js'), undefined, 'HTML response for JS must not be cached');
  assert.equal(await meta.match(scope + 'pocket/icon512.png'), undefined, '503 response must not be cached');
  assert.equal(await meta.match(scope + 'pocket/icon192.png'), undefined, 'opaque response must not be cached');
  assert.equal(await meta.match(scope + 'pocket/works.js'), undefined, 'rejected fetch must not be cached');
});

test('worker.js supports hyphenated and numeric app slugs both cache-first and offline', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async () => { throw new Error('offline'); },
  });

  await worker.seedPack('chat-stories', 'hzz-pouch-chat-stories-1-v1', {
    'apps/chat-stories/index.html': '<h1>chat stories</h1>',
    'apps/chat-stories/script.js': 'console.log(1);',
  });
  await worker.seedPack('app-2', 'hzz-pouch-app-2-1-v1', {
    'apps/app-2/index.html': '<h1>app 2</h1>',
  });

  const r1 = await worker.dispatchFetch(scope + 'apps/chat-stories/', { mode: 'navigate' });
  assert.equal(r1.intercepted, true);
  assert.equal(await r1.response.text(), '<h1>chat stories</h1>');

  const r2 = await worker.dispatchFetch(scope + 'apps/app-2/index.html');
  assert.equal(await r2.response.text(), '<h1>app 2</h1>');
  assert.equal(worker.fetchCalls.length, 0, 'cache-first should serve installed hyphenated/numeric packs without network');
});

test('worker.js maps quiz and pair to tongpin for both apps/* and shared/* requests', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async () => { throw new Error('offline'); },
  });

  await worker.seedPack('tongpin', 'hzz-pouch-tongpin-1-v1', {
    'apps/quiz/index.html': 'quiz-html',
    'apps/pair/index.html': 'pair-html',
    'shared/runtime.js': 'tongpin-shared-runtime',
  });

  // apps/quiz/ and apps/pair/
  const quizRes = await worker.dispatchFetch(scope + 'apps/quiz/', { mode: 'navigate' });
  assert.equal(await quizRes.response.text(), 'quiz-html');

  const pairRes = await worker.dispatchFetch(scope + 'apps/pair/', { mode: 'navigate' });
  assert.equal(await pairRes.response.text(), 'pair-html');

  // shared/* via client.url = apps/quiz/
  worker.clientsMap.set('client-quiz', { url: scope + 'apps/quiz/index.html' });
  const sharedQuiz = await worker.dispatchFetch(scope + 'shared/runtime.js', { clientId: 'client-quiz' });
  assert.equal(await sharedQuiz.response.text(), 'tongpin-shared-runtime');

  // shared/* via req.referrer = apps/pair/
  const sharedPair = await worker.dispatchFetch(scope + 'shared/runtime.js', { referrer: scope + 'apps/pair/index.html' });
  assert.equal(await sharedPair.response.text(), 'tongpin-shared-runtime');
});

test('worker.js falls back to ready packs in common when shared/* has empty client and referrer', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async () => { throw new Error('offline'); },
  });

  await worker.seedPack('film', 'hzz-pouch-film-1-v1', {
    'shared/archive.js': 'film-archive-js',
  });

  // Empty clientId and empty referrer -> scans ready packs in common
  const res = await worker.dispatchFetch(scope + 'shared/archive.js', { clientId: '', referrer: '' });
  assert.equal(await res.response.text(), 'film-archive-js');

  // Non-app caller (pocket/) must NOT cross-serve from an app pack when online
  const workerOnline = loadWorker({
    scope,
    fetchImpl: async (req) => new Response('fresh-network:' + req.url, { status: 200 }),
  });
  await workerOnline.seedPack('film', 'hzz-pouch-film-1-v1', {
    'shared/archive.js': 'film-archive-js',
  });
  workerOnline.clientsMap.set('pocket-client', { url: scope + 'pocket/index.html' });
  const pocketRes = await workerOnline.dispatchFetch(scope + 'shared/archive.js', { clientId: 'pocket-client' });
  assert.equal(await pocketRes.response.text(), 'fresh-network:' + scope + 'shared/archive.js');
});

test('worker.js serves installed pack cache-first with 1 cache.match() per warm hit and zero network calls', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({ scope });

  const files = {};
  for (let i = 0; i < 20; i++) {
    files[`apps/shijing/portraits/p-${i}.jpg`] = `img-${i}`;
  }
  await worker.seedPack('shijing', 'hzz-pouch-shijing-1-v1', files);
  worker.resetStats();

  // First lookup warms the in-memory common + pack handle cache
  const first = await worker.dispatchFetch(scope + 'apps/shijing/portraits/p-0.jpg');
  assert.equal(await first.response.text(), 'img-0');
  assert.equal(worker.fetchCalls.length, 0);

  // Reset counters and run 19 warm lookups
  worker.resetStats();
  for (let i = 1; i < 20; i++) {
    const res = await worker.dispatchFetch(scope + `apps/shijing/portraits/p-${i}.jpg`);
    assert.equal(await res.response.text(), `img-${i}`);
  }

  assert.equal(worker.fetchCalls.length, 0, 'warm pack hits must make zero network requests');
  assert.equal(worker.stats.openCalls, 0, 'warm pack hits must make zero caches.open() calls');
  assert.equal(worker.stats.hasCalls, 0, 'warm pack hits must make zero caches.has() calls');
  assert.equal(worker.stats.matchCalls, 19, 'warm pack hits must make exactly 1 cache.match() per asset');
  assert.equal(worker.stats.matchByBucket.get('hzz-pouch-shell-1') || 0, 0, 'warm pack hits must not query common shell cache');
});

test('worker.js keeps pocket/, exhibit/, and root navigation network-first with offline fallback', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async (req) => new Response('live:' + req.url, { status: 200 }),
  });

  const meta = await worker.caches.open('hzz-pouch-shell-1');
  await meta.put(scope + 'pocket/collection.js', new Response('cached-collection'));
  await meta.put(scope + 'exhibit/shijing-small.webp', new Response('cached-thumb'));

  const col = await worker.dispatchFetch(scope + 'pocket/collection.js');
  assert.equal(await col.response.text(), 'live:' + scope + 'pocket/collection.js');

  const thumb = await worker.dispatchFetch(scope + 'exhibit/shijing-small.webp');
  assert.equal(await thumb.response.text(), 'live:' + scope + 'exhibit/shijing-small.webp');

  const rootNav = await worker.dispatchFetch(scope, { mode: 'navigate' });
  assert.equal(await rootNav.response.text(), 'live:' + scope);
  assert.equal(worker.fetchCalls.length, 3);
});

test('exhibit assets remain network-first and fall back to the caller pack when the shelf uses a different thumbnail', async () => {
  const scope = 'https://example.test/huazizai/';
  const image = 'exhibit/food-small.jpg';
  let mode = 'online';
  const worker = loadWorker({
    scope,
    fetchImpl: async () => {
      if (mode === 'offline') throw new Error('offline');
      return new Response('live', { status: mode === 'online' ? 200 : 503 });
    },
  });
  await worker.seedPack('food', 'hzz-pouch-food-1-v1', { [image]: 'food-pack' });
  const request = referrer => worker.dispatchFetch(scope + image, { referrer: scope + referrer });
  assert.equal(await (await request('apps/food/')).response.text(), 'live');
  mode = 'offline';
  assert.equal(await (await request('apps/food/')).response.text(), 'food-pack');
  assert.equal((await request('apps/book/')).response.type, 'error');
  mode = 'unavailable';
  assert.equal(await (await request('apps/food/')).response.text(), 'food-pack');
});

test('worker.js skips cache-first when X-Pouch-Bad header is present and preserves req.cache === reload bypass', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async (req) => new Response('network-fresh:' + req.url, { status: 200 }),
  });

  await worker.seedPack('photocard', 'hzz-pouch-photocard-1-v1', {
    'apps/photocard/app.js': 'corrupted-local-copy',
  }, { 'X-Pouch-Bad': '1' });

  // Online request on damaged pack must skip cache-first and hit network
  const damagedRes = await worker.dispatchFetch(scope + 'apps/photocard/app.js');
  assert.equal(await damagedRes.response.text(), 'network-fresh:' + scope + 'apps/photocard/app.js');
  assert.equal(worker.fetchCalls.length, 1);

  // Healthy pack with req.cache === 'reload' (non-navigate, used by collect()) must bypass SW
  await worker.seedPack('fan', 'hzz-pouch-fan-1-v1', {
    'apps/fan/app.js': 'cached-fan',
  });
  const reloadSub = await worker.dispatchFetch(scope + 'apps/fan/app.js', { cache: 'reload', mode: 'cors' });
  assert.equal(reloadSub.intercepted, false, 'non-navigate reload must bypass SW completely');

  // Navigate with req.cache === 'reload' skips cache-first and fetches network
  const reloadNav = await worker.dispatchFetch(scope + 'apps/fan/app.js', { cache: 'reload', mode: 'navigate' });
  assert.equal(reloadNav.intercepted, true);
  assert.equal(await reloadNav.response.text(), 'network-fresh:' + scope + 'apps/fan/app.js');
});

test('worker.js offline fallback skips quarantined (X-Pouch-Bad) packs for navigation, subresources, and shared/ while serving healthy packs', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async () => { throw new Error('offline'); },
  });

  await worker.seedPack('photocard', 'hzz-pouch-photocard-1-v1', {
    'apps/photocard/index.html': 'TAMPERED_HTML',
    'apps/photocard/app.js': 'TAMPERED_JS',
    'shared/runtime.js': 'TAMPERED_SHARED_JS',
  }, { 'X-Pouch-Bad': '1' });

  // Offline navigation to quarantined pack must return the offline recovery page, never tampered HTML
  const navRes = await worker.dispatchFetch(scope + 'apps/photocard/', { mode: 'navigate' });
  assert.equal(navRes.intercepted, true);
  assert.equal(navRes.response.status, 200);
  const navBody = await navRes.response.text();
  assert.ok(navBody.includes('暂时没有网络'), 'offline navigation to quarantined pack must return offline recovery page');
  assert.ok(!navBody.includes('TAMPERED_HTML'), 'offline navigation must not serve tampered pack HTML');

  // Offline subresource from quarantined pack must return Response.error()
  const subRes = await worker.dispatchFetch(scope + 'apps/photocard/app.js');
  assert.equal(subRes.intercepted, true);
  assert.equal(subRes.response.type, 'error', 'offline subresource for quarantined pack must return Response.error()');
  assert.equal(subRes.response.ok, false);

  // Offline shared/ requested by quarantined caller (via clientId and referrer) must return Response.error()
  worker.clientsMap.set('bad-client', { url: scope + 'apps/photocard/index.html' });
  const sharedByClient = await worker.dispatchFetch(scope + 'shared/runtime.js', { clientId: 'bad-client' });
  assert.equal(sharedByClient.response.type, 'error', 'offline shared/ for quarantined client must return Response.error()');

  const sharedByRef = await worker.dispatchFetch(scope + 'shared/runtime.js', { referrer: scope + 'apps/photocard/' });
  assert.equal(sharedByRef.response.type, 'error', 'offline shared/ for quarantined referrer must return Response.error()');

  // Offline shared/ with no caller must skip quarantined pack
  const sharedNoCallerOnlyBad = await worker.dispatchFetch(scope + 'shared/runtime.js', { clientId: '', referrer: '' });
  assert.equal(sharedNoCallerOnlyBad.response.type, 'error', 'offline callerless shared/ must not serve quarantined pack');

  // When a healthy pack also provides shared/runtime.js, callerless offline lookup skips quarantined pack and serves healthy pack
  await worker.seedPack('film', 'hzz-pouch-film-1-v1', {
    'apps/film/index.html': 'HEALTHY_FILM_HTML',
    'shared/runtime.js': 'HEALTHY_SHARED_JS',
  });
  const sharedFromHealthy = await worker.dispatchFetch(scope + 'shared/runtime.js', { clientId: '', referrer: '' });
  assert.equal(sharedFromHealthy.response.status, 200);
  assert.equal(await sharedFromHealthy.response.text(), 'HEALTHY_SHARED_JS');

  // Healthy pack navigation still works offline
  const healthyNav = await worker.dispatchFetch(scope + 'apps/film/', { mode: 'navigate' });
  assert.equal(await healthyNav.response.text(), 'HEALTHY_FILM_HTML');
});

test('worker.js HTTP 503 fallback skips quarantined (X-Pouch-Bad) packs while preserving upstream 5xx for subresources', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async () => new Response('upstream unavailable', { status: 503 }),
  });

  await worker.seedPack('photocard', 'hzz-pouch-photocard-1-v1', {
    'apps/photocard/index.html': 'TAMPERED_HTML',
    'apps/photocard/app.js': 'TAMPERED_JS',
    'shared/runtime.js': 'TAMPERED_SHARED_JS',
  }, { 'X-Pouch-Bad': '1' });

  // HTTP 503 navigation to quarantined pack returns offline recovery page instead of tampered HTML
  const navRes = await worker.dispatchFetch(scope + 'apps/photocard/', { mode: 'navigate' });
  assert.equal(navRes.intercepted, true);
  assert.equal(navRes.response.status, 200);
  const navBody = await navRes.response.text();
  assert.ok(navBody.includes('暂时没有网络'), '503 navigation to quarantined pack must return offline recovery page');
  assert.ok(!navBody.includes('TAMPERED_HTML'), '503 navigation must not serve tampered pack HTML');

  // HTTP 503 subresource for quarantined pack returns Response.error() from fallback(), preserving upstream 503
  const subRes = await worker.dispatchFetch(scope + 'apps/photocard/app.js');
  assert.equal(subRes.intercepted, true);
  assert.equal(subRes.response.status, 503, '503 subresource for quarantined pack must preserve upstream 503');
  assert.equal(await subRes.response.text(), 'upstream unavailable');

  // HTTP 503 shared/ from quarantined caller preserves upstream 503
  const sharedBadRef = await worker.dispatchFetch(scope + 'shared/runtime.js', { referrer: scope + 'apps/photocard/' });
  assert.equal(sharedBadRef.response.status, 503, '503 shared/ for quarantined caller must preserve upstream 503');
  assert.equal(await sharedBadRef.response.text(), 'upstream unavailable');

  // HTTP 503 callerless shared/ preserves upstream 503 when only quarantined pack exists
  const sharedNoCallerBad = await worker.dispatchFetch(scope + 'shared/runtime.js', { clientId: '', referrer: '' });
  assert.equal(sharedNoCallerBad.response.status, 503, '503 callerless shared/ must not serve quarantined pack');

  // Adding a healthy pack allows callerless shared/ fallback on 503 (e.g. via reload or fallback path) to serve the healthy pack
  await worker.seedPack('film', 'hzz-pouch-film-1-v1', {
    'shared/runtime.js': 'HEALTHY_SHARED_JS',
  });
  const sharedNoCallerHealthy = await worker.dispatchFetch(scope + 'shared/runtime.js', { clientId: '', referrer: '' });
  assert.equal(sharedNoCallerHealthy.response.status, 200);
  assert.equal(await sharedNoCallerHealthy.response.text(), 'HEALTHY_SHARED_JS');
});

test('worker.js self-heals on missing asset / deleted bucket and honors postMessage invalidation', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async (req) => new Response('network:' + req.url, { status: 200 }),
  });

  await worker.seedPack('film', 'hzz-pouch-film-1-v1', {
    'apps/film/index.html': 'v1-html',
    'apps/film/editor.js': 'v1-editor',
  });

  // Warm the handle cache
  const warm = await worker.dispatchFetch(scope + 'apps/film/index.html');
  assert.equal(await warm.response.text(), 'v1-html');

  // Directly delete bucket from Cache Storage without notifying SW
  await worker.caches.delete('hzz-pouch-film-1-v1');

  // Next request misses handle -> evicts stale entry -> falls back cleanly to network
  const afterDelete = await worker.dispatchFetch(scope + 'apps/film/index.html');
  assert.equal(await afterDelete.response.text(), 'network:' + scope + 'apps/film/index.html');

  // Re-install v2 and verify postMessage invalidation switches buckets immediately
  await worker.seedPack('film', 'hzz-pouch-film-2-v2', {
    'apps/film/index.html': 'v2-html',
  });
  const v2 = await worker.dispatchFetch(scope + 'apps/film/index.html');
  assert.equal(await v2.response.text(), 'v2-html');

  // Now update ready-film to v3 and send pouch-invalidate message
  await worker.seedPack('film', 'hzz-pouch-film-3-v3', {
    'apps/film/index.html': 'v3-html',
  });
  const reply = await worker.dispatchMessage({ type: 'pouch-invalidate', id: 'film' });
  assert.equal(reply?.ok, true);

  const v3 = await worker.dispatchFetch(scope + 'apps/film/index.html');
  assert.equal(await v3.response.text(), 'v3-html');
});

test('pocket/storage.js measure() scans all packs concurrently via Promise.all', async () => {
  const { caches } = createMockCacheStorage();
  const base = 'https://example.test/pocket/';
  const meta = await caches.open('hzz-pouch-shell-1');

  const packs = Array.from({ length: 8 }, (_, i) => ({
    id: `pack${i}`,
    total: (i + 1) * 1000,
  }));
  for (let i = 0; i < 4; i++) {
    const key = `hzz-pouch-pack${i}-1-v1`;
    await caches.open(key);
    await meta.put(base + 'ready-pack' + i, new Response(key));
  }

  let activeMatches = 0;
  let maxConcurrentMatches = 0;
  const origOpen = caches.open.bind(caches);
  caches.open = async (name) => {
    const h = await origOpen(name);
    if (name !== 'hzz-pouch-shell-1') return h;
    const origMatch = h.match.bind(h);
    return {
      ...h,
      async match(req) {
        activeMatches++;
        maxConcurrentMatches = Math.max(maxConcurrentMatches, activeMatches);
        await new Promise(r => setTimeout(r, 10));
        const res = await origMatch(req);
        activeMatches--;
        return res;
      },
    };
  };

  const rows = [];
  const elements = {
    usage: { open: true, ontoggle: null },
    'usage-refresh': { onclick: null },
    volumes: { open: false, ontoggle: null },
    'usage-rows': {
      replaceChildren() { rows.length = 0; },
      append(el) { rows.push(el); },
    },
    'site-meter': { hidden: true, value: 0 },
    'site-usage': { textContent: '' },
  };
  const document = {
    getElementById: (id) => elements[id],
    createElement: (tag) => {
      const el = { tag, textContent: '', children: [], append(...kids) { this.children.push(...kids); } };
      return el;
    },
  };

  const storageCode = fs.readFileSync(path.join(repoRoot, 'pocket/storage.js'), 'utf8');
  const sandbox = {
    document,
    window: {
      HZZ_PACKS: packs,
      worksSource: { film: async () => [] },
    },
    localStorage: { getItem: () => null },
    caches,
    navigator: { storage: { estimate: async () => ({ usage: 1000, quota: 10000 }) } },
    location: { href: base },
    URL,
    TextEncoder,
    addEventListener: () => {},
  };
  vm.runInNewContext(storageCode, sandbox, { filename: 'pocket/storage.js' });

  await elements['usage-refresh'].onclick();

  assert.ok(maxConcurrentMatches >= 4, `expected concurrent meta.match() calls, got max=${maxConcurrentMatches}`);
  const offlineRow = rows.find(r => r.children[0]?.textContent?.startsWith('离线应用'));
  assert.ok(offlineRow, 'expected offline apps usage row');
  assert.equal(offlineRow.children[0].textContent, '离线应用 · 4 款（按当前版本估算）');
  assert.equal(offlineRow.children[1].textContent, '9.8 KiB');
});

test('pocket/shelf.js verify() uses 4-worker bounded concurrency and save() skips core reloads on same-version repair', async () => {
  const { caches } = createMockCacheStorage();
  const base = 'https://example.test/pocket/';
  const root = 'https://example.test/';
  const packFiles = Array.from({ length: 12 }, (_, i) => `apps/demo/f-${i}.js`);
  const packs = [{ id: 'demo', name: 'Demo', line: 'line', total: 1200, version: 'v1', files: packFiles }];

  const postedMessages = [];
  const fetchLog = [];

  // Track concurrency of crypto.subtle.digest during verify
  let activeDigests = 0;
  let maxConcurrentDigests = 0;
  const wrappedCrypto = {
    subtle: {
      async digest(algo, data) {
        activeDigests++;
        maxConcurrentDigests = Math.max(maxConcurrentDigests, activeDigests);
        await new Promise(r => setTimeout(r, 8));
        const out = await webcrypto.subtle.digest(algo, data);
        activeDigests--;
        return out;
      },
    },
  };

  // Minimal DOM mock for shelf.js
  function makeEl(tag = 'div') {
    const el = {
      tag,
      id: '',
      className: '',
      _textContent: '',
      textWrites: 0,
      disabled: false,
      style: {},
      dataset: {},
      children: [],
      attrs: new Map(),
      get textContent() { return this._textContent; },
      set textContent(v) { this._textContent = String(v); this.textWrites++; },
      set innerHTML(v) { this._innerHTML = v; },
      get innerHTML() { return this._innerHTML || ''; },
      append(...kids) {
        for (const k of kids) {
          k.parent = this;
          this.children.push(k);
        }
      },
      replaceChildren() { this.children = []; },
      querySelector(sel) {
        if (sel === '.actions') {
          if (!this._actions) { this._actions = makeEl('div'); this._actions.className = 'actions'; this.append(this._actions); }
          return this._actions;
        }
        if (sel === 'small') {
          if (!this._small) { this._small = makeEl('small'); this.append(this._small); }
          return this._small;
        }
        if (sel === 'a') return { remove() {} };
        return null;
      },
      querySelectorAll() { return []; },
      closest() { return this.parent?.parent || this.parent || this; },
      hasAttribute(k) { return this.attrs.has(k); },
      removeAttribute(k) { this.attrs.delete(k); },
      addEventListener() {},
      scrollIntoView() {},
      focus() {},
      showModal() {},
      close() {},
    };
    return el;
  }

  const elements = {
    count: makeEl('p'),
    all: makeEl('div'),
    updates: makeEl('div'),
    availability: makeEl('p'),
    install: makeEl('button'),
    guide: makeEl('dialog'),
  };

  const findById = (node, id) => {
    if (node.id === id) return node;
    for (const c of node.children || []) {
      const hit = findById(c, id);
      if (hit) return hit;
    }
    return null;
  };
  const document = {
    getElementById: (id) => elements[id] || findById(elements.all, id),
    createElement: (tag) => makeEl(tag),
    querySelectorAll: () => [],
    querySelector: () => null,
  };

  let rafQueue = [];
  const requestAnimationFrame = (cb) => { rafQueue.push(cb); return rafQueue.length; };
  const flushRaf = () => {
    const q = rafQueue;
    rafQueue = [];
    q.forEach(fn => fn());
  };

  const controller = {
    postMessage(msg) { postedMessages.push(msg); },
  };

  const sandbox = {
    window: {
      HZZ_PACKS: packs,
      addEventListener: () => {},
    },
    document,
    location: { href: base, search: '' },
    navigator: {
      onLine: true,
      serviceWorker: {
        controller,
        async register() { return { active: controller }; },
        ready: Promise.resolve({ active: controller }),
      },
    },
    isSecureContext: true,
    caches,
    crypto: wrappedCrypto,
    fetch: async (url, init = {}) => {
      fetchLog.push({ url, cache: init.cache });
      const isHtml = url.endsWith('.html');
      return new Response('body:' + url, {
        status: 200,
        headers: { 'content-type': isHtml ? 'text/html' : 'application/javascript' },
      });
    },
    requestAnimationFrame,
    URL,
    URLSearchParams,
    Response,
    Headers,
    btoa,
    setTimeout,
    console,
  };
  sandbox.window.caches = caches;

  const shelfCode = fs.readFileSync(path.join(repoRoot, 'pocket/shelf.js'), 'utf8');
  vm.runInNewContext(shelfCode, sandbox, { filename: 'pocket/shelf.js' });

  // Wait for initial refresh()
  await new Promise(r => setTimeout(r, 30));

  // Find the download button for demo pack and trigger initial save()
  const findButtons = (node, out = []) => {
    if (node.tag === 'button') out.push(node);
    for (const c of node.children || []) findButtons(c, out);
    return out;
  };
  const takeBtn = findButtons(elements.all).find(b => b.className === 'take');
  assert.ok(takeBtn, 'expected initial download button');

  await takeBtn.onclick();
  assert.ok(postedMessages.some(m => m.type === 'pouch-invalidate' && m.id === 'demo'), 'save() must notify worker');

  // Verify button should now be rendered
  const verifyBtn = findButtons(elements.all).find(b => b.className === 'verify');
  assert.ok(verifyBtn, 'expected verify button after save');

  // Run verify() and check concurrency <= 4 and > 1
  maxConcurrentDigests = 0;
  verifyBtn.textWrites = 0;
  await verifyBtn.onclick();
  flushRaf();
  assert.ok(maxConcurrentDigests > 1 && maxConcurrentDigests <= 4, `verify() concurrency should be in [2..4], got ${maxConcurrentDigests}`);
  assert.ok(verifyBtn.textWrites < packFiles.length, `verify() should throttle button.textContent writes, got ${verifyBtn.textWrites}`);

  // Corrupt 1 file in pack cache and re-run verify() -> should set X-Pouch-Bad and notify worker
  const meta = await caches.open('hzz-pouch-shell-1');
  const bucketName = await (await meta.match(root + 'pocket/ready-demo')).text();
  const packCache = await caches.open(bucketName);
  await packCache.put(root + 'apps/demo/f-0.js', new Response('tampered'));

  postedMessages.length = 0;
  const verifyBtn2 = findButtons(elements.all).find(b => b.className === 'verify');
  await verifyBtn2.onclick();
  flushRaf();
  const badRecord = await meta.match(root + 'pocket/ready-demo');
  assert.equal(badRecord.headers.get('X-Pouch-Bad'), '1', 'verify() must record X-Pouch-Bad count');
  assert.ok(postedMessages.some(m => m.type === 'pouch-invalidate' && m.id === 'demo'), 'verify() must notify worker when flagging bad pack');

  // Same-version repair: all core files are already in hzz-pouch-shell-1 -> 0 core fetches!
  fetchLog.length = 0;
  const repairBtn = findButtons(elements.all).find(b => b.className === 'take');
  assert.ok(repairBtn, 'expected repair button after corruption');
  await repairBtn.onclick();

  const coreFetches = fetchLog.filter(f => !f.url.includes('/apps/demo/'));
  assert.equal(coreFetches.length, 0, `same-version repair should issue 0 core fetches, got ${coreFetches.length}`);
  assert.equal(fetchLog.length, packFiles.length, 'repair should fetch only the pack files');
});

test('pocket/shelf.js notifyWorker() awaits MessageChannel ack and falls back safely when MessageChannel is absent or unacknowledged', async () => {
  function mountShelf({ mode }) {
    const { caches } = createMockCacheStorage();
    const base = 'https://example.test/pocket/';
    const root = 'https://example.test/';
    const packFiles = ['apps/demo/index.html', 'apps/demo/app.js'];
    const packs = [{ id: 'demo', name: 'Demo', line: 'line', total: 200, version: 'v1', files: packFiles }];

    const events = [];
    const timers = new Set();
    const trackedSetTimeout = (fn, ms) => {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
      return t;
    };
    const trackedClearTimeout = (t) => {
      timers.delete(t);
      clearTimeout(t);
    };

    class MockMessageChannel {
      constructor() {
        this.port1 = {
          onmessage: null,
          closed: false,
          close() { this.closed = true; },
        };
        this.port2 = {
          postMessage: (msg) => {
            if (typeof this.port1.onmessage === 'function') {
              this.port1.onmessage({ data: msg });
            }
          },
        };
      }
    }

    const controller = {
      postMessage(msg, transfer) {
        events.push({ kind: 'post', msg, hasPort: Boolean(transfer && transfer[0]) });
        if (mode === 'ack' && transfer && transfer[0]) {
          setTimeout(() => {
            events.push({ kind: 'ack', id: msg.id });
            transfer[0].postMessage({ ok: true });
          }, 25);
        }
        // mode === 'unacked' intentionally omits replying on transfer[0]
      },
    };

    function makeEl(tag = 'div') {
      const el = {
        tag,
        id: '',
        className: '',
        _textContent: '',
        disabled: false,
        style: {},
        dataset: {},
        children: [],
        attrs: new Map(),
        get textContent() { return this._textContent; },
        set textContent(v) { this._textContent = String(v); },
        set innerHTML(v) { this._innerHTML = v; },
        get innerHTML() { return this._innerHTML || ''; },
        append(...kids) {
          for (const k of kids) {
            k.parent = this;
            this.children.push(k);
          }
        },
        replaceChildren() { this.children = []; },
        querySelector(sel) {
          if (sel === '.actions') {
            if (!this._actions) { this._actions = makeEl('div'); this._actions.className = 'actions'; this.append(this._actions); }
            return this._actions;
          }
          if (sel === 'small') {
            if (!this._small) { this._small = makeEl('small'); this.append(this._small); }
            return this._small;
          }
          if (sel === 'a') return { remove() {} };
          return null;
        },
        querySelectorAll() { return []; },
        closest() { return this.parent?.parent || this.parent || this; },
        hasAttribute(k) { return this.attrs.has(k) || (k === 'data-confirm' && 'confirm' in this.dataset); },
        removeAttribute(k) { this.attrs.delete(k); if (k === 'data-confirm') delete this.dataset.confirm; },
        addEventListener() {},
        scrollIntoView() {},
        focus() {},
        showModal() {},
        close() {},
      };
      return el;
    }

    const elements = {
      count: makeEl('p'),
      all: makeEl('div'),
      updates: makeEl('div'),
      availability: makeEl('p'),
      install: makeEl('button'),
      guide: makeEl('dialog'),
    };
    const findById = (node, id) => {
      if (node.id === id) return node;
      for (const c of node.children || []) {
        const hit = findById(c, id);
        if (hit) return hit;
      }
      return null;
    };
    const findButtons = (node, out = []) => {
      if (node.tag === 'button') out.push(node);
      for (const c of node.children || []) findButtons(c, out);
      return out;
    };

    const sandbox = {
      window: {
        HZZ_PACKS: packs,
        addEventListener: () => {},
      },
      document: {
        getElementById: (id) => elements[id] || findById(elements.all, id),
        createElement: (tag) => makeEl(tag),
        querySelectorAll: () => [],
        querySelector: () => null,
      },
      location: { href: base, search: '' },
      navigator: {
        onLine: true,
        serviceWorker: {
          controller,
          async register() { return { active: controller }; },
          ready: Promise.resolve({ active: controller }),
        },
      },
      isSecureContext: true,
      caches,
      crypto: { subtle: webcrypto.subtle },
      fetch: async (url) => new Response('body:' + url, {
        status: 200,
        headers: { 'content-type': url.endsWith('.html') ? 'text/html' : 'application/javascript' },
      }),
      URL,
      URLSearchParams,
      Response,
      Headers,
      btoa,
      setTimeout: trackedSetTimeout,
      clearTimeout: trackedClearTimeout,
      queueMicrotask,
      console,
    };
    if (mode !== 'no-channel') {
      sandbox.MessageChannel = MockMessageChannel;
    }
    sandbox.window.caches = caches;

    const shelfCode = fs.readFileSync(path.join(repoRoot, 'pocket/shelf.js'), 'utf8');
    vm.runInNewContext(shelfCode, sandbox, { filename: 'pocket/shelf.js' });

    return {
      caches,
      root,
      events,
      findButtons: () => findButtons(elements.all),
      cleanup() {
        for (const t of timers) clearTimeout(t);
        timers.clear();
      },
    };
  }

  // 1. With MessageChannel ack: save(), verify() quarantine, and remove() each await the ack before resolving
  {
    const env = mountShelf({ mode: 'ack' });
    await new Promise(r => setTimeout(r, 20));

    const takeBtn = env.findButtons().find(b => b.className === 'take');
    await takeBtn.onclick();
    assert.deepEqual(
      env.events.map(e => e.kind),
      ['post', 'ack'],
      'save() must await MessageChannel ack before resolving'
    );
    assert.equal(env.events[0].hasPort, true);

    // Tamper one file and verify() -> must await ack before resolving
    const meta = await env.caches.open('hzz-pouch-shell-1');
    const bucketName = await (await meta.match(env.root + 'pocket/ready-demo')).text();
    const packCache = await env.caches.open(bucketName);
    await packCache.put(env.root + 'apps/demo/app.js', new Response('tampered'));

    env.events.length = 0;
    const verifyBtn = env.findButtons().find(b => b.className === 'verify');
    await verifyBtn.onclick();
    assert.deepEqual(
      env.events.map(e => e.kind),
      ['post', 'ack'],
      'verify() quarantine must await MessageChannel ack before resolving'
    );

    // remove() requires two clicks (confirm then execute) and must await ack before resolving
    env.events.length = 0;
    const removeBtn = env.findButtons().find(b => b.className === 'remove');
    await removeBtn.onclick();
    await removeBtn.onclick();
    assert.deepEqual(
      env.events.map(e => e.kind),
      ['post', 'ack'],
      'remove() must await MessageChannel ack before resolving'
    );
    env.cleanup();
  }

  // 2. When MessageChannel is present but worker omits a reply: resolves via bounded timeout without hanging
  {
    const env = mountShelf({ mode: 'unacked' });
    await new Promise(r => setTimeout(r, 20));

    const start = Date.now();
    const takeBtn = env.findButtons().find(b => b.className === 'take');
    await takeBtn.onclick();
    const elapsed = Date.now() - start;
    assert.equal(env.events.length, 1);
    assert.equal(env.events[0].hasPort, true);
    assert.ok(elapsed >= 250 && elapsed < 2000, `unacknowledged MessageChannel should resolve via bounded timeout, took ${elapsed}ms`);
    env.cleanup();
  }

  // 3. When MessageChannel is unavailable: posts message directly and resolves promptly without hanging
  {
    const env = mountShelf({ mode: 'no-channel' });
    await new Promise(r => setTimeout(r, 20));

    const start = Date.now();
    const takeBtn = env.findButtons().find(b => b.className === 'take');
    await takeBtn.onclick();
    const elapsed = Date.now() - start;
    assert.equal(env.events.length, 1);
    assert.equal(env.events[0].hasPort, false);
    assert.ok(elapsed < 250, `absent MessageChannel should resolve immediately without waiting for timeout, took ${elapsed}ms`);
    env.cleanup();
  }
});

test('pocket/archive.js caches existing film work signatures between preview and commit', async () => {
  let readAsDataURLCalls = 0;
  let activeDecodes = 0;
  let maxConcurrentDecodes = 0;

  class MockFileReader {
    readAsDataURL(blob) {
      readAsDataURLCalls++;
      blob.arrayBuffer().then(buf => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = 'data:image/jpeg;base64,' + b64;
        this.onload();
      });
    }
  }

  class MockImage {
    async decode() {
      activeDecodes++;
      maxConcurrentDecodes = Math.max(maxConcurrentDecodes, activeDecodes);
      await new Promise(r => setTimeout(r, 5));
      this.naturalWidth = 10;
      this.naturalHeight = 10;
      activeDecodes--;
    }
  }

  const tileBuf = new Uint8Array([1, 2, 3, 4]).buffer;
  const existingFilmRow = {
    id: 'film-existing-1',
    version: 'ver-1',
    name: 'Existing Film',
    time: 1700000000000,
    count: 4,
    layout: 0,
    tone: 0,
    values: ['', '', '', '', '', '', ''],
    preview: tileBuf,
    tiles: [
      { x: 0, y: 0, scale: 1, data: tileBuf },
      { x: 0, y: 0, scale: 1, data: tileBuf },
      { x: 0, y: 0, scale: 1, data: tileBuf },
      { x: 0, y: 0, scale: 1, data: tileBuf },
    ],
  };

  // New film work in backup (different name so it's not a duplicate)
  const newTileDataUrl = 'data:image/jpeg;base64,' + Buffer.from([5, 6, 7, 8]).toString('base64');
  const backupBody = {
    format: 'huazizai-works-v1',
    items: [
      {
        type: 'film',
        work: {
          name: 'New Film',
          time: 1700000001000,
          count: 6,
          layout: 0,
          tone: 0,
          values: ['', '', '', '', '', '', ''],
          preview: newTileDataUrl,
          tiles: Array.from({ length: 6 }, () => ({ x: 0, y: 0, scale: 1, data: newTileDataUrl })),
        },
      },
    ],
  };

  const bodyBytes = new TextEncoder().encode(JSON.stringify(backupBody));
  const shaBuf = await webcrypto.subtle.digest('SHA-256', bodyBytes);
  const sha256 = Array.from(new Uint8Array(shaBuf), n => n.toString(16).padStart(2, '0')).join('');
  const backupJson = JSON.stringify({ body: backupBody, sha256 });

  const appendedRows = [];
  const mockIndexedDB = {
    open() {
      const req = {};
      queueMicrotask(() => {
        req.result = {
          transaction() {
            const tx = {
              objectStore() {
                return { add(row) { appendedRows.push(row); } };
              },
            };
            queueMicrotask(() => tx.oncomplete && tx.oncomplete());
            return tx;
          },
          close() {},
        };
        req.onsuccess();
      });
      return req;
    },
  };

  function makeEl() {
    return {
      hidden: true,
      value: '',
      textContent: '',
      checked: true,
      disabled: false,
      children: [],
      files: [{ size: backupJson.length, text: async () => backupJson }],
      append(...kids) { this.children.push(...kids); },
      replaceChildren() { this.children = []; },
      querySelectorAll() { return []; },
      click() {},
    };
  }

  const els = {
    'archive-status': makeEl(),
    'archive-plan': makeEl(),
    'archive-rows': makeEl(),
    'archive-input': makeEl(),
    'pick-works': makeEl(),
    'open-archive': makeEl(),
    'apply-archive': makeEl(),
    'cancel-archive': makeEl(),
    archives: makeEl(),
  };

  const archiveCode = fs.readFileSync(path.join(repoRoot, 'pocket/archive.js'), 'utf8');
  const sandbox = {
    window: {
      worksSource: {
        film: async () => [existingFilmRow],
        library: () => [],
        names: { photocard: '小卡', itabag: '痛包', film: '胶卷底片' },
        load: async () => {},
      },
    },
    document: {
      getElementById: (id) => els[id],
      createElement: () => makeEl(),
    },
    FileReader: MockFileReader,
    Image: MockImage,
    Blob,
    TextEncoder,
    Uint8Array,
    crypto: {
      subtle: webcrypto.subtle,
      randomUUID: () => webcrypto.randomUUID(),
    },
    indexedDB: mockIndexedDB,
    atob,
    URL,
    localStorage: { setItem() {}, getItem: () => null },
    console,
  };

  vm.runInNewContext(archiveCode, sandbox, { filename: 'pocket/archive.js' });

  // Preview step
  await els['archive-input'].onchange();
  assert.ok(maxConcurrentDecodes > 1 && maxConcurrentDecodes <= 4, `validate() image decode concurrency should be in [2..4], got ${maxConcurrentDecodes}`);
  const callsAfterPreview = readAsDataURLCalls;
  assert.equal(callsAfterPreview, 4, 'preview should encode each existing film tile once (4 tiles, skipping preview)');

  // Commit step -> existing film work signature is cached by (type, id, version) so 0 additional readAsDataURL calls!
  await els['apply-archive'].onclick();
  assert.equal(readAsDataURLCalls, callsAfterPreview, 'commit must reuse cached signature without re-encoding existing film tiles');
  assert.equal(appendedRows.length, 1, 'new film work should be appended to IndexedDB');
});

test('worker.js serves offline games/chat-stories/*.json requests from chat-stories pack cache', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({
    scope,
    fetchImpl: async () => { throw new Error('offline'); },
  });

  await worker.seedPack('chat-stories', 'hzz-pouch-chat-stories-1-v1', {
    'apps/chat-stories/index.html': '<h1>chat stories</h1>',
    'games/chat-stories/stories/client-revision-hell.json': '{"id":"client-revision-hell"}',
    'games/chat-stories/office-rectify/stories/office-rectify.json': '{"id":"office-rectify"}',
  });

  // Via clientId from apps/chat-stories/
  worker.clientsMap.set('client-chat', { url: scope + 'apps/chat-stories/index.html' });
  const r1 = await worker.dispatchFetch(
    scope + 'games/chat-stories/stories/client-revision-hell.json',
    { clientId: 'client-chat' }
  );
  assert.equal(r1.intercepted, true, 'games/ request must be intercepted by SW');
  assert.equal(await r1.response.text(), '{"id":"client-revision-hell"}');

  // Via referrer from apps/chat-stories/
  const r2 = await worker.dispatchFetch(
    scope + 'games/chat-stories/office-rectify/stories/office-rectify.json',
    { referrer: scope + 'apps/chat-stories/' }
  );
  assert.equal(r2.intercepted, true, 'office-rectify story JSON request must be intercepted by SW');
  assert.equal(await r2.response.text(), '{"id":"office-rectify"}');

  // Empty caller fallback scans ready packs
  const r3 = await worker.dispatchFetch(
    scope + 'games/chat-stories/stories/client-revision-hell.json',
    { clientId: '', referrer: '' }
  );
  assert.equal(r3.intercepted, true);
  assert.equal(await r3.response.text(), '{"id":"client-revision-hell"}');
  assert.equal(worker.fetchCalls.length, 0, 'offline cached games/ JSON must resolve without network');
});

test('worker.js intercepts all HZZ_PACKS thumbs and files offline and keeps products/ network-first with 5xx fallback', async () => {
  const scope = 'https://example.test/';
  const collectionCode = fs.readFileSync(path.join(repoRoot, 'pocket/collection.js'), 'utf8');
  const colSandbox = { self: {} };
  vm.runInNewContext(collectionCode, colSandbox, { filename: 'pocket/collection.js' });
  const packs = colSandbox.self.HZZ_PACKS;

  assert.ok(Array.isArray(packs) && packs.length >= 20, `expected at least 20 packs in HZZ_PACKS, got ${packs?.length}`);
  const squishy = packs.find(p => p.id === 'squishy');
  assert.ok(squishy, 'expected squishy pack in HZZ_PACKS');
  assert.equal(squishy.thumb, 'products/squishy/cover.svg');

  const coreShellFiles = ['return.js', 'selection.js', 'support.js', 'icon.svg', 'pocket/icon192.png'];

  // 1. Offline coverage for every pack.thumb and every pack.files entry across all HZZ_PACKS
  const offlineWorker = loadWorker({
    scope,
    fetchImpl: async () => { throw new Error('offline'); },
  });
  const offlineMeta = await offlineWorker.caches.open('hzz-pouch-shell-1');
  for (const coreFile of coreShellFiles) {
    await offlineMeta.put(scope + coreFile, new Response(`core:${coreFile}`, { status: 200 }));
  }
  for (const pack of packs) {
    const thumb = pack.thumb || `exhibit/${pack.id}-small.webp`;
    await offlineMeta.put(scope + thumb, new Response(`thumb:${thumb}`, { status: 200 }));
    const fileMap = {};
    for (const relPath of pack.files) {
      fileMap[relPath] = `pack:${pack.id}:${relPath}`;
    }
    await offlineWorker.seedPack(pack.id, `hzz-pouch-${pack.id}-1-${pack.version}`, fileMap);
  }
  offlineWorker.resetStats();

  for (const pack of packs) {
    const thumb = pack.thumb || `exhibit/${pack.id}-small.webp`;
    const thumbRes = await offlineWorker.dispatchFetch(scope + thumb, {
      referrer: scope + 'pocket/index.html',
    });
    assert.equal(thumbRes.intercepted, true, `thumb ${thumb} for pack ${pack.id} must be intercepted offline`);
    assert.equal(thumbRes.response.status, 200, `thumb ${thumb} for pack ${pack.id} must return HTTP 200 offline`);

    for (const relPath of pack.files) {
      const fileRes = await offlineWorker.dispatchFetch(scope + relPath, {
        referrer: scope + `apps/${pack.id}/index.html`,
      });
      assert.equal(fileRes.intercepted, true, `file ${relPath} for pack ${pack.id} must be intercepted offline`);
      assert.equal(fileRes.response.status, 200, `file ${relPath} for pack ${pack.id} must return HTTP 200 offline`);
    }
  }

  // Uncached products/ subresource offline -> Response.error() and never written to cache
  const uncachedPath = 'products/pets/a.js';
  const uncachedOffline = await offlineWorker.dispatchFetch(scope + uncachedPath);
  assert.equal(uncachedOffline.intercepted, true, `${uncachedPath} must be intercepted by SW`);
  assert.equal(uncachedOffline.response.type, 'error', `uncached ${uncachedPath} offline must return Response.error()`);
  assert.equal(uncachedOffline.response.ok, false);
  assert.equal(offlineWorker.stats.putCalls, 0, 'fetch handler must never write to cache offline');
  assert.equal(await offlineMeta.match(scope + uncachedPath), undefined);

  // 2. Online behavior: products/squishy/cover.svg stays network-first, uncached products/ hits network without caching
  const onlineWorker = loadWorker({
    scope,
    fetchImpl: async (req) => new Response('live:' + req.url, { status: 200 }),
  });
  const onlineMeta = await onlineWorker.caches.open('hzz-pouch-shell-1');
  await onlineMeta.put(scope + 'products/squishy/cover.svg', new Response('<svg>cached-squishy</svg>', { status: 200 }));
  onlineWorker.resetStats();

  const onlineSquishy = await onlineWorker.dispatchFetch(scope + 'products/squishy/cover.svg', {
    referrer: scope + 'pocket/index.html',
  });
  assert.equal(onlineSquishy.intercepted, true);
  assert.equal(onlineSquishy.response.status, 200);
  assert.equal(await onlineSquishy.response.text(), 'live:' + scope + 'products/squishy/cover.svg');

  const onlineUncached = await onlineWorker.dispatchFetch(scope + uncachedPath);
  assert.equal(onlineUncached.intercepted, true);
  assert.equal(onlineUncached.response.status, 200);
  assert.equal(await onlineUncached.response.text(), 'live:' + scope + uncachedPath);
  assert.equal(onlineWorker.fetchCalls.length, 2, 'both online products/ requests must hit network');
  assert.equal(onlineWorker.stats.putCalls, 0, 'online products/ fetches must not write to cache');
  assert.equal(await onlineMeta.match(scope + uncachedPath), undefined);

  // 3. HTTP 5xx fallback: products/squishy/cover.svg falls back to hzz-pouch-shell-1 on 5xx
  const fallbackWorker = loadWorker({
    scope,
    fetchImpl: async () => new Response('upstream error', { status: 503 }),
  });
  const fallbackMeta = await fallbackWorker.caches.open('hzz-pouch-shell-1');
  await fallbackMeta.put(scope + 'products/squishy/cover.svg', new Response('<svg>cached-squishy</svg>', { status: 200 }));
  fallbackWorker.resetStats();

  const fallbackRes = await fallbackWorker.dispatchFetch(scope + 'products/squishy/cover.svg', {
    referrer: scope + 'pocket/index.html',
  });
  assert.equal(fallbackRes.intercepted, true);
  assert.equal(fallbackRes.response.status, 200);
  assert.equal(await fallbackRes.response.text(), '<svg>cached-squishy</svg>');
  assert.equal(fallbackWorker.fetchCalls.length, 1);
  assert.equal(fallbackWorker.stats.putCalls, 0, '5xx fallback must not write to cache');
});

test('worker.js activate sweeps stale unreferenced buckets, parses hyphenated IDs, respects leases and grace window, and never blocks clients.claim()', async () => {
  const scope = 'https://example.test/';
  const worker = loadWorker({ scope });
  const now = Date.now();
  const staleTs = (now - 20 * 60 * 1000).toString(36);
  const freshTs = (now - 2 * 60 * 1000).toString(36);

  const activeHyphen = `hzz-pouch-outfit-microscope-${staleTs}-7abeaaf0610c`;
  const staleHyphenOrphan = `hzz-pouch-chat-stories-${staleTs}-e3abf6b823ed`;
  const staleShijingOrphan = `hzz-pouch-shijing-${staleTs}-d06a29245058`;
  const freshOrphan = `hzz-pouch-fan-${freshTs}-c86a5680470f`;
  const leasedStale = `hzz-pouch-stars-${staleTs}-2498fa21e991`;
  const expiredLeaseStale = `hzz-pouch-starwhisper-${staleTs}-1ab3619dc325`;
  const unrelatedCache = 'other-app-cache-v1';

  await worker.seedPack('outfit-microscope', activeHyphen, { 'apps/outfit-microscope/index.html': 'ok' });
  for (const name of [staleHyphenOrphan, staleShijingOrphan, freshOrphan, leasedStale, expiredLeaseStale, unrelatedCache]) {
    const c = await worker.caches.open(name);
    await c.put(scope + 'dummy', new Response('data'));
  }

  const meta = await worker.caches.open('hzz-pouch-shell-1');
  await meta.put(scope + 'pocket/pending-' + leasedStale, new Response(String(now + 60_000)));
  await meta.put(scope + 'pocket/pending-' + expiredLeaseStale, new Response(String(now - 5_000)));

  // Simulate one failing caches.delete() to verify loop resilience
  const origDelete = worker.caches.delete.bind(worker.caches);
  let failedOnce = false;
  worker.caches.delete = async (name) => {
    if (name === staleShijingOrphan && !failedOnce) {
      failedOnce = true;
      throw new Error('simulated delete error');
    }
    return origDelete(name);
  };

  await worker.dispatchActivate();

  assert.equal(worker.claimCalled, true, 'clients.claim() must be called');
  assert.equal(await worker.caches.has('hzz-pouch-shell-1'), true, 'shell cache must never be deleted');
  assert.equal(await worker.caches.has(activeHyphen), true, 'active ready-* hyphenated pack must be preserved');
  assert.equal(await worker.caches.has(freshOrphan), true, 'bucket within 15-minute grace window must be preserved');
  assert.equal(await worker.caches.has(leasedStale), true, 'bucket with active lease must be preserved');
  assert.equal(await worker.caches.has(unrelatedCache), true, 'non-hzz-pouch cache must be preserved');
  assert.equal(await worker.caches.has(staleHyphenOrphan), false, 'stale unreferenced chat-stories bucket must be swept');
  assert.equal(await worker.caches.has(expiredLeaseStale), false, 'stale bucket with expired lease must be swept');
  assert.equal(failedOnce, true, 'failing delete was attempted and swallowed');
  assert.equal(await meta.match(scope + 'pocket/pending-' + expiredLeaseStale), undefined, 'expired lease record must be deleted');
  assert.ok(await meta.match(scope + 'pocket/pending-' + leasedStale), 'active lease record must be preserved');

  // Verify activate never blocks clients.claim() if caches.keys() throws
  const brokenWorker = loadWorker({ scope });
  brokenWorker.caches.keys = async () => { throw new Error('Cache Storage unavailable'); };
  await brokenWorker.dispatchActivate();
  assert.equal(brokenWorker.claimCalled, true, 'clients.claim() must still run when Cache Storage throws');
});

test('pocket/shelf.js save() manages lease lifecycle (write before open, renew during collect, delete in finally) and remove() sweeps all unreferenced buckets for pack ID', async () => {
  const { caches } = createMockCacheStorage();
  const base = 'https://example.test/pocket/';
  const root = 'https://example.test/';
  const packs = [
    {
      id: 'outfit-microscope',
      name: '穿搭显微镜',
      line: 'line',
      total: 400,
      version: '7abeaaf0610c',
      files: ['apps/outfit-microscope/index.html', 'apps/outfit-microscope/a.js', 'apps/outfit-microscope/b.js'],
    },
    {
      id: 'chat-stories',
      name: '聊天剧',
      line: 'line',
      total: 200,
      version: 'e3abf6b823ed',
      files: ['apps/chat-stories/index.html'],
    },
  ];

  let fakeNow = 1_800_000_000_000;
  const FakeDate = class extends Date {
    constructor(...args) { super(...(args.length ? args : [fakeNow])); }
    static now() { return fakeNow; }
  };

  const timeline = [];
  const origOpen = caches.open.bind(caches);
  caches.open = async (name) => {
    if (name.startsWith('hzz-pouch-outfit-microscope-')) {
      const meta = await origOpen('hzz-pouch-shell-1');
      const lease = await meta.match(root + 'pocket/pending-' + name);
      timeline.push({ event: 'open-bucket', name, hasLeaseBeforeOpen: Boolean(lease), leaseVal: lease ? await lease.text() : null });
    }
    return origOpen(name);
  };

  let failPackFetch = false;
  let fetchCount = 0;

  function makeEl(tag = 'div') {
    return {
      tag, id: '', className: '', _textContent: '', disabled: false, style: {}, dataset: {}, children: [], attrs: new Map(),
      get textContent() { return this._textContent; },
      set textContent(v) { this._textContent = String(v); },
      set innerHTML(v) { this._innerHTML = v; },
      get innerHTML() { return this._innerHTML || ''; },
      append(...kids) { for (const k of kids) { k.parent = this; this.children.push(k); } },
      replaceChildren() { this.children = []; },
      querySelector(sel) {
        if (sel === '.actions') {
          if (!this._actions) { this._actions = makeEl('div'); this._actions.className = 'actions'; this.append(this._actions); }
          return this._actions;
        }
        if (sel === 'small') {
          if (!this._small) { this._small = makeEl('small'); this.append(this._small); }
          return this._small;
        }
        if (sel === 'a') return { remove() {} };
        return null;
      },
      querySelectorAll() { return []; },
      closest() { return this.parent?.parent || this.parent || this; },
      hasAttribute(k) { return this.attrs.has(k) || (k === 'data-confirm' && 'confirm' in this.dataset); },
      removeAttribute(k) { this.attrs.delete(k); if (k === 'data-confirm') delete this.dataset.confirm; },
      addEventListener() {}, scrollIntoView() {}, focus() {}, showModal() {}, close() {},
    };
  }
  const elements = {
    count: makeEl('p'), all: makeEl('div'), updates: makeEl('div'),
    availability: makeEl('p'), install: makeEl('button'), guide: makeEl('dialog'),
  };
  const findById = (node, id) => {
    if (node.id === id) return node;
    for (const c of node.children || []) { const hit = findById(c, id); if (hit) return hit; }
    return null;
  };
  const findButtons = (node, out = []) => {
    if (node.tag === 'button') out.push(node);
    for (const c of node.children || []) findButtons(c, out);
    return out;
  };

  // Seed a stale orphan before shelf mounts to verify initial refresh() sweeps it
  const staleChatOrphan = `hzz-pouch-chat-stories-${(fakeNow - 20 * 60 * 1000).toString(36)}-e3abf6b823ed`;
  const freshChatOrphan = `hzz-pouch-chat-stories-${(fakeNow - 60 * 1000).toString(36)}-e3abf6b823ed`;
  await origOpen(staleChatOrphan);
  await origOpen(freshChatOrphan);

  const controller = { postMessage() {} };
  const sandbox = {
    window: { HZZ_PACKS: packs, addEventListener: () => {} },
    document: {
      getElementById: (id) => elements[id] || findById(elements.all, id),
      createElement: (tag) => makeEl(tag),
      querySelectorAll: () => [],
      querySelector: () => null,
    },
    location: { href: base, search: '' },
    navigator: {
      onLine: true,
      serviceWorker: {
        controller,
        async register() { return { active: controller }; },
        ready: Promise.resolve({ active: controller }),
      },
    },
    isSecureContext: true,
    caches,
    crypto: { subtle: webcrypto.subtle },
    Date: FakeDate,
    fetch: async (url) => {
      if (url.includes('/apps/outfit-microscope/')) {
        if (failPackFetch) throw new Error('network failed');
        fetchCount++;
        if (fetchCount === 2) {
          // Advance clock by 35s mid-collect to trigger lease renewal
          fakeNow += 35_000;
        }
      }
      return new Response('body:' + url, {
        status: 200,
        headers: { 'content-type': url.endsWith('.html') ? 'text/html' : 'application/javascript' },
      });
    },
    URL, URLSearchParams, Response, Headers, btoa, setTimeout, clearTimeout, queueMicrotask, console,
  };
  sandbox.window.caches = caches;

  const shelfCode = fs.readFileSync(path.join(repoRoot, 'pocket/shelf.js'), 'utf8');
  vm.runInNewContext(shelfCode, sandbox, { filename: 'pocket/shelf.js' });
  await new Promise(r => setTimeout(r, 30));

  // Initial refresh() must sweep stale orphan (>15m) and keep fresh orphan (<15m)
  assert.equal(await caches.has(staleChatOrphan), false, 'initial refresh() must sweep stale orphan');
  assert.equal(await caches.has(freshChatOrphan), true, 'initial refresh() must respect 15-minute grace window');

  // Monitor lease renewal by spying on meta.put for pending- entries
  const meta = await origOpen('hzz-pouch-shell-1');
  const leaseWrites = [];
  const origMetaPut = meta.put.bind(meta);
  const origCachesOpen2 = caches.open.bind(caches);
  caches.open = async (name) => {
    const h = await origCachesOpen2(name);
    if (name !== 'hzz-pouch-shell-1') return h;
    const basePut = h.put.bind(h);
    return {
      ...h,
      async put(req, resp) {
        const u = typeof req === 'string' ? req : req.url;
        if (u.includes('pocket/pending-')) {
          leaseWrites.push({ url: u, exp: Number(await resp.clone().text()) });
        }
        return basePut(req, resp);
      },
    };
  };

  // Trigger save() for outfit-microscope
  const outfitArticle = findById(elements.all, 'app-outfit-microscope');
  const takeBtn = findButtons(outfitArticle).find(b => b.className === 'take');
  assert.ok(takeBtn, 'expected download button for outfit-microscope');
  await takeBtn.onclick();

  assert.ok(timeline.length >= 1, 'expected bucket open event during save()');
  assert.equal(timeline[0].hasLeaseBeforeOpen, true, 'lease must be written before caches.open(bucket)');
  assert.ok(leaseWrites.length >= 2, `lease must be renewed during collect(), got ${leaseWrites.length} writes`);
  assert.ok(leaseWrites[leaseWrites.length - 1].exp > leaseWrites[0].exp, 'renewed lease must advance expiration timestamp');

  // Lease must be deleted in finally after successful save()
  const remainingLeases = (await meta.keys()).filter(k => k.url.includes('pocket/pending-'));
  assert.equal(remainingLeases.length, 0, 'save() finally must delete pending-* lease');

  // Seed extra unreferenced buckets for outfit-microscope (one recent orphan, one actively leased)
  const extraOrphan1 = `hzz-pouch-outfit-microscope-${(fakeNow - 10_000).toString(36)}-oldver1`;
  const extraOrphan2 = `hzz-pouch-outfit-microscope-${(fakeNow - 20_000).toString(36)}-oldver2`;
  const leasedSamePack = `hzz-pouch-outfit-microscope-${(fakeNow - 5_000).toString(36)}-concurrent`;
  await origOpen(extraOrphan1);
  await origOpen(extraOrphan2);
  await origOpen(leasedSamePack);
  await origMetaPut(root + 'pocket/pending-' + leasedSamePack, new Response(String(fakeNow + 120_000)));

  // Trigger remove() (2 clicks: confirm then execute)
  const outfitArticle2 = findById(elements.all, 'app-outfit-microscope');
  const removeBtn = findButtons(outfitArticle2).find(b => b.className === 'remove');
  assert.ok(removeBtn, 'expected remove button after save');
  await removeBtn.onclick();
  await removeBtn.onclick();

  assert.equal(await caches.has(timeline[0].name), false, 'active bucket must be deleted on remove()');
  assert.equal(await caches.has(extraOrphan1), false, 'unreferenced same-pack bucket 1 must be swept on remove()');
  assert.equal(await caches.has(extraOrphan2), false, 'unreferenced same-pack bucket 2 must be swept on remove()');
  assert.equal(await caches.has(leasedSamePack), true, 'actively leased same-pack bucket must be preserved on remove()');
  assert.equal(await caches.has(freshChatOrphan), true, 'other pack bucket within grace window must be preserved on remove()');

  // Verify lease cleanup in finally when save() fails mid-download
  failPackFetch = true;
  await meta.delete(root + 'pocket/pending-' + leasedSamePack);
  const outfitArticle3 = findById(elements.all, 'app-outfit-microscope');
  const takeBtnFail = findButtons(outfitArticle3).find(b => b.className === 'take');
  await takeBtnFail.onclick();
  const leasesAfterFail = (await meta.keys()).filter(k => k.url.includes('pocket/pending-'));
  assert.equal(leasesAfterFail.length, 0, 'save() finally must delete pending-* lease on failure');
});

test('pocket/storage.js detects residual hzz-pouch-* caches, renders cleanup button, performs race-safe cleanup, and hides when clean', async () => {
  const { caches } = createMockCacheStorage();
  const base = 'https://example.test/pocket/';
  const meta = await caches.open('hzz-pouch-shell-1');

  const packs = [{ id: 'fan', total: 1024 }];
  const activeBucket = 'hzz-pouch-fan-1-v1';
  const orphanA = 'hzz-pouch-shijing-1-v1';
  const orphanB = 'hzz-pouch-chat-stories-2-v1';
  const leasedBucket = 'hzz-pouch-stars-3-v1';
  const racedBucket = 'hzz-pouch-film-4-v1';

  await meta.put(base + 'ready-fan', new Response(activeBucket));
  await meta.put(base + 'pending-' + leasedBucket, new Response(String(Date.now() + 120_000)));
  await (await caches.open(activeBucket)).put('https://example.test/apps/fan/index.html', new Response('fan'));
  await (await caches.open(orphanA)).put('https://example.test/apps/shijing/a.jpg', new Response('x'.repeat(2048)));
  await (await caches.open(orphanB)).put('https://example.test/apps/chat-stories/a.json', new Response('y'.repeat(1024)));
  await (await caches.open(leasedBucket)).put('https://example.test/apps/stars/a.js', new Response('z'.repeat(4096)));
  await (await caches.open(racedBucket)).put('https://example.test/apps/film/a.js', new Response('w'.repeat(512)));

  const posted = [];
  const rows = [];
  const elements = {
    usage: { open: true, ontoggle: null },
    'usage-refresh': { onclick: null, disabled: false },
    'usage-clean': { onclick: null, hidden: true, disabled: false },
    volumes: { open: false, ontoggle: null },
    'usage-rows': {
      replaceChildren() { rows.length = 0; },
      append(el) { rows.push(el); },
    },
    'site-meter': { hidden: true, value: 0 },
    'site-usage': { textContent: '' },
  };
  const document = {
    getElementById: (id) => elements[id],
    createElement: (tag) => ({ tag, textContent: '', children: [], append(...kids) { this.children.push(...kids); } }),
  };

  // Simulate TOCTOU race: right before racedBucket is deleted, another tab leases it
  const origDelete = caches.delete.bind(caches);
  let raceInjected = false;
  caches.delete = async (name) => {
    if (!raceInjected && name === orphanA) {
      raceInjected = true;
      await meta.put(base + 'pending-' + racedBucket, new Response(String(Date.now() + 120_000)));
    }
    return origDelete(name);
  };

  const storageCode = fs.readFileSync(path.join(repoRoot, 'pocket/storage.js'), 'utf8');
  const sandbox = {
    document,
    window: { HZZ_PACKS: packs, worksSource: { film: async () => [] } },
    localStorage: { getItem: () => null },
    caches,
    navigator: {
      storage: { estimate: async () => ({ usage: 8192, quota: 100000 }) },
      serviceWorker: { controller: { postMessage(msg) { posted.push(msg); } } },
    },
    location: { href: base },
    URL, TextEncoder, Response, setTimeout, clearTimeout,
    addEventListener: () => {},
  };
  vm.runInNewContext(storageCode, sandbox, { filename: 'pocket/storage.js' });

  // Measure detects 3 residual buckets (orphanA, orphanB, racedBucket) and skips activeBucket & leasedBucket
  await elements['usage-refresh'].onclick();
  const residualRow = rows.find(r => r.children[0]?.textContent?.startsWith('残留离线缓存'));
  assert.ok(residualRow, 'expected residual cache row');
  assert.equal(residualRow.children[0].textContent, '残留离线缓存 · 3 个');
  assert.equal(residualRow.children[1].textContent, '3.5 KiB');
  assert.equal(elements['usage-clean'].hidden, false, 'cleanup button must be visible when residuals exist');


  // If a ready or pending entry becomes unreadable, cleanup must stop before deleting anything.
  const openBeforeFault = caches.open.bind(caches);
  for (const field of ['ready-fan', 'pending-' + leasedBucket]) {
    caches.open = async name => {
      const handle = await openBeforeFault(name);
      if (name === 'hzz-pouch-shell-1') {
        const read = handle.match.bind(handle);
        handle.match = async key => {
          if ((key.url || key) === base + field) throw Error('temporary read error');
          return read(key);
        };
      }
      return handle;
    };
    await elements['usage-clean'].onclick();
    for (const bucket of [activeBucket, leasedBucket, orphanA, orphanB, racedBucket]) {
      assert.equal(await caches.has(bucket), true, 'failed to read ' + field);
    }
    assert.equal(elements['usage-clean'].disabled, false);
    caches.open = openBeforeFault;
  }
  await caches.open('hzz-pouch-shell-2');
  await elements['usage-refresh'].onclick();

  // Click cleanup -> deletes orphanA and orphanB, spares racedBucket (leased mid-loop), activeBucket, leasedBucket, and shell
  await elements['usage-clean'].onclick();
  assert.equal(await caches.has('hzz-pouch-shell-2'), true, 'unknown shell cache must be preserved');
  assert.equal(await caches.has(orphanA), false, 'orphanA must be deleted');
  assert.equal(await caches.has(orphanB), false, 'orphanB must be deleted');
  assert.equal(await caches.has(racedBucket), true, 'racedBucket leased before delete must be spared');
  assert.equal(await caches.has(activeBucket), true, 'active ready-* bucket must be preserved');
  assert.equal(await caches.has(leasedBucket), true, 'leased bucket must be preserved');
  assert.equal(await caches.has('hzz-pouch-shell-1'), true, 'shell cache must be preserved');
  assert.ok(posted.some(m => m.type === 'pouch-invalidate' && m.all === true), 'cleanup must notify SW');
  assert.ok(elements['site-usage'].textContent.includes('已清理 2 个残留离线缓存'), 'status must report cleanup count');
  assert.equal(elements['usage-clean'].hidden, true, 'cleanup button must hide once no residuals remain');
  assert.equal(rows.some(r => r.children[0]?.textContent?.startsWith('残留离线缓存')), false, 'residual row must hide when clean');
});

test('worker keeps installed packs and leases when Cache API metadata reads fail', async () => {
  const scope = 'https://example.test/huazizai/';
  const ts = (Date.now() - 20 * 60 * 1000).toString(36);
  for (const kind of ['ready', 'pending']) {
    const worker = loadWorker({ scope });
    const bucket = 'hzz-pouch-fan-' + ts + '-v1';
    const field = kind === 'ready' ? 'ready-fan' : 'pending-' + bucket;
    await worker.caches.open(bucket);
    const shell = 'hzz-pouch-shell-1';
    const meta = await worker.caches.open(shell);
    await meta.put(scope + 'pocket/' + field, new Response(kind === 'ready' ? bucket : String(Date.now() + 60000)));
    const open = worker.caches.open.bind(worker.caches);
    worker.caches.open = async name => {
      const handle = await open(name);
      if (name === shell) {
        const read = handle.match.bind(handle);
        handle.match = async key => {
          if ((key.url || key) === scope + 'pocket/' + field) throw Error('temporary read error');
          return read(key);
        };
      }
      return handle;
    };
    await worker.dispatchActivate();
    assert.equal(worker.claimCalled, true);
    assert.equal(await worker.caches.has(bucket), true, kind + ' lookup failed; bucket must be retained');
  }
});

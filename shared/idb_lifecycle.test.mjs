import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const albumSrc = fs.readFileSync(path.join(root, 'products/pets/album.js'), 'utf8');
const personalityHtml = fs.readFileSync(path.join(root, 'products/pets/personality/index.html'), 'utf8');
const negativeSrc = fs.readFileSync(path.join(root, 'apps/film/negative.js'), 'utf8');
const archiveSrc = fs.readFileSync(path.join(root, 'pocket/archive.js'), 'utf8');
const worksSrc = fs.readFileSync(path.join(root, 'pocket/works.js'), 'utf8');

const VALID_PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';
const VALID_JPEG_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

function makeDOMStringList(initial = []) {
  const set = new Set(initial);
  return {
    contains: (name) => set.has(name),
    add: (name) => set.add(name),
    get length() { return set.size; },
  };
}

function makeElement(tag = 'div') {
  const el = {
    tagName: tag.toUpperCase(),
    id: '',
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    hidden: false,
    disabled: false,
    open: false,
    checked: false,
    files: [],
    scrollTop: 0,
    children: [],
    parentElement: { hidden: false },
    beforeNodes: [],
    classList: {
      _set: new Set(),
      toggle(name, force) {
        if (force) this._set.add(name);
        else this._set.delete(name);
      },
    },
    before(node) { this.beforeNodes.push(node); },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = [...nodes]; },
    querySelector(sel) {
      if (sel === '.note') return this._note || null;
      if (sel === '.prints') return this._prints || null;
      if (sel === '.tabs') return this._tabs || null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'button') return this._buttons || [];
      if (sel === 'input,select,button') return this._controls || [];
      return [];
    },
    showModal() { this.open = true; },
    close() {
      this.open = false;
      this.onclose?.();
    },
    click() { this.onclick?.(); },
    focus() {},
  };
  return el;
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function makeAlbumHarness(indexedDB, source = albumSrc) {
  const section = makeElement('section');
  const printsEl = makeElement('div');
  const tabsEl = makeElement('div');
  const artwork = makeElement('dialog');
  artwork.querySelector = () => ({ src: '', alt: '' });
  const document = {
    getElementById: () => null,
    createElement: (tag) => makeElement(tag),
  };
  const windowObj = { document };
  const ctx = {
    window: windowObj,
    document,
    $: (sel) => {
      if (sel === 'section') return section;
      if (sel === '.prints') return printsEl;
      if (sel === '.tabs') return tabsEl;
      if (sel === '#artwork') return artwork;
      return makeElement();
    },
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Blob: class MockBlob {
      constructor(parts, opts = {}) {
        this._parts = parts;
        this.type = opts.type || '';
      }
      async arrayBuffer() { return new Uint8Array([1, 2, 3]).buffer; }
    },
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    Uint8Array,
    Uint32Array,
    Int32Array,
    DataView,
    Set,
    Promise,
    Error,
    Date,
    Math,
    Array,
    ArrayBuffer,
    confirm: () => true,
  };
  if (indexedDB !== undefined) ctx.indexedDB = indexedDB;
  ctx.globalThis = ctx;
  vm.runInNewContext(source, ctx);
  return { windowObj, printsEl };
}

function makeNegativeHarness(indexedDB, { profile } = {}) {
  const els = {};
  const ids = [
    'desk', 'drawer', 'drawer-msg', 'neg-store', 'reel-count', 'reel-query',
    'reel-format', 'reel-sort', 'reel-total', 'reel-clear', 'library',
    'negative-name', 'confirm-negative', 'negative-info', 'negative-ok',
    'negative-confirm', 'negative-stop', 'shut', 'fresh', 'reels',
    'year', 'tag0', 'tag1', 'tag2', 'closing', 'from', 'to', 'story-heading',
  ];
  for (const id of ids) {
    const el = makeElement();
    el.id = id;
    els[id] = el;
  }
  els.drawer._note = makeElement('p');
  els.year.value = '2026';

  const messages = [];
  const document = {
    createElement: (tag) => {
      const el = makeElement(tag);
      if (tag === 'canvas') {
        el.getContext = () => ({ drawImage() {} });
        el.toBlob = (cb) => cb(new ctx.Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }));
      }
      return el;
    },
    querySelectorAll: () => [],
  };
  const windowObj = {
    addEventListener() {},
    dispatchEvent() {},
    scrollTo() {},
  };
  const ctx = {
    window: windowObj,
    document,
    location: { hash: '' },
    $: (id) => els[id],
    msg: (m) => messages.push(m),
    draw() {},
    refresh() {},
    missing: () => 0,
    storyName: (n) => n,
    presets: [{ name: '四格' }],
    tones: [{}],
    filmStories: [],
    layout: 0,
    count: 4,
    tone: 0,
    inDemo: false,
    storyCode: -1,
    storyLine: 0,
    busy: false,
    redrawId: 0,
    cancelAnimationFrame() {},
    canvas: {},
    photos: Array.from({ length: 4 }, () => ({
      image: {},
      sourceBytes: new Uint8Array([1, 2, 3]).buffer,
      x: 0,
      y: 0,
      scale: 1,
    })),
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Blob: class MockBlob {
      constructor(parts, opts = {}) {
        this._parts = parts;
        this.type = opts.type || '';
      }
      async arrayBuffer() { return new Uint8Array([1, 2, 3]).buffer; }
    },
    Image: class MockImage { async decode() {} },
    Map, Set, Array, Object, Number, String, Date, Math, Error, Promise, URLSearchParams,
  };
  if (profile) ctx.HZZ_PROFILE = profile;
  if (indexedDB !== undefined) ctx.indexedDB = indexedDB;
  ctx.globalThis = ctx;
  vm.runInNewContext(negativeSrc, ctx);
  return { els, messages, windowObj };
}

function makeWorksHarness(indexedDB) {
  const panel = makeElement('details');
  panel.open = true;
  const query = makeElement('input');
  const kind = makeElement('select');
  const sort = makeElement('select');
  const refresh = makeElement('button');
  panel._controls = [query, kind, sort, refresh];
  const list = makeElement('div');
  const status = makeElement('p');
  const els = { works: panel, 'work-list': list, 'work-count': status };
  const windowObj = {};
  const ctx = {
    window: windowObj,
    document: {
      getElementById: (id) => els[id],
      createElement: (tag) => makeElement(tag),
    },
    localStorage: { getItem: () => null },
    addEventListener() {},
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Blob: class MockBlob { constructor(parts) { this._parts = parts; } },
    Image: class MockImage {},
    TextEncoder,
    Error, Promise, Object, Array, Number, Date,
  };
  if (indexedDB !== undefined) ctx.indexedDB = indexedDB;
  ctx.globalThis = ctx;
  vm.runInNewContext(worksSrc, ctx);
  return { worksSource: windowObj.worksSource, status };
}

function makeArchiveHarness(indexedDB, { onLocalSetItem } = {}) {
  const localMap = new Map();
  const els = {
    archives: makeElement('details'),
    'archive-status': makeElement('p'),
    'archive-plan': makeElement('div'),
    'archive-rows': makeElement('div'),
    'archive-input': makeElement('input'),
    'pick-works': makeElement('button'),
    'open-archive': makeElement('button'),
    'apply-archive': makeElement('button'),
    'cancel-archive': makeElement('button'),
  };
  els['archive-plan'].hidden = true;
  els.archives._buttons = [els['pick-works'], els['open-archive'], els['apply-archive'], els['cancel-archive']];

  const worksSource = {
    names: { photocard: '小卡', itabag: '痛包', film: '胶卷底片' },
    library(key) {
      const rows = JSON.parse(localMap.get(key) ?? '[]');
      if (!Array.isArray(rows) || rows.length > 6) throw Error('invalid');
      return rows;
    },
    async film() { return []; },
    async load() {},
  };

  class MockImage {
    set src(v) { this._src = v; }
    async decode() { this.naturalWidth = 192; this.naturalHeight = 192; }
  }
  class MockBlob {
    constructor(parts, opts = {}) {
      this._parts = parts;
      this.type = opts.type || '';
      this.size = parts.reduce((n, p) => n + (p?.byteLength ?? p?.length ?? 0), 0);
    }
  }
  class MockFileReader {
    readAsDataURL(blob) {
      queueMicrotask(() => {
        this.result = 'data:' + blob.type + ';base64,' + Buffer.from(blob._parts[0]).toString('base64');
        this.onload?.();
      });
    }
  }

  const ctx = {
    window: { worksSource },
    document: {
      getElementById: (id) => els[id],
      createElement: (tag) => makeElement(tag),
    },
    localStorage: {
      getItem: (k) => (localMap.has(k) ? localMap.get(k) : null),
      setItem: (k, v) => {
        if (onLocalSetItem) onLocalSetItem(k, v, localMap);
        localMap.set(k, String(v));
      },
      removeItem: (k) => localMap.delete(k),
    },
    Image: MockImage,
    FileReader: MockFileReader,
    Blob: MockBlob,
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    TextEncoder,
    Uint8Array, Uint32Array, Int32Array, DataView,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    crypto: { randomUUID: () => randomUUID() },
    setTimeout, clearTimeout,
  };
  if (indexedDB !== undefined) ctx.indexedDB = indexedDB;
  ctx.globalThis = ctx;
  vm.runInNewContext(archiveSrc, ctx);

  function makeFilmArchive(extraItems = []) {
    const tile = { data: VALID_JPEG_DATA_URL, x: 0, y: 0, scale: 1 };
    const filmItem = {
      type: 'film',
      work: {
        name: '测试底片',
        time: 1700000002000,
        layout: 0,
        count: 4,
        tone: 1,
        values: ['2026', 'a', 'b', 'c', 'd', 'e', 'f'],
        preview: VALID_JPEG_DATA_URL,
        tiles: [{ ...tile }, { ...tile }, { ...tile }, { ...tile }],
      },
    };
    const body = { format: 'huazizai-works-v1', items: [filmItem, ...extraItems] };
    const sha256 = createHash('sha256').update(JSON.stringify(body)).digest('hex');
    return JSON.stringify({ body, sha256 });
  }

  async function importAndApply(extraItems = []) {
    const jsonText = makeFilmArchive(extraItems);
    els['archive-input'].files = [{ size: Buffer.byteLength(jsonText), text: async () => jsonText }];
    await els['archive-input'].onchange();
    await els['apply-archive'].onclick();
  }

  return { els, localMap, importAndApply };
}

test('products/pets/album.js: handles onblocked, late onsuccess close, onupgradeneeded contains, onversionchange, onclose reconnect, InvalidStateError retry, tx.onerror/onabort, and unavailable indexedDB', async () => {
  // 1. onblocked rejects cleanly and late onsuccess closes the leaked connection
  let lateDbClosed = 0;
  let openCalls = 0;
  let activeDb = null;
  let createStoreCalls = 0;
  let txMode = 'ok';
  let staleOnce = false;

  const mockIdb = {
    open(name, version) {
      assert.equal(name, 'huazizai-pet-prints');
      assert.equal(version, 1);
      openCalls++;
      const req = {};
      if (openCalls === 1) {
        queueMicrotask(() => {
          req.onblocked?.();
          // Simulate late onsuccess after blocked rejection
          req.result = {
            objectStoreNames: makeDOMStringList(['prints']),
            close() { lateDbClosed++; },
          };
          req.onsuccess?.();
        });
        return req;
      }
      queueMicrotask(() => {
        const stores = makeDOMStringList(openCalls === 2 ? ['prints'] : []);
        const db = {
          closed: 0,
          objectStoreNames: stores,
          createObjectStore(storeName, opts) {
            createStoreCalls++;
            assert.equal(storeName, 'prints');
            assert.equal(opts?.keyPath, 'key');
            stores.add(storeName);
          },
          close() { this.closed++; },
          transaction(storeName) {
            assert.equal(storeName, 'prints');
            if (staleOnce) {
              staleOnce = false;
              const err = new Error('closing');
              err.name = 'InvalidStateError';
              throw err;
            }
            const tx = {
              error: null,
              oncomplete: null,
              onabort: null,
              onerror: null,
              abort() {},
              objectStore() {
                return {
                  put() {
                    const op = { result: 'ok' };
                    queueMicrotask(() => {
                      if (txMode === 'onerror') {
                        tx.error = Object.assign(new Error('disk full'), { name: 'QuotaExceededError' });
                        tx.onerror?.();
                        tx.oncomplete?.(); // must not resolve after error
                      } else if (txMode === 'onabort-null') {
                        tx.error = null;
                        tx.onabort?.();
                      } else {
                        tx.oncomplete?.();
                      }
                    });
                    return op;
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = db;
        req.onupgradeneeded?.();
        activeDb = db;
        req.onsuccess?.();
      });
      return req;
    },
  };

  const { windowObj } = makeAlbumHarness(mockIdb);

  // First open blocks -> rejects cleanly, late onsuccess closes connection
  await assert.rejects(() => windowObj.savePetPrint(VALID_PNG_DATA_URL, 'a.png', 0), /blocked/);
  await flush();
  assert.equal(lateDbClosed, 1, 'late onsuccess after blocked must close connection');

  // Second open succeeds; onupgradeneeded sees existing 'prints' and skips createObjectStore
  await windowObj.savePetPrint(VALID_PNG_DATA_URL, 'a.png', 0);
  assert.equal(openCalls, 2);
  assert.equal(createStoreCalls, 0, 'must not recreate existing prints store');

  // onversionchange closes db and clears cache; next call opens #3 and creates missing store
  const db2 = activeDb;
  db2.onversionchange();
  assert.equal(db2.closed, 1);
  await windowObj.savePetPrint(VALID_PNG_DATA_URL, 'b.png', 0);
  assert.equal(openCalls, 3);
  assert.equal(createStoreCalls, 1, 'must create prints store when absent');

  // onclose clears cache; next call opens #4
  activeDb.onclose();
  await windowObj.savePetPrint(VALID_PNG_DATA_URL, 'c.png', 0);
  assert.equal(openCalls, 4);

  // Stale connection throwing InvalidStateError resets cache and retries once (#5)
  staleOnce = true;
  const db4 = activeDb;
  await windowObj.savePetPrint(VALID_PNG_DATA_URL, 'd.png', 0);
  assert.equal(openCalls, 5);
  assert.equal(db4.closed, 1);

  // tx.onerror rejects without false-positive success
  txMode = 'onerror';
  await assert.rejects(() => windowObj.savePetPrint(VALID_PNG_DATA_URL, 'e.png', 0), /disk full/);

  // tx.onabort with tx.error === null rejects with fallback error
  txMode = 'onabort-null';
  await assert.rejects(() => windowObj.savePetPrint(VALID_PNG_DATA_URL, 'f.png', 0), /storage/);

  // Unavailable indexedDB rejects cleanly
  const unavail = makeAlbumHarness(undefined);
  await assert.rejects(() => unavail.windowObj.savePetPrint(VALID_PNG_DATA_URL, 'g.png', 0), /storage/);

  // Sync indexedDB.open throw rejects cleanly
  const syncThrow = makeAlbumHarness({
    open() { throw new Error('sync open failed'); },
  });
  await assert.rejects(() => syncThrow.windowObj.savePetPrint(VALID_PNG_DATA_URL, 'h.png', 0), /sync open failed/);
});

test('products/pets/personality/index.html: inlined album.js matches source and enforces onblocked + late onsuccess close', async () => {
  assert.ok(personalityHtml.includes(albumSrc), 'personality/index.html must inline exact updated products/pets/album.js');
  // Run the extracted inlined album block directly from personality/index.html
  const start = personalityHtml.indexOf('// Local, opt-in copies of the rendered PNG.');
  assert.ok(start >= 0);
  const inlinedAlbum = personalityHtml.slice(start, start + albumSrc.length);
  let closed = 0;
  const { windowObj } = makeAlbumHarness({
    open() {
      const req = {};
      queueMicrotask(() => {
        req.onblocked?.();
        req.result = { close() { closed++; } };
        req.onsuccess?.();
      });
      return req;
    },
  }, inlinedAlbum);
  await assert.rejects(() => windowObj.savePetPrint(VALID_PNG_DATA_URL, 'p.png', 0), /blocked/);
  await flush();
  assert.equal(closed, 1);
});

test('apps/film/negative.js: private-mode fallback covers SecurityError, InvalidStateError, UnknownError, and unavailable indexedDB', async () => {
  for (const errorName of ['SecurityError', 'InvalidStateError', 'UnknownError']) {
    const idb = {
      open() {
        const req = {};
        queueMicrotask(() => {
          const err = new Error(errorName + ' simulated');
          err.name = errorName;
          req.error = err;
          req.onerror?.();
        });
        return req;
      },
    };
    const h = makeNegativeHarness(idb);
    await flush();
    assert.equal(h.els['reel-count'].textContent, '打开', `${errorName} should fall back to memory`);
    assert.equal(h.els.desk.beforeNodes.length, 1, `${errorName} should mount temporary warning once`);
    assert.match(h.els.drawer._note.textContent, /底片仅本页暂存/);
  }

  // Unavailable indexedDB (undefined) in auto mode also falls back to temporary memory
  const hUnavail = makeNegativeHarness(undefined);
  await flush();
  assert.equal(hUnavail.els['reel-count'].textContent, '打开');
  assert.equal(hUnavail.els.desk.beforeNodes.length, 1);

  // Synchronous SecurityError thrown by indexedDB.open also falls back
  const hSync = makeNegativeHarness({
    open() {
      const err = new Error('insecure');
      err.name = 'SecurityError';
      throw err;
    },
  });
  await flush();
  assert.equal(hSync.els['reel-count'].textContent, '打开');
  assert.equal(hSync.els.desk.beforeNodes.length, 1);
});

test('apps/film/negative.js: handles onblocked + late onsuccess close, onclose reconnect, InvalidStateError retry, and loadCatalog tx.onerror', async () => {
  let openCalls = 0;
  let lateClosed = 0;
  let activeDb = null;
  let createStoreCalls = 0;
  let failLoadCatalog = false;
  let staleOnce = false;

  const idb = {
    open(name, version) {
      assert.equal(name, 'huazizai-film-shelf');
      assert.equal(version, 1);
      openCalls++;
      const req = {};
      if (openCalls === 1) {
        queueMicrotask(() => {
          req.onblocked?.();
          req.result = { close() { lateClosed++; } };
          req.onsuccess?.();
        });
        return req;
      }
      queueMicrotask(() => {
        const stores = makeDOMStringList(['negatives']);
        const db = {
          closed: 0,
          objectStoreNames: stores,
          createObjectStore() { createStoreCalls++; },
          close() { this.closed++; },
          transaction() {
            if (staleOnce) {
              staleOnce = false;
              const err = new Error('closing');
              err.name = 'InvalidStateError';
              throw err;
            }
            const tx = {
              error: null,
              oncomplete: null,
              onabort: null,
              onerror: null,
              abort() {},
              objectStore() {
                return {
                  count() {
                    const q = { result: 2 };
                    queueMicrotask(() => tx.oncomplete?.());
                    return q;
                  },
                  openCursor() {
                    const cursor = { result: null, onsuccess: null, onerror: null };
                    queueMicrotask(() => {
                      if (failLoadCatalog) {
                        tx.error = new Error('cursor tx error');
                        tx.onerror?.();
                        tx.oncomplete?.(); // must not resolve after error
                      } else {
                        cursor.onsuccess?.();
                        tx.oncomplete?.();
                      }
                    });
                    return cursor;
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = db;
        req.onupgradeneeded?.();
        activeDb = db;
        req.onsuccess?.();
      });
      return req;
    },
  };

  const h = makeNegativeHarness(idb);
  await flush();
  // Initial updateCount hit onblocked -> shows '存储不可用' (does NOT fall back to memory) and closes late connection
  assert.equal(h.els['reel-count'].textContent, '存储不可用');
  assert.equal(lateClosed, 1, 'late onsuccess after blocked must close connection');
  assert.equal(h.els.desk.beforeNodes.length, 0, 'blocked must not trigger temporary memory fallback');

  // Opening drawer triggers fill() -> loadCatalog() -> open #2 succeeds, skips createObjectStore
  h.els.reels.click();
  await flush();
  assert.equal(openCalls, 2);
  assert.equal(createStoreCalls, 0);
  assert.equal(h.els['reel-total'].textContent, '底片 0 / 0 份');

  // onclose clears cached connection; next fill() opens #3
  activeDb.onclose();
  h.els.reels.click();
  await flush();
  assert.equal(openCalls, 3);

  // Stale InvalidStateError on db.transaction resets cache and retries once (#4)
  staleOnce = true;
  const db3 = activeDb;
  h.els.reels.click();
  await flush();
  assert.equal(openCalls, 4);
  assert.equal(db3.closed, 1);

  // loadCatalog tx.onerror rejects cleanly and displays Chinese fallback message instead of hanging
  failLoadCatalog = true;
  h.els.reels.click();
  await flush();
  assert.equal(h.els['drawer-msg'].textContent, '无法读取底片。你仍可排版和保存图片。');
});

test('pocket/works.js: handles missing negatives store, onblocked + late onsuccess close, tx.onerror/onabort, and unavailable indexedDB', async () => {
  // 1. Missing 'negatives' store resolves [] without calling db.transaction
  let txCalled = 0;
  let dbClosed = 0;
  const hMissing = makeWorksHarness({
    open() {
      const req = {};
      queueMicrotask(() => {
        req.result = {
          objectStoreNames: makeDOMStringList([]),
          close() { dbClosed++; },
          transaction() { txCalled++; throw new Error('should not be called'); },
        };
        req.onsuccess?.();
      });
      return req;
    },
  });
  const rows = await hMissing.worksSource.film();
  assert.deepEqual([...rows], []);
  assert.equal(txCalled, 0);
  assert.equal(dbClosed, 1);

  // 2. onblocked rejects cleanly and late onsuccess closes connection
  let lateClosed = 0;
  const hBlocked = makeWorksHarness({
    open() {
      const req = {};
      queueMicrotask(() => {
        req.onblocked?.();
        req.result = { close() { lateClosed++; } };
        req.onsuccess?.();
      });
      return req;
    },
  });
  await assert.rejects(() => hBlocked.worksSource.film(), /blocked/);
  await flush();
  assert.equal(lateClosed, 1);

  // 3. tx.onerror rejects without false-positive success
  const hTxErr = makeWorksHarness({
    open() {
      const req = {};
      queueMicrotask(() => {
        req.result = {
          objectStoreNames: makeDOMStringList(['negatives']),
          close() {},
          transaction() {
            const tx = { error: null, oncomplete: null, onabort: null, onerror: null };
            return {
              set oncomplete(fn) { tx.oncomplete = fn; },
              set onabort(fn) { tx.onabort = fn; },
              set onerror(fn) { tx.onerror = fn; },
              get error() { return tx.error; },
              objectStore() {
                return {
                  openCursor() {
                    queueMicrotask(() => {
                      tx.error = new Error('read failed');
                      tx.onerror?.();
                      tx.oncomplete?.();
                    });
                    return {};
                  },
                };
              },
            };
          },
        };
        req.onsuccess?.();
      });
      return req;
    },
  });
  await assert.rejects(() => hTxErr.worksSource.film(), /read failed/);

  // 4. Unavailable indexedDB rejects cleanly
  const hUnavail = makeWorksHarness(undefined);
  await assert.rejects(() => hUnavail.worksSource.film(), /storage/);
});

test('pocket/archive.js: appendFilm & removeFilm handle onblocked + late onsuccess close, tx.onerror, objectStoreNames.contains, and unavailable indexedDB', async () => {
  // 1. appendFilm onblocked rejects cleanly, closes late connection, and leaves buttons enabled
  let lateClosed = 0;
  const hBlocked = makeArchiveHarness({
    open() {
      const req = {};
      queueMicrotask(() => {
        req.onblocked?.();
        req.result = { close() { lateClosed++; } };
        req.onsuccess?.();
      });
      return req;
    },
  });
  await hBlocked.importAndApply();
  await flush();
  assert.match(hBlocked.els['archive-status'].textContent, /胶卷底片存储正被其他标签页占用/);
  assert.equal(lateClosed, 1);
  assert.ok(hBlocked.els.archives._buttons.every((b) => !b.disabled));

  // 2. appendFilm tx.onerror rejects cleanly (no false-positive success) and skips duplicate createObjectStore
  let createStoreCalls = 0;
  const hTxErr = makeArchiveHarness({
    open() {
      const req = {};
      queueMicrotask(() => {
        req.result = {
          objectStoreNames: makeDOMStringList(['negatives']),
          createObjectStore() { createStoreCalls++; },
          close() {},
          transaction() {
            const tx = { error: null, oncomplete: null, onabort: null, onerror: null };
            queueMicrotask(() => {
              tx.error = new Error('write io error');
              tx.onerror?.();
              tx.oncomplete?.();
            });
            return {
              set oncomplete(fn) { tx.oncomplete = fn; },
              set onabort(fn) { tx.onabort = fn; },
              set onerror(fn) { tx.onerror = fn; },
              get error() { return tx.error; },
              objectStore() { return { add() {} }; },
            };
          },
        };
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  });
  await hTxErr.importAndApply();
  assert.match(hTxErr.els['archive-status'].textContent, /write io error/);
  assert.equal(createStoreCalls, 0);

  // 3. removeFilm onblocked during rollback does not hang and reports incomplete rollback
  let openCount = 0;
  let rollbackLateClosed = 0;
  const itabagItem = {
    type: 'itabag',
    work: {
      name: '测试痛包',
      time: 1700000003000,
      bagIdx: 0,
      clothIdx: 0,
      design: 0,
      badges: [{ x: 200, y: 300, r: 80, rot: 0, png: VALID_PNG_DATA_URL }],
    },
  };
  const hRollbackBlocked = makeArchiveHarness({
    open() {
      openCount++;
      const req = {};
      if (openCount === 1) {
        // appendFilm succeeds
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: makeDOMStringList(['negatives']),
            close() {},
            transaction() {
              const tx = { oncomplete: null };
              queueMicrotask(() => tx.oncomplete?.());
              return {
                set oncomplete(fn) { tx.oncomplete = fn; },
                set onabort(_) {},
                set onerror(_) {},
                objectStore() { return { add() {} }; },
              };
            },
          };
          req.onsuccess?.();
        });
      } else {
        // removeFilm blocks
        queueMicrotask(() => {
          req.onblocked?.();
          req.result = { close() { rollbackLateClosed++; } };
          req.onsuccess?.();
        });
      }
      return req;
    },
  }, {
    onLocalSetItem(k) {
      if (k === 'huazizai:bag:designs:v1') {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
    },
  });
  await hRollbackBlocked.importAndApply([itabagItem]);
  await flush();
  assert.match(hRollbackBlocked.els['archive-status'].textContent, /回滚未完全成功/);
  assert.equal(rollbackLateClosed, 1);

  // 4. Unavailable indexedDB rejects cleanly
  const hUnavail = makeArchiveHarness(undefined);
  await hUnavail.importAndApply();
  assert.match(hUnavail.els['archive-status'].textContent, /胶卷底片存储不可用/);
});

test('pocket/archive.js: appendFilm aborts readwrite transaction on sync DataCloneError so partial writes are never committed', async () => {
  const tile = { data: VALID_JPEG_DATA_URL, x: 0, y: 0, scale: 1 };
  const secondFilmItem = {
    type: 'film',
    work: {
      name: '测试底片二',
      time: 1700000002500,
      layout: 0,
      count: 4,
      tone: 1,
      values: ['2026', 'x', 'y', 'z', 'd', 'e', 'f'],
      preview: VALID_JPEG_DATA_URL,
      tiles: [{ ...tile }, { ...tile }, { ...tile }, { ...tile }],
    },
  };

  for (const abortMode of ['async', 'sync', 'throw']) {
    const untouched = { id: 'untouched', version: 'v0', time: 1700000000000, name: '原有底片' };
    const committed = new Map([[untouched.id, untouched]]);
    let abortCalls = 0;

    const transactionalIdb = {
      open() {
        const req = {};
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: makeDOMStringList(['negatives']),
            close() {},
            transaction(_storeName, _mode) {
              const staged = new Map(committed);
              let aborted = false;
              let addCount = 0;
              const tx = {
                error: null,
                oncomplete: null,
                onabort: null,
                onerror: null,
                abort() {
                  abortCalls++;
                  aborted = true;
                  staged.clear();
                  if (abortMode === 'throw') {
                    throw new Error('abort failed');
                  }
                  if (abortMode === 'sync') {
                    tx.onabort?.();
                  } else {
                    queueMicrotask(() => tx.onabort?.());
                  }
                },
                objectStore() {
                  return {
                    add(row) {
                      addCount++;
                      if (addCount === 2) {
                        const err = new Error('DataCloneError: could not be cloned');
                        err.name = 'DataCloneError';
                        throw err;
                      }
                      staged.set(row.id, row);
                    },
                  };
                },
              };
              queueMicrotask(() => {
                if (aborted) return;
                committed.clear();
                for (const [k, v] of staged) committed.set(k, v);
                tx.oncomplete?.();
              });
              return tx;
            },
          };
          req.onsuccess?.();
        });
        return req;
      },
    };

    const h = makeArchiveHarness(transactionalIdb);
    await h.importAndApply([secondFilmItem]);
    await flush();

    assert.equal(abortCalls, 1, `abortMode=${abortMode}: tx.abort() must be called once`);
    assert.match(
      h.els['archive-status'].textContent,
      /DataCloneError: could not be cloned/,
      `abortMode=${abortMode}: must reject with triggering DataCloneError, not generic abort error`,
    );
    assert.deepEqual(
      [...committed.keys()],
      ['untouched'],
      `abortMode=${abortMode}: only untouched record may remain after aborted appendFilm`,
    );
  }
});

test('pocket/archive.js: removeFilm aborts readwrite transaction on sync exceptions in get loop or getReq.onsuccess delete without partial deletion', async () => {
  const tile = { data: VALID_JPEG_DATA_URL, x: 0, y: 0, scale: 1 };
  const secondFilmItem = {
    type: 'film',
    work: {
      name: '测试底片二',
      time: 1700000002500,
      layout: 0,
      count: 4,
      tone: 1,
      values: ['2026', 'x', 'y', 'z', 'd', 'e', 'f'],
      preview: VALID_JPEG_DATA_URL,
      tiles: [{ ...tile }, { ...tile }, { ...tile }, { ...tile }],
    },
  };
  const itabagItem = {
    type: 'itabag',
    work: {
      name: '测试痛包',
      time: 1700000003000,
      bagIdx: 0,
      clothIdx: 0,
      design: 0,
      badges: [{ x: 200, y: 300, r: 80, rot: 0, png: VALID_PNG_DATA_URL }],
    },
  };

  for (const throwAt of ['second-get', 'second-delete']) {
    const untouched = { id: 'untouched', version: 'v0', time: 1700000000000, name: '原有底片' };
    const committed = new Map([[untouched.id, untouched]]);
    let txNumber = 0;
    let removeAbortCalls = 0;

    const transactionalIdb = {
      open() {
        const req = {};
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: makeDOMStringList(['negatives']),
            close() {},
            transaction() {
              txNumber++;
              const isRemoveTx = txNumber === 2;
              const staged = new Map(committed);
              const pendingGets = [];
              let aborted = false;
              let getCount = 0;
              let deleteCount = 0;

              const tx = {
                error: null,
                oncomplete: null,
                onabort: null,
                onerror: null,
                abort() {
                  if (isRemoveTx) removeAbortCalls++;
                  aborted = true;
                  staged.clear();
                  queueMicrotask(() => tx.onabort?.());
                },
                objectStore() {
                  return {
                    add(row) {
                      staged.set(row.id, row);
                    },
                    get(id) {
                      getCount++;
                      if (isRemoveTx && throwAt === 'second-get' && getCount === 2) {
                        const err = new Error('DataError: invalid key');
                        err.name = 'DataError';
                        throw err;
                      }
                      const getReq = { result: undefined, onsuccess: null, onerror: null };
                      pendingGets.push({ id, getReq });
                      return getReq;
                    },
                    delete(id) {
                      deleteCount++;
                      if (isRemoveTx && throwAt === 'second-delete' && deleteCount === 2) {
                        const err = new Error('InvalidStateError: delete failed');
                        err.name = 'InvalidStateError';
                        throw err;
                      }
                      staged.delete(id);
                    },
                  };
                },
              };

              queueMicrotask(() => {
                if (aborted) return;
                for (const { id, getReq } of pendingGets) {
                  if (aborted) return;
                  getReq.result = staged.get(id);
                  getReq.onsuccess?.();
                }
                if (aborted) return;
                committed.clear();
                for (const [k, v] of staged) committed.set(k, v);
                tx.oncomplete?.();
              });
              return tx;
            },
          };
          req.onsuccess?.();
        });
        return req;
      },
    };

    const h = makeArchiveHarness(transactionalIdb, {
      onLocalSetItem(k) {
        if (k === 'huazizai:bag:designs:v1') {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
      },
    });
    await h.importAndApply([secondFilmItem, itabagItem]);
    await flush();

    assert.equal(removeAbortCalls, 1, `throwAt=${throwAt}: removeFilm must call tx.abort()`);
    assert.match(
      h.els['archive-status'].textContent,
      /回滚未完全成功/,
      `throwAt=${throwAt}: failed removeFilm rollback must report incomplete rollback`,
    );
    assert.equal(
      committed.size,
      3,
      `throwAt=${throwAt}: no partial deletion may be committed (untouched + 2 added films remain)`,
    );
    assert.deepEqual(committed.get('untouched'), untouched, `throwAt=${throwAt}: untouched record must remain intact`);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeElement(tagName = 'div') {
  const attrs = new Map();
  const listeners = new Map();
  const children = [];
  const el = {
    tagName: String(tagName).toUpperCase(),
    id: '',
    className: '',
    textContent: '',
    innerHTML: '',
    type: '',
    hidden: false,
    open: false,
    disabled: false,
    href: '',
    download: '',
    style: { cssText: '' },
    children,
    parentNode: null,
    dataset: {},
    setAttribute(k, v) {
      attrs.set(k, String(v));
      if (k === 'id') this.id = String(v);
    },
    getAttribute(k) {
      return attrs.has(k) ? attrs.get(k) : null;
    },
    hasAttribute(k) {
      return attrs.has(k);
    },
    appendChild(child) {
      child.parentNode = this;
      children.push(child);
      return child;
    },
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'string') {
          this.textContent += n;
        } else if (n) {
          this.appendChild(n);
        }
      }
    },
    prepend(child) {
      child.parentNode = this;
      children.unshift(child);
      return child;
    },
    insertAdjacentElement(_pos, child) {
      child.parentNode = this;
      children.push(child);
      return child;
    },
    after(child) {
      if (this.parentNode) {
        child.parentNode = this.parentNode;
        const idx = this.parentNode.children.indexOf(this);
        this.parentNode.children.splice(idx + 1, 0, child);
      }
    },
    remove() {
      if (this.parentNode) {
        const idx = this.parentNode.children.indexOf(this);
        if (idx >= 0) this.parentNode.children.splice(idx, 1);
        this.parentNode = null;
      }
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      const list = listeners.get(evt.type) || [];
      for (const fn of list) fn(evt);
    },
    click() {
      const evt = { type: 'click', preventDefault() {}, stopPropagation() {} };
      if (typeof this.onclick === 'function') this.onclick(evt);
      this.dispatchEvent(evt);
    },
    querySelector(sel) {
      return findOne(this, sel);
    },
    querySelectorAll(sel) {
      return findAll(this, sel);
    },
    focus() {},
    closest() { return null; },
  };
  return el;
}

function matchesSelector(el, sel) {
  if (!el || typeof el !== 'object') return false;
  if (sel.startsWith('#')) return el.id === sel.slice(1);
  if (sel.startsWith('.')) return (el.className || '').split(/\s+/).includes(sel.slice(1));
  return el.tagName === sel.toUpperCase();
}

function findAll(rootEl, sel, out = []) {
  for (const child of rootEl.children || []) {
    if (matchesSelector(child, sel)) out.push(child);
    findAll(child, sel, out);
  }
  return out;
}

function findOne(rootEl, sel) {
  const all = findAll(rootEl, sel);
  return all[0] || null;
}

function makeMockStorage(initial = {}, { throwOnGet = false, throwOnSet = false } = {}) {
  const map = new Map(Object.entries(initial));
  const writes = [];
  const removals = [];
  return {
    map,
    writes,
    removals,
    getItem(k) {
      if (throwOnGet) throw new Error('SecurityError: storage disabled');
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      if (throwOnSet) throw new Error('QuotaExceededError');
      writes.push([k, String(v)]);
      map.set(k, String(v));
    },
    removeItem(k) {
      removals.push(k);
      map.delete(k);
    },
  };
}

function extractStarsGuardScript() {
  const html = fs.readFileSync(path.join(root, 'apps/stars/index.html'), 'utf8');
  const m = html.match(/<script>([\s\S]*?window\.__starsStorageGuard[\s\S]*?)<\/script>/);
  assert.ok(m, 'inline __starsStorageGuard script must exist in apps/stars/index.html');
  return m[1];
}

function createStarsGuardSandbox(storage) {
  const head = makeElement('head');
  const body = makeElement('body');
  const docListeners = new Map();
  const winListeners = new Map();
  const dispatched = [];

  const document = {
    readyState: 'complete',
    head,
    body,
    createElement: (tag) => makeElement(tag),
    getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
  };

  const windowObj = {
    document,
    localStorage: storage,
    Event: class MockEvent {
      constructor(type) { this.type = type; }
    },
    CustomEvent: class CustomEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
      }
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      dispatched.push(evt);
      for (const fn of winListeners.get(evt.type) || []) fn(evt);
    },
    URL: {
      createObjectURL: () => 'blob:mock',
      revokeObjectURL: () => {},
    },
    Blob: class MockBlob {
      constructor(parts) { this.parts = parts; }
    },
    setTimeout: (fn) => { fn(); return 0; },
  };
  windowObj.window = windowObj;

  const ctx = vm.createContext({
    window: windowObj,
    document,
    localStorage: storage,
    URL: windowObj.URL,
    Blob: windowObj.Blob,
    Event: windowObj.Event,
    CustomEvent: windowObj.CustomEvent,
    setTimeout: windowObj.setTimeout,
    Map,
    Array,
    Object,
    JSON,
    String,
    Date,
    console,
  });

  vm.runInContext(extractStarsGuardScript(), ctx);
  return { guard: windowObj.__starsStorageGuard, document, windowObj, dispatched, body };
}

test('stars __starsStorageGuard: unavailable storage is not misclassified as corrupt', () => {
  const storage = makeMockStorage({}, { throwOnGet: true });
  const { guard, body } = createStarsGuardSandbox(storage);

  const res = guard.readJson('astral_tarot_codex_bookmarks_v1', ['fallback'], (v) => Array.isArray(v));
  assert.deepEqual(res, ['fallback']);
  assert.equal(guard.isBlocked('astral_tarot_codex_bookmarks_v1'), false);
  assert.deepEqual([...guard.getCorruptKeys()], []);
  assert.equal(findOne(body, '#stars-storage-guard'), null);
});

test('stars __starsStorageGuard: corrupt JSON and wrong root type block writes per key and preserve raw data', () => {
  const storage = makeMockStorage({
    astral_tarot_codex_bookmarks_v1: '{corrupt-json',
    astral_tarot_daily_table_v1: '[1,2,3]', // invalid root type (plain object expected)
    astral_tarot_field_notes_v1: '{"notes":[]}',
  });
  const { guard, body, dispatched } = createStarsGuardSandbox(storage);

  const bm = guard.readJson('astral_tarot_codex_bookmarks_v1', [], (v) => Array.isArray(v));
  assert.deepEqual(bm, []);
  const dt = guard.readJson('astral_tarot_daily_table_v1', null, guard.isPlainObject);
  assert.equal(dt, null);
  const fn = guard.readJson('astral_tarot_field_notes_v1', null, guard.isPlainObject);
  assert.deepEqual(fn, { notes: [] });

  assert.equal(guard.isBlocked('astral_tarot_codex_bookmarks_v1'), true);
  assert.equal(guard.isBlocked('astral_tarot_daily_table_v1'), true);
  assert.equal(guard.isBlocked('astral_tarot_field_notes_v1'), false);

  // Blocked keys must NOT be overwritten; healthy keys still save normally
  assert.equal(guard.writeJson('astral_tarot_codex_bookmarks_v1', ['card-1']), false);
  assert.equal(guard.writeJson('astral_tarot_daily_table_v1', { date: '2026-01-01' }), false);
  assert.equal(guard.writeJson('astral_tarot_field_notes_v1', { notes: ['ok'] }), true);

  assert.equal(storage.map.get('astral_tarot_codex_bookmarks_v1'), '{corrupt-json');
  assert.equal(storage.map.get('astral_tarot_daily_table_v1'), '[1,2,3]');
  assert.equal(storage.map.get('astral_tarot_field_notes_v1'), '{"notes":["ok"]}');

  // Recovery banner mounted with role="alert"
  const banner = findOne(body, '#stars-storage-guard');
  assert.ok(banner);
  assert.equal(banner.getAttribute('role'), 'alert');
  assert.equal(banner.getAttribute('aria-live'), 'assertive');

  // Confirm reset clears corrupt keys, unblocks writes, and dispatches recovery event
  const confirmBtn = findOne(banner, '#stars-storage-reset-confirm-btn');
  assert.ok(confirmBtn);
  confirmBtn.click();

  assert.equal(guard.isBlocked('astral_tarot_codex_bookmarks_v1'), false);
  assert.equal(guard.isBlocked('astral_tarot_daily_table_v1'), false);
  assert.equal(storage.map.has('astral_tarot_codex_bookmarks_v1'), false);
  assert.equal(storage.map.has('astral_tarot_daily_table_v1'), false);
  assert.equal(findOne(body, '#stars-storage-guard'), null);
  assert.ok(dispatched.some((e) => e.type === 'stars-storage-recovered'));

  // Subsequent writes succeed
  assert.equal(guard.writeJson('astral_tarot_codex_bookmarks_v1', ['card-2']), true);
  assert.equal(storage.map.get('astral_tarot_codex_bookmarks_v1'), '["card-2"]');
});

test('stars folio.js: preserves corrupt hz_tarot_folio_v1 and does not misclassify unavailable storage', () => {
  const folioSrc = fs.readFileSync(path.join(root, 'apps/stars/folio.js'), 'utf8');

  // Case 1: unavailable storage
  const unavailStorage = makeMockStorage({}, { throwOnGet: true });
  const sb1 = createStarsGuardSandbox(unavailStorage);
  class MockHTMLElement {}
  const ctx1 = vm.createContext({
    window: sb1.windowObj,
    document: sb1.document,
    localStorage: unavailStorage,
    HTMLElement: MockHTMLElement,
    customElements: { define() {}, get() { return undefined; } },
    setTimeout: () => 0,
    clearTimeout: () => {},
    Map, Array, Object, JSON, String, Date, console,
  });
  vm.runInContext(folioSrc, ctx1);
  assert.equal(sb1.guard.isBlocked('hz_tarot_folio_v1'), false);

  // Case 2: corrupt hz_tarot_folio_v1
  const corruptStorage = makeMockStorage({ hz_tarot_folio_v1: '{broken-folio' });
  const sb2 = createStarsGuardSandbox(corruptStorage);
  const ctx2 = vm.createContext({
    window: sb2.windowObj,
    document: sb2.document,
    localStorage: corruptStorage,
    HTMLElement: MockHTMLElement,
    customElements: { define() {}, get() { return undefined; } },
    setTimeout: () => 0,
    clearTimeout: () => {},
    Map, Array, Object, JSON, String, Date, console,
  });
  vm.runInContext(folioSrc, ctx2);
  assert.equal(sb2.guard.isBlocked('hz_tarot_folio_v1'), true);
  assert.equal(corruptStorage.map.get('hz_tarot_folio_v1'), '{broken-folio');
  assert.equal(corruptStorage.writes.length, 0);
});

test('shijing revisit.js: separates unavailable storage from corrupt JSON and preserves corrupt key', () => {
  const src = fs.readFileSync(path.join(root, 'apps/shijing/revisit.js'), 'utf8');

  function runShijing(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const document = {
      readyState: 'complete',
      currentScript: { src: 'http://127.0.0.1/apps/shijing/revisit.js' },
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: () => null,
      addEventListener() {},
    };
    const windowObj = {
      document,
      localStorage: storage,
      addEventListener() {},
      URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0,
      clearTimeout: () => {},
    };
    windowObj.window = windowObj;
    const ctx = vm.createContext({
      window: windowObj,
      document,
      localStorage: storage,
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      MutationObserver: class { observe() {} },
      setTimeout: () => 0,
      clearTimeout: () => {},
      Map, Array, Object, JSON, String, Date, console,
    });
    vm.runInContext(src, ctx);
    return { body, document };
  }

  // Unavailable storage -> no corrupt banner
  const unavail = makeMockStorage({}, { throwOnGet: true });
  const r1 = runShijing(unavail);
  assert.equal(findOne(r1.body, '#shijing-storage-guard'), null);

  // Corrupt JSON -> banner mounted, raw data untouched
  const corrupt = makeMockStorage({ history_mirror_reading_v1: '{corrupt-shijing' });
  const r2 = runShijing(corrupt);
  const banner = findOne(r2.body, '#shijing-storage-guard');
  assert.ok(banner, 'shijing recovery banner should mount on corrupt JSON');
  assert.equal(banner.getAttribute('role'), 'alert');
  assert.equal(corrupt.map.get('history_mirror_reading_v1'), '{corrupt-shijing');
  assert.equal(corrupt.writes.length, 0);

  // Wrong root type (object instead of array) -> banner mounted, raw data untouched
  const wrongType = makeMockStorage({ history_mirror_reading_v1: '{"not":"array"}' });
  const r3 = runShijing(wrongType);
  assert.ok(findOne(r3.body, '#shijing-storage-guard'));
  assert.equal(wrongType.map.get('history_mirror_reading_v1'), '{"not":"array"}');
});

test('products/pets/a.js: accepts "null" for pet.medals.card.v1 and blocks writes on corrupt keys', () => {
  const src = fs.readFileSync(path.join(root, 'products/pets/a.js'), 'utf8');

  function runPets(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    const section = makeElement('section');
    main.appendChild(header);
    main.appendChild(section);
    body.appendChild(main);

    const document = {
      readyState: 'complete',
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => findOne(body, sel),
      addEventListener() {},
    };
    const windowObj = {
      document,
      localStorage: storage,
      petCatalog: {},
      petViews: {},
      PET_GALLERY_MODELS: [{ id: 'm1', name: '小橘', tag: '猫', src: 'a.png', pos: '50% 50%' }],
      PET_GALLERY_MODES: {},
      URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0,
      addEventListener() {},
    };
    windowObj.window = windowObj;

    const ctx = vm.createContext({
      window: windowObj,
      document,
      localStorage: storage,
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, console,
    });
    vm.runInContext(src, ctx);
    return { body, main };
  }

  // Case 1: valid "null" auto mode for pet.medals.card.v1 -> NOT corrupt
  const validAuto = makeMockStorage({
    'pet.medals.v1': JSON.stringify(['first']),
    'pet.medals.card.v1': 'null',
  });
  const rValid = runPets(validAuto);
  assert.equal(findOne(rValid.body, '#pets-storage-guard'), null);

  // Case 2: unavailable storage -> NOT corrupt
  const unavail = makeMockStorage({}, { throwOnGet: true });
  const rUnavail = runPets(unavail);
  assert.equal(findOne(rUnavail.body, '#pets-storage-guard'), null);

  // Case 3: corrupt pet.medals.v1 -> banner mounted, corrupt key NOT overwritten, healthy key still writable
  const corrupt = makeMockStorage({
    'pet.medals.v1': '{corrupt-medals',
    'pet.medals.card.v1': 'null',
  });
  const rCorrupt = runPets(corrupt);
  const banner = findOne(rCorrupt.body, '#pets-storage-guard');
  assert.ok(banner, 'pets recovery banner should mount on corrupt pet.medals.v1');
  assert.equal(banner.getAttribute('role'), 'alert');
  assert.equal(corrupt.map.get('pet.medals.v1'), '{corrupt-medals');
  assert.equal(corrupt.writes.some(([k]) => k === 'pet.medals.v1'), false);

  // Confirm reset clears corrupt key and allows saving
  const confirmBtn = findOne(banner, '#pets-storage-reset-confirm-btn');
  assert.ok(confirmBtn);
  confirmBtn.click();
  assert.equal(findOne(rCorrupt.body, '#pets-storage-guard'), null);
  assert.equal(corrupt.removals.includes('pet.medals.v1'), true);
  assert.equal(corrupt.map.has('pet.medals.v1'), false);
});

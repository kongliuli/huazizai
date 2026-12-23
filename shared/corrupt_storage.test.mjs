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
      if (throwOnSet === true) throw new Error('QuotaExceededError');
      if (throwOnSet) throw throwOnSet;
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

test('apps/pair/index.html: storage guard handles SecurityError, corrupt JSON/enum, healthy keys, QuotaExceededError, and two-step reset', () => {
  const html = fs.readFileSync(path.join(root, 'apps/pair/index.html'), 'utf8');
  const match = html.match(/<script>((?:(?!<\/script>)[\s\S])*?window\.__pairStorageGuard[\s\S]*?)<\/script>/);
  assert.ok(match, 'apps/pair/index.html should contain inline __pairStorageGuard script');
  const guardSrc = match[1];

  function runPairGuard(storage, { throwOnGetter = false } = {}) {
    const head = makeElement('head');
    const body = makeElement('body');
    const events = [];
    const blobs = [];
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
      scrollY: 0,
      scrollTo() {},
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-pair'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      Event: class MockEvent { constructor(type) { this.type = type; } },
      dispatchEvent(evt) { events.push(evt.type); },
      addEventListener() {},
      setTimeout: () => 0,
    };
    if (throwOnGetter) {
      Object.defineProperty(windowObj, 'localStorage', {
        get() {
          const err = new Error('The operation is insecure.');
          err.name = 'SecurityError';
          throw err;
        },
      });
    } else {
      windowObj.localStorage = storage;
    }
    windowObj.window = windowObj;

    const ctx = vm.createContext({
      window: windowObj,
      document,
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      Event: windowObj.Event,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Error, console,
    });
    vm.runInContext(guardSrc, ctx);
    return { guard: windowObj.__pairStorageGuard, body, events, blobs };
  }

  // U1: SecurityError (both getter throw and getItem throw) -> restricted notice, NO reset button, graceful fallback
  const rGetterDenied = runPairGuard(null, { throwOnGetter: true });
  assert.deepEqual(rGetterDenied.guard.readJson('sizhu_resonance_history_v1', [], Array.isArray), []);
  assert.equal(rGetterDenied.guard.isRestricted(), true);
  assert.equal(rGetterDenied.guard.isBlocked('sizhu_resonance_history_v1'), false);
  const secBanner1 = findOne(rGetterDenied.body, '#pair-storage-guard');
  assert.ok(secBanner1, 'restricted notice should mount on getter SecurityError');
  assert.equal(secBanner1.getAttribute('role'), 'alert');
  assert.equal(findOne(secBanner1, '#pair-storage-reset-trigger'), null, 'must NOT show reset button on SecurityError');

  const unavail = makeMockStorage({}, { throwOnGet: true });
  const rGetDenied = runPairGuard(unavail);
  assert.equal(rGetDenied.guard.readRaw('resonance-note-paper', 'clean'), 'clean');
  assert.equal(rGetDenied.guard.isRestricted(), true);
  const secBanner2 = findOne(rGetDenied.body, '#pair-storage-guard');
  assert.ok(secBanner2, 'restricted notice should mount on getItem SecurityError');
  assert.equal(findOne(secBanner2, '#pair-storage-reset-trigger'), null);

  // U2 & U3: Corrupt JSON + wrong root type + invalid enum preserve raw data & block writes ONLY for corrupt keys
  const mixed = makeMockStorage({
    sizhu_resonance_history_v1: '{broken-json',
    'resonance:quick:v1': '{"not":"array"}',
    sizhu_resonance_theme_v1: 'invalid-theme',
    'resonance-four-week-notes-v1': JSON.stringify([{ id: 'w1', text: 'valid note' }]),
    'resonance-note-paper': 'grid',
  });
  const rMixed = runPairGuard(mixed);
  const { guard } = rMixed;

  assert.deepEqual(guard.readJson('sizhu_resonance_history_v1', [], Array.isArray), []);
  assert.deepEqual(guard.readJson('resonance:quick:v1', [], Array.isArray), []);
  assert.equal(guard.readEnum('sizhu_resonance_theme_v1', ['paper', 'cyber'], 'paper'), 'paper');
  assert.deepEqual(guard.readJson('resonance-four-week-notes-v1', [], Array.isArray), [{ id: 'w1', text: 'valid note' }]);
  assert.equal(guard.readRaw('resonance-note-paper', 'clean'), 'grid');

  // Corrupt keys are blocked from writes and removals; raw strings remain intact
  assert.equal(guard.isBlocked('sizhu_resonance_history_v1'), true);
  assert.equal(guard.isBlocked('resonance:quick:v1'), true);
  assert.equal(guard.isBlocked('sizhu_resonance_theme_v1'), true);
  assert.equal(guard.writeJson('sizhu_resonance_history_v1', [{ id: 1 }]), false);
  assert.equal(guard.removeKey('sizhu_resonance_history_v1'), false);
  assert.equal(mixed.map.get('sizhu_resonance_history_v1'), '{broken-json');
  assert.equal(mixed.map.get('resonance:quick:v1'), '{"not":"array"}');
  assert.equal(mixed.map.get('sizhu_resonance_theme_v1'), 'invalid-theme');

  // Healthy keys remain writable
  assert.equal(guard.isBlocked('resonance-four-week-notes-v1'), false);
  assert.equal(guard.writeJson('resonance-four-week-notes-v1', [{ id: 'w1', text: 'updated' }]), true);
  assert.equal(mixed.map.get('resonance-four-week-notes-v1'), JSON.stringify([{ id: 'w1', text: 'updated' }]));

  // Banner displays raw corrupt content and supports export
  const banner = findOne(rMixed.body, '#pair-storage-guard');
  assert.ok(banner);
  assert.equal(banner.getAttribute('role'), 'alert');
  const rawPre = findOne(banner, '#pair-storage-raw-content');
  assert.ok(rawPre && rawPre.textContent.includes('{broken-json') && rawPre.textContent.includes('invalid-theme'));
  const exportBtn = findOne(banner, '#pair-storage-export-raw');
  assert.ok(exportBtn);
  exportBtn.click();
  assert.equal(rMixed.blobs.length, 1);
  assert.ok(rMixed.blobs[0].parts[0].includes('{broken-json'));

  // U5: Two-step confirm reset — cancel keeps corrupt data; confirm deletes ONLY corrupt keys
  const resetTrigger = findOne(banner, '#pair-storage-reset-trigger');
  const confirmBox = findOne(banner, '#pair-storage-reset-confirm');
  const cancelBtn = findOne(banner, '#pair-storage-reset-cancel-btn');
  const confirmBtn = findOne(banner, '#pair-storage-reset-confirm-btn');
  assert.equal(confirmBox.hidden, true);
  resetTrigger.click();
  assert.equal(confirmBox.hidden, false);
  cancelBtn.click();
  assert.equal(confirmBox.hidden, true);
  assert.equal(mixed.map.get('sizhu_resonance_history_v1'), '{broken-json');

  resetTrigger.click();
  confirmBtn.click();
  assert.equal(findOne(rMixed.body, '#pair-storage-guard'), null);
  assert.equal(mixed.map.has('sizhu_resonance_history_v1'), false);
  assert.equal(mixed.map.has('resonance:quick:v1'), false);
  assert.equal(mixed.map.has('sizhu_resonance_theme_v1'), false);
  // Healthy keys preserved
  assert.equal(mixed.map.get('resonance-four-week-notes-v1'), JSON.stringify([{ id: 'w1', text: 'updated' }]));
  assert.equal(mixed.map.get('resonance-note-paper'), 'grid');
  assert.equal(rMixed.events.includes('pair-storage-recovered'), true);
  // Writes unblocked after reset
  assert.equal(guard.writeJson('sizhu_resonance_history_v1', [{ ok: true }]), true);

  // U4: QuotaExceededError aborts write, preserves existing data, and shows quota notice
  const quotaStore = makeMockStorage({ sizhu_resonance_history_v1: '[{"keep":1}]' }, { throwOnSet: true });
  const rQuota = runPairGuard(quotaStore);
  assert.equal(rQuota.guard.writeJson('sizhu_resonance_history_v1', [{ keep: 2 }]), false);
  assert.equal(rQuota.guard.isQuotaExceeded(), true);
  assert.equal(quotaStore.map.get('sizhu_resonance_history_v1'), '[{"keep":1}]');
  const quotaBanner = findOne(rQuota.body, '#pair-storage-guard');
  assert.ok(quotaBanner, 'quota notice should mount on QuotaExceededError');
  assert.equal(findOne(quotaBanner, '#pair-storage-reset-trigger'), null);
});

test('products/pets/c.js: storage guard handles SecurityError, corrupt JSON/wrong type, QuotaExceededError, and coexists with pets/a.js', () => {
  const src = fs.readFileSync(path.join(root, 'products/pets/c.js'), 'utf8');

  function runPetsC(storage, { throwOnGetter = false, withAGuard = false } = {}) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    main.appendChild(header);
    let aGuardEl = null;
    if (withAGuard) {
      aGuardEl = makeElement('div');
      aGuardEl.id = 'pets-storage-guard';
      main.appendChild(aGuardEl);
    }
    body.appendChild(main);

    const blobs = [];
    const document = {
      readyState: 'complete',
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => (sel === 'main > header' ? header : findOne(body, sel)),
      addEventListener() {},
    };
    const windowObj = {
      document,
      petThemes: [],
      petCatalog: {},
      petViews: {},
      history: { replaceState() {} },
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-pets-c'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0,
      addEventListener() {},
    };
    windowObj.window = windowObj;

    const ctxObj = {
      window: windowObj,
      document,
      petThemes: windowObj.petThemes,
      history: windowObj.history,
      render() {},
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    };
    if (throwOnGetter) {
      Object.defineProperty(ctxObj, 'localStorage', {
        get() {
          const err = new Error('The operation is insecure.');
          err.name = 'SecurityError';
          throw err;
        },
      });
    } else {
      ctxObj.localStorage = storage;
    }
    const ctx = vm.createContext(ctxObj);
    vm.runInContext(src, ctx);
    return { windowObj, body, main, aGuardEl, blobs };
  }

  // U1: SecurityError (getter throw & getItem throw) -> restricted notice, NO reset button
  const rSecGetter = runPetsC(null, { throwOnGetter: true });
  assert.equal(rSecGetter.windowObj.__petsCStorageGuard.isRestricted(), true);
  const secBanner1 = findOne(rSecGetter.body, '#pets-c-storage-guard');
  assert.ok(secBanner1, 'pets/c restricted notice should mount on getter SecurityError');
  assert.equal(secBanner1.getAttribute('role'), 'alert');
  assert.equal(findOne(secBanner1, '#pets-c-storage-reset-trigger'), null);

  const unavail = makeMockStorage({}, { throwOnGet: true });
  const rSecGet = runPetsC(unavail);
  assert.equal(rSecGet.windowObj.__petsCStorageGuard.isRestricted(), true);
  assert.ok(findOne(rSecGet.body, '#pets-c-storage-guard'));
  assert.equal(findOne(rSecGet.body, '#pets-c-storage-reset-trigger'), null);

  // U2, U3, U5 + coexistence with a.js: corrupt petOrbit.v1 + wrong-type petWorld.resume.v1 alongside a.js's pet.medals.v1
  const corrupt = makeMockStorage({
    'petOrbit.v1': '{corrupt-orbit',
    'petWorld.resume.v1': '[1,2,3]',
    'pet.medals.v1': '{corrupt-medals',
  });
  const rCorrupt = runPetsC(corrupt, { withAGuard: true });
  const cGuard = rCorrupt.windowObj.__petsCStorageGuard;
  assert.equal(cGuard.isBlocked('petOrbit.v1'), true);
  assert.equal(cGuard.isBlocked('petWorld.resume.v1'), true);
  assert.equal(corrupt.map.get('petOrbit.v1'), '{corrupt-orbit');
  assert.equal(corrupt.map.get('petWorld.resume.v1'), '[1,2,3]');

  // Attempting to make a choice must NOT overwrite corrupt petOrbit.v1
  rCorrupt.windowObj.orbitGo(0, 0);
  assert.equal(corrupt.map.get('petOrbit.v1'), '{corrupt-orbit');

  // Banner coexists after #pets-storage-guard without clobbering it
  const cBanner = findOne(rCorrupt.body, '#pets-c-storage-guard');
  assert.ok(cBanner);
  assert.ok(findOne(rCorrupt.body, '#pets-storage-guard'), 'a.js guard must remain intact');
  const rawPre = findOne(cBanner, '#pets-c-storage-raw-content');
  assert.ok(rawPre && rawPre.textContent.includes('{corrupt-orbit') && rawPre.textContent.includes('[1,2,3]'));

  // Export raw data
  findOne(cBanner, '#pets-c-storage-export-raw').click();
  assert.equal(rCorrupt.blobs.length, 1);
  assert.ok(rCorrupt.blobs[0].parts[0].includes('{corrupt-orbit'));

  // Cancel reset preserves data
  const trigger = findOne(cBanner, '#pets-c-storage-reset-trigger');
  const confirmBox = findOne(cBanner, '#pets-c-storage-reset-confirm');
  const cancelBtn = findOne(cBanner, '#pets-c-storage-reset-cancel-btn');
  const confirmBtn = findOne(cBanner, '#pets-c-storage-reset-confirm-btn');
  trigger.click();
  assert.equal(confirmBox.hidden, false);
  cancelBtn.click();
  assert.equal(confirmBox.hidden, true);
  assert.equal(corrupt.map.get('petOrbit.v1'), '{corrupt-orbit');

  // Confirm reset clears ONLY c.js corrupt keys; a.js key & guard stay untouched
  trigger.click();
  confirmBtn.click();
  assert.equal(findOne(rCorrupt.body, '#pets-c-storage-guard'), null);
  assert.equal(corrupt.map.has('petOrbit.v1'), false);
  assert.equal(corrupt.map.has('petWorld.resume.v1'), false);
  assert.equal(corrupt.map.get('pet.medals.v1'), '{corrupt-medals', 'a.js key must NOT be touched by c.js reset');
  assert.ok(findOne(rCorrupt.body, '#pets-storage-guard'), 'a.js guard must remain after c.js reset');

  // Subsequent orbitGo persists normally
  rCorrupt.windowObj.orbitGo(0, 1);
  const savedOrbit = JSON.parse(corrupt.map.get('petOrbit.v1'));
  assert.equal(savedOrbit.selected[0], 1);

  // U4: QuotaExceededError aborts write, preserves existing records, mounts quota notice
  const quotaStore = makeMockStorage(
    { 'petOrbit.v1': JSON.stringify({ selected: [0, -1, -1], log: [0] }) },
    { throwOnSet: true }
  );
  const rQuota = runPetsC(quotaStore);
  assert.equal(findOne(rQuota.body, '#pets-c-storage-guard'), null);
  rQuota.windowObj.orbitGo(1, 0);
  assert.equal(rQuota.windowObj.__petsCStorageGuard.isQuotaExceeded(), true);
  assert.equal(quotaStore.map.get('petOrbit.v1'), JSON.stringify({ selected: [0, -1, -1], log: [0] }));
  assert.ok(findOne(rQuota.body, '#pets-c-storage-guard'));
  assert.equal(findOne(rQuota.body, '#pets-c-storage-reset-trigger'), null);
});

// Chromium names the Storage API in the message even when only the quota is exhausted.
const browserQuota = new DOMException(
  "Failed to execute 'setItem' on 'Storage': Setting the value of 'example' exceeded the quota.",
  'QuotaExceededError',
);

test('apps/fan/app.js: storage guard locks corrupt huazizai:recentFans:1, separates SecurityError/QuotaExceededError, and supports single-key reset', () => {
  const src = fs.readFileSync(path.join(root, 'apps/fan/app.js'), 'utf8');
  const match = src.match(/const FANBOX_KEY='huazizai:recentFans:1';[\s\S]*?window\.__fanStorageGuard=\{[\s\S]*?\};/);
  assert.ok(match, 'apps/fan/app.js should contain FANBOX_KEY storage guard block');
  const guardSrc = match[0];

  function runFanGuard(storage, { throwOnGetter = false } = {}) {
    const head = makeElement('head');
    const body = makeElement('body');
    const blobs = [];
    const toasts = [];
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
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-fan'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0,
    };
    windowObj.window = windowObj;
    const state = { fanBox: [] };
    const ctxObj = {
      window: windowObj,
      document,
      state,
      showToast: (msg) => toasts.push(msg),
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Error, console,
    };
    if (throwOnGetter) {
      Object.defineProperty(ctxObj, 'localStorage', {
        get() {
          const err = new Error('The operation is insecure.');
          err.name = 'SecurityError';
          throw err;
        },
      });
    } else {
      ctxObj.localStorage = storage;
    }
    const ctx = vm.createContext(ctxObj);
    vm.runInContext(guardSrc, ctx);
    windowObj.__fanStorageGuard.loadFanBox();
    return { guard: windowObj.__fanStorageGuard, state, body, blobs, toasts };
  }

  // 1. SecurityError (getter throw & getItem throw) -> restricted, NOT corrupt
  const rSecGetter = runFanGuard(null, { throwOnGetter: true });
  assert.equal(rSecGetter.guard.isRestricted(), true);
  assert.equal(rSecGetter.guard.isBlocked(), false);
  const secBanner = findOne(rSecGetter.body, '#fan-storage-guard');
  assert.ok(secBanner);
  assert.equal(secBanner.getAttribute('role'), 'alert');
  assert.equal(findOne(secBanner, '#fan-storage-reset-trigger'), null);

  const rSecGet = runFanGuard(makeMockStorage({}, { throwOnGet: true }));
  assert.equal(rSecGet.guard.isRestricted(), true);
  assert.equal(rSecGet.guard.isBlocked(), false);

  // 2. Corrupt JSON locks huazizai:recentFans:1, preserves raw value & sibling key, supports Export + two-step reset
  const corrupt = makeMockStorage({
    'huazizai:recentFans:1': '{broken-fan',
    'huazizai:fan:water:v1': '[{"id":"w1"}]',
  });
  const rCorrupt = runFanGuard(corrupt);
  assert.equal(rCorrupt.guard.isBlocked('huazizai:recentFans:1'), true);
  rCorrupt.state.fanBox = [{ id: 1, title: '新扇', shape: 'folding', thumb: 'data:image/jpeg;base64,AA==' }];
  assert.equal(rCorrupt.guard.persistFanBox(), false);
  assert.equal(corrupt.map.get('huazizai:recentFans:1'), '{broken-fan');
  assert.equal(corrupt.writes.length, 0);

  const banner = findOne(rCorrupt.body, '#fan-storage-guard');
  assert.ok(banner);
  assert.equal(banner.getAttribute('role'), 'alert');
  assert.equal(findOne(banner, '#fan-storage-raw-content').textContent, '{broken-fan');

  // Export raw data
  findOne(banner, '#fan-storage-export-raw').click();
  assert.equal(rCorrupt.blobs.length, 1);
  assert.ok(rCorrupt.blobs[0].parts[0].includes('{broken-fan'));

  // Two-step reset: cancel preserves data, confirm clears ONLY huazizai:recentFans:1
  const trigger = findOne(banner, '#fan-storage-reset-trigger');
  const confirmBox = findOne(banner, '#fan-storage-reset-confirm');
  const cancelBtn = findOne(banner, '#fan-storage-reset-cancel-btn');
  const confirmBtn = findOne(banner, '#fan-storage-reset-confirm-btn');
  assert.equal(confirmBox.hidden, true);
  trigger.click();
  assert.equal(confirmBox.hidden, false);
  cancelBtn.click();
  assert.equal(confirmBox.hidden, true);
  assert.equal(corrupt.map.get('huazizai:recentFans:1'), '{broken-fan');

  trigger.click();
  confirmBtn.click();
  assert.equal(rCorrupt.guard.isBlocked(), false);
  assert.equal(corrupt.map.has('huazizai:recentFans:1'), false);
  assert.equal(corrupt.map.get('huazizai:fan:water:v1'), '[{"id":"w1"}]');
  assert.equal(findOne(rCorrupt.body, '#fan-storage-guard'), null);

  // Subsequent save succeeds
  assert.equal(rCorrupt.guard.persistFanBox(), true);
  assert.ok(corrupt.map.get('huazizai:recentFans:1').includes('新扇'));

  // 3. QuotaExceededError aborts write, preserves existing data, mounts quota notice
  const quotaStore = makeMockStorage({ 'huazizai:recentFans:1': '[]' }, { throwOnSet: browserQuota });
  const rQuota = runFanGuard(quotaStore);
  assert.equal(rQuota.guard.persistFanBox(), false);
  assert.equal(rQuota.guard.isQuotaExceeded(), true);
  assert.equal(quotaStore.map.get('huazizai:recentFans:1'), '[]');
  const qBanner = findOne(rQuota.body, '#fan-storage-guard');
  assert.ok(qBanner);
  assert.equal(findOne(qBanner, '#fan-storage-reset-trigger'), null);
});

test('products/pets/b.js: per-key corrupt write locks protect petLetterV6.* while keeping sibling healthy keys writable', () => {
  const src = fs.readFileSync(path.join(root, 'products/pets/b.js'), 'utf8');

  function runPetsB(storage, { throwOnGetter = false } = {}) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    main.appendChild(header);
    body.appendChild(main);
    const blobs = [];

    const document = {
      readyState: 'complete',
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => (sel === 'main > header' ? header : findOne(body, sel)),
      addEventListener() {},
    };
    const location = { hash: '#b/0' };
    const windowObj = {
      document,
      location,
      petCatalog: {},
      petViews: {},
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-pets-b'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0,
    };
    windowObj.window = windowObj;

    const ctxObj = {
      window: windowObj,
      document,
      location,
      answers: [],
      render() {},
      poster: () => 'media/love.png',
      btn: (label) => label,
      offers: [[], ['样书']],
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    };
    if (throwOnGetter) {
      Object.defineProperty(ctxObj, 'localStorage', {
        get() {
          const err = new Error('The operation is insecure.');
          err.name = 'SecurityError';
          throw err;
        },
      });
    } else {
      ctxObj.localStorage = storage;
    }
    const ctx = vm.createContext(ctxObj);
    vm.runInContext(src, ctx);
    return { windowObj, body, blobs, location };
  }

  // 1. SecurityError -> restricted, NOT corrupt
  const rSec = runPetsB(null, { throwOnGetter: true });
  assert.equal(rSec.windowObj.__petsBStorageGuard.isRestricted(), true);
  assert.deepEqual([...rSec.windowObj.__petsBStorageGuard.getCorruptKeys()], []);
  const secBanner = findOne(rSec.body, '#pets-b-storage-guard');
  assert.ok(secBanner);
  assert.equal(secBanner.getAttribute('role'), 'alert');
  assert.equal(findOne(secBanner, '#pets-b-storage-reset-trigger'), null);

  // 2. Corrupt petLetterV6.0 locked while healthy petLetterV6.1 remains readable & writable
  const mixed = makeMockStorage({
    'petLetterV6.0': '{broken-letter',
    'petLetterV6.1': JSON.stringify({ answers: [0], playful: false, note: 'hi' }),
  });
  const rMixed = runPetsB(mixed);
  const bGuard = rMixed.windowObj.__petsBStorageGuard;
  assert.equal(bGuard.isBlocked('petLetterV6.0'), true);
  assert.equal(bGuard.isBlocked('petLetterV6.1'), false);

  // Interacting with letter 0 must NOT overwrite or remove petLetterV6.0
  rMixed.location.hash = '#b/0';
  rMixed.windowObj.petViews.b();
  rMixed.windowObj.mailStep(1);
  rMixed.windowObj.mailStep('reset');
  assert.equal(mixed.map.get('petLetterV6.0'), '{broken-letter');
  assert.equal(mixed.removals.includes('petLetterV6.0'), false);

  // Sibling letter 1 remains writable
  rMixed.location.hash = '#b/1';
  rMixed.windowObj.petViews.b();
  rMixed.windowObj.mailStep(2);
  const saved1 = JSON.parse(mixed.map.get('petLetterV6.1'));
  assert.deepEqual(saved1.answers, [0, 2]);

  // Export & two-step single-key reset clears ONLY petLetterV6.0
  const banner = findOne(rMixed.body, '#pets-b-storage-guard');
  assert.ok(banner);
  findOne(banner, '#pets-b-storage-export-raw').click();
  assert.equal(rMixed.blobs.length, 1);
  assert.ok(rMixed.blobs[0].parts[0].includes('{broken-letter'));

  findOne(banner, '#pets-b-storage-reset-trigger').click();
  findOne(banner, '#pets-b-storage-reset-confirm-btn').click();
  assert.equal(bGuard.isBlocked('petLetterV6.0'), false);
  assert.equal(mixed.map.has('petLetterV6.0'), false);
  assert.ok(mixed.map.has('petLetterV6.1'));
  assert.equal(findOne(rMixed.body, '#pets-b-storage-guard'), null);

  // Subsequent save to letter 0 succeeds
  rMixed.location.hash = '#b/0';
  rMixed.windowObj.petViews.b();
  rMixed.windowObj.mailStep(0);
  assert.deepEqual(JSON.parse(mixed.map.get('petLetterV6.0')).answers, [0]);

  // 3. QuotaExceededError -> warning banner, preserves existing data
  const quotaStore = makeMockStorage(
    { 'petLetterV6.0': JSON.stringify({ answers: [0], playful: false, note: '' }) },
    { throwOnSet: browserQuota },
  );
  const rQuota = runPetsB(quotaStore);
  rQuota.location.hash = '#b/0';
  rQuota.windowObj.petViews.b();
  rQuota.windowObj.mailStep(1);
  assert.equal(rQuota.windowObj.__petsBStorageGuard.isQuotaExceeded(), true);
  assert.equal(quotaStore.map.get('petLetterV6.0'), JSON.stringify({ answers: [0], playful: false, note: '' }));
  assert.ok(findOne(rQuota.body, '#pets-b-storage-guard'));
});

test('products/pets/d.js: per-key corrupt write locks protect petBookV4 and petBookV6.* while keeping sibling healthy keys writable', () => {
  const src = fs.readFileSync(path.join(root, 'products/pets/d.js'), 'utf8');

  function runPetsD(storage, { throwOnGetter = false } = {}) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    main.appendChild(header);
    body.appendChild(main);
    const blobs = [];

    const document = {
      readyState: 'complete',
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => (sel === 'main > header' ? header : findOne(body, sel)),
      addEventListener() {},
    };
    const location = { hash: '#d/0' };
    const windowObj = {
      document,
      location,
      petCatalog: {},
      petViews: {},
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-pets-d'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0,
    };
    windowObj.window = windowObj;

    const bookshelf = [
      { title: '炭团', note: 'n0', art: 'book', pet: '炭团', parts: ['上', '中', '下'], options: ['A', 'B'], question: 'Q' },
      { title: '橘猫', note: 'n1', art: 'orange', pet: '橘猫', parts: ['上', '中', '下'], options: ['A', 'B'], question: 'Q', pages: [['t0', 'b0'], ['t1', 'b1'], [['t2', 'b2'], ['t3', 'b3'], ['t4', 'b4'], ['t5', 'b5']], [['t2b', 'b2b'], ['t3b', 'b3b'], ['t4b', 'b4b'], ['t5b', 'b5b']]] },
    ];
    const ctxObj = {
      window: windowObj,
      document,
      location,
      bookshelf,
      page: 0,
      render() {},
      portrait: () => '',
      bookScenery: () => '',
      btn: (label) => label,
      matchMedia: () => ({ matches: false }),
      scrollTo() {},
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    };
    if (throwOnGetter) {
      Object.defineProperty(ctxObj, 'localStorage', {
        get() {
          const err = new Error('The operation is insecure.');
          err.name = 'SecurityError';
          throw err;
        },
      });
    } else {
      ctxObj.localStorage = storage;
    }
    const ctx = vm.createContext(ctxObj);
    vm.runInContext(src, ctx);
    return { windowObj, ctx, body, blobs, location };
  }

  // 1. SecurityError -> restricted, NOT corrupt
  const rSec = runPetsD(null, { throwOnGetter: true });
  assert.equal(rSec.windowObj.__petsDStorageGuard.isRestricted(), true);
  assert.deepEqual([...rSec.windowObj.__petsDStorageGuard.getCorruptKeys()], []);
  const secBanner = findOne(rSec.body, '#pets-d-storage-guard');
  assert.ok(secBanner);
  assert.equal(secBanner.getAttribute('role'), 'alert');
  assert.equal(findOne(secBanner, '#pets-d-storage-reset-trigger'), null);

  // 2. Corrupt petBookV4 locked while healthy petBookV6.1 remains writable
  const mixed = makeMockStorage({
    petBookV4: '{broken-book',
    'petBookV6.1': JSON.stringify({ page: 1, route: 0 }),
  });
  const rMixed = runPetsD(mixed);
  const dGuard = rMixed.windowObj.__petsDStorageGuard;
  assert.equal(dGuard.isBlocked('petBookV4'), true);
  assert.equal(dGuard.isBlocked('petBookV6.1'), false);

  // Attempting saveMark on volume 0 must NOT overwrite petBookV4
  rMixed.location.hash = '#d/0';
  rMixed.windowObj.petViews.d();
  vm.runInContext('saveMark()', rMixed.ctx);
  assert.equal(mixed.map.get('petBookV4'), '{broken-book');

  // Sibling volume 1 remains writable
  rMixed.location.hash = '#d/1';
  rMixed.windowObj.petViews.d();
  vm.runInContext('turnBook(2, 0); saveMark()', rMixed.ctx);
  assert.deepEqual(JSON.parse(mixed.map.get('petBookV6.1')), { page: 2, route: 0 });
  assert.deepEqual(JSON.parse(mixed.map.get('petBookV6.1.auto')), { page: 2, route: 0 });

  // Export & two-step single-key reset clears ONLY petBookV4
  const banner = findOne(rMixed.body, '#pets-d-storage-guard');
  assert.ok(banner);
  findOne(banner, '#pets-d-storage-export-raw').click();
  assert.equal(rMixed.blobs.length, 1);
  assert.ok(rMixed.blobs[0].parts[0].includes('{broken-book'));

  findOne(banner, '#pets-d-storage-reset-trigger').click();
  findOne(banner, '#pets-d-storage-reset-confirm-btn').click();
  assert.equal(dGuard.isBlocked('petBookV4'), false);
  assert.equal(mixed.map.has('petBookV4'), false);
  assert.ok(mixed.map.has('petBookV6.1'));
  assert.equal(findOne(rMixed.body, '#pets-d-storage-guard'), null);

  // Subsequent saveMark on volume 0 succeeds
  rMixed.location.hash = '#d/0';
  rMixed.windowObj.petViews.d();
  vm.runInContext('turnBook(1, 0); saveMark()', rMixed.ctx);
  assert.deepEqual(JSON.parse(mixed.map.get('petBookV4')), { page: 1, route: 0 });

  // 3. QuotaExceededError -> warning banner, preserves existing data
  const quotaStore = makeMockStorage(
    { petBookV4: JSON.stringify({ page: 1, route: 0 }) },
    { throwOnSet: browserQuota },
  );
  const rQuota = runPetsD(quotaStore);
  rQuota.location.hash = '#d/0';
  rQuota.windowObj.petViews.d();
  vm.runInContext('saveMark()', rQuota.ctx);
  assert.equal(rQuota.windowObj.__petsDStorageGuard.isQuotaExceeded(), true);
  assert.equal(quotaStore.map.get('petBookV4'), JSON.stringify({ page: 1, route: 0 }));
  assert.ok(findOne(rQuota.body, '#pets-d-storage-guard'));
});

test('apps/battery-8/storage.js: distinguishes SecurityError from corrupt JSON/schema, locks writes, reports QuotaExceededError, and supports single-key reset', async () => {
  const mod = await import('../apps/battery-8/storage.js');

  // 1. Unavailable / SecurityError -> restricted, NOT corrupt
  mod.resetStorageGuardState();
  const unavail = makeMockStorage({}, { throwOnGet: true });
  mod.loadProgress(unavail);
  assert.equal(mod.getStorageGuard().status, 'restricted');
  assert.equal(mod.getStorageGuard().locked, false);
  const unavailSave = mod.saveProgress({ runs: 1, unlockedEndings: ['master'], bestBattery: 6, muted: false }, null);
  assert.equal(unavailSave.ok, false);
  assert.equal(unavailSave.reason, 'restricted');
  assert.equal(unavailSave.guard.status, 'restricted');

  // 2. Corrupt JSON locks huazizai.battery8.v1 and blocks recordRunResult & setMutedPreference
  mod.resetStorageGuardState();
  const corrupt = makeMockStorage({
    [mod.STORAGE_KEY]: '{broken-battery',
    'unrelated.key': 'keep-me',
  });
  const loaded = mod.loadProgress(corrupt);
  assert.equal(loaded.runs, 0);
  assert.equal(mod.getStorageGuard().status, 'corrupt');
  assert.equal(mod.getStorageGuard().locked, true);
  assert.equal(mod.getStorageGuard().corruptRaw, '{broken-battery');

  const runRes = mod.recordRunResult('master', 6, corrupt);
  assert.equal(runRes.ok, false);
  assert.equal(runRes.reason, 'corrupt-locked');
  assert.equal(corrupt.map.get(mod.STORAGE_KEY), '{broken-battery');

  const muteRes = mod.setMutedPreference(true, corrupt);
  assert.equal(muteRes.ok, false);
  assert.equal(muteRes.reason, 'corrupt-locked');
  assert.equal(corrupt.map.get(mod.STORAGE_KEY), '{broken-battery');
  assert.equal(corrupt.writes.length, 0);

  // Single-key reset clears ONLY huazizai.battery8.v1 and unlocks saving
  const afterReset = mod.resetCorruptProgressKey(corrupt);
  assert.equal(afterReset.status, 'ok');
  assert.equal(afterReset.locked, false);
  assert.equal(corrupt.map.has(mod.STORAGE_KEY), false);
  assert.equal(corrupt.map.get('unrelated.key'), 'keep-me');

  const savedAfter = mod.recordRunResult('master', 6, corrupt);
  assert.equal(savedAfter.ok, true);
  assert.equal(savedAfter.reason, 'saved');
  assert.equal(JSON.parse(corrupt.map.get(mod.STORAGE_KEY)).runs, 1);

  // 3. Invalid schema (array instead of object) also triggers corrupt lock
  mod.resetStorageGuardState();
  const wrongSchema = makeMockStorage({ [mod.STORAGE_KEY]: '[1,2,3]' });
  mod.loadProgress(wrongSchema);
  assert.equal(mod.getStorageGuard().status, 'corrupt');
  assert.equal(mod.getStorageGuard().locked, true);

  // 4. QuotaExceededError returns { ok: false, reason: 'quota', guard } and preserves existing data
  mod.resetStorageGuardState();
  const existingVal = JSON.stringify({ runs: 2, unlockedEndings: ['master'], bestBattery: 6, muted: false });
  const quotaStore = makeMockStorage({ [mod.STORAGE_KEY]: existingVal }, { throwOnSet: browserQuota });
  const qRes = mod.recordRunResult('clutch_1', 1, quotaStore);
  assert.equal(qRes.ok, false);
  assert.equal(qRes.reason, 'quota');
  assert.equal(qRes.guard.status, 'quota');
  assert.equal(quotaStore.map.get(mod.STORAGE_KEY), existingVal);

  mod.resetStorageGuardState();
});

test('apps/madness-quota/logic.mjs: tracks corrupt lock, separates SecurityError/QuotaExceededError, and supports single-key reset', async () => {
  const mod = await import('../apps/madness-quota/logic.mjs');
  let s = mod.createRoundState();
  s = mod.applyGesture(s, 'charge', 1.4, 100).state;
  const summary = mod.buildRoundSummary(s, '2026-12-22');

  // 1. SecurityError -> restricted, NOT corrupt
  const secGuard = mod.createHistoryStorageGuard();
  const unavail = makeMockStorage({}, { throwOnGet: true });
  assert.deepEqual(mod.safeLoadHistory(unavail, mod.STORAGE_KEY, secGuard), []);
  assert.equal(secGuard.status, 'restricted');
  assert.equal(secGuard.locked, false);

  const nullSave = mod.safeSaveHistory(null, summary, mod.STORAGE_KEY, secGuard);
  assert.equal(nullSave.ok, false);
  assert.equal(nullSave.reason, 'restricted');

  // 2. Corrupt JSON locks huazizai:madness-quota:v1 and safeSaveHistory returns corrupt-locked without overwriting
  const corruptGuard = mod.createHistoryStorageGuard();
  const corrupt = makeMockStorage({
    [mod.STORAGE_KEY]: '{broken-madness',
    'unrelated.key': 'keep-me',
  });
  assert.deepEqual(mod.safeLoadHistory(corrupt, mod.STORAGE_KEY, corruptGuard), []);
  assert.equal(corruptGuard.status, 'corrupt');
  assert.equal(corruptGuard.locked, true);
  assert.equal(corruptGuard.corruptRaw, '{broken-madness');

  const blockedSave = mod.safeSaveHistory(corrupt, summary, mod.STORAGE_KEY, corruptGuard);
  assert.equal(blockedSave.ok, false);
  assert.equal(blockedSave.reason, 'corrupt-locked');
  assert.equal(corrupt.map.get(mod.STORAGE_KEY), '{broken-madness');
  assert.equal(corrupt.writes.length, 0);

  // Single-key reset clears ONLY huazizai:madness-quota:v1 and unlocks saving
  mod.resetHistoryStorageKey(corrupt, mod.STORAGE_KEY, corruptGuard);
  assert.equal(corruptGuard.status, 'ok');
  assert.equal(corruptGuard.locked, false);
  assert.equal(corrupt.map.has(mod.STORAGE_KEY), false);
  assert.equal(corrupt.map.get('unrelated.key'), 'keep-me');

  const okSave = mod.safeSaveHistory(corrupt, summary, mod.STORAGE_KEY, corruptGuard);
  assert.equal(okSave.ok, true);
  assert.equal(okSave.reason, 'saved');
  assert.equal(JSON.parse(corrupt.map.get(mod.STORAGE_KEY)).length, 1);

  // 3. QuotaExceededError returns { ok: false, reason: 'quota' } and preserves existing data
  const quotaGuard = mod.createHistoryStorageGuard();
  const quotaStore = makeMockStorage({ [mod.STORAGE_KEY]: '[]' }, { throwOnSet: browserQuota });
  const qSave = mod.safeSaveHistory(quotaStore, summary, mod.STORAGE_KEY, quotaGuard);
  assert.equal(qSave.ok, false);
  assert.equal(qSave.reason, 'quota');
  assert.equal(quotaGuard.status, 'quota');
  assert.equal(quotaStore.map.get(mod.STORAGE_KEY), '[]');
});



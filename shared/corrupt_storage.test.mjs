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

test('apps/kline/revisit.js: locks corrupt JSON/non-array, separates SecurityError/browserQuota, syncs cross-tab, and supports two-step single-key reset', () => {
  const src = fs.readFileSync(path.join(root, 'apps/kline/revisit.js'), 'utf8');

  function runKlineRevisit(storage, { throwOnGetter = false } = {}) {
    const head = makeElement('head');
    const body = makeElement('body');
    const rootEl = makeElement('div');
    rootEl.id = 'root';
    body.appendChild(rootEl);
    const blobs = [];
    const winListeners = new Map();

    const document = {
      readyState: 'complete',
      currentScript: { src: 'http://127.0.0.1/apps/kline/revisit.js' },
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => findOne(body, sel),
      querySelectorAll: (sel) => findAll(body, sel),
      addEventListener() {},
    };
    const windowObj = {
      document,
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-kline'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      addEventListener(type, fn) {
        if (!winListeners.has(type)) winListeners.set(type, []);
        winListeners.get(type).push(fn);
      },
      dispatchStorage(evt) {
        for (const fn of winListeners.get('storage') || []) fn(evt);
      },
      setTimeout: () => 0,
      clearTimeout: () => {},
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
      MutationObserver: class { observe() {} },
      requestAnimationFrame: (fn) => { fn(); return 1; },
      cancelAnimationFrame: () => {},
      setTimeout: () => 0,
      clearTimeout: () => {},
      Map, Set, Array, Object, JSON, String, Number, Date, Error, console,
    });
    vm.runInContext(src, ctx);
    return { guard: windowObj.__klineRevisitStorageGuard, body, blobs, windowObj };
  }

  const toPlain = (v) => JSON.parse(JSON.stringify(v));

  // 1. SecurityError (getter throw & getItem throw) -> restricted, NOT corrupt, no reset button
  const rSecGetter = runKlineRevisit(null, { throwOnGetter: true });
  const secStore1 = rSecGetter.guard.getStore('scope-sec');
  assert.deepEqual(toPlain(secStore1.read()), []);
  assert.equal(secStore1.restricted(), true);
  assert.equal(secStore1.corrupt(), false);
  assert.equal(secStore1.quotaExceeded(), false);
  const secBanner = findOne(rSecGetter.body, '#kline-storage-guard');
  assert.ok(secBanner);
  assert.equal(secBanner.getAttribute('role'), 'alert');
  assert.equal(findOne(secBanner, '#kline-storage-reset-trigger'), null);

  const rSecGet = runKlineRevisit(makeMockStorage({}, { throwOnGet: true }));
  const secStore2 = rSecGet.guard.getStore('scope-sec2');
  assert.deepEqual(toPlain(secStore2.read()), []);
  assert.equal(secStore2.restricted(), true);
  assert.equal(secStore2.corrupt(), false);

  // 2. Corrupt JSON locks hz_year_pairs_v1:scopeA, preserves raw text & sibling healthy scopeB, supports export & two-step single-key reset
  const corruptStore = makeMockStorage({
    'hz_year_pairs_v1:scopeA': '{corrupt-kline-pairs',
    'hz_year_pairs_v1:scopeB': JSON.stringify([{ a: 2020, b: 2024 }]),
    'unrelated.kline.key': 'keep-me',
  });
  const rCorrupt = runKlineRevisit(corruptStore);
  const storeA = rCorrupt.guard.getStore('scopeA');
  const storeB = rCorrupt.guard.getStore('scopeB');

  assert.deepEqual(toPlain(storeA.read()), []);
  assert.equal(storeA.corrupt(), true);
  assert.equal(storeA.corruptRaw(), '{corrupt-kline-pairs');
  assert.deepEqual(toPlain(storeB.read()), [{ a: 2020, b: 2024 }]);
  assert.equal(storeB.corrupt(), false);

  // Attempting to put() on locked scopeA must NOT overwrite raw corrupt data
  const lockedMsg = storeA.put([{ a: 2021, b: 2025 }]);
  assert.ok(lockedMsg.includes('已损坏'));
  assert.equal(corruptStore.map.get('hz_year_pairs_v1:scopeA'), '{corrupt-kline-pairs');
  assert.equal(corruptStore.writes.some(([k]) => k === 'hz_year_pairs_v1:scopeA'), false);

  // Healthy sibling scopeB remains writable
  assert.equal(storeB.put([{ a: 2019, b: 2024 }]), '');
  assert.deepEqual(JSON.parse(corruptStore.map.get('hz_year_pairs_v1:scopeB')), [{ a: 2019, b: 2024 }]);

  // Recovery banner mounted with raw view & export
  const banner = findOne(rCorrupt.body, '#kline-storage-guard');
  assert.ok(banner);
  assert.equal(banner.getAttribute('role'), 'alert');
  assert.equal(findOne(banner, '#kline-storage-raw-content').textContent, '{corrupt-kline-pairs');
  findOne(banner, '#kline-storage-export-raw').click();
  assert.equal(rCorrupt.blobs.length, 1);
  assert.equal(rCorrupt.blobs[0].parts[0], '{corrupt-kline-pairs');

  // Two-step reset: cancel preserves raw corrupt data
  const trigger = findOne(banner, '#kline-storage-reset-trigger');
  const confirmBox = findOne(banner, '#kline-storage-reset-confirm');
  const cancelBtn = findOne(banner, '#kline-storage-reset-cancel-btn');
  const confirmBtn = findOne(banner, '#kline-storage-reset-confirm-btn');
  assert.equal(confirmBox.hidden, true);
  trigger.click();
  assert.equal(confirmBox.hidden, false);
  cancelBtn.click();
  assert.equal(confirmBox.hidden, true);
  assert.equal(corruptStore.map.get('hz_year_pairs_v1:scopeA'), '{corrupt-kline-pairs');

  // Confirm reset removes ONLY hz_year_pairs_v1:scopeA and re-enables saving
  trigger.click();
  confirmBtn.click();
  assert.equal(storeA.corrupt(), false);
  assert.equal(corruptStore.map.has('hz_year_pairs_v1:scopeA'), false);
  assert.equal(corruptStore.map.get('unrelated.kline.key'), 'keep-me');
  assert.deepEqual(JSON.parse(corruptStore.map.get('hz_year_pairs_v1:scopeB')), [{ a: 2019, b: 2024 }]);
  assert.equal(findOne(rCorrupt.body, '#kline-storage-guard'), null);

  assert.equal(storeA.put([{ a: 2022, b: 2025 }]), '');
  assert.deepEqual(JSON.parse(corruptStore.map.get('hz_year_pairs_v1:scopeA')), [{ a: 2022, b: 2025 }]);

  // 3. Valid non-array JSON (object and null) also locks writes and preserves raw text
  for (const rawNonArray of ['{"not":"array"}', 'null', '123']) {
    const nonArrStore = makeMockStorage({ 'hz_year_pairs_v1:scopeObj': rawNonArray });
    const rNonArr = runKlineRevisit(nonArrStore);
    const sObj = rNonArr.guard.getStore('scopeObj');
    assert.deepEqual(toPlain(sObj.read()), []);
    assert.equal(sObj.corrupt(), true);
    sObj.put([{ a: 2020, b: 2023 }]);
    assert.equal(nonArrStore.map.get('hz_year_pairs_v1:scopeObj'), rawNonArray);
    assert.equal(nonArrStore.writes.length, 0);
  }

  // 4. Cross-tab newer value via storage event preserves and reflects newer data
  const crossTabStore = makeMockStorage({ 'hz_year_pairs_v1:scopeTab': '{corrupt-initial' });
  const rTab = runKlineRevisit(crossTabStore);
  const sTab = rTab.guard.getStore('scopeTab');
  assert.deepEqual(toPlain(sTab.read()), []);
  assert.equal(sTab.corrupt(), true);
  crossTabStore.map.set('hz_year_pairs_v1:scopeTab', JSON.stringify([{ a: 2018, b: 2026 }]));
  rTab.windowObj.dispatchStorage({ key: 'hz_year_pairs_v1:scopeTab' });
  assert.equal(sTab.corrupt(), false);
  assert.deepEqual(toPlain(sTab.read()), [{ a: 2018, b: 2026 }]);

  // 5. Chromium browserQuota sets quotaExceeded (NOT restricted) and preserves existing data
  const existingPairs = JSON.stringify([{ a: 2020, b: 2024 }]);
  const quotaStore = makeMockStorage({ 'hz_year_pairs_v1:scopeQ': existingPairs }, { throwOnSet: browserQuota });
  const rQuota = runKlineRevisit(quotaStore);
  const sQ = rQuota.guard.getStore('scopeQ');
  assert.deepEqual(toPlain(sQ.read()), [{ a: 2020, b: 2024 }]);
  const qMsg = sQ.put([{ a: 2020, b: 2024 }, { a: 2021, b: 2025 }]);
  assert.ok(qMsg.includes('已满'));
  assert.equal(sQ.quotaExceeded(), true);
  assert.equal(sQ.restricted(), false);
  assert.equal(quotaStore.map.get('hz_year_pairs_v1:scopeQ'), existingPairs);
  const qBanner = findOne(rQuota.body, '#kline-storage-guard');
  assert.ok(qBanner);
  assert.equal(findOne(qBanner, '#kline-storage-reset-trigger'), null);
});

test('apps/tongpin/index.html: locks corrupt JSON/schema, separates SecurityError/browserQuota, preserves cross-tab values, and supports two-step single-key reset', () => {
  const html = fs.readFileSync(path.join(root, 'apps/tongpin/index.html'), 'utf8');
  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const mainScript = scriptMatches.map((m) => m[1]).find((s) => s.includes('window.__tongpinStorageGuard'));
  assert.ok(mainScript, 'apps/tongpin/index.html should contain inline script with __tongpinStorageGuard');

  function makeMockCanvas() {
    const el = makeElement('canvas');
    el.width = 1080;
    el.height = 1440;
    el.getContext = () => ({
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '',
      fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, bezierCurveTo() {}, stroke() {}, fillText() {},
    });
    el.toDataURL = () => 'data:image/png;base64,AA==';
    return el;
  }

  function runTongpin(storage, { throwOnGetter = false } = {}) {
    const head = makeElement('head');
    const body = makeElement('body');
    const page = makeElement('div');
    page.className = 'page';
    page.insertBefore = function (child, ref) {
      child.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.unshift(child);
      return child;
    };
    const appEl = makeElement('div');
    appEl.id = 'app';
    page.appendChild(appEl);
    body.appendChild(page);

    const byId = new Map();
    const register = (id, tag = 'div') => {
      const el = tag === 'canvas' ? makeMockCanvas() : makeElement(tag);
      el.id = id;
      el.value = '0';
      el.checked = false;
      el.showModal = () => { el.open = true; };
      el.close = () => { el.open = false; };
      byId.set(id, el);
      return el;
    };
    ['home', 'how', 'plan-image', 'promise', 'help', 'leave', 'share', 'first-wish', 'second-wish', 'when', 'both-agree', 'keep', 'hold', 'plan-status', 'share-status', 'inspiration', 'suggest', 'use-prompt', 'again-topic'].forEach((id) => register(id));
    register('pact', 'canvas');
    byId.get('share').appendChild(makeMockCanvas());
    byId.get('plan-image').appendChild(makeElement('img'));
    const letterMsgEl = makeElement('div');
    letterMsgEl.className = 'letter-msg';
    body.appendChild(letterMsgEl);

    const blobs = [];
    const winListeners = new Map();
    const document = {
      readyState: 'complete',
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => byId.get(id) || findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => {
        if (sel === '#app') return appEl;
        if (sel === '.page') return page;
        if (sel === '#share canvas') return byId.get('share').children[0];
        if (sel === '.reserve .letter-msg' || sel === '.invitation .letter-msg' || sel === '.letter-msg') return letterMsgEl;
        return findOne(body, sel);
      },
      querySelectorAll: (sel) => (sel === 'dialog' ? [] : findAll(body, sel)),
      addEventListener() {},
    };

    const topics = [
      { name: '话题一', hue: '#14584f', mark: '壹', intro: 'i1', closing: 'c1', questions: Array.from({ length: 6 }, (_, i) => ['t' + i, 'q' + i, 'A', 'B', 'C', 'p', 'f1', 'f2']) },
      { name: '话题二', hue: '#a33835', mark: '贰', intro: 'i2', closing: 'c2', questions: Array.from({ length: 6 }, (_, i) => ['t' + i, 'q' + i, 'A', 'B', 'C', 'p', 'f1', 'f2']) },
    ];
    const windowObj = {
      document,
      postcardChapters: topics,
      scrollTo() {},
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-tongpin'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      addEventListener(type, fn) {
        if (!winListeners.has(type)) winListeners.set(type, []);
        winListeners.get(type).push(fn);
      },
      dispatchStorage(evt) {
        for (const fn of winListeners.get('storage') || []) fn(evt);
      },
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
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    });
    vm.runInContext(mainScript, ctx);
    return { guard: windowObj.__tongpinStorageGuard, body, blobs, letterMsgEl, windowObj };
  }

  // 1. SecurityError (getter throw & getItem throw) -> restricted, NOT corrupt, no reset button
  const rSecGetter = runTongpin(null, { throwOnGetter: true });
  assert.equal(rSecGetter.guard.isRestricted(), true);
  assert.equal(rSecGetter.guard.isBlocked(), false);
  const secBanner = findOne(rSecGetter.body, '#tongpin-storage-guard');
  assert.ok(secBanner);
  assert.equal(secBanner.getAttribute('role'), 'alert');
  assert.equal(findOne(secBanner, '#tongpin-storage-reset-trigger'), null);

  const rSecGet = runTongpin(makeMockStorage({}, { throwOnGet: true }));
  assert.equal(rSecGet.guard.isRestricted(), true);
  assert.equal(rSecGet.guard.isBlocked(), false);

  // 2. Corrupt JSON locks hzz.tongpin.postmark.1, preserves raw text & sibling key, supports export & two-step single-key reset
  const corruptStore = makeMockStorage({
    'hzz.tongpin.postmark.1': '{corrupt-tongpin',
    'unrelated.tongpin.key': 'keep-me',
  });
  const rCorrupt = runTongpin(corruptStore);
  assert.equal(rCorrupt.guard.isBlocked(), true);
  assert.equal(rCorrupt.guard.getCorruptRaw(), '{corrupt-tongpin');

  // saveLetter & eraseLetter must NOT overwrite or delete corrupt key
  const fakeBtn = makeElement('button');
  rCorrupt.guard.saveLetter(fakeBtn);
  assert.equal(corruptStore.map.get('hzz.tongpin.postmark.1'), '{corrupt-tongpin');
  assert.equal(corruptStore.writes.length, 0);
  rCorrupt.guard.eraseLetter();
  assert.equal(corruptStore.map.get('hzz.tongpin.postmark.1'), '{corrupt-tongpin');
  assert.equal(corruptStore.removals.length, 0);

  // Recovery banner mounted with raw view & export
  const banner = findOne(rCorrupt.body, '#tongpin-storage-guard');
  assert.ok(banner);
  assert.equal(banner.getAttribute('role'), 'alert');
  assert.equal(findOne(banner, '#tongpin-storage-raw-content').textContent, '{corrupt-tongpin');
  findOne(banner, '#tongpin-storage-export-raw').click();
  assert.equal(rCorrupt.blobs.length, 1);
  assert.equal(rCorrupt.blobs[0].parts[0], '{corrupt-tongpin');

  // Two-step reset: cancel preserves raw corrupt data
  const trigger = findOne(banner, '#tongpin-storage-reset-trigger');
  const confirmBox = findOne(banner, '#tongpin-storage-reset-confirm');
  const cancelBtn = findOne(banner, '#tongpin-storage-reset-cancel-btn');
  const confirmBtn = findOne(banner, '#tongpin-storage-reset-confirm-btn');
  assert.equal(confirmBox.hidden, true);
  trigger.click();
  assert.equal(confirmBox.hidden, false);
  cancelBtn.click();
  assert.equal(confirmBox.hidden, true);
  assert.equal(corruptStore.map.get('hzz.tongpin.postmark.1'), '{corrupt-tongpin');

  // Confirm reset removes ONLY hzz.tongpin.postmark.1 and re-enables saving
  trigger.click();
  confirmBtn.click();
  assert.equal(rCorrupt.guard.isBlocked(), false);
  assert.equal(corruptStore.map.has('hzz.tongpin.postmark.1'), false);
  assert.equal(corruptStore.map.get('unrelated.tongpin.key'), 'keep-me');
  assert.equal(findOne(rCorrupt.body, '#tongpin-storage-guard'), null);

  rCorrupt.guard.saveLetter(fakeBtn);
  const savedAfter = JSON.parse(corruptStore.map.get('hzz.tongpin.postmark.1'));
  assert.equal(savedAfter.group, 0);
  assert.equal(savedAfter.ids.length, 3);

  // 3. Invalid schema (array, out-of-range group, duplicate ids) also locks writes and preserves raw text
  for (const rawBad of ['[1,2,3]', '{"group":99,"mode":0,"ids":[0,1,2]}', '{"group":0,"mode":0,"ids":[0,0,1]}']) {
    const badStore = makeMockStorage({ 'hzz.tongpin.postmark.1': rawBad });
    const rBad = runTongpin(badStore);
    assert.equal(rBad.guard.isBlocked(), true);
    rBad.guard.saveLetter(makeElement('button'));
    assert.equal(badStore.map.get('hzz.tongpin.postmark.1'), rawBad);
    assert.equal(badStore.writes.length, 0);
  }

  // 4. Cross-tab newer value is preserved when compareNote detects external change
  const initialLetter = JSON.stringify({ group: 0, mode: 0, ids: [0, 1, 2] });
  const newerLetter = JSON.stringify({ group: 1, mode: 2, ids: [3, 4, 5] });
  const crossStore = makeMockStorage({ 'hzz.tongpin.postmark.1': initialLetter });
  const rCross = runTongpin(crossStore);
  crossStore.map.set('hzz.tongpin.postmark.1', newerLetter);
  rCross.guard.saveLetter(makeElement('button'));
  assert.equal(crossStore.map.get('hzz.tongpin.postmark.1'), newerLetter);
  assert.ok(rCross.letterMsgEl.textContent.includes('另一页修改'));

  // 5. Chromium browserQuota sets quotaExceeded (NOT restricted) and preserves existing postmark
  const quotaStore = makeMockStorage({ 'hzz.tongpin.postmark.1': initialLetter }, { throwOnSet: browserQuota });
  const rQuota = runTongpin(quotaStore);
  rQuota.guard.saveLetter(makeElement('button'));
  assert.equal(rQuota.guard.isQuotaExceeded(), true);
  assert.equal(rQuota.guard.isRestricted(), false);
  assert.equal(quotaStore.map.get('hzz.tongpin.postmark.1'), initialLetter);
  const qBanner = findOne(rQuota.body, '#tongpin-storage-guard');
  assert.ok(qBanner);
  assert.equal(findOne(qBanner, '#tongpin-storage-reset-trigger'), null);
});

test('products/pets/a.js and products/pets/c.js: Chromium browserQuota triggers quota-full notice while SecurityError triggers restricted-storage notice', () => {
  const srcA = fs.readFileSync(path.join(root, 'products/pets/a.js'), 'utf8');
  const srcC = fs.readFileSync(path.join(root, 'products/pets/c.js'), 'utf8');
  const secErr = new DOMException('Access to storage is denied.', 'SecurityError');

  function runPetsA(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    main.appendChild(header);
    body.appendChild(main);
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
      localStorage: storage,
      petCatalog: {},
      petViews: {},
      history: { state: null, replaceState() {} },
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
      history: windowObj.history,
      render() {},
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    });
    vm.runInContext(srcA, ctx);
    return { windowObj, body };
  }

  function runPetsCWithErr(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    main.appendChild(header);
    body.appendChild(main);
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
      petThemes: windowObj.petThemes,
      history: windowObj.history,
      render() {},
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    });
    vm.runInContext(srcC, ctx);
    return { windowObj, body };
  }

  // pets/a.js: Chromium browserQuota -> quota-full notice, existing medals preserved
  const aQuotaStore = makeMockStorage(
    { 'pet.medals.v1': '[0]', 'pet.medals.card.v1': 'null' },
    { throwOnSet: browserQuota },
  );
  const rAQuota = runPetsA(aQuotaStore);
  rAQuota.windowObj.medalDesk.mark(1);
  const aQuotaBox = findOne(rAQuota.body, '#pets-a-storage-warning');
  assert.ok(aQuotaBox);
  assert.ok(aQuotaBox.querySelector('p').textContent.includes('本地存储空间已满'));
  assert.equal(aQuotaBox.querySelector('p').textContent.includes('本地存储受限'), false);
  assert.equal(aQuotaStore.map.get('pet.medals.v1'), '[0]');

  // pets/a.js: SecurityError -> restricted-storage notice
  const aSecStore = makeMockStorage(
    { 'pet.medals.v1': '[0]', 'pet.medals.card.v1': 'null' },
    { throwOnSet: secErr },
  );
  const rASec = runPetsA(aSecStore);
  rASec.windowObj.medalDesk.mark(1);
  const aSecBox = findOne(rASec.body, '#pets-a-storage-warning');
  assert.ok(aSecBox);
  assert.ok(aSecBox.querySelector('p').textContent.includes('本地存储受限'));
  assert.equal(aSecBox.querySelector('p').textContent.includes('本地存储空间已满'), false);

  // pets/c.js: Chromium browserQuota -> quotaExceeded true, isRestricted false, existing orbit preserved
  const existingOrbit = JSON.stringify({ selected: [0, -1, -1], log: [0] });
  const cQuotaStore = makeMockStorage({ 'petOrbit.v1': existingOrbit }, { throwOnSet: browserQuota });
  const rCQuota = runPetsCWithErr(cQuotaStore);
  rCQuota.windowObj.orbitGo(1, 0);
  assert.equal(rCQuota.windowObj.__petsCStorageGuard.isQuotaExceeded(), true);
  assert.equal(rCQuota.windowObj.__petsCStorageGuard.isRestricted(), false);
  assert.equal(cQuotaStore.map.get('petOrbit.v1'), existingOrbit);
  const cQuotaBanner = findOne(rCQuota.body, '#pets-c-storage-guard');
  assert.ok(cQuotaBanner);
  assert.ok(cQuotaBanner.querySelector('h2').textContent.includes('本地存储空间已满'));

  // pets/c.js: SecurityError on setItem -> isRestricted true, isQuotaExceeded false
  const cSecStore = makeMockStorage({ 'petOrbit.v1': existingOrbit }, { throwOnSet: secErr });
  const rCSec = runPetsCWithErr(cSecStore);
  rCSec.windowObj.orbitGo(1, 0);
  assert.equal(rCSec.windowObj.__petsCStorageGuard.isRestricted(), true);
  assert.equal(rCSec.windowObj.__petsCStorageGuard.isQuotaExceeded(), false);
  const cSecBanner = findOne(rCSec.body, '#pets-c-storage-guard');
  assert.ok(cSecBanner);
  assert.ok(cSecBanner.querySelector('h2').textContent.includes('本地存储受限'));
});

test('apps/kline/revisit.js & apps/tongpin/index.html: two-step reset confirmation guards against concurrent updates, storage errors, and delayed storage events', () => {
  const klineSrc = fs.readFileSync(path.join(root, 'apps/kline/revisit.js'), 'utf8');
  const tongpinHtml = fs.readFileSync(path.join(root, 'apps/tongpin/index.html'), 'utf8');
  const tongpinScript = [...tongpinHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => m[1])
    .find((s) => s.includes('window.__tongpinStorageGuard'));
  assert.ok(tongpinScript);

  const secErr = new DOMException('Access to storage is denied.', 'SecurityError');
  const toPlain = (v) => JSON.parse(JSON.stringify(v));

  function runKline(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const rootEl = makeElement('div');
    rootEl.id = 'root';
    body.appendChild(rootEl);
    const blobs = [];
    const winListeners = new Map();
    const document = {
      readyState: 'complete',
      currentScript: { src: 'http://127.0.0.1/apps/kline/revisit.js' },
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => findOne(body, sel),
      querySelectorAll: (sel) => findAll(body, sel),
      addEventListener() {},
    };
    const windowObj = {
      document,
      localStorage: storage,
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-kline'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      addEventListener(type, fn) {
        if (!winListeners.has(type)) winListeners.set(type, []);
        winListeners.get(type).push(fn);
      },
      dispatchStorage(evt) {
        for (const fn of winListeners.get('storage') || []) fn(evt);
      },
      setTimeout: () => 0,
      clearTimeout: () => {},
    };
    windowObj.window = windowObj;
    const ctx = vm.createContext({
      window: windowObj,
      document,
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      MutationObserver: class { observe() {} },
      requestAnimationFrame: (fn) => { fn(); return 1; },
      cancelAnimationFrame: () => {},
      setTimeout: () => 0,
      clearTimeout: () => {},
      Map, Set, Array, Object, JSON, String, Number, Date, Error, console,
    });
    vm.runInContext(klineSrc, ctx);
    return { guard: windowObj.__klineRevisitStorageGuard, body, blobs, windowObj };
  }

  function runTongpin(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const page = makeElement('div');
    page.className = 'page';
    page.insertBefore = function (child, ref) {
      child.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.unshift(child);
      return child;
    };
    const appEl = makeElement('div');
    appEl.id = 'app';
    page.appendChild(appEl);
    body.appendChild(page);
    const byId = new Map();
    const makeCanvas = () => {
      const el = makeElement('canvas');
      el.width = 1080;
      el.height = 1440;
      el.getContext = () => ({
        fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '',
        fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, bezierCurveTo() {}, stroke() {}, fillText() {},
      });
      el.toDataURL = () => 'data:image/png;base64,AA==';
      return el;
    };
    const register = (id, tag = 'div') => {
      const el = tag === 'canvas' ? makeCanvas() : makeElement(tag);
      el.id = id;
      el.value = '0';
      el.checked = false;
      el.showModal = () => { el.open = true; };
      el.close = () => { el.open = false; };
      byId.set(id, el);
      return el;
    };
    ['home', 'how', 'plan-image', 'promise', 'help', 'leave', 'share', 'first-wish', 'second-wish', 'when', 'both-agree', 'keep', 'hold', 'plan-status', 'share-status', 'inspiration', 'suggest', 'use-prompt', 'again-topic'].forEach((id) => register(id));
    register('pact', 'canvas');
    byId.get('share').appendChild(makeCanvas());
    byId.get('plan-image').appendChild(makeElement('img'));
    const letterMsgEl = makeElement('div');
    letterMsgEl.className = 'letter-msg';
    body.appendChild(letterMsgEl);
    const blobs = [];
    const winListeners = new Map();
    const document = {
      readyState: 'complete',
      head,
      body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => byId.get(id) || findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => {
        if (sel === '#app') return appEl;
        if (sel === '.page') return page;
        if (sel === '#share canvas') return byId.get('share').children[0];
        if (sel === '.reserve .letter-msg' || sel === '.invitation .letter-msg' || sel === '.letter-msg') return letterMsgEl;
        return findOne(body, sel);
      },
      querySelectorAll: (sel) => (sel === 'dialog' ? [] : findAll(body, sel)),
      addEventListener() {},
    };
    const topics = [
      { name: '话题一', hue: '#14584f', mark: '壹', intro: 'i1', closing: 'c1', questions: Array.from({ length: 6 }, (_, i) => ['t' + i, 'q' + i, 'A', 'B', 'C', 'p', 'f1', 'f2']) },
      { name: '话题二', hue: '#a33835', mark: '贰', intro: 'i2', closing: 'c2', questions: Array.from({ length: 6 }, (_, i) => ['t' + i, 'q' + i, 'A', 'B', 'C', 'p', 'f1', 'f2']) },
    ];
    const windowObj = {
      document,
      localStorage: storage,
      postcardChapters: topics,
      scrollTo() {},
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:mock-tongpin'; },
        revokeObjectURL: () => {},
      },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      addEventListener(type, fn) {
        if (!winListeners.has(type)) winListeners.set(type, []);
        winListeners.get(type).push(fn);
      },
      dispatchStorage(evt) {
        for (const fn of winListeners.get('storage') || []) fn(evt);
      },
      setTimeout: () => 0,
    };
    windowObj.window = windowObj;
    const ctx = vm.createContext({
      window: windowObj,
      document,
      URL: windowObj.URL,
      Blob: windowObj.Blob,
      setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    });
    vm.runInContext(tongpinScript, ctx);
    return { guard: windowObj.__tongpinStorageGuard, body, blobs, letterMsgEl, windowObj };
  }

  // --- KLINE CONFIRMATION-TIMING CASES ---
  const kKey = 'hz_year_pairs_v1:race';

  // 1. Kline: value changed to valid record before final confirm -> abort, preserve valid record, re-sync UI & delayed storage event
  {
    const st = makeMockStorage({ [kKey]: '{corrupt-v1' });
    const r = runKline(st);
    const store = r.guard.getStore('race');
    assert.deepEqual(toPlain(store.read()), []);
    assert.equal(store.corrupt(), true);
    const banner = findOne(r.body, '#kline-storage-guard');
    findOne(banner, '#kline-storage-reset-trigger').click();
    const validPayload = JSON.stringify([{ a: 2020, b: 2024 }]);
    st.map.set(kKey, validPayload);
    findOne(banner, '#kline-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(st.map.get(kKey), validPayload);
    assert.equal(store.corrupt(), false);
    assert.deepEqual(toPlain(store.read()), [{ a: 2020, b: 2024 }]);
    assert.equal(findOne(r.body, '#kline-storage-guard'), null);
    // Delayed storage event arriving after confirmation attempt stays consistent
    r.windowObj.dispatchStorage({ key: kKey, newValue: validPayload });
    assert.equal(st.map.get(kKey), validPayload);
    assert.equal(store.corrupt(), false);
    assert.deepEqual(toPlain(store.read()), [{ a: 2020, b: 2024 }]);
  }

  // 2. Kline: value changed to a different corrupt string before final confirm -> abort, preserve newer corrupt string, update UI
  {
    const st = makeMockStorage({ [kKey]: '{corrupt-v1' });
    const r = runKline(st);
    const store = r.guard.getStore('race');
    store.read();
    const banner = findOne(r.body, '#kline-storage-guard');
    findOne(banner, '#kline-storage-reset-trigger').click();
    st.map.set(kKey, '{corrupt-v2-newer');
    findOne(banner, '#kline-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(st.map.get(kKey), '{corrupt-v2-newer');
    assert.equal(store.corrupt(), true);
    assert.equal(store.corruptRaw(), '{corrupt-v2-newer');
    const updatedBanner = findOne(r.body, '#kline-storage-guard');
    assert.ok(updatedBanner);
    assert.equal(findOne(updatedBanner, '#kline-storage-raw-content').textContent, '{corrupt-v2-newer');
    assert.ok(findOne(updatedBanner, '#kline-storage-reset-status').textContent.includes('已取消删除'));
    // Delayed storage event after confirm keeps newer corrupt string locked
    r.windowObj.dispatchStorage({ key: kKey, newValue: '{corrupt-v2-newer' });
    assert.equal(store.corruptRaw(), '{corrupt-v2-newer');
  }

  // 3. Kline: value already cleared (null) before final confirm -> abort safely, re-sync state/UI
  {
    const st = makeMockStorage({ [kKey]: '{corrupt-v1' });
    const r = runKline(st);
    const store = r.guard.getStore('race');
    store.read();
    const banner = findOne(r.body, '#kline-storage-guard');
    findOne(banner, '#kline-storage-reset-trigger').click();
    st.map.delete(kKey);
    findOne(banner, '#kline-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(store.corrupt(), false);
    assert.equal(findOne(r.body, '#kline-storage-guard'), null);
  }

  // 4. Kline: unchanged value -> deletion succeeds, removes only target key, re-enables saving
  {
    const st = makeMockStorage({ [kKey]: '{corrupt-v1', 'other.key': 'keep' });
    const r = runKline(st);
    const store = r.guard.getStore('race');
    store.read();
    const res = store.resetCorruptKey('{corrupt-v1');
    assert.equal(res.ok, true);
    assert.equal(res.reason, 'deleted');
    assert.deepEqual(st.removals, [kKey]);
    assert.equal(st.map.has(kKey), false);
    assert.equal(st.map.get('other.key'), 'keep');
    assert.equal(store.corrupt(), false);
    assert.equal(store.put([{ a: 2020, b: 2024 }]), '');
  }

  // 5a. Kline: SecurityError on re-read -> abort, keep lock active, raw view & export intact
  {
    const st = makeMockStorage({ [kKey]: '{corrupt-v1' });
    const r = runKline(st);
    const store = r.guard.getStore('race');
    store.read();
    const banner = findOne(r.body, '#kline-storage-guard');
    findOne(banner, '#kline-storage-reset-trigger').click();
    st.getItem = () => { throw secErr; };
    findOne(banner, '#kline-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(store.corrupt(), true);
    assert.equal(store.restricted(), true);
    assert.equal(st.map.get(kKey), '{corrupt-v1');
    assert.ok(store.put([{ a: 2020, b: 2024 }]).includes('已损坏'));
    assert.equal(st.writes.length, 0);
    const keptBanner = findOne(r.body, '#kline-storage-guard');
    assert.ok(keptBanner);
    assert.equal(findOne(keptBanner, '#kline-storage-raw-content').textContent, '{corrupt-v1');
    assert.ok(findOne(keptBanner, '#kline-storage-reset-status').textContent.includes('访问失败'));
    findOne(keptBanner, '#kline-storage-export-raw').click();
    assert.equal(r.blobs.length, 1);
    assert.equal(r.blobs[0].parts[0], '{corrupt-v1');
  }

  // 5b. Kline: SecurityError on removeItem -> do NOT report success or unlock, keep lock, raw view & export intact
  {
    const st = makeMockStorage({ [kKey]: '{corrupt-v1' });
    const r = runKline(st);
    const store = r.guard.getStore('race');
    store.read();
    const banner = findOne(r.body, '#kline-storage-guard');
    findOne(banner, '#kline-storage-reset-trigger').click();
    st.removeItem = () => { throw secErr; };
    findOne(banner, '#kline-storage-reset-confirm-btn').click();
    assert.equal(store.corrupt(), true);
    assert.equal(store.restricted(), true);
    assert.equal(st.map.get(kKey), '{corrupt-v1');
    assert.ok(store.put([{ a: 2020, b: 2024 }]).includes('已损坏'));
    assert.equal(st.writes.length, 0);
    const keptBanner = findOne(r.body, '#kline-storage-guard');
    assert.ok(keptBanner);
    assert.equal(findOne(keptBanner, '#kline-storage-raw-content').textContent, '{corrupt-v1');
    assert.ok(findOne(keptBanner, '#kline-storage-reset-status').textContent.includes('失败'));
    findOne(keptBanner, '#kline-storage-export-raw').click();
    assert.equal(r.blobs.length, 1);
    assert.equal(r.blobs[0].parts[0], '{corrupt-v1');
  }

  // --- TONGPIN CONFIRMATION-TIMING CASES ---
  const tKey = 'hzz.tongpin.postmark.1';
  const validLetter = JSON.stringify({ group: 0, mode: 0, ids: [0, 1, 2] });

  // 1. Tongpin: value changed to valid record before final confirm -> abort, preserve valid record, re-sync & delayed storage event
  {
    const st = makeMockStorage({ [tKey]: '{corrupt-tp-1' });
    const r = runTongpin(st);
    assert.equal(r.guard.isBlocked(), true);
    const banner = findOne(r.body, '#tongpin-storage-guard');
    findOne(banner, '#tongpin-storage-reset-trigger').click();
    st.map.set(tKey, validLetter);
    findOne(banner, '#tongpin-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(st.map.get(tKey), validLetter);
    assert.equal(r.guard.isBlocked(), false);
    assert.deepEqual(toPlain(r.guard.readLetter()), { group: 0, mode: 0, ids: [0, 1, 2] });
    assert.equal(findOne(r.body, '#tongpin-storage-guard'), null);
    assert.ok(r.letterMsgEl.textContent.includes('已取消删除'));
    // Delayed storage event arriving after confirmation attempt stays consistent
    r.windowObj.dispatchStorage({ key: tKey, newValue: validLetter });
    assert.equal(st.map.get(tKey), validLetter);
    assert.equal(r.guard.isBlocked(), false);
  }

  // 2. Tongpin: value changed to a different corrupt string before final confirm -> abort, preserve newer corrupt string, update UI
  {
    const st = makeMockStorage({ [tKey]: '{corrupt-tp-1' });
    const r = runTongpin(st);
    const banner = findOne(r.body, '#tongpin-storage-guard');
    findOne(banner, '#tongpin-storage-reset-trigger').click();
    st.map.set(tKey, '{corrupt-tp-2');
    findOne(banner, '#tongpin-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(st.map.get(tKey), '{corrupt-tp-2');
    assert.equal(r.guard.isBlocked(), true);
    assert.equal(r.guard.getCorruptRaw(), '{corrupt-tp-2');
    const updatedBanner = findOne(r.body, '#tongpin-storage-guard');
    assert.ok(updatedBanner);
    assert.equal(findOne(updatedBanner, '#tongpin-storage-raw-content').textContent, '{corrupt-tp-2');
    assert.ok(findOne(updatedBanner, '#tongpin-storage-reset-status').textContent.includes('已取消删除'));
    r.windowObj.dispatchStorage({ key: tKey, newValue: '{corrupt-tp-2' });
    assert.equal(r.guard.getCorruptRaw(), '{corrupt-tp-2');
  }

  // 3. Tongpin: value already cleared (null) before final confirm -> abort safely, re-sync state/UI
  {
    const st = makeMockStorage({ [tKey]: '{corrupt-tp-1' });
    const r = runTongpin(st);
    const banner = findOne(r.body, '#tongpin-storage-guard');
    findOne(banner, '#tongpin-storage-reset-trigger').click();
    st.map.delete(tKey);
    findOne(banner, '#tongpin-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(r.guard.isBlocked(), false);
    assert.equal(r.guard.readLetter(), null);
    assert.equal(findOne(r.body, '#tongpin-storage-guard'), null);
  }

  // 4. Tongpin: unchanged value -> deletion succeeds, removes only target key, re-enables saving
  {
    const st = makeMockStorage({ [tKey]: '{corrupt-tp-1', 'sibling.key': 'keep' });
    const r = runTongpin(st);
    const res = r.guard.resetCorruptLetterKey('{corrupt-tp-1');
    assert.equal(res.ok, true);
    assert.equal(res.reason, 'deleted');
    assert.deepEqual(st.removals, [tKey]);
    assert.equal(st.map.has(tKey), false);
    assert.equal(st.map.get('sibling.key'), 'keep');
    assert.equal(r.guard.isBlocked(), false);
    r.guard.saveLetter(makeElement('button'));
    assert.equal(JSON.parse(st.map.get(tKey)).ids.length, 3);
  }

  // 5a. Tongpin: SecurityError on re-read -> abort, keep lock active, raw view & export intact
  {
    const st = makeMockStorage({ [tKey]: '{corrupt-tp-1' });
    const r = runTongpin(st);
    const banner = findOne(r.body, '#tongpin-storage-guard');
    findOne(banner, '#tongpin-storage-reset-trigger').click();
    st.getItem = () => { throw secErr; };
    findOne(banner, '#tongpin-storage-reset-confirm-btn').click();
    assert.equal(st.removals.length, 0);
    assert.equal(r.guard.isBlocked(), true);
    assert.equal(r.guard.isRestricted(), true);
    assert.equal(st.map.get(tKey), '{corrupt-tp-1');
    r.guard.saveLetter(makeElement('button'));
    assert.equal(st.writes.length, 0);
    const keptBanner = findOne(r.body, '#tongpin-storage-guard');
    assert.ok(keptBanner);
    assert.equal(findOne(keptBanner, '#tongpin-storage-raw-content').textContent, '{corrupt-tp-1');
    assert.ok(findOne(keptBanner, '#tongpin-storage-reset-status').textContent.includes('访问失败'));
    findOne(keptBanner, '#tongpin-storage-export-raw').click();
    assert.equal(r.blobs.length, 1);
    assert.equal(r.blobs[0].parts[0], '{corrupt-tp-1');
  }

  // 5b. Tongpin: SecurityError on removeItem -> do NOT report success or unlock, keep lock, raw view & export intact
  {
    const st = makeMockStorage({ [tKey]: '{corrupt-tp-1' });
    const r = runTongpin(st);
    const banner = findOne(r.body, '#tongpin-storage-guard');
    findOne(banner, '#tongpin-storage-reset-trigger').click();
    st.removeItem = () => { throw secErr; };
    findOne(banner, '#tongpin-storage-reset-confirm-btn').click();
    assert.equal(r.guard.isBlocked(), true);
    assert.equal(r.guard.isRestricted(), true);
    assert.equal(st.map.get(tKey), '{corrupt-tp-1');
    r.guard.saveLetter(makeElement('button'));
    assert.equal(st.writes.length, 0);
    const keptBanner = findOne(r.body, '#tongpin-storage-guard');
    assert.ok(keptBanner);
    assert.equal(findOne(keptBanner, '#tongpin-storage-raw-content').textContent, '{corrupt-tp-1');
    assert.ok(findOne(keptBanner, '#tongpin-storage-reset-status').textContent.includes('失败'));
    findOne(keptBanner, '#tongpin-storage-export-raw').click();
    assert.equal(r.blobs.length, 1);
    assert.equal(r.blobs[0].parts[0], '{corrupt-tp-1');
  }
});

test('products/pets/a.js & products/pets/c.js: two-step reset confirmation preserves newer values and keeps lock on removeItem failure', () => {
  const srcA = fs.readFileSync(path.join(root, 'products/pets/a.js'), 'utf8');
  const srcC = fs.readFileSync(path.join(root, 'products/pets/c.js'), 'utf8');
  const secErr = new DOMException('Access to storage is denied.', 'SecurityError');

  function runA(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    main.appendChild(header);
    body.appendChild(main);
    const document = {
      readyState: 'complete', head, body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => (sel === 'main > header' ? header : findOne(body, sel)),
      addEventListener() {},
    };
    const windowObj = {
      document, localStorage: storage, petCatalog: {}, petViews: {},
      history: { state: null, replaceState() {} },
      URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0, addEventListener() {},
    };
    windowObj.window = windowObj;
    vm.runInContext(srcA, vm.createContext({
      window: windowObj, document, localStorage: storage, history: windowObj.history,
      render() {}, URL: windowObj.URL, Blob: windowObj.Blob, setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    }));
    return { windowObj, body };
  }

  function runC(storage) {
    const head = makeElement('head');
    const body = makeElement('body');
    const main = makeElement('main');
    const header = makeElement('header');
    main.appendChild(header);
    body.appendChild(main);
    const document = {
      readyState: 'complete', head, body,
      createElement: (tag) => makeElement(tag),
      getElementById: (id) => findOne(head, '#' + id) || findOne(body, '#' + id),
      querySelector: (sel) => (sel === 'main > header' ? header : findOne(body, sel)),
      addEventListener() {},
    };
    const windowObj = {
      document, petThemes: [], petCatalog: {}, petViews: {},
      history: { replaceState() {} },
      URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
      Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
      setTimeout: () => 0, addEventListener() {},
    };
    windowObj.window = windowObj;
    vm.runInContext(srcC, vm.createContext({
      window: windowObj, document, localStorage: storage, petThemes: windowObj.petThemes,
      history: windowObj.history, render() {}, URL: windowObj.URL, Blob: windowObj.Blob, setTimeout: () => 0,
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    }));
    return { windowObj, body };
  }

  // pets/a.js: changed to valid before confirm -> abort deletion, preserve newer valid medals
  const stA1 = makeMockStorage({ 'pet.medals.v1': '{corrupt-medals' });
  const rA1 = runA(stA1);
  const bA1 = findOne(rA1.body, '#pets-storage-guard');
  findOne(bA1, '#pets-storage-reset-trigger').click();
  stA1.map.set('pet.medals.v1', '[0,1]');
  findOne(bA1, '#pets-storage-reset-confirm-btn').click();
  assert.equal(stA1.removals.length, 0);
  assert.equal(stA1.map.get('pet.medals.v1'), '[0,1]');
  assert.equal(findOne(rA1.body, '#pets-storage-guard'), null);

  // pets/a.js: removeItem throws -> keep lock & banner intact
  const stA2 = makeMockStorage({ 'pet.medals.v1': '{corrupt-medals' });
  const rA2 = runA(stA2);
  const bA2 = findOne(rA2.body, '#pets-storage-guard');
  findOne(bA2, '#pets-storage-reset-trigger').click();
  stA2.removeItem = () => { throw secErr; };
  findOne(bA2, '#pets-storage-reset-confirm-btn').click();
  assert.equal(stA2.map.get('pet.medals.v1'), '{corrupt-medals');
  assert.ok(findOne(rA2.body, '#pets-storage-guard'));
  rA2.windowObj.medalDesk.mark(0);
  assert.equal(stA2.writes.some(([k]) => k === 'pet.medals.v1'), false);

  // pets/c.js: changed to valid before confirm -> abort deletion, preserve newer orbit
  const stC1 = makeMockStorage({ 'petOrbit.v1': '{corrupt-orbit' });
  const rC1 = runC(stC1);
  const bC1 = findOne(rC1.body, '#pets-c-storage-guard');
  findOne(bC1, '#pets-c-storage-reset-trigger').click();
  const validOrbit = JSON.stringify({ selected: [0, -1, -1], log: [0] });
  stC1.map.set('petOrbit.v1', validOrbit);
  findOne(bC1, '#pets-c-storage-reset-confirm-btn').click();
  assert.equal(stC1.removals.length, 0);
  assert.equal(stC1.map.get('petOrbit.v1'), validOrbit);
  assert.equal(rC1.windowObj.__petsCStorageGuard.isBlocked('petOrbit.v1'), false);

  // pets/c.js: removeItem throws -> keep lock & banner intact
  const stC2 = makeMockStorage({ 'petOrbit.v1': '{corrupt-orbit' });
  const rC2 = runC(stC2);
  const bC2 = findOne(rC2.body, '#pets-c-storage-guard');
  findOne(bC2, '#pets-c-storage-reset-trigger').click();
  stC2.removeItem = () => { throw secErr; };
  findOne(bC2, '#pets-c-storage-reset-confirm-btn').click();
  assert.equal(rC2.windowObj.__petsCStorageGuard.isBlocked('petOrbit.v1'), true);
  assert.equal(rC2.windowObj.__petsCStorageGuard.isRestricted(), true);
  assert.ok(findOne(rC2.body, '#pets-c-storage-guard'));
  rC2.windowObj.orbitGo(0, 0);
  assert.equal(stC2.writes.some(([k]) => k === 'petOrbit.v1'), false);
});

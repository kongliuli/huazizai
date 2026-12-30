import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { assemble } from '../shared/pack.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runtimeSrc = fs.readFileSync(path.join(root, 'shared/runtime.js'), 'utf8');
const catalogSrc = fs.readFileSync(path.join(root, 'tools/catalog.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'tools/app.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'tools/index.html'), 'utf8');

function makeElement(tagName = 'div', id = '') {
  const attrs = new Map();
  const listeners = new Map();
  const children = [];
  const classSet = new Set();
  const el = {
    tagName: String(tagName).toUpperCase(),
    id,
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    type: '',
    hidden: false,
    disabled: false,
    href: '',
    hash: '',
    download: '',
    tabIndex: 0,
    style: {
      cssText: '',
      setProperty() {},
    },
    classList: {
      add(...cls) { cls.forEach(c => classSet.add(c)); },
      remove(...cls) { cls.forEach(c => classSet.delete(c)); },
      toggle(c, force) {
        if (force === undefined) {
          if (classSet.has(c)) classSet.delete(c); else classSet.add(c);
        } else if (force) classSet.add(c); else classSet.delete(c);
      },
      contains: c => classSet.has(c),
    },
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
    removeAttribute(k) {
      attrs.delete(k);
    },
    hasAttribute(k) {
      return attrs.has(k);
    },
    appendChild(child) {
      if (child && typeof child === 'object') {
        child.parentNode = this;
        children.push(child);
      }
      return child;
    },
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'string') this.textContent += n;
        else if (n) this.appendChild(n);
      }
    },
    prepend(child) {
      if (child && typeof child === 'object') {
        child.parentNode = this;
        children.unshift(child);
      }
      return child;
    },
    after(child) {
      if (this.parentNode && child && typeof child === 'object') {
        child.parentNode = this.parentNode;
        const idx = this.parentNode.children.indexOf(this);
        this.parentNode.children.splice(idx + 1, 0, child);
      }
    },
    replaceWith(node) {
      if (this.parentNode && node && typeof node === 'object') {
        node.parentNode = this.parentNode;
        const idx = this.parentNode.children.indexOf(this);
        if (idx >= 0) this.parentNode.children[idx] = node;
        this.parentNode = null;
      }
    },
    replaceChildren(...nodes) {
      for (const c of children) c.parentNode = null;
      children.length = 0;
      this.append(...nodes);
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
      for (const fn of listeners.get(evt.type) || []) fn(evt);
    },
    click() {
      const evt = { type: 'click', target: this, preventDefault() {}, stopPropagation() {} };
      if (typeof this.onclick === 'function') this.onclick(evt);
      this.dispatchEvent(evt);
    },
    querySelector(sel) {
      return findAll(this, sel)[0] || null;
    },
    querySelectorAll(sel) {
      return findAll(this, sel);
    },
    contains(node) {
      let cur = node;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentNode;
      }
      return false;
    },
    focus() {},
    scrollIntoView() {},
    getBoundingClientRect() { return { top: 0, bottom: 100 }; },
    closest() { return null; },
  };
  return el;
}

function matchesSelector(el, sel) {
  if (!el || typeof el !== 'object') return false;
  if (sel.startsWith('#')) return el.id === sel.slice(1);
  if (sel.startsWith('.')) return (el.className || '').split(/\s+/).includes(sel.slice(1));
  const attrMatch = sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
  if (attrMatch) {
    const [, attr, val] = attrMatch;
    if (attr.startsWith('data-')) {
      const key = attr.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      return val === undefined ? key in el.dataset : el.dataset[key] === val;
    }
    return val === undefined ? el.hasAttribute(attr) : el.getAttribute(attr) === val;
  }
  return el.tagName === sel.toUpperCase();
}

function findAll(rootEl, sel, out = []) {
  for (const child of rootEl.children || []) {
    if (matchesSelector(child, sel)) out.push(child);
    findAll(child, sel, out);
  }
  return out;
}

function makeMockStorage(initial = {}, opts = {}) {
  const map = new Map(Object.entries(initial));
  const calls = { get: [], set: [], remove: [] };
  let getError = opts.getError || null;
  let setError = opts.setError || null;
  let removeError = opts.removeError || null;
  return {
    map,
    calls,
    setGetError(err) { getError = err; },
    setSetError(err) { setError = err; },
    setRemoveError(err) { removeError = err; },
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) {
      calls.get.push(k);
      if (typeof getError === 'function') {
        const err = getError(k);
        if (err) throw err;
      } else if (getError) {
        throw getError;
      }
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      calls.set.push([k, String(v)]);
      if (typeof setError === 'function') {
        const err = setError(k, v);
        if (err) throw err;
      } else if (setError) {
        throw setError;
      }
      map.set(k, String(v));
    },
    removeItem(k) {
      calls.remove.push(k);
      if (typeof removeError === 'function') {
        const err = removeError(k);
        if (err) throw err;
      } else if (removeError) {
        throw removeError;
      }
      map.delete(k);
    },
  };
}

function createToolsSandbox({
  storage = makeMockStorage(),
  profile = undefined,
  confirmResult = true,
  customScripts = null,
  autoBoot = true,
} = {}) {
  const head = makeElement('head');
  const body = makeElement('body');
  const notices = makeElement('div');
  notices.className = 'notices no-print';
  const storageScope = makeElement('p', 'storageScope');
  storageScope.hidden = true;
  const storageStatus = makeElement('p', 'storageStatus');
  storageStatus.hidden = true;
  const storageRecovery = makeElement('section', 'storageRecovery');
  storageRecovery.hidden = true;
  notices.append(storageScope, storageStatus, storageRecovery);

  const eyebrow = makeElement('p');
  eyebrow.className = 'eyebrow';
  const home = makeElement('div', 'home');
  const query = makeElement('input', 'query');
  const filters = makeElement('nav', 'filters');
  const summary = makeElement('div', 'summary');
  const count = makeElement('span', 'count');
  const resetFilter = makeElement('button', 'resetFilter');
  const catalog = makeElement('div', 'catalog');
  home.append(eyebrow, query, filters, summary, count, resetFilter, catalog);

  const detail = makeElement('div', 'detail');
  detail.hidden = true;
  const back = makeElement('a', 'back');
  const pin = makeElement('button', 'pin');
  const badge = makeElement('div', 'badge');
  const title = makeElement('h1', 'title');
  const intro = makeElement('p', 'intro');
  const tool = makeElement('section', 'tool');
  const related = makeElement('aside', 'related');
  detail.append(back, pin, badge, title, intro, tool, related);

  const clearData = makeElement('button', 'clearData');
  body.append(notices, home, detail, clearData);

  const winListeners = new Map();
  const downloads = [];
  let reloadCount = 0;
  let confirmCalls = 0;
  let currentConfirm = confirmResult;

  class MockBlob {
    constructor(parts, options = {}) {
      this.parts = parts;
      this.type = options.type || '';
      this.text = parts.map(String).join('');
    }
  }

  const document = {
    head,
    body,
    documentElement: body,
    title: '',
    createElement: tag => makeElement(tag),
    getElementById: id => findAll(body, '#' + id)[0] || null,
    querySelector: sel => findAll(body, sel)[0] || null,
    querySelectorAll: sel => findAll(body, sel),
  };

  const windowObj = {
    document,
    localStorage: storage,
    location: {
      hash: '',
      reload() { reloadCount++; },
    },
    scrollY: 0,
    innerHeight: 800,
    scrollTo() {},
    confirm() {
      confirmCalls++;
      return currentConfirm;
    },
    alert() {},
    URL: {
      createObjectURL(blob) {
        downloads.push({ blob });
        return 'blob:mock-' + downloads.length;
      },
      revokeObjectURL() {},
    },
    Blob: MockBlob,
    setTimeout: () => 0,
    clearTimeout: () => {},
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of winListeners.get(evt.type) || []) fn(evt);
    },
  };
  windowObj.window = windowObj;
  windowObj.globalThis = windowObj;
  if (profile !== undefined) windowObj.HZZ_PROFILE = profile;
  Object.assign(windowObj, {
    Map, Set, Array, Object, JSON, String, Number, Boolean, Date, Math, Error, TypeError, SyntaxError, Promise, console,
    Uint32Array, Uint8Array, Int32Array, DataView, ArrayBuffer,
  });

  // Capture filename from link.download during HZZ.download
  const origCreateElement = document.createElement;
  document.createElement = tag => {
    const el = origCreateElement(tag);
    if (String(tag).toLowerCase() === 'a') {
      const origClick = el.click.bind(el);
      el.click = () => {
        if (downloads.length) downloads[downloads.length - 1].fileName = el.download;
        origClick();
      };
    }
    return el;
  };

  const ctx = vm.createContext(windowObj);

  if (customScripts) {
    for (const code of customScripts) {
      vm.runInContext(code, ctx);
    }
  } else {
    vm.runInContext(runtimeSrc, ctx);
    vm.runInContext(catalogSrc, ctx);
    vm.runInContext(appSrc, ctx);
    if (autoBoot) vm.runInContext('boot()', ctx);
  }

  return {
    ctx,
    windowObj,
    document,
    storage,
    downloads,
    get reloadCount() { return reloadCount; },
    get confirmCalls() { return confirmCalls; },
    setConfirmResult(v) { currentConfirm = v; },
    el: id => document.getElementById(id),
    eval: code => vm.runInContext(code, ctx),
  };
}

test('tools/index.html declares #storageRecovery inside .notices hidden by default', () => {
  assert.match(indexHtml, /<div class="notices no-print">[\s\S]*<section id="storageRecovery"[^>]*\bhidden\b[^>]*><\/section><\/div>/);
});

test('key-to-title mapping covers all 18 hzz:* keys (pins, recent, and 16 persistent tools)', () => {
  const sb = createToolsSandbox();
  const expected = {
    pins: '置顶',
    recent: '最近使用',
    'quotes-v1': '自由职业报价器',
    'group-v1': '多人旅行分账',
    'form-7': '轮班族休息日历',
    'form-8': '小时工核薪单',
    'form-9': '装修报价比对',
    'form-10': '满减反算器',
    'form-11': '开封日期贴',
    'form-13': '冰箱清菜计划',
    'form-18': '行李限重规划',
    hz21: '搬家箱号索引',
    hz22: '球局计分板',
    hz23: '家庭补货清单',
    hz24: '家庭食材尝试记录',
    hz25: '考试分段计时',
    hz28: '会议行动清单',
    hz30: '桌面饮水打卡纸',
  };
  assert.equal(Object.keys(expected).length, 18);
  for (const [key, title] of Object.entries(expected)) {
    assert.equal(sb.eval(`keyTitle(${JSON.stringify(key)})`), title, `hzz:${key} 应映射到 ${title}`);
  }
});

test('SecurityError (name and code 18) falls back to session memory without locking key as corrupt', () => {
  const secByName = Object.assign(new Error('The operation is insecure.'), { name: 'SecurityError' });
  const secByCode = Object.assign(new Error('Permission denied'), { code: 18 });

  for (const err of [secByName, secByCode]) {
    const storage = makeMockStorage({}, { getError: err, setError: err });
    const sb = createToolsSandbox({ storage, autoBoot: false });

    assert.equal(sb.eval('classifyStorageError')(err), 'permission');
    const initial = sb.eval('read("quotes-v1", [])');
    assert.deepEqual(structuredClone(initial), []);
    assert.equal(sb.eval('blocked.has("quotes-v1")'), false, 'SecurityError must not lock key');
    assert.equal(sb.el('storageRecovery').hidden, true, 'recovery panel must stay hidden on SecurityError');
    assert.match(sb.el('storageStatus').textContent, /自由职业报价器/);
    assert.match(sb.el('storageStatus').textContent, /权限受限/);

    // Session-only memory fallback allows saving and reading within the same page session
    const saved = sb.eval('save("quotes-v1", [{ id: "q1", total: 500 }])');
    assert.equal(saved, true);
    assert.equal(sb.eval('blocked.has("quotes-v1")'), false);
    const reread = sb.eval('read("quotes-v1", [])');
    assert.deepEqual(structuredClone(reread), [{ id: 'q1', total: 500 }]);
  }
});

test('QuotaExceededError, NS_ERROR_DOM_QUOTA_REACHED, code 22, and code 1014 keep data intact and name affected tool', () => {
  const quotaErrors = [
    Object.assign(new Error('quota exceeded'), { name: 'QuotaExceededError' }),
    Object.assign(new Error('firefox quota'), { name: 'NS_ERROR_DOM_QUOTA_REACHED' }),
    Object.assign(new Error('legacy quota 22'), { code: 22 }),
    Object.assign(new Error('firefox quota 1014'), { code: 1014 }),
  ];

  for (const err of quotaErrors) {
    const existing = JSON.stringify([{ id: 'keep-me' }]);
    const storage = makeMockStorage({ 'hzz:quotes-v1': existing }, { setError: err });
    const sb = createToolsSandbox({ storage });

    assert.equal(sb.eval('classifyStorageError')(err), 'quota');
    const ok = sb.eval('save("quotes-v1", [{ id: "overflow" }])');
    assert.equal(ok, false);
    assert.equal(sb.eval('blocked.has("quotes-v1")'), false, 'quota error must not lock key as corrupt');
    assert.equal(storage.map.get('hzz:quotes-v1'), existing, 'existing record must remain intact');
    assert.equal(sb.el('storageRecovery').hidden, true);
    assert.match(sb.el('storageStatus').textContent, /自由职业报价器/);
    assert.match(sb.el('storageStatus').textContent, /存储空间已满/);
    assert.match(sb.el('storageStatus').textContent, /未保存/);
  }
});

test('corrupt JSON and root type mismatch isolate only affected keys and render #storageRecovery rows', () => {
  const storage = makeMockStorage({
    'hzz:quotes-v1': '{corrupt-json',
    'hzz:form-7': '[1,2,3]', // object expected, array stored -> root type mismatch
    'hzz:group-v1': JSON.stringify({ people: ['甲', '乙'], items: [] }),
    'hzz:pins': '[2]',
  });
  const sb = createToolsSandbox({ storage });

  assert.deepEqual(structuredClone(sb.eval('read("quotes-v1", [])')), []);
  assert.deepEqual(structuredClone(sb.eval('read("form-7", {})')), {});
  assert.deepEqual(structuredClone(sb.eval('read("group-v1", null)')), { people: ['甲', '乙'], items: [] });

  assert.equal(sb.eval('blocked.has("quotes-v1")'), true);
  assert.equal(sb.eval('blocked.has("form-7")'), true);
  assert.equal(sb.eval('blocked.has("group-v1")'), false);

  // Writes to locked keys are refused and raw values remain untouched
  assert.equal(sb.eval('save("quotes-v1", [{ id: 1 }])'), false);
  assert.equal(sb.eval('save("form-7", { days: 7 })'), false);
  assert.equal(storage.map.get('hzz:quotes-v1'), '{corrupt-json');
  assert.equal(storage.map.get('hzz:form-7'), '[1,2,3]');

  // Healthy key remains writable
  assert.equal(sb.eval('save("group-v1", { people: ["甲", "乙", "丙"], items: [] })'), true);
  assert.equal(JSON.parse(storage.map.get('hzz:group-v1')).people.length, 3);

  // Recovery panel lists both locked keys with human-readable titles and key identifiers
  const panel = sb.el('storageRecovery');
  assert.equal(panel.hidden, false);
  const rows = panel.querySelectorAll('.recovery-row');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].querySelector('strong').textContent, '自由职业报价器');
  assert.equal(rows[0].querySelector('code').textContent, 'hzz:quotes-v1');
  assert.equal(rows[1].querySelector('strong').textContent, '轮班族休息日历');
  assert.equal(rows[1].querySelector('code').textContent, 'hzz:form-7');
});

test('raw text export downloads exact raw string via HZZ.download without modifying localStorage and reports SecurityError', () => {
  const rawPayload = '{corrupt-quote-data-保留原样';
  const storage = makeMockStorage({ 'hzz:quotes-v1': rawPayload });
  const sb = createToolsSandbox({ storage });

  sb.eval('read("quotes-v1", [])');
  const exportBtn = sb.el('storageRecovery').querySelector('[data-action="export"]');
  assert.ok(exportBtn);
  exportBtn.click();

  assert.equal(sb.downloads.length, 1);
  assert.equal(sb.downloads[0].blob.type, 'text/plain;charset=utf-8');
  assert.equal(sb.downloads[0].blob.text, rawPayload);
  assert.equal(sb.downloads[0].fileName, 'hzz-quotes-v1-backup.txt');
  assert.equal(storage.map.get('hzz:quotes-v1'), rawPayload, 'export must not modify localStorage');

  // If raw reading later throws SecurityError, export reports permission restriction
  storage.setGetError(Object.assign(new Error('denied'), { name: 'SecurityError' }));
  exportBtn.click();
  assert.equal(sb.downloads.length, 1, 'must not download when SecurityError occurs');
  assert.match(sb.el('storageStatus').textContent, /权限受限/);
  assert.match(sb.el('storageStatus').textContent, /无法导出/);
});

test('two-step guarded single-key reset requires two clicks, supports cancel, deletes only target key, and unlocks writes', () => {
  const storage = makeMockStorage({
    'hzz:quotes-v1': '{broken',
    'hzz:group-v1': JSON.stringify({ people: ['甲'], items: [] }),
  });
  const sb = createToolsSandbox({ storage });

  sb.eval('read("quotes-v1", [])');
  const panel = sb.el('storageRecovery');

  // Step 1: First click arms confirmation without deleting
  const resetBtn = panel.querySelector('[data-action="reset"]');
  assert.ok(resetBtn);
  resetBtn.click();
  assert.equal(storage.map.get('hzz:quotes-v1'), '{broken');
  assert.equal(sb.eval('blocked.has("quotes-v1")'), true);
  assert.ok(panel.querySelector('[data-action="confirm-reset"]'));

  // Cancel disarms without deleting
  panel.querySelector('[data-action="cancel-reset"]').click();
  assert.equal(storage.map.get('hzz:quotes-v1'), '{broken');
  assert.equal(panel.querySelector('[data-action="confirm-reset"]'), null);

  // Re-arm and confirm deletes ONLY hzz:quotes-v1 and unlocks writes immediately
  panel.querySelector('[data-action="reset"]').click();
  panel.querySelector('[data-action="confirm-reset"]').click();

  assert.equal(storage.map.has('hzz:quotes-v1'), false);
  assert.equal(storage.map.get('hzz:group-v1'), JSON.stringify({ people: ['甲'], items: [] }), 'other healthy keys stay intact');
  assert.equal(sb.eval('blocked.has("quotes-v1")'), false);
  assert.equal(panel.hidden, true);
  assert.equal(sb.eval('save("quotes-v1", [{ id: "fresh" }])'), true);
  assert.equal(storage.map.get('hzz:quotes-v1'), JSON.stringify([{ id: 'fresh' }]));
});

test('two-step guarded reset aborts deletion if raw value changed in another tab before confirm click', () => {
  const storage = makeMockStorage({ 'hzz:quotes-v1': '{old-broken' });
  const sb = createToolsSandbox({ storage });

  sb.eval('read("quotes-v1", [])');
  const panel = sb.el('storageRecovery');
  panel.querySelector('[data-action="reset"]').click();

  // Simulate another tab repairing the key before user clicks confirm
  const repaired = JSON.stringify([{ id: 'repaired-in-tab-2' }]);
  storage.map.set('hzz:quotes-v1', repaired);

  panel.querySelector('[data-action="confirm-reset"]').click();
  assert.equal(storage.calls.remove.length, 0, 'must abort removeItem when raw value changed');
  assert.equal(storage.map.get('hzz:quotes-v1'), repaired, 'newer valid data must not be clobbered');
  assert.equal(sb.eval('blocked.has("quotes-v1")'), false, 'valid external value unlocks key');
  assert.equal(panel.hidden, true);
  assert.match(sb.el('storageStatus').textContent, /已取消重置/);
});

test('cross-tab storage listener unlocks default keys, vendor-prefixed keys, and localStorage.clear() (key === null)', () => {
  // 1. Default unprefixed hzz:<key>
  const s1 = makeMockStorage({ 'hzz:quotes-v1': '{bad', 'hzz:pins': '{bad-pins' });
  const sb1 = createToolsSandbox({ storage: s1 });
  sb1.eval('read("quotes-v1", [])');
  assert.equal(sb1.eval('blocked.has("quotes-v1")'), true);
  assert.equal(sb1.eval('blocked.has("pins")'), true);

  const validQuotes = JSON.stringify([{ id: 'ok' }]);
  s1.map.set('hzz:quotes-v1', validQuotes);
  sb1.windowObj.dispatchEvent({ type: 'storage', key: 'hzz:quotes-v1', newValue: validQuotes });
  assert.equal(sb1.eval('blocked.has("quotes-v1")'), false);
  assert.equal(sb1.eval('blocked.has("pins")'), true, 'unrelated locked key stays locked');

  // 2. e.key === null (localStorage.clear())
  s1.map.clear();
  sb1.windowObj.dispatchEvent({ type: 'storage', key: null, newValue: null });
  assert.equal(sb1.eval('blocked.has("pins")'), false);
  assert.equal(sb1.el('storageRecovery').hidden, true);

  // 3. Vendor-prefixed hzz-delivery:<namespace>:hzz:<key>
  const s2 = makeMockStorage({ 'hzz-delivery:acme:hzz:quotes-v1': '{bad-ns' });
  const sb2 = createToolsSandbox({ storage: s2, profile: { namespace: 'acme' } });
  sb2.eval('read("quotes-v1", [])');
  assert.equal(sb2.eval('blocked.has("quotes-v1")'), true);

  // Unprefixed or other-namespace event must NOT unlock acme key
  sb2.windowObj.dispatchEvent({ type: 'storage', key: 'hzz:quotes-v1', newValue: '[]' });
  sb2.windowObj.dispatchEvent({ type: 'storage', key: 'hzz-delivery:other:hzz:quotes-v1', newValue: '[]' });
  assert.equal(sb2.eval('blocked.has("quotes-v1")'), true);

  // Matching namespace event unlocks it
  s2.map.set('hzz-delivery:acme:hzz:quotes-v1', '[]');
  sb2.windowObj.dispatchEvent({ type: 'storage', key: 'hzz-delivery:acme:hzz:quotes-v1', newValue: '[]' });
  assert.equal(sb2.eval('blocked.has("quotes-v1")'), false);
  assert.equal(sb2.el('storageRecovery').hidden, true);
});

test('#clearData preserves full-suite reset behavior when confirmed and aborts when cancelled', () => {
  const storage = makeMockStorage({
    'hzz:pins': '[2]',
    'hzz:recent': '[2,4]',
    'hzz:quotes-v1': '{bad',
    'hzz:group-v1': JSON.stringify({ people: ['甲'], items: [] }),
  });
  const sb = createToolsSandbox({ storage, confirmResult: false });

  sb.el('clearData').click();
  assert.equal(sb.confirmCalls, 1);
  assert.equal(sb.reloadCount, 0);
  assert.equal(storage.map.has('hzz:quotes-v1'), true);
  assert.equal(storage.map.has('hzz:group-v1'), true);

  sb.setConfirmResult(true);
  sb.el('clearData').click();
  assert.equal(sb.confirmCalls, 2);
  assert.equal(sb.reloadCount, 1);
  assert.equal(storage.map.size, 0, 'all registered keys should be removed on full reset');
});

test('single-tool assemble() package includes #storageRecovery and supports recovery & vendor-prefixed cross-tab unlock', () => {
  const files = assemble({
    brand: '测试交付',
    accent: '#113d39',
    namespace: 'single-trip',
    products: [{ id: 'tools', toolIds: [4] }],
  });
  const html = files.get('tools.html');
  assert.ok(html.includes('id="storageRecovery"'), 'assembled single-tool HTML must contain #storageRecovery');

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.ok(scripts.length >= 5, 'assembled single-tool HTML should inline runtime, catalog, app, tool chunk, and boot');
  for (const [idx, code] of scripts.entries()) {
    assert.doesNotThrow(() => new vm.Script(code, { filename: `assembled-tool-4-${idx}.js` }));
  }
  // Execute assembled runtime (+HZZ_PROFILE), single-tool catalog, and app.js, then mount a lightweight tool-4 reader
  const storage = makeMockStorage({ 'hzz-delivery:single-trip:hzz:group-v1': '{corrupt-single' });
  const sb = createToolsSandbox({
    storage,
    customScripts: scripts.slice(0, 3),
    autoBoot: false,
  });
  sb.eval('register(4, () => { read("group-v1", null); }); boot();');

  assert.equal(sb.eval('keyTitle("group-v1")'), '多人旅行分账');
  assert.equal(sb.eval('blocked.has("group-v1")'), true);
  const panel = sb.el('storageRecovery');
  assert.equal(panel.hidden, false);
  assert.equal(panel.querySelector('.recovery-row').querySelector('strong').textContent, '多人旅行分账');

  // Export works
  panel.querySelector('[data-action="export"]').click();
  assert.equal(sb.downloads.length, 1);
  assert.equal(sb.downloads[0].blob.text, '{corrupt-single');

  // Cross-tab unlock with namespace prefix works
  storage.map.set('hzz-delivery:single-trip:hzz:group-v1', '{"people":["甲"],"items":[]}');
  sb.windowObj.dispatchEvent({
    type: 'storage',
    key: 'hzz-delivery:single-trip:hzz:group-v1',
    newValue: '{"people":["甲"],"items":[]}',
  });
  assert.equal(sb.eval('blocked.has("group-v1")'), false);
  assert.equal(panel.hidden, true);
});

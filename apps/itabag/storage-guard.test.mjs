import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function loadGuardAndRuntime() {
  const runtimeSrc = readFileSync(new URL('../../shared/runtime.js', import.meta.url), 'utf8');
  const appSrc = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const start = appSrc.indexOf('/* @itabag-storage-guard:start */');
  const end = appSrc.indexOf('/* @itabag-storage-guard:end */');
  assert.ok(start >= 0 && end > start, 'apps/itabag/app.js must contain storage guard markers');

  const sandbox = {
    Blob,
    DOMException,
    SyntaxError,
    Error,
    Object,
    Array,
    Set,
    Map,
    String,
    Number,
    Date,
    Math,
    JSON,
    TextEncoder,
    Uint8Array,
    Uint32Array,
    Int32Array,
    DataView,
    ArrayBuffer,
    console,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(runtimeSrc, sandbox, {filename: 'shared/runtime.js'});
  const guardSrc = appSrc.slice(start, end) + '\n;({classifyStorageError, createStorageGuard});';
  const exports = vm.runInNewContext(guardSrc, sandbox, {filename: 'apps/itabag/app.js#storage-guard'});
  return {
    HZZ: sandbox.HZZ,
    classifyStorageError: exports.classifyStorageError,
    createStorageGuard: exports.createStorageGuard,
  };
}

function makeDriver(initial = {}, hooks = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    mode: 'local',
    label: '本机',
    getItem(k) {
      if (hooks.getItem) return hooks.getItem(k, map);
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      if (hooks.setItem) return hooks.setItem(k, v, map);
      map.set(k, String(v));
    },
    removeItem(k) {
      if (hooks.removeItem) return hooks.removeItem(k, map);
      map.delete(k);
    },
  };
}

const {HZZ, classifyStorageError, createStorageGuard} = loadGuardAndRuntime();
const DESIGNS_KEY = 'huazizai:bag:designs:v1';
const SHOPPING_KEY = 'huazizai:bag:shopping:v1';

const simpleValid = row => typeof row.name === 'string' && row.name.length <= 24;

test('classifyStorageError distinguishes quota, corrupt, restricted, and other errors cleanly', () => {
  // Quota must be checked BEFORE restricted even when error is a DOMException
  const domQuota = new DOMException('Setting the value exceeded the quota.', 'QuotaExceededError');
  const q1 = classifyStorageError(domQuota);
  assert.equal(q1.kind, 'quota');
  assert.match(q1.message, /空间不足/);

  const ffQuota = Object.assign(new Error('Persistent storage maximum size reached'), {name: 'NS_ERROR_DOM_QUOTA_REACHED', code: 1014});
  assert.equal(classifyStorageError(ffQuota).kind, 'quota');

  const legacyQuota = Object.assign(new Error(''), {code: 22});
  assert.equal(classifyStorageError(legacyQuota).kind, 'quota');

  // Corrupt: SyntaxError and HZZ.recordStore validation error
  const syntaxErr = new SyntaxError('Unexpected token } in JSON');
  const c1 = classifyStorageError(syntaxErr);
  assert.equal(c1.kind, 'corrupt');
  assert.match(c1.message, /已损坏/);
  assert.doesNotMatch(c1.message, /空间不足/);

  const schemaErr = new Error('收藏记录异常，未覆盖已有内容。');
  assert.equal(classifyStorageError(schemaErr).kind, 'corrupt');

  // Restricted / unavailable
  const secErr = new DOMException('Access is denied for this document.', 'SecurityError');
  const r1 = classifyStorageError(secErr);
  assert.equal(r1.kind, 'restricted');
  assert.match(r1.message, /限制了本机存储/);
  assert.doesNotMatch(r1.message, /空间不足/);

  const unavailErr = new Error('itabag.designs 存储配置不可用');
  assert.equal(classifyStorageError(unavailErr).kind, 'restricted');

  // Business logic error
  const capErr = new Error('已存满 6 份，先删除不需要的记录，再保存。');
  const o1 = classifyStorageError(capErr);
  assert.equal(o1.kind, 'other');
  assert.equal(o1.message, capErr.message);
});

test('corrupt JSON and invalid schema preserve raw value and lock destructive writes per key', () => {
  const corruptRaw = '{broken-json';
  const driver = makeDriver({
    [DESIGNS_KEY]: corruptRaw,
    [SHOPPING_KEY]: JSON.stringify([]),
  });
  const designsStore = HZZ.recordStore(driver, DESIGNS_KEY, 6, simpleValid);
  const shoppingStore = HZZ.recordStore(driver, SHOPPING_KEY, 12, simpleValid);
  const designsGuard = createStorageGuard(driver, designsStore, DESIGNS_KEY);
  const shoppingGuard = createStorageGuard(driver, shoppingStore, SHOPPING_KEY);

  // Designs key is corrupt
  const dState = designsGuard.inspect();
  assert.equal(dState.status, 'corrupt');
  assert.equal(dState.reason, 'syntax');
  assert.equal(dState.raw, corruptRaw);
  assert.equal(driver.map.get(DESIGNS_KEY), corruptRaw);

  // Writes & removes to corrupt key are locked and never overwrite raw string
  const saveAttempt = designsGuard.save({name: '新痛包'});
  assert.equal(saveAttempt.ok, false);
  assert.equal(saveAttempt.kind, 'corrupt');
  assert.equal(driver.map.get(DESIGNS_KEY), corruptRaw);

  const removeAttempt = designsGuard.remove({id: 'x', time: 1, name: 'old'});
  assert.equal(removeAttempt.ok, false);
  assert.equal(driver.map.get(DESIGNS_KEY), corruptRaw);

  // Per-key isolation: shopping key remains completely healthy & writable
  assert.equal(shoppingGuard.inspect().status, 'ready');
  const shopSave = shoppingGuard.save({name: '春展清单'});
  assert.equal(shopSave.ok, true);
  assert.equal(shoppingGuard.inspect().rows.length, 1);
  assert.equal(driver.map.get(DESIGNS_KEY), corruptRaw);

  // Invalid schema (non-array or bad record) is also classified as corrupt
  driver.map.set(SHOPPING_KEY, '{"not":"an-array"}');
  const sCorrupt = shoppingGuard.inspect();
  assert.equal(sCorrupt.status, 'corrupt');
  assert.equal(sCorrupt.reason, 'schema');
  assert.equal(sCorrupt.raw, '{"not":"an-array"}');
  assert.equal(shoppingGuard.save({name: 'blocked'}).ok, false);
  assert.equal(driver.map.get(SHOPPING_KEY), '{"not":"an-array"}');
});

test('exportRaw downloads exact raw string without modifying storage', async () => {
  const raw = '[{"id":123,"bad":true';
  const driver = makeDriver({[DESIGNS_KEY]: raw});
  const store = HZZ.recordStore(driver, DESIGNS_KEY, 6, simpleValid);
  const guard = createStorageGuard(driver, store, DESIGNS_KEY);

  assert.equal(guard.inspect().status, 'corrupt');

  let downloadedBlob = null;
  let downloadedName = null;
  const res = guard.exportRaw((blob, name) => {
    downloadedBlob = blob;
    downloadedName = name;
  }, 'itabag-designs-corrupt-raw.txt');

  assert.equal(res.ok, true);
  assert.equal(downloadedName, 'itabag-designs-corrupt-raw.txt');
  assert.ok(downloadedBlob instanceof Blob);
  assert.equal(await downloadedBlob.text(), raw);
  assert.equal(driver.map.get(DESIGNS_KEY), raw);
});

test('reset clears ONLY the single corrupt key and immediately re-enables saving', () => {
  const rawDesigns = '{corrupt-designs';
  const rawShopping = '{corrupt-shopping';
  const driver = makeDriver({
    [DESIGNS_KEY]: rawDesigns,
    [SHOPPING_KEY]: rawShopping,
  });
  const designsGuard = createStorageGuard(driver, HZZ.recordStore(driver, DESIGNS_KEY, 6, simpleValid), DESIGNS_KEY);
  const shoppingGuard = createStorageGuard(driver, HZZ.recordStore(driver, SHOPPING_KEY, 12, simpleValid), SHOPPING_KEY);

  assert.equal(designsGuard.inspect().status, 'corrupt');
  assert.equal(shoppingGuard.inspect().status, 'corrupt');

  const resetRes = designsGuard.reset(rawDesigns);
  assert.equal(resetRes.ok, true);
  assert.equal(resetRes.state.status, 'ready');
  assert.equal(driver.map.has(DESIGNS_KEY), false);

  // Shopping key must remain completely untouched
  assert.equal(driver.map.get(SHOPPING_KEY), rawShopping);
  assert.equal(shoppingGuard.inspect().status, 'corrupt');

  // Saving to designs key works immediately after reset
  const saveRes = designsGuard.save({name: '恢复后的痛包'});
  assert.equal(saveRes.ok, true);
  assert.equal(designsGuard.inspect().rows.length, 1);
  assert.equal(designsGuard.inspect().rows[0].name, '恢复后的痛包');
});

test('cross-tab overwrite protection aborts stale reset when another tab recovers, modifies, or clears key', () => {
  // Case 1: another tab restores valid data before reset
  const initialCorrupt = '{corrupt-v1';
  const driver1 = makeDriver({[DESIGNS_KEY]: initialCorrupt});
  const guard1 = createStorageGuard(driver1, HZZ.recordStore(driver1, DESIGNS_KEY, 6, simpleValid), DESIGNS_KEY);
  assert.equal(guard1.inspect().status, 'corrupt');

  const recoveredPayload = JSON.stringify([{id: 'tab2-1', time: 1700000000000, name: '另一标签页作品'}]);
  driver1.map.set(DESIGNS_KEY, recoveredPayload);

  const aborted1 = guard1.reset(initialCorrupt);
  assert.equal(aborted1.ok, false);
  assert.equal(aborted1.aborted, true);
  assert.equal(aborted1.state.status, 'ready');
  assert.equal(driver1.map.get(DESIGNS_KEY), recoveredPayload);

  // Case 2: another tab changes raw string to a different corrupt string
  const driver2 = makeDriver({[DESIGNS_KEY]: initialCorrupt});
  const guard2 = createStorageGuard(driver2, HZZ.recordStore(driver2, DESIGNS_KEY, 6, simpleValid), DESIGNS_KEY);
  assert.equal(guard2.inspect().status, 'corrupt');

  driver2.map.set(DESIGNS_KEY, '{corrupt-v2-from-other-tab');
  const aborted2 = guard2.reset(initialCorrupt);
  assert.equal(aborted2.ok, false);
  assert.equal(aborted2.aborted, true);
  assert.equal(aborted2.state.status, 'corrupt');
  assert.equal(aborted2.state.raw, '{corrupt-v2-from-other-tab');
  assert.equal(driver2.map.get(DESIGNS_KEY), '{corrupt-v2-from-other-tab');

  // Case 3: another tab already cleared the key
  const driver3 = makeDriver({[DESIGNS_KEY]: initialCorrupt});
  const guard3 = createStorageGuard(driver3, HZZ.recordStore(driver3, DESIGNS_KEY, 6, simpleValid), DESIGNS_KEY);
  assert.equal(guard3.inspect().status, 'corrupt');

  driver3.map.delete(DESIGNS_KEY);
  const aborted3 = guard3.reset(initialCorrupt);
  assert.equal(aborted3.ok, false);
  assert.equal(aborted3.aborted, true);
  assert.equal(aborted3.reason, 'already_cleared');
  assert.equal(aborted3.state.status, 'ready');
});

test('quota error during save returns unavailable/quota and does NOT enter corrupt state', () => {
  const driver = makeDriver({}, {
    setItem() {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    },
  });
  const guard = createStorageGuard(driver, HZZ.recordStore(driver, DESIGNS_KEY, 6, simpleValid), DESIGNS_KEY);
  assert.equal(guard.inspect().status, 'ready');

  const res = guard.save({name: '大作品'});
  assert.equal(res.ok, false);
  assert.equal(res.kind, 'quota');
  assert.equal(res.state.status, 'unavailable');
  assert.equal(res.state.reason, 'quota');
  assert.match(res.message, /空间不足/);
  // Inspecting again is still ready, never corrupt
  assert.equal(guard.inspect().status, 'ready');
});

test('restricted storage on getItem returns unavailable/restricted without corrupt state', () => {
  const driver = makeDriver({}, {
    getItem() {
      throw new DOMException('SecurityError', 'SecurityError');
    },
  });
  const guard = createStorageGuard(driver, HZZ.recordStore(driver, DESIGNS_KEY, 6, simpleValid), DESIGNS_KEY);
  const st = guard.inspect();
  assert.equal(st.status, 'unavailable');
  assert.equal(st.reason, 'restricted');
  assert.match(st.message, /限制了本机存储/);
});

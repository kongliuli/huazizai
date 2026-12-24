import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const htmlPath = path.resolve(import.meta.dirname, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

function createStorageGuard(initialEntries = {}) {
  const store = new Map(Object.entries(initialEntries));
  const blocked = new Set();
  return {
    store,
    blocked,
    guard: {
      isBlocked(key) {
        return blocked.has(key);
      },
      readRaw(key, fallback = null) {
        return store.has(key) ? store.get(key) : fallback;
      },
      writeRaw(key, value) {
        if (blocked.has(key)) return false;
        store.set(key, String(value));
        return true;
      },
      removeKey(key) {
        store.delete(key);
      },
      readJson(key, fallback, validator) {
        if (!store.has(key)) return fallback;
        try {
          const parsed = JSON.parse(store.get(key));
          if (validator && !validator(parsed)) return fallback;
          return parsed;
        } catch {
          return fallback;
        }
      },
    },
  };
}

function loadPairBackupRuntime({ initialStorage = {}, cryptoImpl = webcrypto } = {}) {
  const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(match, 'apps/pair/index.html must contain the inline module script');
  let moduleSrc = match[1];
  const mountMarker = '(0,ge.createRoot)(document.getElementById(`root`)).render((0,j.jsx)(br,{}));';
  assert.ok(moduleSrc.endsWith(mountMarker), 'expected React mount tail at end of module script');
  // Strip React mount and export internal postcard/quick constructors for synthetic test fixtures
  moduleSrc =
    moduleSrc.slice(0, -mountMarker.length) +
    ';globalThis.__pairTestHelpers=Object.freeze({createHostPostcard:He,createGuestPostcard:Ue,openPostcard:We,createQuickRoom:rt,sealQuickCode:ot});';

  const { store, blocked, guard } = createStorageGuard(initialStorage);
  const windowObj = {
    __pairStorageGuard: guard,
    location: { hash: '', protocol: 'https:', hostname: 'example.test', reload() {} },
    document: {
      documentElement: { setAttribute() {}, getAttribute() { return null; } },
      createElement() {
        return { relList: { supports() { return false; } }, setAttribute() {}, style: {} };
      },
      querySelectorAll() { return []; },
      getElementsByTagName() { return []; },
      addEventListener() {},
      removeEventListener() {},
      head: { appendChild() {} },
    },
    addEventListener() {},
    removeEventListener() {},
    matchMedia() {
      return { matches: false, addEventListener() {}, removeEventListener() {} };
    },
  };

  const sandbox = {
    window: windowObj,
    self: windowObj,
    document: windowObj.document,
    location: windowObj.location,
    navigator: { userAgent: 'node-test' },
    TextEncoder,
    TextDecoder,
    Uint8Array,
    ArrayBuffer,
    DataView,
    atob,
    btoa,
    URL,
    Blob,
    Set,
    Map,
    Date,
    Math,
    JSON,
    RegExp,
    Error,
    SyntaxError,
    TypeError,
    DOMException: globalThis.DOMException,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Promise,
    console,
    MutationObserver: class { observe() {} disconnect() {} },
    setTimeout,
    clearTimeout,
    queueMicrotask,
  };
  sandbox.globalThis = sandbox;
  if (cryptoImpl !== undefined) {
    sandbox.crypto = cryptoImpl;
  }

  vm.runInNewContext(moduleSrc, sandbox, { filename: 'apps/pair/index.html#module' });
  assert.ok(sandbox.__pairBackupApi, 'expected __pairBackupApi to be exposed');

  return {
    api: sandbox.__pairBackupApi,
    helpers: sandbox.__pairTestHelpers,
    store,
    blocked,
    setCrypto(nextCrypto) {
      sandbox.crypto = nextCrypto;
    },
  };
}

function makeSyntheticNonCryptoStorage() {
  return {
    sizhu_resonance_theme_v1: 'paper',
    'resonance-sounds-v1': 'on',
    'resonance-note-paper': 'linen',
    'resonance-note-sticker': '✦',
    'resonance-practice-pin-v1': 'synthetic-pin-note',
    'resonance-current-scene-v1': JSON.stringify({
      question: '合成示例问题：今天最想留住的一件小事？',
      answer: '晚风里走十分钟',
      options: ['晚风里走十分钟', '喝一杯温水'],
      sticker: '✦',
      kind: 'daily',
    }),
    'resonance-four-week-notes-v1': JSON.stringify([
      {
        id: 'note-synth-1',
        title: '第一周合成观察',
        choice: '慢半拍回应',
        action: '睡前写两行',
        at: '2026-01-10',
        memo: '纯合成测试记录',
        done: true,
        sticker: '✦',
      },
    ]),
    'resonance-pair-mementos-v1': JSON.stringify([
      {
        id: 'memento-synth-1',
        at: '2026-01-12',
        same: 2,
        entries: [
          { question: '合成晚饭题一', options: ['热汤面', '盖浇饭'], first: 0, second: 0 },
          { question: '合成晚饭题二', options: ['散步', '看片'], first: 1, second: 1 },
        ],
      },
    ]),
  };
}

test('static security invariants: preserves native PBKDF2-SHA256-600000 / AES-GCM-256 and avoids custom crypto', () => {
  assert.match(html, /PBKDF2-SHA256-600000\/AES-GCM-256/);
  assert.match(html, /iterations:6e5,hash:`SHA-256`/);
  assert.match(html, /name:`AES-GCM`,length:256/);
  assert.match(html, /__pairHasWebCrypto/);
  assert.match(html, /__pairRequireWebCrypto/);
  // Ensure no homemade crypto libraries were added
  assert.doesNotMatch(html, /crypto-js|sjcl|forge\.cipher|aesjs/i);
});

test('Web Crypto available: encrypted backup round-trips PBKDF2/AES-GCM with pending postcards & quick rooms', async () => {
  const runtime = loadPairBackupRuntime({
    initialStorage: makeSyntheticNonCryptoStorage(),
    cryptoImpl: webcrypto,
  });
  assert.equal(runtime.api.hasWebCrypto(), true);

  // Create synthetic pending host postcard + completed postcard + quick room using real Web Crypto
  const pendingHost = await runtime.helpers.createHostPostcard(0, [0, 1, 2, 1, 0]);
  const completedHostInit = await runtime.helpers.createHostPostcard(1, [2, 2, 1, 0, 1]);
  const guestReply = await runtime.helpers.createGuestPostcard(completedHostInit.invitation, [2, 1, 1, 0, 1]);
  const completedHost = await runtime.helpers.openPostcard(guestReply.reply, [completedHostInit]);

  const quickRoom = await runtime.helpers.createQuickRoom(0);
  const quickCode = await runtime.helpers.sealQuickCode({ room: quickRoom, role: 0 }, [1, 0, 2, 1, 2]);
  const quickRecord = {
    room: quickRoom,
    role: 0,
    created: 1735689600000,
    mine: [1, 0, 2, 1, 2],
    code: quickCode,
    other: [1, 1, 2, 1, 2],
    time: 1735689700000,
  };

  runtime.store.set('resonance:postcards:v1', JSON.stringify([pendingHost, completedHost]));
  runtime.store.set('resonance:quick:v1', JSON.stringify([quickRecord]));

  const passphrase = 'synthetic-test-passphrase-2026!';
  const encryptedRaw = await runtime.api.exportBackup(passphrase);
  const encryptedJson = JSON.parse(encryptedRaw);

  assert.equal(encryptedJson.format, 'sishi-backup');
  assert.equal(encryptedJson.version, 1);
  assert.equal(encryptedJson.app, 'resonance');
  assert.equal(encryptedJson.sealed.method, 'PBKDF2-SHA256-600000/AES-GCM-256');
  assert.equal('data' in encryptedJson, false, 'encrypted backup must not leak plaintext data field');

  // Decrypt & restore into a fresh device
  const target = loadPairBackupRuntime({ initialStorage: {}, cryptoImpl: webcrypto });
  const parsed = await target.api.parseBackup(encryptedRaw, passphrase);
  const before = target.api.readLocal();
  const plan = target.api.planMerge(before, parsed, false);
  target.api.applyMerge(before, plan);

  const restoredPostcards = JSON.parse(target.store.get('resonance:postcards:v1'));
  assert.equal(restoredPostcards.length, 2, 'both pending and completed postcards must round-trip');
  assert.equal(restoredPostcards[0].privateKey, pendingHost.privateKey);
  assert.deepEqual(restoredPostcards[1].other, completedHost.other);
  assert.equal(target.store.get('sizhu_resonance_theme_v1'), 'paper');

  // Wrong password must fail without modifying target storage
  const beforeWrongPass = new Map(target.store);
  await assert.rejects(
    () => target.api.parseBackup(encryptedRaw, 'wrong-passphrase-99999'),
    /密码不对或文件损坏/
  );
  assert.deepEqual([...target.store.entries()], [...beforeWrongPass.entries()]);

  // Plaintext export with Web Crypto available filters out pending postcard while keeping completed items
  const plaintextRaw = await runtime.api.exportBackup('');
  const plaintextJson = JSON.parse(plaintextRaw);
  assert.equal('sealed' in plaintextJson, false);
  const exportedPostcards = JSON.parse(plaintextJson.data['resonance:postcards:v1']);
  assert.equal(exportedPostcards.length, 1);
  assert.equal(exportedPostcards[0].id, completedHost.id);
  assert.equal('privateKey' in exportedPostcards[0], false);
});

test('Web Crypto unavailable: encrypted export refuses to downgrade and leaves local data untouched', async () => {
  const initial = makeSyntheticNonCryptoStorage();
  const runtime = loadPairBackupRuntime({
    initialStorage: initial,
    cryptoImpl: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) }, // subtle missing
  });
  assert.equal(runtime.api.hasWebCrypto(), false);

  const snapshotBefore = [...runtime.store.entries()];
  await assert.rejects(
    () => runtime.api.exportBackup('synthetic-passphrase-12345'),
    /Web Crypto（crypto\.subtle）.*HTTPS.*localhost/
  );
  assert.deepEqual([...runtime.store.entries()], snapshotBefore);

  // Also works safely when globalThis.crypto is completely undefined
  runtime.setCrypto(undefined);
  assert.equal(runtime.api.hasWebCrypto(), false);
  await assert.rejects(
    () => runtime.api.exportBackup('synthetic-passphrase-12345'),
    /Web Crypto（crypto\.subtle）.*HTTPS.*localhost/
  );
});

test('Web Crypto unavailable: encrypted import validates structure first, then reports missing Web Crypto (not wrong password)', async () => {
  // First create a real encrypted backup while Web Crypto is available
  const creator = loadPairBackupRuntime({
    initialStorage: makeSyntheticNonCryptoStorage(),
    cryptoImpl: webcrypto,
  });
  const encryptedRaw = await creator.api.exportBackup('synthetic-passphrase-12345');

  // Now attempt to parse in an environment without crypto.subtle
  const restricted = loadPairBackupRuntime({
    initialStorage: { sizhu_resonance_theme_v1: 'cyber' },
    cryptoImpl: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) },
  });
  const snapshotBefore = [...restricted.store.entries()];

  await assert.rejects(
    () => restricted.api.parseBackup(encryptedRaw, 'synthetic-passphrase-12345'),
    (err) => {
      assert.match(err.message, /Web Crypto（crypto\.subtle）/);
      assert.match(err.message, /HTTPS/);
      assert.match(err.message, /localhost/);
      assert.doesNotMatch(err.message, /密码不对/);
      return true;
    }
  );
  assert.deepEqual([...restricted.store.entries()], snapshotBefore);

  // Structural validation must STILL reject malformed encrypted envelopes even without Web Crypto
  const malformedSealed = JSON.parse(encryptedRaw);
  malformedSealed.sealed.method = 'PLAIN-DOWNGRADE';
  await assert.rejects(
    () => restricted.api.parseBackup(JSON.stringify(malformedSealed), 'synthetic-passphrase-12345'),
    /文件格式或记录内容不匹配/
  );
});

test('Web Crypto unavailable: plaintext export & import of non-crypto completed items still work while protecting local pending postcards', async () => {
  // Prepare a device that has BOTH non-crypto records AND a pending postcard + quick room
  const deviceA = loadPairBackupRuntime({
    initialStorage: makeSyntheticNonCryptoStorage(),
    cryptoImpl: webcrypto,
  });
  const pendingPostcard = await deviceA.helpers.createHostPostcard(0, [0, 1, 2, 0, 1]);
  const quickRoom = await deviceA.helpers.createQuickRoom(1);
  const quickCode = await deviceA.helpers.sealQuickCode({ room: quickRoom, role: 0 }, [2, 1, 0, 1, 2]);
  const pendingQuick = {
    room: quickRoom,
    role: 0,
    created: 1735689600000,
    mine: [2, 1, 0, 1, 2],
    code: quickCode,
  };
  const rawPostcards = JSON.stringify([pendingPostcard]);
  const rawQuick = JSON.stringify([pendingQuick]);
  deviceA.store.set('resonance:postcards:v1', rawPostcards);
  deviceA.store.set('resonance:quick:v1', rawQuick);

  // Drop crypto.subtle to simulate non-HTTPS HTTP or restricted WebView
  deviceA.setCrypto({ getRandomValues: webcrypto.getRandomValues.bind(webcrypto) });
  assert.equal(deviceA.api.hasWebCrypto(), false);

  // Plaintext export succeeds for all non-crypto keys and omits crypto-verified keys without mutating localStorage
  const plaintextRaw = await deviceA.api.exportBackup('');
  const plaintextJson = JSON.parse(plaintextRaw);

  assert.equal(plaintextJson.format, 'sishi-backup');
  assert.equal('sealed' in plaintextJson, false);
  assert.equal(plaintextJson.data.sizhu_resonance_theme_v1, 'paper');
  assert.ok(plaintextJson.data['resonance-four-week-notes-v1']);
  assert.ok(plaintextJson.data['resonance-pair-mementos-v1']);
  assert.equal('resonance:postcards:v1' in plaintextJson.data, false);
  assert.equal('resonance:quick:v1' in plaintextJson.data, false);

  // Verify localStorage on deviceA (especially pending postcard & quick room) is 100% untouched
  assert.equal(deviceA.store.get('resonance:postcards:v1'), rawPostcards);
  assert.equal(deviceA.store.get('resonance:quick:v1'), rawQuick);

  // Import that plaintext backup onto deviceB (also lacking crypto.subtle) which ALREADY has its own pending postcard
  const deviceB = loadPairBackupRuntime({
    initialStorage: {
      'resonance:postcards:v1': rawPostcards,
      sizhu_resonance_theme_v1: 'cyber',
    },
    cryptoImpl: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) },
  });

  const parsed = await deviceB.api.parseBackup(plaintextRaw, '');
  const before = deviceB.api.readLocal();
  const plan = deviceB.api.planMerge(before, parsed, false);
  deviceB.api.applyMerge(before, plan);

  // Non-crypto records imported cleanly, conflict kept local theme by default, pending postcard preserved untouched
  assert.equal(deviceB.store.get('resonance:postcards:v1'), rawPostcards);
  assert.equal(deviceB.store.get('sizhu_resonance_theme_v1'), 'cyber');
  assert.equal(
    JSON.parse(deviceB.store.get('resonance-four-week-notes-v1'))[0].id,
    'note-synth-1'
  );
  assert.equal(
    JSON.parse(deviceB.store.get('resonance-pair-mementos-v1'))[0].id,
    'memento-synth-1'
  );
});

test('Web Crypto unavailable: never bypasses cryptographic validation when importing postcards or quick rooms', async () => {
  // Build a valid plaintext backup containing completed postcard + completed quick room while Web Crypto is available
  const creator = loadPairBackupRuntime({
    initialStorage: makeSyntheticNonCryptoStorage(),
    cryptoImpl: webcrypto,
  });
  const hostInit = await creator.helpers.createHostPostcard(0, [0, 1, 2, 1, 0]);
  const guestReply = await creator.helpers.createGuestPostcard(hostInit.invitation, [0, 0, 2, 1, 0]);
  const completedPostcard = await creator.helpers.openPostcard(guestReply.reply, [hostInit]);

  const quickRoom = await creator.helpers.createQuickRoom(0);
  const quickCode = await creator.helpers.sealQuickCode({ room: quickRoom, role: 0 }, [0, 1, 2, 1, 0]);
  const completedQuick = {
    room: quickRoom,
    role: 0,
    created: 1735689600000,
    mine: [0, 1, 2, 1, 0],
    code: quickCode,
    other: [0, 0, 2, 1, 0],
    time: 1735689700000,
  };

  creator.store.set('resonance:postcards:v1', JSON.stringify([completedPostcard]));
  const postcardBackupRaw = await creator.api.exportBackup('');
  creator.store.delete('resonance:postcards:v1');
  creator.store.set('resonance:quick:v1', JSON.stringify([completedQuick]));
  const quickBackupRaw = await creator.api.exportBackup('');

  // In an environment without crypto.subtle, importing either must NOT bypass crypto verification
  const restricted = loadPairBackupRuntime({
    initialStorage: {},
    cryptoImpl: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) },
  });

  await assert.rejects(
    () => restricted.api.parseBackup(postcardBackupRaw, ''),
    /Web Crypto（crypto\.subtle）.*两地来信/
  );
  await assert.rejects(
    () => restricted.api.parseBackup(quickBackupRaw, ''),
    /Web Crypto（crypto\.subtle）.*一起揭晓/
  );
  assert.equal(restricted.store.size, 0, 'nothing should be written on rejected import');

  // Structural validation still catches malformed postcard before Web Crypto check
  const badPostcardBackup = JSON.parse(postcardBackupRaw);
  const badArr = JSON.parse(badPostcardBackup.data['resonance:postcards:v1']);
  badArr[0].privateKey = 'leaked-private-key-in-completed-record';
  badPostcardBackup.data['resonance:postcards:v1'] = JSON.stringify(badArr);
  await assert.rejects(
    () => restricted.api.parseBackup(JSON.stringify(badPostcardBackup), ''),
    /文件格式或记录内容不匹配/
  );
});

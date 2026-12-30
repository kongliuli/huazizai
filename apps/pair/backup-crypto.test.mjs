import assert from 'node:assert/strict';
import crypto, { webcrypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const backupCryptoPath = path.resolve(import.meta.dirname, 'backup-crypto.js');
const backupCryptoSrc = fs.readFileSync(backupCryptoPath, 'utf8');
const htmlPath = path.resolve(import.meta.dirname, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

function loadBackupCrypto({ cryptoImpl } = {}) {
  const sandbox = {
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Int32Array,
    Uint32Array,
    ArrayBuffer,
    DataView,
    Promise,
    Error,
    TypeError,
    RangeError,
    Math,
    Object,
    setTimeout,
    clearTimeout,
    queueMicrotask,
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  if (cryptoImpl !== undefined) sandbox.crypto = cryptoImpl;
  vm.runInNewContext(backupCryptoSrc, sandbox, { filename: 'apps/pair/backup-crypto.js' });
  assert.ok(sandbox.__pairBackupCrypto, 'expected __pairBackupCrypto to be exposed');
  return sandbox.__pairBackupCrypto;
}

function createStorageGuard(initialEntries = {}) {
  const store = new Map(Object.entries(initialEntries));
  const blocked = new Set();
  return {
    store,
    blocked,
    guard: {
      isBlocked(key) { return blocked.has(key); },
      readRaw(key, fallback = null) { return store.has(key) ? store.get(key) : fallback; },
      writeRaw(key, value) {
        if (blocked.has(key)) return false;
        store.set(key, String(value));
        return true;
      },
      removeKey(key) { store.delete(key); },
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

function loadPairRuntimeWithFallback({ initialStorage = {}, cryptoImpl = webcrypto } = {}) {
  assert.match(
    html,
    /<script\s+src="\.\/backup-crypto\.js"><\/script>\s*<script\s+type="module">/,
    'apps/pair/index.html must load ./backup-crypto.js before the main module script'
  );
  const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(match, 'apps/pair/index.html must contain the inline module script');
  const mountMarker = '(0,ge.createRoot)(document.getElementById(`root`)).render((0,j.jsx)(br,{}));';
  assert.ok(match[1].endsWith(mountMarker), 'expected React mount tail at end of module script');
  const moduleSrc =
    match[1].slice(0, -mountMarker.length) +
    ';globalThis.__pairTestHelpers=Object.freeze({createHostPostcard:He,createGuestPostcard:Ue,openPostcard:We,createQuickRoom:rt,sealQuickCode:ot,openQuickCode:st,checkQuickRoom:nt});';

  const { store, blocked, guard } = createStorageGuard(initialStorage);
  const windowObj = {
    __pairStorageGuard: guard,
    location: { hash: '', protocol: 'http:', hostname: '192.168.1.42', reload() {} },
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
    Int32Array,
    Uint32Array,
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
    RangeError,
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
  if (cryptoImpl !== undefined) sandbox.crypto = cryptoImpl;

  // Load backup-crypto.js first (mirrors <script src="./backup-crypto.js"> before module script)
  vm.runInNewContext(backupCryptoSrc, sandbox, { filename: 'apps/pair/backup-crypto.js' });
  vm.runInNewContext(moduleSrc, sandbox, { filename: 'apps/pair/index.html#module' });

  return {
    api: sandbox.__pairBackupApi,
    cryptoFallback: sandbox.__pairBackupCrypto,
    helpers: sandbox.__pairTestHelpers,
    store,
    blocked,
    setCrypto(nextCrypto) {
      sandbox.crypto = nextCrypto;
    },
  };
}

function makeSyntheticBaseStorage() {
  return {
    sizhu_resonance_theme_v1: 'paper',
    'resonance-sounds-v1': 'on',
    'resonance-note-paper': 'linen',
    'resonance-note-sticker': '✦',
    'resonance-practice-pin-v1': 'synthetic-pin',
    'resonance-four-week-notes-v1': JSON.stringify([
      {
        id: 'note-fallback-1',
        title: '纯 JS 兼容测试笔记',
        choice: '慢半拍',
        action: '记两行',
        at: '2026-02-01',
        memo: '合成数据',
        done: true,
        sticker: '✦',
      },
    ]),
  };
}

test('pure-JS SHA-256 and HMAC-SHA256 match Node crypto across empty, short, multi-block, and UTF-8 inputs', () => {
  const api = loadBackupCrypto({ cryptoImpl: undefined });
  const inputs = [
    '',
    'abc',
    'a'.repeat(55),
    'a'.repeat(56),
    'a'.repeat(64),
    'a'.repeat(130),
    '同频一下 · PBKDF2-SHA256-600000/AES-GCM-256',
  ];
  for (const s of inputs) {
    const expectedHash = crypto.createHash('sha256').update(s, 'utf8').digest();
    const actualHash = Buffer.from(api.pure.sha256(s));
    assert.equal(actualHash.toString('hex'), expectedHash.toString('hex'), `SHA-256 mismatch for len=${s.length}`);

    for (const key of ['short-key', 'k'.repeat(64), 'k'.repeat(90)]) {
      const expectedHmac = crypto.createHmac('sha256', key).update(s, 'utf8').digest();
      const actualHmac = Buffer.from(api.pure.hmacSha256(key, s));
      assert.equal(actualHmac.toString('hex'), expectedHmac.toString('hex'), `HMAC mismatch for keyLen=${key.length}`);
    }
  }
});

test('pure-JS PBKDF2-HMAC-SHA256 matches Node crypto.subtle (including 600,000 iterations) and reports async progress', async () => {
  const api = loadBackupCrypto({ cryptoImpl: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) } });
  const pwd = new TextEncoder().encode('synthetic-pbkdf2-passphrase-2026!');
  const salt = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);

  // Verify 600,000 iterations (exact backup KDF parameters)
  const progressValues = [];
  const pureKey = await api.pbkdf2Sha256(pwd, salt, 600000, 32, {
    onProgress: (ratio) => progressValues.push(ratio),
  });
  assert.equal(pureKey.length, 32);
  assert.ok(progressValues.length >= 10, `expected chunked progress callbacks, got ${progressValues.length}`);
  assert.equal(progressValues[0], 0);
  assert.equal(progressValues.at(-1), 1);

  const baseKey = await webcrypto.subtle.importKey('raw', pwd, 'PBKDF2', false, ['deriveBits']);
  const webKey = new Uint8Array(
    await webcrypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, baseKey, 256)
  );
  assert.equal(Buffer.from(pureKey).toString('hex'), Buffer.from(webKey).toString('hex'));

  // Also verify multi-block dkLen (48 bytes) with smaller iteration count
  const pure48 = await api.pure.pbkdf2Sha256(pwd, salt, 1000, 48);
  const web48 = new Uint8Array(
    await webcrypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 1000, hash: 'SHA-256' }, baseKey, 48 * 8)
  );
  assert.equal(Buffer.from(pure48).toString('hex'), Buffer.from(web48).toString('hex'));
});

test('bidirectional AES-GCM cross-compatibility between pure-JS and Node crypto.subtle (256-bit/128-bit keys, 128-bit/96-bit tags)', async () => {
  const api = loadBackupCrypto({ cryptoImpl: undefined });
  const cases = [
    { keyLen: 32, tagLength: 128, aad: 'resonance|1|2026-01-01T00:00:00.000Z', plaintext: '' },
    { keyLen: 32, tagLength: 128, aad: 'resonance|1|2026-01-01T00:00:00.000Z', plaintext: '单块测试' },
    { keyLen: 32, tagLength: 128, aad: 'resonance|1|2026-01-01T00:00:00.000Z', plaintext: '多块中文与ASCII混合数据!'.repeat(30) },
    { keyLen: 16, tagLength: 96, aad: 'sishi/quiz-v1/Q0abcdefghijklmnopqrstuv12345/0', plaintext: 'A' },
    { keyLen: 16, tagLength: 128, aad: '', plaintext: '128-bit key with 128-bit tag & empty AAD' },
  ];

  for (const tc of cases) {
    const key = webcrypto.getRandomValues(new Uint8Array(tc.keyLen));
    const iv = webcrypto.getRandomValues(new Uint8Array(12));
    const aad = new TextEncoder().encode(tc.aad);
    const pt = new TextEncoder().encode(tc.plaintext);
    const webKey = await webcrypto.subtle.importKey(
      'raw',
      key,
      { name: 'AES-GCM', length: tc.keyLen * 8 },
      false,
      ['encrypt', 'decrypt']
    );

    // 1. Pure-JS encrypt -> Web Crypto decrypt
    const pureCt = api.pure.aesGcmEncrypt({ key, iv, plaintext: pt, additionalData: aad, tagLength: tc.tagLength });
    const webDecrypted = new Uint8Array(
      await webcrypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: tc.tagLength }, webKey, pureCt)
    );
    assert.equal(Buffer.from(webDecrypted).toString('hex'), Buffer.from(pt).toString('hex'));

    // 2. Web Crypto encrypt -> Pure-JS decrypt
    const webCt = new Uint8Array(
      await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: tc.tagLength }, webKey, pt)
    );
    assert.equal(Buffer.from(pureCt).toString('hex'), Buffer.from(webCt).toString('hex'));
    const pureDecrypted = api.pure.aesGcmDecrypt({ key, iv, ciphertext: webCt, additionalData: aad, tagLength: tc.tagLength });
    assert.equal(Buffer.from(pureDecrypted).toString('hex'), Buffer.from(pt).toString('hex'));

    // 3. Tampered ciphertext/tag must reject in pure-JS decrypt
    const tampered = new Uint8Array(webCt);
    tampered[tampered.length - 1] ^= 0x01;
    assert.throws(
      () => api.pure.aesGcmDecrypt({ key, iv, ciphertext: tampered, additionalData: aad, tagLength: tc.tagLength }),
      /认证标签校验失败/
    );
  }
});

test('missing crypto.getRandomValues throws a clear error instead of using weak randomness', async () => {
  const api = loadBackupCrypto({ cryptoImpl: {} });
  assert.equal(api.hasRandom(), false);
  assert.throws(() => api.getRandomBytes(16), /crypto\.getRandomValues/);

  const runtime = loadPairRuntimeWithFallback({
    initialStorage: makeSyntheticBaseStorage(),
    cryptoImpl: {}, // neither subtle nor getRandomValues
  });
  await assert.rejects(
    () => runtime.api.exportBackup('synthetic-passphrase-12345'),
    /crypto\.getRandomValues/
  );
});

test('crypto.subtle undefined: plaintext export strips pending postcards & quick rooms before Xt() and round-trips completed items', async () => {
  // Seed realistic pending + completed postcards and quick rooms using real Web Crypto first
  const seeder = loadPairRuntimeWithFallback({
    initialStorage: makeSyntheticBaseStorage(),
    cryptoImpl: webcrypto,
  });
  const pendingHost = await seeder.helpers.createHostPostcard(0, [0, 1, 2, 1, 0]);
  const completedHostInit = await seeder.helpers.createHostPostcard(1, [2, 2, 1, 0, 1]);
  const guestReply = await seeder.helpers.createGuestPostcard(completedHostInit.invitation, [2, 1, 1, 0, 1]);
  const completedHost = await seeder.helpers.openPostcard(guestReply.reply, [completedHostInit]);

  const pendingQuickRoom = await seeder.helpers.createQuickRoom(0);
  const pendingQuickCode = await seeder.helpers.sealQuickCode({ room: pendingQuickRoom, role: 0 }, [0, 1, 1, 2, 0]);
  const pendingQuick = {
    room: pendingQuickRoom,
    role: 0,
    created: 1735689600000,
    mine: [0, 1, 1, 2, 0],
    code: pendingQuickCode,
  };

  const completedQuickRoom = await seeder.helpers.createQuickRoom(2);
  const completedQuickCode = await seeder.helpers.sealQuickCode({ room: completedQuickRoom, role: 1 }, [1, 2, 0, 1, 2]);
  const completedQuick = {
    room: completedQuickRoom,
    role: 1,
    created: 1735689610000,
    mine: [1, 2, 0, 1, 2],
    code: completedQuickCode,
    other: [1, 1, 0, 1, 2],
    time: 1735689700000,
  };

  const rawPostcards = JSON.stringify([pendingHost, completedHost]);
  const rawQuick = JSON.stringify([pendingQuick, completedQuick]);
  seeder.store.set('resonance:postcards:v1', rawPostcards);
  seeder.store.set('resonance:quick:v1', rawQuick);

  // Drop crypto.subtle to simulate non-secure HTTP / restricted WebView
  seeder.setCrypto({ getRandomValues: webcrypto.getRandomValues.bind(webcrypto) });
  assert.equal(seeder.api.hasWebCrypto(), false);

  // Plaintext export must strip pending items and keep completed postcards & quick rooms
  const plaintextRaw = await seeder.api.exportBackup('');
  const plaintextJson = JSON.parse(plaintextRaw);
  assert.equal('sealed' in plaintextJson, false);

  const exportedPostcards = JSON.parse(plaintextJson.data['resonance:postcards:v1']);
  assert.equal(exportedPostcards.length, 1);
  assert.equal(exportedPostcards[0].id, completedHost.id);
  assert.equal('privateKey' in exportedPostcards[0], false);

  const exportedQuick = JSON.parse(plaintextJson.data['resonance:quick:v1']);
  assert.equal(exportedQuick.length, 1);
  assert.equal(exportedQuick[0].room, completedQuick.room);
  assert.deepEqual(exportedQuick[0].other, completedQuick.other);

  // Local pending items on seeder remain 100% untouched
  assert.equal(seeder.store.get('resonance:postcards:v1'), rawPostcards);
  assert.equal(seeder.store.get('resonance:quick:v1'), rawQuick);

  // Import plaintext backup onto another device with crypto.subtle undefined
  const target = loadPairRuntimeWithFallback({
    initialStorage: {},
    cryptoImpl: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) },
  });
  const parsed = await target.api.parseBackup(plaintextRaw, '');
  const before = target.api.readLocal();
  const plan = target.api.planMerge(before, parsed, false);
  target.api.applyMerge(before, plan);

  assert.equal(JSON.parse(target.store.get('resonance:postcards:v1'))[0].id, completedHost.id);
  assert.equal(JSON.parse(target.store.get('resonance:quick:v1'))[0].room, completedQuick.room);
  assert.equal(target.store.get('sizhu_resonance_theme_v1'), 'paper');

  // Tampered TF1I invitation hash must STILL be rejected without crypto.subtle
  const tamperedPostcard = JSON.parse(plaintextRaw);
  const badCards = JSON.parse(tamperedPostcard.data['resonance:postcards:v1']);
  const parts = badCards[0].invitation.split('.');
  parts[4] = (parts[4][0] === 'A' ? 'B' : 'A') + parts[4].slice(1);
  badCards[0].invitation = parts.join('.');
  tamperedPostcard.data['resonance:postcards:v1'] = JSON.stringify(badCards);
  await assert.rejects(() => target.api.parseBackup(JSON.stringify(tamperedPostcard), ''), /无法通过校验|格式/);

  // Tampered quick room code must STILL be rejected without crypto.subtle
  const tamperedQuick = JSON.parse(plaintextRaw);
  const badQuick = JSON.parse(tamperedQuick.data['resonance:quick:v1']);
  badQuick[0].code = badQuick[0].code.slice(0, -1) + (badQuick[0].code.endsWith('A') ? 'B' : 'A');
  tamperedQuick.data['resonance:quick:v1'] = JSON.stringify(badQuick);
  await assert.rejects(() => target.api.parseBackup(JSON.stringify(tamperedQuick), ''), /口令不匹配|格式/);
});

test('crypto.subtle undefined: encrypted backup round-trips bidirectionally with Node Web Crypto (pending + completed records)', async () => {
  const seeder = loadPairRuntimeWithFallback({
    initialStorage: makeSyntheticBaseStorage(),
    cryptoImpl: webcrypto,
  });
  const pendingHost = await seeder.helpers.createHostPostcard(0, [0, 1, 2, 1, 0]);
  const completedHostInit = await seeder.helpers.createHostPostcard(1, [2, 2, 1, 0, 1]);
  const guestReply = await seeder.helpers.createGuestPostcard(completedHostInit.invitation, [2, 1, 1, 0, 1]);
  const completedHost = await seeder.helpers.openPostcard(guestReply.reply, [completedHostInit]);
  const pendingGuest = await seeder.helpers.createGuestPostcard(pendingHost.invitation, [1, 1, 0, 2, 1]);

  const quickRoom = await seeder.helpers.createQuickRoom(1);
  const quickCode = await seeder.helpers.sealQuickCode({ room: quickRoom, role: 0 }, [2, 0, 1, 2, 0]);
  const pendingQuick = {
    room: quickRoom,
    role: 0,
    created: 1735689600000,
    mine: [2, 0, 1, 2, 0],
    code: quickCode,
  };

  seeder.store.set('resonance:postcards:v1', JSON.stringify([pendingHost, completedHost]));
  seeder.store.set('resonance:quick:v1', JSON.stringify([pendingQuick]));
  const passphrase = 'pure-js-backup-passphrase-2026!';

  // A) Pure-JS encrypt (crypto.subtle undefined) -> Web Crypto decrypt
  seeder.setCrypto({ getRandomValues: webcrypto.getRandomValues.bind(webcrypto) });
  const progressTicks = [];
  const pureEncryptedRaw = await seeder.api.exportBackup(passphrase, (r) => progressTicks.push(r));
  assert.ok(progressTicks.length >= 10, 'expected PBKDF2 progress updates during pure-JS export');

  const encJson = JSON.parse(pureEncryptedRaw);
  assert.equal(encJson.sealed.method, 'PBKDF2-SHA256-600000/AES-GCM-256');
  assert.equal('data' in encJson, false);

  const webReceiver = loadPairRuntimeWithFallback({ initialStorage: {}, cryptoImpl: webcrypto });
  const parsedByWeb = await webReceiver.api.parseBackup(pureEncryptedRaw, passphrase);
  assert.equal(JSON.parse(parsedByWeb.data['resonance:postcards:v1']).length, 2);
  assert.equal(JSON.parse(parsedByWeb.data['resonance:postcards:v1'])[0].privateKey, pendingHost.privateKey);
  assert.equal(JSON.parse(parsedByWeb.data['resonance:quick:v1'])[0].room, pendingQuick.room);

  // B) Web Crypto encrypt -> Pure-JS decrypt (crypto.subtle undefined)
  seeder.setCrypto(webcrypto);
  // Also include a pending guest postcard to verify guest privateKey + reply pubkey structure checks
  seeder.store.set('resonance:postcards:v1', JSON.stringify([pendingGuest, completedHost]));
  const webEncryptedRaw = await seeder.api.exportBackup(passphrase);

  const pureReceiver = loadPairRuntimeWithFallback({
    initialStorage: {},
    cryptoImpl: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) },
  });
  const decryptProgress = [];
  const parsedByPure = await pureReceiver.api.parseBackup(webEncryptedRaw, passphrase, (r) => decryptProgress.push(r));
  assert.ok(decryptProgress.length >= 10, 'expected PBKDF2 progress updates during pure-JS decrypt');

  const before = pureReceiver.api.readLocal();
  const plan = pureReceiver.api.planMerge(before, parsedByPure, false);
  pureReceiver.api.applyMerge(before, plan);

  const restoredCards = JSON.parse(pureReceiver.store.get('resonance:postcards:v1'));
  assert.equal(restoredCards.length, 2);
  assert.equal(restoredCards[0].privateKey, pendingGuest.privateKey);
  assert.deepEqual(restoredCards[1].other, completedHost.other);
  assert.equal(pureReceiver.store.get('sizhu_resonance_theme_v1'), 'paper');

  // C) Wrong passphrase must reject cleanly without mutating storage
  const beforeWrong = [...pureReceiver.store.entries()];
  await assert.rejects(
    () => pureReceiver.api.parseBackup(webEncryptedRaw, 'wrong-passphrase-99999'),
    /密码不对或文件损坏/
  );
  assert.deepEqual([...pureReceiver.store.entries()], beforeWrong);
});

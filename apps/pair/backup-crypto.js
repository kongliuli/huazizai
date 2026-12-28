/* Pure-JS Web Crypto fallback for Pair backups & quick-room verification.
 * Prefers globalThis.crypto.subtle when available; falls back to pure-JS
 * SHA-256, HMAC-SHA256, chunked async PBKDF2-HMAC-SHA256, and AES-GCM
 * (128/256-bit keys, 96/128-bit tags) when crypto.subtle is absent.
 */
(function (root) {
  'use strict';

  var SHA256_K = new Int32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  var SHA256_IV = new Int32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  function toBytes(input) {
    if (input instanceof Uint8Array) return input;
    if (typeof input === 'string') {
      if (typeof TextEncoder === 'function') return new TextEncoder().encode(input);
      var out = [];
      for (var i = 0; i < input.length; i++) {
        var c = input.charCodeAt(i);
        if (c >= 0xd800 && c <= 0xdbff && i + 1 < input.length) {
          var n = input.charCodeAt(i + 1);
          if (n >= 0xdc00 && n <= 0xdfff) {
            c = 0x10000 + ((c - 0xd800) << 10) + (n - 0xdc00);
            i++;
          }
        }
        if (c < 0x80) out.push(c);
        else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
        else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
        else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
      return new Uint8Array(out);
    }
    if (ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    }
    if (input instanceof ArrayBuffer || Object.prototype.toString.call(input) === '[object ArrayBuffer]') {
      return new Uint8Array(input);
    }
    throw new TypeError('无效的字节输入');
  }

  function hasSubtle() {
    var s = root.crypto && root.crypto.subtle;
    return !!(
      s &&
      typeof s.importKey === 'function' &&
      typeof s.deriveKey === 'function' &&
      typeof s.deriveBits === 'function' &&
      typeof s.encrypt === 'function' &&
      typeof s.decrypt === 'function' &&
      typeof s.digest === 'function' &&
      typeof s.exportKey === 'function'
    );
  }

  function hasRandom() {
    return !!(root.crypto && typeof root.crypto.getRandomValues === 'function');
  }

  function getRandomBytes(length) {
    if (!hasRandom()) {
      throw new Error('当前环境缺少安全随机数接口（crypto.getRandomValues），无法安全生成加密参数。没有写入或修改本机数据。');
    }
    return root.crypto.getRandomValues(new Uint8Array(length));
  }

  // ---- Pure-JS SHA-256 ----
  function sha256Compress(state, blockWords, w) {
    for (var i = 0; i < 16; i++) w[i] = blockWords[i];
    for (var j = 16; j < 64; j++) {
      var x = w[j - 15];
      var y = w[j - 2];
      var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    var a = state[0], b = state[1], c = state[2], d = state[3];
    var e = state[4], f = state[5], g = state[6], h = state[7];
    for (var k = 0; k < 64; k++) {
      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      var ch = (e & f) ^ (~e & g);
      var t1 = (h + S1 + ch + SHA256_K[k] + w[k]) | 0;
      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    state[0] = (state[0] + a) | 0;
    state[1] = (state[1] + b) | 0;
    state[2] = (state[2] + c) | 0;
    state[3] = (state[3] + d) | 0;
    state[4] = (state[4] + e) | 0;
    state[5] = (state[5] + f) | 0;
    state[6] = (state[6] + g) | 0;
    state[7] = (state[7] + h) | 0;
  }

  function sha256Pure(input) {
    var bytes = toBytes(input);
    var len = bytes.length;
    var total = (len + 9 + 63) & ~63;
    var buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    var view = new DataView(buf.buffer);
    view.setUint32(total - 8, Math.floor(len / 0x20000000), false);
    view.setUint32(total - 4, (len << 3) >>> 0, false);

    var state = new Int32Array(SHA256_IV);
    var block = new Int32Array(16);
    var w = new Int32Array(64);
    for (var off = 0; off < total; off += 64) {
      for (var i = 0; i < 16; i++) block[i] = view.getInt32(off + i * 4, false);
      sha256Compress(state, block, w);
    }

    var out = new Uint8Array(32);
    var outView = new DataView(out.buffer);
    for (var j = 0; j < 8; j++) outView.setInt32(j * 4, state[j], false);
    return out;
  }

  // ---- Pure-JS HMAC-SHA256 ----
  function hmacSha256Pure(keyInput, dataInput) {
    var key = toBytes(keyInput);
    var data = toBytes(dataInput);
    if (key.length > 64) key = sha256Pure(key);
    var ipad = new Uint8Array(64 + data.length);
    var opad = new Uint8Array(64 + 32);
    for (var i = 0; i < 64; i++) {
      var kb = i < key.length ? key[i] : 0;
      ipad[i] = kb ^ 0x36;
      opad[i] = kb ^ 0x5c;
    }
    ipad.set(data, 64);
    opad.set(sha256Pure(ipad), 64);
    return sha256Pure(opad);
  }

  // Precompute SHA-256 states for HMAC ipad/opad to make PBKDF2 fast (2 compressions/iter)
  function prepareHmacStates(keyBytes) {
    var key = keyBytes.length > 64 ? sha256Pure(keyBytes) : keyBytes;
    var ipad = new Uint8Array(64);
    var opad = new Uint8Array(64);
    for (var i = 0; i < 64; i++) {
      var kb = i < key.length ? key[i] : 0;
      ipad[i] = kb ^ 0x36;
      opad[i] = kb ^ 0x5c;
    }
    var ipadState = new Int32Array(SHA256_IV);
    var opadState = new Int32Array(SHA256_IV);
    var block = new Int32Array(16);
    var w = new Int32Array(64);
    var iv = new DataView(ipad.buffer);
    var ov = new DataView(opad.buffer);
    for (var j = 0; j < 16; j++) block[j] = iv.getInt32(j * 4, false);
    sha256Compress(ipadState, block, w);
    for (var k = 0; k < 16; k++) block[k] = ov.getInt32(k * 4, false);
    sha256Compress(opadState, block, w);
    return { ipadState: ipadState, opadState: opadState };
  }

  function yieldMacrotask() {
    return new Promise(function (resolve) {
      if (typeof setTimeout === 'function') setTimeout(resolve, 0);
      else Promise.resolve().then(resolve);
    });
  }

  // ---- Pure-JS Chunked Async PBKDF2-HMAC-SHA256 ----
  async function pbkdf2Sha256Pure(passwordInput, saltInput, iterations, keyLen, opts) {
    var password = toBytes(passwordInput);
    var salt = toBytes(saltInput);
    var iters = iterations | 0;
    var dkLen = keyLen | 0;
    if (iters < 1 || dkLen < 1) throw new RangeError('无效的 PBKDF2 参数');
    var options = opts || {};
    var chunkSize = options.chunkSize > 0 ? options.chunkSize : 15000;
    var onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;

    var blocks = Math.ceil(dkLen / 32);
    var totalSteps = blocks * iters;
    var doneSteps = 0;
    var dk = new Uint8Array(blocks * 32);

    var states = prepareHmacStates(password);
    var ipadInit = states.ipadState;
    var opadInit = states.opadState;

    var w = new Int32Array(64);
    var innerState = new Int32Array(8);
    var outerState = new Int32Array(8);
    // Fixed 64-byte padded block for 32-byte input after 64-byte HMAC key block (total = 96 bytes = 768 bits)
    var msgBlock = new Int32Array(16);
    msgBlock[8] = -2147483648; // 0x80000000
    msgBlock[15] = 768;        // 96 * 8 bits

    var saltBlock = new Uint8Array(salt.length + 4);
    saltBlock.set(salt, 0);
    var saltView = new DataView(saltBlock.buffer);

    if (onProgress) onProgress(0);

    for (var b = 1; b <= blocks; b++) {
      saltView.setUint32(salt.length, b, false);
      var u1 = hmacSha256Pure(password, saltBlock);
      var u1View = new DataView(u1.buffer);
      var u0 = u1View.getInt32(0, false);
      var u1w = u1View.getInt32(4, false);
      var u2 = u1View.getInt32(8, false);
      var u3 = u1View.getInt32(12, false);
      var u4 = u1View.getInt32(16, false);
      var u5 = u1View.getInt32(20, false);
      var u6 = u1View.getInt32(24, false);
      var u7 = u1View.getInt32(28, false);

      var t0 = u0, t1 = u1w, t2 = u2, t3 = u3;
      var t4 = u4, t5 = u5, t6 = u6, t7 = u7;
      doneSteps++;

      var iter = 1;
      while (iter < iters) {
        var end = Math.min(iters, iter + chunkSize);
        for (; iter < end; iter++) {
          // inner = SHA256(ipad || U)
          innerState[0] = ipadInit[0]; innerState[1] = ipadInit[1];
          innerState[2] = ipadInit[2]; innerState[3] = ipadInit[3];
          innerState[4] = ipadInit[4]; innerState[5] = ipadInit[5];
          innerState[6] = ipadInit[6]; innerState[7] = ipadInit[7];
          msgBlock[0] = u0; msgBlock[1] = u1w; msgBlock[2] = u2; msgBlock[3] = u3;
          msgBlock[4] = u4; msgBlock[5] = u5;  msgBlock[6] = u6; msgBlock[7] = u7;
          sha256Compress(innerState, msgBlock, w);

          // outer = SHA256(opad || inner)
          outerState[0] = opadInit[0]; outerState[1] = opadInit[1];
          outerState[2] = opadInit[2]; outerState[3] = opadInit[3];
          outerState[4] = opadInit[4]; outerState[5] = opadInit[5];
          outerState[6] = opadInit[6]; outerState[7] = opadInit[7];
          msgBlock[0] = innerState[0]; msgBlock[1] = innerState[1];
          msgBlock[2] = innerState[2]; msgBlock[3] = innerState[3];
          msgBlock[4] = innerState[4]; msgBlock[5] = innerState[5];
          msgBlock[6] = innerState[6]; msgBlock[7] = innerState[7];
          sha256Compress(outerState, msgBlock, w);

          u0 = outerState[0]; u1w = outerState[1]; u2 = outerState[2]; u3 = outerState[3];
          u4 = outerState[4]; u5 = outerState[5];  u6 = outerState[6]; u7 = outerState[7];

          t0 ^= u0; t1 ^= u1w; t2 ^= u2; t3 ^= u3;
          t4 ^= u4; t5 ^= u5;  t6 ^= u6; t7 ^= u7;
        }
        doneSteps = (b - 1) * iters + iter;
        if (onProgress) onProgress(doneSteps / totalSteps);
        if (iter < iters || b < blocks) {
          await yieldMacrotask();
        }
      }

      var dkView = new DataView(dk.buffer, (b - 1) * 32, 32);
      dkView.setInt32(0, t0, false);  dkView.setInt32(4, t1, false);
      dkView.setInt32(8, t2, false);  dkView.setInt32(12, t3, false);
      dkView.setInt32(16, t4, false); dkView.setInt32(20, t5, false);
      dkView.setInt32(24, t6, false); dkView.setInt32(28, t7, false);
    }

    if (onProgress) onProgress(1);
    return dk.subarray(0, dkLen);
  }

  // ---- Pure-JS AES-128 / AES-256 (FIPS 197, encryption only for GCM) ----
  var AES_SBOX = new Uint8Array([
    0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
    0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
    0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
    0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
    0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
    0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
    0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
    0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
    0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
    0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
    0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
    0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
    0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
    0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
    0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
    0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
  ]);

  var AES_RCON = new Uint8Array([0x00, 0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36]);

  function aesExpandKey(key) {
    var len = key.length;
    if (len !== 16 && len !== 32) throw new RangeError('AES 仅支持 128 位或 256 位密钥');
    var nk = len >>> 2;
    var nr = nk + 6;
    var words = (nr + 1) * 4;
    var rk = new Uint8Array(words * 4);
    rk.set(key, 0);
    var rconIdx = 1;
    for (var i = nk; i < words; i++) {
      var prev = (i - 1) * 4;
      var t0 = rk[prev], t1 = rk[prev + 1], t2 = rk[prev + 2], t3 = rk[prev + 3];
      if (i % nk === 0) {
        var tmp = t0;
        t0 = AES_SBOX[t1] ^ AES_RCON[rconIdx++];
        t1 = AES_SBOX[t2];
        t2 = AES_SBOX[t3];
        t3 = AES_SBOX[tmp];
      } else if (nk === 8 && i % nk === 4) {
        t0 = AES_SBOX[t0];
        t1 = AES_SBOX[t1];
        t2 = AES_SBOX[t2];
        t3 = AES_SBOX[t3];
      }
      var back = (i - nk) * 4;
      var dst = i * 4;
      rk[dst]     = rk[back]     ^ t0;
      rk[dst + 1] = rk[back + 1] ^ t1;
      rk[dst + 2] = rk[back + 2] ^ t2;
      rk[dst + 3] = rk[back + 3] ^ t3;
    }
    return { rk: rk, nr: nr };
  }

  function xtime(b) {
    return ((b << 1) ^ ((b & 0x80) ? 0x1b : 0)) & 0xff;
  }

  function aesEncryptBlock(expanded, input, output) {
    var rk = expanded.rk;
    var nr = expanded.nr;
    var s0  = input[0]  ^ rk[0],  s1  = input[1]  ^ rk[1],  s2  = input[2]  ^ rk[2],  s3  = input[3]  ^ rk[3];
    var s4  = input[4]  ^ rk[4],  s5  = input[5]  ^ rk[5],  s6  = input[6]  ^ rk[6],  s7  = input[7]  ^ rk[7];
    var s8  = input[8]  ^ rk[8],  s9  = input[9]  ^ rk[9],  s10 = input[10] ^ rk[10], s11 = input[11] ^ rk[11];
    var s12 = input[12] ^ rk[12], s13 = input[13] ^ rk[13], s14 = input[14] ^ rk[14], s15 = input[15] ^ rk[15];

    for (var r = 1; r < nr; r++) {
      // SubBytes + ShiftRows
      var a0 = AES_SBOX[s0],  a1 = AES_SBOX[s5],  a2 = AES_SBOX[s10], a3 = AES_SBOX[s15];
      var b0 = AES_SBOX[s4],  b1 = AES_SBOX[s9],  b2 = AES_SBOX[s14], b3 = AES_SBOX[s3];
      var c0 = AES_SBOX[s8],  c1 = AES_SBOX[s13], c2 = AES_SBOX[s2],  c3 = AES_SBOX[s7];
      var d0 = AES_SBOX[s12], d1 = AES_SBOX[s1],  d2 = AES_SBOX[s6],  d3 = AES_SBOX[s11];

      var off = r * 16;
      var t;
      // MixColumns + AddRoundKey
      t = a0 ^ a1 ^ a2 ^ a3;
      s0  = a0 ^ t ^ xtime(a0 ^ a1) ^ rk[off];
      s1  = a1 ^ t ^ xtime(a1 ^ a2) ^ rk[off + 1];
      s2  = a2 ^ t ^ xtime(a2 ^ a3) ^ rk[off + 2];
      s3  = a3 ^ t ^ xtime(a3 ^ a0) ^ rk[off + 3];

      t = b0 ^ b1 ^ b2 ^ b3;
      s4  = b0 ^ t ^ xtime(b0 ^ b1) ^ rk[off + 4];
      s5  = b1 ^ t ^ xtime(b1 ^ b2) ^ rk[off + 5];
      s6  = b2 ^ t ^ xtime(b2 ^ b3) ^ rk[off + 6];
      s7  = b3 ^ t ^ xtime(b3 ^ b0) ^ rk[off + 7];

      t = c0 ^ c1 ^ c2 ^ c3;
      s8  = c0 ^ t ^ xtime(c0 ^ c1) ^ rk[off + 8];
      s9  = c1 ^ t ^ xtime(c1 ^ c2) ^ rk[off + 9];
      s10 = c2 ^ t ^ xtime(c2 ^ c3) ^ rk[off + 10];
      s11 = c3 ^ t ^ xtime(c3 ^ c0) ^ rk[off + 11];

      t = d0 ^ d1 ^ d2 ^ d3;
      s12 = d0 ^ t ^ xtime(d0 ^ d1) ^ rk[off + 12];
      s13 = d1 ^ t ^ xtime(d1 ^ d2) ^ rk[off + 13];
      s14 = d2 ^ t ^ xtime(d2 ^ d3) ^ rk[off + 14];
      s15 = d3 ^ t ^ xtime(d3 ^ d0) ^ rk[off + 15];
    }

    var last = nr * 16;
    output[0]  = AES_SBOX[s0]  ^ rk[last];
    output[1]  = AES_SBOX[s5]  ^ rk[last + 1];
    output[2]  = AES_SBOX[s10] ^ rk[last + 2];
    output[3]  = AES_SBOX[s15] ^ rk[last + 3];
    output[4]  = AES_SBOX[s4]  ^ rk[last + 4];
    output[5]  = AES_SBOX[s9]  ^ rk[last + 5];
    output[6]  = AES_SBOX[s14] ^ rk[last + 6];
    output[7]  = AES_SBOX[s3]  ^ rk[last + 7];
    output[8]  = AES_SBOX[s8]  ^ rk[last + 8];
    output[9]  = AES_SBOX[s13] ^ rk[last + 9];
    output[10] = AES_SBOX[s2]  ^ rk[last + 10];
    output[11] = AES_SBOX[s7]  ^ rk[last + 11];
    output[12] = AES_SBOX[s12] ^ rk[last + 12];
    output[13] = AES_SBOX[s1]  ^ rk[last + 13];
    output[14] = AES_SBOX[s6]  ^ rk[last + 14];
    output[15] = AES_SBOX[s11] ^ rk[last + 15];
  }

  // ---- Pure-JS AES-GCM (NIST SP 800-38D) ----
  function gf128Mul(x, h) {
    // x and h are 16-byte Uint8Arrays; writes result into x in place
    var z0 = 0, z1 = 0, z2 = 0, z3 = 0;
    var v0 = ((h[0]  << 24) | (h[1]  << 16) | (h[2]  << 8) | h[3])  >>> 0;
    var v1 = ((h[4]  << 24) | (h[5]  << 16) | (h[6]  << 8) | h[7])  >>> 0;
    var v2 = ((h[8]  << 24) | (h[9]  << 16) | (h[10] << 8) | h[11]) >>> 0;
    var v3 = ((h[12] << 24) | (h[13] << 16) | (h[14] << 8) | h[15]) >>> 0;

    for (var i = 0; i < 16; i++) {
      var byteVal = x[i];
      for (var bit = 7; bit >= 0; bit--) {
        if ((byteVal >>> bit) & 1) {
          z0 = (z0 ^ v0) >>> 0;
          z1 = (z1 ^ v1) >>> 0;
          z2 = (z2 ^ v2) >>> 0;
          z3 = (z3 ^ v3) >>> 0;
        }
        var lsb = v3 & 1;
        v3 = ((v3 >>> 1) | ((v2 & 1) << 31)) >>> 0;
        v2 = ((v2 >>> 1) | ((v1 & 1) << 31)) >>> 0;
        v1 = ((v1 >>> 1) | ((v0 & 1) << 31)) >>> 0;
        v0 = (v0 >>> 1) >>> 0;
        if (lsb) v0 = (v0 ^ 0xe1000000) >>> 0;
      }
    }
    x[0]  = (z0 >>> 24) & 0xff; x[1]  = (z0 >>> 16) & 0xff; x[2]  = (z0 >>> 8) & 0xff; x[3]  = z0 & 0xff;
    x[4]  = (z1 >>> 24) & 0xff; x[5]  = (z1 >>> 16) & 0xff; x[6]  = (z1 >>> 8) & 0xff; x[7]  = z1 & 0xff;
    x[8]  = (z2 >>> 24) & 0xff; x[9]  = (z2 >>> 16) & 0xff; x[10] = (z2 >>> 8) & 0xff; x[11] = z2 & 0xff;
    x[12] = (z3 >>> 24) & 0xff; x[13] = (z3 >>> 16) & 0xff; x[14] = (z3 >>> 8) & 0xff; x[15] = z3 & 0xff;
  }

  function ghashUpdate(y, h, data) {
    var len = data.length;
    var off = 0;
    while (off < len) {
      var n = Math.min(16, len - off);
      for (var i = 0; i < n; i++) y[i] ^= data[off + i];
      gf128Mul(y, h);
      off += 16;
    }
  }

  function ghash(h, aad, ct) {
    var y = new Uint8Array(16);
    if (aad.length) ghashUpdate(y, h, aad);
    if (ct.length) ghashUpdate(y, h, ct);
    var lenBlock = new Uint8Array(16);
    var dv = new DataView(lenBlock.buffer);
    dv.setUint32(0, Math.floor(aad.length / 0x20000000), false);
    dv.setUint32(4, (aad.length << 3) >>> 0, false);
    dv.setUint32(8, Math.floor(ct.length / 0x20000000), false);
    dv.setUint32(12, (ct.length << 3) >>> 0, false);
    ghashUpdate(y, h, lenBlock);
    return y;
  }

  function inc32(counter) {
    var c = ((counter[12] << 24) | (counter[13] << 16) | (counter[14] << 8) | counter[15]) >>> 0;
    c = (c + 1) >>> 0;
    counter[12] = (c >>> 24) & 0xff;
    counter[13] = (c >>> 16) & 0xff;
    counter[14] = (c >>> 8) & 0xff;
    counter[15] = c & 0xff;
  }

  function computeJ0(h, iv) {
    var j0 = new Uint8Array(16);
    if (iv.length === 12) {
      j0.set(iv, 0);
      j0[15] = 1;
      return j0;
    }
    var y = new Uint8Array(16);
    ghashUpdate(y, h, iv);
    var lenBlock = new Uint8Array(16);
    var dv = new DataView(lenBlock.buffer);
    dv.setUint32(8, Math.floor(iv.length / 0x20000000), false);
    dv.setUint32(12, (iv.length << 3) >>> 0, false);
    ghashUpdate(y, h, lenBlock);
    return y;
  }

  function gctr(expanded, icb, input) {
    var out = new Uint8Array(input.length);
    var cb = new Uint8Array(icb);
    var keystream = new Uint8Array(16);
    for (var off = 0; off < input.length; off += 16) {
      aesEncryptBlock(expanded, cb, keystream);
      var n = Math.min(16, input.length - off);
      for (var i = 0; i < n; i++) out[off + i] = input[off + i] ^ keystream[i];
      inc32(cb);
    }
    return out;
  }

  function normalizeTagBytes(tagLength) {
    var bits = tagLength === undefined ? 128 : tagLength;
    if (bits !== 128 && bits !== 96) throw new RangeError('AES-GCM 仅支持 128 位或 96 位认证标签');
    return bits >>> 3;
  }

  function aesGcmEncryptPure(params) {
    var key = toBytes(params.key);
    var iv = toBytes(params.iv);
    var plaintext = toBytes(params.plaintext);
    var aad = params.additionalData ? toBytes(params.additionalData) : new Uint8Array(0);
    var tagBytes = normalizeTagBytes(params.tagLength);
    if (!iv.length) throw new RangeError('无效的 AES-GCM IV');

    var expanded = aesExpandKey(key);
    var h = new Uint8Array(16);
    aesEncryptBlock(expanded, new Uint8Array(16), h);

    var j0 = computeJ0(h, iv);
    var icb = new Uint8Array(j0);
    inc32(icb);
    var ct = gctr(expanded, icb, plaintext);

    var s = ghash(h, aad, ct);
    var eJ0 = new Uint8Array(16);
    aesEncryptBlock(expanded, j0, eJ0);

    var out = new Uint8Array(ct.length + tagBytes);
    out.set(ct, 0);
    for (var i = 0; i < tagBytes; i++) out[ct.length + i] = s[i] ^ eJ0[i];
    return out;
  }

  function aesGcmDecryptPure(params) {
    var key = toBytes(params.key);
    var iv = toBytes(params.iv);
    var data = toBytes(params.ciphertext);
    var aad = params.additionalData ? toBytes(params.additionalData) : new Uint8Array(0);
    var tagBytes = normalizeTagBytes(params.tagLength);
    if (!iv.length || data.length < tagBytes) throw new Error('AES-GCM 密文无效');

    var ctLen = data.length - tagBytes;
    var ct = data.subarray(0, ctLen);
    var tag = data.subarray(ctLen);

    var expanded = aesExpandKey(key);
    var h = new Uint8Array(16);
    aesEncryptBlock(expanded, new Uint8Array(16), h);

    var j0 = computeJ0(h, iv);
    var s = ghash(h, aad, ct);
    var eJ0 = new Uint8Array(16);
    aesEncryptBlock(expanded, j0, eJ0);

    var diff = 0;
    for (var i = 0; i < tagBytes; i++) diff |= (s[i] ^ eJ0[i]) ^ tag[i];
    if (diff !== 0) throw new Error('AES-GCM 认证标签校验失败');

    var icb = new Uint8Array(j0);
    inc32(icb);
    return gctr(expanded, icb, ct);
  }

  // ---- Hybrid Web Crypto -> Pure-JS public API ----
  async function sha256(input, opts) {
    var bytes = toBytes(input);
    if (!(opts && opts.forcePure) && hasSubtle()) {
      try {
        var digest = await root.crypto.subtle.digest('SHA-256', bytes);
        return new Uint8Array(digest);
      } catch (_) {}
    }
    return sha256Pure(bytes);
  }

  async function pbkdf2Sha256(password, salt, iterations, keyLen, opts) {
    var pwdBytes = toBytes(password);
    var saltBytes = toBytes(salt);
    var iters = iterations === undefined ? 600000 : iterations;
    var dkLen = keyLen === undefined ? 32 : keyLen;
    var options = opts || {};
    var onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
    if (!options.forcePure && hasSubtle()) {
      var subtle = root.crypto.subtle;
      var baseKey = await subtle.importKey('raw', pwdBytes, 'PBKDF2', false, ['deriveBits']);
      var bits = await subtle.deriveBits(
        { name: 'PBKDF2', salt: saltBytes, iterations: iters, hash: 'SHA-256' },
        baseKey,
        dkLen * 8
      );
      if (onProgress) onProgress(1);
      return new Uint8Array(bits);
    }
    return pbkdf2Sha256Pure(pwdBytes, saltBytes, iters, dkLen, options);
  }

  async function aesGcmEncrypt(params, opts) {
    var options = opts || {};
    if (!options.forcePure && hasSubtle()) {
      var subtle = root.crypto.subtle;
      var keyBytes = toBytes(params.key);
      var key = await subtle.importKey('raw', keyBytes, { name: 'AES-GCM', length: keyBytes.length * 8 }, false, ['encrypt']);
      var alg = { name: 'AES-GCM', iv: toBytes(params.iv) };
      if (params.additionalData !== undefined) alg.additionalData = toBytes(params.additionalData);
      if (params.tagLength !== undefined) alg.tagLength = params.tagLength;
      var buf = await subtle.encrypt(alg, key, toBytes(params.plaintext));
      return new Uint8Array(buf);
    }
    return aesGcmEncryptPure(params);
  }

  async function aesGcmDecrypt(params, opts) {
    var options = opts || {};
    if (!options.forcePure && hasSubtle()) {
      var subtle = root.crypto.subtle;
      var keyBytes = toBytes(params.key);
      var key = await subtle.importKey('raw', keyBytes, { name: 'AES-GCM', length: keyBytes.length * 8 }, false, ['decrypt']);
      var alg = { name: 'AES-GCM', iv: toBytes(params.iv) };
      if (params.additionalData !== undefined) alg.additionalData = toBytes(params.additionalData);
      if (params.tagLength !== undefined) alg.tagLength = params.tagLength;
      var buf = await subtle.decrypt(alg, key, toBytes(params.ciphertext));
      return new Uint8Array(buf);
    }
    return aesGcmDecryptPure(params);
  }

  var api = Object.freeze({
    hasSubtle: hasSubtle,
    hasRandom: hasRandom,
    getRandomBytes: getRandomBytes,
    sha256: sha256,
    hmacSha256: hmacSha256Pure,
    pbkdf2Sha256: pbkdf2Sha256,
    aesGcmEncrypt: aesGcmEncrypt,
    aesGcmDecrypt: aesGcmDecrypt,
    pure: Object.freeze({
      sha256: sha256Pure,
      hmacSha256: hmacSha256Pure,
      pbkdf2Sha256: pbkdf2Sha256Pure,
      aesGcmEncrypt: aesGcmEncryptPure,
      aesGcmDecrypt: aesGcmDecryptPure,
    }),
  });

  root.__pairBackupCrypto = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);

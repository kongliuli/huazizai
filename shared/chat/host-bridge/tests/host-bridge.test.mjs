import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectHost,
  createWebHostAdapter,
  createXhsHostAdapter,
  createWechatHostAdapter,
  XhsBridge,
} from '../index.mjs';

test('detectHost identifies xhs, wechat, and web correctly', () => {
  assert.equal(detectHost({ window: { xhs: { miniTool: {} } } }), 'xhs');
  assert.equal(detectHost({ wx: { getStorageSync() {} } }), 'wechat');
  assert.equal(detectHost({}), 'web');
});

test('createXhsHostAdapter never falls back to localStorage when container setStorage fails', async () => {
  let localStorageCalled = false;
  const fakeWin = {
    localStorage: {
      getItem: () => null,
      setItem: () => {
        localStorageCalled = true;
      },
    },
  };
  const failingSdk = {
    setStorage: async () => {
      throw new Error('storage denied');
    },
    getStorage: async () => ({ data: null }),
  };

  const xhs = createXhsHostAdapter({
    namespace: 'test_ns',
    sdk: failingSdk,
    win: fakeWin,
    strictContainerStorage: true,
  });
  const ok = await xhs.setStorage('unlocked', ['end1']);
  assert.equal(ok, false);
  assert.equal(localStorageCalled, false);
});

test('createWebHostAdapter supports storage, clipboard share, and download fallback', async () => {
  const store = new Map();
  let copied = '';
  let clicked = false;
  const web = createWebHostAdapter({
    namespace: 'web_ns',
    storage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    },
    clipboard: {
      writeText: async (t) => {
        copied = t;
      },
    },
    doc: {
      body: { append() {} },
      createElement: () => ({
        click() {
          clicked = true;
        },
        remove() {},
      }),
    },
  });

  assert.equal(await web.setStorage('k', [1, 2]), true);
  assert.deepEqual(await web.getStorage('k', []), [1, 2]);
  await web.shareToNote({ text: 'hello' });
  assert.equal(copied, 'hello');
  await web.saveDataUrlToAlbum('data:image/png;base64,AA==', 'a.png');
  assert.equal(clicked, true);
});

test('createWechatHostAdapter and XhsBridge compatibility wrapper work cleanly', async () => {
  const map = new Map();
  const wxApi = {
    getStorageSync: (k) => map.get(k) ?? '',
    setStorageSync: (k, v) => map.set(k, v),
    vibrateShort: () => {},
  };
  const wx = createWechatHostAdapter({ namespace: 'wx_ns', wxApi });
  assert.equal(await wx.setStorage('done', true), true);
  assert.equal(await wx.getStorage('done', false), true);

  const compat = new XhsBridge('compat_ns', { host: 'wechat', wxApi });
  assert.equal(compat.host, 'wechat');
  assert.equal(await compat.setStorage('items', ['a']), true);
  assert.deepEqual(await compat.getStorage('items', []), ['a']);
});

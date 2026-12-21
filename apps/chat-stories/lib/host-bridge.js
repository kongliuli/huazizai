/**
 * @shared-web/host-bridge
 * 标准化多宿主桥接层（零第三方依赖 ES Module），从 09-mini-avg/app/shared/xhs-bridge.js 抽象。
 * 支持小红书容器（xhs）、微信小程序（wechat）与纯 Web（web）三类适配器。
 * 重要契约：在 xhs 宿主的 strictContainerStorage 模式下，若容器 setStorage 失败，
 * 绝不静默回退到 localStorage，而是明确返回 false / { ok: false }。
 */

export function detectHost(env = globalThis) {
  if (env?.window?.xhs?.miniTool || env?.xhs?.miniTool) return 'xhs';
  if (env?.wx && typeof env.wx.getStorageSync === 'function') return 'wechat';
  return 'web';
}

export function createWebHostAdapter({
  namespace = 'app_v1',
  storage = null,
  clipboard = globalThis.navigator?.clipboard,
  nav = globalThis.navigator,
  doc = globalThis.document,
} = {}) {
  const memory = new Map();
  const fullKey = (k) => `${namespace}:${k}`;
  const resolveStorage = () => {
    if (storage) return storage;
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };

  return {
    host: 'web',
    async getStorage(key, fallback = null) {
      try {
        const store = resolveStorage();
        const raw = store ? store.getItem(fullKey(key)) : null;
        if (raw !== null && raw !== undefined) {
          return typeof raw === 'string' ? JSON.parse(raw) : raw;
        }
        return memory.has(key) ? memory.get(key) : fallback;
      } catch {
        return memory.has(key) ? memory.get(key) : fallback;
      }
    },
    async setStorage(key, value) {
      memory.set(key, value);
      try {
        const store = resolveStorage();
        if (!store) return false;
        store.setItem(fullKey(key), JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    vibrate(ms = 20) {
      try {
        nav?.vibrate?.(ms);
        return true;
      } catch {
        return false;
      }
    },
    async saveDataUrlToAlbum(dataUrl, filename = 'result.png') {
      if (!doc?.createElement || !doc?.body) {
        throw new Error('当前环境不支持文件下载。');
      }
      const a = doc.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      doc.body.append(a);
      a.click();
      a.remove();
      return '已发起 PNG 下载，请查看浏览器下载记录。';
    },
    async shareToNote({ text }) {
      if (!clipboard?.writeText) {
        throw new Error('当前环境无法复制，请手动选择上方文案。');
      }
      await clipboard.writeText(text);
      return '文案已复制。';
    },
  };
}

export function createXhsHostAdapter({
  namespace = 'app_v1',
  sdk = globalThis.window?.xhs?.miniTool ?? globalThis.xhs?.miniTool,
  win = globalThis.window ?? globalThis,
  clipboard = globalThis.navigator?.clipboard,
  strictContainerStorage = true,
} = {}) {
  const memory = new Map();
  const fullKey = (k) => `${namespace}:${k}`;

  return {
    host: 'xhs',
    async getStorage(key, fallback = null) {
      try {
        if (sdk?.getStorage) {
          const res = await sdk.getStorage({ key: fullKey(key) });
          const raw = res?.data;
          if (raw !== undefined && raw !== null) {
            return typeof raw === 'string' ? JSON.parse(raw) : raw;
          }
          return memory.has(key) ? memory.get(key) : fallback;
        }
        if (strictContainerStorage) {
          return memory.has(key) ? memory.get(key) : fallback;
        }
        const raw = win?.localStorage?.getItem(fullKey(key));
        return raw ? JSON.parse(raw) : (memory.get(key) ?? fallback);
      } catch {
        return memory.has(key) ? memory.get(key) : fallback;
      }
    },
    async setStorage(key, value) {
      memory.set(key, value);
      const data = JSON.stringify(value);
      try {
        if (sdk?.setStorage) {
          await sdk.setStorage({ key: fullKey(key), data });
          return true;
        }
        if (strictContainerStorage) {
          return false;
        }
        if (win?.localStorage) {
          win.localStorage.setItem(fullKey(key), data);
          return true;
        }
        return false;
      } catch {
        // 严格模式：容器存储写入失败时绝不静默回退 localStorage
        return false;
      }
    },
    vibrate(ms = 20) {
      try {
        if (sdk?.vibrateShort) {
          sdk.vibrateShort({ type: ms > 30 ? 'medium' : 'light' });
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    async saveDataUrlToAlbum(dataUrl) {
      if (!sdk?.saveImageToPhotosAlbum) {
        throw new Error('当前宿主不支持保存，请保留预览。');
      }
      await sdk.saveImageToPhotosAlbum({ filePath: dataUrl });
      return '图片已保存到相册。';
    },
    async shareToNote({ text }) {
      if (sdk?.setClipboardData) {
        await sdk.setClipboardData({ data: text });
        return '文案已复制。';
      }
      if (!clipboard?.writeText) {
        throw new Error('当前环境无法复制，请手动选择上方文案。');
      }
      await clipboard.writeText(text);
      return '文案已复制。';
    },
  };
}

export function createWechatHostAdapter({
  namespace = 'app_v1',
  wxApi = globalThis.wx,
} = {}) {
  const fullKey = (k) => `${namespace}:${k}`;

  return {
    host: 'wechat',
    async getStorage(key, fallback = null) {
      try {
        if (!wxApi?.getStorageSync) return fallback;
        const raw = wxApi.getStorageSync(fullKey(key));
        if (raw === '' || raw === undefined || raw === null) return fallback;
        return typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        return fallback;
      }
    },
    async setStorage(key, value) {
      try {
        if (!wxApi?.setStorageSync) return false;
        wxApi.setStorageSync(fullKey(key), JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    vibrate(ms = 20) {
      try {
        if (wxApi?.vibrateShort) {
          wxApi.vibrateShort({ type: ms > 30 ? 'medium' : 'light' });
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    async saveDataUrlToAlbum(filePath) {
      if (!wxApi?.saveImageToPhotosAlbum) {
        throw new Error('当前微信环境不支持保存到相册。');
      }
      await new Promise((resolve, reject) => {
        wxApi.saveImageToPhotosAlbum({
          filePath,
          success: resolve,
          fail: reject,
        });
      });
      return '图片已保存到相册。';
    },
    async shareToNote({ text }) {
      if (!wxApi?.setClipboardData) {
        throw new Error('当前微信环境不支持复制文案。');
      }
      await new Promise((resolve, reject) => {
        wxApi.setClipboardData({
          data: text,
          success: resolve,
          fail: reject,
        });
      });
      return '文案已复制。';
    },
  };
}

export function createHostBridge(options = {}) {
  const host = options.host || detectHost(options.env || globalThis);
  if (host === 'xhs') return createXhsHostAdapter(options);
  if (host === 'wechat') return createWechatHostAdapter(options);
  return createWebHostAdapter(options);
}

/**
 * 兼容旧版 09-mini-avg 的 XhsBridge 类接口。
 */
export class XhsBridge {
  constructor(namespace = 'app_v1', options = {}) {
    this.ns = namespace;
    this._adapter = createHostBridge({ namespace, ...options });
    this.host = this._adapter.host;
  }
  getStorage(key, fallback = []) {
    return this._adapter.getStorage(key, fallback);
  }
  setStorage(key, value) {
    return this._adapter.setStorage(key, value);
  }
  vibrate(ms = 20) {
    return this._adapter.vibrate(ms);
  }
  saveDataUrlToAlbum(data, filename) {
    return this._adapter.saveDataUrlToAlbum(data, filename);
  }
  shareToNote(payload) {
    return this._adapter.shareToNote(payload);
  }
}

/**
 * 安全本地存储模块：记录已解锁结局、游玩次数与音效偏好。
 * 支持三态防护（corrupt 写锁 / quota 配额告警 / restricted 受限降级）与单键安全重置。
 */

export const STORAGE_KEY = 'huazizai.battery8.v1';

const DEFAULT_RECORD = {
  runs: 0,
  unlockedEndings: [],
  bestBattery: 0,
  muted: false,
};

let memoryFallback = { ...DEFAULT_RECORD, unlockedEndings: [] };

export function isQuotaExceededError(err) {
  if (!err) return false;
  const name = String(err.name || '');
  const msg = String(err.message || '');
  return (
    name === 'QuotaExceededError'
    || name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || err.code === 22
    || err.code === 1014
    || /quota/i.test(msg)
  );
}

export function isSecurityError(err) {
  if (!err) return false;
  const name = String(err.name || '');
  const msg = String(err.message || '');
  return (
    name === 'SecurityError'
    || err.code === 18
    || (!isQuotaExceededError(err) && /security|storage|denied|disabled|access/i.test(msg))
  );
}

export function createStorageGuard() {
  return {
    status: 'ok', // 'ok' | 'restricted' | 'corrupt' | 'quota'
    locked: false,
    corruptKey: null,
    corruptRaw: null,
    message: '',
  };
}

let storageGuard = createStorageGuard();

export function getStorageGuard() {
  return { ...storageGuard };
}

export function resetStorageGuardState() {
  storageGuard = createStorageGuard();
  memoryFallback = { ...DEFAULT_RECORD, unlockedEndings: [] };
  return getStorageGuard();
}

export function buildCorruptExportText(key = STORAGE_KEY, rawString = '') {
  return [
    '《你的手机电量还能撑多久》损坏存档原始数据备份',
    `导出时间: ${new Date().toISOString()}`,
    `存储键名: ${key}`,
    '----------------------------------------',
    String(rawString ?? ''),
    '',
  ].join('\n');
}

function cloneRecord(record) {
  return {
    runs: record.runs,
    unlockedEndings: [...record.unlockedEndings],
    bestBattery: record.bestBattery,
    muted: record.muted,
  };
}

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) {
    return { storage: explicitStorage, error: null };
  }
  try {
    const st = typeof window !== 'undefined' ? window.localStorage : globalThis.localStorage;
    return { storage: st || null, error: null };
  } catch (err) {
    return { storage: null, error: err };
  }
}

function validateProgressSchema(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  if (parsed.runs !== undefined && (typeof parsed.runs !== 'number' || !Number.isFinite(parsed.runs) || parsed.runs < 0)) {
    return null;
  }
  if (parsed.unlockedEndings !== undefined && !Array.isArray(parsed.unlockedEndings)) {
    return null;
  }
  if (parsed.bestBattery !== undefined && (typeof parsed.bestBattery !== 'number' || !Number.isFinite(parsed.bestBattery))) {
    return null;
  }
  if (parsed.muted !== undefined && typeof parsed.muted !== 'boolean') {
    return null;
  }
  const unlocked = Array.isArray(parsed.unlockedEndings)
    ? parsed.unlockedEndings.filter((id) => typeof id === 'string')
    : [];
  return {
    runs: Number.isFinite(parsed.runs) && parsed.runs >= 0 ? parsed.runs : 0,
    unlockedEndings: [...new Set(unlocked)],
    bestBattery: Number.isFinite(parsed.bestBattery) ? Math.max(0, Math.min(8, parsed.bestBattery)) : 0,
    muted: Boolean(parsed.muted),
  };
}

export function loadProgress(explicitStorage) {
  if (storageGuard.locked) {
    return cloneRecord(memoryFallback);
  }
  const { storage, error } = resolveStorage(explicitStorage);
  if (error || !storage || typeof storage.getItem !== 'function') {
    storageGuard.status = 'restricted';
    storageGuard.locked = false;
    storageGuard.message = '当前浏览器处于隐私模式或受限存储环境，已切换为临时内存运行（刷新后不会保留图鉴与音效偏好）。';
    return cloneRecord(memoryFallback);
  }

  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (err) {
    storageGuard.status = isQuotaExceededError(err) ? 'quota' : 'restricted';
    storageGuard.locked = false;
    storageGuard.message = storageGuard.status === 'quota'
      ? '本地存储空间不足，暂无法读取本机存档。'
      : '当前浏览器处于隐私模式或受限存储环境，已切换为临时内存运行（刷新后不会保留图鉴与音效偏好）。';
    return cloneRecord(memoryFallback);
  }

  if (raw === null || raw === undefined || raw === '') {
    if (storageGuard.status === 'restricted') {
      storageGuard.status = 'ok';
      storageGuard.message = '';
    }
    return cloneRecord(memoryFallback);
  }

  try {
    const parsed = JSON.parse(raw);
    const safe = validateProgressSchema(parsed);
    if (!safe) {
      throw new Error('Invalid progress schema');
    }
    memoryFallback = cloneRecord(safe);
    if (storageGuard.status === 'restricted') {
      storageGuard.status = 'ok';
      storageGuard.message = '';
    }
    return safe;
  } catch {
    storageGuard.status = 'corrupt';
    storageGuard.locked = true;
    storageGuard.corruptKey = STORAGE_KEY;
    storageGuard.corruptRaw = String(raw);
    storageGuard.message = `检测到本地存档（${STORAGE_KEY}）已损坏，已暂停自动保存以防覆盖原始数据。你可以先查看或导出原始数据，再决定是否重置此键以恢复保存。`;
    return cloneRecord(memoryFallback);
  }
}

export function saveProgress(record, explicitStorage) {
  const safe = {
    runs: Number.isFinite(record.runs) ? record.runs : 0,
    unlockedEndings: [...new Set(Array.isArray(record.unlockedEndings) ? record.unlockedEndings : [])],
    bestBattery: Number.isFinite(record.bestBattery) ? record.bestBattery : 0,
    muted: Boolean(record.muted),
  };
  memoryFallback = cloneRecord(safe);

  if (storageGuard.locked) {
    return {
      ok: false,
      reason: 'corrupt-locked',
      progress: safe,
      guard: getStorageGuard(),
    };
  }

  const { storage, error } = resolveStorage(explicitStorage);
  if (error || !storage || typeof storage.setItem !== 'function') {
    storageGuard.status = 'restricted';
    storageGuard.locked = false;
    storageGuard.message = '当前浏览器处于隐私模式或受限存储环境，本次更改仅保留在内存中，刷新后不会保存。';
    return {
      ok: false,
      reason: 'restricted',
      progress: safe,
      guard: getStorageGuard(),
      error: error || Object.assign(new Error('Storage unavailable'), { name: 'SecurityError' }),
    };
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(safe));
    if (storageGuard.status === 'quota' || storageGuard.status === 'restricted') {
      storageGuard.status = 'ok';
      storageGuard.message = '';
    }
    return {
      ok: true,
      reason: 'saved',
      progress: safe,
      guard: getStorageGuard(),
    };
  } catch (err) {
    if (isSecurityError(err)) {
      storageGuard.status = 'restricted';
      storageGuard.locked = false;
      storageGuard.message = '当前浏览器处于隐私模式或受限存储环境，本次更改仅保留在内存中，刷新后不会保存。';
      return {
        ok: false,
        reason: 'restricted',
        progress: safe,
        guard: getStorageGuard(),
        error: err,
      };
    }
    storageGuard.status = 'quota';
    storageGuard.message = '本地存储空间已满，本次更改未能写入浏览器（已有记录未受影响），建议清理空间后重试。';
    return {
      ok: false,
      reason: 'quota',
      progress: safe,
      guard: getStorageGuard(),
      error: err,
    };
  }
}

export function resetCorruptProgressKey(explicitStorage) {
  const { storage } = resolveStorage(explicitStorage);
  if (storage && typeof storage.removeItem === 'function') {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // 忽略受限环境下的删除异常
    }
  }
  storageGuard = createStorageGuard();
  memoryFallback = { ...DEFAULT_RECORD, unlockedEndings: [] };
  return getStorageGuard();
}

export function recordRunResult(endingId, remainingBattery, explicitStorage) {
  const current = loadProgress(explicitStorage);
  const next = {
    ...current,
    runs: current.runs + 1,
    unlockedEndings: endingId
      ? [...new Set([...current.unlockedEndings, endingId])]
      : current.unlockedEndings,
    bestBattery: Math.max(current.bestBattery, remainingBattery || 0),
  };
  return saveProgress(next, explicitStorage);
}

export function setMutedPreference(muted, explicitStorage) {
  const current = loadProgress(explicitStorage);
  return saveProgress({ ...current, muted: Boolean(muted) }, explicitStorage);
}

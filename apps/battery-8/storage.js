/**
 * 安全本地存储模块：记录已解锁结局、游玩次数与音效偏好。
 * 隐私模式 / 配额异常时静默降级到内存，绝不抛错。
 */

const STORAGE_KEY = 'huazizai.battery8.v1';

const DEFAULT_RECORD = {
  runs: 0,
  unlockedEndings: [],
  bestBattery: 0,
  muted: false,
};

let memoryFallback = { ...DEFAULT_RECORD, unlockedEndings: [] };

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...memoryFallback, unlockedEndings: [...memoryFallback.unlockedEndings] };
    const parsed = JSON.parse(raw);
    const unlocked = Array.isArray(parsed.unlockedEndings)
      ? parsed.unlockedEndings.filter((id) => typeof id === 'string')
      : [];
    const safe = {
      runs: Number.isFinite(parsed.runs) && parsed.runs >= 0 ? parsed.runs : 0,
      unlockedEndings: [...new Set(unlocked)],
      bestBattery: Number.isFinite(parsed.bestBattery) ? Math.max(0, Math.min(8, parsed.bestBattery)) : 0,
      muted: Boolean(parsed.muted),
    };
    memoryFallback = { ...safe, unlockedEndings: [...safe.unlockedEndings] };
    return safe;
  } catch {
    return { ...memoryFallback, unlockedEndings: [...memoryFallback.unlockedEndings] };
  }
}

export function saveProgress(record) {
  const safe = {
    runs: Number.isFinite(record.runs) ? record.runs : 0,
    unlockedEndings: [...new Set(Array.isArray(record.unlockedEndings) ? record.unlockedEndings : [])],
    bestBattery: Number.isFinite(record.bestBattery) ? record.bestBattery : 0,
    muted: Boolean(record.muted),
  };
  memoryFallback = { ...safe, unlockedEndings: [...safe.unlockedEndings] };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // 隐私模式或存储受限时保持内存状态即可
  }
  return safe;
}

export function recordRunResult(endingId, remainingBattery) {
  const current = loadProgress();
  const next = {
    ...current,
    runs: current.runs + 1,
    unlockedEndings: endingId
      ? [...new Set([...current.unlockedEndings, endingId])]
      : current.unlockedEndings,
    bestBattery: Math.max(current.bestBattery, remainingBattery || 0),
  };
  return saveProgress(next);
}

export function setMutedPreference(muted) {
  const current = loadProgress();
  return saveProgress({ ...current, muted: Boolean(muted) });
}

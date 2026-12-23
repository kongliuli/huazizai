/**
 * Pure game logic for 《今天发疯额度》 (Madness Quota).
 * Zero DOM dependencies — 100% unit-testable with `node --test`.
 */

export const ROUND_DURATION_MS = 20000;
export const STORAGE_KEY = 'huazizai:madness-quota:v1';
export const MAX_HISTORY_ITEMS = 14;

export const GESTURE_TYPES = Object.freeze(['tap', 'charge', 'drag', 'swipe']);

export const GESTURE_META = Object.freeze({
  tap: {
    type: 'tap',
    label: '连续点击',
    shortLabel: '连点',
    keyHint: 'Space',
    color: '#ff5ea8',
    styleBadge: '暴走连点手',
  },
  charge: {
    type: 'charge',
    label: '长按蓄力',
    shortLabel: '蓄力',
    keyHint: '按住 C',
    color: '#a855f7',
    styleBadge: '深海蓄力王',
  },
  drag: {
    type: 'drag',
    label: '左右拖拽',
    shortLabel: '拖拽',
    keyHint: '← / →',
    color: '#22d3ee',
    styleBadge: '弹性拉扯派',
  },
  swipe: {
    type: 'swipe',
    label: '快速滑动',
    shortLabel: '快滑',
    keyHint: 'S',
    color: '#facc15',
    styleBadge: '疾风划破手',
  },
});

export const MADNESS_TIERS = Object.freeze([
  {
    level: 0,
    minQuota: 0,
    label: '情绪微澜',
    primary: '#38bdf8',
    secondary: '#818cf8',
    core: '#e0f2fe',
    bgGlow: 'rgba(56, 189, 248, 0.22)',
  },
  {
    level: 1,
    minQuota: 25,
    label: '微微上头',
    primary: '#a855f7',
    secondary: '#ec4899',
    core: '#fae8ff',
    bgGlow: 'rgba(168, 85, 247, 0.26)',
  },
  {
    level: 2,
    minQuota: 52,
    label: '精神躁动',
    primary: '#f43f5e',
    secondary: '#fb923c',
    core: '#ffe4e6',
    bgGlow: 'rgba(244, 63, 94, 0.30)',
  },
  {
    level: 3,
    minQuota: 78,
    label: '失控边缘',
    primary: '#ff2e93',
    secondary: '#facc15',
    core: '#fef08a',
    bgGlow: 'rgba(255, 46, 147, 0.34)',
  },
  {
    level: 4,
    minQuota: 100,
    label: '彻底起飞',
    primary: '#ff3b30',
    secondary: '#22d3ee',
    core: '#ffffff',
    bgGlow: 'rgba(255, 59, 48, 0.38)',
  },
]);

export const ENDINGS = Object.freeze({
  quiet: {
    id: 'quiet',
    title: '安静地发疯',
    subtitle: '礼貌、克制，但精神已经悄悄离线',
    copy: '表面上情绪稳定得像一块鹅卵石，其实大脑后台已经开了四十个标签页。今天不需要大喊大叫，轻轻发一会儿呆也算完成发疯KPI。',
    accentColor: '#38bdf8',
    secondaryColor: '#818cf8',
  },
  calmSurface: {
    id: 'calm-surface',
    title: '表面平静，内心起飞',
    subtitle: '高密度蓄力选手 · 沉默里藏着一场海啸',
    copy: '别人以为你在认真思考人生，其实你正在工位上无声地完成一次能量核爆。把所有憋着的话压进情绪球再炸开，今晚的睡眠质量应该能涨一点。',
    accentColor: '#a855f7',
    secondaryColor: '#ec4899',
  },
  zigzag: {
    id: 'zigzag',
    title: '精神状态反复横跳',
    subtitle: '在“算了”和“凭什么”之间极限拉扯',
    copy: '上一秒觉得世界还不错，下一秒就想把待办清单折叠成纸飞机扔出窗外。你的情绪像高弹力橡皮筋，拉得越远，回弹越带感。',
    accentColor: '#22d3ee',
    secondaryColor: '#a855f7',
  },
  onTheWay: {
    id: 'on-the-way',
    title: '已经在发疯路上',
    subtitle: '手速与频率同步失控 · 快乐释放中',
    copy: '连点与疾滑都带着一股“谁也别拦我”的果断劲儿。发疯额度消耗得非常健康，剩下的烦恼就顺着刚刚那几道霓虹残影一起甩飞吧。',
    accentColor: '#f43f5e',
    secondaryColor: '#facc15',
  },
  leaveEarly: {
    id: 'leave-early',
    title: '建议今天早点下班',
    subtitle: '发疯额度已严重超标 · 急需立刻脱离现场',
    copy: '警告：今日情绪球已被你彻底过载！无论是连点、蓄力还是极限拉扯都已拉满。此刻最合理的科学方案是：关掉消息提示，买杯喜欢的喝的，准点闪人。',
    accentColor: '#ff2e93',
    secondaryColor: '#fb923c',
  },
});

/**
 * Creates a fresh 20-second round state.
 */
export function createRoundState() {
  return {
    counts: { tap: 0, charge: 0, drag: 0, swipe: 0 },
    energyByType: { tap: 0, charge: 0, drag: 0, swipe: 0 },
    totalEnergy: 0,
    quota: 0,
    combo: 0,
    maxCombo: 0,
    lastTapMs: -Infinity,
    totalActions: 0,
  };
}

/**
 * Maps raw accumulated energy into the visible madness quota score (0..120).
 * Reaches 100% around ~140 energy so a vigorous 20s session can overclock to 100-120%.
 */
export function computeQuotaFromEnergy(totalEnergy) {
  if (!Number.isFinite(totalEnergy) || totalEnergy <= 0) return 0;
  const normalized = (totalEnergy / 140) * 100;
  return Math.min(120, Math.round(normalized));
}

/**
 * Applies a single release gesture and returns an updated state snapshot + delta info.
 * Pure function: does not mutate the input `state`.
 */
export function applyGesture(state, type, intensity = 1, nowMs = 0) {
  if (!GESTURE_TYPES.includes(type)) {
    throw new RangeError(`Unknown gesture type: ${type}`);
  }

  const clampedIntensity = Math.max(0.35, Math.min(2.5, Number.isFinite(intensity) ? intensity : 1));
  let combo = state.combo;
  let lastTapMs = state.lastTapMs;
  let energyGain = 0;

  if (type === 'tap') {
    const withinCombo = Number.isFinite(lastTapMs) && nowMs - lastTapMs <= 680;
    combo = withinCombo ? Math.min(30, combo + 1) : 1;
    lastTapMs = nowMs;
    const comboMultiplier = 1 + Math.min(0.85, (combo - 1) * 0.06);
    energyGain = 2.6 * clampedIntensity * comboMultiplier;
  } else if (type === 'charge') {
    combo = 0;
    energyGain = 15.5 * clampedIntensity;
  } else if (type === 'drag') {
    combo = 0;
    energyGain = 7.2 * clampedIntensity;
  } else if (type === 'swipe') {
    combo = 0;
    energyGain = 8.8 * clampedIntensity;
  }

  const roundedGain = Math.round(energyGain * 10) / 10;
  const counts = {
    ...state.counts,
    [type]: state.counts[type] + 1,
  };
  const energyByType = {
    ...state.energyByType,
    [type]: Math.round((state.energyByType[type] + roundedGain) * 10) / 10,
  };
  const totalEnergy = Math.round((state.totalEnergy + roundedGain) * 10) / 10;
  const quota = computeQuotaFromEnergy(totalEnergy);
  const maxCombo = Math.max(state.maxCombo, combo);
  const totalActions = state.totalActions + 1;

  const nextState = {
    counts,
    energyByType,
    totalEnergy,
    quota,
    combo,
    maxCombo,
    lastTapMs,
    totalActions,
  };

  const feedbackText = formatGestureFeedback(type, roundedGain, combo);
  return {
    state: nextState,
    energyGain: roundedGain,
    quotaDelta: quota - state.quota,
    combo,
    feedbackText,
  };
}

function formatGestureFeedback(type, gain, combo) {
  const pts = Math.max(1, Math.round(gain));
  if (type === 'tap') {
    return combo >= 3 ? `连点 x${combo} +${pts}` : `连点 +${pts}`;
  }
  if (type === 'charge') {
    return `蓄力释放 +${pts}`;
  }
  if (type === 'drag') {
    return `弹性拉扯 +${pts}`;
  }
  return `疾风划破 +${pts}`;
}

/**
 * Returns the visual/intensity tier for a given madness quota (0..120).
 */
export function getMadnessTier(quota) {
  const q = Number.isFinite(quota) ? quota : 0;
  let active = MADNESS_TIERS[0];
  for (const tier of MADNESS_TIERS) {
    if (q >= tier.minQuota) {
      active = tier;
    }
  }
  return active;
}

/**
 * Returns the 4-gesture breakdown sorted in canonical order with percentage shares.
 */
export function getGestureBreakdown(state) {
  const totalEnergy = Math.max(0, state.totalEnergy || 0);
  return GESTURE_TYPES.map((type) => {
    const meta = GESTURE_META[type];
    const count = state.counts?.[type] || 0;
    const energy = state.energyByType?.[type] || 0;
    const share = totalEnergy > 0 ? Math.round((energy / totalEnergy) * 100) : 0;
    return {
      type,
      label: meta.label,
      shortLabel: meta.shortLabel,
      color: meta.color,
      count,
      energy: Math.round(energy),
      share,
    };
  });
}

/**
 * Determines the dominant release style badge.
 */
export function getDominantStyle(state) {
  if (!state || state.totalActions === 0) {
    return {
      type: 'none',
      badge: '静默观察员',
      label: '无为而疯',
      color: '#38bdf8',
    };
  }
  let bestType = 'tap';
  let bestEnergy = -1;
  for (const type of GESTURE_TYPES) {
    const energy = state.energyByType[type] || 0;
    if (energy > bestEnergy) {
      bestEnergy = energy;
      bestType = type;
    }
  }
  const meta = GESTURE_META[bestType];
  return {
    type: bestType,
    badge: meta.styleBadge,
    label: meta.label,
    color: meta.color,
  };
}

/**
 * Deterministically classifies today's madness ending from gesture mix and quota.
 */
export function classifyEnding(state) {
  const quota = state.quota ?? computeQuotaFromEnergy(state.totalEnergy || 0);
  const totalEnergy = state.totalEnergy || 0;
  const distinctUsed = GESTURE_TYPES.filter((t) => (state.counts?.[t] || 0) > 0).length;

  const chargeShare = totalEnergy > 0 ? (state.energyByType.charge || 0) / totalEnergy : 0;
  const dragShare = totalEnergy > 0 ? (state.energyByType.drag || 0) / totalEnergy : 0;

  if (quota < 28 || state.totalActions <= 2) {
    return ENDINGS.quiet;
  }

  if (quota >= 95 || (quota >= 82 && distinctUsed >= 3)) {
    return ENDINGS.leaveEarly;
  }

  if (chargeShare >= 0.42) {
    return ENDINGS.calmSurface;
  }

  if (dragShare >= 0.45) {
    return ENDINGS.zigzag;
  }

  return ENDINGS.onTheWay;
}

/**
 * Builds the complete result summary object for UI, share text, PNG card, and history.
 */
export function buildRoundSummary(state, dateStr = formatDateKey(new Date())) {
  const ending = classifyEnding(state);
  const dominant = getDominantStyle(state);
  const breakdown = getGestureBreakdown(state);
  const tier = getMadnessTier(state.quota);

  return {
    date: dateStr,
    quota: state.quota,
    totalEnergy: Math.round(state.totalEnergy),
    totalActions: state.totalActions,
    maxCombo: state.maxCombo,
    tier,
    ending,
    dominant,
    breakdown,
  };
}

/**
 * Formats a shareable plain-text summary for clipboard copying.
 */
export function formatShareText(summary) {
  const statsLine = summary.breakdown
    .map((item) => `${item.shortLabel}${item.count}次`)
    .join(' · ');
  return [
    `【今天发疯额度】${summary.date}`,
    `今日类型：${summary.ending.title}`,
    `发疯额度：${summary.quota}%（能量 ${summary.totalEnergy}）`,
    `主导流派：${summary.dominant.badge}`,
    `释放记录：${statsLine}`,
    `“${summary.ending.subtitle}”`,
  ].join('\n');
}

/**
 * Formats a Date into YYYY-MM-DD in local time.
 */
export function formatDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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

export function createHistoryStorageGuard() {
  return {
    status: 'ok', // 'ok' | 'restricted' | 'corrupt' | 'quota'
    locked: false,
    corruptKey: null,
    corruptRaw: null,
    message: '',
  };
}

export function buildCorruptExportText(key = STORAGE_KEY, rawString = '') {
  return [
    '《今天发疯额度》损坏存档原始数据备份',
    `导出时间: ${new Date().toISOString()}`,
    `存储键名: ${key}`,
    '----------------------------------------',
    String(rawString ?? ''),
    '',
  ].join('\n');
}

export function resetHistoryStorageKey(storage, key = STORAGE_KEY, guard = null) {
  if (storage && typeof storage.removeItem === 'function') {
    try {
      storage.removeItem(key);
    } catch {
      // ignore restricted storage removal errors
    }
  }
  const nextGuard = createHistoryStorageGuard();
  if (guard) {
    Object.assign(guard, nextGuard);
  }
  return nextGuard;
}

/**
 * Safely loads namespaced daily history from storage (never throws).
 * When a guard object is provided, records corrupt-lock or restricted status on it.
 */
export function safeLoadHistory(storage, key = STORAGE_KEY, guard = null) {
  if (guard?.locked && (!guard.corruptKey || guard.corruptKey === key)) {
    return [];
  }
  if (!storage || typeof storage.getItem !== 'function') {
    if (guard) {
      guard.status = 'restricted';
      guard.locked = false;
      guard.message = '当前浏览器处于隐私模式或受限存储环境，本次记录仅在当前会话生效，刷新后不会保留。';
    }
    return [];
  }
  let raw = null;
  try {
    raw = storage.getItem(key);
  } catch (err) {
    if (guard) {
      if (isQuotaExceededError(err)) {
        guard.status = 'quota';
        guard.message = '本地存储空间不足，暂无法读取历史记录。';
      } else {
        guard.status = 'restricted';
        guard.locked = false;
        guard.message = '当前浏览器处于隐私模式或受限存储环境，本次记录仅在当前会话生效，刷新后不会保留。';
      }
    }
    return [];
  }

  if (raw === null || raw === undefined || raw === '') {
    if (guard && guard.status === 'restricted') {
      guard.status = 'ok';
      guard.message = '';
    }
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Invalid history schema');
    }
    if (guard && guard.status === 'restricted') {
      guard.status = 'ok';
      guard.message = '';
    }
    return parsed
      .filter((item) => item && typeof item.title === 'string' && typeof item.quota === 'number')
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    if (guard) {
      guard.status = 'corrupt';
      guard.locked = true;
      guard.corruptKey = key;
      guard.corruptRaw = String(raw);
      guard.message = `检测到本地历史记录（${key}）已损坏，已暂停自动保存以防覆盖原始数据。你可以先查看或导出原始数据，再决定是否重置此键以恢复保存。`;
    }
    return [];
  }
}

/**
 * Safely saves a round summary into namespaced daily history with corrupt-lock and quota-error protection.
 * Returns { ok: boolean, reason: string, items: Array, error?: string, guard?: object }.
 */
export function safeSaveHistory(storage, summary, key = STORAGE_KEY, guard = null) {
  const entry = {
    date: summary.date,
    title: summary.ending.title,
    endingId: summary.ending.id,
    quota: summary.quota,
    badge: summary.dominant.badge,
    timestamp: Date.now(),
  };

  if (guard?.locked && (!guard.corruptKey || guard.corruptKey === key)) {
    return {
      ok: false,
      reason: 'corrupt-locked',
      items: [],
      error: 'CorruptStorageLocked',
      guard,
    };
  }

  const existing = safeLoadHistory(storage, key, guard);
  if (guard?.locked && (!guard.corruptKey || guard.corruptKey === key)) {
    return {
      ok: false,
      reason: 'corrupt-locked',
      items: existing,
      error: 'CorruptStorageLocked',
      guard,
    };
  }

  const next = [entry, ...existing].slice(0, MAX_HISTORY_ITEMS);

  if (!storage || typeof storage.setItem !== 'function') {
    if (guard) {
      guard.status = 'restricted';
      guard.locked = false;
      guard.message = '当前浏览器处于隐私模式或受限存储环境，本次战绩仅在当前会话生效，刷新后不会保存。';
    }
    return { ok: false, reason: 'restricted', items: next, error: 'unavailable', guard };
  }
  try {
    storage.setItem(key, JSON.stringify(next));
    if (guard && (guard.status === 'quota' || guard.status === 'restricted')) {
      guard.status = 'ok';
      guard.message = '';
    }
    return { ok: true, reason: 'saved', items: next, guard };
  } catch (err) {
    if (isSecurityError(err)) {
      if (guard) {
        guard.status = 'restricted';
        guard.locked = false;
        guard.message = '当前浏览器处于隐私模式或受限存储环境，本次战绩仅在当前会话生效，刷新后不会保存。';
      }
      return {
        ok: false,
        reason: 'restricted',
        items: next,
        error: err && err.name ? err.name : 'SecurityError',
        guard,
      };
    }
    // Fallback: try trimming to 3 recent items if storage quota is tight
    try {
      const trimmed = next.slice(0, 3);
      storage.setItem(key, JSON.stringify(trimmed));
      if (guard && guard.status === 'quota') {
        guard.status = 'ok';
        guard.message = '';
      }
      return { ok: true, reason: 'saved', items: trimmed, guard };
    } catch {
      if (guard) {
        guard.status = 'quota';
        guard.message = '本地存储空间已满，本次战绩未能写入浏览器（已有记录未受影响），建议清理空间后重试。';
      }
      return {
        ok: false,
        reason: 'quota',
        items: existing,
        error: err && err.name ? err.name : 'QuotaExceededError',
        guard,
      };
    }
  }
}

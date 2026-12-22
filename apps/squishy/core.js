/**
 * 《脆皮捏捏工坊》纯逻辑与状态核心模块 (ES Module)
 * 包含：6 款程序化捏捏预设、4 种手势、3 种手感、3 档冰箱温度、3 种托盘材质、
 * 四态碎壳物理计算、DIY 淋蜡配方管理、以及 Day-1 三态存储防护（huazizai.squishy.v1）。
 */

export const STORAGE_KEY = 'huazizai.squishy.v1';

export const GESTURES = Object.freeze([
  { id: 'poke', label: '戳', desc: '单点深戳，触发局部凹陷与清脆点裂' },
  { id: 'pinch', label: '捏', desc: '指尖挤压拉起，产生柔韧褶皱与轻响' },
  { id: 'press', label: '压', desc: '多指掌压，整团扁平外扩并大面积压碎脆壳' },
  { id: 'peel', label: '剥壳', desc: '沿裂纹掀起并剥落立体蜡片，露出内芯' },
]);

export const FEELS = Object.freeze([
  {
    id: 'bouncy',
    label: 'Q 弹',
    desc: '高回弹、紧实有韧性',
    stiffness: 19.5,
    damping: 5.2,
    bulge: 0.42,
    depthScale: 0.92,
  },
  {
    id: 'creamy',
    label: '奶油',
    desc: '慢回弹、绵密厚软',
    stiffness: 8.6,
    damping: 6.8,
    bulge: 0.34,
    depthScale: 1.18,
  },
  {
    id: 'watery',
    label: '水感',
    desc: '果冻晃动、透亮波纹',
    stiffness: 13.5,
    damping: 2.8,
    bulge: 0.56,
    depthScale: 1.24,
  },
]);

export const TEMPERATURES = Object.freeze([
  {
    id: 'cold',
    label: '冷藏',
    celsius: -4,
    badge: '-4°C',
    desc: '蜡壳冰脆高响、回弹变慢、带霜感微光',
    brittleness: 1.45,
    stiffnessMul: 1.32,
    dampingMul: 1.28,
    pitchMul: 1.26,
    glossBoost: 0.16,
  },
  {
    id: 'room',
    label: '室温',
    celsius: 22,
    badge: '22°C',
    desc: '脆壳与软芯平衡，清脆好捏',
    brittleness: 1.0,
    stiffnessMul: 1.0,
    dampingMul: 1.0,
    pitchMul: 1.0,
    glossBoost: 0.0,
  },
  {
    id: 'warm',
    label: '捂热',
    celsius: 36,
    badge: '36°C',
    desc: '蜡壳微融柔韧、内芯绵软拉丝、音色温润低沉',
    brittleness: 0.68,
    stiffnessMul: 0.72,
    dampingMul: 1.15,
    pitchMul: 0.8,
    glossBoost: -0.06,
  },
]);

export const TRAYS = Object.freeze([
  {
    id: 'ceramic',
    label: '陶瓷盘',
    desc: '釉面清脆敲击声',
    baseColor: '#f3ede2',
    rimColor: '#dfd3c1',
    roughness: 0.24,
    metalness: 0.04,
    acoustics: { freq: 1750, q: 11, decay: 0.14 },
  },
  {
    id: 'walnut',
    label: '胡桃木',
    desc: '温润木质叩击声',
    baseColor: '#5c3c28',
    rimColor: '#3f2719',
    roughness: 0.62,
    metalness: 0.02,
    acoustics: { freq: 540, q: 5.5, decay: 0.11 },
  },
  {
    id: 'silicone',
    label: '硅胶垫',
    desc: '柔哑静音缓冲垫',
    baseColor: '#d9c5ba',
    rimColor: '#c3aba0',
    roughness: 0.84,
    metalness: 0.0,
    acoustics: { freq: 240, q: 2.2, decay: 0.07 },
  },
]);

export const TOPPINGS = Object.freeze([
  { id: 'none', label: '无撒料' },
  { id: 'pearl', label: '奶白珍珠' },
  { id: 'gold-leaf', label: '食用金箔' },
  { id: 'sugar-crystal', label: '冰晶糖粒' },
  { id: 'matcha-dust', label: '宇治抹茶粉' },
]);

export const SHELL_STATES = Object.freeze({
  intact: { id: 'intact', label: '完整蜡壳', hint: '轻戳或掌压，听第一声清脆开裂' },
  cracked: { id: 'cracked', label: '初现裂纹', hint: '裂纹正在蔓延，继续捏压或切到「剥壳」掀起脆片' },
  shattered: { id: 'shattered', label: '酥脆碎壳', hint: '脆壳已大片酥碎，可掌压二次碎化或逐片剥落' },
  peeled: { id: 'peeled', label: '剥壳露芯', hint: '软糯内芯完全露出，随时可「重新淋蜡」复原脆壳' },
});

export const SQUISHY_PRESETS = Object.freeze([
  {
    id: 'mochi',
    name: '经典脆皮团子',
    subtitle: '乳白软糯内芯 · 焦糖薄脆蜡壳',
    shape: 'mochi',
    defaultFeel: 'bouncy',
    coreColorA: '#fff4e6',
    coreColorB: '#f7d6c4',
    lavaFilling: false,
    lavaColor: '#f5b041',
    waxColor: '#f0b878',
    waxLayers: 2,
    iceTranslucent: false,
    toppings: 'sugar-crystal',
  },
  {
    id: 'peach',
    name: '爆浆白桃',
    subtitle: '粉嫩水蜜桃芯 · 冰透蜜桃糖壳',
    shape: 'peach',
    defaultFeel: 'watery',
    coreColorA: '#ffd5d8',
    coreColorB: '#ff8da1',
    lavaFilling: true,
    lavaColor: '#ff6f87',
    waxColor: '#ffb5c2',
    waxLayers: 2,
    iceTranslucent: true,
    toppings: 'pearl',
  },
  {
    id: 'sweet-potato',
    name: '流心烤红薯',
    subtitle: '蜜糖烤薯紫红皮 · 熔岩金黄流心',
    shape: 'sweet-potato',
    defaultFeel: 'creamy',
    coreColorA: '#f7c454',
    coreColorB: '#e68c2e',
    lavaFilling: true,
    lavaColor: '#ffae2b',
    waxColor: '#7a3346',
    waxLayers: 2,
    iceTranslucent: false,
    toppings: 'gold-leaf',
  },
  {
    id: 'pineapple-bun',
    name: '酥皮菠萝包',
    subtitle: '蓬松奶香面包 · 格纹酥脆黄油壳',
    shape: 'pineapple-bun',
    defaultFeel: 'creamy',
    coreColorA: '#fff1cc',
    coreColorB: '#f3d48c',
    lavaFilling: true,
    lavaColor: '#ffd966',
    waxColor: '#d9913b',
    waxLayers: 3,
    iceTranslucent: false,
    toppings: 'sugar-crystal',
  },
  {
    id: 'donut',
    name: '糖霜甜甜圈',
    subtitle: '弹性环形软糕 · 草莓厚淋蜡糖衣',
    shape: 'donut',
    defaultFeel: 'bouncy',
    coreColorA: '#f3cf9c',
    coreColorB: '#e2ae74',
    lavaFilling: false,
    lavaColor: '#f48fb1',
    waxColor: '#f27999',
    waxLayers: 2,
    iceTranslucent: false,
    toppings: 'pearl',
  },
  {
    id: 'slime',
    name: '晶透软泥球',
    subtitle: '薄荷冰感水软泥 · 玻璃薄脆冰壳',
    shape: 'slime',
    defaultFeel: 'watery',
    coreColorA: '#9ce6d4',
    coreColorB: '#67c8e0',
    lavaFilling: true,
    lavaColor: '#b8f7eb',
    waxColor: '#d8f6ff',
    waxLayers: 1,
    iceTranslucent: true,
    toppings: 'gold-leaf',
  },
]);

export function clamp(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function isValidHexColor(str) {
  return typeof str === 'string' && /^#[0-9a-fA-F]{6}$/.test(str.trim());
}

export function getPresetById(id) {
  return SQUISHY_PRESETS.find((p) => p.id === id) || SQUISHY_PRESETS[0];
}

export function getFeelById(id) {
  return FEELS.find((f) => f.id === id) || FEELS[0];
}

export function getTempById(id) {
  return TEMPERATURES.find((t) => t.id === id) || TEMPERATURES[1];
}

export function getTrayById(id) {
  return TRAYS.find((t) => t.id === id) || TRAYS[0];
}

export function getGestureById(id) {
  return GESTURES.find((g) => g.id === id) || GESTURES[0];
}

/**
 * 计算当前手感 + 温度组合后的物理参数
 */
export function computeEffectivePhysics(feelId, tempId, waxLayers = 2) {
  const feel = getFeelById(feelId);
  const temp = getTempById(tempId);
  const layers = clamp(Math.round(waxLayers), 1, 3);
  const shellResistance = 1 + (layers - 1) * 0.22;
  return {
    stiffness: Number((feel.stiffness * temp.stiffnessMul).toFixed(3)),
    damping: Number((feel.damping * temp.dampingMul).toFixed(3)),
    bulge: Number(feel.bulge.toFixed(3)),
    depthScale: Number((feel.depthScale / Math.sqrt(temp.stiffnessMul)).toFixed(3)),
    brittleness: Number((temp.brittleness * (1.15 - (layers - 1) * 0.12)).toFixed(3)),
    shellResistance: Number(shellResistance.toFixed(3)),
    pitchMul: temp.pitchMul,
    glossBoost: temp.glossBoost,
  };
}

/**
 * 根据完整度推导四态碎壳阶段
 * 100..78 -> intact
 * 77..42  -> cracked
 * 41..12  -> shattered
 * 11..0   -> peeled
 */
export function deriveShellState(integrity) {
  const v = clamp(Math.round(integrity), 0, 100);
  if (v >= 78) return 'intact';
  if (v >= 42) return 'cracked';
  if (v >= 12) return 'shattered';
  return 'peeled';
}

/**
 * 施加一次手势对脆壳造成的损伤计算（纯函数）
 */
export function applyShellImpact({ integrity, gestureId, tempId, waxLayers = 2, strength = 1 }) {
  const current = clamp(integrity, 0, 100);
  const prevState = deriveShellState(current);
  if (current <= 0) {
    return {
      integrity: 0,
      prevState,
      nextState: 'peeled',
      damage: 0,
      spawnShards: 0,
      secondaryShatter: false,
    };
  }

  const phys = computeEffectivePhysics('bouncy', tempId, waxLayers);
  const baseDamageByGesture = {
    poke: 11,
    pinch: 8,
    press: 18,
    peel: current <= 85 ? 24 : 15,
  };
  const base = baseDamageByGesture[gestureId] ?? 10;
  const rawDamage = (base * clamp(strength, 0.3, 2.0) * phys.brittleness) / phys.shellResistance;
  const damage = Math.max(2, Math.round(rawDamage));
  const nextIntegrity = clamp(current - damage, 0, 100);
  const nextState = deriveShellState(nextIntegrity);

  let spawnShards = 0;
  if (gestureId === 'peel') {
    spawnShards = current > 0 ? Math.min(6, Math.max(2, Math.round(damage / 4))) : 0;
  } else if (nextState === 'shattered' || nextState === 'peeled') {
    spawnShards = Math.min(8, Math.max(2, Math.round(damage / 3.5)));
  } else if (nextState === 'cracked' && (prevState === 'intact' || gestureId === 'press')) {
    spawnShards = Math.min(4, Math.max(1, Math.round(damage / 5)));
  }

  const secondaryShatter = gestureId === 'press' && (prevState === 'cracked' || prevState === 'shattered');
  return {
    integrity: nextIntegrity,
    prevState,
    nextState,
    damage,
    spawnShards,
    secondaryShatter,
  };
}

export function createDefaultDiy(preset = SQUISHY_PRESETS[0]) {
  return {
    shape: preset.shape,
    coreColorA: preset.coreColorA,
    coreColorB: preset.coreColorB,
    lavaFilling: Boolean(preset.lavaFilling),
    lavaColor: preset.lavaColor,
    waxColor: preset.waxColor,
    waxLayers: preset.waxLayers,
    iceTranslucent: Boolean(preset.iceTranslucent),
    toppings: preset.toppings,
  };
}

export function createDefaultState() {
  const preset = SQUISHY_PRESETS[0];
  return {
    version: 1,
    presetId: preset.id,
    gestureId: 'poke',
    feelId: preset.defaultFeel,
    tempId: 'room',
    trayId: 'ceramic',
    muted: false,
    useCustomDiy: false,
    diy: createDefaultDiy(preset),
    stats: {
      squishes: 0,
      peels: 0,
      waxDips: 0,
    },
  };
}

export function sanitizeDiyConfig(input, fallbackPreset = SQUISHY_PRESETS[0]) {
  const base = createDefaultDiy(fallbackPreset);
  if (!input || typeof input !== 'object' || Array.isArray(input)) return base;
  const validShapes = new Set(SQUISHY_PRESETS.map((p) => p.shape));
  const validToppings = new Set(TOPPINGS.map((t) => t.id));
  return {
    shape: validShapes.has(input.shape) ? input.shape : base.shape,
    coreColorA: isValidHexColor(input.coreColorA) ? input.coreColorA.trim() : base.coreColorA,
    coreColorB: isValidHexColor(input.coreColorB) ? input.coreColorB.trim() : base.coreColorB,
    lavaFilling: Boolean(input.lavaFilling),
    lavaColor: isValidHexColor(input.lavaColor) ? input.lavaColor.trim() : base.lavaColor,
    waxColor: isValidHexColor(input.waxColor) ? input.waxColor.trim() : base.waxColor,
    waxLayers: clamp(Math.round(Number(input.waxLayers) || base.waxLayers), 1, 3),
    iceTranslucent: Boolean(input.iceTranslucent),
    toppings: validToppings.has(input.toppings) ? input.toppings : base.toppings,
  };
}

export function isPresetDefaultConfig(presetId, feelId, diyConfig) {
  const preset = getPresetById(presetId);
  const defaults = createDefaultDiy(preset);
  const sanitized = sanitizeDiyConfig(diyConfig, preset);
  const normHex = (val) => String(val).trim().toLowerCase();
  return (
    feelId === preset.defaultFeel
    && sanitized.shape === defaults.shape
    && normHex(sanitized.coreColorA) === normHex(defaults.coreColorA)
    && normHex(sanitized.coreColorB) === normHex(defaults.coreColorB)
    && sanitized.lavaFilling === defaults.lavaFilling
    && normHex(sanitized.lavaColor) === normHex(defaults.lavaColor)
    && normHex(sanitized.waxColor) === normHex(defaults.waxColor)
    && sanitized.waxLayers === defaults.waxLayers
    && sanitized.iceTranslucent === defaults.iceTranslucent
    && sanitized.toppings === defaults.toppings
  );
}

export function validateAndNormalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  if (parsed.version !== undefined && parsed.version !== 1) return null;

  const validPresets = new Set(SQUISHY_PRESETS.map((p) => p.id));
  const validGestures = new Set(GESTURES.map((g) => g.id));
  const validFeels = new Set(FEELS.map((f) => f.id));
  const validTemps = new Set(TEMPERATURES.map((t) => t.id));
  const validTrays = new Set(TRAYS.map((t) => t.id));

  if (parsed.presetId !== undefined && !validPresets.has(parsed.presetId)) return null;
  if (parsed.gestureId !== undefined && !validGestures.has(parsed.gestureId)) return null;
  if (parsed.feelId !== undefined && !validFeels.has(parsed.feelId)) return null;
  if (parsed.tempId !== undefined && !validTemps.has(parsed.tempId)) return null;
  if (parsed.trayId !== undefined && !validTrays.has(parsed.trayId)) return null;

  const preset = getPresetById(parsed.presetId);
  const stats = parsed.stats && typeof parsed.stats === 'object' && !Array.isArray(parsed.stats)
    ? parsed.stats
    : {};

  return {
    version: 1,
    presetId: preset.id,
    gestureId: validGestures.has(parsed.gestureId) ? parsed.gestureId : 'poke',
    feelId: validFeels.has(parsed.feelId) ? parsed.feelId : preset.defaultFeel,
    tempId: validTemps.has(parsed.tempId) ? parsed.tempId : 'room',
    trayId: validTrays.has(parsed.trayId) ? parsed.trayId : 'ceramic',
    muted: Boolean(parsed.muted),
    useCustomDiy: Boolean(parsed.useCustomDiy),
    diy: sanitizeDiyConfig(parsed.diy, preset),
    stats: {
      squishes: Math.max(0, Math.floor(Number(stats.squishes) || 0)),
      peels: Math.max(0, Math.floor(Number(stats.peels) || 0)),
      waxDips: Math.max(0, Math.floor(Number(stats.waxDips) || 0)),
    },
  };
}

export function getActiveVisualConfig(state) {
  const preset = getPresetById(state?.presetId);
  if (state?.useCustomDiy && state?.diy) {
    return {
      ...sanitizeDiyConfig(state.diy, preset),
      name: `DIY · ${getPresetById(state.diy.shape)?.name || preset.name}`,
      subtitle: `${state.diy.waxLayers} 层脆蜡${state.diy.iceTranslucent ? ' · 冰感透光' : ''}${state.diy.lavaFilling ? ' · 流心内馅' : ''}`,
    };
  }
  return {
    shape: preset.shape,
    coreColorA: preset.coreColorA,
    coreColorB: preset.coreColorB,
    lavaFilling: preset.lavaFilling,
    lavaColor: preset.lavaColor,
    waxColor: preset.waxColor,
    waxLayers: preset.waxLayers,
    iceTranslucent: preset.iceTranslucent,
    toppings: preset.toppings,
    name: preset.name,
    subtitle: preset.subtitle,
  };
}

/* ============================================================================
 * Day-1 三态存储防护：SecurityError / 损坏 JSON 锁定 / QuotaExceededError
 * ========================================================================== */

export function isQuotaExceededError(err) {
  if (!err) return false;
  return (
    err.name === 'QuotaExceededError'
    || err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || err.code === 22
    || err.code === 1014
  );
}

export function isSecurityError(err) {
  if (!err) return false;
  return err.name === 'SecurityError' || err.code === 18;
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

export function loadStateFromStorage(storage, key = STORAGE_KEY) {
  const guard = createStorageGuard();
  let raw = null;
  try {
    if (!storage || typeof storage.getItem !== 'function') {
      throw Object.assign(new Error('Storage unavailable'), { name: 'SecurityError' });
    }
    raw = storage.getItem(key);
  } catch (err) {
    guard.status = 'restricted';
    guard.locked = false;
    guard.message = '当前浏览器处于隐私模式或受限存储环境，已切换为临时内存运行（刷新后不会保留配方记录）。';
    return { state: createDefaultState(), guard, error: err };
  }

  if (raw === null || raw === undefined || raw === '') {
    return { state: createDefaultState(), guard, error: null };
  }

  try {
    const parsed = JSON.parse(raw);
    const normalized = validateAndNormalizeState(parsed);
    if (!normalized) {
      throw new Error('Invalid state schema');
    }
    return { state: normalized, guard, error: null };
  } catch (err) {
    guard.status = 'corrupt';
    guard.locked = true;
    guard.corruptKey = key;
    guard.corruptRaw = String(raw);
    guard.message = `检测到本地存档（${key}）已损坏，已暂停自动保存以防覆盖原始数据。你可以先展开查看或导出原始数据，再决定是否重置该损坏存档。`;
    return { state: createDefaultState(), guard, error: err };
  }
}

export function saveStateToStorage(storage, state, guard, key = STORAGE_KEY) {
  if (guard?.locked) {
    return { ok: false, reason: 'corrupt-locked', guard };
  }
  const payload = JSON.stringify(state);
  try {
    if (!storage || typeof storage.setItem !== 'function') {
      throw Object.assign(new Error('Storage unavailable'), { name: 'SecurityError' });
    }
    storage.setItem(key, payload);
    if (guard && guard.status === 'quota') {
      guard.status = 'ok';
      guard.message = '';
    }
    return { ok: true, reason: 'saved', guard };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      if (guard) {
        guard.status = 'quota';
        guard.message = '本地存储空间不足，本次更改未写入浏览器，已为你保留上一份有效存档。';
      }
      return { ok: false, reason: 'quota', guard, error: err };
    }
    if (guard) {
      guard.status = 'restricted';
      guard.message = '当前浏览器处于隐私模式或受限存储环境，已切换为临时内存运行（刷新后不会保留配方记录）。';
    }
    return { ok: false, reason: 'restricted', guard, error: err };
  }
}

export function resetCorruptStorageKey(storage, guard, key = STORAGE_KEY) {
  try {
    if (storage && typeof storage.removeItem === 'function') {
      storage.removeItem(key);
    }
  } catch {
    // 忽略受限环境下的删除异常
  }
  const nextGuard = createStorageGuard();
  if (guard) {
    Object.assign(guard, nextGuard);
  }
  return nextGuard;
}

export function buildCorruptExportText(key, rawString) {
  return [
    '《脆皮捏捏工坊》损坏存档原始数据备份',
    `导出时间: ${new Date().toISOString()}`,
    `存储键名: ${key}`,
    '----------------------------------------',
    String(rawString ?? ''),
    '',
  ].join('\n');
}

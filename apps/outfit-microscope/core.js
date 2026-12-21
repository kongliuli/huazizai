/**
 * 《穿搭显微镜》纯逻辑核心模块 (ES Module)
 * 包含：繁荣主张、放大镜锚点管理、一衣多穿状态、本地取色聚类与中文色名匹配、
 * Day-1 三态存储防护（SecurityError / 损坏 JSON 锁定 / QuotaExceededError）与海报布局计算。
 */

export const STORAGE_KEY = 'huazizai.outfit_microscope.v1';
export const MAX_IMAGE_SIDE = 1200;
export const MAX_ANCHORS = 12;
export const MAX_PALETTE_COLORS = 8;

export const MANIFESTO_PRESETS = Object.freeze([
  '穿得像自己，就是最好的繁荣',
  '把日常穿成流动的画展',
  '衣橱不必大，每件都算数',
  '细节是写给自己的情书',
  '在织物纹理里安放自己的节奏',
]);

export const DEFAULT_MANIFESTO = MANIFESTO_PRESETS[0];

export const ACCESSORY_CATEGORIES = Object.freeze([
  '外套/剪裁',
  '内搭/针织',
  '丝巾/领饰',
  '耳饰/项链',
  '包袋/皮具',
  '鞋履/袜饰',
  '扣饰/面料',
  '腕表/戒指',
]);

export const SAMPLE_OUTFITS = Object.freeze([
  {
    id: 'trench-editorial',
    title: '廓形风衣 × 燕麦针织叠穿',
    subtitle: 'NO.01 · 秋日杂志感通勤廓形',
    paletteHint: '暖调沙色 · 焦糖 · 深松绿',
    defaultAnchors: [
      {
        id: 'anc-1',
        x: 0.48,
        y: 0.25,
        title: '双层真丝领巾结',
        category: '丝巾/领饰',
        material: '16 姆米真丝斜纹 · 焦糖菱格印花',
        note: '斜角对折绕颈一圈留出短尾，打破米色风衣的留白，提亮面部气色。',
      },
      {
        id: 'anc-2',
        x: 0.36,
        y: 0.44,
        title: '天然牛角双排扣与明线驳领',
        category: '扣饰/面料',
        material: '高密棉 Gabardine 防风斜纹 + 玳瑁纹牛角扣',
        note: '微落肩驳领搭配双行明线压边，自然垂坠出建筑感线条。',
      },
      {
        id: 'anc-3',
        x: 0.67,
        y: 0.61,
        title: '做旧黄铜扣马鞍包',
        category: '包袋/皮具',
        material: '植鞣小牛皮 · 焦糖棕配哑光黄铜扣',
        note: '斜挎至胯骨上方 5cm 处，和腰带扣形成金属材质呼应。',
      },
    ],
  },
  {
    id: 'blazer-vintage',
    title: '人字纹西装 × 复古珍珠丝巾',
    subtitle: 'NO.02 · 画廊午后法式复古',
    paletteHint: '松烟墨 · 雾霾蓝 · 珍珠白',
    defaultAnchors: [
      {
        id: 'anc-b1',
        x: 0.51,
        y: 0.22,
        title: '巴洛克淡水珍珠叠戴',
        category: '耳饰/项链',
        material: '异形淡水珍珠 + 18K 镀金蛇骨链',
        note: '微光泽不规则珍珠中和人字纹粗花呢的硬朗感，近看极有呼吸感。',
      },
      {
        id: 'anc-b2',
        x: 0.38,
        y: 0.42,
        title: '英伦人字纹粗花呢织理',
        category: '外套/剪裁',
        material: '75% 绵羊毛混纺人字纹 · 手工锁边',
        note: '灰蓝与炭黑双色经纬交织，在 3x 放大镜下能看清细腻的斜向肌理。',
      },
      {
        id: 'anc-b3',
        x: 0.64,
        y: 0.56,
        title: '酒红珐琅胸针与丝巾口袋巾',
        category: '丝巾/领饰',
        material: ' vintage 珐琅胸针 + 雾蓝真丝方巾',
        note: '胸袋折出不对称花瓣角，以一小抹酒红作为全身的视觉锚点。',
      },
    ],
  },
]);

export const DEFAULT_CAPSULE = Object.freeze({
  itemName: '沙色双排扣廓形风衣',
  itemNote: '100% 长绒棉斜纹 · 中长款落肩剪裁 · 四季可叠穿',
  itemSource: 'sample', // 'sample' | 'upload' | 'crop'
  mode: 3, // 2 | 3
  looks: [
    {
      id: 'look-1',
      sampleId: 'capsule-commute',
      scene: '周一通勤',
      pieces: '白衬衫 + 炭灰垂感西裤 + 乐福鞋',
      reuseNote: '敞开穿露出高腰线，用尖头皮鞋拉长比例，干练克制。',
    },
    {
      id: 'look-2',
      sampleId: 'capsule-gallery',
      scene: '周末看展',
      pieces: '条纹针织衫 + 丹宁直筒裤 + 帆布托特',
      reuseNote: '挽起袖口露出条纹边，系上真丝领巾，随性又有画廊氛围。',
    },
    {
      id: 'look-3',
      sampleId: 'capsule-dinner',
      scene: '晚间小聚',
      pieces: '墨绿真丝吊带裙 + 细跟短靴 + 珍珠耳环',
      reuseNote: '腰带在背后轻系收出弧度，风衣披肩式穿着，柔和显贵气。',
    },
  ],
});

/**
 * 常用中国传统与时尚穿搭中文色名词典
 */
export const CHINESE_COLOR_DICTIONARY = Object.freeze([
  { name: '月白', rgb: [242, 240, 234], mood: '清透克制' },
  { name: '象牙白', rgb: [246, 238, 224], mood: '温润柔和' },
  { name: '燕麦米', rgb: [219, 206, 186], mood: '松弛静奢' },
  { name: '奶油杏', rgb: [232, 212, 184], mood: '温柔奶感' },
  { name: '沙砾卡其', rgb: [194, 171, 140], mood: '摩登质感' },
  { name: '浅驼色', rgb: [186, 152, 114], mood: '暖调复古' },
  { name: '焦糖棕', rgb: [158, 92, 52], mood: '浓郁秋意' },
  { name: '琥珀棕', rgb: [132, 74, 42], mood: '沉稳暖香' },
  { name: '胡桃木', rgb: [96, 64, 48], mood: '醇厚知性' },
  { name: '可可深棕', rgb: [68, 46, 38], mood: '复古静谧' },
  { name: '陶土红', rgb: [176, 86, 68], mood: '热烈文艺' },
  { name: '勃艮第红', rgb: [122, 38, 52], mood: '优雅微醺' },
  { name: '干枯玫瑰', rgb: [188, 128, 128], mood: '柔雾浪漫' },
  { name: '珊瑚橘', rgb: [214, 120, 88], mood: '明快活力' },
  { name: '芥末黄', rgb: [198, 162, 68], mood: '复古俏皮' },
  { name: '黄铜金', rgb: [184, 146, 82], mood: '金属精致' },
  { name: '鼠尾草绿', rgb: [148, 166, 142], mood: '清冷森系' },
  { name: '橄榄绿', rgb: [104, 118, 74], mood: '自然率性' },
  { name: '松柏深绿', rgb: [44, 76, 64], mood: '深邃静奢' },
  { name: '雾霾蓝', rgb: [122, 146, 168], mood: '知性清冷' },
  { name: '牛仔靛蓝', rgb: [68, 96, 132], mood: '经典丹宁' },
  { name: '午夜藏青', rgb: [38, 52, 78], mood: '利落学院' },
  { name: '烟灰紫', rgb: [134, 116, 138], mood: '神秘优雅' },
  { name: '冷银灰', rgb: [174, 178, 182], mood: '极简现代' },
  { name: '水泥灰', rgb: [122, 124, 126], mood: '中性都市' },
  { name: '炭灰', rgb: [72, 74, 78], mood: '高级克制' },
  { name: '松烟墨', rgb: [34, 34, 36], mood: '廓形锋芒' },
]);

export function clamp(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeManifesto(text) {
  if (typeof text !== 'string') return DEFAULT_MANIFESTO;
  const cleaned = text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 60);
  return cleaned || DEFAULT_MANIFESTO;
}

export function formatAnchorIndex(index) {
  return String(index + 1).padStart(2, '0');
}

export function createDefaultState() {
  const firstSample = SAMPLE_OUTFITS[0];
  return {
    version: 1,
    activeTab: 'microscope', // 'microscope' | 'capsule' | 'palette'
    manifesto: DEFAULT_MANIFESTO,
    microscope: {
      sampleId: firstSample.id,
      customPhoto: null, // compressed data URL or null
      zoom: 3, // 2 | 3 | 4
      loupeShape: 'circle', // 'circle' | 'square'
      selectedAnchorId: firstSample.defaultAnchors[0].id,
      anchors: firstSample.defaultAnchors.map((a) => ({ ...a })),
    },
    capsule: {
      itemName: DEFAULT_CAPSULE.itemName,
      itemNote: DEFAULT_CAPSULE.itemNote,
      itemSource: DEFAULT_CAPSULE.itemSource,
      itemImage: null,
      mode: DEFAULT_CAPSULE.mode,
      looks: DEFAULT_CAPSULE.looks.map((look) => ({ ...look, customPhoto: null })),
    },
    palette: {
      sampleId: firstSample.id,
      customPhoto: null,
      eyedropperActive: false,
      colors: [], // populated from image extraction
    },
  };
}

/**
 * 校验并归一化状态对象（损坏结构直接返回 null）
 */
export function validateAndNormalizeState(rawObj) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
    return null;
  }
  const base = createDefaultState();
  const validTabs = ['microscope', 'capsule', 'palette'];
  const activeTab = validTabs.includes(rawObj.activeTab) ? rawObj.activeTab : base.activeTab;
  const manifesto = typeof rawObj.manifesto === 'string' && rawObj.manifesto.trim()
    ? sanitizeManifesto(rawObj.manifesto)
    : base.manifesto;

  // Microscope
  const rawMicro = rawObj.microscope;
  if (rawMicro !== undefined && (typeof rawMicro !== 'object' || rawMicro === null || Array.isArray(rawMicro))) {
    return null;
  }
  const sampleIds = SAMPLE_OUTFITS.map((s) => s.id);
  const microSampleId = rawMicro && sampleIds.includes(rawMicro.sampleId)
    ? rawMicro.sampleId
    : base.microscope.sampleId;
  const zoom = rawMicro && [2, 3, 4].includes(Number(rawMicro.zoom)) ? Number(rawMicro.zoom) : base.microscope.zoom;
  const loupeShape = rawMicro && (rawMicro.loupeShape === 'square' || rawMicro.loupeShape === 'circle')
    ? rawMicro.loupeShape
    : base.microscope.loupeShape;

  let anchors = base.microscope.anchors;
  if (rawMicro && Array.isArray(rawMicro.anchors)) {
    anchors = rawMicro.anchors
      .filter((a) => a && typeof a === 'object')
      .slice(0, MAX_ANCHORS)
      .map((a, idx) => ({
        id: typeof a.id === 'string' && a.id.trim() ? a.id.trim() : `anc-${idx + 1}`,
        x: clamp(a.x, 0.04, 0.96),
        y: clamp(a.y, 0.04, 0.96),
        title: typeof a.title === 'string' ? a.title.slice(0, 32) : `细节 ${formatAnchorIndex(idx)}`,
        category: typeof a.category === 'string' && a.category ? a.category.slice(0, 20) : ACCESSORY_CATEGORIES[0],
        material: typeof a.material === 'string' ? a.material.slice(0, 60) : '',
        note: typeof a.note === 'string' ? a.note.slice(0, 140) : '',
      }));
  }
  const selectedAnchorId = rawMicro && typeof rawMicro.selectedAnchorId === 'string'
    && anchors.some((a) => a.id === rawMicro.selectedAnchorId)
    ? rawMicro.selectedAnchorId
    : (anchors[0]?.id || null);

  // Capsule
  const rawCap = rawObj.capsule;
  if (rawCap !== undefined && (typeof rawCap !== 'object' || rawCap === null || Array.isArray(rawCap))) {
    return null;
  }
  const capMode = rawCap && (Number(rawCap.mode) === 2 || Number(rawCap.mode) === 3) ? Number(rawCap.mode) : 3;
  const looks = base.capsule.looks.map((defLook, idx) => {
    const src = rawCap && Array.isArray(rawCap.looks) && rawCap.looks[idx] && typeof rawCap.looks[idx] === 'object'
      ? rawCap.looks[idx]
      : null;
    return {
      id: defLook.id,
      sampleId: defLook.sampleId,
      scene: src && typeof src.scene === 'string' ? src.scene.slice(0, 24) : defLook.scene,
      pieces: src && typeof src.pieces === 'string' ? src.pieces.slice(0, 80) : defLook.pieces,
      reuseNote: src && typeof src.reuseNote === 'string' ? src.reuseNote.slice(0, 120) : defLook.reuseNote,
      customPhoto: src && typeof src.customPhoto === 'string' && src.customPhoto.startsWith('data:image/')
        ? src.customPhoto
        : null,
    };
  });

  // Palette
  const rawPal = rawObj.palette;
  if (rawPal !== undefined && (typeof rawPal !== 'object' || rawPal === null || Array.isArray(rawPal))) {
    return null;
  }
  const palColors = rawPal && Array.isArray(rawPal.colors)
    ? rawPal.colors
      .filter((c) => c && typeof c === 'object' && Array.isArray(c.rgb) && c.rgb.length === 3)
      .slice(0, MAX_PALETTE_COLORS)
      .map((c, idx) => {
        const rgb = c.rgb.map((v) => Math.round(clamp(v, 0, 255)));
        const matched = matchChineseColorName(rgb);
        return {
          id: typeof c.id === 'string' && c.id ? c.id : `col-${idx + 1}`,
          rgb,
          hex: rgbToHex(rgb),
          ratio: clamp(c.ratio ?? 0.1, 0.01, 1),
          role: typeof c.role === 'string' ? c.role : (idx === 0 ? '主色' : idx <= 2 ? '辅色' : '点缀色'),
          name: typeof c.name === 'string' && c.name.trim() ? c.name.trim().slice(0, 16) : matched.name,
          source: c.source === 'eyedropper' ? 'eyedropper' : 'auto',
        };
      })
    : [];

  return {
    version: 1,
    activeTab,
    manifesto,
    microscope: {
      sampleId: microSampleId,
      customPhoto: rawMicro && typeof rawMicro.customPhoto === 'string' && rawMicro.customPhoto.startsWith('data:image/')
        ? rawMicro.customPhoto
        : null,
      zoom,
      loupeShape,
      selectedAnchorId,
      anchors,
    },
    capsule: {
      itemName: rawCap && typeof rawCap.itemName === 'string' ? rawCap.itemName.slice(0, 36) : base.capsule.itemName,
      itemNote: rawCap && typeof rawCap.itemNote === 'string' ? rawCap.itemNote.slice(0, 80) : base.capsule.itemNote,
      itemSource: rawCap && ['sample', 'upload', 'crop'].includes(rawCap.itemSource) ? rawCap.itemSource : 'sample',
      itemImage: rawCap && typeof rawCap.itemImage === 'string' && rawCap.itemImage.startsWith('data:image/')
        ? rawCap.itemImage
        : null,
      mode: capMode,
      looks,
    },
    palette: {
      sampleId: rawPal && sampleIds.includes(rawPal.sampleId) ? rawPal.sampleId : base.palette.sampleId,
      customPhoto: rawPal && typeof rawPal.customPhoto === 'string' && rawPal.customPhoto.startsWith('data:image/')
        ? rawPal.customPhoto
        : null,
      eyedropperActive: false,
      colors: palColors,
    },
  };
}

/* ============================================================================
 * 模块一：放大镜锚点纯逻辑
 * ========================================================================== */

export function addAnchor(anchors, x, y, overrides = {}) {
  const list = Array.isArray(anchors) ? anchors.map((a) => ({ ...a })) : [];
  if (list.length >= MAX_ANCHORS) {
    return { anchors: list, added: null, limitReached: true };
  }
  const nextIdx = list.length;
  const id = overrides.id || `anc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const added = {
    id,
    x: clamp(x, 0.04, 0.96),
    y: clamp(y, 0.04, 0.96),
    title: overrides.title || `细节亮点 ${formatAnchorIndex(nextIdx)}`,
    category: overrides.category || ACCESSORY_CATEGORIES[0],
    material: overrides.material || '',
    note: overrides.note || '',
  };
  list.push(added);
  return { anchors: list, added, limitReached: false };
}

export function updateAnchor(anchors, id, patch) {
  return (anchors || []).map((a) => {
    if (a.id !== id) return { ...a };
    return {
      ...a,
      x: patch.x !== undefined ? clamp(patch.x, 0.04, 0.96) : a.x,
      y: patch.y !== undefined ? clamp(patch.y, 0.04, 0.96) : a.y,
      title: patch.title !== undefined ? String(patch.title).slice(0, 32) : a.title,
      category: patch.category !== undefined ? String(patch.category).slice(0, 20) : a.category,
      material: patch.material !== undefined ? String(patch.material).slice(0, 60) : a.material,
      note: patch.note !== undefined ? String(patch.note).slice(0, 140) : a.note,
    };
  });
}

export function removeAnchor(anchors, id) {
  const next = (anchors || []).filter((a) => a.id !== id).map((a) => ({ ...a }));
  const nextSelectedId = next[0]?.id || null;
  return { anchors: next, nextSelectedId };
}

export function computeLoupeCropRect(imgWidth, imgHeight, normX, normY, zoom = 3) {
  const safeZoom = [2, 3, 4].includes(Number(zoom)) ? Number(zoom) : 3;
  const baseSide = Math.min(imgWidth, imgHeight) / safeZoom;
  const side = Math.max(24, Math.min(baseSide, imgWidth, imgHeight));
  const cx = clamp(normX, 0, 1) * imgWidth;
  const cy = clamp(normY, 0, 1) * imgHeight;
  const sx = clamp(cx - side / 2, 0, Math.max(0, imgWidth - side));
  const sy = clamp(cy - side / 2, 0, Math.max(0, imgHeight - side));
  return { sx, sy, sw: side, sh: side };
}

/* ============================================================================
 * 模块二：一衣多穿纯逻辑
 * ========================================================================== */

export function setCapsuleMode(capsule, mode) {
  const nextMode = Number(mode) === 2 ? 2 : 3;
  return { ...capsule, mode: nextMode };
}

export function getVisibleCapsuleLooks(capsule) {
  const count = Number(capsule?.mode) === 2 ? 2 : 3;
  return (capsule?.looks || []).slice(0, count);
}

export function updateCapsuleLook(capsule, lookId, patch) {
  return {
    ...capsule,
    looks: (capsule.looks || []).map((look) => {
      if (look.id !== lookId) return { ...look };
      return {
        ...look,
        scene: patch.scene !== undefined ? String(patch.scene).slice(0, 24) : look.scene,
        pieces: patch.pieces !== undefined ? String(patch.pieces).slice(0, 80) : look.pieces,
        reuseNote: patch.reuseNote !== undefined ? String(patch.reuseNote).slice(0, 120) : look.reuseNote,
        customPhoto: patch.customPhoto !== undefined ? patch.customPhoto : look.customPhoto,
      };
    }),
  };
}

/* ============================================================================
 * 模块三：穿搭调色盘（取色聚类、相近色合并、中文色名、排序与吸管）
 * ========================================================================== */

export function rgbToHex([r, g, b]) {
  const toHex = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function formatRgbString([r, g, b]) {
  return `RGB(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

export function colorDistanceSq(a, b) {
  // 加权欧氏距离，更贴近人眼对红/绿/蓝的感知
  const rMean = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
}

export function matchChineseColorName(rgb) {
  let best = CHINESE_COLOR_DICTIONARY[0];
  let bestDist = Infinity;
  for (const entry of CHINESE_COLOR_DICTIONARY) {
    const d = colorDistanceSq(rgb, entry.rgb);
    if (d < bestDist) {
      bestDist = d;
      best = entry;
    }
  }
  return { name: best.name, mood: best.mood };
}

export function isLightColor([r, g, b]) {
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 158;
}

/**
 * 本地 K-means 聚类 + 相近色合并取色引擎
 * @param {Uint8ClampedArray|number[]} rgbaData - Canvas getImageData().data
 * @param {object} options
 * @returns {Array<{id, rgb, hex, ratio, role, name, source}>}
 */
export function extractPaletteFromPixels(rgbaData, options = {}) {
  const maxColors = clamp(options.maxColors ?? 5, 3, MAX_PALETTE_COLORS);
  const sampleStep = Math.max(1, options.sampleStep ?? 4);
  const mergeThresholdSq = options.mergeThresholdSq ?? 2600; // 约等效 RGB 距离 ~28

  const pixels = [];
  const totalPixels = Math.floor((rgbaData?.length || 0) / 4);
  const stride = Math.max(1, Math.floor(totalPixels / 2500)) * sampleStep;

  for (let i = 0; i < totalPixels; i += stride) {
    const off = i * 4;
    const a = rgbaData[off + 3];
    if (a < 180) continue;
    const r = rgbaData[off];
    const g = rgbaData[off + 1];
    const b = rgbaData[off + 2];
    pixels.push([r, g, b]);
  }

  if (pixels.length === 0) {
    return [
      { id: 'col-1', rgb: [219, 206, 186], hex: '#DBCEBA', ratio: 0.45, role: '主色', name: '燕麦米', source: 'auto' },
      { id: 'col-2', rgb: [158, 92, 52], hex: '#9E5C34', ratio: 0.35, role: '辅色', name: '焦糖棕', source: 'auto' },
      { id: 'col-3', rgb: [44, 76, 64], hex: '#2C4C40', ratio: 0.20, role: '点缀色', name: '松柏深绿', source: 'auto' },
    ];
  }

  // 确定性 K-means++ 风格初始化（不依赖 Math.random，确保测试与渲染稳定）
  const k = Math.min(maxColors + 2, pixels.length);
  const centroids = [pixels[0].slice()];
  while (centroids.length < k) {
    let farthest = pixels[0];
    let maxDist = -1;
    for (let i = 0; i < pixels.length; i++) {
      let minD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const d = colorDistanceSq(pixels[i], centroids[c]);
        if (d < minD) minD = d;
      }
      if (minD > maxDist) {
        maxDist = minD;
        farthest = pixels[i];
      }
    }
    if (maxDist <= 0) break;
    centroids.push(farthest.slice());
  }

  const assignments = new Int32Array(pixels.length);
  const counts = new Int32Array(centroids.length);

  for (let iter = 0; iter < 8; iter++) {
    counts.fill(0);
    const sums = centroids.map(() => [0, 0, 0]);
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const d = colorDistanceSq(p, centroids[c]);
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      assignments[i] = bestC;
      counts[bestC]++;
      sums[bestC][0] += p[0];
      sums[bestC][1] += p[1];
      sums[bestC][2] += p[2];
    }
    for (let c = 0; c < centroids.length; c++) {
      if (counts[c] > 0) {
        centroids[c][0] = sums[c][0] / counts[c];
        centroids[c][1] = sums[c][1] / counts[c];
        centroids[c][2] = sums[c][2] / counts[c];
      }
    }
  }

  // 汇总并按占比降序排序
  let clusters = centroids
    .map((rgb, idx) => ({
      rgb: rgb.map((v) => Math.round(clamp(v, 0, 255))),
      count: counts[idx],
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  // 合并相近色
  const merged = [];
  for (const cluster of clusters) {
    let found = null;
    for (const target of merged) {
      if (colorDistanceSq(cluster.rgb, target.rgb) <= mergeThresholdSq) {
        found = target;
        break;
      }
    }
    if (found) {
      const total = found.count + cluster.count;
      found.rgb = [
        Math.round((found.rgb[0] * found.count + cluster.rgb[0] * cluster.count) / total),
        Math.round((found.rgb[1] * found.count + cluster.rgb[1] * cluster.count) / total),
        Math.round((found.rgb[2] * found.count + cluster.rgb[2] * cluster.count) / total),
      ];
      found.count = total;
    } else {
      merged.push({ rgb: cluster.rgb.slice(), count: cluster.count });
    }
  }

  merged.sort((a, b) => b.count - a.count);
  const top = merged.slice(0, maxColors);
  const sumCount = top.reduce((acc, c) => acc + c.count, 0) || 1;

  return assignPaletteRoles(
    top.map((c, idx) => {
      const matched = matchChineseColorName(c.rgb);
      return {
        id: `col-${idx + 1}`,
        rgb: c.rgb,
        hex: rgbToHex(c.rgb),
        ratio: c.count / sumCount,
        role: '辅色',
        name: matched.name,
        source: 'auto',
      };
    }),
  );
}

export function assignPaletteRoles(colors) {
  const list = (colors || []).map((c) => ({ ...c }));
  const total = list.reduce((s, c) => s + (c.ratio > 0 ? c.ratio : 0.05), 0) || 1;
  return list.map((c, idx) => ({
    ...c,
    ratio: (c.ratio > 0 ? c.ratio : 0.05) / total,
    role: idx === 0 ? '主色' : idx <= 2 ? '辅色' : '点缀色',
  }));
}

export function addEyedropperColor(colors, rgb) {
  const safeRgb = rgb.map((v) => Math.round(clamp(v, 0, 255)));
  const hex = rgbToHex(safeRgb);
  const list = (colors || []).map((c) => ({ ...c }));
  const exists = list.find((c) => c.hex === hex);
  if (exists) {
    return { colors: list, added: exists, duplicate: true };
  }
  const matched = matchChineseColorName(safeRgb);
  const newItem = {
    id: `col-drop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    rgb: safeRgb,
    hex,
    ratio: 0.08,
    role: '点缀色',
    name: matched.name,
    source: 'eyedropper',
  };
  if (list.length >= MAX_PALETTE_COLORS) {
    list[list.length - 1] = newItem;
  } else {
    list.push(newItem);
  }
  return { colors: assignPaletteRoles(list), added: newItem, duplicate: false };
}

export function reorderPaletteColors(colors, fromIndex, toIndex) {
  const list = (colors || []).map((c) => ({ ...c }));
  if (fromIndex < 0 || fromIndex >= list.length || toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) {
    return list;
  }
  const [moved] = list.splice(fromIndex, 1);
  list.splice(toIndex, 0, moved);
  return assignPaletteRoles(list);
}

export function removePaletteColor(colors, id) {
  const list = (colors || []).filter((c) => c.id !== id).map((c) => ({ ...c }));
  if (list.length === 0) return colors; // 至少保留 1 个色块
  return assignPaletteRoles(list);
}

export function renamePaletteColor(colors, id, name) {
  return (colors || []).map((c) => (c.id === id ? { ...c, name: String(name).trim().slice(0, 16) || c.name } : { ...c }));
}

export function deriveMoodKeywords(colors) {
  const seen = new Set();
  const moods = [];
  for (const c of colors || []) {
    const matched = matchChineseColorName(c.rgb);
    if (!seen.has(matched.mood)) {
      seen.add(matched.mood);
      moods.push(matched.mood);
    }
    if (moods.length >= 3) break;
  }
  return moods.length ? moods : ['静奢日常', '松弛有序', '温柔质感'];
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

/**
 * 读取本地存储，严格区分三态：
 * 1) SecurityError -> restricted（降级内存运行，无重置按钮）
 * 2) 损坏 JSON/结构 -> corrupt（锁定 STORAGE_KEY 禁止覆盖，保留原始字符串供折叠查看与 .txt 导出）
 * 3) 正常/空 -> ok
 */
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
    guard.message = '当前浏览器处于隐私模式或受限存储环境，已切换为临时内存运行（刷新后不会保留记录）。';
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

/**
 * 写入本地存储：
 * - 若损坏锁定（guard.locked === true），严禁覆盖损坏键
 * - 若触发 QuotaExceededError，中止本次写入、保留原有存档并返回 quota 提示
 * - 若触发 SecurityError，静默降级内存模式并更新 guard.status = 'restricted'
 */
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
        guard.message = '本地存储空间不足，本次更改未写入浏览器，已为你保留上一份有效存档。建议减少高分辨率照片或导出海报保存。';
      }
      return { ok: false, reason: 'quota', guard, error: err };
    }
    if (isSecurityError(err) || true) {
      if (guard) {
        guard.status = 'restricted';
        guard.message = '当前浏览器处于隐私模式或受限存储环境，已切换为临时内存运行（刷新后不会保留记录）。';
      }
      return { ok: false, reason: 'restricted', guard, error: err };
    }
  }
}

/**
 * 仅清除指定的损坏键，绝不调用 localStorage.clear()，保留其他无关记录
 */
export function resetCorruptStorageKey(storage, guard, key = STORAGE_KEY) {
  try {
    if (storage && typeof storage.removeItem === 'function') {
      storage.removeItem(key);
    }
  } catch {
    // 忽略删除时可能的受限异常
  }
  const nextGuard = createStorageGuard();
  if (guard) {
    Object.assign(guard, nextGuard);
  }
  return nextGuard;
}

export function buildCorruptExportText(key, rawString) {
  return [
    '《穿搭显微镜》损坏存档原始数据备份',
    `导出时间: ${new Date().toISOString()}`,
    `存储键名: ${key}`,
    '----------------------------------------',
    String(rawString ?? ''),
    '',
  ].join('\n');
}

/* ============================================================================
 * 海报布局几何计算（纯函数，便于单测）
 * ========================================================================== */

export function computeMicroscopePosterLayout(anchorCount) {
  const count = clamp(anchorCount, 1, 6);
  const width = 1080;
  const headerH = 140;
  const mainPhotoBox = { x: 64, y: 164, w: 540, h: 720 };
  const loupeBox = { x: 644, y: 164, w: 372, h: 372 };
  const listStartY = 564;
  const rowH = count <= 3 ? 102 : 76;
  const footerH = 128;
  const height = Math.max(1080, listStartY + count * rowH + footerH + 36);
  return { width, height, headerH, mainPhotoBox, loupeBox, listStartY, rowH, footerH };
}

export function computeCapsulePosterLayout(mode = 3) {
  const cols = Number(mode) === 2 ? 2 : 3;
  const width = 1200;
  const height = 1040;
  const marginX = 56;
  const gap = 28;
  const colW = Math.floor((width - marginX * 2 - gap * (cols - 1)) / cols);
  const cards = [];
  for (let i = 0; i < cols; i++) {
    cards.push({
      x: marginX + i * (colW + gap),
      y: 248,
      w: colW,
      h: 620,
      photoH: 410,
    });
  }
  return { width, height, cols, cards, anchorBadge: { x: marginX, y: 120, w: width - marginX * 2, h: 104 } };
}

export function computePalettePosterLayout(colorCount) {
  const count = clamp(colorCount, 1, MAX_PALETTE_COLORS);
  const width = 1080;
  const photoBox = { x: 72, y: 156, w: 936, h: 620 };
  const barBox = { x: 72, y: 800, w: 936, h: 56 };
  const swatchCols = count <= 4 ? count : Math.ceil(count / 2);
  const swatchRows = count <= 4 ? 1 : 2;
  const footerH = 136;
  const height = 886 + swatchRows * 144 + footerH;
  return { width, height, photoBox, barBox, swatchCols, swatchRows, footerH };
}

export function computeCompressedDimensions(width, height, maxSide = MAX_IMAGE_SIDE) {
  if (!width || !height) return { width: maxSide, height: maxSide };
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width: Math.round(width), height: Math.round(height) };
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

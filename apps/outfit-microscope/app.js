/**
 * 《穿搭显微镜》交互控制与 Canvas 绘图模块
 */
import {
  ACCESSORY_CATEGORIES,
  DEFAULT_CAPSULE,
  MANIFESTO_PRESETS,
  MAX_ANCHORS,
  MAX_IMAGE_SIDE,
  SAMPLE_OUTFITS,
  STORAGE_KEY,
  addAnchor,
  addEyedropperColor,
  buildCorruptExportText,
  clamp,
  computeCapsulePosterLayout,
  computeCompressedDimensions,
  computeLoupeCropRect,
  computeMicroscopePosterLayout,
  computePalettePosterLayout,
  deriveMoodKeywords,
  extractPaletteFromPixels,
  formatAnchorIndex,
  formatRgbString,
  getVisibleCapsuleLooks,
  isLightColor,
  loadStateFromStorage,
  removeAnchor,
  removePaletteColor,
  renamePaletteColor,
  reorderPaletteColors,
  resetCorruptStorageKey,
  sanitizeManifesto,
  saveStateToStorage,
  setCapsuleMode,
  updateAnchor,
  updateCapsuleLook,
} from './core.js';

function getSafeLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/* ============================================================================
 * 高品质程序化编辑部风穿搭插画（含织物经纬肌理、纽扣、丝巾印花、金属高光）
 * ========================================================================== */

function drawEditorialBackdrop(ctx, w, h, topCol, botCol, archCol) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 柔和画廊拱门光影
  ctx.save();
  ctx.fillStyle = archCol;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.34, w * 0.38, Math.PI, 0);
  ctx.lineTo(w * 0.88, h * 0.94);
  ctx.lineTo(w * 0.12, h * 0.94);
  ctx.closePath();
  ctx.fill();

  // 细微纸感颗粒线
  ctx.strokeStyle = 'rgba(42, 34, 24, 0.035)';
  ctx.lineWidth = 1;
  for (let y = 24; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTrenchEditorial(ctx, w, h) {
  drawEditorialBackdrop(ctx, w, h, '#EFE7D8', '#DFD3BE', 'rgba(255, 250, 242, 0.55)');

  // 人物轮廓（极简时装插画颈部与头部剪影）
  ctx.save();
  ctx.fillStyle = '#E6C9B1';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.11, w * 0.075, h * 0.065, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.455, h * 0.15, w * 0.09, h * 0.09);

  // 燕麦针织高领内搭 + 细密罗纹纹理
  ctx.fillStyle = '#E6DAC6';
  ctx.beginPath();
  ctx.roundRect(w * 0.38, h * 0.21, w * 0.24, h * 0.46, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(134, 114, 88, 0.28)';
  ctx.lineWidth = 1.6;
  for (let x = w * 0.395; x <= w * 0.605; x += 7) {
    ctx.beginPath();
    ctx.moveTo(x, h * 0.22);
    ctx.lineTo(x, h * 0.66);
    ctx.stroke();
  }

  // 深松绿垂感长裤
  ctx.fillStyle = '#2E4A3E';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.66);
  ctx.lineTo(w * 0.66, h * 0.66);
  ctx.lineTo(w * 0.69, h * 0.96);
  ctx.lineTo(w * 0.52, h * 0.96);
  ctx.lineTo(w * 0.5, h * 0.74);
  ctx.lineTo(w * 0.48, h * 0.96);
  ctx.lineTo(w * 0.31, h * 0.96);
  ctx.closePath();
  ctx.fill();

  // 廓形沙色风衣主体
  ctx.fillStyle = '#C8B08E';
  ctx.beginPath();
  ctx.moveTo(w * 0.35, h * 0.23);
  ctx.quadraticCurveTo(w * 0.22, h * 0.26, w * 0.18, h * 0.37);
  ctx.lineTo(w * 0.14, h * 0.75);
  ctx.lineTo(w * 0.26, h * 0.76);
  ctx.lineTo(w * 0.29, h * 0.48);
  ctx.lineTo(w * 0.25, h * 0.88);
  ctx.lineTo(w * 0.45, h * 0.88);
  ctx.lineTo(w * 0.45, h * 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.65, h * 0.23);
  ctx.quadraticCurveTo(w * 0.78, h * 0.26, w * 0.82, h * 0.37);
  ctx.lineTo(w * 0.86, h * 0.75);
  ctx.lineTo(w * 0.74, h * 0.76);
  ctx.lineTo(w * 0.71, h * 0.48);
  ctx.lineTo(w * 0.75, h * 0.88);
  ctx.lineTo(w * 0.55, h * 0.88);
  ctx.lineTo(w * 0.55, h * 0.25);
  ctx.closePath();
  ctx.fill();

  // Gabardine 斜纹面料肌理（放大 3x-4x 清晰可见）
  ctx.save();
  ctx.beginPath();
  ctx.rect(w * 0.14, h * 0.23, w * 0.72, h * 0.65);
  ctx.clip();
  ctx.strokeStyle = 'rgba(112, 86, 54, 0.14)';
  ctx.lineWidth = 1.2;
  for (let i = -h; i < w + h; i += 9) {
    ctx.beginPath();
    ctx.moveTo(i, h * 0.23);
    ctx.lineTo(i - h * 0.38, h * 0.88);
    ctx.stroke();
  }
  ctx.restore();

  // 建筑感大驳领 + 双行明线压边
  ctx.fillStyle = '#D3BE9E';
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.24);
  ctx.lineTo(w * 0.27, h * 0.38);
  ctx.lineTo(w * 0.35, h * 0.52);
  ctx.lineTo(w * 0.45, h * 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.58, h * 0.24);
  ctx.lineTo(w * 0.73, h * 0.38);
  ctx.lineTo(w * 0.65, h * 0.52);
  ctx.lineTo(w * 0.55, h * 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#8F714C';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w * 0.29, h * 0.38, w * 0.14, h * 0.12);
  ctx.setLineDash([]);

  // 玳瑁牛角双排扣（带 4 孔缝线）
  const buttons = [
    [0.37, 0.43], [0.37, 0.53], [0.37, 0.63],
    [0.61, 0.43], [0.61, 0.53], [0.61, 0.63],
  ];
  for (const [bx, by] of buttons) {
    const cx = w * bx;
    const cy = h * by;
    ctx.fillStyle = '#4E311E';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8C542D';
    ctx.beginPath();
    ctx.arc(cx - 2.5, cy - 2.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#DFC7A2';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 3);
    ctx.lineTo(cx + 3, cy + 3);
    ctx.moveTo(cx + 3, cy - 3);
    ctx.lineTo(cx - 3, cy + 3);
    ctx.stroke();
  }

  // 焦糖菱格真丝领巾
  ctx.fillStyle = '#9D4F2D';
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.21);
  ctx.quadraticCurveTo(w * 0.5, h * 0.25, w * 0.58, h * 0.21);
  ctx.lineTo(w * 0.56, h * 0.29);
  ctx.lineTo(w * 0.49, h * 0.36);
  ctx.lineTo(w * 0.43, h * 0.29);
  ctx.closePath();
  ctx.fill();

  // 领巾菱格印花与金色滚边
  ctx.strokeStyle = '#F2DEC0';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const dx = w * 0.455 + col * 18;
      const dy = h * 0.235 + row * 16;
      ctx.beginPath();
      ctx.moveTo(dx, dy - 5);
      ctx.lineTo(dx + 5, dy);
      ctx.lineTo(dx, dy + 5);
      ctx.lineTo(dx - 5, dy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 焦糖植鞣马鞍包 + 黄铜扣
  ctx.strokeStyle = '#6A3A1E';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.25);
  ctx.lineTo(w * 0.67, h * 0.56);
  ctx.stroke();

  ctx.fillStyle = '#8F4C28';
  ctx.beginPath();
  ctx.roundRect(w * 0.59, h * 0.55, w * 0.17, h * 0.14, [10, 10, 42, 42]);
  ctx.fill();
  ctx.strokeStyle = '#C89252';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(w * 0.602, h * 0.562, w * 0.146, h * 0.116, [8, 8, 36, 36]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 黄铜包扣高光
  ctx.fillStyle = '#D4A857';
  ctx.beginPath();
  ctx.roundRect(w * 0.658, h * 0.612, w * 0.036, h * 0.036, 6);
  ctx.fill();
  ctx.fillStyle = '#FFF3D4';
  ctx.fillRect(w * 0.664, h * 0.618, 6, 12);

  ctx.restore();
}

function drawBlazerVintage(ctx, w, h) {
  drawEditorialBackdrop(ctx, w, h, '#EAE7E0', '#D7D5CE', 'rgba(255, 253, 249, 0.62)');
  ctx.save();

  // 头部与颈部极简轮廓
  ctx.fillStyle = '#E8CCB4';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.11, w * 0.072, h * 0.062, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.458, h * 0.15, w * 0.084, h * 0.085);

  // 月白真丝衬衫内搭
  ctx.fillStyle = '#F5F2EA';
  ctx.beginPath();
  ctx.roundRect(w * 0.37, h * 0.21, w * 0.26, h * 0.5, 16);
  ctx.fill();

  // 雾霾蓝牛仔阔腿裤
  ctx.fillStyle = '#5D7B96';
  ctx.fillRect(w * 0.33, h * 0.68, w * 0.34, h * 0.28);
  ctx.strokeStyle = 'rgba(235, 242, 248, 0.22)';
  ctx.lineWidth = 1.4;
  for (let x = w * 0.35; x < w * 0.66; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, h * 0.68);
    ctx.lineTo(x, h * 0.96);
    ctx.stroke();
  }

  // 松烟灰蓝人字纹西装外套
  ctx.fillStyle = '#363C44';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.22);
  ctx.lineTo(w * 0.19, h * 0.30);
  ctx.lineTo(w * 0.15, h * 0.72);
  ctx.lineTo(w * 0.26, h * 0.73);
  ctx.lineTo(w * 0.29, h * 0.48);
  ctx.lineTo(w * 0.27, h * 0.76);
  ctx.lineTo(w * 0.47, h * 0.76);
  ctx.lineTo(w * 0.47, h * 0.32);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.66, h * 0.22);
  ctx.lineTo(w * 0.81, h * 0.30);
  ctx.lineTo(w * 0.85, h * 0.72);
  ctx.lineTo(w * 0.74, h * 0.73);
  ctx.lineTo(w * 0.71, h * 0.48);
  ctx.lineTo(w * 0.73, h * 0.76);
  ctx.lineTo(w * 0.53, h * 0.76);
  ctx.lineTo(w * 0.53, h * 0.32);
  ctx.closePath();
  ctx.fill();

  // 人字纹粗花呢织理（放大镜下呈现精致锯齿织纹）
  ctx.save();
  ctx.beginPath();
  ctx.rect(w * 0.15, h * 0.22, w * 0.70, h * 0.54);
  ctx.clip();
  ctx.strokeStyle = 'rgba(164, 182, 200, 0.28)';
  ctx.lineWidth = 1.4;
  for (let y = h * 0.22; y < h * 0.76; y += 10) {
    ctx.beginPath();
    for (let x = w * 0.15; x < w * 0.85; x += 14) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + 7, y + 5);
      ctx.lineTo(x + 14, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 西装驳领
  ctx.fillStyle = '#474F59';
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.23);
  ctx.lineTo(w * 0.31, h * 0.38);
  ctx.lineTo(w * 0.46, h * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.58, h * 0.23);
  ctx.lineTo(w * 0.69, h * 0.38);
  ctx.lineTo(w * 0.54, h * 0.48);
  ctx.closePath();
  ctx.fill();

  // 巴洛克淡水珍珠项链 + 金色细链
  ctx.strokeStyle = '#D4AF5A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.19, w * 0.082, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const pearlCount = 9;
  for (let i = 0; i < pearlCount; i++) {
    const angle = 0.22 * Math.PI + (i / (pearlCount - 1)) * 0.56 * Math.PI;
    const px = w * 0.5 + Math.cos(angle) * w * 0.072;
    const py = h * 0.175 + Math.sin(angle) * w * 0.072;
    ctx.fillStyle = '#F7F3EA';
    ctx.beginPath();
    ctx.ellipse(px, py, 6.2, 5.2, i * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px - 2, py - 1.8, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 胸袋雾蓝丝巾 + 酒红珐琅胸针
  ctx.fillStyle = '#8FAAC2';
  ctx.beginPath();
  ctx.moveTo(w * 0.60, h * 0.56);
  ctx.lineTo(w * 0.63, h * 0.51);
  ctx.lineTo(w * 0.66, h * 0.54);
  ctx.lineTo(w * 0.69, h * 0.52);
  ctx.lineTo(w * 0.70, h * 0.56);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#862738';
  ctx.beginPath();
  ctx.arc(w * 0.64, h * 0.575, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#DFBC74';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#F4D8C6';
  ctx.beginPath();
  ctx.arc(w * 0.64, h * 0.575, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCoreTrenchItem(ctx, w, h) {
  ctx.fillStyle = '#F3ECE0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(45, 38, 30, 0.1)';
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.save();
  ctx.fillStyle = '#C8B08E';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.16);
  ctx.lineTo(w * 0.16, h * 0.30);
  ctx.lineTo(w * 0.12, h * 0.76);
  ctx.lineTo(w * 0.26, h * 0.76);
  ctx.lineTo(w * 0.28, h * 0.45);
  ctx.lineTo(w * 0.24, h * 0.88);
  ctx.lineTo(w * 0.76, h * 0.88);
  ctx.lineTo(w * 0.72, h * 0.45);
  ctx.lineTo(w * 0.74, h * 0.76);
  ctx.lineTo(w * 0.88, h * 0.76);
  ctx.lineTo(w * 0.84, h * 0.30);
  ctx.lineTo(w * 0.66, h * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D8C5A6';
  ctx.beginPath();
  ctx.moveTo(w * 0.38, h * 0.16);
  ctx.lineTo(w * 0.5, h * 0.36);
  ctx.lineTo(w * 0.62, h * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#4E311E';
  for (const y of [0.42, 0.54, 0.66]) {
    ctx.beginPath();
    ctx.arc(w * 0.42, h * y, 5, 0, Math.PI * 2);
    ctx.arc(w * 0.58, h * y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCapsuleLookSample(ctx, w, h, variant) {
  const palettes = {
    'capsule-commute': {
      bg1: '#F1ECE2', bg2: '#E2D8C8', inner: '#FAF8F3', bottom: '#43464B', accent: '#7D4125', stripe: false,
    },
    'capsule-gallery': {
      bg1: '#ECEBE6', bg2: '#D8DAD6', inner: '#F2ECE0', bottom: '#4D6D8A', accent: '#9E4B2E', stripe: true,
    },
    'capsule-dinner': {
      bg1: '#EAE2D7', bg2: '#D4C5B4', inner: '#27493E', bottom: '#27493E', accent: '#D8B162', stripe: false,
    },
  };
  const p = palettes[variant] || palettes['capsule-commute'];
  drawEditorialBackdrop(ctx, w, h, p.bg1, p.bg2, 'rgba(255, 252, 246, 0.56)');

  ctx.save();
  // 内搭 + 下装
  ctx.fillStyle = p.inner;
  ctx.fillRect(w * 0.36, h * 0.22, w * 0.28, h * 0.44);
  if (p.stripe) {
    ctx.strokeStyle = '#314559';
    ctx.lineWidth = 4;
    for (let y = h * 0.25; y < h * 0.60; y += 16) {
      ctx.beginPath();
      ctx.moveTo(w * 0.36, y);
      ctx.lineTo(w * 0.64, y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = p.bottom;
  ctx.fillRect(w * 0.34, h * 0.62, w * 0.32, h * 0.32);

  // 同款核心沙色风衣
  ctx.fillStyle = '#C8B08E';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.22);
  ctx.lineTo(w * 0.16, h * 0.34);
  ctx.lineTo(w * 0.14, h * 0.74);
  ctx.lineTo(w * 0.26, h * 0.74);
  ctx.lineTo(w * 0.28, h * 0.46);
  ctx.lineTo(w * 0.25, h * 0.87);
  ctx.lineTo(w * 0.44, h * 0.87);
  ctx.lineTo(w * 0.44, h * 0.24);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.66, h * 0.22);
  ctx.lineTo(w * 0.84, h * 0.34);
  ctx.lineTo(w * 0.86, h * 0.74);
  ctx.lineTo(w * 0.74, h * 0.74);
  ctx.lineTo(w * 0.72, h * 0.46);
  ctx.lineTo(w * 0.75, h * 0.87);
  ctx.lineTo(w * 0.56, h * 0.87);
  ctx.lineTo(w * 0.56, h * 0.24);
  ctx.closePath();
  ctx.fill();

  // 点缀配饰
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.roundRect(w * 0.61, h * 0.58, w * 0.15, h * 0.12, 16);
  ctx.fill();
  ctx.restore();
}

/* ============================================================================
 * 图片加载与压缩（长边 <= 1200px）
 * ========================================================================== */

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

async function compressUploadedFile(file, maxSide = MAX_IMAGE_SIDE) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
  const img = await loadImageElement(dataUrl);
  const { width, height } = computeCompressedDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxSide);
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);
  return off.toDataURL('image/jpeg', 0.82);
}

function drawCoverImage(ctx, img, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

/* ============================================================================
 * 应用主状态与初始化
 * ========================================================================== */

const loaded = loadStateFromStorage(getSafeLocalStorage(), STORAGE_KEY);
let state = loaded.state;
const storageGuard = loaded.guard;
let lastDialogTrigger = null;
let toastTimer = null;
let cropState = { cx: 0.5, cy: 0.46, size: 0.52 };
let activeMobileCapsuleIndex = 0;

// DOM 引用
const els = {
  guardBanner: document.getElementById('storage-guard-banner'),
  guardTitle: document.getElementById('storage-guard-title'),
  guardMessage: document.getElementById('storage-guard-message'),
  corruptTools: document.getElementById('storage-corrupt-tools'),
  rawDetails: document.getElementById('storage-raw-details'),
  rawContent: document.getElementById('storage-raw-content'),
  exportRawBtn: document.getElementById('storage-export-raw'),
  resetTriggerBtn: document.getElementById('storage-reset-trigger'),
  resetConfirmBox: document.getElementById('storage-reset-confirm'),
  resetConfirmBtn: document.getElementById('storage-reset-confirm-btn'),
  resetCancelBtn: document.getElementById('storage-reset-cancel-btn'),

  manifestoInput: document.getElementById('manifesto-input'),
  manifestoPresets: document.getElementById('manifesto-presets'),
  footerManifesto: document.getElementById('footer-manifesto-preview'),

  tabs: Array.from(document.querySelectorAll('[role="tab"]')),
  panels: {
    microscope: document.getElementById('panel-microscope'),
    capsule: document.getElementById('panel-capsule'),
    palette: document.getElementById('panel-palette'),
  },

  // Module 1
  microUpload: document.getElementById('micro-upload'),
  microSampleBtns: Array.from(document.querySelectorAll('[data-micro-sample]')),
  microStage: document.getElementById('micro-stage'),
  microCanvas: document.getElementById('micro-canvas'),
  anchorLayer: document.getElementById('anchor-layer'),
  anchorStrip: document.getElementById('anchor-strip'),
  anchorCounter: document.getElementById('anchor-counter'),
  zoomBtns: Array.from(document.querySelectorAll('[data-zoom]')),
  shapeBtns: Array.from(document.querySelectorAll('[data-shape]')),
  loupeFrame: document.getElementById('loupe-frame'),
  loupeCanvas: document.getElementById('loupe-canvas'),
  loupeBadge: document.getElementById('loupe-badge'),
  anchorFormHeading: document.getElementById('anchor-form-heading'),
  anchorTitle: document.getElementById('anchor-title'),
  anchorCategory: document.getElementById('anchor-category'),
  anchorMaterial: document.getElementById('anchor-material'),
  anchorNote: document.getElementById('anchor-note'),
  deleteAnchorBtn: document.getElementById('delete-anchor-btn'),
  exportMicroBtn: document.getElementById('export-microscope-btn'),

  // Module 2
  capsuleModeBtns: Array.from(document.querySelectorAll('[data-capsule-mode]')),
  capsuleItemCanvas: document.getElementById('capsule-item-canvas'),
  capsuleItemUpload: document.getElementById('capsule-item-upload'),
  capsuleCropBtn: document.getElementById('capsule-crop-btn'),
  capsuleResetItemBtn: document.getElementById('capsule-reset-item-btn'),
  capsuleItemName: document.getElementById('capsule-item-name'),
  capsuleItemNote: document.getElementById('capsule-item-note'),
  capsuleMobilePills: document.getElementById('capsule-mobile-pills'),
  capsuleGrid: document.getElementById('capsule-grid'),
  exportCapsuleBtn: document.getElementById('export-capsule-btn'),

  // Module 3
  paletteUpload: document.getElementById('palette-upload'),
  paletteSyncMicroBtn: document.getElementById('palette-sync-micro-btn'),
  eyedropperToggleBtn: document.getElementById('eyedropper-toggle-btn'),
  reextractPaletteBtn: document.getElementById('reextract-palette-btn'),
  paletteStage: document.getElementById('palette-stage'),
  paletteCanvas: document.getElementById('palette-canvas'),
  paletteStageTip: document.getElementById('palette-stage-tip'),
  eyedropperFeedback: document.getElementById('eyedropper-feedback'),
  moodChips: document.getElementById('mood-chips'),
  paletteRatioBar: document.getElementById('palette-ratio-bar'),
  swatchList: document.getElementById('swatch-list'),
  exportPaletteBtn: document.getElementById('export-palette-btn'),

  // Dialogs
  exportDialog: document.getElementById('export-dialog'),
  exportDialogTitle: document.getElementById('export-dialog-title'),
  exportPreviewImg: document.getElementById('export-preview-img'),
  exportDialogMeta: document.getElementById('export-dialog-meta'),
  exportDownloadLink: document.getElementById('export-download-link'),
  exportDialogClose: document.getElementById('export-dialog-close'),
  exportDialogCancel: document.getElementById('export-dialog-cancel'),

  cropDialog: document.getElementById('crop-dialog'),
  cropSourceCanvas: document.getElementById('crop-source-canvas'),
  cropSizeRange: document.getElementById('crop-size-range'),
  cropDialogClose: document.getElementById('crop-dialog-close'),
  cropDialogCancel: document.getElementById('crop-dialog-cancel'),
  cropDialogApply: document.getElementById('crop-dialog-apply'),

  toast: document.getElementById('toast-pill'),
  srAnnouncer: document.getElementById('sr-announcer'),
};

function showToast(text) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  els.srAnnouncer.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

function persistState() {
  const res = saveStateToStorage(getSafeLocalStorage(), state, storageGuard, STORAGE_KEY);
  renderStorageGuard();
  return res;
}

/* ============================================================================
 * Day-1 三态存储防护横幅渲染与交互
 * ========================================================================== */

function renderStorageGuard() {
  if (storageGuard.status === 'ok') {
    els.guardBanner.hidden = true;
    els.corruptTools.hidden = true;
    els.resetConfirmBox.hidden = true;
    return;
  }

  els.guardBanner.hidden = false;
  els.guardBanner.dataset.guardMode = storageGuard.status;
  els.guardMessage.textContent = storageGuard.message;

  if (storageGuard.status === 'corrupt') {
    els.guardTitle.textContent = '本地存档已损坏（已锁定保护）';
    els.corruptTools.hidden = false;
    els.rawContent.textContent = storageGuard.corruptRaw || '';
  } else if (storageGuard.status === 'restricted') {
    els.guardTitle.textContent = '受限存储模式（内存运行）';
    els.corruptTools.hidden = true;
    els.resetConfirmBox.hidden = true;
  } else if (storageGuard.status === 'quota') {
    els.guardTitle.textContent = '存储空间不足（已保留原有存档）';
    els.corruptTools.hidden = true;
    els.resetConfirmBox.hidden = true;
  }
}

function setupStorageGuardEvents() {
  els.exportRawBtn.addEventListener('click', () => {
    const content = buildCorruptExportText(storageGuard.corruptKey || STORAGE_KEY, storageGuard.corruptRaw || '');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'outfit-microscope-corrupt-backup.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('已导出损坏存档原始数据 (.txt)');
  });

  els.resetTriggerBtn.addEventListener('click', () => {
    els.resetConfirmBox.hidden = false;
  });

  els.resetCancelBtn.addEventListener('click', () => {
    els.resetConfirmBox.hidden = true;
  });

  els.resetConfirmBtn.addEventListener('click', () => {
    resetCorruptStorageKey(getSafeLocalStorage(), storageGuard, STORAGE_KEY);
    els.resetConfirmBox.hidden = true;
    persistState();
    showToast('已仅清除损坏存档键，并恢复正常保存');
  });
}

/* ============================================================================
 * 繁荣主张宣言条
 * ========================================================================== */

function renderManifesto() {
  els.manifestoInput.value = state.manifesto;
  els.footerManifesto.textContent = `「${state.manifesto}」`;

  els.manifestoPresets.innerHTML = '';
  for (const preset of MANIFESTO_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-chip' + (state.manifesto === preset ? ' active' : '');
    btn.textContent = preset;
    btn.addEventListener('click', () => {
      state.manifesto = sanitizeManifesto(preset);
      renderManifesto();
      persistState();
      showToast('已套用繁荣主张');
    });
    els.manifestoPresets.appendChild(btn);
  }
}

function setupManifestoEvents() {
  els.manifestoInput.addEventListener('input', () => {
    const val = els.manifestoInput.value.trim();
    state.manifesto = val ? val.slice(0, 60) : MANIFESTO_PRESETS[0];
    els.footerManifesto.textContent = `「${state.manifesto}」`;
    Array.from(els.manifestoPresets.children).forEach((btn) => {
      btn.classList.toggle('active', btn.textContent === state.manifesto);
    });
    persistState();
  });
}

/* ============================================================================
 * 模块切换 Tablist（支持键盘左右方向键）
 * ========================================================================== */

function switchTab(tabName) {
  if (!els.panels[tabName]) return;
  state.activeTab = tabName;
  for (const btn of els.tabs) {
    const isActive = btn.dataset.tab === tabName;
    btn.setAttribute('aria-selected', String(isActive));
    btn.tabIndex = isActive ? 0 : -1;
  }
  for (const [key, panel] of Object.entries(els.panels)) {
    panel.hidden = key !== tabName;
  }
  if (tabName === 'capsule') {
    renderCapsuleModule();
  } else if (tabName === 'palette') {
    renderPaletteCanvasAndExtract(state.palette.colors.length === 0);
  }
  persistState();
}

function setupTabEvents() {
  els.tabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    btn.addEventListener('keydown', (e) => {
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % els.tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + els.tabs.length) % els.tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = els.tabs.length - 1;
      else return;
      e.preventDefault();
      els.tabs[nextIdx].focus();
      switchTab(els.tabs[nextIdx].dataset.tab);
    });
  });
}

/* ============================================================================
 * 模块一：放大我的穿搭
 * ========================================================================== */

async function drawOutfitToCanvas(canvas, sampleId, customPhoto) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  if (customPhoto) {
    try {
      const img = await loadImageElement(customPhoto);
      drawCoverImage(ctx, img, width, height);
      return;
    } catch {
      // 回退至内置示例
    }
  }
  if (sampleId === 'blazer-vintage') {
    drawBlazerVintage(ctx, width, height);
  } else {
    drawTrenchEditorial(ctx, width, height);
  }
}

function getSelectedAnchor() {
  const list = state.microscope.anchors;
  return list.find((a) => a.id === state.microscope.selectedAnchorId) || list[0] || null;
}

function renderLoupe(animate = false) {
  const ctx = els.loupeCanvas.getContext('2d');
  const w = els.loupeCanvas.width;
  const h = els.loupeCanvas.height;
  ctx.clearRect(0, 0, w, h);

  const selected = getSelectedAnchor();
  const normX = selected ? selected.x : 0.5;
  const normY = selected ? selected.y : 0.45;
  const zoom = state.microscope.zoom;

  const crop = computeLoupeCropRect(els.microCanvas.width, els.microCanvas.height, normX, normY, zoom);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(els.microCanvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);

  const idx = selected ? state.microscope.anchors.findIndex((a) => a.id === selected.id) : 0;
  els.loupeBadge.textContent = `${formatAnchorIndex(Math.max(0, idx))} · ${zoom}x`;

  els.loupeFrame.classList.toggle('is-circle', state.microscope.loupeShape === 'circle');
  els.loupeFrame.classList.toggle('is-square', state.microscope.loupeShape === 'square');
  if (animate) {
    els.loupeFrame.classList.remove('is-focusing');
    void els.loupeFrame.offsetWidth;
    els.loupeFrame.classList.add('is-focusing');
  }
}

function renderAnchorForm() {
  const selected = getSelectedAnchor();
  const disabled = !selected;
  els.anchorTitle.disabled = disabled;
  els.anchorCategory.disabled = disabled;
  els.anchorMaterial.disabled = disabled;
  els.anchorNote.disabled = disabled;
  els.deleteAnchorBtn.disabled = disabled || state.microscope.anchors.length <= 1;

  if (!selected) {
    els.anchorFormHeading.textContent = '请点击左侧穿搭图添加锚点';
    els.anchorTitle.value = '';
    els.anchorMaterial.value = '';
    els.anchorNote.value = '';
    return;
  }
  const idx = state.microscope.anchors.findIndex((a) => a.id === selected.id);
  els.anchorFormHeading.textContent = `锚点 ${formatAnchorIndex(idx)} · 细节与配饰说明`;
  els.anchorTitle.value = selected.title;
  els.anchorCategory.value = ACCESSORY_CATEGORIES.includes(selected.category)
    ? selected.category
    : ACCESSORY_CATEGORIES[0];
  els.anchorMaterial.value = selected.material;
  els.anchorNote.value = selected.note;
}

function renderAnchors() {
  const anchors = state.microscope.anchors;
  els.anchorCounter.textContent = `${anchors.length} / ${MAX_ANCHORS} 锚点`;
  els.anchorLayer.innerHTML = '';
  els.anchorStrip.innerHTML = '';

  anchors.forEach((anchor, idx) => {
    const code = formatAnchorIndex(idx);
    const isSelected = anchor.id === state.microscope.selectedAnchorId;

    // 画面上的可拖拽锚点按钮
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'anchor-pin' + (isSelected ? ' selected' : '');
    pin.style.left = `${(anchor.x * 100).toFixed(2)}%`;
    pin.style.top = `${(anchor.y * 100).toFixed(2)}%`;
    pin.textContent = code;
    pin.dataset.anchorId = anchor.id;
    pin.setAttribute('aria-label', `锚点 ${code}：${anchor.title}`);
    pin.setAttribute('aria-pressed', String(isSelected));

    // 拖拽微调位置
    let dragging = false;
    let moved = false;
    pin.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      dragging = true;
      moved = false;
      pin.setPointerCapture(e.pointerId);
      state.microscope.selectedAnchorId = anchor.id;
      renderAnchorForm();
      renderLoupe(true);
    });
    pin.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = els.microStage.getBoundingClientRect();
      const nx = clamp((e.clientX - rect.left) / rect.width, 0.04, 0.96);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0.04, 0.96);
      moved = true;
      state.microscope.anchors = updateAnchor(state.microscope.anchors, anchor.id, { x: nx, y: ny });
      pin.style.left = `${(nx * 100).toFixed(2)}%`;
      pin.style.top = `${(ny * 100).toFixed(2)}%`;
      renderLoupe(false);
    });
    pin.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      try { pin.releasePointerCapture(e.pointerId); } catch {}
      renderAnchors();
      renderLoupe(false);
      persistState();
      if (moved) showToast(`已微调锚点 ${code} 位置`);
    });
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      state.microscope.selectedAnchorId = anchor.id;
      renderAnchors();
      renderLoupe(true);
      renderAnchorForm();
    });
    els.anchorLayer.appendChild(pin);

    // 底部快捷切换胶囊
    const stripBtn = document.createElement('button');
    stripBtn.type = 'button';
    stripBtn.className = 'anchor-tab' + (isSelected ? ' selected' : '');
    stripBtn.textContent = `${code} ${anchor.title || '未命名细节'}`;
    stripBtn.addEventListener('click', () => {
      state.microscope.selectedAnchorId = anchor.id;
      renderAnchors();
      renderLoupe(true);
      renderAnchorForm();
    });
    els.anchorStrip.appendChild(stripBtn);
  });
}

async function renderMicroscopeModule() {
  els.microSampleBtns.forEach((btn) => {
    btn.classList.toggle('active', !state.microscope.customPhoto && btn.dataset.microSample === state.microscope.sampleId);
  });
  els.zoomBtns.forEach((btn) => {
    const active = Number(btn.dataset.zoom) === state.microscope.zoom;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  els.shapeBtns.forEach((btn) => {
    const active = btn.dataset.shape === state.microscope.loupeShape;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  await drawOutfitToCanvas(els.microCanvas, state.microscope.sampleId, state.microscope.customPhoto);
  renderAnchors();
  renderLoupe(false);
  renderAnchorForm();
}

function setupMicroscopeEvents() {
  // 填充品类下拉选项
  els.anchorCategory.innerHTML = '';
  for (const cat of ACCESSORY_CATEGORIES) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    els.anchorCategory.appendChild(opt);
  }

  // 上传本地穿搭照
  els.microUpload.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressUploadedFile(file, MAX_IMAGE_SIDE);
      state.microscope.customPhoto = compressed;
      await renderMicroscopeModule();
      persistState();
      showToast('已加载本地穿搭照（已在本地压缩优化）');
    } catch {
      showToast('照片读取失败，请尝试 JPG/PNG 格式');
    } finally {
      e.target.value = '';
    }
  });

  // 切换内置示例穿搭
  els.microSampleBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sample = SAMPLE_OUTFITS.find((s) => s.id === btn.dataset.microSample);
      if (!sample) return;
      state.microscope.sampleId = sample.id;
      state.microscope.customPhoto = null;
      state.microscope.anchors = sample.defaultAnchors.map((a) => ({ ...a }));
      state.microscope.selectedAnchorId = sample.defaultAnchors[0].id;
      await renderMicroscopeModule();
      persistState();
      showToast(`已切换至「${sample.title}」`);
    });
  });

  // 点击画布添加新锚点
  els.microCanvas.addEventListener('click', (e) => {
    const rect = els.microCanvas.getBoundingClientRect();
    const nx = clamp((e.clientX - rect.left) / rect.width, 0.04, 0.96);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0.04, 0.96);
    const res = addAnchor(state.microscope.anchors, nx, ny);
    if (res.limitReached) {
      showToast(`最多添加 ${MAX_ANCHORS} 个细节锚点`);
      return;
    }
    state.microscope.anchors = res.anchors;
    state.microscope.selectedAnchorId = res.added.id;
    renderAnchors();
    renderLoupe(true);
    renderAnchorForm();
    persistState();
    showToast(`已添加锚点 ${formatAnchorIndex(res.anchors.length - 1)}`);
  });

  // 切换放大倍数
  els.zoomBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.microscope.zoom = Number(btn.dataset.zoom);
      els.zoomBtns.forEach((b) => {
        const active = Number(b.dataset.zoom) === state.microscope.zoom;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderLoupe(true);
      persistState();
    });
  });

  // 切换圆形/方形镜框
  els.shapeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.microscope.loupeShape = btn.dataset.shape;
      els.shapeBtns.forEach((b) => {
        const active = b.dataset.shape === state.microscope.loupeShape;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderLoupe(true);
      persistState();
    });
  });

  // 编辑当前锚点表单
  const syncAnchorField = (field, value) => {
    const selected = getSelectedAnchor();
    if (!selected) return;
    state.microscope.anchors = updateAnchor(state.microscope.anchors, selected.id, { [field]: value });
    if (field === 'title') renderAnchors();
    persistState();
  };
  els.anchorTitle.addEventListener('input', () => syncAnchorField('title', els.anchorTitle.value));
  els.anchorCategory.addEventListener('change', () => syncAnchorField('category', els.anchorCategory.value));
  els.anchorMaterial.addEventListener('input', () => syncAnchorField('material', els.anchorMaterial.value));
  els.anchorNote.addEventListener('input', () => syncAnchorField('note', els.anchorNote.value));

  // 删除当前锚点
  els.deleteAnchorBtn.addEventListener('click', () => {
    const selected = getSelectedAnchor();
    if (!selected || state.microscope.anchors.length <= 1) return;
    const res = removeAnchor(state.microscope.anchors, selected.id);
    state.microscope.anchors = res.anchors;
    state.microscope.selectedAnchorId = res.nextSelectedId;
    renderAnchors();
    renderLoupe(true);
    renderAnchorForm();
    persistState();
    showToast('已删除锚点');
  });

  // 导出穿搭细节显微卡
  els.exportMicroBtn.addEventListener('click', () => {
    lastDialogTrigger = els.exportMicroBtn;
    const dataUrl = generateMicroscopePoster();
    openExportDialog('穿搭细节显微卡', dataUrl, 'outfit-microscope-detail.png');
  });
}

/* ============================================================================
 * 模块二：一衣多穿
 * ========================================================================== */

async function renderCapsuleItemPreview() {
  const ctx = els.capsuleItemCanvas.getContext('2d');
  const w = els.capsuleItemCanvas.width;
  const h = els.capsuleItemCanvas.height;
  ctx.clearRect(0, 0, w, h);
  if (state.capsule.itemImage) {
    try {
      const img = await loadImageElement(state.capsule.itemImage);
      drawCoverImage(ctx, img, w, h);
      return;
    } catch {
      // 回退示例
    }
  }
  drawCoreTrenchItem(ctx, w, h);
}

async function renderCapsuleModule() {
  els.capsuleItemName.value = state.capsule.itemName;
  els.capsuleItemNote.value = state.capsule.itemNote;

  els.capsuleModeBtns.forEach((btn) => {
    const active = Number(btn.dataset.capsuleMode) === state.capsule.mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  await renderCapsuleItemPreview();

  const looks = getVisibleCapsuleLooks(state.capsule);
  els.capsuleGrid.className = `capsule-grid cols-${state.capsule.mode}`;
  els.capsuleGrid.innerHTML = '';
  els.capsuleMobilePills.innerHTML = '';

  for (let i = 0; i < looks.length; i++) {
    const look = looks[i];
    const num = formatAnchorIndex(i);

    // 移动端快捷切换按钮
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'chip-btn' + (activeMobileCapsuleIndex === i ? ' active' : '');
    pill.textContent = `LOOK ${num} · ${look.scene || '场景'}`;
    pill.addEventListener('click', () => {
      activeMobileCapsuleIndex = i;
      const cards = els.capsuleGrid.querySelectorAll('.capsule-card');
      cards[i]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      Array.from(els.capsuleMobilePills.children).forEach((el, idx) => el.classList.toggle('active', idx === i));
    });
    els.capsuleMobilePills.appendChild(pill);

    // 穿搭对比卡片
    const card = document.createElement('article');
    card.className = 'capsule-card';
    card.dataset.lookId = look.id;

    const uploadId = `capsule-upload-${look.id}`;
    const sceneId = `capsule-scene-${look.id}`;
    const piecesId = `capsule-pieces-${look.id}`;
    const noteId = `capsule-note-${look.id}`;

    card.innerHTML = `
      <div class="capsule-card-head">
        <span class="look-badge">LOOK ${num}</span>
        <label class="btn btn-secondary btn-sm file-label" for="${uploadId}">
          替换照片
          <input type="file" id="${uploadId}" accept="image/*" class="sr-only">
        </label>
      </div>
      <div class="capsule-photo-wrap">
        <canvas width="480" height="640" aria-label="第 ${i + 1} 套穿搭预览图"></canvas>
      </div>
      <div class="field-row">
        <label for="${sceneId}">场景标签</label>
        <input type="text" id="${sceneId}" maxlength="24" value="">
      </div>
      <div class="field-row">
        <label for="${piecesId}">搭配单品</label>
        <input type="text" id="${piecesId}" maxlength="80" value="">
      </div>
      <div class="field-row">
        <label for="${noteId}">复用思路</label>
        <textarea id="${noteId}" rows="2" maxlength="120"></textarea>
      </div>
    `;
    els.capsuleGrid.appendChild(card);

    const canvas = card.querySelector('canvas');
    const sceneInput = card.querySelector(`#${sceneId}`);
    const piecesInput = card.querySelector(`#${piecesId}`);
    const noteInput = card.querySelector(`#${noteId}`);
    const fileInput = card.querySelector(`#${uploadId}`);

    sceneInput.value = look.scene;
    piecesInput.value = look.pieces;
    noteInput.value = look.reuseNote;

    const ctx = canvas.getContext('2d');
    if (look.customPhoto) {
      try {
        const img = await loadImageElement(look.customPhoto);
        drawCoverImage(ctx, img, canvas.width, canvas.height);
      } catch {
        drawCapsuleLookSample(ctx, canvas.width, canvas.height, look.sampleId);
      }
    } else {
      drawCapsuleLookSample(ctx, canvas.width, canvas.height, look.sampleId);
    }

    sceneInput.addEventListener('input', () => {
      state.capsule = updateCapsuleLook(state.capsule, look.id, { scene: sceneInput.value });
      pill.textContent = `LOOK ${num} · ${sceneInput.value || '场景'}`;
      persistState();
    });
    piecesInput.addEventListener('input', () => {
      state.capsule = updateCapsuleLook(state.capsule, look.id, { pieces: piecesInput.value });
      persistState();
    });
    noteInput.addEventListener('input', () => {
      state.capsule = updateCapsuleLook(state.capsule, look.id, { reuseNote: noteInput.value });
      persistState();
    });
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const compressed = await compressUploadedFile(file, MAX_IMAGE_SIDE);
        state.capsule = updateCapsuleLook(state.capsule, look.id, { customPhoto: compressed });
        const img = await loadImageElement(compressed);
        drawCoverImage(ctx, img, canvas.width, canvas.height);
        persistState();
        showToast(`已更新 LOOK ${num} 穿搭图`);
      } catch {
        showToast('照片读取失败');
      } finally {
        e.target.value = '';
      }
    });
  }
}

function renderCropPreview() {
  const canvas = els.cropSourceCanvas;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(els.microCanvas, 0, 0, canvas.width, canvas.height);

  const side = Math.min(canvas.width, canvas.height) * cropState.size;
  const sx = clamp(cropState.cx * canvas.width - side / 2, 0, canvas.width - side);
  const sy = clamp(cropState.cy * canvas.height - side / 2, 0, canvas.height - side);

  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.48)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.clearRect(sx, sy, side, side);
  ctx.drawImage(
    els.microCanvas,
    (sx / canvas.width) * els.microCanvas.width,
    (sy / canvas.height) * els.microCanvas.height,
    (side / canvas.width) * els.microCanvas.width,
    (side / canvas.height) * els.microCanvas.height,
    sx, sy, side, side,
  );
  ctx.strokeStyle = '#FCF9F2';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(sx, sy, side, side);
  ctx.restore();
}

function setupCapsuleEvents() {
  els.capsuleModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.capsule = setCapsuleMode(state.capsule, Number(btn.dataset.capsuleMode));
      activeMobileCapsuleIndex = 0;
      renderCapsuleModule();
      persistState();
      showToast(`已切换为 ${state.capsule.mode} 套对比`);
    });
  });

  els.capsuleItemName.addEventListener('input', () => {
    state.capsule.itemName = els.capsuleItemName.value.slice(0, 36);
    persistState();
  });

  els.capsuleItemNote.addEventListener('input', () => {
    state.capsule.itemNote = els.capsuleItemNote.value.slice(0, 80);
    persistState();
  });

  els.capsuleItemUpload.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressUploadedFile(file, 600);
      state.capsule.itemImage = compressed;
      state.capsule.itemSource = 'upload';
      await renderCapsuleItemPreview();
      persistState();
      showToast('已更新核心单品图');
    } catch {
      showToast('单品图读取失败');
    } finally {
      e.target.value = '';
    }
  });

  els.capsuleResetItemBtn.addEventListener('click', async () => {
    state.capsule.itemImage = null;
    state.capsule.itemSource = 'sample';
    state.capsule.itemName = DEFAULT_CAPSULE.itemName;
    state.capsule.itemNote = DEFAULT_CAPSULE.itemNote;
    await renderCapsuleItemPreview();
    els.capsuleItemName.value = state.capsule.itemName;
    els.capsuleItemNote.value = state.capsule.itemNote;
    persistState();
    showToast('已恢复示例核心单品');
  });

  // 从主图框选弹窗
  els.capsuleCropBtn.addEventListener('click', () => {
    lastDialogTrigger = els.capsuleCropBtn;
    renderCropPreview();
    els.cropDialog.showModal();
  });

  els.cropSourceCanvas.addEventListener('click', (e) => {
    const rect = els.cropSourceCanvas.getBoundingClientRect();
    cropState.cx = clamp((e.clientX - rect.left) / rect.width, 0.12, 0.88);
    cropState.cy = clamp((e.clientY - rect.top) / rect.height, 0.12, 0.88);
    renderCropPreview();
  });

  els.cropSizeRange.addEventListener('input', () => {
    cropState.size = Number(els.cropSizeRange.value) / 100;
    renderCropPreview();
  });

  const closeCrop = () => {
    els.cropDialog.close();
    lastDialogTrigger?.focus();
  };
  els.cropDialogClose.addEventListener('click', closeCrop);
  els.cropDialogCancel.addEventListener('click', closeCrop);

  els.cropDialogApply.addEventListener('click', async () => {
    const off = document.createElement('canvas');
    off.width = 360;
    off.height = 360;
    const side = Math.min(els.microCanvas.width, els.microCanvas.height) * cropState.size;
    const sx = clamp(cropState.cx * els.microCanvas.width - side / 2, 0, els.microCanvas.width - side);
    const sy = clamp(cropState.cy * els.microCanvas.height - side / 2, 0, els.microCanvas.height - side);
    off.getContext('2d').drawImage(els.microCanvas, sx, sy, side, side, 0, 0, 360, 360);
    state.capsule.itemImage = off.toDataURL('image/jpeg', 0.85);
    state.capsule.itemSource = 'crop';
    await renderCapsuleItemPreview();
    persistState();
    closeCrop();
    showToast('已从主图框选核心单品');
  });

  // 导出「一衣多穿」对比海报
  els.exportCapsuleBtn.addEventListener('click', () => {
    lastDialogTrigger = els.exportCapsuleBtn;
    const dataUrl = generateCapsulePoster();
    openExportDialog('一衣多穿对比卡', dataUrl, 'outfit-microscope-capsule.png');
  });
}

/* ============================================================================
 * 模块三：穿搭调色盘
 * ========================================================================== */

async function renderPaletteCanvasAndExtract(forceExtract = false) {
  await drawOutfitToCanvas(els.paletteCanvas, state.palette.sampleId, state.palette.customPhoto);
  if (forceExtract || state.palette.colors.length === 0) {
    const ctx = els.paletteCanvas.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, els.paletteCanvas.width, els.paletteCanvas.height);
    state.palette.colors = extractPaletteFromPixels(imgData.data, { maxColors: 5 });
    persistState();
  }
  renderPaletteUI();
}

function renderPaletteUI() {
  const colors = state.palette.colors;

  // 氛围关键词
  const moods = deriveMoodKeywords(colors);
  els.moodChips.innerHTML = '';
  for (const m of moods) {
    const span = document.createElement('span');
    span.className = 'mood-chip';
    span.textContent = m;
    els.moodChips.appendChild(span);
  }

  // 比例色条
  els.paletteRatioBar.innerHTML = '';
  for (const c of colors) {
    const seg = document.createElement('div');
    seg.className = 'ratio-seg';
    seg.style.flexGrow = String(Math.max(1, Math.round(c.ratio * 100)));
    seg.style.backgroundColor = c.hex;
    seg.title = `${c.name} ${c.hex} (${Math.round(c.ratio * 100)}%)`;
    els.paletteRatioBar.appendChild(seg);
  }

  // 色块列表
  els.swatchList.innerHTML = '';
  colors.forEach((c, idx) => {
    const li = document.createElement('li');
    li.className = 'swatch-item';
    li.dataset.colorId = c.id;

    const pct = Math.round(c.ratio * 100);
    const chipTextCol = isLightColor(c.rgb) ? '#1E1B18' : '#FFFDF9';

    li.innerHTML = `
      <button type="button" class="swatch-chip" style="background:${c.hex};color:${chipTextCol}" title="点击复制 ${c.hex}" aria-label="复制色号 ${c.hex}">
        ${pct}%
      </button>
      <div class="swatch-meta">
        <div class="swatch-top-row">
          <input type="text" class="swatch-name-input" maxlength="16" value="" aria-label="第 ${idx + 1} 个颜色中文色名">
          <span class="swatch-role">${c.role}</span>
        </div>
        <div class="swatch-codes">
          <button type="button" class="hex-copy-btn" aria-label="复制 HEX ${c.hex}">${c.hex}</button>
          <span>${formatRgbString(c.rgb)}</span>
        </div>
      </div>
      <div class="swatch-actions">
        <button type="button" class="icon-mini-btn" data-move="up" aria-label="前移色块 ${c.name}" ${idx === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" class="icon-mini-btn" data-move="down" aria-label="后移色块 ${c.name}" ${idx === colors.length - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" class="icon-mini-btn" data-remove="1" aria-label="删除色块 ${c.name}" ${colors.length <= 1 ? 'disabled' : ''}>×</button>
      </div>
    `;

    const nameInput = li.querySelector('.swatch-name-input');
    nameInput.value = c.name;
    nameInput.addEventListener('input', () => {
      state.palette.colors = renamePaletteColor(state.palette.colors, c.id, nameInput.value);
      persistState();
    });

    const copyHex = async () => {
      try {
        await navigator.clipboard?.writeText(c.hex);
      } catch {}
      showToast(`已复制 ${c.name} ${c.hex}`);
    };
    li.querySelector('.swatch-chip').addEventListener('click', copyHex);
    li.querySelector('.hex-copy-btn').addEventListener('click', copyHex);

    li.querySelector('[data-move="up"]').addEventListener('click', () => {
      state.palette.colors = reorderPaletteColors(state.palette.colors, idx, idx - 1);
      renderPaletteUI();
      persistState();
    });
    li.querySelector('[data-move="down"]').addEventListener('click', () => {
      state.palette.colors = reorderPaletteColors(state.palette.colors, idx, idx + 1);
      renderPaletteUI();
      persistState();
    });
    li.querySelector('[data-remove="1"]').addEventListener('click', () => {
      state.palette.colors = removePaletteColor(state.palette.colors, c.id);
      renderPaletteUI();
      persistState();
      showToast(`已移除色块 ${c.name}`);
    });

    els.swatchList.appendChild(li);
  });
}

function setupPaletteEvents() {
  els.paletteUpload.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressUploadedFile(file, MAX_IMAGE_SIDE);
      state.palette.customPhoto = compressed;
      await renderPaletteCanvasAndExtract(true);
      showToast('已提取上传照片的个人配色');
    } catch {
      showToast('照片读取失败');
    } finally {
      e.target.value = '';
    }
  });

  els.paletteSyncMicroBtn.addEventListener('click', async () => {
    state.palette.sampleId = state.microscope.sampleId;
    state.palette.customPhoto = state.microscope.customPhoto;
    await renderPaletteCanvasAndExtract(true);
    showToast('已同步模块一穿搭图并重新取色');
  });

  els.reextractPaletteBtn.addEventListener('click', async () => {
    await renderPaletteCanvasAndExtract(true);
    showToast('已重新聚类提取穿搭配色');
  });

  els.eyedropperToggleBtn.addEventListener('click', () => {
    state.palette.eyedropperActive = !state.palette.eyedropperActive;
    const on = state.palette.eyedropperActive;
    els.eyedropperToggleBtn.setAttribute('aria-pressed', String(on));
    els.eyedropperToggleBtn.textContent = on ? '吸管补色：开' : '吸管补色：关';
    els.paletteStage.classList.toggle('eyedropper-on', on);
    els.paletteStageTip.textContent = on
      ? '吸管已开启：点击左侧照片任意像素，即可将该点缀色加入调色盘。'
      : '自动聚类提取主色/辅色/点缀色；开启「吸管补色」可点选任意配饰亮色。';
  });

  els.paletteCanvas.addEventListener('click', (e) => {
    if (!state.palette.eyedropperActive) return;
    const rect = els.paletteCanvas.getBoundingClientRect();
    const px = Math.floor(clamp((e.clientX - rect.left) / rect.width, 0, 0.999) * els.paletteCanvas.width);
    const py = Math.floor(clamp((e.clientY - rect.top) / rect.height, 0, 0.999) * els.paletteCanvas.height);
    const ctx = els.paletteCanvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(px, py, 1, 1).data;
    const rgb = [data[0], data[1], data[2]];
    const res = addEyedropperColor(state.palette.colors, rgb);
    state.palette.colors = res.colors;
    renderPaletteUI();
    persistState();

    els.eyedropperFeedback.hidden = false;
    els.eyedropperFeedback.innerHTML = `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${res.added.hex};border:1px solid #fff"></span> 已吸取 ${res.added.name} ${res.added.hex}`;
    showToast(res.duplicate ? `调色盘已存在 ${res.added.hex}` : `已吸管补充：${res.added.name} ${res.added.hex}`);
  });

  els.exportPaletteBtn.addEventListener('click', () => {
    lastDialogTrigger = els.exportPaletteBtn;
    const dataUrl = generatePalettePoster();
    openExportDialog('个人配色海报', dataUrl, 'outfit-microscope-palette.png');
  });
}

/* ============================================================================
 * 三大高定编辑部风 PNG 海报生成器（统一印制「繁荣主张」落款）
 * ========================================================================== */

function drawPosterBase(ctx, w, h, issueLabel, titleText) {
  ctx.fillStyle = '#F6F1E7';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(45, 38, 30, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  ctx.fillStyle = '#9A4F2E';
  ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(issueLabel, 64, 72);

  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 42px "Songti SC", "STSong", Georgia, serif';
  ctx.fillText(titleText, 64, 122);

  ctx.strokeStyle = 'rgba(45, 38, 30, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 140);
  ctx.lineTo(w - 64, 140);
  ctx.stroke();
}

function drawManifestoFooter(ctx, w, h) {
  const y = h - 98;
  ctx.strokeStyle = 'rgba(45, 38, 30, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, y);
  ctx.lineTo(w - 64, y);
  ctx.stroke();

  ctx.fillStyle = '#9A4F2E';
  ctx.font = '600 16px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('PROSPERITY MANIFESTO · 繁荣主张', 64, y + 32);

  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 26px "Songti SC", "STSong", Georgia, serif';
  ctx.fillText(`「${state.manifesto}」`, 64, y + 68);

  ctx.fillStyle = '#8C8276';
  ctx.font = '500 15px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('OUTFIT MICROSCOPE · 穿搭显微镜', w - 64, y + 66);
  ctx.textAlign = 'left';
}

function generateMicroscopePoster() {
  const anchors = state.microscope.anchors.slice(0, 6);
  const layout = computeMicroscopePosterLayout(anchors.length);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');

  drawPosterBase(ctx, layout.width, layout.height, 'OUTFIT MICROSCOPE · DETAIL CARD', '穿搭细节显微卡');

  // 左侧主图 + 编号锚点
  const { mainPhotoBox, loupeBox } = layout;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mainPhotoBox.x, mainPhotoBox.y, mainPhotoBox.w, mainPhotoBox.h, 14);
  ctx.clip();
  ctx.drawImage(els.microCanvas, mainPhotoBox.x, mainPhotoBox.y, mainPhotoBox.w, mainPhotoBox.h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(mainPhotoBox.x, mainPhotoBox.y, mainPhotoBox.w, mainPhotoBox.h, 14);
  ctx.stroke();

  anchors.forEach((a, idx) => {
    const px = mainPhotoBox.x + a.x * mainPhotoBox.w;
    const py = mainPhotoBox.y + a.y * mainPhotoBox.h;
    const isSel = a.id === state.microscope.selectedAnchorId;
    ctx.fillStyle = isSel ? '#9A4F2E' : '#1E1B18';
    ctx.beginPath();
    ctx.arc(px, py, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FCF9F2';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FCF9F2';
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatAnchorIndex(idx), px, py + 1);
  });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // 右上特写圆窗/方窗
  ctx.save();
  ctx.beginPath();
  if (state.microscope.loupeShape === 'square') {
    ctx.roundRect(loupeBox.x, loupeBox.y, loupeBox.w, loupeBox.h, 24);
  } else {
    ctx.arc(loupeBox.x + loupeBox.w / 2, loupeBox.y + loupeBox.h / 2, loupeBox.w / 2, 0, Math.PI * 2);
  }
  ctx.clip();
  ctx.drawImage(els.loupeCanvas, loupeBox.x, loupeBox.y, loupeBox.w, loupeBox.h);
  ctx.restore();
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (state.microscope.loupeShape === 'square') {
    ctx.roundRect(loupeBox.x, loupeBox.y, loupeBox.w, loupeBox.h, 24);
  } else {
    ctx.arc(loupeBox.x + loupeBox.w / 2, loupeBox.y + loupeBox.h / 2, loupeBox.w / 2, 0, Math.PI * 2);
  }
  ctx.stroke();

  // 右下配饰说明清单
  const textMaxW = layout.width - 64 - (loupeBox.x + 36);
  anchors.forEach((a, idx) => {
    const y = layout.listStartY + idx * layout.rowH;
    ctx.fillStyle = '#9A4F2E';
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillText(formatAnchorIndex(idx), loupeBox.x, y + 20);

    ctx.fillStyle = '#1E1B18';
    ctx.font = '700 20px "Songti SC", Georgia, serif';
    ctx.fillText(`${a.title} · ${a.category}`, loupeBox.x + 36, y + 20, textMaxW);

    ctx.fillStyle = '#5F584F';
    ctx.font = '400 14.5px sans-serif';
    const rawDesc = [a.material, a.note].filter(Boolean).join(' / ') || '细品材质肌理与轮廓比例';
    const desc = rawDesc.length > 24 ? `${rawDesc.slice(0, 23)}…` : rawDesc;
    ctx.fillText(desc, loupeBox.x + 36, y + 48, textMaxW);
  });

  drawManifestoFooter(ctx, layout.width, layout.height);
  return canvas.toDataURL('image/png');
}

function generateCapsulePoster() {
  const looks = getVisibleCapsuleLooks(state.capsule);
  const layout = computeCapsulePosterLayout(state.capsule.mode);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');

  drawPosterBase(ctx, layout.width, layout.height, `CAPSULE EDIT · ${state.capsule.mode} LOOKS`, '一衣多穿对比卡');

  // 核心单品角标栏
  const b = layout.anchorBadge;
  ctx.fillStyle = '#FCF9F2';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(45, 38, 30, 0.16)';
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(b.x + 12, b.y + 12, 80, 80, 10);
  ctx.clip();
  ctx.drawImage(els.capsuleItemCanvas, b.x + 12, b.y + 12, 80, 80);
  ctx.restore();

  ctx.fillStyle = '#9A4F2E';
  ctx.font = '700 14px ui-monospace, monospace';
  ctx.fillText('KEY PIECE · 核心锚定单品', b.x + 110, b.y + 36);
  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 24px "Songti SC", Georgia, serif';
  ctx.fillText(state.capsule.itemName || '核心单品', b.x + 110, b.y + 68);
  ctx.fillStyle = '#5F584F';
  ctx.font = '400 15px sans-serif';
  ctx.fillText((state.capsule.itemNote || '').slice(0, 56), b.x + 110, b.y + 92);

  // 各套穿搭卡片
  const lookCanvases = Array.from(els.capsuleGrid.querySelectorAll('canvas'));
  layout.cards.forEach((box, idx) => {
    const look = looks[idx];
    if (!look) return;
    ctx.fillStyle = '#FCF9F2';
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 38, 30, 0.16)';
    ctx.stroke();

    const srcCanvas = lookCanvases[idx];
    if (srcCanvas) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(box.x + 12, box.y + 12, box.w - 24, box.photoH, 10);
      ctx.clip();
      ctx.drawImage(srcCanvas, box.x + 12, box.y + 12, box.w - 24, box.photoH);
      ctx.restore();
    }

    const ty = box.y + box.photoH + 42;
    ctx.fillStyle = '#9A4F2E';
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.fillText(`LOOK ${formatAnchorIndex(idx)} · ${look.scene || '日常场景'}`, box.x + 18, ty);

    ctx.fillStyle = '#1E1B18';
    ctx.font = '600 17px sans-serif';
    ctx.fillText((look.pieces || '').slice(0, 22), box.x + 18, ty + 32);

    ctx.fillStyle = '#5F584F';
    ctx.font = '400 14px sans-serif';
    ctx.fillText((look.reuseNote || '').slice(0, 26), box.x + 18, ty + 62);
    if ((look.reuseNote || '').length > 26) {
      ctx.fillText(look.reuseNote.slice(26, 52), box.x + 18, ty + 84);
    }
  });

  drawManifestoFooter(ctx, layout.width, layout.height);
  return canvas.toDataURL('image/png');
}

function generatePalettePoster() {
  const colors = state.palette.colors;
  const layout = computePalettePosterLayout(colors.length);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');

  const moods = deriveMoodKeywords(colors);
  drawPosterBase(ctx, layout.width, layout.height, `COLOR ARCHIVE · ${moods.join(' · ')}`, '个人穿搭配色海报');

  // 照片主体
  const { photoBox, barBox } = layout;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(photoBox.x, photoBox.y, photoBox.w, photoBox.h, 16);
  ctx.clip();
  drawCoverImage(ctx, els.paletteCanvas, photoBox.w, photoBox.h);
  // 重新定位裁剪绘制
  ctx.clearRect(photoBox.x, photoBox.y, photoBox.w, photoBox.h);
  const scale = Math.max(photoBox.w / els.paletteCanvas.width, photoBox.h / els.paletteCanvas.height);
  const dw = els.paletteCanvas.width * scale;
  const dh = els.paletteCanvas.height * scale;
  ctx.drawImage(
    els.paletteCanvas,
    photoBox.x + (photoBox.w - dw) / 2,
    photoBox.y + (photoBox.h - dh) / 2,
    dw,
    dh,
  );
  ctx.restore();

  // 比例色条
  let curX = barBox.x;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(barBox.x, barBox.y, barBox.w, barBox.h, 10);
  ctx.clip();
  colors.forEach((c, idx) => {
    const segW = idx === colors.length - 1 ? (barBox.x + barBox.w - curX) : Math.round(c.ratio * barBox.w);
    ctx.fillStyle = c.hex;
    ctx.fillRect(curX, barBox.y, segW, barBox.h);
    curX += segW;
  });
  ctx.restore();

  // 色卡明细网格
  const gap = 18;
  const cardW = Math.floor((barBox.w - gap * (layout.swatchCols - 1)) / layout.swatchCols);
  colors.forEach((c, idx) => {
    const row = Math.floor(idx / layout.swatchCols);
    const col = idx % layout.swatchCols;
    const x = barBox.x + col * (cardW + gap);
    const y = 880 + row * 140;

    ctx.fillStyle = '#FCF9F2';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 122, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 38, 30, 0.14)';
    ctx.stroke();

    ctx.fillStyle = c.hex;
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 12, cardW - 24, 42, 8);
    ctx.fill();

    ctx.fillStyle = '#1E1B18';
    ctx.font = '700 18px "Songti SC", Georgia, serif';
    ctx.fillText(c.name, x + 14, y + 80);

    ctx.fillStyle = '#5F584F';
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillText(`${c.hex} · ${Math.round(c.ratio * 100)}%`, x + 14, y + 104);
  });

  drawManifestoFooter(ctx, layout.width, layout.height);
  return canvas.toDataURL('image/png');
}

/* ============================================================================
 * 导出预览弹窗
 * ========================================================================== */

function openExportDialog(title, dataUrl, filename) {
  els.exportDialogTitle.textContent = `${title} · 预览与保存`;
  els.exportPreviewImg.src = dataUrl;
  els.exportDownloadLink.href = dataUrl;
  els.exportDownloadLink.download = filename;
  els.exportDialogMeta.textContent = `落款已印制繁荣主张：「${state.manifesto}」`;
  els.exportDialog.showModal();
}

function setupExportDialogEvents() {
  const closeDialog = () => {
    els.exportDialog.close();
    lastDialogTrigger?.focus();
  };
  els.exportDialogClose.addEventListener('click', closeDialog);
  els.exportDialogCancel.addEventListener('click', closeDialog);
  els.exportDialog.addEventListener('close', () => {
    lastDialogTrigger?.focus();
  });
  els.exportDownloadLink.addEventListener('click', () => {
    showToast('已开始下载高清 PNG 海报');
  });
}

/* ============================================================================
 * 启动应用
 * ========================================================================== */

async function bootstrap() {
  renderStorageGuard();
  setupStorageGuardEvents();

  renderManifesto();
  setupManifestoEvents();

  setupTabEvents();
  setupMicroscopeEvents();
  setupCapsuleEvents();
  setupPaletteEvents();
  setupExportDialogEvents();

  await renderMicroscopeModule();
  await renderCapsuleModule();
  await renderPaletteCanvasAndExtract(state.palette.colors.length === 0);

  switchTab(state.activeTab || 'microscope');
}

bootstrap();

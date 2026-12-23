/**
 * 《穿搭显微镜》交互控制与 Canvas 绘图模块
 */
import {
  ACCESSORY_CATEGORIES,
  DEFAULT_CAPSULE,
  MANIFESTO_PRESETS,
  MAX_ANCHORS,
  MAX_IMAGE_SIDE,
  SAMPLE_IMAGE_ASSETS,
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
 * 本地编辑部实拍样片加载器（零外链 · 离线安全 · 同源 Canvas 不污染）与优雅降级占位
 * ========================================================================== */

const sampleImageCache = new Map();

function drawEditorialFallback(ctx, w, h, title = 'EDITORIAL ARCHIVE', subtitle = '本地样片暂未加载 · 支持直接上传穿搭照') {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#F3ECE0');
  grad.addColorStop(1, '#E5D9C6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const pad = Math.round(Math.min(w, h) * 0.06);
  ctx.save();
  ctx.strokeStyle = 'rgba(42, 34, 26, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // 光学十字准星装饰
  const cx = w / 2;
  const cy = h * 0.44;
  const r = Math.min(w, h) * 0.14;
  ctx.strokeStyle = 'rgba(150, 71, 42, 0.35)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.moveTo(cx - r * 1.35, cy);
  ctx.lineTo(cx + r * 1.35, cy);
  ctx.moveTo(cx, cy - r * 1.35);
  ctx.lineTo(cx, cy + r * 1.35);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#96472A';
  ctx.font = `600 ${Math.max(11, Math.round(w * 0.024))}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText('OUTFIT MICROSCOPE · OFFLINE STUDIO', cx, cy + r + 34);

  ctx.fillStyle = '#1E1B18';
  ctx.font = `700 ${Math.max(15, Math.round(w * 0.042))}px "Songti SC", "STSong", Georgia, serif`;
  ctx.fillText(title, cx, cy + r + 66);

  ctx.fillStyle = '#5F584F';
  ctx.font = `400 ${Math.max(12, Math.round(w * 0.026))}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.fillText(subtitle, cx, cy + r + 96);
  ctx.restore();
}

function loadSampleImage(assetId) {
  const asset = SAMPLE_IMAGE_ASSETS[assetId] || SAMPLE_IMAGE_ASSETS['trench-editorial'];
  if (!asset) {
    return Promise.reject(new Error(`Unknown sample asset: ${assetId}`));
  }
  if (sampleImageCache.has(asset.src)) {
    return sampleImageCache.get(asset.src);
  }
  const promise = loadImageElement(asset.src).catch((err) => {
    sampleImageCache.delete(asset.src);
    throw err;
  });
  sampleImageCache.set(asset.src, promise);
  return promise;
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
let microCursor = { x: 0.5, y: 0.5 };
let paletteCursor = { x: 0.5, y: 0.5 };
let activeMobileCapsuleIndex = 0;
let microRenderSeq = 0;
let paletteRenderSeq = 0;
let capsuleRenderSeq = 0;
const renderedTabs = new Set();
let persistTimer = null;
let hasPendingPersist = false;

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
  microReticle: document.getElementById('micro-reticle'),
  anchorLayer: document.getElementById('anchor-layer'),
  anchorStrip: document.getElementById('anchor-strip'),
  anchorCounter: document.getElementById('anchor-counter'),
  addAnchorBtn: document.getElementById('add-anchor-btn'),
  anchorNudgeBtns: Array.from(document.querySelectorAll('[data-anchor-nudge]')),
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
  paletteReticle: document.getElementById('palette-reticle'),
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
  cropNudgeBtns: Array.from(document.querySelectorAll('[data-crop-nudge]')),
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

function cancelPendingPersist() {
  if (persistTimer !== null) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  hasPendingPersist = false;
}

function persistState() {
  cancelPendingPersist();
  const res = saveStateToStorage(getSafeLocalStorage(), state, storageGuard, STORAGE_KEY);
  renderStorageGuard();
  return res;
}

function schedulePersistState(delayMs = 300) {
  hasPendingPersist = true;
  if (persistTimer !== null) {
    clearTimeout(persistTimer);
  }
  persistTimer = setTimeout(() => {
    persistTimer = null;
    if (!hasPendingPersist) return;
    hasPendingPersist = false;
    persistState();
  }, delayMs);
}

function flushPendingPersist() {
  if (!hasPendingPersist) return null;
  return persistState();
}

function setupPersistenceFlushEvents() {
  window.addEventListener('pagehide', () => {
    flushPendingPersist();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPendingPersist();
    }
  });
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
    schedulePersistState();
  });
}

/* ============================================================================
 * 模块切换 Tablist（支持键盘左右方向键）
 * ========================================================================== */

async function switchTab(tabName, options = {}) {
  const { persist = true } = options;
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
  if (persist) {
    persistState();
  }
  if (tabName === 'microscope') {
    if (!renderedTabs.has('microscope')) {
      await renderMicroscopeModule();
    }
  } else if (tabName === 'capsule') {
    await renderCapsuleModule();
  } else if (tabName === 'palette') {
    await renderPaletteCanvasAndExtract(state.palette.colors.length === 0);
  }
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
      return true;
    } catch {
      // 回退至内置本地编辑部样片
    }
  }
  const resolvedId = sampleId === 'blazer-vintage' ? 'blazer-vintage' : 'trench-editorial';
  try {
    const img = await loadSampleImage(resolvedId);
    drawCoverImage(ctx, img, width, height);
    return true;
  } catch {
    const sample = SAMPLE_OUTFITS.find((s) => s.id === resolvedId);
    drawEditorialFallback(ctx, width, height, sample?.title || '穿搭观察样片');
    return false;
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
  els.anchorNudgeBtns.forEach((btn) => {
    btn.disabled = disabled;
  });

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

function positionReticle(reticleEl, x, y) {
  if (!reticleEl) return;
  reticleEl.style.left = `${(x * 100).toFixed(2)}%`;
  reticleEl.style.top = `${(y * 100).toFixed(2)}%`;
}

function getArrowDelta(key, shiftKey) {
  const step = shiftKey ? 0.05 : 0.02;
  if (key === 'ArrowLeft') return { dx: -step, dy: 0 };
  if (key === 'ArrowRight') return { dx: step, dy: 0 };
  if (key === 'ArrowUp') return { dx: 0, dy: -step };
  if (key === 'ArrowDown') return { dx: 0, dy: step };
  return null;
}

function getDirectionDelta(dir, step = 0.02) {
  if (dir === 'left') return { dx: -step, dy: 0 };
  if (dir === 'right') return { dx: step, dy: 0 };
  if (dir === 'up') return { dx: 0, dy: -step };
  if (dir === 'down') return { dx: 0, dy: step };
  return null;
}

function syncSelectedAnchorInPlace(anchorId) {
  state.microscope.selectedAnchorId = anchorId;
  els.anchorLayer.querySelectorAll('.anchor-pin').forEach((el) => {
    const active = el.dataset.anchorId === anchorId;
    el.classList.toggle('selected', active);
    el.setAttribute('aria-pressed', String(active));
  });
  els.anchorStrip.querySelectorAll('.anchor-tab').forEach((el, idx) => {
    const a = state.microscope.anchors[idx];
    el.classList.toggle('selected', Boolean(a && a.id === anchorId));
  });
  renderAnchorForm();
}

function nudgeAnchorInPlace(anchorId, dx, dy) {
  const idx = state.microscope.anchors.findIndex((a) => a.id === anchorId);
  if (idx === -1) return;
  const current = state.microscope.anchors[idx];
  const nx = clamp(current.x + dx, 0.04, 0.96);
  const ny = clamp(current.y + dy, 0.04, 0.96);
  state.microscope.anchors = updateAnchor(state.microscope.anchors, anchorId, { x: nx, y: ny });
  if (state.microscope.selectedAnchorId !== anchorId) {
    syncSelectedAnchorInPlace(anchorId);
  }
  const pin = els.anchorLayer.querySelector(`.anchor-pin[data-anchor-id="${anchorId}"]`);
  if (pin) {
    pin.style.left = `${(nx * 100).toFixed(2)}%`;
    pin.style.top = `${(ny * 100).toFixed(2)}%`;
  }
  renderLoupe(false);
  persistState();
  const code = formatAnchorIndex(idx);
  showToast(`已微调锚点 ${code} 位置（${Math.round(nx * 100)}%, ${Math.round(ny * 100)}%）`);
}

function createAnchorAt(nx, ny) {
  const cx = clamp(nx, 0.04, 0.96);
  const cy = clamp(ny, 0.04, 0.96);
  const res = addAnchor(state.microscope.anchors, cx, cy);
  if (res.limitReached) {
    showToast(`最多添加 ${MAX_ANCHORS} 个细节锚点`);
    return false;
  }
  state.microscope.anchors = res.anchors;
  state.microscope.selectedAnchorId = res.added.id;
  renderAnchors();
  renderLoupe(true);
  renderAnchorForm();
  persistState();
  showToast(`已添加锚点 ${formatAnchorIndex(res.anchors.length - 1)}`);
  return true;
}

function renderAnchors() {
  const anchors = state.microscope.anchors;
  els.anchorCounter.textContent = `${anchors.length} / ${MAX_ANCHORS} 锚点`;
  if (els.addAnchorBtn) {
    els.addAnchorBtn.disabled = anchors.length >= MAX_ANCHORS;
  }
  els.anchorLayer.innerHTML = '';
  els.anchorStrip.innerHTML = '';

  anchors.forEach((anchor, idx) => {
    const code = formatAnchorIndex(idx);
    const isSelected = anchor.id === state.microscope.selectedAnchorId;

    // 画面上的可拖拽/键盘微调锚点按钮
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'anchor-pin' + (isSelected ? ' selected' : '');
    pin.style.left = `${(anchor.x * 100).toFixed(2)}%`;
    pin.style.top = `${(anchor.y * 100).toFixed(2)}%`;
    pin.textContent = code;
    pin.dataset.anchorId = anchor.id;
    pin.setAttribute('aria-label', `锚点 ${code}：${anchor.title}，按方向键可微调位置`);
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
    pin.addEventListener('keydown', (e) => {
      const delta = getArrowDelta(e.key, e.shiftKey);
      if (!delta) return;
      e.preventDefault();
      e.stopPropagation();
      nudgeAnchorInPlace(anchor.id, delta.dx, delta.dy);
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
    stripBtn.dataset.anchorId = anchor.id;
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

function updateSelectedAnchorTitleDom(anchorId, title) {
  const idx = state.microscope.anchors.findIndex((a) => a.id === anchorId);
  if (idx === -1) return;
  const code = formatAnchorIndex(idx);
  const pin = Array.from(els.anchorLayer.children).find((el) => el.dataset?.anchorId === anchorId);
  if (pin) {
    pin.setAttribute('aria-label', `锚点 ${code}：${title}，按方向键可微调位置`);
  }
  const stripBtn = Array.from(els.anchorStrip.children).find((el) => el.dataset?.anchorId === anchorId);
  if (stripBtn) {
    stripBtn.textContent = `${code} ${title || '未命名细节'}`;
  }
}

async function renderMicroscopeModule() {
  const seq = ++microRenderSeq;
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
  if (seq !== microRenderSeq) return;
  renderAnchors();
  renderLoupe(false);
  renderAnchorForm();
  renderedTabs.add('microscope');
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
    microCursor = { x: nx, y: ny };
    createAnchorAt(nx, ny);
  });

  // 键盘操作主图画布（方向键移动定位点，回车/空格添加锚点）
  els.microCanvas.addEventListener('focus', () => {
    if (els.microReticle) {
      positionReticle(els.microReticle, microCursor.x, microCursor.y);
      els.microReticle.hidden = false;
    }
  });
  els.microCanvas.addEventListener('blur', () => {
    if (els.microReticle) els.microReticle.hidden = true;
  });
  els.microCanvas.addEventListener('keydown', (e) => {
    const delta = getArrowDelta(e.key, e.shiftKey);
    if (delta) {
      e.preventDefault();
      microCursor.x = clamp(microCursor.x + delta.dx, 0.04, 0.96);
      microCursor.y = clamp(microCursor.y + delta.dy, 0.04, 0.96);
      positionReticle(els.microReticle, microCursor.x, microCursor.y);
      if (els.microReticle) els.microReticle.hidden = false;
      els.srAnnouncer.textContent = `主图定位点 X ${Math.round(microCursor.x * 100)}% Y ${Math.round(microCursor.y * 100)}%`;
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      createAnchorAt(microCursor.x, microCursor.y);
    }
  });

  // 单击按钮添加锚点（无拖拽/无精确点选替代方案）
  els.addAnchorBtn?.addEventListener('click', () => {
    let tx = microCursor.x;
    let ty = microCursor.y;
    const hasOverlap = () =>
      state.microscope.anchors.some((a) => Math.hypot(a.x - tx, a.y - ty) < 0.02);
    let tries = 0;
    while (hasOverlap() && tries < 12) {
      tx = 0.2 + ((tx - 0.2 + 0.11) % 0.62);
      ty = 0.2 + ((ty - 0.2 + 0.09) % 0.62);
      tries += 1;
    }
    microCursor = { x: clamp(tx, 0.04, 0.96), y: clamp(ty, 0.04, 0.96) };
    createAnchorAt(microCursor.x, microCursor.y);
  });

  // 4 向单次点击微调当前选中锚点位置
  els.anchorNudgeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = getSelectedAnchor();
      if (!selected) return;
      const delta = getDirectionDelta(btn.dataset.anchorNudge, 0.03);
      if (!delta) return;
      nudgeAnchorInPlace(selected.id, delta.dx, delta.dy);
    });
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
  const syncAnchorField = (field, value, immediate = false) => {
    const selected = getSelectedAnchor();
    if (!selected) return;
    state.microscope.anchors = updateAnchor(state.microscope.anchors, selected.id, { [field]: value });
    if (field === 'title') {
      const updated = state.microscope.anchors.find((a) => a.id === selected.id);
      updateSelectedAnchorTitleDom(selected.id, updated ? updated.title : value);
    }
    if (immediate) {
      persistState();
    } else {
      schedulePersistState();
    }
  };
  els.anchorTitle.addEventListener('input', () => syncAnchorField('title', els.anchorTitle.value));
  els.anchorCategory.addEventListener('change', () => syncAnchorField('category', els.anchorCategory.value, true));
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
      // 回退示例单品图
    }
  }
  try {
    const img = await loadSampleImage(DEFAULT_CAPSULE.itemSampleId || 'capsule-core-trench');
    drawCoverImage(ctx, img, w, h);
  } catch {
    drawEditorialFallback(ctx, w, h, state.capsule.itemName || '核心单品', '可上传或从主图框选');
  }
}

async function drawCapsuleLookToCanvas(canvas, look) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  if (look.customPhoto) {
    try {
      const img = await loadImageElement(look.customPhoto);
      drawCoverImage(ctx, img, width, height);
      return;
    } catch {
      // 回退至内置本地样片
    }
  }
  try {
    const img = await loadSampleImage(look.sampleId || 'capsule-commute');
    drawCoverImage(ctx, img, width, height);
  } catch {
    drawEditorialFallback(ctx, width, height, look.scene || '场景穿搭');
  }
}

async function renderCapsuleModule() {
  const seq = ++capsuleRenderSeq;
  els.capsuleItemName.value = state.capsule.itemName;
  els.capsuleItemNote.value = state.capsule.itemNote;

  els.capsuleModeBtns.forEach((btn) => {
    const active = Number(btn.dataset.capsuleMode) === state.capsule.mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  await renderCapsuleItemPreview();
  if (seq !== capsuleRenderSeq) return;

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
    await drawCapsuleLookToCanvas(canvas, look);
    if (seq !== capsuleRenderSeq) return;

    sceneInput.addEventListener('input', () => {
      state.capsule = updateCapsuleLook(state.capsule, look.id, { scene: sceneInput.value });
      pill.textContent = `LOOK ${num} · ${sceneInput.value || '场景'}`;
      schedulePersistState();
    });
    piecesInput.addEventListener('input', () => {
      state.capsule = updateCapsuleLook(state.capsule, look.id, { pieces: piecesInput.value });
      schedulePersistState();
    });
    noteInput.addEventListener('input', () => {
      state.capsule = updateCapsuleLook(state.capsule, look.id, { reuseNote: noteInput.value });
      schedulePersistState();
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
  renderedTabs.add('capsule');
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
    schedulePersistState();
  });

  els.capsuleItemNote.addEventListener('input', () => {
    state.capsule.itemNote = els.capsuleItemNote.value.slice(0, 80);
    schedulePersistState();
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
  els.capsuleCropBtn.addEventListener('click', async () => {
    lastDialogTrigger = els.capsuleCropBtn;
    if (!renderedTabs.has('microscope')) {
      await renderMicroscopeModule();
    }
    renderCropPreview();
    els.cropDialog.showModal();
  });

  const closeCrop = () => {
    if (els.cropDialog.open) els.cropDialog.close();
    lastDialogTrigger?.focus();
  };

  const applyCropSelection = async () => {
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
  };

  const nudgeCropCenter = (dx, dy) => {
    cropState.cx = clamp(cropState.cx + dx, 0.12, 0.88);
    cropState.cy = clamp(cropState.cy + dy, 0.12, 0.88);
    renderCropPreview();
    els.srAnnouncer.textContent = `框选中心 X ${Math.round(cropState.cx * 100)}% Y ${Math.round(cropState.cy * 100)}%`;
  };

  els.cropSourceCanvas.addEventListener('click', (e) => {
    const rect = els.cropSourceCanvas.getBoundingClientRect();
    cropState.cx = clamp((e.clientX - rect.left) / rect.width, 0.12, 0.88);
    cropState.cy = clamp((e.clientY - rect.top) / rect.height, 0.12, 0.88);
    renderCropPreview();
  });

  els.cropSourceCanvas.addEventListener('keydown', (e) => {
    const delta = getArrowDelta(e.key, e.shiftKey);
    if (delta) {
      e.preventDefault();
      nudgeCropCenter(delta.dx, delta.dy);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      applyCropSelection();
    }
  });

  els.cropNudgeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = getDirectionDelta(btn.dataset.cropNudge, 0.04);
      if (!delta) return;
      nudgeCropCenter(delta.dx, delta.dy);
    });
  });

  els.cropSizeRange.addEventListener('input', () => {
    cropState.size = Number(els.cropSizeRange.value) / 100;
    renderCropPreview();
  });

  els.cropDialogClose.addEventListener('click', closeCrop);
  els.cropDialogCancel.addEventListener('click', closeCrop);
  els.cropDialog.addEventListener('close', () => {
    lastDialogTrigger?.focus();
  });

  els.cropDialogApply.addEventListener('click', applyCropSelection);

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
  const seq = ++paletteRenderSeq;
  await drawOutfitToCanvas(els.paletteCanvas, state.palette.sampleId, state.palette.customPhoto);
  if (seq !== paletteRenderSeq) return;
  if (forceExtract || state.palette.colors.length === 0) {
    const ctx = els.paletteCanvas.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, els.paletteCanvas.width, els.paletteCanvas.height);
    state.palette.colors = extractPaletteFromPixels(imgData.data, { maxColors: 5 });
    persistState();
  }
  renderPaletteUI();
  renderedTabs.add('palette');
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
      schedulePersistState();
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

  const samplePaletteAt = (nx, ny) => {
    if (!state.palette.eyedropperActive) return false;
    const px = Math.floor(clamp(nx, 0, 0.999) * els.paletteCanvas.width);
    const py = Math.floor(clamp(ny, 0, 0.999) * els.paletteCanvas.height);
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
    return true;
  };

  els.paletteCanvas.addEventListener('click', (e) => {
    if (!state.palette.eyedropperActive) return;
    const rect = els.paletteCanvas.getBoundingClientRect();
    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 0.999);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0, 0.999);
    paletteCursor = { x: nx, y: ny };
    samplePaletteAt(nx, ny);
  });

  els.paletteCanvas.addEventListener('focus', () => {
    if (els.paletteReticle) {
      positionReticle(els.paletteReticle, paletteCursor.x, paletteCursor.y);
      els.paletteReticle.hidden = false;
    }
  });
  els.paletteCanvas.addEventListener('blur', () => {
    if (els.paletteReticle) els.paletteReticle.hidden = true;
  });
  els.paletteCanvas.addEventListener('keydown', (e) => {
    const delta = getArrowDelta(e.key, e.shiftKey);
    if (delta) {
      e.preventDefault();
      paletteCursor.x = clamp(paletteCursor.x + delta.dx, 0.02, 0.98);
      paletteCursor.y = clamp(paletteCursor.y + delta.dy, 0.02, 0.98);
      positionReticle(els.paletteReticle, paletteCursor.x, paletteCursor.y);
      if (els.paletteReticle) els.paletteReticle.hidden = false;
      els.srAnnouncer.textContent = `取色点 X ${Math.round(paletteCursor.x * 100)}% Y ${Math.round(paletteCursor.y * 100)}%`;
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!state.palette.eyedropperActive) {
        showToast('请先开启「吸管补色」再按回车或空格取色');
        return;
      }
      samplePaletteAt(paletteCursor.x, paletteCursor.y);
    }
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
  const anchors = state.microscope.anchors.slice(0, MAX_ANCHORS);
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
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(photoBox.x, photoBox.y, photoBox.w, photoBox.h, 16);
  ctx.stroke();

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
  setupPersistenceFlushEvents();

  await switchTab(state.activeTab || 'microscope', { persist: false });
}

bootstrap();

/**
 * 《脆皮捏捏工坊》主应用控制器
 */

import {
  FEELS,
  GESTURES,
  SHELL_STATES,
  SQUISHY_PRESETS,
  STORAGE_KEY,
  TEMPERATURES,
  TOPPINGS,
  TRAYS,
  buildCorruptExportText,
  createDefaultDiy,
  getActiveVisualConfig,
  getGestureById,
  getPresetById,
  getTempById,
  isPresetDefaultConfig,
  loadStateFromStorage,
  resetCorruptStorageKey,
  sanitizeDiyConfig,
  saveStateToStorage,
} from './core.js';
import { SquishyAudioEngine } from './audio.js';
import { SquishySceneEngine } from './scene.js';

function getSafeLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const loaded = loadStateFromStorage(getSafeLocalStorage(), STORAGE_KEY);
let state = loaded.state;
const storageGuard = loaded.guard;

const audio = new SquishyAudioEngine();
audio.setMuted(state.muted);

const $ = (id) => document.getElementById(id);

const els = {
  storageBanner: $('storage-guard-banner'),
  storageTitle: $('storage-guard-title'),
  storageMsg: $('storage-guard-message'),
  storageCorruptTools: $('storage-corrupt-tools'),
  storageRawContent: $('storage-raw-content'),
  storageExportRaw: $('storage-export-raw'),
  storageResetTrigger: $('storage-reset-trigger'),
  storageResetConfirm: $('storage-reset-confirm'),
  storageResetConfirmBtn: $('storage-reset-confirm-btn'),
  storageResetCancelBtn: $('storage-reset-cancel-btn'),

  muteToggle: $('mute-toggle'),
  muteLabel: $('mute-label'),
  openDiyBtn: $('open-diy-btn'),

  activeName: $('active-name'),
  activeSubtitle: $('active-subtitle'),
  shellStateBadge: $('shell-state-badge'),
  tempBadge: $('temp-badge'),
  shardCountBadge: $('shard-count-badge'),
  integrityFill: $('integrity-fill'),
  canvasWrap: $('canvas-wrap'),
  completionToast: $('completion-toast'),
  completionText: $('completion-text'),
  shellHint: $('shell-hint'),
  canvas: $('squishy-canvas'),
  webglFallback: $('webgl-fallback'),

  kbRotLeft: $('kb-rot-left'),
  kbRotRight: $('kb-rot-right'),
  kbPoke: $('kb-poke'),
  kbPinch: $('kb-pinch'),
  kbPress: $('kb-press'),
  kbPeel: $('kb-peel'),
  resetShellBtn: $('reset-shell-btn'),

  presetList: $('preset-list'),
  gestureList: $('gesture-list'),
  gestureDesc: $('gesture-desc'),
  feelList: $('feel-list'),
  tempList: $('temp-list'),
  tempDesc: $('temp-desc'),
  trayList: $('tray-list'),

  statSquishes: $('stat-squishes'),
  statPeels: $('stat-peels'),
  statWaxDips: $('stat-waxdips'),

  diyDialog: $('diy-dialog'),
  diyForm: $('diy-form'),
  diyCloseBtn: $('diy-close-btn'),
  diyShape: $('diy-shape'),
  diyFeel: $('diy-feel'),
  diyCoreA: $('diy-core-a'),
  diyCoreB: $('diy-core-b'),
  diyLava: $('diy-lava'),
  diyLavaColor: $('diy-lava-color'),
  diyWaxLayers: $('diy-wax-layers'),
  diyLayersVal: $('diy-layers-val'),
  diyWaxColor: $('diy-wax-color'),
  diyIce: $('diy-ice'),
  diyToppings: $('diy-toppings'),
  diyResetPresetBtn: $('diy-reset-preset-btn'),
};

function renderStorageGuard() {
  if (!els.storageBanner) return;
  if (storageGuard.status === 'ok') {
    els.storageBanner.hidden = true;
    els.storageCorruptTools.hidden = true;
    els.storageResetConfirm.hidden = true;
    return;
  }

  els.storageBanner.hidden = false;
  if (storageGuard.status === 'corrupt') {
    els.storageTitle.textContent = '检测到损坏存档（已锁定保护）';
    els.storageMsg.textContent = storageGuard.message;
    els.storageCorruptTools.hidden = false;
    els.storageRawContent.textContent = storageGuard.corruptRaw || '';
  } else if (storageGuard.status === 'quota') {
    els.storageTitle.textContent = '本地存储空间不足';
    els.storageMsg.textContent = storageGuard.message;
    els.storageCorruptTools.hidden = true;
  } else {
    els.storageTitle.textContent = '临时内存运行模式';
    els.storageMsg.textContent = storageGuard.message;
    els.storageCorruptTools.hidden = true;
  }
}

function persistState() {
  saveStateToStorage(getSafeLocalStorage(), state, storageGuard, STORAGE_KEY);
  renderStorageGuard();
}

const scene = new SquishySceneEngine(els.canvas, {
  onShellChange({ integrity, shellState, shardCount }) {
    const meta = SHELL_STATES[shellState] || SHELL_STATES.intact;
    els.shellStateBadge.textContent = `${meta.label} · ${integrity}%`;
    els.shellStateBadge.dataset.state = shellState;
    els.shardCountBadge.textContent = `碎壳 ${shardCount} 片`;
    els.shellHint.textContent = meta.hint;
    if (els.integrityFill) {
      els.integrityFill.style.width = `${integrity}%`;
      els.integrityFill.dataset.state = shellState;
    }
  },
  onCompletionPhase({ phase }) {
    if (phase === 'launch') {
      audio.playCompletionLaunch({ tempId: state.tempId });
      if (els.completionToast) {
        els.completionToast.hidden = true;
      }
    } else if (phase === 'impact') {
      audio.playCompletionImpact({
        trayId: state.trayId,
        feelId: state.feelId,
        tempId: state.tempId,
      });
    } else if (phase === 'completed') {
      if (els.completionToast) {
        els.completionToast.hidden = false;
      }
    } else if (phase === 'idle') {
      if (els.completionToast) {
        els.completionToast.hidden = true;
      }
    }
  },
  onInteract({ gestureId, pan, impact, feelId, tempId, waxLayers, bareCore }) {
    if (gestureId === 'peel' && !bareCore) {
      state.stats.peels += 1;
      audio.playPeel({ pan, tempId });
    } else {
      state.stats.squishes += 1;
      audio.playSquish({
        pan,
        feelId,
        tempId,
        gestureId: bareCore && gestureId === 'peel' ? 'pinch' : gestureId,
        strength: gestureId === 'press' ? 1.1 : 0.88,
      });
      if (impact.damage > 0) {
        audio.playCrackle({
          pan,
          intensity: gestureId === 'press' ? 0.92 : 0.68,
          tempId,
          waxLayers,
          count: Math.max(2, impact.spawnShards || 2),
        });
      }
    }
    renderStats();
    persistState();
  },
  onTrayBounce({ pan, trayId, strength }) {
    audio.playTrayClink({ pan, trayId, strength });
  },
});

window.__squishyDiagnostics = () => scene.getDiagnostics();

let sceneBootstrapped = false;
let bootstrapRafId = null;

function ensureSceneInitialized({ resetIntegrity = true } = {}) {
  if (sceneBootstrapped) return;
  sceneBootstrapped = true;
  if (bootstrapRafId !== null) {
    cancelAnimationFrame(bootstrapRafId);
    bootstrapRafId = null;
  }
  scene.init();
  if (!scene.webglAvailable && els.webglFallback) {
    els.webglFallback.hidden = false;
  }
  applyAllToScene({ resetIntegrity });
}

function renderStats() {
  els.statSquishes.textContent = String(state.stats.squishes);
  els.statPeels.textContent = String(state.stats.peels);
  els.statWaxDips.textContent = String(state.stats.waxDips);
}

function renderMuteButton() {
  els.muteToggle.setAttribute('aria-pressed', String(state.muted));
  els.muteLabel.textContent = state.muted ? 'ASMR 音效已静音' : 'ASMR 音效已开';
}

function renderActiveHeader() {
  const vis = getActiveVisualConfig(state);
  els.activeName.textContent = vis.name;
  els.activeSubtitle.textContent = vis.subtitle;
  const temp = getTempById(state.tempId);
  els.tempBadge.textContent = `${temp.label} ${temp.badge}`;
  els.tempBadge.dataset.temp = state.tempId;
  els.tempDesc.textContent = temp.desc;
  els.gestureDesc.textContent = getGestureById(state.gestureId).desc;
  if (els.canvasWrap) {
    els.canvasWrap.dataset.temp = state.tempId;
  }
}

function renderControls() {
  // 预设造型
  els.presetList.replaceChildren();
  for (const preset of SQUISHY_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.dataset.preset = preset.id;
    const isActive = !state.useCustomDiy && state.presetId === preset.id;
    btn.setAttribute('aria-pressed', String(isActive));

    const swatch = document.createElement('span');
    swatch.className = 'preset-swatch';
    swatch.setAttribute('aria-hidden', 'true');
    swatch.style.background = `linear-gradient(135deg, ${preset.waxColor} 0%, ${preset.coreColorA} 100%)`;

    const label = document.createElement('span');
    label.className = 'preset-name';
    label.textContent = preset.name;

    btn.append(swatch, label);
    btn.addEventListener('click', () => {
      state.presetId = preset.id;
      state.feelId = preset.defaultFeel;
      state.useCustomDiy = false;
      state.diy = createDefaultDiy(preset);
      applyAllToScene({ resetIntegrity: true });
      audio.playWaxDip();
      renderControls();
      renderActiveHeader();
      persistState();
    });
    els.presetList.append(btn);
  }

  // 手势
  els.gestureList.replaceChildren();
  for (const g of GESTURES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.gesture = g.id;
    btn.textContent = g.label;
    btn.setAttribute('aria-pressed', String(state.gestureId === g.id));
    btn.addEventListener('click', () => {
      state.gestureId = g.id;
      if (!sceneBootstrapped) {
        ensureSceneInitialized({ resetIntegrity: true });
      } else {
        scene.setGesture(g.id);
      }
      renderControls();
      renderActiveHeader();
      persistState();
    });
    els.gestureList.append(btn);
  }

  // 手感
  els.feelList.replaceChildren();
  for (const f of FEELS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.feel = f.id;
    btn.textContent = f.label;
    btn.setAttribute('aria-pressed', String(state.feelId === f.id));
    btn.addEventListener('click', () => {
      state.feelId = f.id;
      if (!sceneBootstrapped) {
        ensureSceneInitialized({ resetIntegrity: true });
      } else {
        scene.setFeel(f.id);
      }
      renderControls();
      persistState();
    });
    els.feelList.append(btn);
  }

  // 温度
  els.tempList.replaceChildren();
  for (const t of TEMPERATURES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.temp = t.id;
    btn.textContent = `${t.label} ${t.badge}`;
    btn.setAttribute('aria-pressed', String(state.tempId === t.id));
    btn.addEventListener('click', () => {
      state.tempId = t.id;
      if (!sceneBootstrapped) {
        ensureSceneInitialized({ resetIntegrity: true });
      } else {
        scene.setTemperature(t.id);
      }
      renderControls();
      renderActiveHeader();
      persistState();
    });
    els.tempList.append(btn);
  }

  // 托盘
  els.trayList.replaceChildren();
  for (const tr of TRAYS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.tray = tr.id;
    btn.textContent = tr.label;
    btn.setAttribute('aria-pressed', String(state.trayId === tr.id));
    btn.addEventListener('click', () => {
      state.trayId = tr.id;
      if (!sceneBootstrapped) {
        ensureSceneInitialized({ resetIntegrity: true });
      } else {
        scene.setTray(tr.id);
      }
      audio.playTrayClink({ pan: 0, trayId: tr.id, strength: 0.7 });
      renderControls();
      persistState();
    });
    els.trayList.append(btn);
  }
}

function applyAllToScene({ resetIntegrity = false } = {}) {
  if (!sceneBootstrapped) {
    ensureSceneInitialized({ resetIntegrity });
    return;
  }
  scene.setGesture(state.gestureId);
  scene.setFeel(state.feelId);
  scene.setTemperature(state.tempId);
  scene.setTray(state.trayId);
  scene.loadVisualConfig(getActiveVisualConfig(state), { resetIntegrity });
}

function populateDiySelects() {
  els.diyShape.replaceChildren();
  for (const p of SQUISHY_PRESETS) {
    const opt = document.createElement('option');
    opt.value = p.shape;
    opt.textContent = p.name;
    els.diyShape.append(opt);
  }

  els.diyFeel.replaceChildren();
  for (const f of FEELS) {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = `${f.label}（${f.desc}）`;
    els.diyFeel.append(opt);
  }

  els.diyToppings.replaceChildren();
  for (const t of TOPPINGS) {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.label;
    els.diyToppings.append(opt);
  }
}

function applyDiyFormValues(config, feelId) {
  els.diyShape.value = config.shape;
  els.diyFeel.value = feelId;
  els.diyCoreA.value = config.coreColorA;
  els.diyCoreB.value = config.coreColorB;
  els.diyLava.checked = Boolean(config.lavaFilling);
  els.diyLavaColor.value = config.lavaColor;
  els.diyWaxLayers.value = String(config.waxLayers);
  els.diyLayersVal.textContent = String(config.waxLayers);
  els.diyWaxColor.value = config.waxColor;
  els.diyIce.checked = Boolean(config.iceTranslucent);
  els.diyToppings.value = config.toppings;
}

function syncDiyFormFromState() {
  applyDiyFormValues(getActiveVisualConfig(state), state.feelId);
}

function bindEvents() {
  els.muteToggle.addEventListener('click', () => {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    renderMuteButton();
    persistState();
  });

  // 画布首次交互前若尚未完成延迟初始化，立即初始化 3D 场景
  els.canvas?.addEventListener(
    'pointerdown',
    () => {
      ensureSceneInitialized({ resetIntegrity: true });
    },
    { once: true, capture: true },
  );

  // 键盘兜底操作栏
  els.kbRotLeft.addEventListener('click', () => {
    ensureSceneInitialized({ resetIntegrity: true });
    scene.rotateBy(-0.55);
  });
  els.kbRotRight.addEventListener('click', () => {
    ensureSceneInitialized({ resetIntegrity: true });
    scene.rotateBy(0.55);
  });
  els.kbPoke.addEventListener('click', () => {
    ensureSceneInitialized({ resetIntegrity: true });
    scene.triggerKeyboardAction('poke');
  });
  els.kbPinch.addEventListener('click', () => {
    ensureSceneInitialized({ resetIntegrity: true });
    scene.triggerKeyboardAction('pinch');
  });
  els.kbPress.addEventListener('click', () => {
    ensureSceneInitialized({ resetIntegrity: true });
    scene.triggerKeyboardAction('press');
  });
  els.kbPeel.addEventListener('click', () => {
    ensureSceneInitialized({ resetIntegrity: true });
    scene.triggerKeyboardAction('peel');
  });

  els.resetShellBtn.addEventListener('click', () => {
    state.stats.waxDips += 1;
    ensureSceneInitialized({ resetIntegrity: true });
    scene.resetShell();
    audio.playWaxDip();
    renderStats();
    persistState();
  });

  // DIY 淋蜡弹窗
  els.openDiyBtn.addEventListener('click', () => {
    syncDiyFormFromState();
    els.diyDialog.showModal();
  });

  els.diyCloseBtn.addEventListener('click', () => {
    els.diyDialog.close();
  });

  els.diyDialog.addEventListener('click', (e) => {
    if (e.target === els.diyDialog) els.diyDialog.close();
  });

  els.diyWaxLayers.addEventListener('input', () => {
    els.diyLayersVal.textContent = els.diyWaxLayers.value;
  });

  els.diyResetPresetBtn.addEventListener('click', () => {
    const preset = getPresetById(els.diyShape.value || state.presetId);
    applyDiyFormValues(createDefaultDiy(preset), preset.defaultFeel);
  });

  els.diyForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const preset = getPresetById(els.diyShape.value);
    const nextDiy = sanitizeDiyConfig(
      {
        shape: els.diyShape.value,
        coreColorA: els.diyCoreA.value,
        coreColorB: els.diyCoreB.value,
        lavaFilling: els.diyLava.checked,
        lavaColor: els.diyLavaColor.value,
        waxLayers: Number(els.diyWaxLayers.value),
        waxColor: els.diyWaxColor.value,
        iceTranslucent: els.diyIce.checked,
        toppings: els.diyToppings.value,
      },
      preset,
    );
    state.presetId = preset.id;
    state.feelId = els.diyFeel.value;
    state.diy = nextDiy;
    state.useCustomDiy = !isPresetDefaultConfig(preset.id, state.feelId, nextDiy);
    state.stats.waxDips += 1;
    applyAllToScene({ resetIntegrity: true });
    audio.playWaxDip();
    renderControls();
    renderActiveHeader();
    renderStats();
    persistState();
    els.diyDialog.close();
  });

  // 损坏存档恢复与两步确认重置
  els.storageExportRaw.addEventListener('click', () => {
    const text = buildCorruptExportText(storageGuard.corruptKey || STORAGE_KEY, storageGuard.corruptRaw || '');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'squishy-corrupt-backup.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  els.storageResetTrigger.addEventListener('click', () => {
    els.storageResetConfirm.hidden = false;
  });

  els.storageResetCancelBtn.addEventListener('click', () => {
    els.storageResetConfirm.hidden = true;
  });

  els.storageResetConfirmBtn.addEventListener('click', () => {
    resetCorruptStorageKey(getSafeLocalStorage(), storageGuard, STORAGE_KEY);
    renderStorageGuard();
    persistState();
  });
}

populateDiySelects();
bindEvents();
renderStorageGuard();
renderMuteButton();
renderControls();
renderActiveHeader();
renderStats();
bootstrapRafId = requestAnimationFrame(() => {
  bootstrapRafId = null;
  ensureSceneInitialized({ resetIntegrity: true });
});

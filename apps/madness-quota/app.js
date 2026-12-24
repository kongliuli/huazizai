/**
 * Main controller for 《今天发疯额度》 (Madness Quota).
 * Connects Pointer + Keyboard gestures -> logic.mjs -> orb-engine.mjs -> audio.mjs -> DOM HUD & Result Card.
 */

import {
  ROUND_DURATION_MS,
  STORAGE_KEY,
  applyGesture,
  buildCorruptExportText,
  buildRoundSummary,
  createHistoryStorageGuard,
  createRoundState,
  formatDateKey,
  formatShareText,
  getMadnessTier,
  resetHistoryStorageKey,
  safeLoadHistory,
  safeSaveHistory,
} from './logic.mjs';
import { MadnessAudio } from './audio.mjs';
import { OrbEngine, renderShareCardCanvas } from './orb-engine.mjs';
import {
  createTimerState,
  getHistoryCloseFocusTarget,
  getRemainingMs,
  pauseTimer,
  resetTimer,
  resumeTimer,
  shouldResultPanelHandleKey,
  startTimer,
} from './round-timer.mjs';

const canvas = document.getElementById('orb-canvas');
const todayDateEl = document.getElementById('today-date');
const timerValueEl = document.getElementById('timer-value');
const timerBarEl = document.getElementById('timer-bar');
const phaseTagEl = document.getElementById('phase-tag');
const quotaValueEl = document.getElementById('quota-value');
const quotaBarEl = document.getElementById('quota-bar');
const tierLabelEl = document.getElementById('tier-label');
const comboBadgeEl = document.getElementById('combo-badge');
const feedbackPillEl = document.getElementById('feedback-pill');
const startOverlayEl = document.getElementById('start-overlay');
const btnStart = document.getElementById('btn-start');
const btnSound = document.getElementById('btn-sound');
const soundLabelEl = document.getElementById('sound-label');
const btnHistory = document.getElementById('btn-history');
const historyCountEl = document.getElementById('history-count');
const historyDialog = document.getElementById('history-dialog');
const historyListEl = document.getElementById('history-list');
const btnCloseHistory = document.getElementById('btn-close-history');

const resultPanelEl = document.getElementById('result-panel');
const resultDateEl = document.getElementById('result-date');
const resultQuotaEl = document.getElementById('result-quota');
const resultStyleBadgeEl = document.getElementById('result-style-badge');
const resultTitleEl = document.getElementById('result-title');
const resultSubtitleEl = document.getElementById('result-subtitle');
const resultCopyEl = document.getElementById('result-copy');
const resultBreakdownEl = document.getElementById('result-breakdown');
const resultMetaLineEl = document.getElementById('result-meta-line');
const resultToastEl = document.getElementById('result-toast');
const btnDownloadPng = document.getElementById('btn-download-png');
const btnCopyText = document.getElementById('btn-copy-text');
const btnReplay = document.getElementById('btn-replay');

const chipNodes = new Map(
  Array.from(document.querySelectorAll('.gesture-chip')).map((el) => [el.dataset.gesture, el]),
);
const countNodes = new Map(
  Array.from(document.querySelectorAll('[data-count]')).map((el) => [el.dataset.count, el]),
);

const audio = new MadnessAudio();
const orb = new OrbEngine(canvas);

// Reduced motion handling
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
orb.setReducedMotion(reducedMotionQuery.matches);
reducedMotionQuery.addEventListener?.('change', (e) => {
  orb.setReducedMotion(e.matches);
  syncOrbPlayback();
  if (e.matches) {
    orb.render();
  }
});

const storageGuard = createHistoryStorageGuard();

function getStorageSafe() {
  try {
    return window.localStorage;
  } catch {
    storageGuard.status = 'restricted';
    storageGuard.locked = false;
    storageGuard.message = '当前浏览器处于隐私模式或受限存储环境，本次记录仅在当前会话生效，刷新后不会保留。';
    return null;
  }
}

// Runtime state
let phase = 'ready'; // 'ready' | 'playing' | 'climax' | 'result'
let roundState = createRoundState();
let timerState = createTimerState(ROUND_DURATION_MS);
let timerRafId = null;
let climaxTimeoutId = null;
let historyModalActive = false;
let lastCountdownSec = 4;
let feedbackTimer = null;
let lastSummary = null;
let historyItems = safeLoadHistory(getStorageSafe(), STORAGE_KEY, storageGuard);

function syncStorageGuardBanner(guard = storageGuard) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('madness-storage-guard');
  if (!guard || guard.status === 'ok') {
    if (existing) existing.remove();
    return;
  }
  if (!document.getElementById('madness-storage-guard-style')) {
    const st = document.createElement('style');
    st.id = 'madness-storage-guard-style';
    st.textContent = [
      '#madness-storage-guard{box-sizing:border-box;width:100%;max-width:100%;margin:8px 0 12px;padding:12px 14px;border-radius:14px;border:1.5px solid #ff5ea8;background:#221121;color:#ffecf6;font:13.5px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.38);position:relative;z-index:20}',
      '#madness-storage-guard *{box-sizing:border-box}',
      '#madness-storage-guard .guard-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
      '#madness-storage-guard h2{margin:0 0 6px;font:700 14.5px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#ff9fd0}',
      '#madness-storage-guard p{margin:0;font-size:13px;line-height:1.6;color:#f8d4e8;overflow-wrap:anywhere}',
      '#madness-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '#madness-storage-guard button{cursor:pointer;font:inherit;font-size:12.5px;min-height:36px;padding:6px 11px;border-radius:8px;border:1px solid rgba(255,94,168,.55);background:#331830;color:#ffecf6}',
      '#madness-storage-guard button:hover{background:#472043}',
      '#madness-storage-guard .guard-danger{background:#d92d72;border-color:#d92d72;color:#fff}',
      '#madness-storage-guard .guard-danger:hover{background:#b8225e;border-color:#b8225e;color:#fff}',
      '#madness-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,94,168,.45);background:#170a16}',
      '#madness-storage-guard .guard-confirm[hidden]{display:none}',
      '#madness-storage-guard details{margin-top:10px}',
      '#madness-storage-guard summary{cursor:pointer;font-size:12.5px;font-weight:600;color:#ff9fd0;min-height:32px;display:inline-flex;align-items:center}',
      '#madness-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(0,0,0,.45);color:#ffe4f2;font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}',
    ].join('');
    document.head.append(st);
  }
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'madness-storage-guard';
  banner.setAttribute('role', 'alert');
  banner.setAttribute('aria-live', 'assertive');
  banner.setAttribute('aria-label', '本地历史记录状态提醒');

  if (guard.status === 'corrupt') {
    const keyName = guard.corruptKey || STORAGE_KEY;
    const rawVal = String(guard.corruptRaw ?? '');
    const h = document.createElement('h2');
    h.textContent = '本机历史记录似乎已损坏，已暂停自动保存';
    const p = document.createElement('p');
    p.textContent = guard.message || `为避免覆盖原始记录（键名：${keyName}），当前战绩暂不会自动写入本机存储。`;

    const actions = document.createElement('div');
    actions.className = 'guard-actions';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.id = 'madness-storage-export-raw';
    exportBtn.textContent = '导出原始数据';
    exportBtn.onclick = () => {
      const dump = buildCorruptExportText(keyName, rawVal);
      const url = URL.createObjectURL(new Blob([dump], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `madness-quota-损坏原始数据-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };

    const resetTrigger = document.createElement('button');
    resetTrigger.type = 'button';
    resetTrigger.id = 'madness-storage-reset-trigger';
    resetTrigger.textContent = '重置此键并恢复保存';
    actions.append(exportBtn, resetTrigger);

    const confirmBox = document.createElement('div');
    confirmBox.id = 'madness-storage-reset-confirm';
    confirmBox.className = 'guard-confirm';
    confirmBox.hidden = true;

    const confirmText = document.createElement('p');
    confirmText.textContent = `确认仅清除损坏的本机记录（${keyName}）并恢复自动保存吗？此操作无法撤销，建议先导出原始数据。`;

    const confirmActions = document.createElement('div');
    confirmActions.className = 'guard-actions';

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.id = 'madness-storage-reset-confirm-btn';
    confirmBtn.className = 'guard-danger';
    confirmBtn.textContent = '确认重置';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'madness-storage-reset-cancel-btn';
    cancelBtn.textContent = '取消';

    resetTrigger.onclick = () => {
      confirmBox.hidden = false;
      confirmBtn.focus();
    };
    cancelBtn.onclick = () => {
      confirmBox.hidden = true;
      resetTrigger.focus();
    };
    confirmBtn.onclick = () => {
      resetHistoryStorageKey(getStorageSafe(), keyName, storageGuard);
      historyItems = safeLoadHistory(getStorageSafe(), STORAGE_KEY, storageGuard);
      updateHistoryBadge();
      syncStorageGuardBanner(storageGuard);
      showFeedback('已清除损坏历史记录，恢复自动保存');
    };

    confirmActions.append(confirmBtn, cancelBtn);
    confirmBox.append(confirmText, confirmActions);

    const details = document.createElement('details');
    details.id = 'madness-storage-raw-details';
    const summary = document.createElement('summary');
    summary.textContent = '查看原始数据';
    const pre = document.createElement('pre');
    pre.id = 'madness-storage-raw-content';
    pre.textContent = rawVal;
    details.append(summary, pre);

    banner.append(h, p, actions, confirmBox, details);
  } else {
    const head = document.createElement('div');
    head.className = 'guard-head';
    const h = document.createElement('h2');
    h.textContent = guard.status === 'quota' ? '本地存储空间已满' : '本地存储受限，仅本次会话有效';
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.textContent = '知道了';
    dismiss.onclick = () => banner.remove();
    head.append(h, dismiss);

    const p = document.createElement('p');
    p.textContent = guard.message || (guard.status === 'quota'
      ? '浏览器本地存储空间已满，本次战绩未能保存（已有记录未受影响）。'
      : '当前浏览器禁用了本地存储（隐私模式或存储权限受限），记录仅本次会话有效。');
    banner.append(head, p);
  }

  const topBar = document.querySelector('.app-shell > .top-bar');
  if (topBar) {
    topBar.after(banner);
  } else {
    document.body.prepend(banner);
  }
}

// Pointer gesture tracking
const pointerState = {
  active: false,
  id: null,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  startMs: 0,
  lastMs: 0,
  mode: 'pending', // 'pending' | 'charge' | 'drag' | 'swiped'
  chargeTimeout: null,
  chargeStartMs: 0,
  chargeRaf: null,
  dragAccum: 0,
  dragDir: 0,
  lastSwipeMs: 0,
};

// Keyboard charge tracking
let keyChargeStartMs = 0;
let keyChargeRaf = null;
let dragDirectionToggle = 1;

function isHistoryDialogOpen() {
  return Boolean(historyDialog.open || historyDialog.hasAttribute('open'));
}

function shouldAnimateOrb() {
  return (
    (phase === 'playing' || phase === 'climax') &&
    !isHistoryDialogOpen() &&
    !timerState.paused &&
    !document.hidden &&
    !reducedMotionQuery.matches
  );
}

function syncOrbPlayback(forceStop = false) {
  if (!forceStop && shouldAnimateOrb()) {
    orb.start();
  } else {
    orb.stop();
  }
}

function handleOrbResize() {
  orb.resize();
  if (orb.rafId === null) {
    orb.render();
  }
}

function init() {
  todayDateEl.textContent = formatDateKey(new Date());
  updateHistoryBadge();
  syncStorageGuardBanner(storageGuard);
  applyThemePalette(getMadnessTier(0));
  orb.resize();
  orb.render();

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(handleOrbResize);
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', handleOrbResize);
  }

  document.addEventListener('visibilitychange', () => {
    syncOrbPlayback();
  });
  window.addEventListener('pagehide', () => {
    syncOrbPlayback(true);
  });

  bindEvents();
  syncHud();
}

function applyThemePalette(tier) {
  const root = document.documentElement.style;
  root.setProperty('--accent', tier.primary);
  root.setProperty('--accent-2', tier.secondary);
  root.setProperty('--bg-glow', tier.bgGlow);
}

function setPhase(nextPhase) {
  phase = nextPhase;
  document.body.dataset.phase = nextPhase;
  if (nextPhase === 'ready') {
    phaseTagEl.textContent = '待触发';
    startOverlayEl.classList.remove('hidden');
  } else if (nextPhase === 'playing') {
    phaseTagEl.textContent = '释放中';
    startOverlayEl.classList.add('hidden');
  } else if (nextPhase === 'climax') {
    phaseTagEl.textContent = '能量爆发';
    startOverlayEl.classList.add('hidden');
  } else if (nextPhase === 'result') {
    phaseTagEl.textContent = '已完成';
    startOverlayEl.classList.add('hidden');
  }
  syncOrbPlayback();
}

function renderTimerHud(remainingMs) {
  const clamped = Math.max(0, remainingMs);
  timerValueEl.textContent = `${(clamped / 1000).toFixed(1)}s`;
  timerBarEl.style.width = `${(clamped / ROUND_DURATION_MS) * 100}%`;
}

function ensureRoundStarted() {
  if (isHistoryDialogOpen() || timerState.paused) return false;
  audio.unlock();
  if (phase === 'ready') {
    timerState = startTimer(resetTimer(ROUND_DURATION_MS), performance.now());
    lastCountdownSec = 4;
    setPhase('playing');
    startTimerLoop();
    return true;
  }
  return phase === 'playing';
}

function startTimerLoop() {
  if (timerRafId !== null) cancelAnimationFrame(timerRafId);
  const tick = (now) => {
    if (phase !== 'playing' || timerState.paused || !timerState.running) {
      timerRafId = null;
      return;
    }
    const remaining = getRemainingMs(timerState, now);
    renderTimerHud(remaining);

    const ceilSec = Math.ceil(remaining / 1000);
    if (ceilSec <= 3 && ceilSec >= 1 && ceilSec < lastCountdownSec) {
      lastCountdownSec = ceilSec;
      audio.playCountdownTick(ceilSec);
    }

    if (remaining <= 0) {
      timerRafId = null;
      finishRound();
      return;
    }
    timerRafId = requestAnimationFrame(tick);
  };
  timerRafId = requestAnimationFrame(tick);
}

function finishRound() {
  if (phase !== 'playing') return;
  cancelActivePointerAndKeyGestures();
  if (timerRafId !== null) {
    cancelAnimationFrame(timerRafId);
    timerRafId = null;
  }
  timerState = createTimerState(0);
  setPhase('climax');
  renderTimerHud(0);

  audio.playClimaxBurst();
  orb.triggerClimaxBurst();
  if (reducedMotionQuery.matches) {
    orb.render();
  }
  showFeedback('情绪球爆裂 · 揭示今日发疯类型！');

  window.clearTimeout(climaxTimeoutId);
  const delayMs = reducedMotionQuery.matches ? 320 : 1020;
  climaxTimeoutId = window.setTimeout(() => {
    climaxTimeoutId = null;
    showResultPanel();
  }, delayMs);
}

function showResultPanel() {
  if (phase !== 'climax') return;
  setPhase('result');
  lastSummary = buildRoundSummary(roundState, formatDateKey(new Date()));
  const saved = safeSaveHistory(getStorageSafe(), lastSummary, STORAGE_KEY, storageGuard);
  historyItems = saved.items;
  updateHistoryBadge();
  if (isHistoryDialogOpen()) {
    renderHistoryDialog();
  }
  if (!saved.ok) {
    syncStorageGuardBanner(storageGuard);
  } else if (storageGuard.status === 'ok') {
    syncStorageGuardBanner(storageGuard);
  }

  applyThemePalette({
    primary: lastSummary.ending.accentColor,
    secondary: lastSummary.ending.secondaryColor,
    bgGlow: lastSummary.tier.bgGlow,
  });

  resultPanelEl.dataset.endingId = lastSummary.ending.id;
  resultDateEl.textContent = lastSummary.date;
  resultQuotaEl.textContent = `${lastSummary.quota}%`;
  resultStyleBadgeEl.textContent = `主导流派 · ${lastSummary.dominant.badge}`;
  resultTitleEl.textContent = lastSummary.ending.title;
  resultSubtitleEl.textContent = lastSummary.ending.subtitle;
  resultCopyEl.textContent = lastSummary.ending.copy;
  resultMetaLineEl.textContent = `总能量 ${lastSummary.totalEnergy} · 释放 ${lastSummary.totalActions} 次 · 最高连点 x${lastSummary.maxCombo}`;
  resultToastEl.textContent = '';

  resultBreakdownEl.innerHTML = lastSummary.breakdown
    .map(
      (item) => `
        <div class="breakdown-row">
          <span>${item.label}</span>
          <div class="breakdown-bar">
            <div class="breakdown-bar-fill" style="width:${item.count > 0 ? Math.max(6, item.share) : 0}%;background:${item.color}"></div>
          </div>
          <span class="breakdown-val">${item.count}次 · ${item.share}%</span>
        </div>`,
    )
    .join('');

  resultPanelEl.hidden = false;
  if (!isHistoryDialogOpen()) {
    btnDownloadPng.focus();
  }
}

function resetRound() {
  cancelActivePointerAndKeyGestures();
  if (timerRafId !== null) {
    cancelAnimationFrame(timerRafId);
    timerRafId = null;
  }
  if (climaxTimeoutId !== null) {
    window.clearTimeout(climaxTimeoutId);
    climaxTimeoutId = null;
  }
  roundState = createRoundState();
  timerState = resetTimer(ROUND_DURATION_MS);
  lastCountdownSec = 4;
  lastSummary = null;
  orb.reset();
  applyThemePalette(getMadnessTier(0));
  resultPanelEl.hidden = true;
  renderTimerHud(timerState.remainingMs);
  setPhase('ready');
  orb.render();
  syncHud();
}

function recordGesture(type, intensity = 1, visualMeta = {}) {
  if (!ensureRoundStarted()) return;
  const now = performance.now();
  const res = applyGesture(roundState, type, intensity, now);
  roundState = res.state;

  const tier = getMadnessTier(roundState.quota);
  orb.setQuota(roundState.quota);
  applyThemePalette(tier);

  if (type === 'tap') {
    audio.playTap(res.combo, roundState.quota);
    orb.triggerTap(visualMeta.x, visualMeta.y, res.combo);
  } else if (type === 'charge') {
    audio.playChargeRelease(intensity);
    orb.triggerChargeBurst(intensity);
  } else if (type === 'drag') {
    audio.playDragWobble(intensity);
  } else if (type === 'swipe') {
    audio.playSwipe(intensity);
    const center = orb.getOrbCenter();
    orb.triggerSwipe(
      visualMeta.x1 ?? center.x - 110,
      visualMeta.y1 ?? center.y - 30,
      visualMeta.x2 ?? center.x + 110,
      visualMeta.y2 ?? center.y + 30,
      intensity,
    );
  }

  if (reducedMotionQuery.matches) {
    orb.render();
  }

  pulseChip(type);
  showFeedback(res.feedbackText);
  syncHud();
}

function syncHud() {
  document.body.dataset.quota = String(roundState.quota);
  quotaValueEl.textContent = `${roundState.quota}%`;
  quotaBarEl.style.width = `${Math.min(100, roundState.quota)}%`;

  const tier = getMadnessTier(roundState.quota);
  tierLabelEl.textContent = tier.label;

  if (roundState.combo >= 2) {
    comboBadgeEl.hidden = false;
    comboBadgeEl.textContent = `连点 x${roundState.combo}`;
  } else {
    comboBadgeEl.hidden = true;
  }

  for (const [type, node] of countNodes.entries()) {
    node.textContent = String(roundState.counts[type] || 0);
  }
}

function pulseChip(type) {
  const chip = chipNodes.get(type);
  if (!chip) return;
  chip.classList.add('active');
  window.clearTimeout(chip._pulseTimer);
  chip._pulseTimer = window.setTimeout(() => {
    chip.classList.remove('active');
  }, 220);
}

function showFeedback(text) {
  feedbackPillEl.textContent = text;
  feedbackPillEl.classList.add('show');
  window.clearTimeout(feedbackTimer);
  feedbackTimer = window.setTimeout(() => {
    feedbackPillEl.classList.remove('show');
  }, 950);
}

function cancelActivePointerAndKeyGestures() {
  window.clearTimeout(pointerState.chargeTimeout);
  if (pointerState.chargeRaf) cancelAnimationFrame(pointerState.chargeRaf);
  pointerState.chargeRaf = null;
  pointerState.active = false;
  pointerState.mode = 'pending';

  if (keyChargeRaf) cancelAnimationFrame(keyChargeRaf);
  keyChargeRaf = null;
  keyChargeStartMs = 0;

  audio.stopChargeHum();
  orb.setCharging(false, 0);
  orb.setDrag(false, 0, 0);
}

function getLocalCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function startChargeVisualLoop(startMs) {
  const step = (now) => {
    const progress = Math.min(1, (now - startMs) / 1150);
    orb.setCharging(true, progress);
    audio.updateChargeHum(progress);
    if (pointerState.mode === 'charge' || keyChargeStartMs > 0) {
      const id = requestAnimationFrame(step);
      if (pointerState.mode === 'charge') pointerState.chargeRaf = id;
      else keyChargeRaf = id;
    }
  };
  return requestAnimationFrame(step);
}

function openHistoryDialog() {
  if (isHistoryDialogOpen()) return;
  historyModalActive = true;
  cancelActivePointerAndKeyGestures();
  if (phase === 'playing') {
    timerState = pauseTimer(timerState, performance.now());
    if (timerRafId !== null) {
      cancelAnimationFrame(timerRafId);
      timerRafId = null;
    }
    renderTimerHud(timerState.remainingMs);
    phaseTagEl.textContent = '已暂停';
  }
  renderHistoryDialog();
  if (typeof historyDialog.showModal === 'function') {
    historyDialog.showModal();
  } else {
    historyDialog.setAttribute('open', 'true');
    btnCloseHistory.focus();
  }
  syncOrbPlayback();
}

function closeHistoryDialog() {
  if (!isHistoryDialogOpen()) return;
  if (typeof historyDialog.close === 'function' && historyDialog.open) {
    historyDialog.close();
  } else {
    historyDialog.removeAttribute('open');
    handleHistoryDialogClose();
  }
}

function handleHistoryDialogClose() {
  if (!historyModalActive) return;
  historyModalActive = false;

  if (phase === 'playing' && timerState.paused) {
    timerState = resumeTimer(timerState, performance.now());
    phaseTagEl.textContent = '释放中';
    if (timerState.running) {
      startTimerLoop();
    } else if (timerState.remainingMs <= 0) {
      finishRound();
    }
  }
  syncOrbPlayback();

  const focusTarget = getHistoryCloseFocusTarget({ resultHidden: resultPanelEl.hidden });
  if (focusTarget === 'btn-download-png') {
    btnDownloadPng.focus();
  } else {
    btnHistory.focus();
  }
}

function bindEvents() {
  // Start button
  btnStart.addEventListener('click', () => {
    if (isHistoryDialogOpen()) return;
    ensureRoundStarted();
    const c = orb.getOrbCenter();
    recordGesture('tap', 1, { x: c.x, y: c.y });
  });

  // Sound toggle
  btnSound.addEventListener('click', () => {
    const muted = audio.toggleMute();
    btnSound.setAttribute('aria-pressed', String(muted));
    soundLabelEl.textContent = muted ? '音效关' : '音效开';
  });

  // History dialog
  btnHistory.addEventListener('click', () => {
    openHistoryDialog();
  });
  btnCloseHistory.addEventListener('click', () => {
    closeHistoryDialog();
  });
  historyDialog.addEventListener('click', (e) => {
    if (e.target === historyDialog) {
      closeHistoryDialog();
    }
  });
  historyDialog.addEventListener('close', () => {
    handleHistoryDialogClose();
  });

  // Escape & focus trap for result-panel dialog
  document.addEventListener('keydown', (e) => {
    const historyOpen = isHistoryDialogOpen();
    if (e.key === 'Escape' && historyOpen && typeof historyDialog.showModal !== 'function') {
      e.preventDefault();
      closeHistoryDialog();
      return;
    }
    if (!shouldResultPanelHandleKey({ historyOpen, resultHidden: resultPanelEl.hidden })) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      resetRound();
      btnStart.focus();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = [...resultPanelEl.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Unified Pointer Events on Orb Canvas
  canvas.addEventListener('pointerdown', (e) => {
    if (isHistoryDialogOpen() || timerState.paused || phase === 'climax' || phase === 'result') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    ensureRoundStarted();

    const pt = getLocalCoords(e);
    canvas.setPointerCapture?.(e.pointerId);

    pointerState.active = true;
    pointerState.id = e.pointerId;
    pointerState.startX = pt.x;
    pointerState.startY = pt.y;
    pointerState.lastX = pt.x;
    pointerState.lastY = pt.y;
    pointerState.startMs = performance.now();
    pointerState.lastMs = pointerState.startMs;
    pointerState.mode = 'pending';
    pointerState.dragAccum = 0;
    pointerState.dragDir = 0;

    window.clearTimeout(pointerState.chargeTimeout);
    pointerState.chargeTimeout = window.setTimeout(() => {
      if (!pointerState.active || pointerState.mode !== 'pending' || phase !== 'playing') return;
      pointerState.mode = 'charge';
      pointerState.chargeStartMs = performance.now();
      audio.startChargeHum();
      showFeedback('蓄力中… 松手释放！');
      pointerState.chargeRaf = startChargeVisualLoop(pointerState.chargeStartMs);
    }, 240);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointerState.active || e.pointerId !== pointerState.id || phase !== 'playing') return;
    const pt = getLocalCoords(e);
    const now = performance.now();
    const dxFromStart = pt.x - pointerState.startX;
    const dyFromStart = pt.y - pointerState.startY;
    const distFromStart = Math.hypot(dxFromStart, dyFromStart);

    const stepDx = pt.x - pointerState.lastX;
    const stepDy = pt.y - pointerState.lastY;
    const stepDt = Math.max(4, now - pointerState.lastMs);
    const instSpeed = Math.hypot(stepDx, stepDy) / stepDt; // px/ms

    if (pointerState.mode === 'pending' && distFromStart > 22) {
      window.clearTimeout(pointerState.chargeTimeout);
      const totalDt = Math.max(8, now - pointerState.startMs);
      const avgSpeed = distFromStart / totalDt;

      if (instSpeed >= 0.85 || (distFromStart >= 62 && totalDt <= 175) || avgSpeed >= 0.85) {
        pointerState.mode = 'swiped';
        pointerState.lastSwipeMs = now;
        const power = Math.min(2.0, Math.max(0.9, Math.max(instSpeed, avgSpeed) * 0.85));
        recordGesture('swipe', power, {
          x1: pointerState.startX,
          y1: pointerState.startY,
          x2: pt.x,
          y2: pt.y,
        });
      } else {
        pointerState.mode = 'drag';
      }
    }

    if (pointerState.mode === 'charge' && distFromStart > 48) {
      // Moved far while charging -> release charge early
      releasePointerCharge();
      return;
    }

    if (pointerState.mode === 'drag') {
      orb.setDrag(true, dxFromStart, dyFromStart);
      const dir = stepDx === 0 ? pointerState.dragDir : stepDx > 0 ? 1 : -1;
      pointerState.dragAccum += Math.abs(stepDx);

      // Register drag elastic release on direction reversal or significant pull
      if ((pointerState.dragDir !== 0 && dir !== pointerState.dragDir && pointerState.dragAccum >= 32) || pointerState.dragAccum >= 95) {
        const stretchIntensity = Math.min(1.6, 0.8 + Math.abs(dxFromStart) / 140);
        recordGesture('drag', stretchIntensity);
        pointerState.dragAccum = 0;
      }
      pointerState.dragDir = dir;
    } else if (pointerState.mode === 'swiped' && now - pointerState.lastSwipeMs > 180 && instSpeed >= 1.15 && Math.hypot(stepDx, stepDy) > 36) {
      // Allow chained swipes without lifting finger
      pointerState.lastSwipeMs = now;
      recordGesture('swipe', Math.min(2.0, instSpeed * 0.8), {
        x1: pointerState.lastX,
        y1: pointerState.lastY,
        x2: pt.x,
        y2: pt.y,
      });
    }

    pointerState.lastX = pt.x;
    pointerState.lastY = pt.y;
    pointerState.lastMs = now;
  });

  const handlePointerFinish = (e) => {
    if (!pointerState.active || e.pointerId !== pointerState.id) return;
    window.clearTimeout(pointerState.chargeTimeout);
    const pt = getLocalCoords(e);
    const now = performance.now();
    const dx = pt.x - pointerState.startX;
    const dy = pt.y - pointerState.startY;
    const dist = Math.hypot(dx, dy);
    const dt = Math.max(8, now - pointerState.startMs);

    if (phase === 'playing') {
      if (pointerState.mode === 'charge') {
        releasePointerCharge();
      } else if (pointerState.mode === 'drag') {
        orb.setDrag(false, 0, 0);
        if (pointerState.dragAccum >= 18 || Math.abs(dx) >= 24) {
          recordGesture('drag', Math.min(1.7, 0.85 + Math.abs(dx) / 130));
        }
      } else if (pointerState.mode === 'pending') {
        if (dist >= 48 && dist / dt >= 0.65) {
          recordGesture('swipe', Math.min(1.9, (dist / dt) * 0.85), {
            x1: pointerState.startX,
            y1: pointerState.startY,
            x2: pt.x,
            y2: pt.y,
          });
        } else {
          recordGesture('tap', 1, { x: pt.x, y: pt.y });
        }
      }
    } else {
      orb.setDrag(false, 0, 0);
      orb.setCharging(false, 0);
      audio.stopChargeHum();
    }

    pointerState.active = false;
    pointerState.mode = 'pending';
  };

  canvas.addEventListener('pointerup', handlePointerFinish);
  canvas.addEventListener('pointercancel', handlePointerFinish);

  // Gesture dock buttons as accessible direct triggers
  for (const [type, chip] of chipNodes.entries()) {
    chip.addEventListener('click', () => {
      if (isHistoryDialogOpen() || timerState.paused || phase === 'climax' || phase === 'result') return;
      const c = orb.getOrbCenter();
      if (type === 'tap') {
        recordGesture('tap', 1, { x: c.x, y: c.y });
      } else if (type === 'charge') {
        recordGesture('charge', 1.25);
      } else if (type === 'drag') {
        dragDirectionToggle *= -1;
        orb.setDrag(true, dragDirectionToggle * 92, 0);
        recordGesture('drag', 1.15);
        window.setTimeout(() => orb.setDrag(false, 0, 0), 150);
      } else if (type === 'swipe') {
        dragDirectionToggle *= -1;
        recordGesture('swipe', 1.25, {
          x1: c.x - dragDirectionToggle * 120,
          y1: c.y - 36,
          x2: c.x + dragDirectionToggle * 120,
          y2: c.y + 36,
        });
      }
    });
  }

  // Keyboard fallback for all 4 gestures
  window.addEventListener('keydown', (e) => {
    if (isHistoryDialogOpen() || timerState.paused || phase === 'climax' || phase === 'result') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    const c = orb.getOrbCenter();
    if (e.code === 'Space' || e.code === 'Enter') {
      if (document.activeElement && (document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'A')) return;
      e.preventDefault();
      if (!e.repeat) {
        recordGesture('tap', 1, { x: c.x, y: c.y });
      }
    } else if (e.code === 'KeyC' || e.code === 'ArrowDown') {
      e.preventDefault();
      if (!e.repeat && keyChargeStartMs === 0) {
        ensureRoundStarted();
        keyChargeStartMs = performance.now();
        audio.startChargeHum();
        showFeedback('键盘蓄力中… 松开 C 释放！');
        keyChargeRaf = startChargeVisualLoop(keyChargeStartMs);
      }
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
      const dir = e.code === 'ArrowRight' ? 1 : -1;
      orb.setDrag(true, dir * 95, 0);
      recordGesture('drag', 1.15);
      window.setTimeout(() => orb.setDrag(false, 0, 0), 150);
    } else if (e.code === 'KeyS' || e.code === 'ArrowUp') {
      e.preventDefault();
      dragDirectionToggle *= -1;
      recordGesture('swipe', 1.3, {
        x1: c.x - dragDirectionToggle * 125,
        y1: c.y - 32,
        x2: c.x + dragDirectionToggle * 125,
        y2: c.y + 32,
      });
    }
  });

  window.addEventListener('keyup', (e) => {
    if ((e.code === 'KeyC' || e.code === 'ArrowDown') && keyChargeStartMs > 0) {
      const heldMs = performance.now() - keyChargeStartMs;
      if (keyChargeRaf) cancelAnimationFrame(keyChargeRaf);
      keyChargeRaf = null;
      keyChargeStartMs = 0;
      const power = Math.min(2.1, Math.max(0.85, 0.75 + heldMs / 850));
      if (phase === 'playing') {
        recordGesture('charge', power);
      } else {
        orb.setCharging(false, 0);
        audio.stopChargeHum();
      }
    }
  });

  // Result actions
  btnDownloadPng.addEventListener('click', () => {
    if (!lastSummary) return;
    const cardCanvas = renderShareCardCanvas(lastSummary);
    const dataUrl = cardCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `madness-quota-${lastSummary.date}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    resultToastEl.textContent = '结果卡 PNG 已生成并开始下载！';
  });

  btnCopyText.addEventListener('click', async () => {
    if (!lastSummary) return;
    const text = formatShareText(lastSummary);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      resultToastEl.textContent = '今日发疯文案已复制到剪贴板！';
    } catch {
      resultToastEl.textContent = '复制失败，可手动截图或下载 PNG 结果卡。';
    }
  });

  btnReplay.addEventListener('click', () => {
    resetRound();
  });
}

function releasePointerCharge() {
  if (pointerState.chargeRaf) {
    cancelAnimationFrame(pointerState.chargeRaf);
    pointerState.chargeRaf = null;
  }
  const heldMs = Math.max(200, performance.now() - pointerState.chargeStartMs);
  const power = Math.min(2.2, Math.max(0.85, 0.75 + heldMs / 850));
  pointerState.mode = 'pending';
  recordGesture('charge', power);
}

function updateHistoryBadge() {
  historyCountEl.textContent = String(historyItems.length);
}

function renderHistoryDialog() {
  if (!historyItems.length) {
    historyListEl.innerHTML = '<div class="history-empty">还没有释放记录，先玩完一局 20 秒吧。</div>';
    return;
  }
  historyListEl.innerHTML = historyItems
    .map(
      (item) => `
        <div class="history-item">
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <small>${escapeHtml(item.date)} · ${escapeHtml(item.badge || '释放记录')}</small>
          </div>
          <span class="history-quota">${item.quota}%</span>
        </div>`,
    )
    .join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();

import {
  TASK_IDS,
  TASK_LABELS,
  buildResultSummary,
  completeTask,
  createGameState,
  formatShareText,
  getCompletedCount,
  openDrawer,
  resetGame,
  startRound,
  stashSnacks,
  tickGame,
} from './game-core.mjs';
import { createAudioEngine } from './audio.mjs';
import { renderResultCard } from './card-renderer.mjs';

const shell = document.getElementById('game-shell');
const mainContent = document.getElementById('main-content');
const officeStage = document.getElementById('office-stage');
const deskSurface = document.getElementById('desk-surface');
const timerReadout = document.getElementById('timer-readout');
const alertPill = document.getElementById('alert-pill');
const corridorFill = document.getElementById('corridor-fill');
const bossWalker = document.getElementById('boss-walker');
const bossBubble = document.getElementById('boss-bubble');
const warningBurst = document.getElementById('warning-burst');

const muteBtn = document.getElementById('mute-btn');
const quickRestartBtn = document.getElementById('quick-restart-btn');
const startOverlay = document.getElementById('start-overlay');
const startBtn = document.getElementById('start-btn');

const gameWindowEl = document.getElementById('game-window');
const gameWindowCloseBtn = document.getElementById('game-window-close');
const taskbarGameTab = document.getElementById('taskbar-game-tab');
const workDocIcon = document.getElementById('work-doc-icon');
const workDocTaskbarBtn = document.getElementById('work-doc-taskbar-btn');
const workDocWindow = document.getElementById('work-doc-window');
const phoneProp = document.getElementById('phone-prop');
const snackBag = document.getElementById('snack-bag');
const deskDrawer = document.getElementById('desk-drawer');
const drawerLabel = document.getElementById('drawer-label');

const resultModal = document.getElementById('result-modal');
const resultStamp = document.getElementById('result-stamp');
const resultTitle = document.getElementById('result-title');
const resultSubtitle = document.getElementById('result-subtitle');
const statScore = document.getElementById('stat-score');
const statTimeLabel = document.getElementById('stat-time-label');
const statTime = document.getElementById('stat-time');
const statDone = document.getElementById('stat-done');
const resultChecklist = document.getElementById('result-checklist');
const resultExposed = document.getElementById('result-exposed');
const resultQuote = document.getElementById('result-quote');
const replayBtn = document.getElementById('replay-btn');
const copyResultBtn = document.getElementById('copy-result-btn');
const downloadCardBtn = document.getElementById('download-card-btn');
const shareStatus = document.getElementById('share-status');
const exportCanvas = document.getElementById('card-export-canvas');
const liveAnnouncer = document.getElementById('live-announcer');

const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const audio = createAudioEngine();
const state = createGameState();
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let rafId = null;
let resultModalTimerId = null;
let lastFrameTs = 0;
let particles = [];
let shakeTrauma = 0;

function clearResultModalTimer() {
  if (resultModalTimerId !== null) {
    clearTimeout(resultModalTimerId);
    resultModalTimerId = null;
  }
}

/* ---------------- Particle & Comic Pop FX ---------------- */

function resizeFxCanvas() {
  const rect = officeStage.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fxCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
  fxCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
  if (fxCtx) {
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}

function stagePointFromElement(el) {
  const stageRect = officeStage.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left - stageRect.left + rect.width / 2,
    y: rect.top - stageRect.top + rect.height / 2,
  };
}

function spawnBurst(x, y, label, colors = ['#ffcf56', '#ff6c37', '#4adede', '#fffdf6']) {
  if (reducedMotionQuery.matches) return;
  for (let i = 0; i < 16; i += 1) {
    const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
    const speed = 2.4 + Math.random() * 4.5;
    particles.push({
      type: 'spark',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      size: 4 + Math.random() * 5,
      color: colors[i % colors.length],
      life: 1,
      decay: 0.032 + Math.random() * 0.02,
    });
  }
  if (label) {
    particles.push({
      type: 'text',
      x,
      y: y - 10,
      vx: 0,
      vy: -1.4,
      text: label,
      color: '#1f1714',
      bg: '#ffe054',
      life: 1,
      decay: 0.022,
    });
  }
}

function updateAndDrawParticles() {
  if (!fxCtx) return;
  const rect = officeStage.getBoundingClientRect();
  fxCtx.clearRect(0, 0, rect.width, rect.height);
  if (particles.length === 0) return;

  const next = [];
  for (const p of particles) {
    p.life -= p.decay;
    if (p.life <= 0) continue;
    p.x += p.vx;
    p.y += p.vy;
    if (p.type === 'spark') {
      p.vy += 0.16;
      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.fillStyle = p.color;
      fxCtx.strokeStyle = '#1f1714';
      fxCtx.lineWidth = 1.5;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.restore();
    } else if (p.type === 'text') {
      fxCtx.save();
      fxCtx.globalAlpha = Math.min(1, p.life * 1.4);
      fxCtx.font = '900 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      const w = fxCtx.measureText(p.text).width + 18;
      fxCtx.fillStyle = p.bg;
      fxCtx.strokeStyle = '#1f1714';
      fxCtx.lineWidth = 2.5;
      fxCtx.beginPath();
      fxCtx.roundRect(p.x - w / 2, p.y - 16, w, 28, 9);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.fillStyle = p.color;
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.fillText(p.text, p.x, p.y - 2);
      fxCtx.restore();
    }
    next.push(p);
  }
  particles = next;
}

/* ---------------- Sync State -> DOM ---------------- */

const DANGER_LABELS = [
  '走廊安静',
  '脚步靠近中…',
  '快到门口了！',
  '就在身后！！',
];

const BOSS_BUBBLES = [
  '哒…哒…',
  '茶水间回来啦',
  '咦？谁在玩游戏？',
  '就在背后！！',
];

function syncHudAndCorridor() {
  shell.dataset.phase = state.phase;
  shell.dataset.danger = String(state.dangerLevel);
  shell.dataset.doneCount = String(getCompletedCount(state));
  shell.dataset.ending = state.endingId || '';

  timerReadout.textContent = `${(state.remainingMs / 1000).toFixed(1)}s`;
  const nextAlertLabel = DANGER_LABELS[state.dangerLevel] || DANGER_LABELS[0];
  if (alertPill.textContent !== nextAlertLabel) {
    alertPill.textContent = nextAlertLabel;
  }
  bossBubble.textContent = BOSS_BUBBLES[state.dangerLevel] || BOSS_BUBBLES[0];

  const pct = Math.round(state.bossProgress * 1000) / 10;
  corridorFill.style.width = `${pct}%`;

  const travelPct = Math.min(82, state.bossProgress * 82);
  const scale = 0.74 + state.bossProgress * 0.42;
  const bob = state.phase === 'playing' ? Math.abs(Math.sin(state.elapsedMs * 0.014)) * -5 : 0;
  bossWalker.style.left = `${travelPct}%`;
  bossWalker.style.transform = `translate3d(0, ${bob.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;

  warningBurst.textContent = state.dangerLevel >= 3 ? '!!!' : state.dangerLevel >= 2 ? '!!' : '!';

  for (const id of TASK_IDS) {
    const pill = document.querySelector(`[data-task-pill="${id}"]`);
    if (pill) {
      pill.dataset.done = String(Boolean(state.tasks[id]));
    }
  }
}

function applyScreenShake() {
  if (reducedMotionQuery.matches || state.phase !== 'playing') {
    officeStage.style.setProperty('--shake-x', '0px');
    officeStage.style.setProperty('--shake-y', '0px');
    return;
  }
  const proximityMag = state.dangerLevel >= 3 ? 4.2 : state.dangerLevel >= 2 ? 2.1 : state.dangerLevel >= 1 ? 0.7 : 0;
  const totalMag = proximityMag + shakeTrauma * 6;
  shakeTrauma = Math.max(0, shakeTrauma - 0.08);
  const sx = (Math.random() * 2 - 1) * totalMag;
  const sy = (Math.random() * 2 - 1) * totalMag;
  officeStage.style.setProperty('--shake-x', `${sx.toFixed(2)}px`);
  officeStage.style.setProperty('--shake-y', `${sy.toFixed(2)}px`);
}

function announce(msg) {
  if (liveAnnouncer) liveAnnouncer.textContent = msg;
}

/* ---------------- Round Lifecycle ---------------- */

function resetPropVisuals() {
  // Task 1: Game Window
  gameWindowEl.classList.remove('dragging', 'dismissed');
  gameWindowEl.style.transform = '';
  gameWindowCloseBtn.disabled = false;
  taskbarGameTab.hidden = false;

  // Task 2: Snacks & Drawer
  snackBag.classList.remove('dragging', 'stashed');
  snackBag.style.transform = '';
  deskDrawer.dataset.open = 'false';
  deskDrawer.dataset.stashed = 'false';
  deskDrawer.classList.remove('drop-ready');
  drawerLabel.textContent = '工位抽屉';

  // Task 3: Phone
  phoneProp.dataset.flipped = 'false';

  // Task 4: Work Doc
  workDocWindow.hidden = true;
  workDocTaskbarBtn.dataset.active = 'false';

  particles = [];
  shakeTrauma = 0;
  shareStatus.textContent = '';
  resultModal.hidden = true;
}

function beginRound() {
  clearResultModalTimer();
  audio.unlock();
  resetPropVisuals();
  startRound(state);
  startOverlay.hidden = true;
  if (deskSurface) deskSurface.inert = false;
  if (mainContent) mainContent.focus({ preventScroll: true });
  syncHudAndCorridor();
  audio.playKeyClick();
  announce('回合开始！请在 12 秒内完成 4 项工位伪装。');

  lastFrameTs = performance.now();
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

function showResultModal() {
  clearResultModalTimer();
  if (state.phase !== 'ended') return;
  const summary = buildResultSummary(state);
  const { ending } = summary;
  const isCaught = ending.id === 'caught';

  resultStamp.textContent = ending.stamp;
  resultStamp.style.background = ending.badgeColor;
  resultTitle.textContent = ending.title;
  resultSubtitle.textContent = ending.subtitle;
  statScore.textContent = String(summary.score);
  statTimeLabel.textContent = isCaught ? '本局用时' : '剩余时间';
  statTime.textContent = isCaught ? `${summary.usedSec}s` : `${summary.remainingSec}s`;
  statDone.textContent = `${summary.doneCount}/${summary.totalTasks}`;
  resultQuote.textContent = `「${ending.quote}」`;

  resultChecklist.innerHTML = '';
  for (const id of TASK_IDS) {
    const done = Boolean(summary.tasks[id]);
    const row = document.createElement('div');
    row.className = `check-row${done ? '' : ' missed'}`;
    row.textContent = `${done ? '✓' : '✕'} ${TASK_LABELS[id]}`;
    resultChecklist.appendChild(row);
  }

  if (summary.exposedList.length > 0) {
    resultExposed.hidden = false;
    resultExposed.textContent = `暴露线索：${summary.exposedList.join('、')}`;
  } else {
    resultExposed.hidden = true;
  }

  renderResultCard(exportCanvas, summary);
  resultModal.hidden = false;
  syncHudAndCorridor();
  announce(`本局结束：${ending.title}`);
  replayBtn.focus();
}

document.addEventListener('keydown', (e) => {
  if (resultModal.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    beginRound();
    return;
  }
  if (e.key === 'Tab') {
    const focusables = [...resultModal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')];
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

function handleTaskCompletion(taskId, originEl, burstLabel) {
  if (state.phase === 'ready') {
    beginRound();
  }
  const res = completeTask(state, taskId);
  if (!res.completed) return;

  if (originEl) {
    const pt = stagePointFromElement(originEl);
    spawnBurst(pt.x, pt.y, burstLabel);
  }
  shakeTrauma = Math.min(1, shakeTrauma + 0.45);
  syncHudAndCorridor();

  if (res.ended) {
    if (rafId) cancelAnimationFrame(rafId);
    audio.playVictory(res.ending.id);
    const stageRect = officeStage.getBoundingClientRect();
    spawnBurst(stageRect.width * 0.5, stageRect.height * 0.45, '伪装成功！', ['#1b8a5a', '#ffcf56', '#4adede', '#fffdf6']);
    clearResultModalTimer();
    resultModalTimerId = setTimeout(showResultModal, 260);
  }
}

function loop(now) {
  if (state.phase !== 'playing') return;
  const delta = Math.min(100, Math.max(0, now - lastFrameTs));
  lastFrameTs = now;

  const events = tickGame(state, delta);
  if (events.footstep) {
    audio.playFootstep(state.bossProgress);
    shakeTrauma = Math.min(1, shakeTrauma + 0.12 + state.bossProgress * 0.25);
  }
  if (events.alertLevel > 0) {
    audio.playAlert(events.alertLevel);
  }

  syncHudAndCorridor();
  applyScreenShake();
  updateAndDrawParticles();

  if (events.timedOut) {
    audio.playCaught();
    officeStage.style.setProperty('--shake-x', '0px');
    officeStage.style.setProperty('--shake-y', '0px');
    showResultModal();
    return;
  }

  rafId = requestAnimationFrame(loop);
}

/* ---------------- Task 1: Drag Game Window Away ---------------- */

function dismissGameWindow(dx = -160, dy = -90) {
  if (state.tasks.gameWindow) return;
  const wasCloseFocused = document.activeElement === gameWindowCloseBtn;
  if (state.phase === 'ready') beginRound();
  if (state.phase !== 'playing') return;
  audio.unlock();
  audio.playWindowSwoosh();
  const dirX = dx === 0 ? -180 : Math.sign(dx) * Math.max(180, Math.abs(dx) + 90);
  const dirY = dy === 0 ? -110 : dy - 40;
  gameWindowEl.classList.remove('dragging');
  gameWindowEl.classList.add('dismissed');
  gameWindowEl.style.transform = `translate3d(${dirX}px, ${dirY}px, 0) rotate(${dirX > 0 ? 14 : -14}deg) scale(0.72)`;
  gameWindowCloseBtn.disabled = true;
  taskbarGameTab.hidden = true;
  handleTaskCompletion('gameWindow', gameWindowEl, 'SWOOSH!');
  if (wasCloseFocused && state.phase === 'playing') {
    const nextTarget = !state.tasks.workDoc
      ? workDocTaskbarBtn
      : !state.tasks.phone
        ? phoneProp
        : !state.tasks.snacks
          ? snackBag
          : quickRestartBtn;
    nextTarget?.focus();
  }
}

let winDrag = null;
gameWindowEl.addEventListener('pointerdown', (e) => {
  if (state.tasks.gameWindow || e.target === gameWindowCloseBtn) return;
  if (state.phase === 'ready') beginRound();
  if (state.phase !== 'playing') return;
  audio.unlock();
  winDrag = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    dx: 0,
    dy: 0,
  };
  gameWindowEl.classList.add('dragging');
  gameWindowEl.setPointerCapture(e.pointerId);
});

gameWindowEl.addEventListener('pointermove', (e) => {
  if (!winDrag || e.pointerId !== winDrag.pointerId) return;
  winDrag.dx = e.clientX - winDrag.startX;
  winDrag.dy = e.clientY - winDrag.startY;
  const rot = Math.max(-14, Math.min(14, winDrag.dx * 0.08));
  gameWindowEl.style.transform = `translate3d(${winDrag.dx}px, ${winDrag.dy}px, 0) rotate(${rot}deg)`;
});

function finishWinDrag(e) {
  if (!winDrag || e.pointerId !== winDrag.pointerId) return;
  const { dx, dy } = winDrag;
  winDrag = null;
  gameWindowEl.classList.remove('dragging');
  const dist = Math.hypot(dx, dy);
  const threshold = window.innerWidth <= 780 ? 54 : 78;
  if (dist >= threshold) {
    dismissGameWindow(dx, dy);
  } else {
    gameWindowEl.style.transform = '';
  }
}

gameWindowEl.addEventListener('pointerup', finishWinDrag);
gameWindowEl.addEventListener('pointercancel', finishWinDrag);

gameWindowCloseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  dismissGameWindow(-180, -80);
});

/* ---------------- Task 2: Hide Snacks into Drawer ---------------- */

function syncDrawerUi() {
  deskDrawer.dataset.open = String(Boolean(state.drawerOpen));
  deskDrawer.dataset.stashed = String(Boolean(state.tasks.snacks));
  drawerLabel.textContent = state.tasks.snacks
    ? '抽屉已锁好 ✓'
    : state.drawerOpen
      ? '抽屉已拉开 · 放入薯片'
      : '工位抽屉';
}

function triggerOpenDrawer() {
  if (state.phase === 'ready') beginRound();
  if (state.phase !== 'playing' || state.tasks.snacks) return;
  audio.unlock();
  const res = openDrawer(state);
  if (res.changed) {
    audio.playDrawerSlide();
  }
  syncDrawerUi();
}

function triggerStashSnacks() {
  if (state.phase === 'ready') beginRound();
  if (state.phase !== 'playing' || state.tasks.snacks) return;
  audio.unlock();
  const res = stashSnacks(state);
  if (!res.completed) return;

  snackBag.classList.remove('dragging');
  snackBag.classList.add('stashed');
  deskDrawer.classList.remove('drop-ready');
  syncDrawerUi();
  audio.playDrawerThud();

  const pt = stagePointFromElement(deskDrawer);
  spawnBurst(pt.x, pt.y, '咔哒藏好！');
  shakeTrauma = Math.min(1, shakeTrauma + 0.55);
  syncHudAndCorridor();

  if (res.ended) {
    if (rafId) cancelAnimationFrame(rafId);
    audio.playVictory(res.ending.id);
    clearResultModalTimer();
    resultModalTimerId = setTimeout(showResultModal, 260);
  }
}

function rectsOverlap(a, b, pad = 24) {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  );
}

let snackDrag = null;
snackBag.addEventListener('pointerdown', (e) => {
  if (state.tasks.snacks) return;
  if (state.phase === 'ready') beginRound();
  if (state.phase !== 'playing') return;
  audio.unlock();

  // Automatically slide drawer open invitingly as soon as player grabs snacks
  triggerOpenDrawer();
  deskDrawer.classList.add('drop-ready');

  snackDrag = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    dx: 0,
    dy: 0,
  };
  snackBag.classList.add('dragging');
  snackBag.setPointerCapture(e.pointerId);
});

snackBag.addEventListener('pointermove', (e) => {
  if (!snackDrag || e.pointerId !== snackDrag.pointerId) return;
  snackDrag.dx = e.clientX - snackDrag.startX;
  snackDrag.dy = e.clientY - snackDrag.startY;
  snackBag.style.transform = `translate3d(${snackDrag.dx}px, ${snackDrag.dy}px, 0) rotate(${Math.max(-16, Math.min(16, snackDrag.dx * 0.12))}deg) scale(1.05)`;
});

function finishSnackDrag(e) {
  if (!snackDrag || e.pointerId !== snackDrag.pointerId) return;
  const movedDist = Math.hypot(snackDrag.dx, snackDrag.dy);
  snackDrag = null;
  snackBag.classList.remove('dragging');
  deskDrawer.classList.remove('drop-ready');

  const bagRect = snackBag.getBoundingClientRect();
  const drawerRect = deskDrawer.getBoundingClientRect();
  const droppedOnDrawer = rectsOverlap(bagRect, drawerRect, 28);

  if (droppedOnDrawer || (movedDist < 10 && state.drawerOpen)) {
    triggerStashSnacks();
  } else {
    snackBag.style.transform = '';
  }
}

snackBag.addEventListener('pointerup', finishSnackDrag);
snackBag.addEventListener('pointercancel', finishSnackDrag);

snackBag.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    triggerOpenDrawer();
    triggerStashSnacks();
  }
});

deskDrawer.addEventListener('click', () => {
  triggerOpenDrawer();
});

deskDrawer.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    triggerOpenDrawer();
  }
});

/* ---------------- Task 3: Flip Phone Face Down ---------------- */

function flipPhoneFaceDown() {
  if (state.tasks.phone) return;
  audio.unlock();
  audio.playPhoneFlip();
  phoneProp.dataset.flipped = 'true';
  handleTaskCompletion('phone', phoneProp, '静音扣桌！');
}

let phoneSwipeStart = null;
phoneProp.addEventListener('pointerdown', (e) => {
  if (state.tasks.phone) return;
  phoneSwipeStart = { x: e.clientX, y: e.clientY };
});

phoneProp.addEventListener('pointerup', (e) => {
  if (state.tasks.phone || !phoneSwipeStart) return;
  const dist = Math.hypot(e.clientX - phoneSwipeStart.x, e.clientY - phoneSwipeStart.y);
  phoneSwipeStart = null;
  if (dist >= 0) {
    flipPhoneFaceDown();
  }
});

phoneProp.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    flipPhoneFaceDown();
  }
});

/* ---------------- Task 4: Open Work Document ---------------- */

function openWorkDocument() {
  if (state.tasks.workDoc) return;
  audio.unlock();
  audio.playTypingBurst();
  workDocWindow.hidden = false;
  workDocTaskbarBtn.dataset.active = 'true';
  handleTaskCompletion('workDoc', workDocWindow, '全神贯注！');
}

workDocIcon.addEventListener('click', openWorkDocument);
workDocTaskbarBtn.addEventListener('click', openWorkDocument);

/* ---------------- Controls & Share Actions ---------------- */

startBtn.addEventListener('click', beginRound);
quickRestartBtn.addEventListener('click', beginRound);
replayBtn.addEventListener('click', beginRound);

muteBtn.addEventListener('click', () => {
  const nextMuted = !audio.isMuted();
  audio.setMuted(nextMuted);
  muteBtn.setAttribute('aria-pressed', String(nextMuted));
  muteBtn.querySelector('.btn-icon').textContent = nextMuted ? '🔇' : '🔊';
  muteBtn.querySelector('.btn-text').textContent = nextMuted ? '已静音' : '音效开';
  if (!nextMuted) {
    audio.unlock();
    audio.playKeyClick();
  }
});

copyResultBtn.addEventListener('click', async () => {
  const text = formatShareText(state);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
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
    shareStatus.textContent = '已复制战绩文案，快发给工位搭子！';
  } catch {
    shareStatus.textContent = '复制失败，可截图保存上方战绩卡。';
  }
});

downloadCardBtn.addEventListener('click', () => {
  try {
    const summary = buildResultSummary(state);
    renderResultCard(exportCanvas, summary);
    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `boss-coming-${summary.ending.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    shareStatus.textContent = '结果卡 PNG 已生成并开始下载！';
  } catch {
    shareStatus.textContent = '导出失败，请重试。';
  }
});

// Keyboard quick-start on Space/Enter from start overlay
window.addEventListener('keydown', (e) => {
  if (state.phase === 'ready' && !startOverlay.hidden && (e.key === 'Enter' || e.key === ' ')) {
    if (document.activeElement === startBtn || document.activeElement === document.body) {
      e.preventDefault();
      beginRound();
    }
  }
});

window.addEventListener('resize', resizeFxCanvas);

// Initial setup
resetGame(state);
resetPropVisuals();
if (deskSurface) deskSurface.inert = !startOverlay.hidden;
syncHudAndCorridor();
resizeFxCanvas();

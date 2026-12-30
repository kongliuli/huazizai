/**
 * 《随手归位》前端交互控制器
 */
import {
  LEVELS,
  TRAY_CAPACITY,
  getLevelById,
  createLevelState,
  computeOcclusionMap,
  isSlotUnlocked,
  pickItem,
  selectTrayIndex,
  placeTrayItemToSlot,
  trashTrayItem,
  useReturnAssist,
  useHintAssist,
  tickTimer,
  loadProgress,
  recordLevelClear,
  setMutedPreference,
  resetCorruptStorage,
  getStorageGuard,
} from './game-core.js';
import { renderStickerSvg } from './svg-stickers.js';
import { createAudioEngine } from './audio.js';
import { exportResultCardPng } from './card-exporter.js';

const els = {
  shell: document.getElementById('app-shell'),
  levelPickerBtn: document.getElementById('level-picker-btn'),
  hudLevelNum: document.getElementById('hud-level-num'),
  hudLevelName: document.getElementById('hud-level-name'),
  hudProgress: document.getElementById('hud-progress'),
  hudSteps: document.getElementById('hud-steps'),
  hudTimerPill: document.getElementById('hud-timer-pill'),
  hudTimer: document.getElementById('hud-timer'),
  muteBtn: document.getElementById('mute-btn'),
  muteIcon: document.getElementById('mute-icon'),
  muteLabel: document.getElementById('mute-label'),
  restartBtn: document.getElementById('restart-btn'),
  storageBanner: document.getElementById('storage-banner'),
  storageBannerText: document.getElementById('storage-banner-text'),
  resetStorageBtn: document.getElementById('reset-storage-btn'),
  levelSubtitle: document.getElementById('level-subtitle'),
  levelMechanics: document.getElementById('level-mechanics'),
  shelfGrid: document.getElementById('shelf-grid'),
  deskSurface: document.getElementById('desk-surface'),
  trayCount: document.getElementById('tray-count'),
  traySlots: document.getElementById('tray-slots'),
  trashBtn: document.getElementById('trash-btn'),
  trashCount: document.getElementById('trash-count'),
  returnBtn: document.getElementById('return-btn'),
  returnLeft: document.getElementById('return-left'),
  hintBtn: document.getElementById('hint-btn'),
  hintLabel: document.getElementById('hint-label'),
  hintLeft: document.getElementById('hint-left'),
  statusBar: document.getElementById('status-bar'),
  levelDialog: document.getElementById('level-dialog'),
  levelList: document.getElementById('level-list'),
  overallProgressText: document.getElementById('overall-progress-text'),
  unlockAllBtn: document.getElementById('unlock-all-btn'),
  resultDialog: document.getElementById('result-dialog'),
  resultCardBox: document.getElementById('result-card-box'),
  resultBadge: document.getElementById('result-badge'),
  resultTitle: document.getElementById('result-dialog-title'),
  resultDesc: document.getElementById('result-desc'),
  resSteps: document.getElementById('res-steps'),
  resTime: document.getElementById('res-time'),
  resBest: document.getElementById('res-best'),
  nextLevelBtn: document.getElementById('next-level-btn'),
  replayWinBtn: document.getElementById('replay-win-btn'),
  exportCardBtn: document.getElementById('export-card-btn'),
  exportStatus: document.getElementById('export-status'),
  exportPreviewWrap: document.getElementById('export-preview-wrap'),
  exportPreviewImg: document.getElementById('export-preview-img'),
  failDialog: document.getElementById('fail-dialog'),
  failBadge: document.getElementById('fail-badge'),
  failTitle: document.getElementById('fail-dialog-title'),
  failDesc: document.getElementById('fail-desc'),
  failRetryBtn: document.getElementById('fail-retry-btn'),
  failRescueBtn: document.getElementById('fail-rescue-btn'),
};

let progress = loadProgress();
let freeSelectMode = false;
let state = createLevelState(1);
let timerId = null;
let lastTickMs = 0;
let lastTriggerEl = null;

const audio = createAudioEngine(progress.muted);

function setStatus(text) {
  els.statusBar.textContent = text;
}

function updateStorageBanner() {
  const guard = getStorageGuard();
  if (guard.status === 'ok') {
    els.storageBanner.hidden = true;
    return;
  }
  els.storageBanner.hidden = false;
  els.storageBannerText.textContent = guard.message;
  els.resetStorageBtn.hidden = guard.status !== 'corrupt';
}

function updateMuteUi() {
  const muted = audio.isMuted();
  els.muteBtn.setAttribute('aria-pressed', String(muted));
  els.muteIcon.textContent = muted ? '🔇' : '🔊';
  els.muteLabel.textContent = muted ? '已静音' : '音效';
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  lastTickMs = performance.now();
  timerId = setInterval(() => {
    if (state.status !== 'playing') {
      stopTimer();
      return;
    }
    const now = performance.now();
    const dt = (now - lastTickMs) / 1000;
    lastTickMs = now;
    state = tickTimer(state, dt);
    renderTimerOnly();
    if (state.status === 'timeout') {
      stopTimer();
      audio.playError();
      openFailDialog('timeout');
    }
  }, 200);
}

function renderTimerOnly() {
  const level = getLevelById(state.levelId);
  if (level.timeLimit <= 0) {
    els.hudTimerPill.hidden = true;
    return;
  }
  els.hudTimerPill.hidden = false;
  const left = Math.ceil(state.timeLeftSec ?? 0);
  els.hudTimer.textContent = `${left}s`;
  els.hudTimerPill.classList.toggle('is-urgent', left <= 15);
}

function startLevel(levelId) {
  closeAllDialogs();
  state = createLevelState(levelId);
  const level = getLevelById(state.levelId);
  els.shell.dataset.theme = level.theme;
  setStatus(`第 ${level.id} 关「${level.title}」开始：点击最上层未遮挡物件放入托盘。`);
  renderAll();
  startTimer();
}

function openDialog(dialogEl, triggerEl) {
  lastTriggerEl = triggerEl || document.activeElement;
  if (!dialogEl.open) {
    dialogEl.showModal();
  }
}

function closeDialog(dialogEl) {
  if (dialogEl.open) {
    dialogEl.close();
  }
  if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
    lastTriggerEl.focus();
    lastTriggerEl = null;
  }
}

function closeAllDialogs() {
  [els.levelDialog, els.resultDialog, els.failDialog].forEach((d) => {
    if (d.open) d.close();
  });
}

function openFailDialog(kind) {
  if (kind === 'timeout') {
    els.failBadge.textContent = '倒计时结束';
    els.failTitle.textContent = '时间到，还差一点！';
    els.failDesc.textContent = '限时关卡讲究先清理压顶大件与前置槽位，再来一局试试吧。';
    els.failRescueBtn.hidden = true;
  } else {
    els.failBadge.textContent = '触发死锁';
    els.failTitle.textContent = '3 格暂存托盘已满！';
    els.failDesc.textContent = '托盘中 3 件物品暂时都无法归位或丢弃。你可以一键重开，或使用本关剩余的「放回桌面」解围。';
    els.failRescueBtn.hidden = state.returnLeft <= 0;
  }
  openDialog(els.failDialog);
}

function openResultDialog() {
  const level = getLevelById(state.levelId);
  const saveRes = recordLevelClear(level.id, state.steps, state.elapsedSec);
  progress = saveRes.progress;
  updateStorageBanner();

  const isAllClear = progress.completedLevels.length >= LEVELS.length;
  const isCertificate = level.id === 10 || isAllClear;

  els.resultCardBox.classList.toggle('is-certificate', isCertificate);
  els.resultBadge.textContent = isCertificate ? '🏆 强迫症之神 · 荣誉证书' : `第 ${level.id} 关通关`;
  els.resultTitle.textContent = isCertificate
    ? '恭喜封神：强迫症之神！'
    : `${level.title} · 完美归位`;
  els.resultDesc.textContent = isCertificate
    ? '你已攻克 75 秒无提示终极百宝箱，导出下方高清证书卡留念吧！'
    : `共归位 ${level.items.length} 件物件，已解锁下一关挑战。`;

  els.resSteps.textContent = `${state.steps} 步`;
  els.resTime.textContent = `${state.elapsedSec.toFixed(1)}s`;
  const bestS = progress.bestSteps[String(level.id)];
  els.resBest.textContent = bestS ? `${bestS} 步` : `${state.steps} 步`;

  els.nextLevelBtn.hidden = level.id >= LEVELS.length;
  els.exportStatus.textContent = '';
  els.exportPreviewWrap.hidden = true;
  els.exportPreviewImg.removeAttribute('src');

  openDialog(els.resultDialog);
}

function renderShelf() {
  const selectedItem = state.selectedTrayIndex >= 0 ? state.tray[state.selectedTrayIndex] : null;
  const trayMatchKeys = new Set(state.tray.filter((it) => !it.isTrash).map((it) => it.matchKey));

  const frag = document.createDocumentFragment();
  for (const sl of state.slots) {
    const unlocked = isSlotUnlocked(state, sl.id);
    const filled = Boolean(sl.filledItemId);
    const matchReady = !filled && unlocked && (
      (selectedItem && !selectedItem.isTrash && selectedItem.matchKey === sl.matchKey)
      || trayMatchKeys.has(sl.matchKey)
    );
    const hinted = state.activeHint && state.activeHint.slotId === sl.id;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shelf-slot';
    btn.setAttribute('role', 'listitem');
    btn.dataset.slotId = sl.id;

    if (sl.group === 'prereq') btn.classList.add('is-prereq');
    if (!unlocked) btn.classList.add('is-locked');
    if (filled) btn.classList.add('is-filled');
    if (matchReady) btn.classList.add('is-match-ready');
    if (hinted) btn.classList.add('is-hinted');

    btn.disabled = filled;

    let statusText = '空槽';
    if (filled) statusText = '已归位';
    else if (!unlocked) {
      const reqSlot = state.slots.find((s) => s.id === sl.requiresSlot);
      statusText = reqSlot ? `需先放${reqSlot.label}` : '已锁定';
    }
    btn.setAttribute('aria-label', `${sl.label}，${statusText}`);

    const svgHtml = renderStickerSvg(sl.art, {
      silhouette: !filled,
      color: sl.color,
    });

    let badgeHtml = '';
    if (sl.stackIndex > 0) {
      badgeHtml = `<span class="slot-badge">${sl.stackIndex}层</span>`;
    } else if (sl.mirror) {
      badgeHtml = `<span class="slot-badge">${sl.mirror}</span>`;
    } else if (sl.group === 'prereq' && !filled) {
      badgeHtml = '<span class="slot-badge">先放</span>';
    }

    btn.innerHTML = `${badgeHtml}${svgHtml}<span class="slot-label">${sl.label}</span>`;
    btn.addEventListener('click', () => handleSlotClick(sl.id));
    frag.appendChild(btn);
  }
  els.shelfGrid.replaceChildren(frag);
}

function renderDesk() {
  const occMap = computeOcclusionMap(state);
  const frag = document.createDocumentFragment();

  if (state.deskItems.length === 0) {
    const msg = document.createElement('div');
    msg.className = 'desk-empty-msg';
    msg.textContent = state.tray.length > 0 ? '桌面已清空，把托盘里剩余物件归位吧！' : '✨ 桌面整洁如新！';
    frag.appendChild(msg);
    els.deskSurface.replaceChildren(frag);
    return;
  }

  // 按 layer 从低到高渲染
  const sorted = [...state.deskItems].sort((a, b) => a.layer - b.layer);
  for (const it of sorted) {
    const info = occMap.get(it.id) || { unlocked: true, blockers: [] };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'desk-item';
    btn.dataset.itemId = it.id;
    btn.dataset.layer = String(it.layer);
    btn.style.left = `${it.x}%`;
    btn.style.top = `${it.y}%`;
    btn.style.width = `${it.w}%`;
    btn.style.height = `${it.h}%`;
    btn.style.zIndex = String(it.layer * 10);
    btn.style.transform = `rotate(${it.rot || 0}deg)`;

    btn.classList.add(info.unlocked ? 'is-unlocked' : 'is-occluded');
    if (it.w > it.h * 1.6) btn.classList.add('is-wide');
    if (it.isTrash) btn.classList.add('is-trash');
    if (state.activeHint && state.activeHint.itemId === it.id) {
      btn.classList.add('is-hinted');
    }

    btn.setAttribute('aria-disabled', String(!info.unlocked));
    btn.setAttribute(
      'aria-label',
      `${it.name}${it.isTrash ? '（垃圾）' : ''}，第${it.layer}层，${info.unlocked ? '可拾取' : '被上层物品压住'}`,
    );

    const svgHtml = renderStickerSvg(it.art, { silhouette: false, color: it.color });
    btn.innerHTML = `<span class="layer-dot">L${it.layer}</span>${svgHtml}<span class="desk-item-name">${it.name}</span>`;

    btn.addEventListener('click', () => handleDeskItemClick(it.id, btn));
    attachPointerDrag(btn, it);
    frag.appendChild(btn);
  }
  els.deskSurface.replaceChildren(frag);
}

function attachPointerDrag(btn, itemObj) {
  let startX = 0;
  let startY = 0;
  let dragging = false;

  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || state.status !== 'playing') return;
    if (btn.getAttribute('aria-disabled') === 'true') return;
    startX = e.clientX;
    startY = e.clientY;
    dragging = false;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 10) {
        dragging = true;
        btn.style.zIndex = '200';
      }
      if (dragging) {
        btn.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!dragging) return;
      btn.style.transform = `rotate(${itemObj.rot || 0}deg)`;
      btn.style.zIndex = String(itemObj.layer * 10);

      // 检测是否直接拖到了对应收纳槽或垃圾桶上
      btn.style.pointerEvents = 'none';
      const target = document.elementFromPoint(ev.clientX, ev.clientY);
      btn.style.pointerEvents = '';

      const slotBtn = target?.closest?.('[data-slot-id]');
      const trashHit = target?.closest?.('#trash-btn');

      if (trashHit && itemObj.isTrash) {
        const picked = pickItem(state, itemObj.id);
        if (picked.ok) {
          state = picked.state;
          const trashed = trashTrayItem(state, state.tray.length - 1);
          if (trashed.ok) {
            state = trashed.state;
            audio.playTrash();
            setStatus(`已将「${itemObj.name}」扔进垃圾桶。`);
            afterActionCheck();
            return;
          }
        }
      } else if (slotBtn) {
        const slotId = slotBtn.dataset.slotId;
        const picked = pickItem(state, itemObj.id);
        if (picked.ok) {
          state = picked.state;
          const placed = placeTrayItemToSlot(state, slotId, state.tray.length - 1);
          if (placed.ok) {
            state = placed.state;
            if (placed.reason === 'unlocked') {
              audio.playUnlock();
              setStatus(`放入「${itemObj.name}」，解锁了 ${placed.unlockedChildren.length} 个新槽位！`);
            } else {
              audio.playPlace();
              setStatus(`「${itemObj.name}」已归位！`);
            }
            afterActionCheck();
            return;
          }
          // 拖错槽位则保留在托盘里
          audio.playPickup();
          setStatus(`已拾取「${itemObj.name}」到托盘，请选择正确剪影槽。`);
          afterActionCheck();
          return;
        }
      }
      renderAll();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
}

function renderDock() {
  const level = getLevelById(state.levelId);
  els.trayCount.textContent = `${state.tray.length}/${TRAY_CAPACITY}`;

  const frag = document.createDocumentFragment();
  for (let i = 0; i < TRAY_CAPACITY; i += 1) {
    const it = state.tray[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tray-slot';
    btn.dataset.trayIndex = String(i);

    if (it) {
      btn.classList.add('has-item');
      if (state.selectedTrayIndex === i) btn.classList.add('is-selected');
      if (state.activeHint && state.activeHint.trayIndex === i) btn.classList.add('is-hinted');
      btn.setAttribute('aria-label', `托盘第${i + 1}格：${it.name}${it.isTrash ? '（垃圾）' : ''}`);
      btn.innerHTML = `${renderStickerSvg(it.art, { silhouette: false, color: it.color })}<span class="tray-item-label">${it.name}</span>`;
      btn.addEventListener('click', () => handleTrayClick(i));
    } else {
      btn.disabled = true;
      btn.setAttribute('aria-label', `托盘第${i + 1}格：空`);
      btn.innerHTML = `<span class="tray-empty-num">空位 ${i + 1}</span>`;
    }
    frag.appendChild(btn);
  }
  els.traySlots.replaceChildren(frag);

  // 垃圾桶
  els.trashBtn.hidden = !level.hasTrash;
  if (level.hasTrash) {
    const hasTrashInTray = state.tray.some((it) => it.isTrash);
    els.trashBtn.classList.toggle('is-ready', hasTrashInTray);
    els.trashCount.textContent = String(state.trashedIds.length);
  }

  // 放回桌面按钮
  els.returnLeft.textContent = String(state.returnLeft);
  els.returnBtn.disabled = state.returnLeft <= 0 || state.tray.length === 0 || (state.status !== 'playing' && state.status !== 'deadlock');

  // 提示按钮
  if (level.noHint) {
    els.hintLabel.textContent = '禁用提示';
    els.hintLeft.textContent = '0';
    els.hintBtn.disabled = true;
  } else {
    els.hintLabel.textContent = '提示';
    els.hintLeft.textContent = String(state.hintLeft);
    els.hintBtn.disabled = state.hintLeft <= 0 || state.status !== 'playing';
  }
}

function renderHud() {
  const level = getLevelById(state.levelId);
  const totalItems = level.items.length;
  const doneCount = state.slots.filter((s) => s.filledItemId).length + state.trashedIds.length;

  els.hudLevelNum.textContent = `第 ${level.id} 关`;
  els.hudLevelName.textContent = level.title;
  els.hudProgress.textContent = `${doneCount} / ${totalItems}`;
  els.hudSteps.textContent = String(state.steps);
  els.levelSubtitle.textContent = level.subtitle;

  const tagsFrag = document.createDocumentFragment();
  for (const mech of level.mechanics) {
    const span = document.createElement('span');
    span.className = 'mech-tag';
    if (mech.includes('禁用') || mech.includes('限时') || mech.includes('倒计时')) {
      span.classList.add('is-warn');
    }
    span.textContent = mech;
    tagsFrag.appendChild(span);
  }
  els.levelMechanics.replaceChildren(tagsFrag);
  renderTimerOnly();
}

function renderAll() {
  renderHud();
  renderShelf();
  renderDesk();
  renderDock();
}

function afterActionCheck() {
  renderAll();
  if (state.status === 'won') {
    stopTimer();
    audio.playClear();
    setStatus('🎉 全部归位完成！');
    openResultDialog();
  } else if (state.status === 'deadlock') {
    stopTimer();
    audio.playError();
    setStatus('⚠️ 暂存托盘已满且无可用槽位，触发死锁！');
    openFailDialog('deadlock');
  }
}

function handleDeskItemClick(itemId, btnEl) {
  const res = pickItem(state, itemId);
  if (!res.ok) {
    audio.playError();
    if (btnEl) {
      btnEl.classList.remove('is-shaking');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-shaking');
    }
    if (res.reason === 'occluded') {
      setStatus('该物件被上层物品压住了，请先拾取上层物品。');
    } else if (res.reason === 'tray-full') {
      setStatus('暂存托盘已满（3/3），请先将托盘物件归位或丢弃垃圾。');
    }
    return;
  }
  state = res.state;
  audio.playPickup();
  setStatus(
    res.item.isTrash
      ? `已拾取垃圾「${res.item.name}」，点击下方垃圾桶即可丢弃。`
      : `已拾取「${res.item.name}」，点击上方对应剪影槽归位。`,
  );
  afterActionCheck();
}

function handleTrayClick(index) {
  const res = selectTrayIndex(state, index);
  if (!res.ok) return;
  state = res.state;
  const it = state.tray[index];
  setStatus(`已选中托盘中的「${it.name}」${it.isTrash ? '，可点垃圾桶丢弃' : '，请点击上方对应剪影槽'}。`);
  renderAll();
}

function handleSlotClick(slotId) {
  const res = placeTrayItemToSlot(state, slotId);
  if (!res.ok) {
    audio.playError();
    if (res.reason === 'slot-locked') {
      const sl = state.slots.find((s) => s.id === slotId);
      const req = sl ? state.slots.find((s) => s.id === sl.requiresSlot) : null;
      setStatus(req ? `该槽位尚未解锁，请先放入「${req.label}」。` : '该槽位尚未解锁。');
    } else if (res.reason === 'mismatch') {
      setStatus('托盘中没有与该剪影完全匹配的物件（注意色号、高度或左右朝向）。');
    }
    return;
  }
  state = res.state;
  if (res.reason === 'unlocked') {
    audio.playUnlock();
    setStatus(`✨ 解锁成功！开启了 ${res.unlockedChildren.length} 个新槽位。`);
  } else {
    audio.playPlace();
    setStatus('归位成功！');
  }
  afterActionCheck();
}

function handleTrashClick() {
  const res = trashTrayItem(state);
  if (!res.ok) {
    audio.playError();
    setStatus('托盘里目前没有可丢弃的垃圾物品。');
    return;
  }
  state = res.state;
  audio.playTrash();
  setStatus(`🗑️ 已清理垃圾「${res.item.name}」。`);
  afterActionCheck();
}

function handleReturnClick() {
  const res = useReturnAssist(state);
  if (!res.ok) {
    audio.playError();
    setStatus('当前无法使用「放回桌面」。');
    return;
  }
  state = res.state;
  closeAllDialogs();
  audio.playPickup();
  setStatus(`↩️ 已将「${res.item.name}」放回桌面，剩余次数：${state.returnLeft}。`);
  renderAll();
  if (state.status === 'playing' && timerId === null) {
    startTimer();
  }
}

function handleHintClick() {
  const res = useHintAssist(state);
  if (!res.ok) {
    audio.playError();
    setStatus(res.reason === 'hint-disabled' ? '本关禁用提示，靠眼力征服它吧！' : '本关提示次数已用完。');
    return;
  }
  state = res.state;
  audio.playHint();
  if (res.hint.type === 'trash') {
    setStatus('💡 提示：托盘中有垃圾，点击垃圾桶清理腾出空位！');
  } else if (res.hint.type === 'place') {
    setStatus('💡 提示：已为你高亮托盘物品与对应的收纳槽！');
  } else {
    setStatus('💡 提示：已为你高亮桌面上推荐先拾取的物件！');
  }
  renderAll();
}

function renderLevelPicker() {
  els.overallProgressText.textContent = `已通关 ${progress.completedLevels.length} / ${LEVELS.length} 关`;
  els.unlockAllBtn.textContent = freeSelectMode ? '恢复顺序解锁' : '自由选关试玩';

  const frag = document.createDocumentFragment();
  for (const lv of LEVELS) {
    const done = progress.completedLevels.includes(lv.id);
    const unlocked = freeSelectMode || lv.id <= progress.unlockedLevel || done;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'level-card';
    if (lv.id === state.levelId) btn.classList.add('is-current');
    if (done) btn.classList.add('is-done');
    btn.disabled = !unlocked;

    const bestS = progress.bestSteps[String(lv.id)];
    const bestT = progress.bestTime[String(lv.id)];
    const recordText = bestS ? `最佳 ${bestS}步 / ${bestT}s` : `${lv.items.length}件 · ${lv.maxLayer}层`;
    const badge = done ? '✓ 已通关' : (unlocked ? '可游玩' : '🔒 未解锁');

    btn.innerHTML = `
      <div class="level-card-top"><span>第 ${lv.id} 关</span><span>${badge}</span></div>
      <div class="level-card-title">${lv.title}</div>
      <div class="level-card-meta">${recordText}${lv.timeLimit ? ` · ${lv.timeLimit}s` : ''}${lv.noHint ? ' · 无提示' : ''}</div>
    `;
    btn.addEventListener('click', () => {
      startLevel(lv.id);
    });
    frag.appendChild(btn);
  }
  els.levelList.replaceChildren(frag);
}

// ---- 事件绑定 ----
els.levelPickerBtn.addEventListener('click', () => {
  renderLevelPicker();
  openDialog(els.levelDialog, els.levelPickerBtn);
});

els.unlockAllBtn.addEventListener('click', () => {
  freeSelectMode = !freeSelectMode;
  renderLevelPicker();
});

els.muteBtn.addEventListener('click', () => {
  const next = audio.setMuted(!audio.isMuted());
  setMutedPreference(next);
  updateMuteUi();
  updateStorageBanner();
});

els.restartBtn.addEventListener('click', () => startLevel(state.levelId));
els.trashBtn.addEventListener('click', handleTrashClick);
els.returnBtn.addEventListener('click', handleReturnClick);
els.hintBtn.addEventListener('click', handleHintClick);
els.failRetryBtn.addEventListener('click', () => startLevel(state.levelId));
els.failRescueBtn.addEventListener('click', handleReturnClick);
els.replayWinBtn.addEventListener('click', () => startLevel(state.levelId));
els.nextLevelBtn.addEventListener('click', () => {
  startLevel(Math.min(LEVELS.length, state.levelId + 1));
});

els.exportCardBtn.addEventListener('click', () => {
  const level = getLevelById(state.levelId);
  const isCertificate = level.id === 10 || progress.completedLevels.length >= LEVELS.length;
  const filename = isCertificate
    ? 'huazizai-tidy-up-ocd-god-certificate.png'
    : `huazizai-tidy-up-level-${level.id}.png`;

  const res = exportResultCardPng(
    {
      level,
      steps: state.steps,
      elapsedSec: state.elapsedSec,
      completedCount: progress.completedLevels.length,
      totalLevels: LEVELS.length,
      isCertificate,
    },
    filename,
  );
  els.exportPreviewImg.src = res.dataUrl;
  els.exportPreviewWrap.hidden = false;
  els.exportStatus.textContent = res.downloaded
    ? '已生成高清 PNG 并触发下载；移动端可直接长按下方预览图保存。'
    : '已生成高清结果卡，请长按下方预览图保存到相册。';
});

els.resetStorageBtn.addEventListener('click', () => {
  resetCorruptStorage();
  progress = loadProgress();
  updateStorageBanner();
  setStatus('已重置损坏的本地存档，恢复正常保存。');
});

document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.closeDialog);
    if (target) closeDialog(target);
  });
});

// 初始化启动
updateMuteUi();
updateStorageBanner();
startLevel(1);

import {
  ENDINGS,
  STAGES,
  applyChoice,
  buildShareSummary,
  createInitialState,
  getCurrentStage,
  getEffectiveDrain,
  getPowerZone,
} from './engine.js';
import { renderResultPoster } from './poster.js';
import { SoundEngine } from './sound.js';
import {
  STORAGE_KEY,
  buildCorruptExportText,
  getStorageGuard,
  loadProgress,
  recordRunResult,
  resetCorruptProgressKey,
  setMutedPreference,
} from './storage.js';

const ZONE_LABELS = {
  warn: '低电量警戒 · 建议立刻节流',
  danger: '红格预警 · 后台高耗电危险',
  critical: '濒临关机 · 随时可能黑屏！',
  dead: '电量耗尽 · 系统强制关机',
};

const el = {
  body: document.body,
  frame: document.getElementById('phone-frame'),
  powerFlash: document.getElementById('power-flash'),
  hudTime: document.getElementById('hud-time'),
  lpmBadge: document.getElementById('lpm-badge'),
  pillText: document.getElementById('pill-text'),
  hudSignal: document.getElementById('hud-signal'),
  miniBatt: document.getElementById('mini-batt'),
  soundToggle: document.getElementById('sound-toggle'),
  galleryBtn: document.getElementById('gallery-btn'),
  galleryCount: document.getElementById('gallery-count'),
  notifToast: document.getElementById('notif-toast'),
  notifApp: document.getElementById('notif-app'),
  notifTitle: document.getElementById('notif-title'),
  notifBody: document.getElementById('notif-body'),
  batteryPercent: document.getElementById('battery-percent'),
  drainBurstLayer: document.getElementById('drain-burst-layer'),
  mahReadout: document.getElementById('mah-readout'),
  zoneLabel: document.getElementById('zone-label'),
  batteryCells: document.getElementById('battery-cells'),
  hudLocation: document.getElementById('hud-location'),
  hudDistance: document.getElementById('hud-distance'),
  progressTrack: document.getElementById('progress-track'),
  progressFill: document.getElementById('progress-fill'),
  hudTemp: document.getElementById('hud-temp'),
  hudStep: document.getElementById('hud-step'),
  playView: document.getElementById('play-view'),
  reactionStrip: document.getElementById('reaction-strip'),
  reactionTag: document.getElementById('reaction-tag'),
  reactionText: document.getElementById('reaction-text'),
  twistPill: document.getElementById('twist-pill'),
  stageClock: document.getElementById('stage-clock'),
  sceneTitle: document.getElementById('scene-title'),
  sceneDesc: document.getElementById('scene-desc'),
  choicesList: document.getElementById('choices-list'),
  endingView: document.getElementById('ending-view'),
  endingBadge: document.getElementById('ending-badge'),
  endingTitle: document.getElementById('ending-title'),
  endingTagline: document.getElementById('ending-tagline'),
  endingVerdict: document.getElementById('ending-verdict'),
  endingStats: document.getElementById('ending-stats'),
  posterImg: document.getElementById('poster-img'),
  replayBtn: document.getElementById('replay-btn'),
  downloadBtn: document.getElementById('download-btn'),
  copyBtn: document.getElementById('copy-btn'),
  historyLog: document.getElementById('history-log'),
  shareTextarea: document.getElementById('share-textarea'),
  galleryDialog: document.getElementById('gallery-dialog'),
  gallerySummary: document.getElementById('gallery-summary'),
  galleryGrid: document.getElementById('gallery-grid'),
  galleryClose: document.getElementById('gallery-close'),
  srStatus: document.getElementById('sr-status'),
  srStageStatus: document.getElementById('sr-stage-status'),
};

let progress = loadProgress();
const sound = new SoundEngine(progress.muted);
let state = createInitialState();
let busy = false;
let currentPosterUrl = '';

function syncStorageGuardBanner(guard = getStorageGuard()) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('battery8-storage-guard');
  if (!guard || guard.status === 'ok') {
    if (existing) existing.remove();
    return;
  }
  if (!document.getElementById('battery8-storage-guard-style')) {
    const st = document.createElement('style');
    st.id = 'battery8-storage-guard-style';
    st.textContent = [
      '#battery8-storage-guard{box-sizing:border-box;width:100%;max-width:100%;margin:8px 0 12px;padding:12px 14px;border-radius:14px;border:1.5px solid #ff6b4a;background:#24110f;color:#ffece6;font:13.5px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)}',
      '#battery8-storage-guard *{box-sizing:border-box}',
      '#battery8-storage-guard .guard-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
      '#battery8-storage-guard h2{margin:0 0 6px;font:700 14.5px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#ffb4a1}',
      '#battery8-storage-guard p{margin:0;font-size:13px;line-height:1.6;color:#ffdcd3;overflow-wrap:anywhere}',
      '#battery8-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '#battery8-storage-guard button{cursor:pointer;font:inherit;font-size:12.5px;min-height:36px;padding:6px 11px;border-radius:8px;border:1px solid rgba(255,138,110,.5);background:#331815;color:#ffece6}',
      '#battery8-storage-guard button:hover{background:#47201c}',
      '#battery8-storage-guard .guard-danger{background:#c93b25;border-color:#c93b25;color:#fff}',
      '#battery8-storage-guard .guard-danger:hover{background:#a72f1d;border-color:#a72f1d;color:#fff}',
      '#battery8-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,138,110,.45);background:#1b0c0a}',
      '#battery8-storage-guard .guard-confirm[hidden]{display:none}',
      '#battery8-storage-guard details{margin-top:10px}',
      '#battery8-storage-guard summary{cursor:pointer;font-size:12.5px;font-weight:600;color:#ffb4a1;min-height:32px;display:inline-flex;align-items:center}',
      '#battery8-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(0,0,0,.45);color:#ffe8e0;font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}',
    ].join('');
    document.head.append(st);
  }
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'battery8-storage-guard';
  banner.setAttribute('role', 'alert');
  banner.setAttribute('aria-live', 'assertive');
  banner.setAttribute('aria-label', '本地存档状态提醒');

  if (guard.status === 'corrupt') {
    const keyName = guard.corruptKey || STORAGE_KEY;
    const rawVal = String(guard.corruptRaw ?? '');
    const h = document.createElement('h2');
    h.textContent = '本机存档似乎已损坏，已暂停自动保存';
    const p = document.createElement('p');
    p.textContent = guard.message || `为避免覆盖原始记录（键名：${keyName}），当前进度与音效改动暂不会自动写入本机存储。`;

    const actions = document.createElement('div');
    actions.className = 'guard-actions';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.id = 'battery8-storage-export-raw';
    exportBtn.textContent = '导出原始数据';
    exportBtn.onclick = () => {
      const dump = buildCorruptExportText(keyName, rawVal);
      const url = URL.createObjectURL(new Blob([dump], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `battery8-损坏原始数据-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };

    const resetTrigger = document.createElement('button');
    resetTrigger.type = 'button';
    resetTrigger.id = 'battery8-storage-reset-trigger';
    resetTrigger.textContent = '重置此键并恢复保存';
    actions.append(exportBtn, resetTrigger);

    const confirmBox = document.createElement('div');
    confirmBox.id = 'battery8-storage-reset-confirm';
    confirmBox.className = 'guard-confirm';
    confirmBox.hidden = true;

    const confirmText = document.createElement('p');
    confirmText.textContent = `确认仅清除损坏的本机记录（${keyName}）并恢复自动保存吗？此操作无法撤销，建议先导出原始数据。`;

    const confirmActions = document.createElement('div');
    confirmActions.className = 'guard-actions';

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.id = 'battery8-storage-reset-confirm-btn';
    confirmBtn.className = 'guard-danger';
    confirmBtn.textContent = '确认重置';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'battery8-storage-reset-cancel-btn';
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
      const nextGuard = resetCorruptProgressKey();
      progress = loadProgress();
      updateGalleryCount();
      syncStorageGuardBanner(nextGuard);
      showToast('存储已恢复', '已清除损坏存档', '后续通关结局与音效偏好将恢复自动保存。');
    };

    confirmActions.append(confirmBtn, cancelBtn);
    confirmBox.append(confirmText, confirmActions);

    const details = document.createElement('details');
    details.id = 'battery8-storage-raw-details';
    const summary = document.createElement('summary');
    summary.textContent = '查看原始数据';
    const pre = document.createElement('pre');
    pre.id = 'battery8-storage-raw-content';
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
      ? '浏览器本地存储空间已满，本次更改未能保存（已有记录未受影响）。'
      : '当前浏览器禁用了本地存储（隐私模式或存储权限受限），进度仅本次会话有效。');
    banner.append(head, p);
  }

  const topControls = el.frame?.querySelector('.top-controls');
  if (topControls) {
    topControls.after(banner);
  } else if (el.frame) {
    el.frame.prepend(banner);
  } else {
    document.body.prepend(banner);
  }
}

function updateSoundButton() {
  const active = !sound.isMuted();
  el.soundToggle.setAttribute('aria-pressed', String(active));
  el.soundToggle.textContent = active ? '音效：开' : '音效：关';
}

function updateGalleryCount() {
  const total = Object.keys(ENDINGS).length;
  el.galleryCount.textContent = `${progress.unlockedEndings.length}/${total}`;
}

function showToast(app, title, body) {
  el.notifApp.textContent = app;
  el.notifTitle.textContent = title;
  el.notifBody.textContent = body;
  el.notifToast.classList.remove('pop');
  void el.notifToast.offsetWidth;
  el.notifToast.classList.add('pop');
}

function triggerDrainBurst(drain, mahDrain) {
  const badge = document.createElement('span');
  badge.className = drain > 0 ? 'drain-burst' : 'drain-burst saved';
  badge.textContent = drain > 0 ? `-${drain}% · -${mahDrain} mAh` : '0% · 稳住了';
  el.drainBurstLayer.innerHTML = '';
  el.drainBurstLayer.appendChild(badge);
}

function triggerScreenEffect(type) {
  el.powerFlash.classList.remove('surge', 'shutdown');
  void el.powerFlash.offsetWidth;
  if (type === 'surge') {
    el.powerFlash.classList.add('surge');
  } else if (type === 'shutdown') {
    el.powerFlash.classList.add('shutdown');
  }

  if (type === 'surge' || type === 'shutdown') {
    el.frame.classList.remove('shake');
    void el.frame.offsetWidth;
    el.frame.classList.add('shake');
    try {
      if (navigator.vibrate) {
        navigator.vibrate(type === 'shutdown' ? [80, 40, 120] : [35, 25, 35]);
      }
    } catch {
      // 忽略不支持震动的环境
    }
  }
}

function renderBatteryHud(prevBattery = state.battery) {
  const zone = getPowerZone(state.battery);
  el.body.dataset.powerZone = zone;
  el.body.dataset.battery = String(state.battery);

  el.batteryPercent.textContent = String(state.battery);
  el.miniBatt.textContent = `${state.battery}%`;
  el.mahReadout.textContent = `${state.mah} mAh / 4500 mAh`;
  el.zoneLabel.textContent = ZONE_LABELS[zone];
  el.lpmBadge.hidden = !state.lowPowerMode;

  if (state.status === 'ended') {
    const ending = ENDINGS[state.endingId];
    el.pillText.textContent = ending ? ending.badge : '通勤结束';
  } else if (state.battery <= 1) {
    el.pillText.textContent = '1% 极危！随时黑屏';
  } else if (state.battery <= 3) {
    el.pillText.textContent = `${state.battery}% 红格告急`;
  } else {
    el.pillText.textContent = `${state.battery}% 低电量夜归`;
  }

  const cells = el.batteryCells.querySelectorAll('.cell');
  cells.forEach((cell, index) => {
    const isActive = index < state.battery;
    const wasActive = index < prevBattery;
    cell.classList.toggle('active', isActive);
    cell.classList.remove('just-lost');
    if (wasActive && !isActive) {
      void cell.offsetWidth;
      cell.classList.add('just-lost');
    }
  });
}

function renderCommuteMeta() {
  const stage = getCurrentStage(state);
  if (stage) {
    el.hudTime.textContent = stage.time;
    el.hudSignal.dataset.bars = String(stage.signal);
    el.hudSignal.setAttribute('aria-label', `信号强度 ${stage.signal} 格`);
    el.hudLocation.textContent = stage.location;
    el.hudDistance.textContent = stage.distanceText;
    el.hudTemp.textContent = stage.tempText;
    el.hudStep.textContent = `第 ${stage.stepIndex + 1} / ${STAGES.length} 段`;
    const pct = Math.round((stage.stepIndex / STAGES.length) * 100);
    el.progressFill.style.width = `${pct}%`;
    el.progressTrack.setAttribute('aria-valuenow', String(stage.stepIndex));
  } else {
    const last = state.history[state.history.length - 1];
    el.hudTime.textContent = last ? last.time : '23:55';
    el.hudLocation.textContent = state.battery <= 0 ? `${last ? last.location : '途中'} · 已黑屏` : '家门口 · 已安全抵达';
    el.hudDistance.textContent = state.battery <= 0 ? '被迫切换原始人模式' : '距离充电器 0 m';
    el.hudTemp.textContent = state.battery <= 0 ? '0% 电压保护关机' : '22°C · 温暖室内';
    const doneSteps = state.battery <= 0 ? state.history.length : STAGES.length;
    el.hudStep.textContent = `完成 ${doneSteps} / ${STAGES.length} 段`;
    el.progressFill.style.width = `${Math.round((doneSteps / STAGES.length) * 100)}%`;
    el.progressTrack.setAttribute('aria-valuenow', String(doneSteps));
  }
}

function renderStage({ moveFocus = false, announce = moveFocus } = {}) {
  const stage = getCurrentStage(state);
  if (!stage) return;

  el.playView.hidden = false;
  el.endingView.hidden = true;

  if (state.lastEvent) {
    el.reactionStrip.hidden = false;
    el.reactionTag.textContent = `${state.lastEvent.time} · ${state.lastEvent.actionTag}（-${state.lastEvent.drain}%）`;
    el.reactionText.textContent = state.lastEvent.reaction;
  } else {
    el.reactionStrip.hidden = true;
  }

  el.twistPill.textContent = stage.twistTag;
  el.stageClock.textContent = stage.time;
  el.sceneTitle.textContent = stage.headline;
  el.sceneDesc.textContent = stage.scene;

  if (!state.lastEvent && stage.incomingToast) {
    showToast(stage.incomingToast.app, stage.incomingToast.title, stage.incomingToast.body);
  }

  el.choicesList.innerHTML = '';
  stage.choices.forEach((choice) => {
    const drain = getEffectiveDrain(state, choice);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.dataset.choiceId = choice.id;

    const top = document.createElement('div');
    top.className = 'choice-top';

    const tag = document.createElement('span');
    tag.className = 'choice-tag';
    tag.textContent = choice.actionTag;

    const cost = document.createElement('span');
    cost.className = `choice-cost cost-${Math.min(2, drain)}`;
    cost.textContent = drain === 0 ? '预估 -0%' : `预估 -${drain}%`;

    top.append(tag, cost);

    const label = document.createElement('span');
    label.className = 'choice-label';
    label.textContent = choice.label;

    const sub = document.createElement('span');
    sub.className = 'choice-sub';
    sub.textContent = choice.sub;

    btn.append(top, label, sub);
    btn.addEventListener('click', () => handleChoice(choice.id));
    el.choicesList.appendChild(btn);
  });

  if (el.srStageStatus) {
    el.srStageStatus.textContent = announce
      ? `第 ${stage.stepIndex + 1} / ${STAGES.length} 段：${stage.headline}，剩余电量 ${state.battery}%。`
      : '';
  }

  if (moveFocus && !el.galleryDialog.open) {
    el.sceneTitle?.focus();
  }
}

function renderEnding() {
  const ending = ENDINGS[state.endingId] || ENDINGS.blackout;
  el.playView.hidden = true;
  el.endingView.hidden = false;

  el.endingBadge.textContent = ending.badge;
  el.endingTitle.textContent = ending.title;
  el.endingTagline.textContent = ending.tagline;
  el.endingVerdict.textContent = ending.verdict;

  const clearedText = state.battery <= 0
    ? `${state.history.length} / ${STAGES.length} 站`
    : `${STAGES.length} / ${STAGES.length} 站`;

  const statsData = [
    { label: '最终剩余电量', value: `${state.battery}% (${state.mah} mAh)` },
    { label: '坚持通勤路段', value: clearedText },
    { label: '省电模式策略', value: state.lowPowerMode ? '已开启节流' : '全程硬扛' },
    { label: '离谱耗电指数', value: `${state.weirdScore} 点` },
  ];

  el.endingStats.innerHTML = '';
  statsData.forEach((item) => {
    const tile = document.createElement('div');
    tile.className = 'stat-tile';
    const sp = document.createElement('span');
    sp.textContent = item.label;
    const st = document.createElement('strong');
    st.textContent = item.value;
    tile.append(sp, st);
    el.endingStats.appendChild(tile);
  });

  el.historyLog.innerHTML = '';
  state.history.forEach((entry) => {
    const li = document.createElement('li');
    li.textContent = `${entry.time} ${entry.location} · ${entry.actionTag}（-${entry.drain}% → 剩 ${entry.batteryAfter}%）`;
    el.historyLog.appendChild(li);
  });

  const shareText = buildShareSummary(state);
  el.shareTextarea.value = shareText;

  currentPosterUrl = renderResultPoster(state);
  el.posterImg.src = currentPosterUrl;

  const saveRes = recordRunResult(ending.id, state.battery);
  progress = saveRes.progress;
  updateGalleryCount();
  syncStorageGuardBanner(saveRes.guard);

  if (el.srStageStatus) {
    el.srStageStatus.textContent = '';
  }
  el.srStatus.textContent = `本局结束：${ending.title}，剩余电量 ${state.battery}%。`;
  if (!el.galleryDialog.open) {
    el.endingTitle?.focus();
  }
}

function handleChoice(choiceId) {
  if (busy || state.status !== 'playing') return;
  busy = true;

  const prevBattery = state.battery;
  const buttons = el.choicesList.querySelectorAll('button');
  buttons.forEach((b) => { b.disabled = true; });

  sound.playTap();
  state = applyChoice(state, choiceId);
  const event = state.lastEvent;

  renderBatteryHud(prevBattery);
  renderCommuteMeta();

  if (event) {
    triggerDrainBurst(event.drain, event.mahDrain);
    showToast(
      state.battery <= 0 ? '系统关机' : event.heavyApp ? '高耗电警告' : '电量变动',
      `${event.actionTag} · 电量 ${event.batteryBefore}% → ${event.batteryAfter}%`,
      event.toast,
    );

    if (state.battery <= 0) {
      sound.playShutdown();
      triggerScreenEffect('shutdown');
    } else if (event.heavyApp) {
      sound.playHeavySurge();
      triggerScreenEffect('surge');
    } else if (event.drain > 0) {
      sound.playDrain();
      if (state.battery <= 2 && prevBattery > 2) {
        setTimeout(() => sound.playLowBatteryChime(), 160);
      }
    }
  }

  const delay = state.battery <= 0 ? 460 : 220;
  setTimeout(() => {
    if (state.status === 'ended') {
      if (state.battery > 0) {
        sound.playVictory();
      }
      renderEnding();
    } else {
      const nextStage = getCurrentStage(state);
      renderStage({ moveFocus: true });
      if (nextStage && nextStage.incomingToast) {
        setTimeout(() => {
          if (state.status === 'playing') {
            sound.playNotify();
            showToast(
              nextStage.incomingToast.app,
              nextStage.incomingToast.title,
              nextStage.incomingToast.body,
            );
          }
        }, 420);
      }
    }
    busy = false;
  }, delay);
}

function resetGame() {
  busy = false;
  sound.playTap();
  state = createInitialState();
  currentPosterUrl = '';
  el.drainBurstLayer.innerHTML = '';
  renderBatteryHud(state.battery);
  renderCommuteMeta();
  renderStage({ moveFocus: true, announce: false });
  el.srStatus.textContent = '已重置到 8% 电量，重新开始深夜通勤。';
}

function renderGallery() {
  const endingList = Object.values(ENDINGS);
  el.gallerySummary.textContent = `已解锁 ${progress.unlockedEndings.length} / ${endingList.length} 个结局 · 累计通勤 ${progress.runs} 次 · 最高余电 ${progress.bestBattery}%`;
  el.galleryGrid.innerHTML = '';

  endingList.forEach((ending) => {
    const unlocked = progress.unlockedEndings.includes(ending.id);
    const card = document.createElement('div');
    card.className = unlocked ? 'gallery-item' : 'gallery-item locked';

    const head = document.createElement('div');
    head.className = 'gallery-item-head';

    const title = document.createElement('h3');
    title.textContent = unlocked ? ending.title : '？？？ · 未解锁结局';

    const badge = document.createElement('span');
    badge.textContent = unlocked ? ending.badge : '未达成';

    head.append(title, badge);

    const desc = document.createElement('p');
    desc.textContent = unlocked ? ending.tagline : '尝试不同的省电策略或更离谱的高耗电操作来解锁。';

    card.append(head, desc);
    el.galleryGrid.appendChild(card);
  });
}

function downloadPoster() {
  if (!currentPosterUrl) return;
  const link = document.createElement('a');
  const ending = ENDINGS[state.endingId];
  link.download = `你的手机电量还能撑多久-${ending ? ending.title : '结果卡'}-${state.battery}pct.png`;
  link.href = currentPosterUrl;
  document.body.appendChild(link);
  link.click();
  link.remove();
  showToast('结果卡导出', 'PNG 已保存', '可直接发送给同样常年红电的朋友。');
}

async function copyShareText() {
  const text = el.shareTextarea.value;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      el.shareTextarea.select();
      document.execCommand('copy');
    }
    el.copyBtn.textContent = '已复制战绩！';
    showToast('分享文案', '已复制到剪贴板', '快去群里晒一下你的深夜余电吧。');
    setTimeout(() => {
      el.copyBtn.textContent = '复制战绩文案';
    }, 1800);
  } catch {
    el.shareTextarea.select();
    showToast('提示', '请手动长按下方文本框复制', '当前浏览器限制了自动剪贴板写入。');
  }
}

el.soundToggle.addEventListener('click', () => {
  const nextMuted = !sound.isMuted();
  sound.setMuted(nextMuted);
  const saveRes = setMutedPreference(nextMuted);
  progress = saveRes.progress;
  syncStorageGuardBanner(saveRes.guard);
  updateSoundButton();
  if (!nextMuted) {
    sound.playTap();
  }
});

el.galleryBtn.addEventListener('click', () => {
  sound.playTap();
  renderGallery();
  if (typeof el.galleryDialog.showModal === 'function') {
    el.galleryDialog.showModal();
  }
});

el.galleryClose.addEventListener('click', () => {
  el.galleryDialog.close();
});

el.galleryDialog.addEventListener('click', (event) => {
  if (event.target === el.galleryDialog) {
    el.galleryDialog.close();
  }
});

el.galleryDialog.addEventListener('close', () => {
  if (!el.galleryDialog.open) {
    el.galleryBtn?.focus();
  }
});

el.replayBtn.addEventListener('click', resetGame);
el.downloadBtn.addEventListener('click', downloadPoster);
el.copyBtn.addEventListener('click', copyShareText);

// 初始化：直接进入 8% 深夜通勤第一关
syncStorageGuardBanner(getStorageGuard());
updateSoundButton();
updateGalleryCount();
renderBatteryHud(state.battery);
renderCommuteMeta();
renderStage();

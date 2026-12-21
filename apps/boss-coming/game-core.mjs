export const ROUND_DURATION_MS = 12000;

export const TASK_IDS = Object.freeze([
  'gameWindow',
  'snacks',
  'phone',
  'workDoc',
]);

export const TASK_LABELS = Object.freeze({
  gameWindow: '关掉小游戏',
  snacks: '藏好零食',
  phone: '手机扣桌',
  workDoc: '切回周报',
});

export const TASK_EXPOSED_NAMES = Object.freeze({
  gameWindow: '还在连击的小游戏窗口',
  snacks: '摊在桌上的薯片袋',
  phone: '狂弹消息的亮屏手机',
  workDoc: '空荡荡的桌面（没开工作表）',
});

export const ENDINGS = Object.freeze({
  perfect: Object.freeze({
    id: 'perfect',
    title: '完美摸鱼王',
    stamp: 'SSS 级伪装',
    badgeColor: '#1b8a5a',
    accentColor: '#f5b841',
    subtitle: '手速快到残影，老板路过还顺手夸了句「最近很拼嘛」。',
    quote: '只要切屏够快，摸鱼就不存在。',
  }),
  master: Object.freeze({
    id: 'master',
    title: '工位伪装大师',
    stamp: 'A 级老练',
    badgeColor: '#256c8a',
    accentColor: '#f09d51',
    subtitle: '节奏稳得像老员工，咖啡还没凉，表格已经敲得飞起。',
    quote: '表情管理到位，键盘敲出交响乐。',
  }),
  narrow: Object.freeze({
    id: 'narrow',
    title: '差点被抓',
    stamp: '极限逃生',
    badgeColor: '#c96b1f',
    accentColor: '#e85d3c',
    subtitle: '就在影子落到椅背的那一秒，最后一项终于收进了桌底！',
    quote: '心跳一百八，表面波澜不惊。',
  }),
  caught: Object.freeze({
    id: 'caught',
    title: '老板已经看见了',
    stamp: '当场社死',
    badgeColor: '#c83226',
    accentColor: '#f2c14e',
    subtitle: '脚步停在你身后，空气突然安静，只剩薯片袋还在轻轻反光。',
    quote: '嗯……这关分数挺高啊，一会儿来聊聊周报。',
  }),
});

/**
 * Create a fresh game state object.
 */
export function createGameState(options = {}) {
  const durationMs = Number.isFinite(options.durationMs) && options.durationMs > 0
    ? options.durationMs
    : ROUND_DURATION_MS;

  return {
    phase: 'ready', // 'ready' | 'playing' | 'ended'
    durationMs,
    elapsedMs: 0,
    remainingMs: durationMs,
    bossProgress: 0, // 0..1
    dangerLevel: 0, // 0..3
    drawerOpen: false,
    tasks: {
      gameWindow: false,
      snacks: false,
      phone: false,
      workDoc: false,
    },
    completionOrder: [],
    endingId: null,
    lastFootstepMark: -1,
    lastAlertLevel: 0,
  };
}

/**
 * Reset existing or create new state back to ready.
 */
export function resetGame(state) {
  const fresh = createGameState({ durationMs: state?.durationMs ?? ROUND_DURATION_MS });
  if (state && typeof state === 'object') {
    Object.assign(state, fresh);
    return state;
  }
  return fresh;
}

/**
 * Transition game to active playing state.
 */
export function startRound(state) {
  resetGame(state);
  state.phase = 'playing';
  state.lastFootstepMark = 0;
  return state;
}

export function getCompletedCount(state) {
  let count = 0;
  for (const id of TASK_IDS) {
    if (state.tasks[id]) count += 1;
  }
  return count;
}

export function getUnfinishedTasks(state) {
  return TASK_IDS.filter((id) => !state.tasks[id]);
}

export function isAllTasksDone(state) {
  return getCompletedCount(state) === TASK_IDS.length;
}

/**
 * Classify ending deterministically from current state.
 * - All 4 done & remainingMs >= 5000 (or >= 42% of durationMs): 完美摸鱼王
 * - All 4 done & remainingMs >= 2000 (or >= 16.5% of durationMs): 工位伪装大师
 * - All 4 done & remainingMs > 0: 差点被抓
 * - Otherwise (not all done / timed out): 老板已经看见了
 */
export function classifyEnding(state) {
  if (!isAllTasksDone(state) || state.remainingMs <= 0) {
    return ENDINGS.caught;
  }
  const ratio = state.remainingMs / state.durationMs;
  if (ratio >= 5000 / 12000) {
    return ENDINGS.perfect;
  }
  if (ratio >= 2000 / 12000) {
    return ENDINGS.master;
  }
  return ENDINGS.narrow;
}

/**
 * Compute a 0..100 disguise score.
 */
export function computeDisguiseScore(state) {
  const doneCount = getCompletedCount(state);
  const taskPoints = doneCount * 18; // max 72
  if (doneCount < TASK_IDS.length || state.remainingMs <= 0) {
    return Math.min(68, taskPoints);
  }
  const timeBonus = Math.round((state.remainingMs / state.durationMs) * 28);
  return Math.max(72, Math.min(100, taskPoints + timeBonus));
}

/**
 * Open or toggle the desk drawer.
 */
export function openDrawer(state) {
  if (state.phase !== 'playing') return { changed: false };
  if (state.tasks.snacks) return { changed: false };
  if (!state.drawerOpen) {
    state.drawerOpen = true;
    return { changed: true, drawerOpen: true };
  }
  return { changed: false, drawerOpen: true };
}

/**
 * Stash snacks into the drawer and slam it shut.
 */
export function stashSnacks(state) {
  if (state.phase !== 'playing') return { completed: false, ended: false };
  if (state.tasks.snacks) return { completed: false, ended: false };
  state.drawerOpen = false;
  return completeTask(state, 'snacks');
}

/**
 * Mark one of the 4 core interactions as completed.
 * Automatically ends the round in victory when all 4 tasks are done.
 */
export function completeTask(state, taskId) {
  if (state.phase !== 'playing') {
    return { completed: false, ended: false, ending: null };
  }
  if (!TASK_IDS.includes(taskId)) {
    throw new Error(`Unknown taskId: ${taskId}`);
  }
  if (state.tasks[taskId]) {
    return { completed: false, ended: false, ending: null };
  }

  state.tasks[taskId] = true;
  state.completionOrder.push(taskId);
  if (taskId === 'snacks') {
    state.drawerOpen = false;
  }

  if (isAllTasksDone(state)) {
    state.phase = 'ended';
    const ending = classifyEnding(state);
    state.endingId = ending.id;
    return { completed: true, ended: true, ending };
  }

  return { completed: true, ended: false, ending: null };
}

/**
 * Advance the game timer by deltaMs.
 * Returns event flags so the UI/audio layer can trigger footsteps, alerts, and timeout.
 */
export function tickGame(state, deltaMs) {
  if (state.phase !== 'playing') {
    return { footstep: false, alertLevel: 0, timedOut: false, ending: null };
  }

  const safeDelta = Math.max(0, Number(deltaMs) || 0);
  state.elapsedMs = Math.min(state.durationMs, state.elapsedMs + safeDelta);
  state.remainingMs = Math.max(0, state.durationMs - state.elapsedMs);
  state.bossProgress = Math.min(1, state.elapsedMs / state.durationMs);

  // Compute danger level 0..3 as boss gets closer
  let nextDanger = 0;
  if (state.bossProgress >= 0.8) {
    nextDanger = 3;
  } else if (state.bossProgress >= 0.55) {
    nextDanger = 2;
  } else if (state.bossProgress >= 0.25) {
    nextDanger = 1;
  }
  state.dangerLevel = nextDanger;

  let alertLevel = 0;
  if (nextDanger > state.lastAlertLevel) {
    state.lastAlertLevel = nextDanger;
    alertLevel = nextDanger;
  }

  // Footstep cadence accelerates as boss approaches
  const stepInterval = state.bossProgress >= 0.75
    ? 360
    : state.bossProgress >= 0.45
      ? 520
      : 760;
  const currentStepBucket = Math.floor(state.elapsedMs / stepInterval);
  let footstep = false;
  if (currentStepBucket > state.lastFootstepMark && state.remainingMs > 0) {
    state.lastFootstepMark = currentStepBucket;
    footstep = true;
  }

  if (state.remainingMs <= 0) {
    state.phase = 'ended';
    const ending = classifyEnding(state);
    state.endingId = ending.id;
    return { footstep: false, alertLevel, timedOut: true, ending };
  }

  return { footstep, alertLevel, timedOut: false, ending: null };
}

/**
 * Build structured summary object for UI and Canvas card rendering.
 */
export function buildResultSummary(state) {
  const ending = state.endingId ? ENDINGS[state.endingId] : classifyEnding(state);
  const doneCount = getCompletedCount(state);
  const score = computeDisguiseScore(state);
  const remainingSec = (state.remainingMs / 1000).toFixed(1);
  const usedSec = (state.elapsedMs / 1000).toFixed(1);
  const unfinished = getUnfinishedTasks(state);
  const exposedList = unfinished.map((id) => TASK_EXPOSED_NAMES[id]);

  return {
    ending,
    doneCount,
    totalTasks: TASK_IDS.length,
    score,
    remainingMs: state.remainingMs,
    elapsedMs: state.elapsedMs,
    remainingSec,
    usedSec,
    tasks: { ...state.tasks },
    unfinished,
    exposedList,
  };
}

/**
 * Format a clean, lighthearted shareable result text.
 */
export function formatShareText(state) {
  const summary = buildResultSummary(state);
  const statusLine = summary.ending.id === 'caught'
    ? `完成 ${summary.doneCount}/4 项伪装，暴露项：${summary.exposedList.join('、')}`
    : `用时 ${summary.usedSec} 秒完成 4/4 项工位伪装，还剩 ${summary.remainingSec} 秒！`;

  return [
    `【老板来了】我打出了「${summary.ending.title}」（${summary.ending.stamp}）`,
    `${statusLine}｜伪装评分 ${summary.score}/100`,
    `「${summary.ending.quote}」`,
  ].join('\n');
}

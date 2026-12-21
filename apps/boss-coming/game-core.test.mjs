import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ENDINGS,
  ROUND_DURATION_MS,
  TASK_IDS,
  buildResultSummary,
  classifyEnding,
  completeTask,
  computeDisguiseScore,
  createGameState,
  formatShareText,
  getCompletedCount,
  openDrawer,
  resetGame,
  startRound,
  stashSnacks,
  tickGame,
} from './game-core.mjs';

test('初始状态与开始/重置回合正确初始化所有字段', () => {
  const state = createGameState();
  assert.equal(state.phase, 'ready');
  assert.equal(state.durationMs, ROUND_DURATION_MS);
  assert.equal(state.remainingMs, ROUND_DURATION_MS);
  assert.equal(state.bossProgress, 0);
  assert.equal(state.dangerLevel, 0);
  assert.equal(getCompletedCount(state), 0);

  startRound(state);
  assert.equal(state.phase, 'playing');
  completeTask(state, 'phone');
  tickGame(state, 3500);
  assert.equal(state.tasks.phone, true);
  assert.ok(state.elapsedMs > 0);

  resetGame(state);
  assert.equal(state.phase, 'ready');
  assert.equal(state.elapsedMs, 0);
  assert.equal(state.remainingMs, ROUND_DURATION_MS);
  assert.equal(state.tasks.phone, false);
  assert.equal(state.drawerOpen, false);
  assert.equal(state.endingId, null);
});

test('四项核心交互可按任意顺序完成，重复触发幂等且非法任务抛错', () => {
  const state = createGameState();
  startRound(state);

  assert.throws(() => completeTask(state, 'invalidTask'), /Unknown taskId/);

  // 1. 手机扣桌
  const r1 = completeTask(state, 'phone');
  assert.equal(r1.completed, true);
  assert.equal(r1.ended, false);
  assert.equal(completeTask(state, 'phone').completed, false);

  // 2. 打开抽屉并藏好零食
  const d1 = openDrawer(state);
  assert.equal(d1.changed, true);
  assert.equal(state.drawerOpen, true);
  const r2 = stashSnacks(state);
  assert.equal(r2.completed, true);
  assert.equal(state.drawerOpen, false);
  assert.equal(state.tasks.snacks, true);

  // 3. 打开工作表
  const r3 = completeTask(state, 'workDoc');
  assert.equal(r3.completed, true);
  assert.equal(r3.ended, false);

  // 4. 拖走小游戏 -> 自动结算胜利
  tickGame(state, 3000);
  const r4 = completeTask(state, 'gameWindow');
  assert.equal(r4.completed, true);
  assert.equal(r4.ended, true);
  assert.equal(state.phase, 'ended');
  assert.deepEqual(state.completionOrder, ['phone', 'snacks', 'workDoc', 'gameWindow']);
  assert.equal(r4.ending.title, '完美摸鱼王');
});

test('计时器推进、老板接近进度、危险等级升级与脚步声触发', () => {
  const state = createGameState({ durationMs: 12000 });
  startRound(state);

  let footstepCount = 0;
  const alerts = [];

  for (let i = 0; i < 20; i += 1) {
    const ev = tickGame(state, 500);
    if (ev.footstep) footstepCount += 1;
    if (ev.alertLevel > 0) alerts.push(ev.alertLevel);
    assert.equal(ev.timedOut, false);
  }

  assert.equal(state.elapsedMs, 10000);
  assert.equal(state.remainingMs, 2000);
  assert.ok(Math.abs(state.bossProgress - 10000 / 12000) < 1e-6);
  assert.equal(state.dangerLevel, 3);
  assert.deepEqual(alerts, [1, 2, 3]);
  assert.ok(footstepCount >= 8, `expected escalating footsteps, got ${footstepCount}`);

  // 再推进 2000ms 触发超时失败
  const timeoutEv = tickGame(state, 2000);
  assert.equal(timeoutEv.timedOut, true);
  assert.equal(state.phase, 'ended');
  assert.equal(timeoutEv.ending.title, '老板已经看见了');
});

test('四档结局判定精确覆盖：完美摸鱼王 / 工位伪装大师 / 差点被抓 / 老板已经看见了', () => {
  // 1. 完美摸鱼王 (>= 5.0s left in 12s round)
  const perfectState = createGameState({ durationMs: 12000 });
  startRound(perfectState);
  tickGame(perfectState, 7000); // 5.0s remaining
  for (const id of TASK_IDS) completeTask(perfectState, id);
  assert.equal(classifyEnding(perfectState).title, '完美摸鱼王');
  assert.equal(perfectState.endingId, ENDINGS.perfect.id);
  assert.ok(computeDisguiseScore(perfectState) >= 83);

  // 2. 工位伪装大师 (2.0s <= remaining < 5.0s)
  const masterState = createGameState({ durationMs: 12000 });
  startRound(masterState);
  tickGame(masterState, 8500); // 3.5s remaining
  for (const id of TASK_IDS) completeTask(masterState, id);
  assert.equal(classifyEnding(masterState).title, '工位伪装大师');
  assert.equal(masterState.endingId, ENDINGS.master.id);

  // 3. 差点被抓 (0 < remaining < 2.0s)
  const narrowState = createGameState({ durationMs: 12000 });
  startRound(narrowState);
  tickGame(narrowState, 11200); // 0.8s remaining
  for (const id of TASK_IDS) completeTask(narrowState, id);
  assert.equal(classifyEnding(narrowState).title, '差点被抓');
  assert.equal(narrowState.endingId, ENDINGS.narrow.id);

  // 4. 老板已经看见了 (timed out with unfinished tasks)
  const caughtState = createGameState({ durationMs: 12000 });
  startRound(caughtState);
  completeTask(caughtState, 'phone');
  completeTask(caughtState, 'workDoc');
  tickGame(caughtState, 12500);
  assert.equal(classifyEnding(caughtState).title, '老板已经看见了');
  assert.equal(caughtState.endingId, ENDINGS.caught.id);

  const summary = buildResultSummary(caughtState);
  assert.equal(summary.doneCount, 2);
  assert.deepEqual(summary.unfinished, ['gameWindow', 'snacks']);
  assert.ok(computeDisguiseScore(caughtState) <= 68);
});

test('可分享战绩文案包含结局称号、得分和状态摘要', () => {
  const winState = createGameState({ durationMs: 12000 });
  startRound(winState);
  tickGame(winState, 4200);
  for (const id of TASK_IDS) completeTask(winState, id);
  const winText = formatShareText(winState);
  assert.match(winText, /完美摸鱼王/);
  assert.match(winText, /4\/4/);
  assert.match(winText, /伪装评分/);

  const loseState = createGameState({ durationMs: 12000 });
  startRound(loseState);
  completeTask(loseState, 'phone');
  tickGame(loseState, 12000);
  const loseText = formatShareText(loseState);
  assert.match(loseText, /老板已经看见了/);
  assert.match(loseText, /暴露项/);
});

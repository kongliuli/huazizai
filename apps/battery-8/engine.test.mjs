import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENDINGS,
  INITIAL_BATTERY,
  STAGES,
  applyChoice,
  buildShareSummary,
  createInitialState,
  getCurrentStage,
  getPowerZone,
} from './engine.js';

function playSequence(choiceIds) {
  let state = createInitialState();
  for (const id of choiceIds) {
    if (state.status !== 'playing') break;
    state = applyChoice(state, id);
  }
  return state;
}

test('initial state opens directly at 8% battery on stage 1', () => {
  const state = createInitialState();
  assert.equal(state.battery, INITIAL_BATTERY);
  assert.equal(state.battery, 8);
  assert.equal(state.mah, 360);
  assert.equal(state.step, 0);
  assert.equal(state.status, 'playing');
  assert.equal(getPowerZone(state.battery), 'warn');
  assert.equal(getCurrentStage(state)?.id, STAGES[0].id);
});

test('all required commuter choice themes exist across stages', () => {
  const tags = new Set(STAGES.flatMap((s) => s.choices.map((c) => c.actionTag)));
  for (const required of ['回消息', '刷短视频', '打开导航', '接电话', '开热点', '继续睡觉']) {
    assert.ok(tags.has(required), `Expected action tag "${required}" to be present`);
  }
});

test('ending reachability: 电量管理大师 (master)', () => {
  const state = playSequence([
    's1-lpm',   // -0% (LPM on) -> 8%
    's2-qr',    // -1% -> 7%
    's3-sleep', // -0% -> 7%
    's4-warm',  // -0% (with LPM) -> 7%
    's5-blind', // -0% (with LPM) -> 7%
    's6-scan',  // -1% -> 6%
  ]);
  assert.equal(state.status, 'ended');
  assert.equal(state.battery, 6);
  assert.equal(state.lowPowerMode, true);
  assert.equal(state.endingId, 'master');
  assert.equal(ENDINGS[state.endingId].title, '电量管理大师');
});

test('ending reachability: 还剩 1% 也能活 (clutch_1)', () => {
  const state = playSequence([
    's1-reply', // -1% -> 7%
    's2-qr',    // -1% -> 6%
    's3-reply', // -1% -> 5%
    's4-call',  // -2% -> 3%
    's5-blind', // -1% -> 2%
    's6-scan',  // -1% -> 1%
  ]);
  assert.equal(state.status, 'ended');
  assert.equal(state.battery, 1);
  assert.equal(getPowerZone(state.battery), 'critical');
  assert.equal(state.endingId, 'clutch_1');
  assert.equal(ENDINGS[state.endingId].title, '还剩 1% 也能活');
});

test('ending reachability: 你把电用在了最奇怪的地方 (weird_usage)', () => {
  const state = playSequence([
    's1-lpm',     // -0% (LPM on) -> 8%, weird 0
    's2-hotspot', // -2% -> 6%, weird 2
    's3-sleep',   // -0% -> 6%, weird 2
    's4-cat',     // -2% -> 4%, weird 4
    's5-blind',   // -0% (with LPM) -> 4%, weird 4
    's6-scan',    // -1% -> 3%, weird 4
  ]);
  assert.equal(state.status, 'ended');
  assert.equal(state.battery, 3);
  assert.ok(state.weirdScore >= 3);
  assert.equal(state.endingId, 'weird_usage');
  assert.equal(ENDINGS[state.endingId].title, '你把电用在了最奇怪的地方');
});

test('ending reachability: 手机比你先撑不住 (blackout) triggers immediately at 0%', () => {
  const state = playSequence([
    's1-video',   // -2% -> 6%
    's2-hotspot', // -2% -> 4%
    's3-call',    // -2% -> 2%
    's4-cat',     // -2% -> 0% -> immediate blackout!
    's5-nav',     // ignored because already ended
  ]);
  assert.equal(state.status, 'ended');
  assert.equal(state.battery, 0);
  assert.equal(state.history.length, 4);
  assert.equal(getPowerZone(state.battery), 'dead');
  assert.equal(state.endingId, 'blackout');
  assert.equal(ENDINGS[state.endingId].title, '手机比你先撑不住');
});

test('ending reachability: 红格冲线幸存者 (red_zone_survivor) at 2%-3% normal play', () => {
  const state = playSequence([
    's1-reply', // -1% -> 7%
    's2-qr',    // -1% -> 6%
    's3-sleep', // -0% -> 6%
    's4-call',  // -2% -> 4%
    's5-blind', // -1% -> 3%
    's6-scan',  // -1% -> 2%
  ]);
  assert.equal(state.status, 'ended');
  assert.equal(state.battery, 2);
  assert.equal(state.endingId, 'red_zone_survivor');
  assert.equal(ENDINGS[state.endingId].title, '红格冲线幸存者');
});

test('buildShareSummary includes title, remaining battery, and route log', () => {
  const state = playSequence([
    's1-reply',
    's2-qr',
    's3-reply',
    's4-call',
    's5-blind',
    's6-scan',
  ]);
  const summary = buildShareSummary(state);
  assert.match(summary, /还剩 1% 也能活/);
  assert.match(summary, /1%（45 mAh）/);
  assert.match(summary, /23:18/);
});

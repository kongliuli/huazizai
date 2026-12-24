import test from 'node:test';
import assert from 'node:assert/strict';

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

test('createTimerState and startTimer initialize and count down accurately', () => {
  const initial = createTimerState(20000);
  assert.equal(initial.durationMs, 20000);
  assert.equal(initial.remainingMs, 20000);
  assert.equal(initial.running, false);
  assert.equal(initial.paused, false);
  assert.equal(getRemainingMs(initial, 5000), 20000);

  const running = startTimer(initial, 1000);
  assert.equal(running.running, true);
  assert.equal(running.paused, false);
  assert.equal(getRemainingMs(running, 1000), 20000);
  assert.equal(getRemainingMs(running, 4250), 16750);

  // Monotonic jitter (rAF timestamp slightly earlier than performance.now) must not add time
  assert.equal(getRemainingMs(running, 995), 20000);

  // Zero-clamp boundary at and past expiry
  assert.equal(getRemainingMs(running, 21000), 0);
  assert.equal(getRemainingMs(running, 45000), 0);
});

test('pauseTimer and resumeTimer preserve remaining time across single and repeated modal cycles', () => {
  let state = startTimer(createTimerState(20000), 1000);

  // Open history modal after 5.5s -> 14.5s remaining
  state = pauseTimer(state, 6500);
  assert.equal(state.running, false);
  assert.equal(state.paused, true);
  assert.equal(state.remainingMs, 14500);

  // Even if 30 seconds pass while modal is open, remaining time stays frozen at 14.5s
  assert.equal(getRemainingMs(state, 36500), 14500);

  // Calling pauseTimer again while paused is a safe no-op
  const pausedAgain = pauseTimer(state, 40000);
  assert.deepEqual(pausedAgain, state);

  // Close modal at t=36500 -> resumes with 14.5s remaining
  state = resumeTimer(state, 36500);
  assert.equal(state.running, true);
  assert.equal(state.paused, false);
  assert.equal(getRemainingMs(state, 36500), 14500);
  assert.equal(getRemainingMs(state, 41500), 9500);

  // Second modal pause/resume cycle
  state = pauseTimer(state, 41500);
  assert.equal(state.remainingMs, 9500);
  assert.equal(getRemainingMs(state, 99999), 9500);

  state = resumeTimer(state, 100000);
  assert.equal(getRemainingMs(state, 105000), 4500);
  assert.equal(getRemainingMs(state, 109500), 0);
  assert.equal(getRemainingMs(state, 115000), 0);
});

test('pauseTimer on idle state and resumeTimer on non-paused or expired state behave safely', () => {
  const idle = createTimerState(20000);
  const pausedIdle = pauseTimer(idle, 5000);
  assert.equal(pausedIdle.running, false);
  assert.equal(pausedIdle.paused, false);
  assert.equal(pausedIdle.remainingMs, 20000);

  const resumedIdle = resumeTimer(idle, 6000);
  assert.equal(resumedIdle.running, false);
  assert.equal(resumedIdle.paused, false);

  // Pausing exactly at/after expiry leaves 0ms and resuming does not restart
  const running = startTimer(idle, 1000);
  const expiredPaused = pauseTimer(running, 25000);
  assert.equal(expiredPaused.remainingMs, 0);
  assert.equal(expiredPaused.paused, true);

  const resumedExpired = resumeTimer(expiredPaused, 30000);
  assert.equal(resumedExpired.running, false);
  assert.equal(resumedExpired.paused, false);
  assert.equal(resumedExpired.remainingMs, 0);
});

test('resetTimer clears paused/running state back to full round duration', () => {
  let state = startTimer(createTimerState(20000), 1000);
  state = pauseTimer(state, 12000);
  assert.equal(state.remainingMs, 9000);
  assert.equal(state.paused, true);

  const reset = resetTimer(20000);
  assert.equal(reset.durationMs, 20000);
  assert.equal(reset.remainingMs, 20000);
  assert.equal(reset.running, false);
  assert.equal(reset.paused, false);
  assert.equal(reset.startedAtMs, null);
});

test('shouldResultPanelHandleKey enforces history dialog Escape/Tab precedence across all states', () => {
  // Playing / ready / climax (resultHidden = true)
  assert.equal(shouldResultPanelHandleKey({ historyOpen: false, resultHidden: true }), false);
  assert.equal(shouldResultPanelHandleKey({ historyOpen: true, resultHidden: true }), false);

  // Result panel visible underneath open history dialog -> history dialog owns Escape/Tab
  assert.equal(shouldResultPanelHandleKey({ historyOpen: true, resultHidden: false }), false);

  // Result panel visible and history dialog closed -> result panel handles Escape/Tab
  assert.equal(shouldResultPanelHandleKey({ historyOpen: false, resultHidden: false }), true);
});

test('getHistoryCloseFocusTarget restores focus to invoking trigger or result primary action', () => {
  // Ready, playing, or climax (result panel hidden) -> restore focus to #btn-history
  assert.equal(getHistoryCloseFocusTarget({ resultHidden: true }), 'btn-history');

  // Result panel became visible while history dialog was open -> focus #btn-download-png
  assert.equal(getHistoryCloseFocusTarget({ resultHidden: false }), 'btn-download-png');
});

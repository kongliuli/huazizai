/**
 * Pure round-timer state and modal routing helpers for 《今天发疯额度》 (Madness Quota).
 * Zero-dependency ES module designed for deterministic unit testing and offline execution.
 */

function normalizeDuration(durationMs) {
  const value = Number(durationMs);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return value;
}

function normalizeTime(nowMs) {
  const value = Number(nowMs);
  return Number.isFinite(value) ? value : 0;
}

/**
 * Create a fresh, idle timer state for a round.
 * @param {number} durationMs
 */
export function createTimerState(durationMs) {
  const normalized = normalizeDuration(durationMs);
  return {
    durationMs: normalized,
    remainingMs: normalized,
    startedAtMs: null,
    running: false,
    paused: false,
  };
}

/**
 * Start a timer from its current remaining duration at `nowMs`.
 * @param {ReturnType<typeof createTimerState>} state
 * @param {number} nowMs
 */
export function startTimer(state, nowMs) {
  const remaining = Math.max(0, Number(state?.remainingMs) || 0);
  const durationMs = normalizeDuration(state?.durationMs ?? remaining);
  if (remaining <= 0) {
    return {
      durationMs,
      remainingMs: 0,
      startedAtMs: null,
      running: false,
      paused: false,
    };
  }
  return {
    durationMs,
    remainingMs: remaining,
    startedAtMs: normalizeTime(nowMs),
    running: true,
    paused: false,
  };
}

/**
 * Compute remaining milliseconds at `nowMs`, clamped to [0, durationMs].
 * @param {ReturnType<typeof createTimerState>} state
 * @param {number} nowMs
 */
export function getRemainingMs(state, nowMs) {
  if (!state) return 0;
  const baseRemaining = Math.max(0, Number(state.remainingMs) || 0);
  if (!state.running || state.paused || state.startedAtMs === null) {
    return baseRemaining;
  }
  const elapsed = Math.max(0, normalizeTime(nowMs) - normalizeTime(state.startedAtMs));
  return Math.max(0, baseRemaining - elapsed);
}

/**
 * Pause an active running timer at `nowMs`, preserving exact remaining time.
 * No-op if the timer is already paused or not running.
 * @param {ReturnType<typeof createTimerState>} state
 * @param {number} nowMs
 */
export function pauseTimer(state, nowMs) {
  if (!state) return createTimerState(0);
  if (!state.running || state.paused) {
    return { ...state };
  }
  const remainingMs = getRemainingMs(state, nowMs);
  return {
    ...state,
    remainingMs,
    startedAtMs: null,
    running: false,
    paused: true,
  };
}

/**
 * Resume a paused timer at `nowMs`.
 * No-op if the timer is not paused.
 * @param {ReturnType<typeof createTimerState>} state
 * @param {number} nowMs
 */
export function resumeTimer(state, nowMs) {
  if (!state) return createTimerState(0);
  if (!state.paused) {
    return { ...state };
  }
  const remainingMs = Math.max(0, Number(state.remainingMs) || 0);
  if (remainingMs <= 0) {
    return {
      ...state,
      remainingMs: 0,
      startedAtMs: null,
      running: false,
      paused: false,
    };
  }
  return {
    ...state,
    remainingMs,
    startedAtMs: normalizeTime(nowMs),
    running: true,
    paused: false,
  };
}

/**
 * Reset timer back to a fresh idle state with `durationMs`.
 * @param {number} durationMs
 */
export function resetTimer(durationMs) {
  return createTimerState(durationMs);
}

/**
 * Determine whether `#result-panel` should handle document-level keyboard shortcuts
 * (`Escape` reset and `Tab` focus trap). When `#history-dialog` is open, it owns
 * top-layer keyboard interaction and `#result-panel` must stand down.
 * @param {{ historyOpen: boolean, resultHidden: boolean }} params
 */
export function shouldResultPanelHandleKey({ historyOpen, resultHidden }) {
  return !historyOpen && !resultHidden;
}

/**
 * Determine which element ID should receive focus when `#history-dialog` closes.
 * If `#result-panel` is visible underneath, focus moves to `#btn-download-png`;
 * otherwise focus returns to the invoking `#btn-history` button.
 * @param {{ resultHidden: boolean }} params
 * @returns {'btn-download-png' | 'btn-history'}
 */
export function getHistoryCloseFocusTarget({ resultHidden }) {
  return resultHidden ? 'btn-history' : 'btn-download-png';
}

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ROUND_DURATION_MS,
  STORAGE_KEY,
  applyGesture,
  buildRoundSummary,
  classifyEnding,
  computeQuotaFromEnergy,
  createRoundState,
  formatShareText,
  getDominantStyle,
  getGestureBreakdown,
  getMadnessTier,
  safeLoadHistory,
  safeSaveHistory,
} from './logic.mjs';

test('initial state starts at zero with 20s round duration', () => {
  assert.equal(ROUND_DURATION_MS, 20000);
  const s = createRoundState();
  assert.equal(s.quota, 0);
  assert.equal(s.totalEnergy, 0);
  assert.equal(s.totalActions, 0);
  assert.deepEqual(s.counts, { tap: 0, charge: 0, drag: 0, swipe: 0 });
  assert.equal(getMadnessTier(0).label, '情绪微澜');
});

test('applyGesture accumulates all 4 gestures, tap combos, and quota cleanly', () => {
  let s = createRoundState();

  // Rapid taps within combo window
  let r1 = applyGesture(s, 'tap', 1, 1000);
  let r2 = applyGesture(r1.state, 'tap', 1, 1200);
  let r3 = applyGesture(r2.state, 'tap', 1, 1400);
  assert.equal(r1.combo, 1);
  assert.equal(r2.combo, 2);
  assert.equal(r3.combo, 3);
  assert.ok(r3.energyGain > r1.energyGain, 'combo taps should grant higher energy');
  assert.match(r3.feedbackText, /连点 x3/);

  // Long-press charge resets tap combo and adds high energy
  let r4 = applyGesture(r3.state, 'charge', 1.5, 2000);
  assert.equal(r4.combo, 0);
  assert.equal(r4.state.counts.charge, 1);
  assert.ok(r4.energyGain >= 20);

  // Drag & swipe
  let r5 = applyGesture(r4.state, 'drag', 1.2, 2600);
  let r6 = applyGesture(r5.state, 'swipe', 1.4, 3000);
  assert.equal(r6.state.counts.drag, 1);
  assert.equal(r6.state.counts.swipe, 1);
  assert.equal(r6.state.totalActions, 6);
  assert.equal(r6.state.maxCombo, 3);
  assert.ok(r6.state.quota > 0);
  assert.equal(r6.state.quota, computeQuotaFromEnergy(r6.state.totalEnergy));

  // Unknown gesture throws
  assert.throws(() => applyGesture(r6.state, 'invalid'), RangeError);
});

test('classifyEnding deterministically returns all core endings', () => {
  // 1. 安静地发疯 (low energy / minimal actions)
  let quiet = createRoundState();
  quiet = applyGesture(quiet, 'tap', 1, 100).state;
  assert.equal(classifyEnding(quiet).title, '安静地发疯');

  // 2. 表面平静，内心起飞 (charge dominant, moderate-high quota)
  let calm = createRoundState();
  for (let i = 0; i < 4; i += 1) {
    calm = applyGesture(calm, 'charge', 1.1, i * 1000).state;
  }
  calm = applyGesture(calm, 'tap', 1, 5000).state;
  assert.equal(classifyEnding(calm).title, '表面平静，内心起飞');

  // 3. 精神状态反复横跳 (drag dominant, moderate-high quota)
  let zigzag = createRoundState();
  for (let i = 0; i < 8; i += 1) {
    zigzag = applyGesture(zigzag, 'drag', 1.1, i * 500).state;
  }
  assert.equal(classifyEnding(zigzag).title, '精神状态反复横跳');

  // 4. 已经在发疯路上 (fast swipe + rapid tap kinetic release)
  let onTheWay = createRoundState();
  for (let i = 0; i < 8; i += 1) {
    onTheWay = applyGesture(onTheWay, 'tap', 1, i * 200).state;
  }
  for (let i = 0; i < 4; i += 1) {
    onTheWay = applyGesture(onTheWay, 'swipe', 1.2, 2000 + i * 300).state;
  }
  assert.equal(classifyEnding(onTheWay).title, '已经在发疯路上');

  // 5. 建议今天早点下班 (overloaded quota >= 95 or >= 82 across >= 3 gestures)
  let leaveEarly = createRoundState();
  for (let i = 0; i < 6; i += 1) {
    leaveEarly = applyGesture(leaveEarly, 'charge', 1.4, i * 1000).state;
  }
  leaveEarly = applyGesture(leaveEarly, 'drag', 1.3, 7000).state;
  leaveEarly = applyGesture(leaveEarly, 'swipe', 1.5, 8000).state;
  assert.ok(leaveEarly.quota >= 95);
  assert.equal(classifyEnding(leaveEarly).title, '建议今天早点下班');
  assert.equal(getMadnessTier(leaveEarly.quota).level >= 3, true);
});

test('getGestureBreakdown, getDominantStyle, and formatShareText produce consistent summaries', () => {
  let s = createRoundState();
  s = applyGesture(s, 'tap', 1, 100).state;
  s = applyGesture(s, 'swipe', 1.5, 500).state;
  s = applyGesture(s, 'swipe', 1.5, 900).state;
  s = applyGesture(s, 'swipe', 1.5, 1300).state;

  const breakdown = getGestureBreakdown(s);
  assert.equal(breakdown.length, 4);
  assert.equal(breakdown.find((b) => b.type === 'swipe').count, 3);
  assert.equal(getDominantStyle(s).badge, '疾风划破手');

  const summary = buildRoundSummary(s, '2026-12-20');
  const shareText = formatShareText(summary);
  assert.match(shareText, /【今天发疯额度】2026-12-20/);
  assert.match(shareText, /疾风划破手/);
  assert.match(shareText, /快滑3次/);
});

test('safeLoadHistory and safeSaveHistory handle corrupt JSON and QuotaExceededError safely', () => {
  const map = new Map();
  const mockStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };

  // Corrupt JSON returns empty array without throwing
  map.set(STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(safeLoadHistory(mockStorage), []);

  // Normal save & load
  let s = createRoundState();
  s = applyGesture(s, 'charge', 1.5, 100).state;
  s = applyGesture(s, 'charge', 1.5, 1000).state;
  s = applyGesture(s, 'charge', 1.5, 2000).state;
  const summary = buildRoundSummary(s, '2026-12-20');
  const res = safeSaveHistory(mockStorage, summary);
  assert.equal(res.ok, true);
  assert.equal(safeLoadHistory(mockStorage).length, 1);
  assert.equal(safeLoadHistory(mockStorage)[0].title, summary.ending.title);

  // QuotaExceededError never throws
  const failingStorage = {
    getItem: () => '[]',
    setItem: () => {
      const err = new Error('Storage full');
      err.name = 'QuotaExceededError';
      throw err;
    },
  };
  const failRes = safeSaveHistory(failingStorage, summary);
  assert.equal(failRes.ok, false);
  assert.equal(failRes.error, 'QuotaExceededError');
});

test('safeLoadHistory and safeSaveHistory handle null/unavailable storage in memory-only mode', () => {
  assert.deepEqual(safeLoadHistory(null, STORAGE_KEY), []);
  assert.deepEqual(safeLoadHistory(undefined, STORAGE_KEY), []);

  let s = createRoundState();
  s = applyGesture(s, 'tap', 1, 100).state;
  const summary = buildRoundSummary(s, '2026-12-20');

  const res = safeSaveHistory(null, summary, STORAGE_KEY);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'unavailable');
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].title, summary.ending.title);
  assert.equal(res.items[0].quota, summary.quota);
});

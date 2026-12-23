import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FEELS,
  GESTURES,
  PEEL_PACING,
  SHARD_WORLD,
  SQUISHY_PRESETS,
  STORAGE_KEY,
  TEMPERATURES,
  TRAYS,
  applyShellImpact,
  buildCorruptExportText,
  computeEffectivePhysics,
  createCompletionState,
  createDefaultDiy,
  createDefaultState,
  deriveShellState,
  getActiveVisualConfig,
  getPresetById,
  getShardSupportY,
  isPresetDefaultConfig,
  loadStateFromStorage,
  resetCompletionState,
  resetCorruptStorageKey,
  sanitizeDiyConfig,
  saveStateToStorage,
  stepCompletionSequence,
  stepShardPhysics,
  triggerCompletionSequence,
} from './core.js';

function makeMockStorage(initial = {}, { throwOnGet = false, throwOnSet = false } = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem(k) {
      if (throwOnGet) {
        const err = new Error('The operation is insecure.');
        err.name = 'SecurityError';
        throw err;
      }
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      if (throwOnSet) {
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      }
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test('catalogs contain all required presets, gestures, feels, temperatures, and trays', () => {
  assert.equal(SQUISHY_PRESETS.length, 6);
  assert.deepEqual(GESTURES.map((g) => g.id), ['poke', 'pinch', 'press', 'peel']);
  assert.deepEqual(FEELS.map((f) => f.id), ['bouncy', 'creamy', 'watery']);
  assert.deepEqual(TEMPERATURES.map((t) => t.celsius), [-4, 22, 36]);
  assert.deepEqual(TRAYS.map((t) => t.id), ['ceramic', 'walnut', 'silicone']);
});

test('temperature and wax layers modulate effective physics', () => {
  const cold = computeEffectivePhysics('bouncy', 'cold', 1);
  const room = computeEffectivePhysics('bouncy', 'room', 2);
  const warm = computeEffectivePhysics('bouncy', 'warm', 3);

  assert.ok(cold.brittleness > room.brittleness);
  assert.ok(room.brittleness > warm.brittleness);
  assert.ok(cold.stiffness > room.stiffness);
  assert.ok(room.stiffness > warm.stiffness);
  assert.ok(warm.shellResistance > room.shellResistance);
});

test('4-state shell fracture progresses intact -> cracked -> shattered -> peeled at a gradual pace', () => {
  assert.equal(deriveShellState(100), 'intact');
  assert.equal(deriveShellState(70), 'cracked');
  assert.equal(deriveShellState(30), 'shattered');
  assert.equal(deriveShellState(0), 'peeled');

  let integrity = 100;
  let steps = 0;
  let completedOnce = false;
  const seen = new Set([deriveShellState(integrity)]);
  while (integrity > 0 && steps < 60) {
    const res = applyShellImpact({
      integrity,
      gestureId: steps < 8 ? 'press' : 'peel',
      tempId: 'room',
      waxLayers: 2,
      strength: 1.0,
    });
    assert.ok(res.damage <= PEEL_PACING.MAX_SINGLE_DAMAGE, `single hit damage ${res.damage} exceeded cap`);
    integrity = res.integrity;
    seen.add(res.nextState);
    if (res.justCompleted) completedOnce = true;
    steps += 1;
  }
  assert.equal(integrity, 0);
  assert.equal(completedOnce, true);
  assert.ok(steps >= 14, `expected gradual peeling (>=14 hits at room temp), got ${steps}`);
  assert.ok(seen.has('intact'));
  assert.ok(seen.has('cracked'));
  assert.ok(seen.has('shattered'));
  assert.ok(seen.has('peeled'));
});

test('peeling pacing enforces per-hit caps, drag limits, and micro-crack buildup before flaking', () => {
  // 早期轻按只产生微裂，不立刻大面积剥落
  let integrity = 100;
  for (let i = 0; i < 4; i++) {
    const res = applyShellImpact({
      integrity,
      gestureId: 'poke',
      tempId: 'room',
      waxLayers: 2,
      strength: 1.0,
    });
    assert.ok(res.damage <= PEEL_PACING.MAX_SINGLE_DAMAGE);
    if (res.integrity > PEEL_PACING.FLAKING_START_INTEGRITY) {
      assert.equal(res.spawnShards, 0, 'early intact pokes should build cracks before flaking');
    }
    integrity = res.integrity;
  }
  assert.ok(integrity >= 80, `4 gentle pokes should not strip shell, remaining=${integrity}`);

  // 连续拖动剥落伤害上限严格受控，不会一划全秃
  const dragRes = applyShellImpact({
    integrity: 90,
    gestureId: 'press',
    tempId: 'cold',
    waxLayers: 1,
    strength: 1.5,
    isDrag: true,
  });
  assert.ok(dragRes.damage <= PEEL_PACING.MAX_DRAG_DAMAGE);
});

test('shard physics grounds all shards on tray or table with zero floating or rim stalling', () => {
  const cases = [
    // 盘内碎块：应稳稳落在托盘表面 TRAY_SURFACE_Y + halfThickness
    {
      name: 'tray-shard',
      shard: {
        x: 0.4, y: 0.2, z: 0.3,
        vx: 0.4, vy: 1.2, vz: 0.2,
        rotX: 0.3, rotY: 1.1, rotZ: 0.8,
        rotVx: 4.2, rotVy: 3.1, rotVz: -3.5,
        halfThickness: 0.012,
        bounced: false,
        settled: false,
        surface: 'air',
      },
      expectedSurface: 'tray',
    },
    // 飞出盘外的碎块：必须继续受重力落到桌面 TABLE_SURFACE_Y + halfThickness，不得停在托盘高度悬空
    {
      name: 'table-shard',
      shard: {
        x: 1.4, y: 0.3, z: 0.2,
        vx: 2.6, vy: 1.4, vz: 0.4,
        rotX: 1.0, rotY: 0.4, rotZ: 1.2,
        rotVx: -5.0, rotVy: 2.0, rotVz: 4.0,
        halfThickness: 0.014,
        bounced: false,
        settled: false,
        surface: 'air',
      },
      expectedSurface: 'table',
    },
    // 正好落在盘沿上的碎块：必须滑入盘内或滑落桌面，不得悬停在盘沿
    {
      name: 'rim-shard',
      shard: {
        x: 2.06, y: -0.5, z: 0.0,
        vx: 0.0, vy: -0.5, vz: 0.0,
        rotX: 0.2, rotY: 0.0, rotZ: 0.5,
        rotVx: 1.0, rotVy: 1.0, rotVz: 1.0,
        halfThickness: 0.012,
        bounced: false,
        settled: false,
        surface: 'air',
      },
      expectedSurface: null, // tray 或 table 均可，绝不能是 rim
    },
  ];

  for (const c of cases) {
    // 同时验证 60fps 与低帧率 dt=0.045 均能稳定贴地静止
    for (const dt of [1 / 60, 0.045]) {
      const shard = { ...c.shard };
      for (let step = 0; step < 300; step++) {
        stepShardPhysics(shard, dt);
        if (shard.settled) break;
      }
      assert.equal(shard.settled, true, `${c.name} (dt=${dt}) should settle cleanly`);
      assert.notEqual(shard.surface, 'rim', `${c.name} (dt=${dt}) must not remain perched on rim`);
      if (c.expectedSurface) {
        assert.equal(shard.surface, c.expectedSurface, `${c.name} (dt=${dt}) expected surface ${c.expectedSurface}`);
      }
      const expectedY = getShardSupportY(shard.x, shard.z, shard.halfThickness);
      assert.ok(
        Math.abs(shard.y - expectedY) < 0.002,
        `${c.name} (dt=${dt}) floating: y=${shard.y}, expectedY=${expectedY}`,
      );
      // 落地后应平贴表面，而不是斜立悬空
      assert.ok(Math.abs(shard.rotX - Math.PI / 2) < 0.01, `${c.name} (dt=${dt}) should lie flat on surface`);
      assert.ok(Math.abs(shard.rotZ) < 0.01, `${c.name} (dt=${dt}) rotZ should flatten to 0`);
      if (shard.surface === 'table') {
        assert.ok(
          shard.y < SHARD_WORLD.TRAY_SURFACE_Y - 0.1,
          'table shard must drop below tray surface to tabletop',
        );
      }
    }
  }
});

test('full-shatter completion state machine runs launch -> fall -> impact -> rebound -> completed and keeps core squishable', () => {
  const comp = createCompletionState();
  assert.equal(comp.phase, 'idle');
  assert.equal(comp.canSquishCore, true);

  triggerCompletionSequence(comp, { reducedMotion: false });
  assert.equal(comp.phase, 'launch');
  assert.equal(comp.canSquishCore, false);

  const phasesSeen = new Set([comp.phase]);
  let maxOffsetY = 0;
  let minImpactScaleY = 1;
  let maxImpactScaleXZ = 1;
  let maxTrayShake = 0;
  let sawImpactEvent = false;
  let sawFinishedEvent = false;

  for (let i = 0; i < 200; i++) {
    const { events } = stepCompletionSequence(comp, 1 / 60);
    phasesSeen.add(comp.phase);
    maxOffsetY = Math.max(maxOffsetY, comp.offsetY);
    if (comp.phase === 'impact') {
      minImpactScaleY = Math.min(minImpactScaleY, comp.scaleY);
      maxImpactScaleXZ = Math.max(maxImpactScaleXZ, comp.scaleX);
      maxTrayShake = Math.max(maxTrayShake, comp.trayShake);
    }
    if (events.impacted) sawImpactEvent = true;
    if (events.finished) {
      sawFinishedEvent = true;
      break;
    }
  }

  assert.deepEqual(
    ['launch', 'fall', 'impact', 'rebound', 'completed'].every((p) => phasesSeen.has(p)),
    true,
    `missing phases: ${[...phasesSeen].join(',')}`,
  );
  assert.ok(maxOffsetY > 0.9, `expected upward launch height > 0.9, got ${maxOffsetY}`);
  assert.ok(minImpactScaleY < 0.7, `expected impact squash scaleY < 0.7, got ${minImpactScaleY}`);
  assert.ok(maxImpactScaleXZ > 1.15, `expected volume-conserving lateral bulge > 1.15, got ${maxImpactScaleXZ}`);
  assert.ok(maxTrayShake > 0.01, `expected tray shake feedback, got ${maxTrayShake}`);
  assert.equal(sawImpactEvent, true);
  assert.equal(sawFinishedEvent, true);

  // 结算完成后恢复自然形态，且允许继续在盘里捏内芯
  assert.equal(comp.phase, 'completed');
  assert.equal(comp.canSquishCore, true);
  assert.equal(comp.offsetY, 0);
  assert.equal(comp.scaleY, 1);
  assert.equal(comp.completedCount, 1);

  // 重置蜡壳时恢复 idle，可再次触发完整结算
  resetCompletionState(comp);
  assert.equal(comp.phase, 'idle');
  assert.equal(comp.canSquishCore, true);

  // prefers-reduced-motion 路径直接平滑完成并保持可继续捏内芯
  triggerCompletionSequence(comp, { reducedMotion: true });
  assert.equal(comp.phase, 'completed');
  assert.equal(comp.canSquishCore, true);
});

test('DIY config sanitization and active visual config derivation', () => {
  const clean = sanitizeDiyConfig({
    shape: 'peach',
    coreColorA: '#ffaaaa',
    coreColorB: 'not-a-hex',
    lavaFilling: true,
    lavaColor: '#ff5500',
    waxLayers: 9,
    waxColor: '#ffffff',
    iceTranslucent: true,
    toppings: 'gold-leaf',
  });
  assert.equal(clean.shape, 'peach');
  assert.equal(clean.coreColorA, '#ffaaaa');
  assert.match(clean.coreColorB, /^#[0-9a-fA-F]{6}$/);
  assert.equal(clean.waxLayers, 3);
  assert.equal(clean.iceTranslucent, true);
  assert.equal(clean.toppings, 'gold-leaf');

  const st = createDefaultState();
  st.useCustomDiy = true;
  st.diy = clean;
  const vis = getActiveVisualConfig(st);
  assert.ok(vis.name.startsWith('DIY · '));
  assert.equal(vis.waxLayers, 3);
});

test('3-state storage guard: SecurityError falls back to memory without locking as corrupt', () => {
  const storage = makeMockStorage({}, { throwOnGet: true });
  const { state, guard } = loadStateFromStorage(storage, STORAGE_KEY);
  assert.equal(guard.status, 'restricted');
  assert.equal(guard.locked, false);
  assert.equal(state.presetId, 'mochi');
});

test('3-state storage guard: corrupt JSON locks key, blocks overwrite, exports raw, and resets single key only', () => {
  const storage = makeMockStorage({
    [STORAGE_KEY]: '{broken-squishy-json',
    other_app_key: 'keep-me',
  });
  const { guard } = loadStateFromStorage(storage, STORAGE_KEY);
  assert.equal(guard.status, 'corrupt');
  assert.equal(guard.locked, true);
  assert.equal(guard.corruptRaw, '{broken-squishy-json');

  const writeAttempt = saveStateToStorage(storage, createDefaultState(), guard, STORAGE_KEY);
  assert.equal(writeAttempt.ok, false);
  assert.equal(writeAttempt.reason, 'corrupt-locked');
  assert.equal(storage.map.get(STORAGE_KEY), '{broken-squishy-json');

  const backup = buildCorruptExportText(STORAGE_KEY, guard.corruptRaw);
  assert.ok(backup.includes('{broken-squishy-json'));
  assert.ok(backup.includes(STORAGE_KEY));

  resetCorruptStorageKey(storage, guard, STORAGE_KEY);
  assert.equal(guard.status, 'ok');
  assert.equal(guard.locked, false);
  assert.equal(storage.map.has(STORAGE_KEY), false);
  assert.equal(storage.map.get('other_app_key'), 'keep-me');

  const afterReset = saveStateToStorage(storage, createDefaultState(), guard, STORAGE_KEY);
  assert.equal(afterReset.ok, true);
});

test('3-state storage guard: QuotaExceededError aborts write and preserves existing valid data', () => {
  const valid = JSON.stringify(createDefaultState());
  const storage = makeMockStorage({ [STORAGE_KEY]: valid }, { throwOnSet: true });
  const { state, guard } = loadStateFromStorage(storage, STORAGE_KEY);
  assert.equal(guard.status, 'ok');

  state.stats.squishes = 42;
  const res = saveStateToStorage(storage, state, guard, STORAGE_KEY);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'quota');
  assert.equal(guard.status, 'quota');
  assert.equal(storage.map.get(STORAGE_KEY), valid);
});

test('isPresetDefaultConfig matches exact defaults and case-insensitive hex colors, and rejects differences', () => {
  const peach = getPresetById('peach');
  const defaults = createDefaultDiy(peach);

  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, defaults), true);
  assert.equal(
    isPresetDefaultConfig(peach.id, peach.defaultFeel, {
      ...defaults,
      coreColorA: peach.coreColorA.toUpperCase(),
      coreColorB: peach.coreColorB.toUpperCase(),
      lavaColor: peach.lavaColor.toUpperCase(),
      waxColor: peach.waxColor.toUpperCase(),
    }),
    true,
  );

  assert.equal(isPresetDefaultConfig(peach.id, 'creamy', defaults), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, coreColorA: '#112233' }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, coreColorB: '#445566' }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, lavaColor: '#778899' }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, waxColor: '#abcdef' }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, waxLayers: 3 }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, lavaFilling: !defaults.lavaFilling }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, iceTranslucent: !defaults.iceTranslucent }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, toppings: 'gold-leaf' }), false);
  assert.equal(isPresetDefaultConfig(peach.id, peach.defaultFeel, { ...defaults, shape: 'mochi' }), false);
});

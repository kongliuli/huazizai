import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FEELS,
  GESTURES,
  SQUISHY_PRESETS,
  STORAGE_KEY,
  TEMPERATURES,
  TRAYS,
  applyShellImpact,
  buildCorruptExportText,
  computeEffectivePhysics,
  createDefaultDiy,
  createDefaultState,
  deriveShellState,
  getActiveVisualConfig,
  getPresetById,
  isPresetDefaultConfig,
  loadStateFromStorage,
  resetCorruptStorageKey,
  sanitizeDiyConfig,
  saveStateToStorage,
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

test('4-state shell fracture progresses intact -> cracked -> shattered -> peeled', () => {
  assert.equal(deriveShellState(100), 'intact');
  assert.equal(deriveShellState(70), 'cracked');
  assert.equal(deriveShellState(30), 'shattered');
  assert.equal(deriveShellState(8), 'peeled');

  let integrity = 100;
  const seen = new Set([deriveShellState(integrity)]);
  for (let i = 0; i < 12; i++) {
    const res = applyShellImpact({
      integrity,
      gestureId: i < 4 ? 'press' : 'peel',
      tempId: 'cold',
      waxLayers: 2,
      strength: 1.0,
    });
    integrity = res.integrity;
    seen.add(res.nextState);
  }
  assert.equal(integrity, 0);
  assert.ok(seen.has('intact'));
  assert.ok(seen.has('peeled'));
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

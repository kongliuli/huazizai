import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LEVELS,
  TRAY_CAPACITY,
  STORAGE_KEY,
  boxesOverlap,
  createLevelState,
  getLevelById,
  getBlockingItemIds,
  isItemUnlocked,
  computeOcclusionMap,
  isSlotUnlocked,
  canItemBeHandledNow,
  checkDeadlock,
  pickItem,
  selectTrayIndex,
  placeTrayItemToSlot,
  trashTrayItem,
  useReturnAssist,
  useHintAssist,
  tickTimer,
  loadProgress,
  saveProgress,
  recordLevelClear,
  setMutedPreference,
  resetCorruptStorage,
  resetStorageGuardState,
  getStorageGuard,
} from './game-core.js';

function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    _dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

/**
 * 自动化通关求解器：验证每一关都能从初始状态正常通关（不会出现必死局）
 */
function solveLevel(levelId) {
  let state = createLevelState(levelId);
  const visited = new Set();

  function dfs(cur) {
    if (cur.status === 'won') return cur;
    if (cur.status !== 'playing') return null;

    // 1. 优先把托盘里所有能立即归位或丢弃的物品处理掉（确定性归约，不消耗分支）
    let reduced = cur;
    let progressed = true;
    while (progressed && reduced.status === 'playing') {
      progressed = false;
      for (let i = 0; i < reduced.tray.length; i += 1) {
        const it = reduced.tray[i];
        if (it.isTrash) {
          const res = trashTrayItem(reduced, i);
          if (res.ok) {
            reduced = res.state;
            progressed = true;
            break;
          }
        } else {
          const matchSlot = reduced.slots.find(
            (sl) => !sl.filledItemId && isSlotUnlocked(reduced, sl.id) && sl.matchKey === it.matchKey,
          );
          if (matchSlot) {
            const res = placeTrayItemToSlot(reduced, matchSlot.id, i);
            if (res.ok) {
              reduced = res.state;
              progressed = true;
              break;
            }
          }
        }
      }
    }
    if (reduced.status === 'won') return reduced;
    if (reduced.status !== 'playing') return null;

    const sig = [
      reduced.deskItems.map((it) => it.id).sort().join(','),
      reduced.tray.map((it) => it.id).sort().join(','),
      reduced.slots.filter((sl) => sl.filledItemId).map((sl) => sl.id).sort().join(','),
    ].join('|');
    if (visited.has(sig)) return null;
    visited.add(sig);

    // 2. 枚举当前桌面上所有已解锁物品：优先选可立即归位/丢弃的，再选压住更多下层物品的
    const unlocked = reduced.deskItems
      .filter((it) => isItemUnlocked(reduced, it.id))
      .sort((a, b) => {
        const aCan = canItemBeHandledNow(reduced, a) ? 1 : 0;
        const bCan = canItemBeHandledNow(reduced, b) ? 1 : 0;
        if (aCan !== bCan) return bCan - aCan;
        return b.layer - a.layer;
      });

    for (const candidate of unlocked) {
      const picked = pickItem(reduced, candidate.id);
      if (!picked.ok) continue;
      const solved = dfs(picked.state);
      if (solved) return solved;
    }
    return null;
  }

  return dfs(state);
}

test('all 10 levels match exact spec counts, layer depths, timers, trash, and hint rules', () => {
  assert.equal(LEVELS.length, 10, 'Must have exactly 10 handcrafted levels');

  const expected = [
    { id: 1, title: '清晨书桌', items: 8, maxLayer: 2, timeLimit: 0, hasTrash: false, noHint: false },
    { id: 2, title: '凌乱化妆包', items: 14, maxLayer: 3, timeLimit: 0, hasTrash: false, noHint: false },
    { id: 3, title: '便利店补货台', items: 16, maxLayer: 3, timeLimit: 0, hasTrash: true, noHint: false },
    { id: 4, title: '工位数据线地狱', items: 18, maxLayer: 4, timeLimit: 0, hasTrash: false, noHint: false },
    { id: 5, title: '周末野餐篮', items: 20, maxLayer: 4, timeLimit: 0, hasTrash: true, noHint: false },
    { id: 6, title: '凌晨冰箱保鲜层', items: 22, maxLayer: 4, timeLimit: 90, hasTrash: false, noHint: false },
    { id: 7, title: '手账贴纸大乱斗', items: 24, maxLayer: 5, timeLimit: 0, hasTrash: true, noHint: false },
    { id: 8, title: '猫主子打翻的玄关', items: 24, maxLayer: 5, timeLimit: 0, hasTrash: false, noHint: true },
    { id: 9, title: '深夜厨房水槽台', items: 26, maxLayer: 5, timeLimit: 80, hasTrash: false, noHint: false },
    { id: 10, title: '搬家终极百宝箱', items: 30, maxLayer: 5, timeLimit: 75, hasTrash: true, noHint: true },
  ];

  for (const exp of expected) {
    const lv = getLevelById(exp.id);
    assert.equal(lv.id, exp.id);
    assert.equal(lv.title, exp.title);
    assert.equal(lv.items.length, exp.items, `Level ${exp.id} item count`);
    assert.equal(lv.maxLayer, exp.maxLayer, `Level ${exp.id} maxLayer`);
    assert.equal(lv.timeLimit, exp.timeLimit, `Level ${exp.id} timeLimit`);
    assert.equal(lv.hasTrash, exp.hasTrash, `Level ${exp.id} hasTrash`);
    assert.equal(lv.noHint, exp.noHint, `Level ${exp.id} noHint`);

    const layersPresent = new Set(lv.items.map((it) => it.layer));
    assert.equal(Math.max(...layersPresent), exp.maxLayer, `Level ${exp.id} must use top layer ${exp.maxLayer}`);
    assert.equal(Math.min(...layersPresent), 1, `Level ${exp.id} must have layer 1`);

    // 校验所有物品 ID 唯一、所有槽位 ID 唯一
    const itemIds = new Set(lv.items.map((it) => it.id));
    assert.equal(itemIds.size, lv.items.length, `Level ${exp.id} duplicate item ids`);
    const slotIds = new Set(lv.slots.map((sl) => sl.id));
    assert.equal(slotIds.size, lv.slots.length, `Level ${exp.id} duplicate slot ids`);

    // 校验非垃圾物品与槽位的 matchKey 一一对应（数量完全匹配）
    const nonTrash = lv.items.filter((it) => !it.isTrash);
    const trashItems = lv.items.filter((it) => it.isTrash);
    assert.equal(nonTrash.length, lv.slots.length, `Level ${exp.id} non-trash items must equal slots`);
    if (exp.hasTrash) {
      assert.ok(trashItems.length > 0, `Level ${exp.id} hasTrash=true must include trash items`);
    } else {
      assert.equal(trashItems.length, 0, `Level ${exp.id} hasTrash=false must not include trash items`);
    }

    const itemKeyCounts = new Map();
    for (const it of nonTrash) {
      itemKeyCounts.set(it.matchKey, (itemKeyCounts.get(it.matchKey) || 0) + 1);
    }
    const slotKeyCounts = new Map();
    for (const sl of lv.slots) {
      slotKeyCounts.set(sl.matchKey, (slotKeyCounts.get(sl.matchKey) || 0) + 1);
      if (sl.requiresSlot) {
        assert.ok(slotIds.has(sl.requiresSlot), `Level ${exp.id} requiresSlot ${sl.requiresSlot} must exist`);
      }
    }
    assert.deepEqual(itemKeyCounts, slotKeyCounts, `Level ${exp.id} item/slot matchKey counts must match`);
  }
});

test('all 10 levels have real occlusion layers and are 100% solvable without assists', () => {
  for (const lv of LEVELS) {
    const initial = createLevelState(lv.id);
    const occMap = computeOcclusionMap(initial);
    const lockedCount = [...occMap.values()].filter((v) => !v.unlocked).length;
    assert.ok(lockedCount > 0, `Level ${lv.id} must have at least one occluded item initially`);

    const solved = solveLevel(lv.id);
    assert.ok(solved, `Level ${lv.id} (${lv.title}) must be solvable!`);
    assert.equal(solved.status, 'won');
    assert.equal(solved.deskItems.length, 0);
    assert.equal(solved.tray.length, 0);
  }
});

test('layered occlusion locks lower items until upper overlapping items are picked up', () => {
  let state = createLevelState(1);
  // i1-notebook (layer 1) is overlapped by i1-pen (layer 2)
  assert.ok(boxesOverlap(
    state.deskItems.find((i) => i.id === 'i1-notebook'),
    state.deskItems.find((i) => i.id === 'i1-pen'),
  ));
  assert.equal(isItemUnlocked(state, 'i1-notebook'), false);
  assert.deepEqual(getBlockingItemIds(state, 'i1-notebook'), ['i1-pen']);

  const failPick = pickItem(state, 'i1-notebook');
  assert.equal(failPick.ok, false);
  assert.equal(failPick.reason, 'occluded');

  const pickUpper = pickItem(state, 'i1-pen');
  assert.equal(pickUpper.ok, true);
  state = pickUpper.state;
  assert.equal(isItemUnlocked(state, 'i1-notebook'), true);
});

test('Level 2 prerequisite mirror case unlocks 3 inner slots', () => {
  let state = createLevelState(2);
  assert.equal(isSlotUnlocked(state, 's2-mirror'), true);
  assert.equal(isSlotUnlocked(state, 's2-powder'), false);
  assert.equal(isSlotUnlocked(state, 's2-blush'), false);
  assert.equal(isSlotUnlocked(state, 's2-puff'), false);

  // Pick upper blockers above i2-mirror (i2-brow-thin, i2-brow-brush, i2-puff)
  // First clear top layer items above mirror & puff
  const r1 = pickItem(state, 'i2-brow-thin');
  assert.equal(r1.ok, true);
  state = placeTrayItemToSlot(r1.state, 's2-brow-thin').state;

  const r2 = pickItem(state, 'i2-brow-brush');
  assert.equal(r2.ok, true);
  state = placeTrayItemToSlot(r2.state, 's2-brow-brush').state;

  // Pick i2-puff (layer 2, cannot place yet because mirror case not placed)
  const r3 = pickItem(state, 'i2-puff');
  assert.equal(r3.ok, true);
  state = r3.state;

  const blockedPlace = placeTrayItemToSlot(state, 's2-puff');
  assert.equal(blockedPlace.ok, false);
  assert.equal(blockedPlace.reason, 'slot-locked');

  // Now i2-mirror is unlocked! Pick and place it
  assert.equal(isItemUnlocked(state, 'i2-mirror'), true);
  state = pickItem(state, 'i2-mirror').state;
  const placedMirror = placeTrayItemToSlot(state, 's2-mirror');
  assert.equal(placedMirror.ok, true);
  assert.equal(placedMirror.reason, 'unlocked');
  assert.equal(placedMirror.unlockedChildren.length, 3);
  state = placedMirror.state;

  assert.equal(isSlotUnlocked(state, 's2-powder'), true);
  assert.equal(isSlotUnlocked(state, 's2-blush'), true);
  assert.equal(isSlotUnlocked(state, 's2-puff'), true);

  // Now puff can be placed!
  const placedPuff = placeTrayItemToSlot(state, 's2-puff');
  assert.equal(placedPuff.ok, true);
});

test('Level 3 trash bin discards crumpled receipts/wrappers and rejects non-trash', () => {
  let state = createLevelState(3);
  const pickedTrash = pickItem(state, 'i3-trash-receipt1');
  assert.equal(pickedTrash.ok, true);
  state = pickedTrash.state;

  const trashed = trashTrayItem(state);
  assert.equal(trashed.ok, true);
  assert.equal(trashed.state.tray.length, 0);
  assert.equal(trashed.state.trashedIds.length, 1);

  // Non-trash item cannot be trashed
  // Clear trash over can-cola first, then pick can-cola
  state = trashed.state;
  const pickCan = pickItem(state, 'i3-can-cola');
  assert.equal(pickCan.ok, true);
  const badTrash = trashTrayItem(pickCan.state);
  assert.equal(badTrash.ok, false);
  assert.equal(badTrash.reason, 'not-trash');
});

test('Level 8 strict L/R mirror pairing rejects mismatched left/right slots and disables hints', () => {
  let state = createLevelState(8);
  assert.equal(state.hintLeft, 0);
  const hintRes = useHintAssist(state);
  assert.equal(hintRes.ok, false);
  assert.equal(hintRes.reason, 'hint-disabled');

  // Pick knife (L5) to uncover card-l (L4)
  state = placeTrayItemToSlot(pickItem(state, 'i8-knife').state, 's8-knife').state;
  state = pickItem(state, 'i8-card-l').state;

  // Trying to place card-l into card-r must fail!
  const wrongMirror = placeTrayItemToSlot(state, 's8-card-r');
  assert.equal(wrongMirror.ok, false);
  assert.equal(wrongMirror.reason, 'mismatch');

  // Placing card-l into card-l succeeds
  const rightMirror = placeTrayItemToSlot(state, 's8-card-l');
  assert.equal(rightMirror.ok, true);
});

test('Level 9 strict large -> medium -> small bowl stacking order', () => {
  const state = createLevelState(9);
  assert.equal(isSlotUnlocked(state, 's9-bowl-lg'), true);
  assert.equal(isSlotUnlocked(state, 's9-bowl-md'), false);
  assert.equal(isSlotUnlocked(state, 's9-bowl-sm'), false);

  // Simulate tray holding bowl-sm and bowl-md while bowl-lg is not yet placed
  const custom = {
    ...state,
    tray: [
      state.deskItems.find((i) => i.id === 'i9-bowl-sm'),
      state.deskItems.find((i) => i.id === 'i9-bowl-md'),
      state.deskItems.find((i) => i.id === 'i9-bowl-lg'),
    ],
    deskItems: state.deskItems.filter((i) => !['i9-bowl-sm', 'i9-bowl-md', 'i9-bowl-lg'].includes(i.id)),
  };

  assert.equal(placeTrayItemToSlot(custom, 's9-bowl-sm').reason, 'slot-locked');
  assert.equal(placeTrayItemToSlot(custom, 's9-bowl-md').reason, 'slot-locked');

  const afterLg = placeTrayItemToSlot(custom, 's9-bowl-lg');
  assert.equal(afterLg.ok, true);
  assert.equal(isSlotUnlocked(afterLg.state, 's9-bowl-md'), true);
  assert.equal(isSlotUnlocked(afterLg.state, 's9-bowl-sm'), false);

  const afterMd = placeTrayItemToSlot(afterLg.state, 's9-bowl-md');
  assert.equal(afterMd.ok, true);
  assert.equal(isSlotUnlocked(afterMd.state, 's9-bowl-sm'), true);

  const afterSm = placeTrayItemToSlot(afterMd.state, 's9-bowl-sm');
  assert.equal(afterSm.ok, true);
});

test('deadlock detection triggers when all 3 tray slots are occupied with unplaceable items, and return assist rescues', () => {
  // Level 6 has 3 eggs whose slots are locked until egg-carton is placed
  const state = createLevelState(6);
  const egg1 = state.deskItems.find((i) => i.id === 'i6-egg-1');
  const egg2 = state.deskItems.find((i) => i.id === 'i6-egg-2');
  const egg3 = state.deskItems.find((i) => i.id === 'i6-egg-3');

  // Put egg1 and egg2 in tray, leave egg3 unlocked on desk
  let s = {
    ...state,
    tray: [egg1, egg2],
    deskItems: state.deskItems.filter((i) => i.id !== 'i6-egg-1' && i.id !== 'i6-egg-2'),
  };
  assert.equal(checkDeadlock(s), false);

  // Pick egg3 -> tray now has 3 eggs, none can be placed (egg-carton locked) -> deadlock!
  const res = pickItem(s, 'i6-egg-3');
  assert.equal(res.ok, true);
  assert.equal(res.reason, 'deadlock');
  assert.equal(res.state.status, 'deadlock');
  assert.equal(res.state.tray.length, TRAY_CAPACITY);

  // Using 1x return assist returns an item to desk and resumes playing
  const rescued = useReturnAssist(res.state, 2);
  assert.equal(rescued.ok, true);
  assert.equal(rescued.state.status, 'playing');
  assert.equal(rescued.state.tray.length, 2);
  assert.equal(rescued.state.returnLeft, 0);

  // Second return assist is rejected (limit 1 per level)
  const secondReturn = useReturnAssist(rescued.state);
  assert.equal(secondReturn.ok, false);
  assert.equal(secondReturn.reason, 'no-return-left');
});

test('hint assist highlights valid action and respects 1x limit and no-hint levels (8, 10)', () => {
  let state = createLevelState(1);
  const h1 = useHintAssist(state);
  assert.equal(h1.ok, true);
  assert.ok(h1.hint.itemId);
  assert.equal(h1.state.hintLeft, 0);

  const h2 = useHintAssist(h1.state);
  assert.equal(h2.ok, false);
  assert.equal(h2.reason, 'no-hint-left');

  const s10 = createLevelState(10);
  assert.equal(s10.hintLeft, 0);
  const h10 = useHintAssist(s10);
  assert.equal(h10.ok, false);
  assert.equal(h10.reason, 'hint-disabled');
});

test('countdown timer ticks down and triggers timeout on timed levels', () => {
  let s6 = createLevelState(6);
  assert.equal(s6.timeLeftSec, 90);
  s6 = tickTimer(s6, 30);
  assert.equal(s6.timeLeftSec, 60);
  assert.equal(s6.status, 'playing');

  s6 = tickTimer(s6, 65);
  assert.equal(s6.timeLeftSec, 0);
  assert.equal(s6.status, 'timeout');

  // Untimed level never times out
  let s1 = createLevelState(1);
  assert.equal(s1.timeLeftSec, null);
  s1 = tickTimer(s1, 999);
  assert.equal(s1.status, 'playing');
  assert.equal(s1.elapsedSec, 999);
});

test('safe storage persistence handles normal saves, corrupt JSON recovery, and QuotaExceededError', () => {
  resetStorageGuardState();
  const mock = createMockStorage();

  // Normal save & reload
  const r1 = recordLevelClear(1, 16, 18.4, mock);
  assert.equal(r1.ok, true);
  assert.equal(r1.progress.unlockedLevel, 2);
  assert.deepEqual(r1.progress.completedLevels, [1]);
  assert.equal(r1.progress.bestSteps['1'], 16);
  assert.equal(r1.progress.bestTime['1'], 18.4);

  const rMute = setMutedPreference(true, mock);
  assert.equal(rMute.ok, true);
  assert.equal(loadProgress(mock).muted, true);

  // Corrupt JSON handling (must not crash, locks writes to preserve raw data, resets cleanly)
  resetStorageGuardState();
  const corruptStore = createMockStorage({ [STORAGE_KEY]: '{broken-json!!' });
  const loaded = loadProgress(corruptStore);
  assert.equal(loaded.unlockedLevel, 1);
  assert.equal(getStorageGuard().status, 'corrupt');
  assert.equal(getStorageGuard().locked, true);

  const blockedSave = saveProgress({ ...loaded, unlockedLevel: 3 }, corruptStore);
  assert.equal(blockedSave.ok, false);
  assert.equal(blockedSave.reason, 'corrupt-locked');
  assert.equal(corruptStore.getItem(STORAGE_KEY), '{broken-json!!');

  resetCorruptStorage(corruptStore);
  assert.equal(getStorageGuard().status, 'ok');
  assert.equal(corruptStore.getItem(STORAGE_KEY), null);

  // QuotaExceededError handling (never crashes)
  resetStorageGuardState();
  const quotaStore = {
    getItem: () => null,
    setItem: () => {
      const err = new Error('Storage full');
      err.name = 'QuotaExceededError';
      throw err;
    },
    removeItem: () => {},
  };
  const qRes = saveProgress(loaded, quotaStore);
  assert.equal(qRes.ok, false);
  assert.equal(qRes.reason, 'quota');
  assert.equal(getStorageGuard().status, 'quota');
});

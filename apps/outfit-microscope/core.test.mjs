import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  DEFAULT_CAPSULE,
  DEFAULT_MANIFESTO,
  MANIFESTO_PRESETS,
  MAX_ANCHORS,
  SAMPLE_IMAGE_ASSETS,
  SAMPLE_OUTFITS,
  STORAGE_KEY,
  addAnchor,
  addEyedropperColor,
  buildCorruptExportText,
  computeCapsulePosterLayout,
  computeCompressedDimensions,
  computeLoupeCropRect,
  computeMicroscopePosterLayout,
  computePalettePosterLayout,
  createDefaultState,
  deriveMoodKeywords,
  extractPaletteFromPixels,
  formatAnchorIndex,
  getVisibleCapsuleLooks,
  loadStateFromStorage,
  matchChineseColorName,
  removeAnchor,
  removePaletteColor,
  renamePaletteColor,
  reorderPaletteColors,
  resetCorruptStorageKey,
  rgbToHex,
  sanitizeManifesto,
  saveStateToStorage,
  setCapsuleMode,
  updateAnchor,
  updateCapsuleLook,
} from './core.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      throw new Error('clear() must NEVER be called by app storage guard');
    },
    _dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

test('manifesto presets and sanitization', () => {
  assert.ok(MANIFESTO_PRESETS.length >= 4 && MANIFESTO_PRESETS.length <= 5);
  assert.equal(sanitizeManifesto('  把日常穿成流动的画展 \n '), '把日常穿成流动的画展');
  assert.equal(sanitizeManifesto('   '), DEFAULT_MANIFESTO);
  assert.equal(sanitizeManifesto('a'.repeat(100)).length, 60);
});

test('module 1: anchor CRUD, clamping, re-indexing, and loupe crop math', () => {
  const state = createDefaultState();
  assert.equal(formatAnchorIndex(0), '01');
  assert.equal(state.microscope.anchors.length, 3);

  const addedRes = addAnchor(state.microscope.anchors, 1.5, -0.2, { title: '袖口暗扣' });
  assert.equal(addedRes.limitReached, false);
  assert.equal(addedRes.anchors.length, 4);
  assert.equal(addedRes.added.x, 0.96);
  assert.equal(addedRes.added.y, 0.04);

  const updated = updateAnchor(addedRes.anchors, addedRes.added.id, {
    material: '天然贝母扣',
    note: '微光提升袖口精致度',
  });
  const target = updated.find((a) => a.id === addedRes.added.id);
  assert.equal(target.material, '天然贝母扣');

  const removed = removeAnchor(updated, addedRes.added.id);
  assert.equal(removed.anchors.length, 3);
  assert.ok(removed.nextSelectedId);

  // Max anchors cap
  let list = [];
  for (let i = 0; i < MAX_ANCHORS + 2; i++) {
    const r = addAnchor(list, 0.5, 0.5);
    list = r.anchors;
    if (i >= MAX_ANCHORS) assert.equal(r.limitReached, true);
  }
  assert.equal(list.length, MAX_ANCHORS);

  // Loupe crop stays within image bounds
  const crop = computeLoupeCropRect(720, 960, 0.01, 0.99, 4);
  assert.equal(crop.sw, 180);
  assert.equal(crop.sh, 180);
  assert.equal(crop.sx, 0);
  assert.equal(crop.sy, 780);
});

test('module 2: capsule 2/3-look mode switching and look updates', () => {
  const state = createDefaultState();
  assert.equal(getVisibleCapsuleLooks(state.capsule).length, 3);

  const mode2 = setCapsuleMode(state.capsule, 2);
  assert.equal(mode2.mode, 2);
  assert.equal(getVisibleCapsuleLooks(mode2).length, 2);

  const edited = updateCapsuleLook(mode2, 'look-1', {
    scene: '重要提案日',
    pieces: '丝质衬衫 + 烟管裤',
  });
  assert.equal(edited.looks[0].scene, '重要提案日');
  assert.equal(edited.looks[0].pieces, '丝质衬衫 + 烟管裤');
});

test('module 3: palette quantization, merging, Chinese color naming, eyedropper, reorder, delete', () => {
  // Build synthetic RGBA buffer: 60% oat beige, 30% caramel brown, 10% pine green
  const total = 1000;
  const rgba = new Uint8ClampedArray(total * 4);
  for (let i = 0; i < total; i++) {
    let rgb;
    if (i < 600) rgb = [219, 206, 186]; // 燕麦米
    else if (i < 900) rgb = [158, 92, 52]; // 焦糖棕
    else rgb = [44, 76, 64]; // 松柏深绿
    rgba[i * 4] = rgb[0];
    rgba[i * 4 + 1] = rgb[1];
    rgba[i * 4 + 2] = rgb[2];
    rgba[i * 4 + 3] = 255;
  }

  const palette = extractPaletteFromPixels(rgba, { maxColors: 5, sampleStep: 1 });
  assert.equal(palette.length, 3);
  assert.equal(palette[0].name, '燕麦米');
  assert.equal(palette[0].role, '主色');
  assert.equal(palette[1].name, '焦糖棕');
  assert.equal(palette[2].name, '松柏深绿');

  assert.equal(rgbToHex([158, 92, 52]), '#9E5C34');
  assert.equal(matchChineseColorName([122, 146, 168]).name, '雾霾蓝');

  // Eyedropper adds accent color
  const dropRes = addEyedropperColor(palette, [122, 38, 52]);
  assert.equal(dropRes.duplicate, false);
  assert.equal(dropRes.colors.length, 4);
  assert.equal(dropRes.added.name, '勃艮第红');

  // Reorder moves last item to front and updates primary role
  const reordered = reorderPaletteColors(dropRes.colors, 3, 0);
  assert.equal(reordered[0].name, '勃艮第红');
  assert.equal(reordered[0].role, '主色');

  // Rename and remove
  const renamed = renamePaletteColor(reordered, reordered[0].id, '酒红丝绒');
  assert.equal(renamed[0].name, '酒红丝绒');

  const afterRemove = removePaletteColor(renamed, renamed[0].id);
  assert.equal(afterRemove.length, 3);

  const moods = deriveMoodKeywords(afterRemove);
  assert.ok(moods.length >= 1 && moods.length <= 3);
});

test('storage guard: SecurityError falls back to memory without crashing', () => {
  const throwingStorage = {
    getItem() {
      const err = new Error('Access denied');
      err.name = 'SecurityError';
      throw err;
    },
    setItem() {
      const err = new Error('Access denied');
      err.name = 'SecurityError';
      throw err;
    },
  };

  const { state, guard } = loadStateFromStorage(throwingStorage);
  assert.equal(guard.status, 'restricted');
  assert.equal(guard.locked, false);
  assert.ok(guard.message.includes('隐私模式'));
  assert.equal(state.manifesto, DEFAULT_MANIFESTO);

  const saveRes = saveStateToStorage(throwingStorage, state, guard);
  assert.equal(saveRes.ok, false);
  assert.equal(saveRes.reason, 'restricted');
});

test('storage guard: corrupt JSON locks key, preserves raw string, and resets only corrupt key', () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: '{broken-outfit-json',
    'other.unrelated.key': '{"keep":"me"}',
  });

  const { state, guard } = loadStateFromStorage(storage);
  assert.equal(guard.status, 'corrupt');
  assert.equal(guard.locked, true);
  assert.equal(guard.corruptRaw, '{broken-outfit-json');

  // Attempted save while locked MUST NOT overwrite corrupt key
  state.manifesto = '把日常穿成流动的画展';
  const blocked = saveStateToStorage(storage, state, guard);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'corrupt-locked');
  assert.equal(storage.getItem(STORAGE_KEY), '{broken-outfit-json');

  // Export text contains raw string
  const txt = buildCorruptExportText(STORAGE_KEY, guard.corruptRaw);
  assert.ok(txt.includes('{broken-outfit-json'));
  assert.ok(txt.includes(STORAGE_KEY));

  // Reset removes ONLY STORAGE_KEY and preserves unrelated keys (never calls clear())
  resetCorruptStorageKey(storage, guard);
  assert.equal(guard.status, 'ok');
  assert.equal(guard.locked, false);
  assert.equal(storage.getItem(STORAGE_KEY), null);
  assert.equal(storage.getItem('other.unrelated.key'), '{"keep":"me"}');

  // Subsequent save succeeds
  const saved = saveStateToStorage(storage, state, guard);
  assert.equal(saved.ok, true);
  assert.ok(storage.getItem(STORAGE_KEY).includes('把日常穿成流动的画展'));
});

test('storage guard: QuotaExceededError aborts write and preserves previous valid save', () => {
  const validInitial = createDefaultState();
  validInitial.manifesto = '衣橱不必大，每件都算数';
  let persisted = JSON.stringify(validInitial);

  const quotaStorage = {
    getItem(k) {
      return k === STORAGE_KEY ? persisted : null;
    },
    setItem() {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      err.code = 22;
      throw err;
    },
    removeItem() {},
  };

  const { state, guard } = loadStateFromStorage(quotaStorage);
  assert.equal(guard.status, 'ok');
  assert.equal(state.manifesto, '衣橱不必大，每件都算数');

  state.manifesto = '新修改但写入超限';
  const res = saveStateToStorage(quotaStorage, state, guard);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'quota');
  assert.equal(guard.status, 'quota');
  assert.ok(guard.message.includes('存储空间不足'));
  assert.equal(quotaStorage.getItem(STORAGE_KEY), persisted);
});

test('poster layout & image compression dimensions', () => {
  const mLayout = computeMicroscopePosterLayout(4);
  assert.equal(mLayout.width, 1080);
  assert.ok(mLayout.height >= 1080);

  // 0..6 anchors preserve exact legacy rowH and height
  const m0 = computeMicroscopePosterLayout(0);
  assert.equal(m0.rowH, 102);
  assert.equal(m0.height, 1080);

  const m3 = computeMicroscopePosterLayout(3);
  assert.equal(m3.rowH, 102);
  assert.equal(m3.height, 1080);

  const m6 = computeMicroscopePosterLayout(6);
  assert.equal(m6.rowH, 76);
  assert.equal(m6.height, 564 + 6 * 76 + 128 + 36);
  assert.ok(m6.listStartY + 6 * m6.rowH <= m6.height - m6.footerH);

  // >6 anchors (8 and MAX_ANCHORS=12) use compact rowH=64 and avoid footer overlap
  const m8 = computeMicroscopePosterLayout(8);
  assert.equal(m8.rowH, 64);
  assert.equal(m8.height, 564 + 8 * 64 + 128 + 36);
  assert.ok(m8.listStartY + 8 * m8.rowH <= m8.height - m8.footerH);

  const m12 = computeMicroscopePosterLayout(MAX_ANCHORS);
  assert.equal(m12.rowH, 64);
  assert.equal(m12.height, 564 + MAX_ANCHORS * 64 + 128 + 36);
  assert.ok(m12.listStartY + MAX_ANCHORS * m12.rowH <= m12.height - m12.footerH);
  assert.ok(m12.listStartY + (MAX_ANCHORS - 1) * m12.rowH + 48 < m12.height - 98);

  // Above MAX_ANCHORS clamps to MAX_ANCHORS
  const mOver = computeMicroscopePosterLayout(MAX_ANCHORS + 5);
  assert.deepEqual(mOver, m12);

  const c2 = computeCapsulePosterLayout(2);
  assert.equal(c2.cards.length, 2);
  const c3 = computeCapsulePosterLayout(3);
  assert.equal(c3.cards.length, 3);

  const pLayout = computePalettePosterLayout(6);
  assert.equal(pLayout.swatchRows, 2);

  const resized = computeCompressedDimensions(2400, 1800, 1200);
  assert.deepEqual(resized, { width: 1200, height: 900 });
  const untouched = computeCompressedDimensions(800, 600, 1200);
  assert.deepEqual(untouched, { width: 800, height: 600 });
});

test('local WebP editorial sample assets exist and use relative offline paths', () => {
  const requiredIds = [
    ...SAMPLE_OUTFITS.map((s) => s.id),
    DEFAULT_CAPSULE.itemSampleId,
    ...DEFAULT_CAPSULE.looks.map((l) => l.sampleId),
  ];
  for (const id of requiredIds) {
    const asset = SAMPLE_IMAGE_ASSETS[id];
    assert.ok(asset, `missing SAMPLE_IMAGE_ASSETS entry for ${id}`);
    assert.match(asset.src, /^\.\/images\/[a-z0-9-]+\.webp$/);
    assert.ok(asset.width >= 480 && asset.height >= 480);
    const fileUrl = new URL(asset.src, import.meta.url);
    assert.ok(fs.existsSync(fileUrl), `missing local asset file on disk: ${asset.src}`);
    assert.ok(fs.statSync(fileUrl).size > 2048, `asset file unexpectedly tiny: ${asset.src}`);
  }
});

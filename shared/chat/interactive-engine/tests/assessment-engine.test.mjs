import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAssessment,
  validateSchema,
  renderRadarSvg,
  renderSplitBarsHtml
} from '../index.mjs';
import { createPet16Schema } from '../banks/pet-16types.mjs';
import { BIG5_MINI_IPIP } from '../banks/big5-mini-ipip.mjs';
import { HUMAN_16TYPES_ZH } from '../banks/human-16types-zh.mjs';
import { ATTACHMENT_QUADRANT_12 } from '../banks/attachment-quadrant.mjs';
import { LOVE_BRANCH_DEMO } from '../banks/love-branch-demo.mjs';

test('pet-16types: tie resolution preserves 50% and guarantees deterministic identity', () => {
  const dogSchema = createPet16Schema('dog');
  const engine = createAssessment(dogSchema);
  // First 6 items cover all 6 axes; answer 0 on distance, positive on explore, calm on pace/interact
  while (!engine.current().done) {
    const item = engine.current().item;
    if (item.weights.distance) engine.answer(0);
    else if (item.weights.explore) engine.answer(item.weights.explore > 0 ? 2 : -2);
    else if (item.weights.pace) engine.answer(item.weights.pace > 0 ? -2 : 2);
    else if (item.weights.interact) engine.answer(item.weights.interact > 0 ? -2 : 2);
    else engine.answer(1);
  }
  const result = engine.evaluate();
  assert.equal(result.code, '1100');
  assert.equal(result.recommended, true);
  assert.equal(result.identity.title, '水巷听风犬');
  assert.equal(result.axes[0].rightPct, 50);
  assert.ok(renderRadarSvg(result.axes).includes('均衡 50%'));
  assert.ok(renderSplitBarsHtml(result.axes).includes('两边均衡'));
});

test('human-16types-zh: supports 4 primary axes + 1 modifier axis (-A/-T) and back-tracking', () => {
  const engine = createAssessment(HUMAN_16TYPES_ZH);
  engine.answer(3);
  const { popped, state } = engine.back();
  assert.equal(popped.value, 3);
  assert.equal(state.edited, true);
  assert.equal(state.index, 0);

  // Answer all toward I, N, F, J, A
  while (!engine.current().done) {
    const w = engine.current().item.weights;
    if (w.energy) engine.answer(w.energy > 0 ? -2 : 2);
    else if (w.perceive) engine.answer(w.perceive > 0 ? 2 : -2);
    else if (w.judge) engine.answer(w.judge > 0 ? 2 : -2);
    else if (w.lifestyle) engine.answer(w.lifestyle > 0 ? -2 : 2);
    else if (w.identity) engine.answer(w.identity > 0 ? -2 : 2);
  }
  const result = engine.evaluate();
  assert.equal(result.primaryCode, 'INFJ');
  assert.equal(result.modifierCode, 'A');
  assert.equal(result.code, 'INFJ-A');
  assert.equal(result.identity.title, '微光引路人');
  assert.equal(result.recommended, false);
});

test('big5-mini-ipip: reverse-keyed scoring & Euclidean vector matching', () => {
  const engine = createAssessment(BIG5_MINI_IPIP);
  // High C, Low N, Medium others -> should match 'architect' or 'anchor'
  while (!engine.current().done) {
    const w = engine.current().item.weights;
    if (w.C) engine.answer(w.C > 0 ? 5 : 1);
    else if (w.N) engine.answer(w.N > 0 ? 1 : 5);
    else if (w.O) engine.answer(w.O > 0 ? 4 : 2);
    else engine.answer(3);
  }
  const result = engine.evaluate();
  const byId = Object.fromEntries(result.axes.map(a => [a.id, a.score]));
  assert.equal(byId.C, 100);
  assert.equal(byId.N, 0);
  assert.equal(result.identity.code, 'architect');
  assert.ok(renderRadarSvg(result.axes).includes('尽责性'));
});

test('attachment-quadrant: 2D continuous coordinates map to 4 quadrants', () => {
  const engine = createAssessment(ATTACHMENT_QUADRANT_12);
  while (!engine.current().done) {
    const w = engine.current().item.weights;
    if (w.avoidance) engine.answer(w.avoidance > 0 ? 1 : 7); // low avoidance
    else engine.answer(w.anxiety > 0 ? 6 : 2); // high anxiety
  }
  const result = engine.evaluate();
  assert.equal(result.code, 'LH');
  assert.equal(result.identity.title, '热烈求证型');
  assert.ok(result.coordinates.x < 30 && result.coordinates.y > 70);
});

test('branch-tree: traverses DAG and rejects cyclic schemas', () => {
  const engine = createAssessment(LOVE_BRANCH_DEMO);
  assert.equal(engine.current().item.id, 'step1');
  engine.answer('watch');
  assert.equal(engine.current().item.id, 'step2_calm');
  engine.answer('follow');
  assert.equal(engine.current().item.id, 'step3_final');
  engine.answer('door');
  assert.equal(engine.current().done, true);

  const result = engine.evaluate();
  assert.equal(result.code, 'quiet_sentinel');
  assert.equal(result.identity.title, '静默守夜人');
  assert.equal(result.path.length, 3);

  assert.throws(() => validateSchema({
    id: 'bad-cycle',
    scorer: 'branch_tree',
    items: [
      { id: 'a', prompt: 'A', options: [{ value: '1', label: 'go', nextItemId: 'b' }] },
      { id: 'b', prompt: 'B', options: [{ value: '1', label: 'loop', nextItemId: 'a' }] }
    ]
  }), /cycle/i);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createStoryRunner, validateStory, MiniAvgEngine } from '../index.mjs';

const sampleStory = {
  meta: {
    title: '周五加活测试剧',
    stats: [{ id: 'calm', name: '冷静值', init: 20, min: 0, max: 100 }],
  },
  nodes: {
    start: {
      speaker: '总监',
      text: '周末把改稿做完',
      chat: { room: '项目群', time: '21:30', messages: [{ speaker: '总监', text: '周末把改稿做完' }] },
      choices: [
        { label: '私聊核实排期', next: 'check', effect: { calm: 30 } },
        { label: '直接答应', next: 'AUTO_ENDING', effect: { calm: -30 } },
      ],
    },
    check: {
      speaker: '同事',
      text: '我可以分担一半',
      chat: { room: '私聊', time: '21:35', messages: [{ speaker: '同事', text: '我可以分担一半' }] },
      choices: [
        { label: '同步新分工', next: 'AUTO_ENDING', effect: { calm: 60 } },
      ],
    },
  },
  endings: [
    { id: 'win', rank: 'SSR', title: '准点下班', comment: '协作过关', rules: [{ stat: 'calm', op: '>=', val: 80 }] },
    { id: 'lose', rank: 'R', title: '喜提加班', comment: '下次记得拆任务', rules: [] },
  ],
};

test('createStoryRunner: supports stats clamping, AUTO_ENDING, back rollback, and snapshot restore', () => {
  const runner = createStoryRunner(sampleStory);
  runner.reset();
  assert.equal(runner.stats.calm, 20);

  const step1 = runner.choose(0);
  assert.equal(step1.type, 'node');
  assert.equal(runner.stats.calm, 50);

  const snap = runner.serialize();
  const step2 = runner.choose(0);
  assert.equal(step2.type, 'ending');
  assert.equal(step2.ending.id, 'win');
  assert.equal(runner.stats.calm, 100); // clamped to max

  // 回退到上一步重新选择
  runner.back();
  assert.equal(runner.finished, false);
  assert.equal(runner.currentNodeId, 'check');
  assert.equal(runner.stats.calm, 50);

  // 快照恢复
  runner.restore(snap);
  assert.equal(runner.currentNodeId, 'check');
  assert.equal(runner.stats.calm, 50);

  // 负向边界钳制到 min 0
  runner.reset();
  const lose = runner.choose(1);
  assert.equal(lose.ending.id, 'lose');
  assert.equal(runner.stats.calm, 0);
});

test('validateStory: rejects missing reference and cyclic branch graph', () => {
  const badRef = structuredClone(sampleStory);
  badRef.nodes.start.choices[0].next = 'missing';
  assert.throws(() => validateStory(badRef));

  const cyclic = structuredClone(sampleStory);
  cyclic.nodes.check.choices[0].next = 'start';
  assert.throws(() => validateStory(cyclic), /循环引用/);
  assert.equal(validateStory(cyclic, { allowCycles: true }), true);
});

test('MiniAvgEngine: compatibility class traverses real office-rectify.json (24 routes, 7 endings)', async () => {
  const storyUrl = new URL('../../../../games/chat-stories/office-rectify/stories/office-rectify.json', import.meta.url);
  const story = JSON.parse(await readFile(storyUrl, 'utf8'));
  const reached = new Set();
  let paths = 0;

  function walk(indices = []) {
    const e = new MiniAvgEngine(story, {});
    e.reset();
    let res;
    for (const i of indices) res = e.choose(i);
    if (res?.type === 'ending') {
      reached.add(res.ending.id);
      assert.equal(e.choose(0), null);
      paths++;
      return;
    }
    assert.ok(indices.length < 12);
    e.getCurrentNode().choices.forEach((_, i) => walk([...indices, i]));
  }

  walk();
  assert.equal(paths, 24);
  assert.equal(reached.size, 7);

  const e = new MiniAvgEngine(story, {
    getStorage: async () => ({ bad: true }),
    setStorage: async () => false,
  });
  e.reset();
  await e.unlockEnding(story.endings[0]);
  assert.equal(e.persisted, false);
});

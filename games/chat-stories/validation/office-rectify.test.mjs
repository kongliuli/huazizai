import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MiniAvgEngine } from '../office-rectify/avg-engine.js';
import { AudioSynth } from '../office-rectify/shared/audio-synth.js';
import { PosterExporter } from '../office-rectify/shared/poster-exporter.js';
import { XhsBridge } from '../office-rectify/shared/xhs-bridge.js';

test('整顿职场样板页可通过四个本地适配器启动并选择回复', async () => {
  const url = new URL('../office-rectify/stories/office-rectify.json', import.meta.url);
  const story = JSON.parse(await readFile(url, 'utf8'));
  const bridge = new XhsBridge('office_test', { host: 'web', storage: null });
  const engine = new MiniAvgEngine(story, bridge);
  const audio = new AudioSynth();
  audio.muted = true;
  assert.equal(typeof audio.playClick, 'function');
  assert.equal(typeof PosterExporter.renderCard, 'function');

  const start = engine.reset();
  assert.ok(start.choices.length > 0);
  const reply = engine.choose(0);
  assert.equal(reply.type, 'node');
  assert.equal(engine.currentNodeId, start.choices[0].next);
  assert.equal(engine.history[0].choiceLabel, start.choices[0].label);
});

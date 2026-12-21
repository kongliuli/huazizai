import test from 'node:test';
import assert from 'node:assert/strict';
import { createSoundFx, AudioSynth } from '../index.mjs';

function makeMockAudioContext() {
  const events = [];
  return {
    events,
    ctx: {
      currentTime: 1,
      state: 'running',
      destination: {},
      resume: async () => {},
      createOscillator: () => ({
        type: '',
        frequency: {
          setValueAtTime: (f, t) => events.push(['freq', f, t]),
          exponentialRampToValueAtTime: (f, t) => events.push(['ramp', f, t]),
        },
        connect() {},
        start: (t) => events.push(['start', t]),
        stop: (t) => events.push(['stop', t]),
      }),
      createGain: () => ({
        gain: {
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      }),
    },
  };
}

test('createSoundFx plays all 4 presets and respects muted state', () => {
  const mock = makeMockAudioContext();
  const fx = createSoundFx({ audioContextFactory: () => mock.ctx, muted: true });
  assert.equal(fx.playClick(), false);
  assert.equal(mock.events.length, 0);

  fx.muted = false;
  assert.equal(fx.playClick(), true);
  assert.equal(fx.playWaterDrop(), true);
  assert.equal(fx.playImpact(), true);
  assert.equal(fx.playFanfare(), true);
  assert.ok(mock.events.length > 0);
});

test('AudioSynth compatibility class delegates to createSoundFx', () => {
  const mock = makeMockAudioContext();
  const synth = new AudioSynth({ audioContextFactory: () => mock.ctx });
  assert.equal(synth.playClick(), true);
  synth.muted = true;
  assert.equal(synth.playFanfare(), false);
});

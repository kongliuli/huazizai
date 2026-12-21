/**
 * @shared-web/sound-fx
 * 零依赖轻量 Web Audio 音效合成器，从 09-mini-avg/app/shared/audio-synth.js 抽象。
 * 支持注入 audioContextFactory 以便在无浏览器的 Node 环境下进行单元测试。
 */

function defaultAudioContextFactory() {
  const AudioCtx = globalThis.window?.AudioContext || globalThis.window?.webkitAudioContext || globalThis.AudioContext;
  return AudioCtx ? new AudioCtx() : null;
}

export function createSoundFx({ audioContextFactory = defaultAudioContextFactory, muted = false } = {}) {
  let ctx = null;
  let isMuted = Boolean(muted);

  function ensureContext() {
    if (!ctx && typeof audioContextFactory === 'function') {
      ctx = audioContextFactory();
    }
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone({ type = 'sine', freqStart, freqEnd = null, gainPeak = 0.18, startOffset = 0, duration = 0.05 }) {
    if (isMuted) return false;
    const activeCtx = ensureContext();
    if (!activeCtx) return false;
    const now = activeCtx.currentTime + startOffset;
    const osc = activeCtx.createOscillator();
    const gain = activeCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(activeCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
    return true;
  }

  return {
    get muted() {
      return isMuted;
    },
    set muted(value) {
      isMuted = Boolean(value);
    },
    ensureContext,
    playClick() {
      return tone({ type: 'triangle', freqStart: 520, freqEnd: 140, gainPeak: 0.18, duration: 0.045 });
    },
    playWaterDrop() {
      return tone({ type: 'sine', freqStart: 280, freqEnd: 760, gainPeak: 0.22, duration: 0.16 });
    },
    playImpact() {
      return tone({ type: 'sawtooth', freqStart: 150, freqEnd: 38, gainPeak: 0.3, duration: 0.24 });
    },
    playFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      return notes.every((freq, idx) =>
        tone({ type: 'sine', freqStart: freq, gainPeak: 0.16, startOffset: idx * 0.08, duration: 0.35 })
      );
    },
  };
}

/**
 * 兼容旧版 09-mini-avg 的 AudioSynth 类接口。
 */
export class AudioSynth {
  constructor(options = {}) {
    this._fx = createSoundFx(options);
  }
  get muted() {
    return this._fx.muted;
  }
  set muted(value) {
    this._fx.muted = value;
  }
  ensureContext() {
    return this._fx.ensureContext();
  }
  playClick() {
    return this._fx.playClick();
  }
  playWaterDrop() {
    return this._fx.playWaterDrop();
  }
  playImpact() {
    return this._fx.playImpact();
  }
  playFanfare() {
    return this._fx.playFanfare();
  }
}

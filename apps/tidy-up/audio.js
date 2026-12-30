/**
 * 《随手归位》纯 Web Audio 合成音效模块（零外部音频依赖）
 * 支持 pickup、place、unlock、trash、error/deadlock、hint、clear 与静音切换。
 */

export function createAudioEngine(initialMuted = false) {
  let ctx = null;
  let muted = Boolean(initialMuted);

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.14, delay = 0) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration = 0.06, centerFreq = 1200, gainPeak = 0.12) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const length = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buf = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, now);
    filter.Q.setValueAtTime(1.6, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  return {
    isMuted: () => muted,
    setMuted(next) {
      muted = Boolean(next);
      return muted;
    },
    playPickup() {
      tone(380, 620, 0.075, 'triangle', 0.14);
    },
    playPlace() {
      tone(520, 780, 0.09, 'sine', 0.15, 0);
      tone(780, 960, 0.11, 'triangle', 0.11, 0.045);
    },
    playUnlock() {
      tone(523.25, 523.25, 0.09, 'triangle', 0.14, 0);
      tone(659.25, 659.25, 0.1, 'triangle', 0.14, 0.07);
      tone(783.99, 1046.5, 0.16, 'sine', 0.16, 0.14);
    },
    playTrash() {
      noiseBurst(0.085, 950, 0.16);
      tone(220, 110, 0.09, 'triangle', 0.1, 0.01);
    },
    playError() {
      tone(210, 150, 0.14, 'sawtooth', 0.11, 0);
      tone(160, 115, 0.16, 'sawtooth', 0.1, 0.11);
    },
    playHint() {
      tone(740, 880, 0.11, 'sine', 0.12, 0);
      tone(880, 1174, 0.14, 'sine', 0.11, 0.08);
    },
    playClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        tone(n, n, 0.18, 'triangle', 0.14, i * 0.08);
      });
    },
  };
}

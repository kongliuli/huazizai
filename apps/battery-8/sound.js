/**
 * 纯 WebAudio 合成音效引擎（零外部音频文件）
 * 自动遵守浏览器手势解锁策略，支持静音开关，不可用时静默降级。
 */

export class SoundEngine {
  constructor(initialMuted = false) {
    this.ctx = null;
    this.muted = Boolean(initialMuted);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  isMuted() {
    return this.muted;
  }

  ensureContext() {
    if (this.muted) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.12, gain = 0.08, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(gain, now + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // 忽略受限环境音频异常
    }
  }

  playTap() {
    this.tone({ freq: 620, endFreq: 420, type: 'triangle', duration: 0.055, gain: 0.05 });
  }

  playNotify() {
    this.tone({ freq: 880, type: 'sine', duration: 0.08, gain: 0.045, delay: 0 });
    this.tone({ freq: 1175, type: 'sine', duration: 0.12, gain: 0.045, delay: 0.075 });
  }

  playDrain() {
    this.tone({ freq: 340, endFreq: 165, type: 'sawtooth', duration: 0.18, gain: 0.045 });
  }

  playHeavySurge() {
    this.tone({ freq: 145, endFreq: 78, type: 'sawtooth', duration: 0.28, gain: 0.065, delay: 0 });
    this.tone({ freq: 520, endFreq: 210, type: 'square', duration: 0.16, gain: 0.035, delay: 0.04 });
  }

  playLowBatteryChime() {
    this.tone({ freq: 740, type: 'triangle', duration: 0.11, gain: 0.06, delay: 0 });
    this.tone({ freq: 520, type: 'triangle', duration: 0.16, gain: 0.06, delay: 0.12 });
  }

  playShutdown() {
    this.tone({ freq: 520, endFreq: 95, type: 'sine', duration: 0.45, gain: 0.08, delay: 0 });
    this.tone({ freq: 240, endFreq: 48, type: 'triangle', duration: 0.55, gain: 0.06, delay: 0.12 });
  }

  playVictory() {
    this.tone({ freq: 523.25, type: 'sine', duration: 0.14, gain: 0.06, delay: 0 });
    this.tone({ freq: 659.25, type: 'sine', duration: 0.14, gain: 0.06, delay: 0.1 });
    this.tone({ freq: 783.99, type: 'sine', duration: 0.24, gain: 0.07, delay: 0.2 });
  }
}

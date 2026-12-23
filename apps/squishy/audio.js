/**
 * 《脆皮捏捏工坊》纯 WebAudio 双耳立体声 ASMR 合成音效引擎
 * 零外部音频文件；严格遵循浏览器自动播放策略，仅在用户交互后按需创建/恢复 AudioContext。
 */

import { clamp, getTempById, getTrayById } from './core.js';

export class SquishyAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = false;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  isMuted() {
    return this.muted;
  }

  ensureContext() {
    if (this.muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.72;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this._createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createNoiseBuffer(ctx) {
    const length = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return buffer;
  }

  _connectPanner(ctx, pan) {
    const clampedPan = clamp(pan, -0.85, 0.85);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clampedPan;
      panner.connect(this.master);
      return panner;
    }
    return this.master;
  }

  /**
   * 播放脆壳开裂 / 酥碎双耳 ASMR
   */
  playCrackle({ pan = 0, intensity = 0.8, tempId = 'room', waxLayers = 2, count = 3 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const temp = getTempById(tempId);
    const now = ctx.currentTime;
    const bursts = Math.max(1, Math.min(8, Math.round(count)));

    for (let i = 0; i < bursts; i++) {
      const t = now + i * (0.018 + Math.random() * 0.024);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const baseFreq = (2100 + Math.random() * 2600) * temp.pitchMul * (1.12 - waxLayers * 0.07);
      bp.frequency.setValueAtTime(clamp(baseFreq, 700, 9500), t);
      bp.Q.setValueAtTime(3.2 + Math.random() * 5.0, t);

      const gain = ctx.createGain();
      const peak = clamp(intensity * (0.18 + Math.random() * 0.22), 0.05, 0.55);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032 + Math.random() * 0.028);

      const out = this._connectPanner(ctx, pan + (Math.random() - 0.5) * 0.35);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(out);

      const offset = Math.random() * 0.8;
      src.start(t, offset, 0.08);
    }
  }

  /**
   * 播放软芯按压/捏揉音效（Q 弹 / 奶油 / 水感）
   */
  playSquish({ pan = 0, feelId = 'bouncy', tempId = 'room', gestureId = 'poke', strength = 0.8 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const temp = getTempById(tempId);
    const now = ctx.currentTime;
    const out = this._connectPanner(ctx, pan);

    // 1. 低频软体气流/绵密摩擦
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const startCutoff = feelId === 'watery' ? 1150 : feelId === 'creamy' ? 620 : 880;
    lp.frequency.setValueAtTime(startCutoff * temp.pitchMul, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.16);

    const nGain = ctx.createGain();
    const peak = clamp(strength * (gestureId === 'press' ? 0.22 : 0.14), 0.04, 0.32);
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(out);
    noise.start(now, Math.random() * 0.5, 0.22);

    // 2. 弹性/水感气泡音
    const osc = ctx.createOscillator();
    osc.type = feelId === 'watery' ? 'sine' : 'triangle';
    const baseHz = (feelId === 'watery' ? 320 : feelId === 'creamy' ? 140 : 195) * temp.pitchMul;
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * (feelId === 'watery' ? 1.55 : 0.65), now + 0.11);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.exponentialRampToValueAtTime(0.1 * clamp(strength, 0.4, 1.2), now + 0.012);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(oGain);
    oGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /**
   * 播放剥壳掀片音效
   */
  playPeel({ pan = 0, tempId = 'room' } = {}) {
    this.playCrackle({ pan, intensity: 0.72, tempId, waxLayers: 1, count: 5 });
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const out = this._connectPanner(ctx, pan);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(out);
    src.start(now, Math.random() * 0.4, 0.16);
  }

  /**
   * 播放碎片落盘声（区分陶瓷盘 / 胡桃木 / 硅胶垫）
   */
  playTrayClink({ pan = 0, trayId = 'ceramic', strength = 0.7 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const tray = getTrayById(trayId);
    const { freq, q, decay } = tray.acoustics;
    const now = ctx.currentTime;
    const out = this._connectPanner(ctx, pan);

    const osc = ctx.createOscillator();
    osc.type = trayId === 'ceramic' ? 'sine' : 'triangle';
    const jitter = 0.92 + Math.random() * 0.18;
    osc.frequency.setValueAtTime(freq * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(freq * jitter * 0.82, now + decay);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * jitter, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    const peak = clamp(0.14 * strength, 0.02, 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + decay + 0.02);
  }

  /**
   * 播放重新淋蜡 / DIY 封蜡音效
   */
  playWaxDip() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const out = this._connectPanner(ctx, 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1450, now + 0.26);
    bp.Q.setValueAtTime(2.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now, 0.1, 0.34);
  }

  /**
   * 全碎结算：捏捏抛起时的轻盈气流感 + 最后一声清脆爆壳
   */
  playCompletionLaunch({ tempId = 'room' } = {}) {
    this.playCrackle({ pan: 0, intensity: 0.9, tempId, waxLayers: 1, count: 4 });
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const out = this._connectPanner(ctx, 0);

    // 轻盈上抛气流扫频
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(1680, now + 0.24);
    bp.Q.setValueAtTime(2.0, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.15, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    src.start(now, 0.05, 0.3);

    // 柔和升调弹性音
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.22);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.exponentialRampToValueAtTime(0.09, now + 0.03);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    osc.connect(oGain);
    oGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  /**
   * 全碎结算：砸盘压扁软体声 + 盘面共鸣 + 温暖五声音阶完成提示音
   */
  playCompletionImpact({ trayId = 'ceramic', feelId = 'bouncy', tempId = 'room' } = {}) {
    this.playTrayClink({ pan: 0, trayId, strength: 1.0 });
    this.playSquish({ pan: 0, feelId, tempId, gestureId: 'press', strength: 1.25 });

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const out = this._connectPanner(ctx, 0);

    // 1. 低频砸盘厚实闷响（thud）
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.24, now + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.21);

    // 2. 温暖治愈的五声音阶琶音（C5 - E5 - G5 - C6）
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((hz, idx) => {
      const t = now + 0.08 + idx * 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2600, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

      const pan = this._connectPanner(ctx, (idx - 1.5) * 0.22);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(pan);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}

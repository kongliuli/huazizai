/**
 * Procedural WebAudio API synthesizer for 《今天发疯额度》.
 * Zero external audio files; cleanly unlocks on first user gesture; never throws.
 */

const PENTATONIC_RATIOS = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5];

export class MadnessAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.chargeNodes = null;
    this.lastDragSoundMs = 0;
  }

  isMuted() {
    return this.muted;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    if (this.muted) {
      this.stopChargeHum();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  unlock() {
    if (this.muted) return false;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || this.ctx.state === 'closed') return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  /**
   * Rapid tap: combo-pitched percussive pop + bright overtone ping.
   */
  playTap(combo = 1, quota = 0) {
    if (!this._ready()) return;
    try {
      const now = this.ctx.currentTime;
      const step = PENTATONIC_RATIOS[(Math.max(1, combo) - 1) % PENTATONIC_RATIOS.length];
      const baseFreq = (240 + Math.min(120, quota) * 1.4) * step;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq * 1.35, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.045);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * Long-press charge hum: rising filtered harmonic drone.
   */
  startChargeHum() {
    if (!this._ready()) return;
    this.stopChargeHum();
    try {
      const now = this.ctx.currentTime;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      oscA.type = 'sawtooth';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(110, now);
      oscB.frequency.setValueAtTime(220, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(280, now);
      filter.Q.setValueAtTime(5.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.12);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      oscA.start(now);
      oscB.start(now);

      this.chargeNodes = { oscA, oscB, filter, gain };
    } catch {
      this.chargeNodes = null;
    }
  }

  updateChargeHum(progress = 0) {
    if (!this.chargeNodes || !this.ctx || this.muted) return;
    try {
      const p = Math.max(0, Math.min(1, progress));
      const now = this.ctx.currentTime;
      this.chargeNodes.oscA.frequency.setTargetAtTime(110 + p * 230, now, 0.04);
      this.chargeNodes.oscB.frequency.setTargetAtTime(220 + p * 460, now, 0.04);
      this.chargeNodes.filter.frequency.setTargetAtTime(300 + p * 2200, now, 0.04);
      this.chargeNodes.gain.gain.setTargetAtTime(0.09 + p * 0.12, now, 0.04);
    } catch {
      // Ignore
    }
  }

  stopChargeHum() {
    if (!this.chargeNodes) return;
    try {
      const { oscA, oscB, gain } = this.chargeNodes;
      if (this.ctx) {
        const now = this.ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.025);
        oscA.stop(now + 0.08);
        oscB.stop(now + 0.08);
      } else {
        oscA.stop();
        oscB.stop();
      }
    } catch {
      // Ignore
    }
    this.chargeNodes = null;
  }

  /**
   * Release of long-press charge: deep bass drop + harmonic burst.
   */
  playChargeRelease(power = 1) {
    this.stopChargeHum();
    if (!this._ready()) return;
    try {
      const now = this.ctx.currentTime;
      const p = Math.max(0.5, Math.min(2, power));

      // Sub-bass shockwave
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150 * p, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.32);

      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.32, now + 0.012);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);

      sub.connect(subGain);
      subGain.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 0.38);

      // Shimmering fifth chime
      [330, 495, 660].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * (0.9 + p * 0.15), now + idx * 0.02);
        g.gain.setValueAtTime(0.001, now + idx * 0.02);
        g.gain.linearRampToValueAtTime(0.09, now + idx * 0.02 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.32 + idx * 0.04);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now + idx * 0.02);
        osc.stop(now + 0.38 + idx * 0.04);
      });
    } catch {
      // Ignore
    }
  }

  /**
   * Left-right elastic drag: resonant pitch-bent wobble.
   */
  playDragWobble(stretchRatio = 0.5) {
    if (!this._ready()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastDragSoundMs < 95) return;
    this.lastDragSoundMs = nowMs;

    try {
      const now = this.ctx.currentTime;
      const mag = Math.min(1.5, Math.abs(stretchRatio));
      const startFreq = 180 + mag * 190;
      const endFreq = 140 + mag * 340;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 0.85, now + 0.18);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(startFreq * 2.4, now);
      filter.Q.setValueAtTime(6, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // Ignore
    }
  }

  /**
   * Fast swipe: filtered noise whoosh + high-velocity neon slice sweep.
   */
  playSwipe(speed = 1) {
    if (!this._ready()) return;
    try {
      const now = this.ctx.currentTime;
      const s = Math.max(0.7, Math.min(2.0, speed));

      // Filtered noise burst
      const bufferLen = Math.floor(this.ctx.sampleRate * 0.18);
      const buffer = this.ctx.createBuffer(1, bufferLen, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferLen; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferLen);
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520 * s, now);
      filter.frequency.exponentialRampToValueAtTime(2600 * s, now + 0.14);
      filter.Q.setValueAtTime(2.6, now);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.18, now + 0.025);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(now);

      // Neon slice sine sweep
      const slice = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      slice.type = 'sine';
      slice.frequency.setValueAtTime(980 * s, now);
      slice.frequency.exponentialRampToValueAtTime(280, now + 0.15);

      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(0.13, now + 0.012);
      sGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);

      slice.connect(sGain);
      sGain.connect(this.ctx.destination);
      slice.start(now);
      slice.stop(now + 0.17);
    } catch {
      // Ignore
    }
  }

  /**
   * Subtle countdown pulse in the final 3 seconds.
   */
  playCountdownTick(secondsLeft) {
    if (!this._ready()) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(secondsLeft <= 1 ? 880 : 660, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore
    }
  }

  /**
   * 20-second climax orb burst + reveal chord.
   */
  playClimaxBurst() {
    this.stopChargeHum();
    if (!this._ready()) return;
    try {
      const now = this.ctx.currentTime;

      // Deep boom
      const boom = this.ctx.createOscillator();
      const boomGain = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(180, now);
      boom.frequency.exponentialRampToValueAtTime(36, now + 0.55);
      boomGain.gain.setValueAtTime(0.001, now);
      boomGain.gain.linearRampToValueAtTime(0.35, now + 0.015);
      boomGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.6);
      boom.connect(boomGain);
      boomGain.connect(this.ctx.destination);
      boom.start(now);
      boom.stop(now + 0.62);

      // Crystalline reveal arpeggio
      const chord = [392, 493.88, 587.33, 783.99, 987.77];
      chord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t = now + 0.08 + i * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    } catch {
      // Ignore
    }
  }
}

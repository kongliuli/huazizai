/**
 * Zero-dependency WebAudio SFX synthesizer for 《老板来了》.
 * Unlocks safely on first user gesture and degrades gracefully if WebAudio is unavailable.
 */
export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!ctx) {
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function createNoiseBuffer(audioCtx, durationSec) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function playKeyClick(offsetSec = 0) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime + offsetSec;

    // Short filtered noise burst for mechanical keycap click
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 0.028);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400 + Math.random() * 600, now);
    filter.Q.setValueAtTime(2.5, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 0.03);

    // Subtle crisp switch ping
    const osc = audioCtx.createOscillator();
    const oscGain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100 + Math.random() * 180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.022);
    oscGain.gain.setValueAtTime(0.08, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    osc.connect(oscGain);
    oscGain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  function playTypingBurst() {
    for (let i = 0; i < 5; i += 1) {
      playKeyClick(i * 0.055);
    }
  }

  function playFootstep(intensity = 0.3) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const clamped = Math.max(0.1, Math.min(1, intensity));

    // Low corridor heel thump
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    const baseFreq = 92 + clamped * 38;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);

    const vol = 0.07 + clamped * 0.22;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.13);

    // Subtle floor tap click
    const tap = audioCtx.createBufferSource();
    tap.buffer = createNoiseBuffer(audioCtx, 0.035);
    const lpf = audioCtx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(600 + clamped * 900, now);
    const tapGain = audioCtx.createGain();
    tapGain.gain.setValueAtTime(vol * 0.45, now);
    tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    tap.connect(lpf);
    lpf.connect(tapGain);
    tapGain.connect(audioCtx.destination);
    tap.start(now);
    tap.stop(now + 0.04);
  }

  function playDrawerSlide() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 0.14);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.linearRampToValueAtTime(760, now + 0.13);
    filter.Q.setValueAtTime(1.6, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 0.15);
  }

  function playDrawerThud() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // Wooden latch rattle
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 0.06);
    const lpf = audioCtx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(950, now);
    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    noise.connect(lpf);
    lpf.connect(nGain);
    nGain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 0.065);
  }

  function playPhoneFlip() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    // Two quick plastic-on-wood clacks
    [0, 0.055].forEach((delay, idx) => {
      const t = now + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(idx === 0 ? 520 : 340, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.04);
      gain.gain.setValueAtTime(idx === 0 ? 0.12 : 0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.05);
    });
  }

  function playWindowSwoosh() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.18);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 0.16);
    const bpf = audioCtx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(1800, now);
    bpf.frequency.exponentialRampToValueAtTime(400, now + 0.16);
    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.12, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(bpf);
    bpf.connect(nGain);
    nGain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 0.17);
  }

  function playAlert(level = 1) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const beeps = level >= 3 ? 3 : level >= 2 ? 2 : 1;
    const freq = level >= 3 ? 980 : level >= 2 ? 820 : 660;

    for (let i = 0; i < beeps; i += 1) {
      const t = now + i * 0.095;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  function playVictory(endingId = 'master') {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const notes = endingId === 'perfect'
      ? [523.25, 659.25, 783.99, 1046.5]
      : endingId === 'narrow'
        ? [440, 554.37, 659.25, 880]
        : [493.88, 622.25, 739.99, 987.77];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  function playCaught() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const notes = [392, 369.99, 349.23, 277.18];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.14;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      if (idx === notes.length - 1) {
        osc.frequency.linearRampToValueAtTime(freq * 0.86, t + 0.36);
      }

      const lpf = audioCtx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(1100, t);

      const dur = idx === notes.length - 1 ? 0.38 : 0.12;
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  return {
    unlock,
    setMuted,
    isMuted,
    playKeyClick,
    playTypingBurst,
    playFootstep,
    playDrawerSlide,
    playDrawerThud,
    playPhoneFlip,
    playWindowSwoosh,
    playAlert,
    playVictory,
    playCaught,
  };
}

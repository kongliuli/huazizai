/**
 * Canvas 2D Plasma Emotion-Orb Engine + Shareable Result Card Renderer.
 * Pure native Canvas 2D — zero external dependencies.
 */

import { getMadnessTier } from './logic.mjs';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export class OrbEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 360;
    this.height = 360;
    this.dpr = 1;
    this.centerX = 180;
    this.centerY = 180;
    this.baseRadius = 92;

    this.reducedMotion = false;
    this.quota = 0;
    this.tier = getMadnessTier(0);

    // Physics state
    this.time = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.velScaleX = 0;
    this.velScaleY = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.velX = 0;
    this.velY = 0;
    this.rotation = 0;
    this.angularVel = 0;

    // Gesture states
    this.isCharging = false;
    this.chargeProgress = 0;
    this.isDragging = false;
    this.dragTargetX = 0;
    this.dragTargetY = 0;

    // Climax burst state
    this.bursting = false;
    this.burstProgress = 0;

    // Visual juice entities
    this.ripples = [];
    this.particles = [];
    this.slashes = [];
    this.shakeAmount = 0;
    this.flashAlpha = 0;

    this.rafId = null;
    this.lastFrameMs = 0;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    const changed =
      this.canvas.width !== pixelWidth ||
      this.canvas.height !== pixelHeight ||
      this.dpr !== dpr;
    this.dpr = dpr;
    this.width = rect.width;
    this.height = rect.height;
    if (changed) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    this.centerX = rect.width / 2;
    this.centerY = rect.height / 2;
    this.baseRadius = Math.max(66, Math.min(118, Math.min(rect.width, rect.height) * 0.27));
    return changed;
  }

  start() {
    if (this.rafId !== null) return;
    this.resize();
    this.lastFrameMs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  reset() {
    this.quota = 0;
    this.tier = getMadnessTier(0);
    this.scaleX = 1;
    this.scaleY = 1;
    this.velScaleX = 0;
    this.velScaleY = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.velX = 0;
    this.velY = 0;
    this.rotation = 0;
    this.angularVel = 0;
    this.isCharging = false;
    this.chargeProgress = 0;
    this.isDragging = false;
    this.dragTargetX = 0;
    this.dragTargetY = 0;
    this.bursting = false;
    this.burstProgress = 0;
    this.ripples = [];
    this.particles = [];
    this.slashes = [];
    this.shakeAmount = 0;
    this.flashAlpha = 0;
  }

  setQuota(quota) {
    this.quota = quota;
    this.tier = getMadnessTier(quota);
  }

  getOrbCenter() {
    return {
      x: this.centerX + this.offsetX,
      y: this.centerY + this.offsetY,
      radius: this.baseRadius,
    };
  }

  triggerTap(localX, localY, combo = 1) {
    const boost = Math.min(1.6, 1 + combo * 0.05);
    this.velScaleX += 2.6 * boost;
    this.velScaleY -= 2.4 * boost;
    this.addShake(4 + Math.min(8, this.quota * 0.08));

    const cx = localX ?? this.centerX;
    const cy = localY ?? this.centerY;
    this.ripples.push({
      x: cx,
      y: cy,
      radius: this.baseRadius * 0.45,
      maxRadius: this.baseRadius * (1.8 + boost * 0.35),
      alpha: 0.9,
      width: 3.5,
      color: this.tier.primary,
    });

    this.spawnParticles(cx, cy, 12 + Math.min(12, combo), {
      speedMin: 110,
      speedMax: 290,
      color: this.tier.primary,
      secondary: this.tier.secondary,
    });
  }

  setCharging(active, progress = 0) {
    this.isCharging = active;
    this.chargeProgress = Math.max(0, Math.min(1, progress));
    if (active && Math.random() < 0.72) {
      // Inward energy particles
      const angle = Math.random() * Math.PI * 2;
      const dist = this.baseRadius * (1.7 + Math.random() * 0.9);
      const sx = this.centerX + Math.cos(angle) * dist;
      const sy = this.centerY + Math.sin(angle) * dist;
      const speed = 150 + this.chargeProgress * 220;
      this.particles.push({
        x: sx,
        y: sy,
        vx: -Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed,
        size: 2.2 + Math.random() * 2.8,
        life: 0.42,
        maxLife: 0.42,
        color: this.tier.secondary,
        inward: true,
      });
    }
  }

  triggerChargeBurst(power = 1) {
    this.isCharging = false;
    this.chargeProgress = 0;
    this.velScaleX += 5.4 * power;
    this.velScaleY += 5.4 * power;
    this.flashAlpha = Math.min(0.45, 0.22 * power);
    this.addShake(11 * power);

    this.ripples.push({
      x: this.centerX,
      y: this.centerY,
      radius: this.baseRadius * 0.55,
      maxRadius: this.baseRadius * (2.6 + power * 0.6),
      alpha: 1,
      width: 6,
      color: this.tier.core,
    });
    this.ripples.push({
      x: this.centerX,
      y: this.centerY,
      radius: this.baseRadius * 0.35,
      maxRadius: this.baseRadius * (2.1 + power * 0.4),
      alpha: 0.85,
      width: 3,
      color: this.tier.secondary,
    });

    this.spawnParticles(this.centerX, this.centerY, Math.round(28 + power * 18), {
      speedMin: 160,
      speedMax: 440,
      color: this.tier.core,
      secondary: this.tier.primary,
    });
  }

  setDrag(active, dx = 0, dy = 0) {
    this.isDragging = active;
    if (active) {
      const maxPull = this.baseRadius * 1.15;
      this.dragTargetX = Math.max(-maxPull, Math.min(maxPull, dx * 0.65));
      this.dragTargetY = Math.max(-maxPull * 0.45, Math.min(maxPull * 0.45, dy * 0.35));

      if (Math.abs(dx) > 16 && Math.random() < 0.55) {
        this.spawnParticles(
          this.centerX + this.offsetX,
          this.centerY + this.offsetY,
          3,
          {
            speedMin: 60,
            speedMax: 160,
            color: '#22d3ee',
            secondary: this.tier.primary,
          },
        );
      }
    } else {
      // Spring snapback impulse
      this.velX -= this.offsetX * 5.2;
      this.velY -= this.offsetY * 4.5;
      this.velScaleX += 2.2;
      this.velScaleY -= 1.8;
      this.addShake(5);
      this.dragTargetX = 0;
      this.dragTargetY = 0;
    }
  }

  triggerSwipe(startX, startY, endX, endY, speed = 1) {
    const dx = endX - startX;
    const dy = endY - startY;
    const angle = Math.atan2(dy, dx);
    const dir = dx >= 0 ? 1 : -1;

    this.angularVel += dir * (8 + speed * 5);
    this.velScaleX += Math.abs(Math.cos(angle)) * 3.2;
    this.velScaleY += Math.abs(Math.sin(angle)) * 3.2;
    this.addShake(7 + speed * 3);

    this.slashes.push({
      x1: startX,
      y1: startY,
      x2: endX,
      y2: endY,
      life: 0.34,
      maxLife: 0.34,
      color: '#facc15',
      secondary: this.tier.primary,
    });

    // Directional particle spray
    const count = Math.round(18 + speed * 8);
    for (let i = 0; i < count; i += 1) {
      const spread = (Math.random() - 0.5) * 0.7;
      const spd = 200 + Math.random() * 340 * speed;
      const t = Math.random();
      this.particles.push({
        x: startX + dx * t,
        y: startY + dy * t,
        vx: Math.cos(angle + spread) * spd,
        vy: Math.sin(angle + spread) * spd,
        size: 2.2 + Math.random() * 3.4,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color: i % 2 === 0 ? '#facc15' : this.tier.primary,
      });
    }
  }

  triggerClimaxBurst() {
    this.isCharging = false;
    this.isDragging = false;
    this.bursting = true;
    this.burstProgress = 0;
    this.flashAlpha = 0.65;
    this.addShake(18);

    this.ripples.push({
      x: this.centerX,
      y: this.centerY,
      radius: this.baseRadius * 0.4,
      maxRadius: Math.max(this.width, this.height) * 0.75,
      alpha: 1,
      width: 8,
      color: '#ffffff',
    });
    this.ripples.push({
      x: this.centerX,
      y: this.centerY,
      radius: this.baseRadius * 0.2,
      maxRadius: Math.max(this.width, this.height) * 0.6,
      alpha: 0.9,
      width: 5,
      color: this.tier.primary,
    });

    this.spawnParticles(this.centerX, this.centerY, 72, {
      speedMin: 180,
      speedMax: 620,
      color: this.tier.primary,
      secondary: this.tier.secondary,
    });
  }

  addShake(amount) {
    if (this.reducedMotion) return;
    this.shakeAmount = Math.min(20, Math.max(this.shakeAmount, amount));
  }

  spawnParticles(x, y, count, opts) {
    const maxTotal = 160;
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= maxTotal) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spd = opts.speedMin + Math.random() * (opts.speedMax - opts.speedMin);
      const life = 0.35 + Math.random() * 0.42;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 2 + Math.random() * 3.6,
        life,
        maxLife: life,
        color: i % 2 === 0 ? opts.color : opts.secondary,
      });
    }
  }

  update(dt) {
    this.time += dt;

    // Spring physics for squash & stretch
    const targetScaleX = this.isCharging
      ? 1 - this.chargeProgress * 0.26
      : this.isDragging
        ? 1 + Math.min(0.42, Math.abs(this.offsetX) / (this.baseRadius * 2.1))
        : 1;
    const targetScaleY = this.isCharging
      ? 1 - this.chargeProgress * 0.26
      : this.isDragging
        ? 1 - Math.min(0.24, Math.abs(this.offsetX) / (this.baseRadius * 3.4))
        : 1;

    const stiffness = 140;
    const damping = 12;
    this.velScaleX += ((targetScaleX - this.scaleX) * stiffness - this.velScaleX * damping) * dt;
    this.velScaleY += ((targetScaleY - this.scaleY) * stiffness - this.velScaleY * damping) * dt;
    this.scaleX = Math.max(0.55, Math.min(1.65, this.scaleX + this.velScaleX * dt));
    this.scaleY = Math.max(0.55, Math.min(1.65, this.scaleY + this.velScaleY * dt));

    // Position spring (for elastic drag)
    if (this.isDragging) {
      this.offsetX += (this.dragTargetX - this.offsetX) * Math.min(1, dt * 18);
      this.offsetY += (this.dragTargetY - this.offsetY) * Math.min(1, dt * 18);
      this.velX = 0;
      this.velY = 0;
    } else {
      this.velX += (-this.offsetX * 150 - this.velX * 11) * dt;
      this.velY += (-this.offsetY * 150 - this.velY * 11) * dt;
      this.offsetX += this.velX * dt;
      this.offsetY += this.velY * dt;
    }

    // Spin decay
    this.rotation += this.angularVel * dt;
    this.angularVel *= Math.pow(0.06, dt);

    // Climax burst progression
    if (this.bursting) {
      this.burstProgress = Math.min(1, this.burstProgress + dt * 1.1);
    }

    // Shake & flash decay
    this.shakeAmount *= Math.pow(0.002, dt);
    if (this.shakeAmount < 0.2) this.shakeAmount = 0;
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.6);

    // Ripples
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      const r = this.ripples[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 6.5) + 40 * dt;
      r.alpha -= dt * 1.65;
      if (r.alpha <= 0.01) {
        this.ripples.splice(i, 1);
      }
    }

    // Slashes
    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.slashes.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.inward) {
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
      }
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // Screen shake offset
    const shakeX = this.shakeAmount > 0 ? (Math.random() - 0.5) * this.shakeAmount * 2 : 0;
    const shakeY = this.shakeAmount > 0 ? (Math.random() - 0.5) * this.shakeAmount * 2 : 0;
    ctx.translate(shakeX, shakeY);

    const cx = this.centerX + this.offsetX;
    const cy = this.centerY + this.offsetY;

    // Charge tremble
    const trembleAmp = this.isCharging && !this.reducedMotion ? 1.5 + this.chargeProgress * 6.5 : 0;
    const tx = trembleAmp ? (Math.random() - 0.5) * trembleAmp * 2 : 0;
    const ty = trembleAmp ? (Math.random() - 0.5) * trembleAmp * 2 : 0;

    // Ambient plasma aura
    const auraR = this.baseRadius * (2.35 + (this.quota / 120) * 0.55);
    const aura = ctx.createRadialGradient(cx, cy, this.baseRadius * 0.2, cx, cy, auraR);
    aura.addColorStop(0, rgba(this.tier.primary, 0.34));
    aura.addColorStop(0.55, rgba(this.tier.secondary, 0.14));
    aura.addColorStop(1, 'rgba(9, 9, 18, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Rubber-band tether when dragging
    if (this.isDragging && Math.hypot(this.offsetX, this.offsetY) > 10) {
      ctx.save();
      ctx.strokeStyle = rgba('#22d3ee', 0.45);
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.centerX, this.centerY);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.restore();
    }

    // Ripples
    for (const r of this.ripples) {
      ctx.save();
      ctx.strokeStyle = rgba(r.color, Math.max(0, r.alpha));
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Main Plasma Emotion Orb (fades/expands during climax burst)
    const orbAlpha = this.bursting ? Math.max(0, 1 - this.burstProgress * 1.45) : 1;
    if (orbAlpha > 0.01) {
      this._drawPlasmaOrb(ctx, cx + tx, cy + ty, orbAlpha);
    }

    // Directional swipe slashes
    for (const s of this.slashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createLinearGradient(s.x1, s.y1, s.x2, s.y2);
      grad.addColorStop(0, rgba(s.secondary, 0));
      grad.addColorStop(0.45, rgba(s.color, alpha));
      grad.addColorStop(1, rgba('#ffffff', alpha));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 10 * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = rgba(p.color, alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle flash overlay
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = rgba(this.tier.core, this.flashAlpha * (this.reducedMotion ? 0.35 : 1));
      ctx.fillRect(-24, -24, this.width + 48, this.height + 48);
    }

    ctx.restore();
  }

  _drawPlasmaOrb(ctx, x, y, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(this.rotation);

    const burstScale = this.bursting ? 1 + this.burstProgress * 1.15 : 1;
    ctx.scale(this.scaleX * burstScale, this.scaleY * burstScale);

    const energyFactor = Math.min(1.2, this.quota / 100);
    const wobbleSpeed = this.reducedMotion ? 0.9 : 2.2 + energyFactor * 3.4;
    const wobbleAmp = this.reducedMotion ? 2.5 : 4.5 + energyFactor * 7.5 + this.chargeProgress * 5;
    const r = this.baseRadius;

    // Outer plasma membrane
    this._traceOrganicBlob(ctx, r * 1.07, wobbleAmp, wobbleSpeed, 0);
    const outerGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.2);
    outerGrad.addColorStop(0, rgba(this.tier.core, 0.92));
    outerGrad.addColorStop(0.45, rgba(this.tier.primary, 0.85));
    outerGrad.addColorStop(0.85, rgba(this.tier.secondary, 0.55));
    outerGrad.addColorStop(1, rgba(this.tier.secondary, 0));
    ctx.fillStyle = outerGrad;
    ctx.fill();

    // Additive plasma filament ring 1
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this._traceOrganicBlob(ctx, r * 0.94, wobbleAmp * 1.2, wobbleSpeed * 1.35, 1.7);
    ctx.strokeStyle = rgba(this.tier.primary, 0.72);
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Additive plasma filament ring 2
    this._traceOrganicBlob(ctx, r * 0.76, wobbleAmp * 0.85, -wobbleSpeed * 1.1, 3.1);
    ctx.strokeStyle = rgba(this.tier.secondary, 0.65);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Luminous inner core
    const coreR = r * (0.48 + this.chargeProgress * 0.24);
    const coreGrad = ctx.createRadialGradient(-coreR * 0.25, -coreR * 0.25, 2, 0, 0, coreR);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.45, rgba(this.tier.core, 0.85));
    coreGrad.addColorStop(1, rgba(this.tier.primary, 0));
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Charge ring indicator
    if (this.isCharging && this.chargeProgress > 0.02) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.chargeProgress);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }

  _traceOrganicBlob(ctx, radius, amp, speed, phase) {
    const steps = 64;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const theta = (i / steps) * Math.PI * 2;
      const wave =
        Math.sin(theta * 3 + this.time * speed + phase) * amp * 0.55 +
        Math.cos(theta * 5 - this.time * speed * 1.25 + phase) * amp * 0.35 +
        Math.sin(theta * 7 + this.time * speed * 0.8) * amp * 0.15;
      const rad = radius + wave;
      const px = Math.cos(theta) * rad;
      const py = Math.sin(theta) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}

/**
 * Renders a crisp 1080x1440 shareable PNG result card onto an offscreen canvas.
 */
export function renderShareCardCanvas(summary) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d');

  const accent = summary.ending.accentColor;
  const secondary = summary.ending.secondaryColor;

  // Dark neo-pop background
  const bg = ctx.createLinearGradient(0, 0, 1080, 1440);
  bg.addColorStop(0, '#090913');
  bg.addColorStop(0.5, '#120d22');
  bg.addColorStop(1, '#080b16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1440);

  // Ambient glows
  const g1 = ctx.createRadialGradient(540, 410, 40, 540, 410, 440);
  g1.addColorStop(0, rgba(accent, 0.34));
  g1.addColorStop(0.55, rgba(secondary, 0.14));
  g1.addColorStop(1, 'rgba(9,9,19,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 1080, 900);

  // Outer card frame
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(56, 56, 968, 1328, 42);
  ctx.stroke();

  // Header metadata
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 28px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText('今天发疯额度 · 20 秒情绪释放报告', 108, 132);
  ctx.textAlign = 'right';
  ctx.fillText(summary.date, 972, 132);
  ctx.textAlign = 'left';

  // Stylized Plasma Orb Emblem
  const ox = 540;
  const oy = 385;
  const or = 142;
  const orbGrad = ctx.createRadialGradient(ox - 34, oy - 34, 16, ox, oy, or * 1.15);
  orbGrad.addColorStop(0, '#ffffff');
  orbGrad.addColorStop(0.35, accent);
  orbGrad.addColorStop(0.8, secondary);
  orbGrad.addColorStop(1, 'rgba(9,9,19,0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(ox, oy, or * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Orbit rings around orb
  ctx.strokeStyle = rgba(accent, 0.55);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ox, oy, or * 1.48, or * 0.56, -0.26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = rgba(secondary, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ox, oy, or * 1.35, or * 0.48, 0.34, 0, Math.PI * 2);
  ctx.stroke();

  // Quota number inside orb
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${summary.quota}%`, ox, oy + 26);

  // Dominant style pill
  const badgeText = `主导流派 · ${summary.dominant.badge}`;
  ctx.font = '600 28px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  const badgeWidth = Math.max(300, ctx.measureText(badgeText).width + 64);
  ctx.fillStyle = rgba(accent, 0.22);
  ctx.strokeStyle = rgba(accent, 0.65);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(ox - badgeWidth / 2, 578, badgeWidth, 56, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(badgeText, ox, 616);

  // Ending Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 66px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText(summary.ending.title, ox, 722);

  // Subtitle
  ctx.fillStyle = rgba(accent, 0.95);
  ctx.font = '600 30px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText(summary.ending.subtitle, ox, 778);

  // Wrapped witty copy
  ctx.fillStyle = 'rgba(236, 240, 255, 0.84)';
  ctx.font = '400 28px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  const lines = wrapText(ctx, summary.ending.copy, 820);
  lines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, ox, 844 + idx * 44);
  });

  // 4-Gesture Breakdown Box
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(108, 1004, 864, 260, 28);
  ctx.fill();
  ctx.stroke();

  summary.breakdown.forEach((item, idx) => {
    const rowY = 1060 + idx * 54;
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 26px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
    ctx.fillText(item.label, 148, rowY);

    // Progress bar background
    const barX = 310;
    const barW = 460;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(barX, rowY - 18, barW, 18, 9);
    ctx.fill();

    // Progress bar fill
    const fillW = Math.max(item.count > 0 ? 18 : 0, (barW * item.share) / 100);
    if (fillW > 0) {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.roundRect(barX, rowY - 18, fillW, 18, 9);
      ctx.fill();
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(`${item.count} 次 · ${item.share}%`, 932, rowY);
    ctx.textAlign = 'left';
  });

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.46)';
  ctx.font = '500 24px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText(`总能量 ${summary.totalEnergy} · 最高连点 x${summary.maxCombo}`, 108, 1334);
  ctx.textAlign = 'right';
  ctx.fillText('化自在 · 今天发疯额度', 972, 1334);

  return canvas;
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let current = '';
  for (const ch of text) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

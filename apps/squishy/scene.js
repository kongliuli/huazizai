/**
 * 《脆皮捏捏工坊》Three.js 程序化 3D 软体与四态碎壳物理引擎（全量升级版）
 * 零外部贴图/模型依赖：所有造型几何、托盘/桌面材质、多阶段裂纹贴图、撒料、落地碎块与结算粒子均在本地程序化生成。
 */

import * as THREE from './vendor/three.module.min.js';
import {
  SHARD_WORLD,
  applyShellImpact,
  clamp,
  computeEffectivePhysics,
  createCompletionState,
  deriveShellState,
  getShardSupportY,
  getTrayById,
  resetCompletionState,
  stepCompletionSequence,
  stepShardPhysics,
  triggerCompletionSequence,
} from './core.js';

function createProceduralTableTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 260);
  grad.addColorStop(0, '#f3e9dc');
  grad.addColorStop(0.6, '#e8dac8');
  grad.addColorStop(1, '#dac8b2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // 柔和亚麻桌布微纹理
  ctx.strokeStyle = 'rgba(130, 104, 82, 0.045)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralTrayTexture(trayId) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tray = getTrayById(trayId);

  ctx.fillStyle = tray.baseColor;
  ctx.fillRect(0, 0, 512, 512);

  if (trayId === 'walnut') {
    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.017) * 8;
      const shade = 12 + Math.floor(Math.abs(Math.sin((y + wave) * 0.07)) * 28);
      ctx.fillStyle = `rgba(34, 18, 9, ${(shade / 100).toFixed(3)})`;
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = 'rgba(155, 108, 70, 0.25)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 32; i++) {
      ctx.beginPath();
      const sy = i * 17;
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(170, sy + Math.sin(i) * 16, 340, sy - Math.cos(i) * 14, 512, sy + 6);
      ctx.stroke();
    }
  } else if (trayId === 'ceramic') {
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
    grad.addColorStop(0, '#fdfbf7');
    grad.addColorStop(0.65, '#f4ede1');
    grad.addColorStop(0.9, '#e2d6c3');
    grad.addColorStop(1, '#d1bfa6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // 细腻窑变圈纹与手工釉点
    ctx.strokeStyle = 'rgba(164, 140, 114, 0.12)';
    ctx.lineWidth = 2;
    for (let r = 64; r <= 228; r += 42) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 320; i++) {
      const x = (i * 73 + 19) % 512;
      const y = (i * 137 + 41) % 512;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(120, 96, 74, 0.11)' : 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else {
    const grad = ctx.createRadialGradient(256, 256, 26, 256, 256, 260);
    grad.addColorStop(0, '#e6d5ca');
    grad.addColorStop(1, '#cab1a3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(105, 80, 68, 0.15)';
    for (let y = 12; y < 512; y += 16) {
      for (let x = 12; x < 512; x += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCoreTexture(config) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, config.coreColorA);
  grad.addColorStop(0.54, config.coreColorB);
  grad.addColorStop(1, config.coreColorA);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // 细腻软糯表面微颗粒感
  for (let i = 0; i < 420; i++) {
    const x = (i * 101 + 23) % 512;
    const y = (i * 163 + 11) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.12)' : 'rgba(90, 55, 35, 0.045)';
    ctx.fillRect(x, y, 2, 2);
  }

  if (config.shape === 'pineapple-bun') {
    ctx.strokeStyle = 'rgba(155, 88, 22, 0.34)';
    ctx.lineWidth = 6;
    for (let i = -512; i < 1024; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 512, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
    }
  } else if (config.shape === 'sweet-potato') {
    ctx.fillStyle = 'rgba(255, 198, 72, 0.3)';
    for (let i = 0; i < 38; i++) {
      const y = (i * 16) % 512;
      ctx.fillRect(0, y, 512, 3);
    }
  } else if (config.shape === 'peach') {
    const blush = ctx.createRadialGradient(256, 165, 20, 256, 210, 220);
    blush.addColorStop(0, 'rgba(255, 82, 120, 0.56)');
    blush.addColorStop(0.58, 'rgba(255, 148, 170, 0.2)');
    blush.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(0, 0, 512, 512);
  } else if (config.shape === 'slime') {
    for (let i = 0; i < 110; i++) {
      const x = (i * 89 + 17) % 512;
      const y = (i * 151 + 29) % 512;
      const r = 2 + (i % 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (config.lavaFilling) {
    const lava = ctx.createRadialGradient(256, 215, 14, 256, 215, 155);
    lava.addColorStop(0, config.lavaColor);
    lava.addColorStop(0.52, `${config.lavaColor}99`);
    lava.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lava;
    ctx.fillRect(0, 0, 512, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShapeGeometry(shapeId, scale = 1) {
  let geo;
  if (shapeId === 'donut') {
    geo = new THREE.TorusGeometry(0.92 * scale, 0.43 * scale, 32, 56);
    geo.rotateX(Math.PI / 2);
  } else {
    geo = new THREE.SphereGeometry(1.18 * scale, 48, 36);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      if (shapeId === 'mochi') {
        y *= 0.74;
        if (y < -0.35 * scale) {
          y = -0.35 * scale + (y + 0.35 * scale) * 0.45;
        }
        const widen = 1 + Math.max(0, -y) * 0.17;
        x *= widen;
        z *= widen;
      } else if (shapeId === 'peach') {
        const ny = y / (1.18 * scale);
        if (ny > 0.25) {
          const tip = Math.pow(ny - 0.25, 1.45) * 0.42;
          y += tip * scale;
          x *= 1 - tip * 0.42;
          z *= 1 - tip * 0.42;
        }
        const cleft = Math.exp(-Math.pow(x / (0.28 * scale), 2)) * (z > 0 ? 0.16 * scale : 0.04 * scale);
        z -= cleft * (1 - Math.abs(ny) * 0.5);
        y *= 0.94;
      } else if (shapeId === 'sweet-potato') {
        x *= 1.38;
        y *= 0.66;
        z *= 0.76;
        const nx = x / (1.62 * scale);
        const taper = Math.max(0.42, 1 - Math.pow(nx, 2) * 0.52);
        y *= taper;
        z *= taper;
        y += Math.sin(x * 3.1) * 0.04 * scale;
      } else if (shapeId === 'pineapple-bun') {
        y *= 0.78;
        if (y < -0.22 * scale) {
          y = -0.22 * scale + (y + 0.22 * scale) * 0.35;
        }
        if (y > 0) {
          const ridge = Math.sin((x + z) * 9.5) * Math.sin((x - z) * 9.5) * 0.028 * scale;
          x += (x / 1.2) * ridge;
          y += ridge * 1.1;
          z += (z / 1.2) * ridge;
        }
      } else if (shapeId === 'slime') {
        y *= 0.78;
        const skirt = 1 + Math.max(0, -y / scale) * 0.26;
        x *= skirt;
        z *= skirt;
        if (y < -0.45 * scale) {
          y = -0.45 * scale + (y + 0.45 * scale) * 0.3;
        }
      }

      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
  }
  geo.computeBoundingBox();
  return geo;
}

export class SquishySceneEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.webglAvailable = true;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.config = null;
    this.feelId = 'bouncy';
    this.tempId = 'room';
    this.trayId = 'ceramic';
    this.gestureId = 'poke';

    this.integrity = 100;
    this.crackMarks = [];
    this.peelHoles = [];
    this.shards = [];
    this.burstParticles = [];
    this.completion = createCompletionState();

    // 整体软体弹性压扁与微倾弹簧（与顶点级形变叠加）
    this.bodySquash = 0;
    this.bodySquashVel = 0;
    this.bodyTiltX = 0;
    this.bodyTiltZ = 0;
    this.bodyTiltVelX = 0;
    this.bodyTiltVelZ = 0;

    this.coreLocalBaseY = 0.58;
    this.cameraAngle = 0.42;
    this.targetCameraAngle = 0.42;
    this.cameraPitch = 0.52;
    this.cameraRadius = 5.45;

    this.isPointerDown = false;
    this.pointerMode = null; // 'squish' | 'orbit'
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.lastDragDeformAt = 0;
    this.lastDragDamageAt = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this.rafId = null;
    this._boundAnimate = () => this._animate();

    this.initialized = false;
    this.disposed = false;
    this.coreDirty = false;
    this.shellDirty = false;
    this._idleTime = 0;

    this.restPositions = null;
    this.velocities = null;
    this.shellRestPositions = null;
    this.shellVelocities = null;
  }

  init() {
    if (this.initialized || this.disposed) return this.webglAvailable;
    this.initialized = true;
    this._initThree();
    if (this.webglAvailable) {
      this._applyTemperatureLight();
      if (this.config) {
        this.loadVisualConfig(this.config, { resetIntegrity: false });
      } else {
        this._requestRender();
      }
    }
    return this.webglAvailable;
  }

  _initThree() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.webglAvailable = false;
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 45);
    this._updateCameraPosition();

    // 层次化摄影棚布光（天光 + 主柔光 + 次表面轮廓背光 + 侧补光）
    const hemi = new THREE.HemisphereLight(0xfffcf6, 0xcab299, 1.12);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff6e8, 1.55);
    key.position.set(3.8, 6.6, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 18;
    key.shadow.camera.left = -4.2;
    key.shadow.camera.right = 4.2;
    key.shadow.camera.top = 4.2;
    key.shadow.camera.bottom = -4.2;
    key.shadow.bias = -0.0004;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xffdfc8, 0.82);
    rim.position.set(-4.4, 3.6, -3.8);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0xedf4ff, 0.34);
    fill.position.set(-3.2, 1.8, 3.6);
    this.scene.add(fill);

    // 温度氛围补光（冷藏冰蓝 / 捂热暖橘）
    this.tempLight = new THREE.PointLight(0xd9f3ff, 0, 10);
    this.tempLight.position.set(0.4, 3.2, 2.4);
    this.scene.add(this.tempLight);

    // 真实桌面平面（y = TABLE_SURFACE_Y = -1.05），承接滑出托盘的碎块与投影
    const tableTex = createProceduralTableTexture();
    const tableGeo = new THREE.CircleGeometry(7.2, 64);
    tableGeo.rotateX(-Math.PI / 2);
    const tableMat = new THREE.MeshStandardMaterial({
      map: tableTex,
      roughness: 0.88,
      metalness: 0.0,
    });
    this.tableMesh = new THREE.Mesh(tableGeo, tableMat);
    this.tableMesh.position.y = SHARD_WORLD.TABLE_SURFACE_Y;
    this.tableMesh.receiveShadow = true;
    this.scene.add(this.tableMesh);

    this.trayGroup = new THREE.Group();
    this.scene.add(this.trayGroup);

    // 以托盘顶面为原点的贴地枢轴，确保压扁/回弹/抛起落地时底部始终紧贴盘面
    this.squishyPivot = new THREE.Group();
    this.squishyPivot.position.y = SHARD_WORLD.TRAY_SURFACE_Y;
    this.scene.add(this.squishyPivot);

    this.toppingGroup = new THREE.Group();
    this.squishyPivot.add(this.toppingGroup);

    this.shardGroup = new THREE.Group();
    this.scene.add(this.shardGroup);

    this.burstGroup = new THREE.Group();
    this.scene.add(this.burstGroup);

    // 裂纹与剥壳动态 Canvas 贴图
    this.crackCanvas = document.createElement('canvas');
    this.crackCanvas.width = 512;
    this.crackCanvas.height = 512;
    this.crackCtx = this.crackCanvas.getContext('2d');
    this.crackAlphaTex = new THREE.CanvasTexture(this.crackCanvas);

    this.crackColorCanvas = document.createElement('canvas');
    this.crackColorCanvas.width = 512;
    this.crackColorCanvas.height = 512;
    this.crackColorCtx = this.crackColorCanvas.getContext('2d');
    this.crackColorTex = new THREE.CanvasTexture(this.crackColorCanvas);
    this.crackColorTex.colorSpace = THREE.SRGBColorSpace;

    this._buildTray(this.trayId);
    this._bindEvents();
    this.resize();
    this._requestRender();
  }

  _buildTray(trayId) {
    while (this.trayGroup.children.length > 0) {
      const child = this.trayGroup.children.pop();
      child.geometry?.dispose?.();
      if (child.material?.map) child.material.map.dispose();
      child.material?.dispose?.();
    }

    const tray = getTrayById(trayId);
    const tex = createProceduralTrayTexture(trayId);

    // 托盘底面：高度 0.18，中心在 -0.96 -> 顶面精确位于 -0.87 (SHARD_WORLD.TRAY_SURFACE_Y)，底面位于 -1.05 (TABLE_SURFACE_Y)
    const baseGeo = new THREE.CylinderGeometry(2.14, 2.0, 0.18, 64);
    const baseMat = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: tray.roughness,
      metalness: tray.metalness,
      clearcoat: trayId === 'ceramic' ? 0.65 : trayId === 'walnut' ? 0.24 : 0.04,
      clearcoatRoughness: trayId === 'ceramic' ? 0.16 : 0.42,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.96;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    this.trayGroup.add(baseMesh);

    // 托盘微翘沿边
    const rimGeo = new THREE.TorusGeometry(2.08, 0.085, 20, 72);
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(tray.rimColor),
      roughness: Math.max(0.14, tray.roughness - 0.05),
      metalness: tray.metalness,
      clearcoat: trayId === 'ceramic' ? 0.72 : trayId === 'walnut' ? 0.2 : 0.04,
      clearcoatRoughness: 0.18,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = SHARD_WORLD.TRAY_SURFACE_Y;
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    this.trayGroup.add(rimMesh);
  }

  setTray(trayId) {
    this.trayId = trayId;
    if (!this.initialized || !this.webglAvailable) return;
    this._buildTray(trayId);
    this._requestRender();
  }

  setGesture(gestureId) {
    this.gestureId = gestureId;
  }

  _applyCoreMaterialFeel() {
    if (!this.coreMesh) return;
    const mat = this.coreMesh.material;
    const isSlime = this.config?.shape === 'slime';
    if (this.feelId === 'watery') {
      mat.roughness = 0.12;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.08;
      mat.sheen = 0.35;
      mat.sheenRoughness = 0.25;
      mat.transmission = isSlime ? 0.44 : 0.12;
      mat.thickness = isSlime ? 1.2 : 0.45;
    } else if (this.feelId === 'creamy') {
      mat.roughness = 0.6;
      mat.clearcoat = 0.14;
      mat.clearcoatRoughness = 0.48;
      mat.sheen = 0.52;
      mat.sheenRoughness = 0.72;
      mat.transmission = isSlime ? 0.18 : 0.0;
      mat.thickness = 0.25;
    } else {
      mat.roughness = 0.28;
      mat.clearcoat = 0.54;
      mat.clearcoatRoughness = 0.18;
      mat.sheen = 0.32;
      mat.sheenRoughness = 0.42;
      mat.transmission = isSlime ? 0.32 : 0.0;
      mat.thickness = isSlime ? 0.95 : 0.2;
    }
    mat.needsUpdate = true;
  }

  setFeel(feelId) {
    this.feelId = feelId;
    if (!this.initialized || !this.webglAvailable) return;
    this._applyCoreMaterialFeel();
    this._requestRender();
  }

  _applyTemperatureLight() {
    if (!this.tempLight) return;
    if (this.tempId === 'cold') {
      this.tempLight.color.setHex(0xbbe9ff);
      this.tempLight.intensity = 1.35;
    } else if (this.tempId === 'warm') {
      this.tempLight.color.setHex(0xffc78e);
      this.tempLight.intensity = 1.05;
    } else {
      this.tempLight.intensity = 0;
    }
  }

  setTemperature(tempId) {
    this.tempId = tempId;
    if (!this.initialized || !this.webglAvailable) return;
    this._applyTemperatureLight();
    this._redrawCrackTextures();
    this._updateShellMaterialAppearance();
    this._requestRender();
  }

  loadVisualConfig(config, { resetIntegrity = true } = {}) {
    this.config = { ...config };
    if (resetIntegrity) {
      this.integrity = 100;
      this.crackMarks = [];
      this.peelHoles = [];
    }
    if (!this.initialized || !this.webglAvailable) {
      if (resetIntegrity) {
        resetCompletionState(this.completion);
        this.bodySquash = 0;
        this.bodySquashVel = 0;
        this.bodyTiltX = 0;
        this.bodyTiltZ = 0;
        this.bodyTiltVelX = 0;
        this.bodyTiltVelZ = 0;
        this.callbacks.onCompletionPhase?.({ phase: 'idle', canSquishCore: true });
      }
      this._emitShellState();
      return;
    }

    if (this.coreMesh) {
      this.squishyPivot.remove(this.coreMesh);
      this.coreMesh.geometry.dispose();
      this.coreMesh.material.map?.dispose();
      this.coreMesh.material.dispose();
    }
    if (this.shellMesh) {
      this.squishyPivot.remove(this.shellMesh);
      this.shellMesh.geometry.dispose();
      this.shellMesh.material.dispose();
    }
    this._clearToppings();
    if (resetIntegrity) {
      this._clearShards();
      this._clearBurstParticles();
      this.integrity = 100;
      this.crackMarks = [];
      this.peelHoles = [];
      resetCompletionState(this.completion);
      this.bodySquash = 0;
      this.bodySquashVel = 0;
      this.bodyTiltX = 0;
      this.bodyTiltZ = 0;
      this.bodyTiltVelX = 0;
      this.bodyTiltVelZ = 0;
      this.callbacks.onCompletionPhase?.({ phase: 'idle', canSquishCore: true });
    }

    // 内芯软体（自动贴合托盘顶面，杜绝悬空）
    const coreGeo = createShapeGeometry(config.shape, 1.0);
    const coreMinY = coreGeo.boundingBox?.min.y ?? -0.6;
    this.coreLocalBaseY = -coreMinY + 0.004;

    const coreTex = createCoreTexture(config);
    const coreMat = new THREE.MeshPhysicalMaterial({
      map: coreTex,
      roughness: 0.28,
      metalness: 0.01,
      clearcoat: 0.5,
      clearcoatRoughness: 0.18,
      sheen: 0.35,
      sheenColor: new THREE.Color(config.coreColorA).lerp(new THREE.Color('#ffffff'), 0.45),
      sheenRoughness: 0.45,
      transmission: config.shape === 'slime' ? 0.38 : 0.0,
      thickness: config.shape === 'slime' ? 1.1 : 0.2,
    });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.coreMesh.castShadow = true;
    this.coreMesh.receiveShadow = true;
    this.coreMesh.position.y = this.coreLocalBaseY;
    this.squishyPivot.add(this.coreMesh);
    this._applyCoreMaterialFeel();

    const cPos = coreGeo.attributes.position.array;
    this.restPositions = new Float32Array(cPos);
    this.velocities = new Float32Array(cPos.length);

    // 外层脆蜡壳（厚度随 1-3 层动态增加）
    const layerScale = 1.032 + (clamp(config.waxLayers, 1, 3) - 1) * 0.015;
    const shellGeo = createShapeGeometry(config.shape, layerScale);
    const shellMat = new THREE.MeshPhysicalMaterial({
      map: this.crackColorTex,
      alphaMap: this.crackAlphaTex,
      transparent: true,
      opacity: config.iceTranslucent ? 0.78 : 0.96,
      roughness: config.iceTranslucent ? 0.09 : 0.2,
      metalness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: config.iceTranslucent ? 0.05 : 0.12,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    this.shellMesh = new THREE.Mesh(shellGeo, shellMat);
    this.shellMesh.castShadow = true;
    this.shellMesh.receiveShadow = true;
    this.shellMesh.position.y = this.coreLocalBaseY;
    this.squishyPivot.add(this.shellMesh);

    const sPos = shellGeo.attributes.position.array;
    const minLocalY = -this.coreLocalBaseY + 0.002;
    let clampedShellBottom = false;
    for (let i = 1; i < sPos.length; i += 3) {
      if (sPos[i] < minLocalY) {
        sPos[i] = minLocalY;
        clampedShellBottom = true;
      }
    }
    if (clampedShellBottom) {
      shellGeo.attributes.position.needsUpdate = true;
      shellGeo.computeVertexNormals();
    }
    this.shellRestPositions = new Float32Array(sPos);
    this.shellVelocities = new Float32Array(sPos.length);
    this.coreDirty = true;
    this.shellDirty = true;

    this._redrawCrackTextures();
    this._updateShellMaterialAppearance();
    this._buildToppings(config.toppings);
    this._emitShellState();
    this._requestRender();
  }

  _updateShellMaterialAppearance() {
    if (!this.shellMesh || !this.config) return;
    const mat = this.shellMesh.material;
    const tempBoost = this.tempId === 'cold' ? -0.07 : this.tempId === 'warm' ? 0.15 : 0;
    mat.roughness = clamp((this.config.iceTranslucent ? 0.09 : 0.2) + tempBoost, 0.04, 0.56);
    const visible = this.integrity > 0;
    mat.opacity = !visible
      ? 0.0
      : this.config.iceTranslucent
        ? 0.76
        : 0.96;
    this.shellMesh.visible = visible;
    if (this.toppingGroup) {
      this.toppingGroup.visible = this.integrity > 18;
    }
  }

  _redrawCrackTextures() {
    if (!this.config) return;
    const w = 512;
    const h = 512;

    const cctx = this.crackColorCtx;
    cctx.fillStyle = this.config.waxColor;
    cctx.fillRect(0, 0, w, h);

    // 柔光釉面渐变
    const sheen = cctx.createLinearGradient(0, 0, w, h);
    if (this.config.iceTranslucent || this.tempId === 'cold') {
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.44)');
      sheen.addColorStop(0.5, 'rgba(205, 244, 255, 0.18)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0.34)');
    } else {
      sheen.addColorStop(0, 'rgba(255, 252, 245, 0.18)');
      sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(1, 'rgba(120, 75, 45, 0.08)');
    }
    cctx.fillStyle = sheen;
    cctx.fillRect(0, 0, w, h);

    // Alpha 遮罩（白色 = 完好蜡壳，黑色 = 剥落露芯）
    const actx = this.crackCtx;
    actx.fillStyle = '#ffffff';
    actx.fillRect(0, 0, w, h);

    // 多层级蛛网裂纹 + 应力泛白晕边
    cctx.lineCap = 'round';
    actx.lineCap = 'round';
    for (const mark of this.crackMarks) {
      const cx = mark.u * w;
      const cy = (1 - mark.v) * h;

      // 应力泛白光晕
      cctx.strokeStyle = 'rgba(255, 252, 248, 0.38)';
      cctx.lineWidth = mark.width * 2.2;
      for (const ray of mark.rays) {
        cctx.beginPath();
        cctx.moveTo(cx, cy);
        cctx.lineTo(cx + ray.mx, cy + ray.my);
        cctx.lineTo(cx + ray.ex, cy + ray.ey);
        cctx.stroke();
      }

      // 清晰主裂纹与分支
      cctx.strokeStyle = 'rgba(255, 253, 249, 0.94)';
      cctx.lineWidth = mark.width;
      actx.strokeStyle = '#565656';
      actx.lineWidth = Math.max(1, mark.width * 0.72);
      for (const ray of mark.rays) {
        cctx.beginPath();
        cctx.moveTo(cx, cy);
        cctx.lineTo(cx + ray.mx, cy + ray.my);
        cctx.lineTo(cx + ray.ex, cy + ray.ey);
        if (ray.bx !== undefined) {
          cctx.moveTo(cx + ray.mx, cy + ray.my);
          cctx.lineTo(cx + ray.bx, cy + ray.by);
        }
        cctx.stroke();

        actx.beginPath();
        actx.moveTo(cx, cy);
        actx.lineTo(cx + ray.mx, cy + ray.my);
        actx.lineTo(cx + ray.ex, cy + ray.ey);
        actx.stroke();
      }
    }

    // 剥落孔洞（锯齿多边形 + 立体白边）
    actx.fillStyle = '#000000';
    for (const hole of this.peelHoles) {
      const cx = hole.u * w;
      const cy = (1 - hole.v) * h;
      actx.beginPath();
      hole.pts.forEach((pt, idx) => {
        const px = cx + pt.x;
        const py = cy + pt.y;
        if (idx === 0) actx.moveTo(px, py);
        else actx.lineTo(px, py);
      });
      actx.closePath();
      actx.fill();

      cctx.strokeStyle = 'rgba(255, 250, 242, 0.9)';
      cctx.lineWidth = 3.2;
      cctx.beginPath();
      hole.pts.forEach((pt, idx) => {
        const px = cx + pt.x;
        const py = cy + pt.y;
        if (idx === 0) cctx.moveTo(px, py);
        else cctx.lineTo(px, py);
      });
      cctx.closePath();
      cctx.stroke();
    }

    this.crackColorTex.needsUpdate = true;
    this.crackAlphaTex.needsUpdate = true;
  }

  _clearToppings() {
    while (this.toppingGroup.children.length > 0) {
      const child = this.toppingGroup.children.pop();
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }
  }

  _buildToppings(toppingId) {
    this._clearToppings();
    if (!toppingId || toppingId === 'none' || !this.shellMesh) return;

    const posAttr = this.shellMesh.geometry.attributes.position;
    const count = toppingId === 'matcha-dust' ? 48 : 26;
    const baseY = this.shellMesh.position.y;

    let geo;
    let mat;
    if (toppingId === 'pearl') {
      geo = new THREE.SphereGeometry(0.055, 12, 10);
      mat = new THREE.MeshStandardMaterial({ color: 0xfff8ef, roughness: 0.14, metalness: 0.16 });
    } else if (toppingId === 'gold-leaf') {
      geo = new THREE.BoxGeometry(0.09, 0.012, 0.07);
      mat = new THREE.MeshStandardMaterial({ color: 0xe8be54, roughness: 0.22, metalness: 0.88 });
    } else if (toppingId === 'sugar-crystal') {
      geo = new THREE.OctahedronGeometry(0.044, 0);
      mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.08 });
    } else {
      geo = new THREE.SphereGeometry(0.028, 8, 6);
      mat = new THREE.MeshStandardMaterial({ color: 0x5c8a47, roughness: 0.88, metalness: 0.0 });
    }

    // 筛选上半球表面顶点，按黄金比例步长均匀撒布，避免排成直线
    const upperIndices = [];
    for (let v = 0; v < posAttr.count; v++) {
      if (posAttr.getY(v) > 0.14) {
        upperIndices.push(v);
      }
    }
    if (!upperIndices.length) return;

    const stride = Math.max(1, Math.floor(upperIndices.length / count));
    for (let i = 0; i < count; i++) {
      const pick = (i * stride + ((i * 37) % Math.max(1, stride))) % upperIndices.length;
      const vIdx = upperIndices[pick];
      const vx = posAttr.getX(vIdx);
      const vy = posAttr.getY(vIdx);
      const vz = posAttr.getZ(vIdx);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(vx * 1.012, vy * 1.012 + baseY, vz * 1.012);
      mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      mesh.castShadow = true;
      this.toppingGroup.add(mesh);
    }
  }

  _clearShards() {
    while (this.shardGroup.children.length > 0) {
      const m = this.shardGroup.children.pop();
      m.geometry?.dispose?.();
      m.material?.dispose?.();
    }
    this.shards = [];
  }

  _clearBurstParticles() {
    while (this.burstGroup.children.length > 0) {
      const m = this.burstGroup.children.pop();
      m.geometry?.dispose?.();
      m.material?.dispose?.();
    }
    this.burstParticles = [];
  }

  _spawnShards(worldPoint, count, { secondary = false } = {}) {
    if (!this.config || count <= 0) return;
    const maxShards = 64;
    while (this.shards.length > maxShards) {
      const old = this.shards.shift();
      this.shardGroup.remove(old.mesh);
      old.mesh.geometry.dispose();
      old.mesh.material.dispose();
    }

    const baseColor = new THREE.Color(this.config.waxColor);
    for (let i = 0; i < count; i++) {
      const size = secondary ? 0.065 + Math.random() * 0.055 : 0.1 + Math.random() * 0.11;
      const shape = new THREE.Shape();
      const sides = 4 + (i % 3);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.42;
        const r = size * (0.65 + Math.random() * 0.45);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (s === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      shape.closePath();

      const thickness = 0.018 + (this.config.waxLayers - 1) * 0.007;
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: false,
      });
      // 关键：居中几何质心，确保落地位置与贴平高度精确匹配支撑面
      geo.center();

      const mat = new THREE.MeshPhysicalMaterial({
        color: baseColor.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.08),
        roughness: this.config.iceTranslucent ? 0.1 : 0.24,
        clearcoat: 0.92,
        transparent: this.config.iceTranslucent,
        opacity: this.config.iceTranslucent ? 0.84 : 1.0,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const startX = worldPoint.x + (Math.random() - 0.5) * 0.22;
      const startY = Math.max(SHARD_WORLD.TRAY_SURFACE_Y + 0.15, worldPoint.y + 0.04 + Math.random() * 0.1);
      const startZ = worldPoint.z + (Math.random() - 0.5) * 0.22;

      const outLen = Math.max(0.2, Math.hypot(worldPoint.x, worldPoint.z));
      const outX = worldPoint.x / outLen;
      const outZ = worldPoint.z / outLen;
      const speed = this.reducedMotion ? 0.75 : 1.45 + Math.random() * 1.35;

      const phys = {
        x: startX,
        y: startY,
        z: startZ,
        vx: outX * speed + (Math.random() - 0.5) * 1.05,
        vy: 1.05 + Math.random() * 1.25,
        vz: outZ * speed + (Math.random() - 0.5) * 1.05,
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        rotVx: (Math.random() - 0.5) * 7.5,
        rotVy: (Math.random() - 0.5) * 7.5,
        rotVz: (Math.random() - 0.5) * 7.5,
        halfThickness: thickness * 0.5,
        bounced: false,
        settled: false,
        surface: 'air',
      };

      mesh.position.set(phys.x, phys.y, phys.z);
      mesh.rotation.set(phys.rotX, phys.rotY, phys.rotZ);
      this.shardGroup.add(mesh);

      this.shards.push({ mesh, phys });
    }
  }

  _spawnCompletionBurst() {
    if (!this.webglAvailable || this.reducedMotion) return;
    const count = 24;
    const baseColor = new THREE.Color(this.config?.waxColor || '#f0b878');
    const accentColor = new THREE.Color(this.config?.coreColorA || '#fff4e6');

    for (let i = 0; i < count; i++) {
      const geo = new THREE.OctahedronGeometry(0.038 + Math.random() * 0.025, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? baseColor : accentColor,
        emissive: i % 3 === 0 ? accentColor : new THREE.Color(0x000000),
        emissiveIntensity: 0.35,
        roughness: 0.25,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const radius = 0.5 + Math.random() * 0.45;
      mesh.position.set(
        Math.cos(angle) * radius,
        SHARD_WORLD.TRAY_SURFACE_Y + 0.08,
        Math.sin(angle) * radius,
      );
      this.burstGroup.add(mesh);
      this.burstParticles.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * (1.8 + Math.random() * 1.4),
          1.6 + Math.random() * 1.5,
          Math.sin(angle) * (1.8 + Math.random() * 1.4),
        ),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
      });
    }
  }

  _addCrackAtUv(uv, peelHoleCount = 0, isPress = false) {
    const u = clamp(uv?.x ?? Math.random(), 0.06, 0.94);
    const v = clamp(uv?.y ?? Math.random(), 0.06, 0.94);
    const rays = [];
    const rayCount = isPress ? 7 : 5;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const len = (isPress ? 38 : 24) + Math.random() * 32;
      const midLen = len * 0.52;
      const bend = a + (Math.random() - 0.5) * 0.45;
      const mx = Math.cos(a) * midLen;
      const my = Math.sin(a) * midLen;
      const hasBranch = Math.random() > 0.45;
      const branchAngle = a + (Math.random() > 0.5 ? 0.65 : -0.65);
      const branchLen = len * 0.36;
      rays.push({
        mx,
        my,
        ex: mx + Math.cos(bend) * (len - midLen),
        ey: my + Math.sin(bend) * (len - midLen),
        bx: hasBranch ? mx + Math.cos(branchAngle) * branchLen : undefined,
        by: hasBranch ? my + Math.sin(branchAngle) * branchLen : undefined,
      });
    }
    this.crackMarks.push({ u, v, width: isPress ? 2.6 : 1.75, rays });

    for (let h = 0; h < peelHoleCount; h++) {
      const rBase = (isPress ? 20 : 25) + Math.random() * 16;
      const pts = [];
      const sides = 7;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const r = rBase * (0.68 + Math.random() * 0.46);
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      this.peelHoles.push({
        u: clamp(u + (h > 0 ? (Math.random() - 0.5) * 0.14 : 0), 0.06, 0.94),
        v: clamp(v + (h > 0 ? (Math.random() - 0.5) * 0.14 : 0), 0.06, 0.94),
        pts,
      });
    }

    this._redrawCrackTextures();
  }

  _applySoftDeformation(localPoint, gestureId, strength = 1.0) {
    if (!this.coreMesh || !this.restPositions) return;
    const phys = computeEffectivePhysics(this.feelId, this.tempId, this.config?.waxLayers || 2);
    const radius = gestureId === 'press' ? 1.62 : gestureId === 'pinch' ? 0.84 : 0.74;
    const forceMul = (this.reducedMotion ? 0.45 : 1.0) * phys.depthScale * strength;

    // 整体软体压扁与方向微倾激励（增强立体体积守恒与 Q 弹/水感晃动）
    const squashImpulse = gestureId === 'press' ? 1.85 : gestureId === 'poke' ? 1.05 : gestureId === 'pinch' ? -0.65 : 0.55;
    this.bodySquashVel += squashImpulse * forceMul * (this.feelId === 'watery' ? 1.25 : 0.92);
    this.bodyTiltVelZ -= clamp(localPoint.x, -1, 1) * 0.9 * forceMul;
    this.bodyTiltVelX += clamp(localPoint.z, -1, 1) * 0.9 * forceMul;

    const deformTarget = (mesh, rest, vel) => {
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const idx = i * 3;
        const rx = rest[idx];
        const ry = rest[idx + 1];
        const rz = rest[idx + 2];

        const dx = rx - localPoint.x;
        const dy = ry - localPoint.y;
        const dz = rz - localPoint.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (gestureId === 'press') {
          const influence = Math.exp(-(dist * dist) / (radius * radius));
          vel[idx + 1] -= 5.6 * influence * forceMul;
          // 体积守恒：向下压扁时沿赤道向外明显鼓起
          vel[idx] += rx * 3.1 * phys.bulge * influence * forceMul;
          vel[idx + 2] += rz * 3.1 * phys.bulge * influence * forceMul;
        } else if (gestureId === 'pinch') {
          if (dist < radius) {
            const falloff = 1 - dist / radius;
            vel[idx] -= dx * 5.0 * falloff * forceMul;
            vel[idx + 2] -= dz * 5.0 * falloff * forceMul;
            vel[idx + 1] += 3.9 * falloff * forceMul;
          } else if (dist < radius * 1.65) {
            const ring = 1 - (dist - radius) / (radius * 0.65);
            vel[idx + 1] -= 1.2 * ring * phys.bulge * forceMul;
          }
        } else if (gestureId === 'peel') {
          if (dist < radius) {
            const falloff = 1 - dist / radius;
            vel[idx] += localPoint.x * 2.2 * falloff * forceMul;
            vel[idx + 1] += 2.3 * falloff * forceMul;
            vel[idx + 2] += localPoint.z * 2.2 * falloff * forceMul;
          }
        } else {
          // 戳：沿法线向内深戳 + 周围一圈体积守恒隆起
          if (dist < radius) {
            const falloff = Math.cos((dist / radius) * (Math.PI / 2));
            const len = Math.max(0.15, Math.sqrt(localPoint.x ** 2 + localPoint.y ** 2 + localPoint.z ** 2));
            vel[idx] -= (localPoint.x / len) * 6.4 * falloff * forceMul;
            vel[idx + 1] -= (localPoint.y / len) * 6.4 * falloff * forceMul;
            vel[idx + 2] -= (localPoint.z / len) * 6.4 * falloff * forceMul;
          } else if (dist < radius * 1.75) {
            const ring = Math.sin(((dist - radius) / (radius * 0.75)) * Math.PI);
            vel[idx] += rx * 1.65 * phys.bulge * ring * forceMul;
            vel[idx + 1] += 0.75 * phys.bulge * ring * forceMul;
            vel[idx + 2] += rz * 1.65 * phys.bulge * ring * forceMul;
          }
        }
      }
    };

    deformTarget(this.coreMesh, this.restPositions, this.velocities);
    this.coreDirty = true;
    if (this.shellMesh && this.shellMesh.visible) {
      deformTarget(this.shellMesh, this.shellRestPositions, this.shellVelocities);
      this.shellDirty = true;
    }
    this._requestRender();
  }

  _interactAtHit(hit, gestureId, pan = 0, strength = 1.0, { isDrag = false } = {}) {
    if (!this.completion.canSquishCore) return;

    const localPt = this.coreMesh.worldToLocal(hit.point.clone());
    this._applySoftDeformation(localPt, gestureId, strength);

    const impact = applyShellImpact({
      integrity: this.integrity,
      gestureId,
      tempId: this.tempId,
      waxLayers: this.config?.waxLayers || 2,
      strength,
      isDrag,
    });

    const prevIntegrity = this.integrity;
    this.integrity = impact.integrity;

    if (prevIntegrity > 0 && impact.damage > 0) {
      this._addCrackAtUv(hit.uv, impact.peelHoleCount, gestureId === 'press');
      if (impact.spawnShards > 0) {
        this._spawnShards(hit.point, impact.spawnShards, { secondary: impact.secondaryShatter });
      }
      this._updateShellMaterialAppearance();
    }

    // 二次碎化：掌压时让盘面已有碎片小幅跳动并重新按真实重力落地
    if (impact.secondaryShatter && this.shards.length > 0) {
      for (const s of this.shards) {
        if (s.phys.settled && s.phys.surface === 'tray') {
          s.phys.settled = false;
          s.phys.vy = 0.48 + Math.random() * 0.55;
          s.phys.vx = (Math.random() - 0.5) * 0.75;
          s.phys.vz = (Math.random() - 0.5) * 0.75;
        }
      }
    }

    // 100% 全碎触发结算动画（抛起 -> 下落 -> 砸盘压扁 -> 弹性恢复 -> 继续捏内芯）
    if (impact.justCompleted) {
      triggerCompletionSequence(this.completion, { reducedMotion: this.reducedMotion });
      this.callbacks.onCompletionPhase?.({
        phase: this.completion.phase,
        canSquishCore: this.completion.canSquishCore,
      });
    }

    this._emitShellState();
    this._requestRender();
    this.callbacks.onInteract?.({
      gestureId,
      pan,
      impact,
      feelId: this.feelId,
      tempId: this.tempId,
      waxLayers: this.config?.waxLayers || 2,
      bareCore: prevIntegrity === 0,
    });
  }

  triggerKeyboardAction(gestureId = this.gestureId) {
    if (!this.completion.canSquishCore) return;

    if (!this.webglAvailable || !this.coreMesh) {
      const prevIntegrity = this.integrity;
      const impact = applyShellImpact({
        integrity: this.integrity,
        gestureId,
        tempId: this.tempId,
        waxLayers: this.config?.waxLayers || 2,
        strength: 1.0,
      });
      this.integrity = impact.integrity;
      if (impact.justCompleted) {
        triggerCompletionSequence(this.completion, { reducedMotion: true });
        this.callbacks.onCompletionPhase?.({
          phase: this.completion.phase,
          canSquishCore: this.completion.canSquishCore,
        });
      }
      this._emitShellState();
      this.callbacks.onInteract?.({
        gestureId,
        pan: 0,
        impact,
        feelId: this.feelId,
        tempId: this.tempId,
        waxLayers: this.config?.waxLayers || 2,
        bareCore: prevIntegrity === 0,
      });
      return;
    }

    const worldPt = new THREE.Vector3(
      Math.sin(this.cameraAngle) * 0.72,
      SHARD_WORLD.TRAY_SURFACE_Y + this.coreLocalBaseY + 0.32,
      Math.cos(this.cameraAngle) * 0.72,
    );
    const uv = new THREE.Vector2(0.24 + Math.random() * 0.52, 0.34 + Math.random() * 0.44);
    this._interactAtHit({ point: worldPt, uv }, gestureId, 0, 1.0);
  }

  rotateBy(deltaRad) {
    this.targetCameraAngle += deltaRad;
    this._requestRender();
  }

  resetShell() {
    this.integrity = 100;
    this.crackMarks = [];
    this.peelHoles = [];
    resetCompletionState(this.completion);
    this.bodySquash = 0;
    this.bodySquashVel = 0;
    this.bodyTiltX = 0;
    this.bodyTiltZ = 0;
    this.bodyTiltVelX = 0;
    this.bodyTiltVelZ = 0;
    if (this.initialized && this.webglAvailable) {
      this._clearShards();
      this._clearBurstParticles();
      this._redrawCrackTextures();
      this._updateShellMaterialAppearance();
      this.squishyPivot.position.set(0, SHARD_WORLD.TRAY_SURFACE_Y, 0);
      this.squishyPivot.scale.set(1, 1, 1);
      this.squishyPivot.rotation.set(0, 0, 0);
      this.trayGroup.position.set(0, 0, 0);
      this.coreDirty = true;
      this.shellDirty = true;
      this._requestRender();
    }
    this.callbacks.onCompletionPhase?.({ phase: 'idle', canSquishCore: true });
    this._emitShellState();
  }

  getDiagnostics() {
    const shards = this.shards.map((s) => {
      const p = s.phys;
      const expectedY = getShardSupportY(p.x, p.z, p.halfThickness);
      const r = Math.hypot(p.x, p.z);
      return {
        x: Number(p.x.toFixed(3)),
        y: Number(p.y.toFixed(3)),
        z: Number(p.z.toFixed(3)),
        r: Number(r.toFixed(3)),
        expectedY: Number(expectedY.toFixed(3)),
        deltaY: Number((p.y - expectedY).toFixed(4)),
        settled: p.settled,
        surface: p.surface,
      };
    });
    const settledShards = shards.filter((s) => s.settled);
    const floatingSettledShards = settledShards.filter(
      (s) => Math.abs(s.deltaY) > 0.015 || s.surface === 'rim',
    );
    return {
      integrity: this.integrity,
      shellState: deriveShellState(this.integrity),
      completionPhase: this.completion.phase,
      canSquishCore: this.completion.canSquishCore,
      completedCount: this.completion.completedCount,
      shardCount: shards.length,
      settledShardCount: settledShards.length,
      floatingShardCount: floatingSettledShards.length,
      shards,
    };
  }

  _emitShellState() {
    this.callbacks.onShellChange?.({
      integrity: this.integrity,
      shellState: deriveShellState(this.integrity),
      shardCount: this.shards.length,
      completionPhase: this.completion.phase,
      canSquishCore: this.completion.canSquishCore,
    });
  }

  _updateCameraPosition() {
    const x = Math.sin(this.cameraAngle) * Math.cos(this.cameraPitch) * this.cameraRadius;
    const y = Math.sin(this.cameraPitch) * this.cameraRadius + 0.05;
    const z = Math.cos(this.cameraAngle) * Math.cos(this.cameraPitch) * this.cameraRadius;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, -0.35, 0);
  }

  _updatePointerNdc(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const rx = (clientX - rect.left) / Math.max(1, rect.width);
    const ry = (clientY - rect.top) / Math.max(1, rect.height);
    this.pointerNdc.set(rx * 2 - 1, -(ry * 2 - 1));
    return clamp(rx * 2 - 1, -0.85, 0.85);
  }

  _raycastSquishy() {
    const targets = [];
    if (this.shellMesh && this.shellMesh.visible) targets.push(this.shellMesh);
    if (this.coreMesh) targets.push(this.coreMesh);
    if (!targets.length) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits[0] || null;
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.isPointerDown = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);

      const pan = this._updatePointerNdc(e.clientX, e.clientY);
      const hit = this._raycastSquishy();
      if (hit && this.completion.canSquishCore) {
        this.pointerMode = 'squish';
        this._interactAtHit(hit, this.gestureId, pan, 1.0, { isDrag: false });
        const now = performance.now();
        this.lastDragDeformAt = now;
        this.lastDragDamageAt = now;
      } else {
        this.pointerMode = 'orbit';
        this._requestRender();
      }
    };

    this._onPointerMove = (e) => {
      if (!this.isPointerDown) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      if (this.pointerMode === 'orbit') {
        this.targetCameraAngle -= dx * 0.011;
        this.cameraPitch = clamp(this.cameraPitch + dy * 0.006, 0.24, 1.18);
        this._requestRender();
      } else if (this.pointerMode === 'squish' && this.completion.canSquishCore) {
        const now = performance.now();
        if (now - this.lastDragDamageAt > 240) {
          const pan = this._updatePointerNdc(e.clientX, e.clientY);
          const hit = this._raycastSquishy();
          if (hit) {
            this._interactAtHit(hit, this.gestureId, pan, 0.48, { isDrag: true });
            this.lastDragDamageAt = now;
            this.lastDragDeformAt = now;
          }
        } else if (now - this.lastDragDeformAt > 70) {
          // 连续滑动时保持丝滑软体形变，不额外加速剥落
          this._updatePointerNdc(e.clientX, e.clientY);
          const hit = this._raycastSquishy();
          if (hit) {
            const localPt = this.coreMesh.worldToLocal(hit.point.clone());
            this._applySoftDeformation(localPt, this.gestureId, 0.35);
            this.lastDragDeformAt = now;
          }
        }
      }
    };

    this._onPointerUp = () => {
      this.isPointerDown = false;
      this.pointerMode = null;
    };

    this._onResize = () => this.resize();
    this._onVisibilityChange = () => {
      if (document.hidden) {
        if (this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      } else {
        this.clock.getDelta();
        this._requestRender();
      }
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('resize', this._onResize);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  _requestRender() {
    if (!this.initialized || !this.webglAvailable || this.disposed) return;
    this._idleTime = 0;
    if (this.rafId !== null) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    this.clock.getDelta();
    this.rafId = requestAnimationFrame(this._boundAnimate);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this._onPointerDown && this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
    if (this._onPointerMove && this.canvas) {
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
    }
    if (this._onPointerUp) {
      window.removeEventListener('pointerup', this._onPointerUp);
    }
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
    }
    if (this._onVisibilityChange && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
    if (this.coreMesh) {
      this.coreMesh.geometry?.dispose?.();
      this.coreMesh.material?.map?.dispose?.();
      this.coreMesh.material?.dispose?.();
    }
    if (this.shellMesh) {
      this.shellMesh.geometry?.dispose?.();
      this.shellMesh.material?.dispose?.();
    }
    if (this.tableMesh) {
      this.tableMesh.geometry?.dispose?.();
      this.tableMesh.material?.map?.dispose?.();
      this.tableMesh.material?.dispose?.();
    }
    if (this.trayGroup) {
      while (this.trayGroup.children.length > 0) {
        const child = this.trayGroup.children.pop();
        child.geometry?.dispose?.();
        child.material?.map?.dispose?.();
        child.material?.dispose?.();
      }
    }
    if (this.toppingGroup) this._clearToppings();
    if (this.shardGroup) this._clearShards();
    if (this.burstGroup) this._clearBurstParticles();
    this.crackAlphaTex?.dispose?.();
    this.crackColorTex?.dispose?.();
    this.renderer?.dispose?.();
  }

  resize() {
    if (!this.initialized || !this.webglAvailable || !this.renderer) return;
    const rect = this.canvas.parentElement?.getBoundingClientRect() || this.canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this._requestRender();
  }

  _stepSoftBody(mesh, rest, vel, dt, stiffness, damping, dirty = true) {
    if (!dirty || !mesh || !rest || !vel) return false;
    const pos = mesh.geometry.attributes.position;
    const arr = pos.array;
    const minLocalY = -this.coreLocalBaseY + 0.002;
    let moved = false;

    for (let i = 0; i < arr.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        const idx = i + c;
        const target = c === 1 ? Math.max(rest[idx], minLocalY) : rest[idx];
        const disp = arr[idx] - target;
        if (Math.abs(disp) > 0.0004 || Math.abs(vel[idx]) > 0.0004) {
          const acc = -stiffness * disp - damping * vel[idx];
          vel[idx] += acc * dt;
          arr[idx] += vel[idx] * dt;
          const nextDisp = clamp(arr[idx] - target, -0.46, 0.46);
          arr[idx] = target + nextDisp;
          moved = true;
        }
      }
      // 托盘底面防穿透约束：底部受压自动摊平而不穿模
      if (arr[i + 1] < minLocalY) {
        arr[i + 1] = minLocalY;
        if (vel[i + 1] < 0) vel[i + 1] *= -0.15;
        moved = true;
      }
    }

    if (moved) {
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
    return moved;
  }

  _stepBodySpring(dt, phys) {
    const eps = 0.0004;
    if (
      Math.abs(this.bodySquash) <= eps &&
      Math.abs(this.bodySquashVel) <= eps &&
      Math.abs(this.bodyTiltX) <= eps &&
      Math.abs(this.bodyTiltVelX) <= eps &&
      Math.abs(this.bodyTiltZ) <= eps &&
      Math.abs(this.bodyTiltVelZ) <= eps
    ) {
      this.bodySquash = 0;
      this.bodySquashVel = 0;
      this.bodyTiltX = 0;
      this.bodyTiltVelX = 0;
      this.bodyTiltZ = 0;
      this.bodyTiltVelZ = 0;
      return false;
    }

    const k = phys.stiffness * 1.15;
    const c = phys.damping * 0.92;

    const sqAcc = -k * this.bodySquash - c * this.bodySquashVel;
    this.bodySquashVel += sqAcc * dt;
    this.bodySquash = clamp(this.bodySquash + this.bodySquashVel * dt, -0.22, 0.34);

    const txAcc = -k * 0.85 * this.bodyTiltX - c * 1.1 * this.bodyTiltVelX;
    this.bodyTiltVelX += txAcc * dt;
    this.bodyTiltX = clamp(this.bodyTiltX + this.bodyTiltVelX * dt, -0.18, 0.18);

    const tzAcc = -k * 0.85 * this.bodyTiltZ - c * 1.1 * this.bodyTiltVelZ;
    this.bodyTiltVelZ += tzAcc * dt;
    this.bodyTiltZ = clamp(this.bodyTiltZ + this.bodyTiltVelZ * dt, -0.18, 0.18);

    const active =
      Math.abs(this.bodySquash) > eps ||
      Math.abs(this.bodySquashVel) > eps ||
      Math.abs(this.bodyTiltX) > eps ||
      Math.abs(this.bodyTiltVelX) > eps ||
      Math.abs(this.bodyTiltZ) > eps ||
      Math.abs(this.bodyTiltVelZ) > eps;
    if (!active) {
      this.bodySquash = 0;
      this.bodySquashVel = 0;
      this.bodyTiltX = 0;
      this.bodyTiltVelX = 0;
      this.bodyTiltZ = 0;
      this.bodyTiltVelZ = 0;
    }
    return active;
  }

  _stepShards(dt) {
    let active = false;
    for (const s of this.shards) {
      if (s.phys.settled) continue;
      const res = stepShardPhysics(s.phys, dt);
      s.mesh.position.set(s.phys.x, s.phys.y, s.phys.z);
      s.mesh.rotation.set(s.phys.rotX, s.phys.rotY, s.phys.rotZ);
      if (!s.phys.settled) active = true;
      if (res.bounced) {
        const pan = clamp(s.phys.x / 2.2, -0.8, 0.8);
        this.callbacks.onTrayBounce?.({
          pan,
          trayId: this.trayId,
          strength: res.surface === 'tray' ? 0.58 : 0.32,
        });
      }
    }
    return active;
  }

  _stepBurstParticles(dt) {
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.burstGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.burstParticles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.2 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < SHARD_WORLD.TRAY_SURFACE_Y + 0.03) {
        p.mesh.position.y = SHARD_WORLD.TRAY_SURFACE_Y + 0.03;
        p.vel.y = Math.abs(p.vel.y) * 0.35;
      }
      p.mesh.rotation.x += 5.5 * dt;
      p.mesh.rotation.y += 4.2 * dt;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      p.mesh.material.opacity = alpha;
      p.mesh.scale.setScalar(0.4 + alpha * 0.7);
    }
  }

  _animate() {
    this.rafId = null;
    if (
      this.disposed ||
      !this.initialized ||
      !this.webglAvailable ||
      !this.renderer ||
      (typeof document !== 'undefined' && document.hidden)
    ) {
      return;
    }

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.045);
    const elapsed = this.clock.elapsedTime;

    const camDiff = this.targetCameraAngle - this.cameraAngle;
    let cameraMoving = false;
    if (Math.abs(camDiff) > 0.0004) {
      this.cameraAngle += camDiff * Math.min(1, dt * 8);
      cameraMoving = Math.abs(this.targetCameraAngle - this.cameraAngle) > 0.0004;
      if (!cameraMoving) {
        this.cameraAngle = this.targetCameraAngle;
      }
    } else if (camDiff !== 0) {
      this.cameraAngle = this.targetCameraAngle;
    }
    this._updateCameraPosition();

    const phys = computeEffectivePhysics(this.feelId, this.tempId, this.config?.waxLayers || 2);
    this.coreDirty = this._stepSoftBody(
      this.coreMesh,
      this.restPositions,
      this.velocities,
      dt,
      phys.stiffness,
      phys.damping,
      this.coreDirty,
    );
    if (this.shellMesh && this.shellMesh.visible) {
      this.shellDirty = this._stepSoftBody(
        this.shellMesh,
        this.shellRestPositions,
        this.shellVelocities,
        dt,
        phys.stiffness * 1.15,
        phys.damping * 1.1,
        this.shellDirty,
      );
    } else {
      this.shellDirty = false;
    }
    const bodyActive = this._stepBodySpring(dt, phys);
    let shardsActive = this._stepShards(dt);
    this._stepBurstParticles(dt);

    // 推进全碎结算状态机
    const { events } = stepCompletionSequence(this.completion, dt);
    if (events.impacted) {
      this._spawnCompletionBurst();
      // 砸盘冲击让盘中已落定的碎壳轻震弹起并重新稳稳落回
      for (const s of this.shards) {
        if (s.phys.settled && s.phys.surface === 'tray') {
          s.phys.settled = false;
          s.phys.vy = 0.75 + Math.random() * 0.65;
          s.phys.vx = (Math.random() - 0.5) * 0.9;
          s.phys.vz = (Math.random() - 0.5) * 0.9;
          shardsActive = true;
        }
      }
      this.callbacks.onCompletionPhase?.({ phase: 'impact', canSquishCore: false });
    }
    if (events.finished) {
      this.callbacks.onCompletionPhase?.({ phase: 'completed', canSquishCore: true });
      this._emitShellState();
    }

    const comp = this.completion;
    const inCinematic = comp.phase !== 'idle' && comp.phase !== 'completed';
    const hasTrayShake = (comp.trayShake || 0) > 0.0005;
    const burstActive = this.burstParticles.length > 0;
    const isPhysicallyActive =
      this.coreDirty ||
      this.shellDirty ||
      bodyActive ||
      cameraMoving ||
      shardsActive ||
      burstActive ||
      inCinematic ||
      hasTrayShake;

    let breathingActive = false;
    let breathe = 0;
    if (isPhysicallyActive) {
      this._idleTime = 0;
      if (!this.reducedMotion) {
        breathe = Math.sin(elapsed * 2.0) * 0.01;
      }
    } else if (!this.reducedMotion) {
      this._idleTime += Math.min(rawDt, 0.25);
      if (this._idleTime < 1.5) {
        const fade = this._idleTime > 1.0 ? Math.max(0, 1 - (this._idleTime - 1.0) / 0.5) : 1;
        breathe = Math.sin(elapsed * 2.0) * 0.01 * fade;
        breathingActive = true;
      }
    }

    // 组合软体弹性与结算变换到贴地枢轴
    if (this.squishyPivot) {
      if (inCinematic) {
        this.squishyPivot.position.y = SHARD_WORLD.TRAY_SURFACE_Y + comp.offsetY;
        this.squishyPivot.scale.set(comp.scaleX, comp.scaleY, comp.scaleZ);
        this.squishyPivot.rotation.set(0, comp.rotY, comp.rotZ);
      } else {
        const sy = clamp(1 - this.bodySquash, 0.72, 1.24);
        const sxz = 1 / Math.sqrt(sy);
        this.squishyPivot.position.y = SHARD_WORLD.TRAY_SURFACE_Y;
        this.squishyPivot.scale.set(sxz * (1 - breathe * 0.4), sy * (1 + breathe), sxz * (1 - breathe * 0.4));
        this.squishyPivot.rotation.set(this.bodyTiltX, 0, this.bodyTiltZ);
      }
    }

    // 砸盘微震反馈
    if (this.trayGroup) {
      const shake = comp.trayShake || 0;
      if (shake > 0.0005 && !this.reducedMotion) {
        this.trayGroup.position.set(
          Math.sin(elapsed * 68) * shake,
          -Math.abs(Math.cos(elapsed * 54)) * shake * 0.55,
          Math.cos(elapsed * 62) * shake,
        );
      } else {
        this.trayGroup.position.set(0, 0, 0);
      }
    }

    this.renderer.render(this.scene, this.camera);

    const shouldContinue = isPhysicallyActive || breathingActive;
    if (
      shouldContinue &&
      this.rafId === null &&
      !this.disposed &&
      (typeof document === 'undefined' || !document.hidden)
    ) {
      this.rafId = requestAnimationFrame(this._boundAnimate);
    }
  }
}

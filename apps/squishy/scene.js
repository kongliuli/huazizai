/**
 * 《脆皮捏捏工坊》Three.js 程序化 3D 软体与四态碎壳物理引擎
 * 零外部贴图/模型依赖：所有造型几何、托盘材质、裂纹贴图、撒料与薄片碎片均在本地程序化生成。
 */

import * as THREE from './vendor/three.module.min.js';
import {
  applyShellImpact,
  clamp,
  computeEffectivePhysics,
  deriveShellState,
  getTrayById,
} from './core.js';

function createProceduralTrayTexture(trayId) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tray = getTrayById(trayId);

  ctx.fillStyle = tray.baseColor;
  ctx.fillRect(0, 0, 512, 512);

  if (trayId === 'walnut') {
    // 程序化胡桃木纹
    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.017) * 8;
      const shade = 12 + Math.floor(Math.abs(Math.sin((y + wave) * 0.07)) * 26);
      ctx.fillStyle = `rgba(38, 22, 12, ${(shade / 100).toFixed(3)})`;
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = 'rgba(130, 88, 56, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      const sy = i * 19;
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(170, sy + Math.sin(i) * 16, 340, sy - Math.cos(i) * 14, 512, sy + 6);
      ctx.stroke();
    }
  } else if (trayId === 'ceramic') {
    // 陶瓷釉面同心窑变纹理与微细斑点
    const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 256);
    grad.addColorStop(0, '#fbf8f2');
    grad.addColorStop(0.72, '#f1e9db');
    grad.addColorStop(0.92, '#dfd3c0');
    grad.addColorStop(1, '#d3c2ab');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 108, 86, 0.09)' : 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else {
    // 硅胶垫微粒防滑点阵
    const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 260);
    grad.addColorStop(0, '#e3d1c6');
    grad.addColorStop(1, '#cbb3a6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(110, 85, 72, 0.14)';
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
  grad.addColorStop(0.58, config.coreColorB);
  grad.addColorStop(1, config.coreColorA);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (config.shape === 'pineapple-bun') {
    // 菠萝包格纹烘焙肌理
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
    // 烤红薯焦糖纤维纹
    ctx.fillStyle = 'rgba(255, 198, 72, 0.28)';
    for (let i = 0; i < 36; i++) {
      const y = (i * 17) % 512;
      ctx.fillRect(0, y, 512, 3);
    }
  } else if (config.shape === 'peach') {
    // 白桃粉嫩腮红晕染
    const blush = ctx.createRadialGradient(256, 170, 20, 256, 210, 210);
    blush.addColorStop(0, 'rgba(255, 92, 126, 0.52)');
    blush.addColorStop(0.6, 'rgba(255, 152, 170, 0.18)');
    blush.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(0, 0, 512, 512);
  } else if (config.shape === 'slime') {
    // 软泥微光气泡点
    for (let i = 0; i < 90; i++) {
      const x = (i * 89) % 512;
      const y = (i * 151) % 512;
      const r = 2 + (i % 5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (config.lavaFilling) {
    // 流心高光核区域（剥壳后露出更明显的流心光泽）
    const lava = ctx.createRadialGradient(256, 220, 14, 256, 220, 140);
    lava.addColorStop(0, config.lavaColor);
    lava.addColorStop(0.55, `${config.lavaColor}88`);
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
    geo = new THREE.TorusGeometry(0.92 * scale, 0.43 * scale, 28, 48);
    geo.rotateX(Math.PI / 2);
  } else {
    geo = new THREE.SphereGeometry(1.18 * scale, 40, 32);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      if (shapeId === 'mochi') {
        // 扁圆团子，底部微平
        y *= 0.74;
        if (y < -0.35 * scale) {
          y = -0.35 * scale + (y + 0.35 * scale) * 0.45;
        }
        const widen = 1 + Math.max(0, -y) * 0.16;
        x *= widen;
        z *= widen;
      } else if (shapeId === 'peach') {
        // 饱满水蜜桃，顶部微尖、侧面带桃沟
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
        // 椭圆纺锤烤红薯，略带自然起伏
        x *= 1.38;
        y *= 0.66;
        z *= 0.76;
        const nx = x / (1.62 * scale);
        const taper = Math.max(0.42, 1 - Math.pow(nx, 2) * 0.52);
        y *= taper;
        z *= taper;
        y += Math.sin(x * 3.1) * 0.04 * scale;
      } else if (shapeId === 'pineapple-bun') {
        // 圆顶酥皮菠萝包 + 格纹微凸
        y *= 0.78;
        if (y < -0.22 * scale) {
          y = -0.22 * scale + (y + 0.22 * scale) * 0.35;
        }
        if (y > 0) {
          const ridge = (Math.sin((x + z) * 9.5) * Math.sin((x - z) * 9.5)) * 0.028 * scale;
          x += (x / 1.2) * ridge;
          y += ridge * 1.1;
          z += (z / 1.2) * ridge;
        }
      } else if (shapeId === 'slime') {
        // 水感布丁软泥球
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
    this.embeddedCrumbs = [];

    this.cameraAngle = 0.42;
    this.targetCameraAngle = 0.42;
    this.cameraPitch = 0.54;
    this.cameraRadius = 5.35;

    this.isPointerDown = false;
    this.pointerMode = null; // 'squish' | 'orbit'
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.lastDragActionAt = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this.rafId = null;

    this.restPositions = null;
    this.velocities = null;
    this.shellRestPositions = null;
    this.shellVelocities = null;

    this._initThree();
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
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    this._updateCameraPosition();

    // 柔和工坊三点布光
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xc9b49b, 1.05);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e4, 1.45);
    key.position.set(3.8, 6.2, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 16;
    key.shadow.camera.left = -3.2;
    key.shadow.camera.right = 3.2;
    key.shadow.camera.top = 3.2;
    key.shadow.camera.bottom = -3.2;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xffe1cf, 0.65);
    rim.position.set(-4.2, 3.0, -3.5);
    this.scene.add(rim);

    // 冷藏模式冰感补光
    this.tempLight = new THREE.PointLight(0xd9f3ff, 0, 9);
    this.tempLight.position.set(0, 3.4, 2.2);
    this.scene.add(this.tempLight);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.trayGroup = new THREE.Group();
    this.scene.add(this.trayGroup);

    this.shardGroup = new THREE.Group();
    this.scene.add(this.shardGroup);

    this.toppingGroup = new THREE.Group();
    this.rootGroup.add(this.toppingGroup);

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
    this._animate();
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

    // 托盘底面
    const baseGeo = new THREE.CylinderGeometry(2.18, 2.02, 0.18, 56);
    const baseMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: tray.roughness,
      metalness: tray.metalness,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.96;
    baseMesh.receiveShadow = true;
    this.trayGroup.add(baseMesh);

    // 托盘微翘沿边
    const rimGeo = new THREE.TorusGeometry(2.12, 0.085, 16, 64);
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(tray.rimColor),
      roughness: Math.max(0.15, tray.roughness - 0.06),
      metalness: tray.metalness,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = -0.87;
    rimMesh.receiveShadow = true;
    this.trayGroup.add(rimMesh);
  }

  setTray(trayId) {
    this.trayId = trayId;
    if (!this.webglAvailable) return;
    this._buildTray(trayId);
  }

  setGesture(gestureId) {
    this.gestureId = gestureId;
  }

  setFeel(feelId) {
    this.feelId = feelId;
    if (!this.webglAvailable || !this.coreMesh) return;
    this.coreMesh.material.roughness = feelId === 'watery' ? 0.16 : feelId === 'creamy' ? 0.56 : 0.34;
    this.coreMesh.material.clearcoat = feelId === 'watery' ? 0.92 : feelId === 'bouncy' ? 0.45 : 0.18;
  }

  setTemperature(tempId) {
    this.tempId = tempId;
    if (!this.webglAvailable) return;
    if (tempId === 'cold') {
      this.tempLight.color.setHex(0xbfe8ff);
      this.tempLight.intensity = 1.25;
    } else if (tempId === 'warm') {
      this.tempLight.color.setHex(0xffc996);
      this.tempLight.intensity = 0.9;
    } else {
      this.tempLight.intensity = 0;
    }
    this._updateShellMaterialAppearance();
  }

  loadVisualConfig(config, { resetIntegrity = true } = {}) {
    this.config = { ...config };
    if (resetIntegrity) {
      this.integrity = 100;
      this.crackMarks = [];
      this.peelHoles = [];
    }
    if (!this.webglAvailable) {
      this._emitShellState();
      return;
    }

    // 清理旧模型
    if (this.coreMesh) {
      this.rootGroup.remove(this.coreMesh);
      this.coreMesh.geometry.dispose();
      this.coreMesh.material.map?.dispose();
      this.coreMesh.material.dispose();
    }
    if (this.shellMesh) {
      this.rootGroup.remove(this.shellMesh);
      this.shellMesh.geometry.dispose();
      this.shellMesh.material.dispose();
    }
    this._clearToppings();
    if (resetIntegrity) {
      this._clearShards();
    }

    // 内芯软体
    const coreGeo = createShapeGeometry(config.shape, 1.0);
    const coreTex = createCoreTexture(config);
    const coreMat = new THREE.MeshPhysicalMaterial({
      map: coreTex,
      roughness: this.feelId === 'watery' ? 0.16 : this.feelId === 'creamy' ? 0.56 : 0.34,
      metalness: 0.02,
      clearcoat: this.feelId === 'watery' ? 0.92 : 0.4,
      clearcoatRoughness: 0.2,
      transmission: config.shape === 'slime' ? 0.38 : 0.0,
      thickness: config.shape === 'slime' ? 1.1 : 0.2,
    });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.coreMesh.castShadow = true;
    this.coreMesh.receiveShadow = true;
    this.coreMesh.position.y = config.shape === 'donut' ? -0.26 : -0.02;
    this.rootGroup.add(this.coreMesh);

    const cPos = coreGeo.attributes.position.array;
    this.restPositions = new Float32Array(cPos);
    this.velocities = new Float32Array(cPos.length);

    // 外层脆蜡壳（厚度随 1-3 层动态增加）
    const layerScale = 1.032 + (clamp(config.waxLayers, 1, 3) - 1) * 0.016;
    const shellGeo = createShapeGeometry(config.shape, layerScale);
    const shellMat = new THREE.MeshPhysicalMaterial({
      map: this.crackColorTex,
      alphaMap: this.crackAlphaTex,
      transparent: true,
      opacity: config.iceTranslucent ? 0.78 : 0.96,
      roughness: config.iceTranslucent ? 0.1 : 0.22,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: config.iceTranslucent ? 0.06 : 0.14,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    this.shellMesh = new THREE.Mesh(shellGeo, shellMat);
    this.shellMesh.castShadow = true;
    this.shellMesh.receiveShadow = true;
    this.shellMesh.position.copy(this.coreMesh.position);
    this.rootGroup.add(this.shellMesh);

    const sPos = shellGeo.attributes.position.array;
    this.shellRestPositions = new Float32Array(sPos);
    this.shellVelocities = new Float32Array(sPos.length);

    this._redrawCrackTextures();
    this._updateShellMaterialAppearance();
    this._buildToppings(config.toppings);
    this._emitShellState();
  }

  _updateShellMaterialAppearance() {
    if (!this.shellMesh || !this.config) return;
    const mat = this.shellMesh.material;
    const tempBoost = this.tempId === 'cold' ? -0.08 : this.tempId === 'warm' ? 0.14 : 0;
    mat.roughness = clamp((this.config.iceTranslucent ? 0.1 : 0.22) + tempBoost, 0.05, 0.58);
    mat.opacity = this.integrity <= 4
      ? 0.0
      : this.config.iceTranslucent
        ? 0.76
        : 0.96;
    this.shellMesh.visible = this.integrity > 4;
  }

  _redrawCrackTextures() {
    if (!this.config) return;
    const w = 512;
    const h = 512;

    // 1. 颜色贴图（蜡色 + 裂纹白痕 + 冰霜感）
    const cctx = this.crackColorCtx;
    cctx.fillStyle = this.config.waxColor;
    cctx.fillRect(0, 0, w, h);

    if (this.config.iceTranslucent) {
      const sheen = cctx.createLinearGradient(0, 0, w, h);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      sheen.addColorStop(0.5, 'rgba(210, 245, 255, 0.15)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0.32)');
      cctx.fillStyle = sheen;
      cctx.fillRect(0, 0, w, h);
    }

    // 2. Alpha 遮罩（白色不透明 = 完好蜡壳，黑色透明 = 剥落区域）
    const actx = this.crackCtx;
    actx.fillStyle = '#ffffff';
    actx.fillRect(0, 0, w, h);

    // 绘制裂纹分支
    cctx.strokeStyle = 'rgba(255, 252, 246, 0.9)';
    cctx.lineCap = 'round';
    actx.strokeStyle = '#404040';
    for (const mark of this.crackMarks) {
      const cx = mark.u * w;
      const cy = (1 - mark.v) * h;
      cctx.lineWidth = mark.width;
      actx.lineWidth = Math.max(1, mark.width * 0.75);
      for (const ray of mark.rays) {
        cctx.beginPath();
        cctx.moveTo(cx, cy);
        cctx.lineTo(cx + ray.mx, cy + ray.my);
        cctx.lineTo(cx + ray.ex, cy + ray.ey);
        cctx.stroke();

        actx.beginPath();
        actx.moveTo(cx, cy);
        actx.lineTo(cx + ray.mx, cy + ray.my);
        actx.lineTo(cx + ray.ex, cy + ray.ey);
        actx.stroke();
      }
    }

    // 绘制剥落孔洞（多边形锯齿缺口）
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

      // 缺口边缘微白翻边
      cctx.strokeStyle = 'rgba(255, 248, 240, 0.85)';
      cctx.lineWidth = 3;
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
      mat = new THREE.MeshStandardMaterial({ color: 0xfff8ef, roughness: 0.16, metalness: 0.15 });
    } else if (toppingId === 'gold-leaf') {
      geo = new THREE.BoxGeometry(0.09, 0.012, 0.07);
      mat = new THREE.MeshStandardMaterial({ color: 0xe6b94c, roughness: 0.25, metalness: 0.85 });
    } else if (toppingId === 'sugar-crystal') {
      geo = new THREE.OctahedronGeometry(0.045, 0);
      mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.08 });
    } else {
      geo = new THREE.SphereGeometry(0.028, 8, 6);
      mat = new THREE.MeshStandardMaterial({ color: 0x5c8a47, roughness: 0.88, metalness: 0.0 });
    }

    const totalVerts = posAttr.count;
    for (let i = 0; i < count; i++) {
      const vIdx = Math.floor(((i * 97 + 13) % totalVerts));
      const vx = posAttr.getX(vIdx);
      const vy = posAttr.getY(vIdx);
      const vz = posAttr.getZ(vIdx);
      if (vy < 0.08) continue;

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(vx * 1.01, vy * 1.01 + baseY, vz * 1.01);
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
    this.embeddedCrumbs = [];
  }

  _spawnShards(worldPoint, count, { secondary = false } = {}) {
    if (!this.config || count <= 0) return;
    const maxShards = 52;
    while (this.shards.length > maxShards) {
      const old = this.shards.shift();
      this.shardGroup.remove(old.mesh);
      old.mesh.geometry.dispose();
      old.mesh.material.dispose();
    }

    const baseColor = new THREE.Color(this.config.waxColor);
    for (let i = 0; i < count; i++) {
      const size = secondary ? 0.07 + Math.random() * 0.06 : 0.12 + Math.random() * 0.12;
      const shape = new THREE.Shape();
      const sides = 4 + (i % 3);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const r = size * (0.65 + Math.random() * 0.45);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (s === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      shape.closePath();

      const thickness = 0.018 + (this.config.waxLayers - 1) * 0.008;
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: false,
      });
      const mat = new THREE.MeshPhysicalMaterial({
        color: baseColor.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.08),
        roughness: this.config.iceTranslucent ? 0.12 : 0.25,
        clearcoat: 0.9,
        transparent: this.config.iceTranslucent,
        opacity: this.config.iceTranslucent ? 0.82 : 1.0,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.copy(worldPoint);
      mesh.position.x += (Math.random() - 0.5) * 0.22;
      mesh.position.y += 0.05 + Math.random() * 0.1;
      mesh.position.z += (Math.random() - 0.5) * 0.22;
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.shardGroup.add(mesh);

      const outDir = worldPoint.clone().normalize();
      const speed = this.reducedMotion ? 0.8 : 1.7 + Math.random() * 1.4;
      this.shards.push({
        mesh,
        vel: new THREE.Vector3(
          outDir.x * speed + (Math.random() - 0.5) * 1.2,
          1.1 + Math.random() * 1.4,
          outDir.z * speed + (Math.random() - 0.5) * 1.2,
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 7,
          (Math.random() - 0.5) * 7,
          (Math.random() - 0.5) * 7,
        ),
        bounced: false,
        settled: false,
      });
    }
  }

  _addCrackAtUv(uv, isPeel, isPress) {
    const u = clamp(uv?.x ?? Math.random(), 0.05, 0.95);
    const v = clamp(uv?.y ?? Math.random(), 0.05, 0.95);
    const rays = [];
    const rayCount = isPress ? 7 : 5;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const len = (isPress ? 42 : 28) + Math.random() * 36;
      const midLen = len * 0.52;
      const bend = a + (Math.random() - 0.5) * 0.45;
      rays.push({
        mx: Math.cos(a) * midLen,
        my: Math.sin(a) * midLen,
        ex: Math.cos(a) * midLen + Math.cos(bend) * (len - midLen),
        ey: Math.sin(a) * midLen + Math.sin(bend) * (len - midLen),
      });
    }
    this.crackMarks.push({ u, v, width: isPress ? 3.2 : 2.1, rays });

    if (isPeel || this.integrity < 58) {
      const rBase = isPeel ? 36 + Math.random() * 24 : 22 + Math.random() * 18;
      const pts = [];
      const sides = 7;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const r = rBase * (0.68 + Math.random() * 0.48);
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      this.peelHoles.push({ u, v, pts });
    }

    this._redrawCrackTextures();
  }

  _applySoftDeformation(localPoint, gestureId, strength = 1.0) {
    if (!this.coreMesh || !this.restPositions) return;
    const phys = computeEffectivePhysics(this.feelId, this.tempId, this.config?.waxLayers || 2);
    const radius = gestureId === 'press' ? 1.55 : gestureId === 'pinch' ? 0.78 : 0.68;
    const forceMul = (this.reducedMotion ? 0.45 : 1.0) * phys.depthScale * strength;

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
          // 多指掌压：整体向下压扁并向四周膨出（体积守恒感）
          const influence = Math.exp(-(dist * dist) / (radius * radius));
          vel[idx + 1] -= 5.8 * influence * forceMul;
          vel[idx] += rx * 2.6 * phys.bulge * influence * forceMul;
          vel[idx + 2] += rz * 2.6 * phys.bulge * influence * forceMul;
        } else if (gestureId === 'pinch') {
          // 指尖捏起：中心向内收拢并微拉出脊峰
          if (dist < radius) {
            const falloff = 1 - dist / radius;
            vel[idx] -= dx * 5.2 * falloff * forceMul;
            vel[idx + 2] -= dz * 5.2 * falloff * forceMul;
            vel[idx + 1] += 3.8 * falloff * forceMul;
          }
        } else if (gestureId === 'peel') {
          // 剥壳轻扯：表层外翻微震
          if (dist < radius) {
            const falloff = 1 - dist / radius;
            vel[idx] += localPoint.x * 2.4 * falloff * forceMul;
            vel[idx + 1] += 2.2 * falloff * forceMul;
            vel[idx + 2] += localPoint.z * 2.4 * falloff * forceMul;
          }
        } else {
          // 戳：沿法线向内深戳 + 外围微凸
          if (dist < radius) {
            const falloff = Math.cos((dist / radius) * (Math.PI / 2));
            const len = Math.max(0.15, Math.sqrt(localPoint.x ** 2 + localPoint.y ** 2 + localPoint.z ** 2));
            vel[idx] -= (localPoint.x / len) * 6.4 * falloff * forceMul;
            vel[idx + 1] -= (localPoint.y / len) * 6.4 * falloff * forceMul;
            vel[idx + 2] -= (localPoint.z / len) * 6.4 * falloff * forceMul;
          } else if (dist < radius * 1.55) {
            const ring = 1 - (dist - radius) / (radius * 0.55);
            vel[idx] += rx * 1.1 * phys.bulge * ring * forceMul;
            vel[idx + 2] += rz * 1.1 * phys.bulge * ring * forceMul;
          }
        }
      }
    };

    deformTarget(this.coreMesh, this.restPositions, this.velocities);
    if (this.shellMesh && this.shellMesh.visible) {
      deformTarget(this.shellMesh, this.shellRestPositions, this.shellVelocities);
    }
  }

  _interactAtHit(hit, gestureId, pan = 0, strength = 1.0) {
    const localPt = this.coreMesh.worldToLocal(hit.point.clone());
    this._applySoftDeformation(localPt, gestureId, strength);

    const impact = applyShellImpact({
      integrity: this.integrity,
      gestureId,
      tempId: this.tempId,
      waxLayers: this.config?.waxLayers || 2,
      strength,
    });

    const prevIntegrity = this.integrity;
    this.integrity = impact.integrity;

    if (prevIntegrity > 0 && impact.damage > 0) {
      this._addCrackAtUv(hit.uv, gestureId === 'peel', gestureId === 'press');
      if (impact.spawnShards > 0) {
        this._spawnShards(hit.point, impact.spawnShards, { secondary: impact.secondaryShatter });
      }
      this._updateShellMaterialAppearance();
    }

    // 二次碎化：掌压时让盘面已有碎片小幅跳动并微微嵌入/飞散
    if (impact.secondaryShatter && this.shards.length > 0) {
      for (const s of this.shards) {
        if (s.settled) {
          s.settled = false;
          s.vel.y = 0.5 + Math.random() * 0.6;
          s.vel.x = (Math.random() - 0.5) * 0.8;
          s.vel.z = (Math.random() - 0.5) * 0.8;
        }
      }
    }

    this._emitShellState();
    this.callbacks.onInteract?.({
      gestureId,
      pan,
      impact,
      feelId: this.feelId,
      tempId: this.tempId,
      waxLayers: this.config?.waxLayers || 2,
    });
  }

  triggerKeyboardAction(gestureId = this.gestureId) {
    if (!this.webglAvailable || !this.coreMesh) {
      const impact = applyShellImpact({
        integrity: this.integrity,
        gestureId,
        tempId: this.tempId,
        waxLayers: this.config?.waxLayers || 2,
        strength: 1.0,
      });
      this.integrity = impact.integrity;
      this._emitShellState();
      this.callbacks.onInteract?.({
        gestureId,
        pan: 0,
        impact,
        feelId: this.feelId,
        tempId: this.tempId,
        waxLayers: this.config?.waxLayers || 2,
      });
      return;
    }

    // 在当前面向相机的表面选取一个自然落点
    const worldPt = new THREE.Vector3(
      Math.sin(this.cameraAngle) * 0.85,
      0.52,
      Math.cos(this.cameraAngle) * 0.85,
    );
    const uv = new THREE.Vector2(0.25 + Math.random() * 0.5, 0.35 + Math.random() * 0.45);
    this._interactAtHit({ point: worldPt, uv }, gestureId, 0, 1.05);
  }

  rotateBy(deltaRad) {
    this.targetCameraAngle += deltaRad;
  }

  resetShell() {
    this.integrity = 100;
    this.crackMarks = [];
    this.peelHoles = [];
    if (this.webglAvailable) {
      this._clearShards();
      this._redrawCrackTextures();
      this._updateShellMaterialAppearance();
    }
    this._emitShellState();
  }

  _emitShellState() {
    this.callbacks.onShellChange?.({
      integrity: this.integrity,
      shellState: deriveShellState(this.integrity),
      shardCount: this.shards.length,
    });
  }

  _updateCameraPosition() {
    const x = Math.sin(this.cameraAngle) * Math.cos(this.cameraPitch) * this.cameraRadius;
    const y = Math.sin(this.cameraPitch) * this.cameraRadius + 0.15;
    const z = Math.cos(this.cameraAngle) * Math.cos(this.cameraPitch) * this.cameraRadius;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, -0.15, 0);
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
      if (hit) {
        this.pointerMode = 'squish';
        this._interactAtHit(hit, this.gestureId, pan, 1.0);
        this.lastDragActionAt = performance.now();
      } else {
        this.pointerMode = 'orbit';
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
        this.cameraPitch = clamp(this.cameraPitch + dy * 0.006, 0.22, 1.18);
      } else if (this.pointerMode === 'squish') {
        const now = performance.now();
        if (now - this.lastDragActionAt > 110) {
          const pan = this._updatePointerNdc(e.clientX, e.clientY);
          const hit = this._raycastSquishy();
          if (hit) {
            this._interactAtHit(hit, this.gestureId, pan, 0.72);
            this.lastDragActionAt = now;
          }
        }
      }
    };

    this._onPointerUp = () => {
      this.isPointerDown = false;
      this.pointerMode = null;
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    if (!this.webglAvailable || !this.renderer) return;
    const rect = this.canvas.parentElement?.getBoundingClientRect() || this.canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _stepSoftBody(mesh, rest, vel, dt, stiffness, damping) {
    if (!mesh || !rest || !vel) return;
    const pos = mesh.geometry.attributes.position;
    const arr = pos.array;
    let moved = false;

    for (let i = 0; i < arr.length; i++) {
      const disp = arr[i] - rest[i];
      if (Math.abs(disp) > 0.0004 || Math.abs(vel[i]) > 0.0004) {
        const acc = -stiffness * disp - damping * vel[i];
        vel[i] += acc * dt;
        arr[i] += vel[i] * dt;
        // 防止极端形变
        const nextDisp = clamp(arr[i] - rest[i], -0.46, 0.46);
        arr[i] = rest[i] + nextDisp;
        moved = true;
      }
    }

    if (moved) {
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  }

  _stepShards(dt) {
    const floorY = -0.84;
    for (const s of this.shards) {
      if (s.settled) continue;
      s.vel.y -= 9.8 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += s.rotVel.x * dt;
      s.mesh.rotation.y += s.rotVel.y * dt;
      s.mesh.rotation.z += s.rotVel.z * dt;

      if (s.mesh.position.y <= floorY) {
        s.mesh.position.y = floorY;
        if (!s.bounced) {
          s.bounced = true;
          const pan = clamp(s.mesh.position.x / 2.2, -0.8, 0.8);
          this.callbacks.onTrayBounce?.({ pan, trayId: this.trayId, strength: 0.55 });
        }
        s.vel.y = Math.abs(s.vel.y) * 0.28;
        s.vel.x *= 0.68;
        s.vel.z *= 0.68;
        s.rotVel.multiplyScalar(0.55);

        if (s.vel.y < 0.14 && Math.abs(s.vel.x) < 0.08 && Math.abs(s.vel.z) < 0.08) {
          s.settled = true;
          s.vel.set(0, 0, 0);
          s.rotVel.set(0, 0, 0);
        }
      }
    }
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.045);
    const elapsed = this.clock.elapsedTime;

    // 平滑镜头旋转
    this.cameraAngle += (this.targetCameraAngle - this.cameraAngle) * Math.min(1, dt * 8);
    this._updateCameraPosition();

    // 轻微呼吸起伏（遵循 prefers-reduced-motion）
    if (this.rootGroup && !this.reducedMotion) {
      this.rootGroup.position.y = Math.sin(elapsed * 1.9) * 0.015;
    }

    const phys = computeEffectivePhysics(this.feelId, this.tempId, this.config?.waxLayers || 2);
    this._stepSoftBody(this.coreMesh, this.restPositions, this.velocities, dt, phys.stiffness, phys.damping);
    if (this.shellMesh && this.shellMesh.visible) {
      this._stepSoftBody(this.shellMesh, this.shellRestPositions, this.shellVelocities, dt, phys.stiffness * 1.15, phys.damping * 1.1);
    }
    this._stepShards(dt);

    this.renderer.render(this.scene, this.camera);
  }
}

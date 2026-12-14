(function () {
    'use strict';
    
    if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
      CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
        var radius = Math.max(0, Math.min(Number(r) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
        this.moveTo(x + radius, y);
        this.lineTo(x + w - radius, y);
        this.quadraticCurveTo(x + w, y, x + w, y + radius);
        this.lineTo(x + w, y + h - radius);
        this.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        this.lineTo(x + radius, y + h);
        this.quadraticCurveTo(x, y + h, x, y + h - radius);
        this.lineTo(x, y + radius);
        this.quadraticCurveTo(x, y, x + radius, y);
        return this;
      };
    }

const webOutput = (() => {
 const fileName = s => (s || "我的作品.png").replace(/[\\/:*?"<>|\n]/g, "-");
 function urlOf(source) {
   if(typeof source==='string'&&source.startsWith('data:image/png;base64,'))return source;
   if(source instanceof HTMLCanvasElement && source.width && source.height) return source.toDataURL('image/png');
   throw Error('请先生成作品。');
 }
 function save(source, name) {
   const a=document.createElement('a');
   a.href=urlOf(source);a.download=fileName(name);a.rel='noopener';
   document.body.appendChild(a);a.click();a.remove();
   return '已请求下载 PNG。若没有下载，请长按作品图保存。';
 }
 async function copy(text,el){
   try {await navigator.clipboard.writeText(text);return '已复制分享文字';}
   catch{
    if(el){
     const selection=window.getSelection(),r=document.createRange();
     r.selectNodeContents(el);selection.removeAllRanges();selection.addRange(r);
    }
    return '请长按文字，或按 Ctrl+C 复制';
   }
 }
 async function share(source,text,name){
   if(navigator.share&&navigator.canShare&&typeof File!=='undefined'){
    try{
     const bytes=Uint8Array.from(atob(urlOf(source).split(',')[1]),x=>x.charCodeAt(0));
     const file=new File([bytes],fileName(name),{type:'image/png'});
     if(navigator.canShare({files:[file]})){
      await navigator.share({files:[file],text});return '分享面板已关闭';
     }
    }catch(e){if(e.name==='AbortError')return '已取消分享'}
   }
   return save(source,name);
 }
 function open(dialog){
   if(!dialog.dataset.bound){
    dialog.dataset.bound='1';
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('dialog-open')})
   }
   document.body.classList.add('dialog-open');dialog.showModal()
 }
 return {save,share,copy,open};
})();

    
    const PALETTES = [
      {
        id: 'kongshan',
        name: '空山新雨',
        poetic: '黛绿松烟 · 清露微凉',
        colors: ['#265347', '#5E8E7B', '#ADC2B0', '#E5DAB8'],
        couplet: ['落色于水', '浮光入扇']
      },
      {
        id: 'taozhi',
        name: '桃之夭夭',
        poetic: '胭脂春水 · 灼灼其华',
        colors: ['#B34B65', '#DE8D9E', '#F4C9CC', '#8DA798'],
        couplet: ['春水初生', '桃色入骨']
      },
      {
        id: 'dunhuang',
        name: '敦煌飞天',
        poetic: '石青朱砂 · 泥金流沙',
        colors: ['#9B3B2D', '#D77A44', '#E0BE71', '#35666E'],
        couplet: ['大漠浮金', '丝路流霞']
      },
      {
        id: 'canghai',
        name: '沧海月明',
        poetic: '远山黛蓝 · 月白潮生',
        colors: ['#1E3F66', '#517A9E', '#A5C3CB', '#E7EAE0'],
        couplet: ['沧海生烟', '明月入怀']
      },
      {
        id: 'taihen',
        name: '苔痕阶绿',
        poetic: '苍苔竹影 · 宣纸生香',
        colors: ['#385035', '#6C8456', '#B3BE8E', '#E0D5B4'],
        couplet: ['苔痕上阶', '清风自来']
      },
      {
        id: 'liujin',
        name: '鎏金水墨',
        poetic: '松烟浓墨 · 碎金点染',
        colors: ['#242627', '#616664', '#B5AB9A', '#D5B05A'],
        couplet: ['墨分五色', '鎏金成风']
      }
    ];

    const DIP_METHODS = {
      vertical: {
        label: '垂直',
        tip: '落扇要稳、入水要慢，纹样才细腻不乱'
      },
      diagonal: {
        label: '斜插',
        tip: '斜角轻切入水，漆纹如烟云斜卷'
      },
      rotate: {
        label: '旋转',
        tip: '缓缓旋腕入水，花色自中心晕开'
      },
      zigzag: {
        label: 'Z字',
        tip: '左右轻摆入水，水波叠出灵动褶纹'
      },
      free: {
        label: '自由',
        tip: '按住素扇向下轻拖，亲手控制入水深浅'
      }
    };

    const TITLE_SUGGESTIONS = ['空山新雨', '清风徐来', '浮生半日', '一扇青绿', '山海入怀', '自在清欢'];

    function getGanzhiColophon(date = new Date()) {
      const stems = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
      const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
      const y = date.getFullYear();
      const m = date.getMonth() + 1;
      const stem = stems[(y - 4) % 10];
      const branch = branches[(y - 4) % 12];

      const seasons = [
        ['季冬', '寒梅映雪'], // Jan
        ['孟春', '东风解冻'], // Feb
        ['仲春', '草长莺飞'], // Mar
        ['季春', '花影扶疏'], // Apr
        ['孟夏', '清和初夏'], // May
        ['仲夏', '荷风送香'], // Jun
        ['季夏', '竹影生凉'], // Jul
        ['孟秋', '新凉入袂'], // Aug
        ['仲秋', '桂影清秋'], // Sep
        ['季秋', '霜叶初红'], // Oct
        ['孟冬', '长风送爽'], // Nov
        ['孟冬', '长风送爽']  // Dec (2026-12 -> 丙午孟冬 长风送爽 造兴)
      ];
      const [seasonName, breeze] = seasons[m - 1] || ['仲秋', '清风徐来'];
      return `${stem}${branch}${seasonName} ${breeze} 造兴`;
    }

    
    class LacquerBasinEngine {
      constructor(canvas, size = 240) {
        this.canvas = canvas;
        this.size = size;
        this.canvas.width = size;
        this.canvas.height = size;
        this.ctx = canvas.getContext('2d', { willReadFrequently: true });
        this.imageData = this.ctx.createImageData(size, size);
        this.imageU32 = new Uint32Array(this.imageData.data.buffer);
        this.pixels = new Uint32Array(size * size);
        this.buffer = new Uint32Array(size * size);
        this.usedColors = [];
        this.dropCount = 0;
        this.dirty = false;
        this.clearWater();
      }

      packRGBA(r, g, b, a = 255) {
        return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 8 ? g : g) << 8) | (r & 255);
      }

      hexToRGB(hex) {
        const clean = hex.replace('#', '');
        return [
          parseInt(clean.slice(0, 2), 16),
          parseInt(clean.slice(2, 4), 16),
          parseInt(clean.slice(4, 6), 16)
        ];
      }

      clearWater() {
        const bg = ((255 << 24) | (234 << 16) | (241 << 8) | 244) >>> 0; // #F4F1EA
        this.pixels.fill(bg);
        this.usedColors = [];
        this.dropCount = 0;
        this.render();
      }

      dropPigment(cx, cy, radius, hexColor, deferRender = false) {
        const [cr, cg, cb] = this.hexToRGB(hexColor);
        const r2 = radius * radius;
        const softEdge = Math.max(2.2, radius * 0.08);
        const outerR = radius + softEdge;
        const outerR2 = outerR * outerR;
        const size = this.size;
        const src = this.pixels;
        const dst = this.buffer;

        for (let y = 0; y < size; y++) {
          const dy = y - cy;
          const row = y * size;
          for (let x = 0; x < size; x++) {
            const dx = x - cx;
            const d2 = dx * dx + dy * dy;
            const idx = row + x;
            if (d2 <= r2) {

              const d = Math.sqrt(d2);
              const t = d > radius - softEdge ? (radius - d) / softEdge : 1;
              if (t >= 0.99) {
                dst[idx] = ((255 << 24) | (cb << 16) | (cg << 8) | cr) >>> 0;
              } else {
                const under = src[idx];
                const ur = under & 255;
                const ug = (under >>> 8) & 255;
                const ub = (under >>> 16) & 255;
                const rr = Math.round(ur + (cr - ur) * (0.65 + 0.35 * t));
                const rg = Math.round(ug + (cg - ug) * (0.65 + 0.35 * t));
                const rb = Math.round(ub + (cb - ub) * (0.65 + 0.35 * t));
                dst[idx] = ((255 << 24) | (rb << 16) | (rg << 8) | rr) >>> 0;
              }
            } else {
              const scale = Math.sqrt(1 - r2 / d2);
              const sx = cx + dx * scale;
              const sy = cy + dy * scale;
              if (sx >= 0 && sx < size - 1 && sy >= 0 && sy < size - 1) {
                const ix = sx | 0;
                const iy = sy | 0;
                const fx = sx - ix;
                const fy = sy - iy;
                const i00 = iy * size + ix;
                const p00 = src[i00];
                const p10 = src[i00 + 1];
                const p01 = src[i00 + size];
                const p11 = src[i00 + size + 1];
                const w00 = (1 - fx) * (1 - fy);
                const w10 = fx * (1 - fy);
                const w01 = (1 - fx) * fy;
                const w11 = fx * fy;
                const r = ((p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11) | 0;
                const g = (((p00 >>> 8) & 255) * w00 + ((p10 >>> 8) & 255) * w10 + ((p01 >>> 8) & 255) * w01 + ((p11 >>> 8) & 255) * w11) | 0;
                const b = (((p00 >>> 16) & 255) * w00 + ((p10 >>> 16) & 255) * w10 + ((p01 >>> 16) & 255) * w01 + ((p11 >>> 16) & 255) * w11) | 0;
                if (d2 < outerR2) {
                  const blend = 1 - (Math.sqrt(d2) - radius) / softEdge;
                  const fr = Math.round(r + (cr - r) * blend * 0.35);
                  const fg = Math.round(g + (cg - g) * blend * 0.35);
                  const fb = Math.round(b + (cb - b) * blend * 0.35);
                  dst[idx] = ((255 << 24) | (fb << 16) | (fg << 8) | fr) >>> 0;
                } else {
                  dst[idx] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
                }
              } else {
                dst[idx] = src[idx];
              }
            }
          }
        }

        this.pixels.set(dst);
        this.dropCount++;
        if (!this.usedColors.includes(hexColor)) {
          this.usedColors.push(hexColor);
        }
        if (deferRender) this.dirty = true;
        else this.render();
      }

      swirlStroke(x0, y0, x1, y1, radiusFactor = 0.28, deferRender = false) {
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 0.8) return;
        const amount = Math.min(len * 0.62, this.size * 0.068);
        const ux = (x1 - x0) / len;
        const uy = (y1 - y0) / len;
        const radius = this.size * radiusFactor;
        const r2 = radius * radius;
        const invR2 = 1 / r2;
        const size = this.size;
        const src = this.pixels;
        const dst = this.buffer;

        const minY = Math.max(0, Math.floor(y0 - radius));
        const maxY = Math.min(size - 1, Math.ceil(y0 + radius));
        const minX = Math.max(0, Math.floor(x0 - radius));
        const maxX = Math.min(size - 1, Math.ceil(x0 + radius));

        dst.set(src);
        for (let y = minY; y <= maxY; y++) {
          const dy = y - y0;
          const dy2 = dy * dy;
          const row = y * size;
          for (let x = minX; x <= maxX; x++) {
            const dx = x - x0;
            const d2 = dx * dx + dy2;
            if (d2 >= r2) continue;
            const t = 1 - d2 * invR2;
            const shift = amount * t * t;
            const sx = Math.max(0, Math.min(size - 1.001, x - ux * shift));
            const sy = Math.max(0, Math.min(size - 1.001, y - uy * shift));
            const ix = sx | 0;
            const iy = sy | 0;
            const fx = sx - ix;
            const fy = sy - iy;
            const i00 = iy * size + ix;
            const p00 = src[i00];
            const p10 = src[i00 + 1];
            const p01 = src[i00 + size];
            const p11 = src[i00 + size + 1];
            const w00 = (1 - fx) * (1 - fy);
            const w10 = fx * (1 - fy);
            const w01 = (1 - fx) * fy;
            const w11 = fx * fy;
            const r = ((p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11) | 0;
            const g = (((p00 >>> 8) & 255) * w00 + ((p10 >>> 8) & 255) * w10 + ((p01 >>> 8) & 255) * w01 + ((p11 >>> 8) & 255) * w11) | 0;
            const b = (((p00 >>> 16) & 255) * w00 + ((p10 >>> 16) & 255) * w10 + ((p01 >>> 16) & 255) * w01 + ((p11 >>> 16) & 255) * w11) | 0;
            dst[row + x] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
          }
        }
        this.pixels.set(dst);
        if (deferRender) this.dirty = true;
        else this.render();
      }

      vortexStir(angleStrength = 1.35, deferRender = false) {
        const size = this.size;
        const half = size * 0.5;
        const maxR = half * 0.94;
        const src = this.pixels;
        const dst = this.buffer;

        for (let y = 0; y < size; y++) {
          const dy = y - half;
          const row = y * size;
          for (let x = 0; x < size; x++) {
            const dx = x - half;
            const r = Math.hypot(dx, dy);
            const idx = row + x;
            if (r >= maxR || r < 0.001) {
              dst[idx] = src[idx];
              continue;
            }
            const norm = r / maxR;
            const theta = angleStrength * Math.pow(1 - norm, 1.55);
            const cos = Math.cos(theta);
            const sin = Math.sin(theta);
            const sx = Math.max(0, Math.min(size - 1.001, half + dx * cos - dy * sin));
            const sy = Math.max(0, Math.min(size - 1.001, half + dx * sin + dy * cos));
            const ix = sx | 0;
            const iy = sy | 0;
            const fx = sx - ix;
            const fy = sy - iy;
            const i00 = iy * size + ix;
            const p00 = src[i00];
            const p10 = src[i00 + 1];
            const p01 = src[i00 + size];
            const p11 = src[i00 + size + 1];
            const w00 = (1 - fx) * (1 - fy);
            const w10 = fx * (1 - fy);
            const w01 = (1 - fx) * fy;
            const w11 = fx * fy;
            const rC = ((p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11) | 0;
            const gC = (((p00 >>> 8) & 255) * w00 + ((p10 >>> 8) & 255) * w10 + ((p01 >>> 8) & 255) * w01 + ((p11 >>> 8) & 255) * w11) | 0;
            const bC = (((p00 >>> 16) & 255) * w00 + ((p10 >>> 16) & 255) * w10 + ((p01 >>> 16) & 255) * w01 + ((p11 >>> 16) & 255) * w11) | 0;
            dst[idx] = ((255 << 24) | (bC << 16) | (gC << 8) | rC) >>> 0;
          }
        }
        this.pixels.set(dst);
        if (deferRender) this.dirty = true;
        else this.render();
      }

      seedPalette(colors) {
        this.clearWater();
        const s = this.size;
        const cx = s * 0.5;
        const cy = s * 0.5;

        const drops = [
          [0, 0, 0.20, 0],
          [-0.12, -0.08, 0.14, 1],
          [0.14, 0.06, 0.15, 2],
          [-0.04, 0.13, 0.12, 3],
          [0.06, -0.14, 0.11, 0],
          [0.02, 0.02, 0.09, 1],
          [-0.16, 0.08, 0.10, 2]
        ];
        drops.forEach(([ox, oy, rf, ci]) => {
          this.dropPigment(cx + ox * s, cy + oy * s, rf * s, colors[ci % colors.length]);
        });
        this.swirlStroke(s * 0.22, s * 0.34, s * 0.78, s * 0.44, 0.32);
        this.swirlStroke(s * 0.76, s * 0.64, s * 0.24, s * 0.56, 0.30);
      }



      createDyedTexture(method = 'vertical', freeOffset = { x: 0, y: 0, tilt: 0 }, freePath = []) {
        const size = this.size;
        const out = document.createElement('canvas');
        out.width = size;
        out.height = size;
        const octx = out.getContext('2d');
        const img = octx.createImageData(size, size);
        const dst = new Uint32Array(img.data.buffer);
        const src = this.pixels;
        const half = size * 0.5;

        const hasPath = Array.isArray(freePath) && freePath.length >= 2;
        function sampleFreeAt(v) {
          if (!hasPath) return { x: freeOffset.x || 0, tilt: freeOffset.tilt || 0 };
          let best = freePath[0];
          let minD = Math.abs(best.p - v);
          for (let i = 1; i < freePath.length; i++) {
            const d = Math.abs(freePath[i].p - v);
            if (d < minD) { minD = d; best = freePath[i]; }
          }
          return best;
        }

        for (let y = 0; y < size; y++) {

          const v = y / (size - 1);
          const ny = v * 2 - 1; // -1..1
          const row = y * size;
          const freePt = method === 'free' ? sampleFreeAt(v) : null;

          for (let x = 0; x < size; x++) {
            const nx = (x - half) / half; // -1..1 across fan width

            const archFlow = (1 - nx * nx) * 0.24; // center of fan drags water film slightly faster
            const fineShear =
              Math.sin(nx * 6.5 + v * 3.8) * 0.042 +
              Math.cos(nx * 12.0 - v * 5.2) * 0.018;

            let u = nx * 0.78;
            let w = (v - 0.5) * 0.92; // compressed sweep so floating film stretches into long flowing ribbons

            if (method === 'vertical') {

              u = nx * (0.72 + v * 0.14) + fineShear;
              w = (v * 0.72 - 0.36) - archFlow * (0.45 + v * 0.65) + Math.sin(nx * 4.2) * 0.07;
            } else if (method === 'diagonal') {

              const diag = nx * 0.68 + (v - 0.5) * 0.68;
              const perp = (v - 0.5) * 0.66 - nx * 0.38;
              u = diag + Math.sin(perp * 5.5) * 0.065 + fineShear;
              w = perp - archFlow * 0.45;
            } else if (method === 'rotate') {

              const spin = v * 2.15 + Math.sin(v * Math.PI) * 0.35;
              const cosS = Math.cos(spin);
              const sinS = Math.sin(spin);
              const rx = nx * 0.74;
              const ry = (v - 0.5) * 0.68;
              u = rx * cosS - ry * sinS + fineShear * 0.8;
              w = rx * sinS + ry * cosS - archFlow * 0.3;
            } else if (method === 'zigzag') {

              const sway = Math.sin(v * Math.PI * 3.4) * 0.32;
              u = nx * 0.68 + sway + fineShear;
              w = (v * 0.76 - 0.38) - archFlow * 0.5 + Math.cos(v * Math.PI * 3.4) * 0.07 * nx;
            } else if (method === 'free') {

              const hx = (freePt ? freePt.x : 0) * 0.42;
              const ht = (freePt ? freePt.tilt : 0);
              const cosT = Math.cos(ht * 1.4);
              const sinT = Math.sin(ht * 1.4);
              const rx = nx * 0.72 + hx;
              const ry = (v * 0.74 - 0.37) - archFlow * 0.5;
              u = rx * cosT - ry * sinT + fineShear;
              w = rx * sinT + ry * cosT;
            }

            const rad = Math.hypot(u, w);
            if (rad > 0.92) {
              const clamp = 0.92 / rad;
              u *= clamp;
              w *= clamp;
            }

            const sx = Math.max(0, Math.min(size - 1.001, half + u * half));
            const sy = Math.max(0, Math.min(size - 1.001, half + w * half));
            const ix = sx | 0;
            const iy = sy | 0;
            const fx = sx - ix;
            const fy = sy - iy;
            const i00 = iy * size + ix;
            const p00 = src[i00];
            const p10 = src[i00 + 1];
            const p01 = src[i00 + size];
            const p11 = src[i00 + size + 1];
            const w00 = (1 - fx) * (1 - fy);
            const w10 = fx * (1 - fy);
            const w01 = (1 - fx) * fy;
            const w11 = fx * fy;
            const rC = ((p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11) | 0;
            const gC = (((p00 >>> 8) & 255) * w00 + ((p10 >>> 8) & 255) * w10 + ((p01 >>> 8) & 255) * w01 + ((p11 >>> 8) & 255) * w11) | 0;
            const bC = (((p00 >>> 16) & 255) * w00 + ((p10 >>> 16) & 255) * w10 + ((p01 >>> 16) & 255) * w01 + ((p11 >>> 16) & 255) * w11) | 0;
            dst[row + x] = ((255 << 24) | (bC << 16) | (gC << 8) | rC) >>> 0;
          }
        }
        octx.putImageData(img, 0, 0);
        return out;
      }

      render() {
        this.imageU32.set(this.pixels);
        this.ctx.putImageData(this.imageData, 0, 0);
        this.dirty = false;
      }

      flush() {
        if (this.dirty) this.render();
      }
    }

    
    const state = {
      step: 0,
      paletteIndex: 0,
      activeColor: PALETTES[0].colors[0],
      shape: 'folding', // 'folding' | 'round'
      dipMethod: 'vertical',
      freeOffset: { x: 0, y: 0, tilt: 0 },
      title: PALETTES[0].name,
      line1: PALETTES[0].couplet[0],
      line2: PALETTES[0].couplet[1],
      sealText: '漆',
      sealMode: 'yin', // 'yin' (红底白字) | 'yang' (白底红字)
      dyedTexture: null,
      posterCanvas: null,
      fanBox: []
    };


  const FANBOX_KEY='huazizai:recentFans:1';
  function loadFanBox(){
   try{
    const items=JSON.parse(localStorage.getItem(FANBOX_KEY)||'[]');
    if(!Array.isArray(items))throw Error();
    state.fanBox=items.filter(x=>x&&typeof x.title==='string'&&typeof x.thumb==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x.thumb)&&['folding','round'].includes(x.shape)).slice(0,8);
   }catch{showToast('暂时无法打开扇匣，仍可下载漆扇。')}
  }
  function persistFanBox(){
    try{localStorage.setItem(FANBOX_KEY,JSON.stringify(state.fanBox));return true}catch{return false}
  }
      
    let toastTimer = null;
    function showToast(msg, duration = 2200) {
      const el = document.getElementById('toast-pill');
      el.textContent = msg;
      el.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('is-visible'), duration);
    }

    function goToStep(nextStep) {
      state.step = nextStep;
      for (let i = 0; i <= 6; i++) {
        const el = document.getElementById('stage-' + i);
        if (el) el.classList.toggle('is-active', i === nextStep);
      }
      

      if (nextStep === 3) {
        startDipScene();
      } else {
        stopDipScene();
      }
      if (nextStep === 4) {
        runEmergeAnimation();
      }
      if (nextStep === 5) {
        renderShowcaseFan();
      }
      if (nextStep === 6) {
        buildAndShowPoster();
      }
    }

    
    let introRaf = null;
    let introT = 0;

    function renderIntroCanvas() {
      const canvas = document.getElementById('intro-canvas');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(540, rect.height);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const driftX = Math.sin(introT * 0.55) * 9;
      const driftY = Math.cos(introT * 0.42) * 6;

      const blobs = [
        { x: w * 0.66 + driftX, y: h * 0.28 + driftY, r: w * 0.44, c: 'rgba(62, 102, 88, 0.115)' },
        { x: w * 0.44 - driftX * 0.7, y: h * 0.38 - driftY * 0.6, r: w * 0.36, c: 'rgba(138, 162, 146, 0.105)' },
        { x: w * 0.72 + driftY * 0.8, y: h * 0.50 - driftX * 0.5, r: w * 0.34, c: 'rgba(35, 32, 29, 0.055)' },
        { x: w * 0.26 - driftY * 0.5, y: h * 0.24 + driftX * 0.4, r: w * 0.28, c: 'rgba(205, 185, 145, 0.12)' }
      ];
      blobs.forEach(b => {
        const g = ctx.createRadialGradient(b.x, b.y, b.r * 0.08, b.x, b.y, b.r);
        g.addColorStop(0, b.c);
        g.addColorStop(1, 'rgba(246, 242, 234, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.save();
      ctx.strokeStyle = 'rgba(110, 103, 95, 0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const phase = ((introT * 0.22 + i * 0.25) % 1);
        const r = 34 + phase * 145;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.52;
        ctx.beginPath();
        ctx.ellipse(w * 0.56, h * 0.38, r, r * 0.52, -0.18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const sway = Math.sin(introT * 0.9) * 0.035;
      ctx.save();
      ctx.translate(w * 0.56, h * 0.37);

      ctx.save();
      ctx.rotate(sway * 0.6);
      const leafGrad = ctx.createRadialGradient(-28, 10, 4, -22, 14, 72);
      leafGrad.addColorStop(0, 'rgba(46, 86, 72, 0.27)');
      leafGrad.addColorStop(1, 'rgba(46, 86, 72, 0.03)');
      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.ellipse(-28, 16, 62, 28, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(55, 50, 44, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(14 + Math.sin(introT * 0.9) * 3, 4);
      ctx.quadraticCurveTo(22, 54, 12, 118);
      ctx.stroke();

      const petals = [
        { ang: -0.45, rx: 12, ry: 28, alpha: 0.16 },
        { ang: 0.45, rx: 12, ry: 28, alpha: 0.16 },
        { ang: -0.20, rx: 14, ry: 34, alpha: 0.22 },
        { ang: 0.20, rx: 14, ry: 34, alpha: 0.22 },
        { ang: 0, rx: 13, ry: 38, alpha: 0.28 }
      ];
      petals.forEach(p => {
        ctx.save();
        ctx.translate(14 + Math.sin(introT * 0.9) * 3, 2);
        ctx.rotate(p.ang + sway);
        const pg = ctx.createLinearGradient(0, -p.ry, 0, 8);
        pg.addColorStop(0, `rgba(169, 59, 47, ${p.alpha})`);
        pg.addColorStop(0.65, `rgba(218, 164, 158, ${p.alpha * 0.7})`);
        pg.addColorStop(1, 'rgba(246, 242, 234, 0.05)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.quadraticCurveTo(-p.rx, -p.ry * 0.45, 0, -p.ry);
        ctx.quadraticCurveTo(p.rx, -p.ry * 0.45, 0, 6);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }

    let introLastTime = 0;
    function loopIntroCanvas(now) {
      if (state.step === 0) {
        const dt = introLastTime ? Math.min(0.05, (now - introLastTime) / 1000) : 0.016;
        introLastTime = now || performance.now();
        introT += dt * 1.15;
        renderIntroCanvas();
        introRaf = requestAnimationFrame(loopIntroCanvas);
      } else {
        introRaf = null;
        introLastTime = 0;
      }
    }

    let step1IntroPlayed = false;
    document.getElementById('stage-0').addEventListener('click', () => {
      if (state.step === 0) {
        goToStep(1);
        if (!step1IntroPlayed) {
          step1IntroPlayed = true;
          animatedSeedPalette(PALETTES[state.paletteIndex].colors);
        }
      }
    });

    
    const basinCanvas = document.getElementById('basin-canvas');
    const rippleCanvas = document.getElementById('ripple-canvas');
    const basinEngine = new LacquerBasinEngine(basinCanvas, 240);
    rippleCanvas.width = 240;
    rippleCanvas.height = 240;
    const rippleCtx = rippleCanvas.getContext('2d');
    const ripples = [];
    const fallingDrops = [];
    const activeBlooms = [];
    const stirTrails = [];
    let stirAnimFrames = 0;
    let seedQueueTimers = [];
    let waterShimmerT = 0;
    let pointerState = null;

    function clearSeedQueue() {
      seedQueueTimers.forEach(t => clearTimeout(t));
      seedQueueTimers = [];
    }

    function spawnRipple(x, y, maxR = 72) {
      ripples.push({ x, y, r: 5, maxR, alpha: 0.62 });
    }

    function animatedDropInk(x, y, targetR, hexColor, withFallingVisual = true) {
      const startBloom = () => {
        spawnRipple(x, y, Math.min(115, targetR * 2.4 + 26));
        activeBlooms.push({
          x,
          y,
          color: hexColor,
          step: 0,
          totalSteps: 7,
          stepRadius: Math.max(9, targetR / 2.25)
        });
      };

      if (withFallingVisual) {
        fallingDrops.push({
          x,
          y,
          color: hexColor,
          progress: 0,
          onHit: startBloom
        });
      } else {
        startBloom();
      }
    }

    function animatedSeedPalette(colors) {
      clearSeedQueue();
      basinEngine.clearWater();
      const s = basinEngine.size;
      const cx = s * 0.5;
      const cy = s * 0.5;
      const drops = [
        [0, 0, 29, 0],
        [-0.14, -0.09, 21, 1],
        [0.15, 0.06, 23, 2],
        [-0.04, 0.14, 18, 3],
        [0.07, -0.14, 17, 0],
        [-0.15, 0.10, 17, 1]
      ];
      drops.forEach(([ox, oy, rad, ci], idx) => {
        const tid = setTimeout(() => {
          animatedDropInk(cx + ox * s, cy + oy * s, rad, colors[ci % colors.length], true);
        }, idx * 145);
        seedQueueTimers.push(tid);
      });
      const stirTid = setTimeout(() => {
        stirAnimFrames = 16;
        spawnRipple(cx, cy, 128);
      }, drops.length * 145 + 220);
      seedQueueTimers.push(stirTid);
    }

    function animateRipples() {
      waterShimmerT += 0.025;

      if (state.step !== 1) {
        requestAnimationFrame(animateRipples);
        return;
      }

      for (let i = activeBlooms.length - 1; i >= 0; i--) {
        const b = activeBlooms[i];
        const rPulse = b.stepRadius * (1 - b.step / (b.totalSteps * 1.45));
        basinEngine.dropPigment(b.x, b.y, Math.max(5, rPulse), b.color, true);
        b.step++;
        if (b.step >= b.totalSteps) {
          activeBlooms.splice(i, 1);
        }
      }

      if (stirAnimFrames > 0) {
        basinEngine.vortexStir(0.095, true);
        stirAnimFrames--;
      }

      if (pointerState && !pointerState.moved && pointerState.holding) {
        const holdElapsed = performance.now() - pointerState.downTime;
        if (holdElapsed > 180 && (holdElapsed - pointerState.lastHoldPulse) > 95 && pointerState.holdPulses < 12) {
          pointerState.lastHoldPulse = holdElapsed;
          pointerState.holdPulses++;
          basinEngine.dropPigment(pointerState.x, pointerState.y, 10 + pointerState.holdPulses * 0.55, state.activeColor, true);
          if (pointerState.holdPulses % 2 === 0) {
            spawnRipple(pointerState.x, pointerState.y, 46 + pointerState.holdPulses * 3);
          }
          
        }
      }

      basinEngine.flush();

      rippleCtx.clearRect(0, 0, rippleCanvas.width, rippleCanvas.height);

      rippleCtx.save();
      const sheenX = 110 + Math.sin(waterShimmerT) * 14;
      const sheenY = 92 + Math.cos(waterShimmerT * 0.8) * 10;
      const sheenG = rippleCtx.createRadialGradient(sheenX, sheenY, 4, sheenX, sheenY, 96);
      sheenG.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
      sheenG.addColorStop(1, 'rgba(255, 255, 255, 0)');
      rippleCtx.fillStyle = sheenG;
      rippleCtx.fillRect(0, 0, rippleCanvas.width, rippleCanvas.height);
      rippleCtx.restore();

      for (let i = stirTrails.length - 1; i >= 0; i--) {
        const tr = stirTrails[i];
        tr.alpha *= 0.88;
        if (tr.alpha < 0.03) {
          stirTrails.splice(i, 1);
          continue;
        }
        rippleCtx.save();
        rippleCtx.strokeStyle = `rgba(255, 255, 255, ${tr.alpha})`;
        rippleCtx.lineWidth = 2.2;
        rippleCtx.lineCap = 'round';
        rippleCtx.beginPath();
        rippleCtx.moveTo(tr.x0, tr.y0);
        rippleCtx.lineTo(tr.x1, tr.y1);
        rippleCtx.stroke();
        rippleCtx.restore();
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 2.1;
        rp.alpha *= 0.945;
        if (rp.alpha < 0.02 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        rippleCtx.save();
        rippleCtx.strokeStyle = `rgba(255, 255, 255, ${rp.alpha})`;
        rippleCtx.lineWidth = 1.7;
        rippleCtx.beginPath();
        rippleCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        rippleCtx.stroke();
        if (rp.r > 14) {
          rippleCtx.strokeStyle = `rgba(35, 32, 29, ${rp.alpha * 0.15})`;
          rippleCtx.lineWidth = 1;
          rippleCtx.beginPath();
          rippleCtx.arc(rp.x, rp.y, rp.r - 7, 0, Math.PI * 2);
          rippleCtx.stroke();
        }
        rippleCtx.restore();
      }

      for (let i = fallingDrops.length - 1; i >= 0; i--) {
        const d = fallingDrops[i];
        d.progress += 0.16;
        if (d.progress >= 1) {
          fallingDrops.splice(i, 1);
          if (d.onHit) d.onHit();
          continue;
        }
        const ease = d.progress * d.progress;
        const dropY = d.y - (1 - ease) * 44;
        const dropR = 4.5 + ease * 4.5;
        rippleCtx.save();

        rippleCtx.fillStyle = `rgba(35, 32, 29, ${0.14 * ease})`;
        rippleCtx.beginPath();
        rippleCtx.ellipse(d.x, d.y + 2, dropR * 1.1, dropR * 0.5, 0, 0, Math.PI * 2);
        rippleCtx.fill();

        rippleCtx.fillStyle = d.color;
        rippleCtx.beginPath();
        rippleCtx.ellipse(d.x, dropY, dropR * 0.85, dropR * (1.25 - ease * 0.25), 0, 0, Math.PI * 2);
        rippleCtx.fill();
        rippleCtx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        rippleCtx.beginPath();
        rippleCtx.arc(d.x - dropR * 0.25, dropY - dropR * 0.25, dropR * 0.24, 0, Math.PI * 2);
        rippleCtx.fill();
        rippleCtx.restore();
      }

      requestAnimationFrame(animateRipples);
    }
    animateRipples();

    const basinWell = document.getElementById('basin-well');
    const basinHint = document.getElementById('basin-hint');

    function getBasinCoords(event) {
      const rect = basinWell.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * basinEngine.size,
        y: ((event.clientY - rect.top) / rect.height) * basinEngine.size
      };
    }

    basinWell.addEventListener('pointerdown', event => {
      event.preventDefault();
      clearSeedQueue();
      basinWell.setPointerCapture(event.pointerId);
      const pt = getBasinCoords(event);
      pointerState = {
        id: event.pointerId,
        x: pt.x,
        y: pt.y,
        startX: pt.x,
        startY: pt.y,
        moved: false,
        holding: true,
        downTime: performance.now(),
        lastHoldPulse: 0,
        holdPulses: 0
      };
      basinHint.classList.add('is-hidden');

      animatedDropInk(pt.x, pt.y, 20 + Math.random() * 8, state.activeColor, true);
      
    });

    basinWell.addEventListener('pointermove', event => {
      if (!pointerState || pointerState.id !== event.pointerId) return;
      const pt = getBasinCoords(event);
      const dist = Math.hypot(pt.x - pointerState.x, pt.y - pointerState.y);
      if (dist > 4) {
        pointerState.moved = true;
        pointerState.holding = false;
        basinEngine.swirlStroke(pointerState.x, pointerState.y, pt.x, pt.y, 0.28, true);
        stirTrails.push({ x0: pointerState.x, y0: pointerState.y, x1: pt.x, y1: pt.y, alpha: 0.52 });
        if (Math.random() < 0.38) spawnRipple(pt.x, pt.y, 46);
        pointerState.x = pt.x;
        pointerState.y = pt.y;
        
      }
    });

    function finishBasinPointer(event) {
      if (!pointerState || pointerState.id !== event.pointerId) return;
      pointerState.holding = false;
      pointerState = null;
    }

    basinWell.addEventListener('pointerup', finishBasinPointer);
    basinWell.addEventListener('pointercancel', finishBasinPointer);

    function buildBegoniaSvgContent(colors) {
      return `
        <g transform="translate(20,20)">
          <circle cx="0" cy="-9" r="9.2" fill="${colors[0]}" opacity="0.92"/>
          <circle cx="9" cy="0" r="9.2" fill="${colors[1]}" opacity="0.92"/>
          <circle cx="0" cy="9" r="9.2" fill="${colors[2]}" opacity="0.92"/>
          <circle cx="-9" cy="0" r="9.2" fill="${colors[3]}" opacity="0.92"/>
          <circle cx="0" cy="0" r="3.4" fill="#F6F2EA"/>
        </g>
      `;
    }

    function renderPaletteControls() {
      const palette = PALETTES[state.paletteIndex];
      const pearlRow = document.getElementById('pearl-row');
      pearlRow.innerHTML = '';
      const swatches = [...palette.colors];

      if (!swatches.some(c => c.toLowerCase() === '#242627' || c.toLowerCase() === '#23201d')) {
        swatches.push('#23201D');
      }
      swatches.forEach((hex, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pearl-dot' + (state.activeColor.toLowerCase() === hex.toLowerCase() ? ' is-active' : '');
        btn.style.setProperty('--pearl-color', hex);
        const isInk = hex.toLowerCase() === '#23201d';
        btn.setAttribute('aria-label', isInk ? '松烟墨' : `${palette.name} 漆色 ${idx + 1}`);
        btn.title = isInk ? '松烟墨（滴墨）' : `${palette.name} 色 ${idx + 1}`;
        btn.addEventListener('click', () => {
          state.activeColor = hex;
          renderPaletteControls();
          
        });
        pearlRow.appendChild(btn);
      });
      document.getElementById('begonia-mini-svg').innerHTML = buildBegoniaSvgContent(palette.colors);
      document.getElementById('active-palette-label').textContent = palette.name;
    }

    function renderBegoniaDialog() {
      const grid = document.getElementById('begonia-grid');
      grid.innerHTML = '';
      PALETTES.forEach((p, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'begonia-card' + (idx === state.paletteIndex ? ' is-selected' : '');
        card.innerHTML = `
          <svg viewBox="0 0 40 40" aria-hidden="true">${buildBegoniaSvgContent(p.colors)}</svg>
          <span class="begonia-name">${p.name}</span>
          <span class="begonia-poetic">${p.poetic}</span>
        `;
        card.addEventListener('click', () => {
          if(idx>=basicCount){byId('palette-dialog').close();openFolio(idx-basicCount);return}
          state.paletteIndex = idx;
          state.activeColor = p.colors[0];
          state.title = p.name;
          state.line1 = p.couplet[0];
          state.line2 = p.couplet[1];
          cancelWet();undos.length=0;redos.length=0;setUndoButtons();animatedSeedPalette(p.colors);
          renderPaletteControls();
          renderBegoniaDialog();
          document.getElementById('palette-dialog').close();
          
        });
        grid.appendChild(card);
      });
    }

    document.getElementById('btn-open-palette').addEventListener('click', () => {
      renderBegoniaDialog();
      webOutput.open(document.getElementById('palette-dialog'));
    });

    document.getElementById('btn-clear').addEventListener('click', () => {
      basinEngine.clearWater();
      spawnRipple(basinEngine.size * 0.5, basinEngine.size * 0.5, 92);
      
      showToast('已换一盆新水');
    });

    document.getElementById('btn-stir').addEventListener('click', () => {
      clearSeedQueue();
      stirAnimFrames = 18;
      spawnRipple(basinEngine.size * 0.5, basinEngine.size * 0.5, 98);
      
    });

    document.getElementById('btn-fanbox').addEventListener('click', () => {
      const box = document.getElementById('fanbox-content');
      if (!state.fanBox.length) {
        box.innerHTML = '<div class="fanbox-empty">成扇后选「收入本机扇匣」，可在此回看。</div>';
      } else {
        const grid = document.createElement('div');
        grid.className = 'fanbox-grid';
        state.fanBox.slice(0, 8).forEach(item => {
          const card = document.createElement('div');
          card.className = 'fanbox-item';

          const image=document.createElement('img');image.src=item.thumb;image.alt=item.title;
          const meta=document.createElement('div');meta.className='fanbox-meta';
          const title=document.createElement('span'),kind=document.createElement('span');
          title.textContent=item.title;kind.textContent=item.shape==='folding'?'折扇':'团扇';
          meta.append(title,kind);card.append(image,meta);
          deliberateDelete(card,()=>{
             const prior=state.fanBox;state.fanBox=prior.filter(x=>x!==item);
             if(persistFanBox())card.remove();else{state.fanBox=prior;card.append(element('small','未能删除，请检查浏览器权限。'))}
          });
          grid.appendChild(card);
        });
        box.innerHTML = '';
        box.appendChild(grid);
      }
      webOutput.open(document.getElementById('fanbox-dialog'));
    });

    document.getElementById('btn-to-step2').addEventListener('click', () => {
      if (basinEngine.dropCount === 0) {
        basinEngine.seedPalette(PALETTES[state.paletteIndex].colors);
      }
      goToStep(2);
    });

    
    document.querySelectorAll('.shape-card').forEach(card => {
      card.addEventListener('click', () => {
        state.shape = card.dataset.shape;
        document.querySelectorAll('.shape-card').forEach(c => {
          const active = c.dataset.shape === state.shape;
          c.classList.toggle('is-selected', active);
          c.setAttribute('aria-pressed', String(active));
        });
        
      });
    });

    document.getElementById('btn-back-step1').addEventListener('click', () => goToStep(1));
    document.getElementById('btn-to-step3').addEventListener('click', () => goToStep(3));

    
    function drawRealisticFan(ctx, { cx, cy, scale, shape, textureCanvas, isBlank = false, clipBottomY = null, rotation = 0, inverted = false, dyeFillRatio = 1 }) {
      ctx.save();
      if (clipBottomY !== null) {
        ctx.beginPath();
        ctx.rect(-2000, -2000, 4000, clipBottomY + 2000);
        ctx.clip();
      }
      ctx.translate(cx, cy);
      if (inverted || rotation) {
        ctx.rotate(rotation + (inverted ? Math.PI : 0));
      }
      ctx.scale(scale, scale);

      if (shape === 'folding') {

        const pivotY = 98;
        const outerR = 166;
        const innerR = 74;
        const startAng = -Math.PI * 0.84;
        const endAng = -Math.PI * 0.16;
        const pleats = 16;

        ctx.save();
        ctx.shadowColor = 'rgba(35, 32, 29, 0.16)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 12;
        ctx.fillStyle = '#F3EEE3';
        ctx.beginPath();
        ctx.arc(0, pivotY, outerR, startAng, endAng);
        ctx.arc(0, pivotY, innerR, endAng, startAng, true);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        for (let i = 0; i <= pleats; i++) {
          const t = i / pleats;
          const ang = startAng + (endAng - startAng) * t;
          const isGuard = (i === 0 || i === pleats);
          ctx.save();
          ctx.translate(0, pivotY);
          ctx.rotate(ang);
          const ribLen = isGuard ? outerR + 3 : outerR - 4;
          const ribW = isGuard ? 7.2 : 2.6;
          const grad = ctx.createLinearGradient(0, -ribW / 2, 0, ribW / 2);
          grad.addColorStop(0, isGuard ? '#C9A875' : '#D5B889');
          grad.addColorStop(0.5, isGuard ? '#9E7949' : '#B38F5C');
          grad.addColorStop(1, isGuard ? '#73532E' : '#8A693E');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(0, -ribW / 2, ribLen, ribW, isGuard ? 3 : 1);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, pivotY, outerR, startAng, endAng);
        ctx.arc(0, pivotY, innerR, endAng, startAng, true);
        ctx.closePath();
        ctx.clip();

        const bg = ctx.createRadialGradient(0, pivotY - 40, 20, 0, pivotY - 30, outerR);
        bg.addColorStop(0, '#FBF8F1');
        bg.addColorStop(1, '#EFE8DA');
        ctx.fillStyle = bg;
        ctx.fillRect(-outerR - 10, pivotY - outerR - 10, (outerR + 10) * 2, outerR + 20);
        if (!isBlank && textureCanvas && dyeFillRatio > 0.01) {
          ctx.save();
          if (dyeFillRatio < 0.99) {

            const dyeH = (outerR - innerR + 40) * Math.min(1, dyeFillRatio);
            ctx.beginPath();
            ctx.rect(-outerR - 10, pivotY - outerR - 10, (outerR + 10) * 2, dyeH + 10);
            ctx.clip();
          }
          ctx.drawImage(textureCanvas, -outerR, pivotY - outerR, outerR * 2, outerR * 1.42);
          ctx.restore();
        }

        for (let i = 0; i < pleats; i++) {
          const a0 = startAng + ((endAng - startAng) * i) / pleats;
          const a1 = startAng + ((endAng - startAng) * (i + 1)) / pleats;
          const mid = (a0 + a1) * 0.5;
          const pGrad = ctx.createLinearGradient(
            Math.cos(a0) * outerR, pivotY + Math.sin(a0) * outerR,
            Math.cos(a1) * outerR, pivotY + Math.sin(a1) * outerR
          );
          if (i % 2 === 0) {
            pGrad.addColorStop(0, 'rgba(35, 28, 20, 0.16)');
            pGrad.addColorStop(0.5, 'rgba(255, 252, 245, 0.08)');
            pGrad.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
          } else {
            pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
            pGrad.addColorStop(0.5, 'rgba(35, 28, 20, 0.04)');
            pGrad.addColorStop(1, 'rgba(35, 28, 20, 0.17)');
          }
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.moveTo(0, pivotY);
          ctx.arc(0, pivotY, outerR + 2, a0, a1);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(35, 28, 20, 0.12)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a0) * innerR, pivotY + Math.sin(a0) * innerR);
          ctx.lineTo(Math.cos(a0) * outerR, pivotY + Math.sin(a0) * outerR);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(130, 96, 56, 0.13)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(mid) * innerR, pivotY + Math.sin(mid) * innerR);
          ctx.lineTo(Math.cos(mid) * (outerR - 6), pivotY + Math.sin(mid) * (outerR - 6));
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, pivotY, outerR - 0.8, startAng, endAng);
        ctx.stroke();
        ctx.restore();

        [startAng, endAng].forEach((ang, idx) => {
          ctx.save();
          ctx.translate(0, pivotY);
          ctx.rotate(ang);
          const g = ctx.createLinearGradient(0, -4, 0, 4);
          g.addColorStop(0, '#D4B483');
          g.addColorStop(0.55, '#9F7A4A');
          g.addColorStop(1, '#6C4E2B');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(-2, idx === 0 ? -6 : -1, outerR + 4, 7, 3);
          ctx.fill();
          ctx.restore();
        });

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, pivotY, 6.2, 0, Math.PI * 2);
        const pinG = ctx.createRadialGradient(-1.5, pivotY - 1.5, 1, 0, pivotY, 6.2);
        pinG.addColorStop(0, '#F5E4B8');
        pinG.addColorStop(0.65, '#B69156');
        pinG.addColorStop(1, '#6B4E2A');
        ctx.fillStyle = pinG;
        ctx.fill();
        ctx.restore();
      } else {

        const r = 116;
        const centerY = -20;

        ctx.save();
        const hGrad = ctx.createLinearGradient(-5, 0, 5, 0);
        hGrad.addColorStop(0, '#C7A270');
        hGrad.addColorStop(0.5, '#8F6A3F');
        hGrad.addColorStop(1, '#5F4324');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.roundRect(-4.5, centerY + r - 12, 9, 98, 4.5);
        ctx.fill();

        ctx.strokeStyle = 'rgba(169, 59, 47, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, centerY + r + 82);
        ctx.quadraticCurveTo(8, centerY + r + 104, 5, centerY + r + 126);
        ctx.stroke();
        ctx.fillStyle = '#A93B2F';
        ctx.beginPath();
        ctx.arc(0, centerY + r + 85, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.shadowColor = 'rgba(35, 32, 29, 0.16)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 12;
        ctx.fillStyle = '#F6F2EA';
        ctx.beginPath();
        ctx.arc(0, centerY, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, centerY, r - 3, 0, Math.PI * 2);
        ctx.clip();
        const bg = ctx.createRadialGradient(-28, centerY - 28, 12, 0, centerY, r);
        bg.addColorStop(0, '#FDFBF6');
        bg.addColorStop(1, '#EFE8DA');
        ctx.fillStyle = bg;
        ctx.fillRect(-r, centerY - r, r * 2, r * 2);
        if (!isBlank && textureCanvas && dyeFillRatio > 0.01) {
          ctx.save();
          if (dyeFillRatio < 0.99) {
            const dyeH = r * 2 * Math.min(1, dyeFillRatio);
            ctx.beginPath();
            ctx.rect(-r, centerY - r, r * 2, dyeH);
            ctx.clip();
          }
          ctx.drawImage(textureCanvas, -r, centerY - r, r * 2, r * 2);
          ctx.restore();
        }

        const sheen = ctx.createLinearGradient(-r, centerY - r, r, centerY + r);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        sheen.addColorStop(1, 'rgba(35, 28, 20, 0.12)');
        ctx.fillStyle = sheen;
        ctx.fillRect(-r, centerY - r, r * 2, r * 2);

        ctx.strokeStyle = 'rgba(130, 96, 56, 0.16)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, centerY + r);
        ctx.lineTo(0, centerY - r + 14);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = '#9D7B4E';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, centerY, r - 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, centerY, r - 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    
    const dipCanvas = document.getElementById('dip-canvas');
    dipCanvas.width = 420;
    dipCanvas.height = 420;
    const dipCtx = dipCanvas.getContext('2d');

    let dipRaf = null;
    let dipProgress = 0; // 0 = hovering above water, 1 = fully dipped
    let dipAutoPlaying = false;
    let dipDragging = false;
    let dipDragStartY = 0;
    let dipDragStartX = 0;
    let dipWavePhase = 0;

    function draw25DBasinBack(ctx, w, h, waterY, rx, ry) {

      ctx.save();
      const sh = ctx.createRadialGradient(w * 0.5, waterY + 62, 18, w * 0.5, waterY + 62, rx * 1.04);
      sh.addColorStop(0, 'rgba(35, 30, 24, 0.16)');
      sh.addColorStop(1, 'rgba(35, 30, 24, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY + 66, rx * 1.05, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      const bodyGrad = ctx.createLinearGradient(w * 0.5 - rx, waterY, w * 0.5 + rx, waterY);
      bodyGrad.addColorStop(0, '#E4DDD1');
      bodyGrad.addColorStop(0.28, '#FAF7F0');
      bodyGrad.addColorStop(0.7, '#EFE9DD');
      bodyGrad.addColorStop(1, '#D4CBB9');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY, rx + 10, ry + 8, 0, 0, Math.PI);
      ctx.quadraticCurveTo(w * 0.5 - rx * 0.88, waterY + 72, w * 0.5, waterY + 76);
      ctx.quadraticCurveTo(w * 0.5 + rx * 0.88, waterY + 72, w * 0.5 + rx + 10, waterY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#F7F3EA';
      ctx.strokeStyle = 'rgba(180, 168, 150, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY, rx + 10, ry + 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();

      const baseWaterGrad = ctx.createRadialGradient(w * 0.5, waterY - 6, 12, w * 0.5, waterY + 2, rx);
      baseWaterGrad.addColorStop(0, '#F6F3EC');
      baseWaterGrad.addColorStop(0.75, '#EEE9DE');
      baseWaterGrad.addColorStop(1, '#E5DFD2');
      ctx.fillStyle = baseWaterGrad;
      ctx.fillRect(w * 0.5 - rx - 4, waterY - ry - 4, rx * 2 + 8, ry * 2 + 12);

      const filmPull = typeof dipProgress === 'number' && state.step === 3 ? dipProgress : (state.step === 4 ? 0.85 : 0);
      const filmShiftX = (state.dipMethod === 'zigzag' && state.step === 3) ? Math.sin(filmPull * Math.PI * 3.4) * 14 : 0;
      const filmScale = 1 - filmPull * 0.16;
      ctx.save();
      ctx.translate(w * 0.5 + filmShiftX, waterY + 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.94 * filmScale, ry * 0.92 * filmScale, 0, 0, Math.PI * 2);
      ctx.clip();
      if (state.dipMethod === 'rotate' && state.step === 3) {
        ctx.rotate(filmPull * 0.5);
      }
      ctx.globalAlpha = 0.92 - filmPull * 0.34;

      ctx.drawImage(basinCanvas, -rx * 1.04, -ry * 1.04, rx * 2.08, ry * 2.08);
      ctx.restore();

      const wg = ctx.createRadialGradient(w * 0.45, waterY - ry * 0.35, 10, w * 0.5, waterY + 2, rx);
      wg.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
      wg.addColorStop(0.68, 'rgba(255, 255, 255, 0.02)');
      wg.addColorStop(1, 'rgba(130, 118, 100, 0.14)');
      ctx.fillStyle = wg;
      ctx.fillRect(w * 0.5 - rx - 4, waterY - ry - 4, rx * 2 + 8, ry * 2 + 12);
      ctx.restore();
      ctx.restore();
    }

    function draw25DWaterFrontOverlay(ctx, w, waterY, rx, ry, depth) {

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY + 2, rx, ry, 0, 0, Math.PI);
      const frontGrad = ctx.createLinearGradient(0, waterY + 2, 0, waterY + ry + 2);
      frontGrad.addColorStop(0, 'rgba(246, 242, 234, 0)');
      frontGrad.addColorStop(0.28, 'rgba(244, 240, 232, 0.20)');
      frontGrad.addColorStop(1, 'rgba(238, 233, 222, 0.44)');
      ctx.fillStyle = frontGrad;
      ctx.fill();

      if (depth > 0.12) {
        const cx = w * 0.5 + state.freeOffset.x * 24;
        const ripR = 26 + depth * 82 + Math.sin(dipWavePhase * 2) * 3.5;

        const menW = Math.min(rx * 0.68, 34 + depth * 64);
        const menGrad = ctx.createRadialGradient(cx, waterY + 5, 2, cx, waterY + 5, menW);
        menGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
        menGrad.addColorStop(0.65, 'rgba(246, 242, 234, 0.25)');
        menGrad.addColorStop(1, 'rgba(246, 242, 234, 0)');
        ctx.fillStyle = menGrad;
        ctx.beginPath();
        ctx.ellipse(cx, waterY + 5, menW, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 255, 255, ${0.58 - depth * 0.22})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, waterY + 3, Math.min(rx - 10, ripR), Math.min(ry - 5, ripR * 0.26), 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, waterY + 3, Math.min(rx - 5, ripR * 1.26), Math.min(ry - 2, ripR * 0.32), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = '#EFE9DD';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY + 2, rx + 5, ry + 4, 0, 0.04, Math.PI - 0.04);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(180, 168, 150, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY + 2, rx + 10, ry + 8, 0, 0.02, Math.PI - 0.02);
      ctx.stroke();
      ctx.restore();
    }

    let dipMaxReached = 0;
    let freeDipPath = [];
    let livePreviewTexture = null;
    let blankFanSprite = null;
    let dyedFanSprite = null;
    let dipLastTime = 0;

    function bakeFanSprite(shape, textureCanvas, isBlank) {
      const c = document.createElement('canvas');
      c.width = 360;
      c.height = 360;
      const cctx = c.getContext('2d');
      drawRealisticFan(cctx, {
        cx: 180,
        cy: 180,
        scale: 0.66,
        shape,
        textureCanvas,
        isBlank,
        inverted: true,
        dyeFillRatio: 1
      });
      return c;
    }

    function drawCachedDipFan(ctx, { cx, cy, rotation, clipBottomY, dyeRatio, useDyedOnly = false }) {
      ctx.save();
      if (clipBottomY !== null) {
        ctx.beginPath();
        ctx.rect(-2000, -2000, 4000, clipBottomY + 2000);
        ctx.clip();
      }
      ctx.translate(cx, cy);
      if (rotation) ctx.rotate(rotation);
      if (useDyedOnly && dyedFanSprite) {
        ctx.drawImage(dyedFanSprite, -180, -180);
      } else {
        if (blankFanSprite) ctx.drawImage(blankFanSprite, -180, -180);
        if (dyedFanSprite && dyeRatio > 0.01) {

          ctx.save();
          const bottomEdge = state.shape === 'folding' ? 115 : 135;
          const totalH = state.shape === 'folding' ? 145 : 165;
          const hClip = totalH * Math.min(1, dyeRatio);
          ctx.beginPath();
          ctx.rect(-180, bottomEdge - hClip, 360, hClip + 20);
          ctx.clip();
          ctx.drawImage(dyedFanSprite, -180, -180);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    function refreshLiveDipTexture() {
      livePreviewTexture = basinEngine.createDyedTexture(state.dipMethod, state.freeOffset, freeDipPath);
      blankFanSprite = bakeFanSprite(state.shape, null, true);
      dyedFanSprite = bakeFanSprite(state.shape, livePreviewTexture, false);
    }

    function renderDipFrame(now) {
      const dt = dipLastTime ? Math.min(0.05, (now - dipLastTime) / 1000) : 0.016;
      dipLastTime = now;

      const w = dipCanvas.width;
      const h = dipCanvas.height;
      const waterY = 296;
      const rx = 162;
      const ry = 42;
      dipWavePhase += dt * 3.4;

      dipCtx.clearRect(0, 0, w, h);
      draw25DBasinBack(dipCtx, w, h, waterY, rx, ry);

      const baseHoverY = state.shape === 'folding' ? 186 : 168;
      const plungeDist = state.shape === 'folding' ? 154 : 148;
      let fanX = w * 0.5;
      let fanY = baseHoverY + dipProgress * plungeDist;
      let rot = 0;

      if (state.dipMethod === 'diagonal') {
        rot = -0.42;
        fanX += (dipProgress - 0.35) * 30;
      } else if (state.dipMethod === 'rotate') {
        rot = Math.sin(dipProgress * Math.PI) * 0.45;
      } else if (state.dipMethod === 'zigzag') {
        fanX += Math.sin(dipProgress * Math.PI * 3.4) * 32;
        rot = Math.cos(dipProgress * Math.PI * 3.4) * 0.16;
      } else if (state.dipMethod === 'free') {
        fanX += state.freeOffset.x * 48;
        rot = state.freeOffset.tilt;
      } else {
        if (!dipAutoPlaying && !dipDragging) {
          fanY += Math.sin(dipWavePhase) * 3.5;
        }
      }

      if (dipProgress > dipMaxReached) dipMaxReached = dipProgress;
      const dyeRatio = Math.max(0, Math.min(1, (dipMaxReached - 0.18) / 0.72));

      drawCachedDipFan(dipCtx, {
        cx: fanX,
        cy: fanY,
        rotation: rot,
        clipBottomY: waterY + 8,
        dyeRatio
      });

      draw25DWaterFrontOverlay(dipCtx, w, waterY, rx, ry, dipProgress);

      if (dipAutoPlaying) {
        dipProgress += dt * 0.82; // silky ~1.2s time-based plunge regardless of refresh rate
        if (dipProgress >= 1) {
          dipProgress = 1;
          dipMaxReached = 1;
          dipAutoPlaying = false;
          completeDipAndEmerge();
          return;
        }
      }

      dipRaf = requestAnimationFrame(renderDipFrame);
    }

    function startDipScene() {
      dipProgress = 0;
      dipMaxReached = 0;
      dipAutoPlaying = false;
      dipDragging = false;
      dipLastTime = 0;
      freeDipPath = [];
      state.freeOffset = { x: 0, y: 0, tilt: 0 };
      refreshLiveDipTexture();
      if (dipRaf) cancelAnimationFrame(dipRaf);
      dipRaf = requestAnimationFrame(renderDipFrame);
    }

    function stopDipScene() {
      if (dipRaf) {
        cancelAnimationFrame(dipRaf);
        dipRaf = null;
      }
    }

    function completeDipAndEmerge() {
      state.dyedTexture = basinEngine.createDyedTexture(state.dipMethod, state.freeOffset, freeDipPath);
      setRawSurface(state.dyedTexture);
      dyedFanSprite = bakeFanSprite(state.shape, state.dyedTexture, false);
      
      goToStep(4);
    }

    document.querySelectorAll('#dip-methods-row .hairline-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.dipMethod = btn.dataset.method;
        document.querySelectorAll('#dip-methods-row .hairline-btn').forEach(b => {
          const active = b.dataset.method === state.dipMethod;
          b.classList.toggle('is-selected', active);
          b.setAttribute('aria-pressed', String(active));
        });
        document.getElementById('dip-tip-capsule').textContent = DIP_METHODS[state.dipMethod].tip;
        dipProgress = 0;
        dipMaxReached = 0;
        freeDipPath = [];
        dipAutoPlaying = false;
        refreshLiveDipTexture();
        
      });
    });

    dipCanvas.addEventListener('pointerdown', event => {
      if (dipAutoPlaying) return;
      dipCanvas.setPointerCapture(event.pointerId);
      dipDragging = true;
      dipDragStartY = event.clientY;
      dipDragStartX = event.clientX;
      freeDipPath = [{ p: 0, x: 0, tilt: 0 }];
    });

    dipCanvas.addEventListener('pointermove', event => {
      if (!dipDragging) return;
      const dy = event.clientY - dipDragStartY;
      const dx = event.clientX - dipDragStartX;
      dipProgress = Math.max(0, Math.min(1, dy / 145));
      state.freeOffset.x = Math.max(-1, Math.min(1, dx / 90));
      state.freeOffset.y = dipProgress;
      state.freeOffset.tilt = state.freeOffset.x * 0.34;
      freeDipPath.push({ p: dipProgress, x: state.freeOffset.x, tilt: state.freeOffset.tilt });


    });

    function endDipDrag() {
      if (!dipDragging) return;
      dipDragging = false;
      if (dipProgress >= 0.58) {
        dipAutoPlaying = true;
      } else {
        dipProgress = 0;
      }
    }
    dipCanvas.addEventListener('pointerup', endDipDrag);
    dipCanvas.addEventListener('pointercancel', endDipDrag);

    document.getElementById('btn-back-step2').addEventListener('click', () => goToStep(2));
    document.getElementById('btn-start-dip').addEventListener('click', () => {
      if (!dipAutoPlaying) {
        dipAutoPlaying = true;
        
      }
    });

    
    function runEmergeAnimation() {
      const canvas = document.getElementById('emerge-canvas');
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      const start = performance.now();
      const duration = 1520;
      const waterY = 292;

      function tick(now) {
        if (state.step !== 4) return;
        const t = Math.min(1, (now - start) / duration);

        const ease = 1 - Math.pow(1 - t, 3);
        ctx.clearRect(0, 0, 400, 400);

        draw25DBasinBack(ctx, 400, 400, waterY, 152, 38);

        const startY = state.shape === 'folding' ? 336 : 316;
        const endY = state.shape === 'folding' ? 182 : 166;
        const fanY = startY - ease * (startY - endY);
        drawCachedDipFan(ctx, {
          cx: 200,
          cy: fanY,
          rotation: 0,
          clipBottomY: waterY + 8,
          dyeRatio: 1,
          useDyedOnly: true
        });

        draw25DWaterFrontOverlay(ctx, 400, waterY, 152, 38, Math.max(0.18, 1 - ease));

        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          goToStep(5);
        }
      }
      requestAnimationFrame(tick);
    }

    
    function renderShowcaseFan() {
      const canvas = document.getElementById('showcase-canvas');
      canvas.width = 520;
      canvas.height = 520;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 520, 520);

      drawRealisticFan(ctx, {
        cx: 260,
        cy: state.shape === 'folding' ? 270 : 258,
        scale: 1.24,
        shape: state.shape,
        textureCanvas: state.dyedTexture,
        isBlank: false
      });

      document.getElementById('step5-title').textContent = state.title || '水拓成扇';
      document.getElementById('step5-tiny-seal').textContent = (state.sealText || '印').slice(0, 1);
    }

    function drawSealOnContext(ctx, x, y, size, text, mode = 'yin') {
      const clean = (text || '漆').trim().slice(0, 4) || '漆';
      const chars = Array.from(clean);
      const red = '#A93B2F';
      const paper = '#F6F2EA';

      ctx.save();
      ctx.translate(x, y);

      const radius = Math.max(2, size * 0.06);
      if (mode === 'yin') {
        ctx.fillStyle = red;
        ctx.beginPath();
        ctx.roundRect(0, 0, size, size, radius);
        ctx.fill();
        ctx.strokeStyle = 'rgba(246, 242, 234, 0.35)';
        ctx.lineWidth = Math.max(1, size * 0.03);
        ctx.strokeRect(size * 0.06, size * 0.06, size * 0.88, size * 0.88);
      } else {
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.roundRect(0, 0, size, size, radius);
        ctx.fill();
        ctx.strokeStyle = red;
        ctx.lineWidth = Math.max(2, size * 0.075);
        ctx.beginPath();
        ctx.roundRect(size * 0.04, size * 0.04, size * 0.92, size * 0.92, radius * 0.8);
        ctx.stroke();
      }

      ctx.fillStyle = mode === 'yin' ? paper : red;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontFamily = '"ZCOOL XiaoWei", "Kaiti SC", "STKaiti", "Songti SC", serif';

      if (chars.length === 1) {
        ctx.font = `700 ${Math.round(size * 0.62)}px ${fontFamily}`;
        ctx.fillText(chars[0], size * 0.5, size * 0.53);
      } else if (chars.length === 2) {
        ctx.font = `700 ${Math.round(size * 0.42)}px ${fontFamily}`;
        ctx.fillText(chars[0], size * 0.5, size * 0.30);
        ctx.fillText(chars[1], size * 0.5, size * 0.72);
      } else if (chars.length === 3) {

        ctx.font = `700 ${Math.round(size * 0.36)}px ${fontFamily}`;
        ctx.fillText(chars[0], size * 0.70, size * 0.31);
        ctx.fillText(chars[1], size * 0.70, size * 0.71);
        ctx.font = `700 ${Math.round(size * 0.42)}px ${fontFamily}`;
        ctx.fillText(chars[2], size * 0.30, size * 0.52);
      } else {

        ctx.font = `700 ${Math.round(size * 0.36)}px ${fontFamily}`;
        ctx.fillText(chars[0], size * 0.70, size * 0.31);
        ctx.fillText(chars[1], size * 0.70, size * 0.71);
        ctx.fillText(chars[2], size * 0.30, size * 0.31);
        ctx.fillText(chars[3], size * 0.30, size * 0.71);
      }

      ctx.fillStyle = mode === 'yin' ? 'rgba(246, 242, 234, 0.22)' : 'rgba(246, 242, 234, 0.35)';
      for (let i = 0; i < 16; i++) {
        const sx = ((i * 37 + 13) % 88 + 6) * 0.01 * size;
        const sy = ((i * 53 + 29) % 88 + 6) * 0.01 * size;
        ctx.fillRect(sx, sy, Math.max(1, size * 0.018), Math.max(1, size * 0.018));
      }

      ctx.restore();
    }

    function updateSealPreview() {
      const canvas = document.getElementById('seal-preview-canvas');
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawSealOnContext(ctx, 28, 28, 240, state.sealText, state.sealMode);
    }

    const sealSubpage = document.getElementById('seal-subpage');
    document.getElementById('btn-open-seal').addEventListener('click', () => {
      document.getElementById('seal-text-input').value = state.sealText;
      updateSealPreview();
      sealSubpage.classList.add('is-open');
      sealSubpage.setAttribute('aria-hidden', 'false');
      
    });

    function closeSealSubpage() {
      sealSubpage.classList.remove('is-open');
      sealSubpage.setAttribute('aria-hidden', 'true');
    }

    document.getElementById('btn-close-seal').addEventListener('click', closeSealSubpage);
    document.getElementById('btn-confirm-seal').addEventListener('click', () => {
      const val = document.getElementById('seal-text-input').value.trim();
      state.sealText = val.slice(0, 4) || '漆';
      closeSealSubpage();
      renderShowcaseFan();
      
      showToast('已钤印「' + state.sealText + '」');
    });

    document.getElementById('seal-text-input').addEventListener('input', event => {
      state.sealText = event.target.value.trim().slice(0, 4) || '漆';
      updateSealPreview();
    });

    document.querySelectorAll('.seal-mode-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        state.sealMode = pill.dataset.sealMode;
        document.querySelectorAll('.seal-mode-pill').forEach(p => {
          const active = p.dataset.sealMode === state.sealMode;
          p.classList.toggle('is-active', active);
          p.setAttribute('aria-pressed', String(active));
        });
        updateSealPreview();
        
      });
    });

    document.getElementById('btn-open-inscription').addEventListener('click', () => {
      document.getElementById('input-title').value = state.title;
      document.getElementById('input-line1').value = state.line1;
      document.getElementById('input-line2').value = state.line2;
      const chipBox = document.getElementById('title-chips');
      chipBox.innerHTML = '';
      TITLE_SUGGESTIONS.forEach(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'poetic-chip';
        b.textContent = s;
        b.addEventListener('click', () => {
          document.getElementById('input-title').value = s;
          
        });
        chipBox.appendChild(b);
      });
      webOutput.open(document.getElementById('inscription-dialog'));
    });

    document.getElementById('btn-confirm-inscription').addEventListener('click', () => {
      state.title = document.getElementById('input-title').value.trim().slice(0, 6) || PALETTES[state.paletteIndex].name;
      state.line1 = document.getElementById('input-line1').value.trim().slice(0, 10) || '落色于水';
      state.line2 = document.getElementById('input-line2').value.trim().slice(0, 10) || '浮光入扇';
      document.getElementById('inscription-dialog').close();
      renderShowcaseFan();
      
    });

    document.getElementById('btn-back-step3').addEventListener('click', () => goToStep(3));
    document.getElementById('btn-to-step6').addEventListener('click', () => goToStep(6));

    
    function drawVerticalText(ctx, text, x, y, fontSize, lineHeight, color, fontStack) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.font = `${fontSize}px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const chars = Array.from(text);
      chars.forEach((ch, idx) => {
        ctx.fillText(ch, x, y + idx * lineHeight);
      });
      ctx.restore();
      return y + chars.length * lineHeight;
    }

    function generateMountedPosterCanvas() {
      const W = 1080;
      const H = 1440;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const palette = PALETTES[state.paletteIndex];
      const mainHue = basinEngine.usedColors[0] || palette.colors[0];
      const secondHue = basinEngine.usedColors[1] || palette.colors[1];

      ctx.fillStyle = '#F2ECE0';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      for (let i = 0; i < 650; i++) {
        const px = ((i * 197 + 41) % W);
        const py = ((i * 313 + 89) % H);
        const pw = 6 + (i % 18);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 114, 92, 0.032)' : 'rgba(255, 252, 245, 0.05)';
        ctx.fillRect(px, py, pw, 1.5);
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.16;
      const wash1 = ctx.createRadialGradient(W * 0.42, H * 0.56, 60, W * 0.46, H * 0.54, 520);
      wash1.addColorStop(0, mainHue);
      wash1.addColorStop(0.65, secondHue);
      wash1.addColorStop(1, 'rgba(242, 236, 224, 0)');
      ctx.fillStyle = wash1;
      ctx.beginPath();
      ctx.ellipse(W * 0.46, H * 0.55, 490, 310, -0.26, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.12;
      const wash2 = ctx.createRadialGradient(W * 0.76, H * 0.24, 20, W * 0.76, H * 0.24, 280);
      wash2.addColorStop(0, secondHue);
      wash2.addColorStop(1, 'rgba(242, 236, 224, 0)');
      ctx.fillStyle = wash2;
      ctx.beginPath();
      ctx.arc(W * 0.76, H * 0.24, 280, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.06;
      ctx.strokeStyle = '#23201D';
      ctx.fillStyle = '#23201D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(960, 48);
      ctx.quadraticCurveTo(905, 190, 868, 360);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(860, 148, 56, 11, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(836, 212, 48, 9, -0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#B8AF9F';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(36, 36, W - 72, H - 72);
      ctx.strokeStyle = '#CFC8BC';
      ctx.lineWidth = 1;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.restore();

      const fanScale = state.shape === 'folding' ? 2.26 : 2.38;
      const fanCy = state.shape === 'folding' ? H * 0.61 : H * 0.59;
      drawRealisticFan(ctx, {
        cx: W * 0.50,
        cy: fanCy,
        scale: fanScale,
        shape: state.shape,
        textureCanvas: state.dyedTexture,
        isBlank: false
      });

      const calliFont = '"ZCOOL XiaoWei", "LXGW WenKai", "Kaiti SC", "STKaiti", "Songti SC", serif';
      const serifFont = '"Noto Serif SC", "Songti SC", "STSong", serif';

      const titleX = W - 142;
      const titleY = 112;
      const titleEndY = drawVerticalText(ctx, state.title, titleX, titleY, 84, 96, '#23201D', calliFont);

      drawVerticalText(ctx, state.line1, titleX - 82, titleY + 14, 24, 34, '#6E675F', serifFont);
      drawVerticalText(ctx, state.line2, titleX - 122, titleY + 46, 24, 34, '#6E675F', serifFont);

      const sealSize = 68;
      drawSealOnContext(ctx, titleX - sealSize / 2, titleEndY + 22, sealSize, state.sealText, state.sealMode);

      const colophon = getGanzhiColophon(new Date());
      const colParts = colophon.split(' ');
      const leftBaseX = 112;
      const bottomLimitY = H - 104;

      const colText = colParts.join('  ');
      ctx.save();
      ctx.fillStyle = '#6E675F';
      ctx.font = `22px ${serifFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(colText, leftBaseX, bottomLimitY);

      ctx.fillStyle = '#9C9489';
      ctx.font = `18px ${serifFont}`;
      ctx.fillText(`色韵 · ${palette.name}`, leftBaseX, bottomLimitY - 36);
      ctx.restore();

      const brandX = W - 114;
      const brandStartY = H - 252;
      const brandEndY = drawVerticalText(ctx, '水拓漆扇', brandX, brandStartY, 22, 28, '#9C9489', calliFont);
      drawSealOnContext(ctx, brandX - 13, brandEndY + 10, 26, '扇', 'yin');

      return canvas;
    }

    function buildAndShowPoster() {
      state.posterCanvas = generateMountedPosterCanvas();
      const img = document.getElementById('poster-preview-img');
      img.src = state.posterCanvas.toDataURL('image/png');
    }

    function saveToFanBox() {
      if (!state.posterCanvas) return;

      const thumbC = document.createElement('canvas');
      thumbC.width = 240;
      thumbC.height = 320;
      thumbC.getContext('2d').drawImage(state.posterCanvas, 0, 0, 240, 320);
      const entry = {
        id: Date.now(),
        title: state.title,
        palette: PALETTES[state.paletteIndex].name,
        shape: state.shape,
        thumb: thumbC.toDataURL('image/jpeg', 0.78)
      };
      const previous=state.fanBox;state.fanBox=state.fanBox.filter(x=>x.thumb!==entry.thumb);state.fanBox.unshift(entry);
      if (state.fanBox.length > 8) state.fanBox.length = 8;
      if(!persistFanBox()){state.fanBox=previous;return false}return true;
    }

    function buildCommentCopy() {
      const paletteName = PALETTES[state.paletteIndex].name;
      const shapeName = state.shape === 'folding' ? '折扇' : '团扇';
      return `我用「水拓漆扇」染了一把「${paletteName}」${shapeName}，题款「${state.title}」✨ 落色于水，浮光入扇，附成品图～`;
    }

    document.getElementById('btn-save-work').addEventListener('click', async () => {
      if (!state.posterCanvas) return;
      
      try {
        const msg = webOutput.save(state.posterCanvas, `水拓漆扇-${state.title}.png`);
        showToast(msg);
      } catch (err) {
        showToast(err && err.message ? err.message : '保存未完成，请重试');
      }
    });

    document.getElementById('btn-share-work').addEventListener('click', () => {
      const text = buildCommentCopy();
      document.getElementById('comment-preview-text').textContent = text;
      webOutput.open(document.getElementById('share-dialog'));
      
    });

    document.getElementById('btn-publish-comment').addEventListener('click', async () => {
      if (!state.posterCanvas) return;
      const text = buildCommentCopy();

      
      try {
        const msg = await webOutput.share(state.posterCanvas,text,'水拓漆扇.png');
        shareNote(msg);
      } catch (err) {
        showToast(err && err.message ? err.message : '可以先下载成品图，再分享给朋友');
      }
    });

    document.getElementById('btn-copy-comment').addEventListener('click', () => {
      copyShort();
    });

    document.getElementById('btn-remake').addEventListener('click', () => {
      basinHint.classList.remove('is-hidden');
      goToStep(1);
      animatedSeedPalette(PALETTES[state.paletteIndex].colors);
    });

    document.querySelectorAll('[data-close-dialog]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.dataset.closeDialog);
        if (dlg) dlg.close();
      });
    });

    

    window.addEventListener('resize', () => {

    });

    basinEngine.clearWater();
    renderPaletteControls();
    updateSealPreview();
    loadFanBox();
  
 function shareNote(text){
   const dialog=document.getElementById('share-dialog');
   let out=dialog.querySelector('.web-status');
   if(!out){out=document.createElement('p');out.className='web-status';out.setAttribute('role','status');dialog.querySelector('.dialog-inner').appendChild(out)}
   out.textContent=text;
 }
 async function copyShort(){
   const out=document.querySelector('#comment-text,#comment-preview-text');
   shareNote(await webOutput.copy(out.textContent,out));
 }
 const initial=document.getElementById('stage-0');
 initial.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();initial.click()}});
 document.getElementById('share-dialog').addEventListener('close',()=>{const p=document.querySelector('.web-status');if(p)p.remove()});
const desk=document.querySelector('#ink-studio');
const byId=id=>document.getElementById(id);
const newFrame=()=>({x:0,y:0,zoom:100});
let frames={},current='folding',baseTexture=null;
function setRawSurface(texture){
  baseTexture=texture;frames={folding:newFrame(),round:newFrame(),mark:newFrame()};
}
function framed(kind){
  const a=frames[kind],k=a.zoom/100;
  const buf=document.createElement('canvas');buf.width=baseTexture.width;buf.height=baseTexture.height;
  const w=buf.width,h=buf.height,fw=w/k,fh=h/k;
  buf.getContext('2d').drawImage(baseTexture,(w-fw)*(a.x+100)/200,(h-fh)*(a.y+100)/200,fw,fh,0,0,w,h);
  return buf;
}
function drawMark(ctx,tex,x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.save();ctx.fillStyle='#fff5dc';ctx.shadowColor='#14261e51';ctx.shadowBlur=15;ctx.shadowOffsetY=8;
  ctx.fillRect(-44,-121,88,242);ctx.restore();
  ctx.drawImage(tex,tex.width*.315,0,tex.width*.37,tex.height,-41,-118,82,236);
  ctx.strokeStyle='#dbbd74';ctx.lineWidth=1.4;ctx.strokeRect(-38,-115,76,230);
  ctx.fillStyle='#f1eadd';ctx.fillRect(-18,-87,36,123);
  ctx.font='bold 20px "KaiTi",serif';ctx.fillStyle='#133e33';ctx.textAlign='center';
  [...(state.title||'浮光')].slice(0,5).forEach((v,i)=>ctx.fillText(v,0,-63+i*21));
  ctx.fillStyle='#af382d';ctx.beginPath();ctx.arc(0,-103,5,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#a05331';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-106);ctx.quadraticCurveTo(-15,-138,12,-143);ctx.stroke();
  drawSealOnContext(ctx,-12,77,24,state.sealText,state.sealMode);ctx.restore();
}
function inkItem(c,k,x,y,s){
  const textureCanvas=framed(k);
  if(k==='mark')drawMark(c,textureCanvas,x,y,s);
  else drawRealisticFan(c,{cx:x,cy:y,scale:s,shape:k,textureCanvas,isBlank:false});
}
function displayInk(){
  const frame=frames[current];
  [['ink-x','x'],['ink-y','y'],['ink-scale','zoom']].forEach(([id,prop])=>{
   const field=byId(id);field.value=frame[prop];field.disabled=prop!=='zoom'&&frame.zoom===100;
  });
  desk.querySelectorAll('[data-ink]').forEach(b=>{
    const k=b.dataset.ink;const c=b.querySelector('canvas').getContext('2d');
    b.setAttribute('aria-pressed',String(k===current));c.clearRect(0,0,270,263);inkItem(c,k,135,k==='round'?104:124,k==='folding'?.8:k==='round'?.65:.76);
  });
  const c=desk.querySelector('.ink-focus').getContext('2d');
  c.clearRect(0,0,660,530);inkItem(c,current,330,current==='round'?205:259,current==='folding'?2:current==='round'?1.34:1.58);
  byId('ink-apply').disabled=current==='mark';
  byId('ink-apply').textContent=current==='mark'?'返回扇面':'用这把扇';
  byId('ink-apply').disabled=false;
}
function createFolio(single){
  const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=1920;
  const c=sheet.getContext('2d');const grd=c.createLinearGradient(0,0,1200,1900);grd.addColorStop(0,'#f7f1e2');grd.addColorStop(.7,'#e4e6d8');grd.addColorStop(1,'#f5ecdb');
  c.fillStyle=grd;c.fillRect(0,0,1440,1920);
  for(let j=0;j<2800;j++){c.fillStyle=j%2?'#a28e6511':'#fffdf925';c.fillRect((j*251.43)%1440,(j*746.16)%1920,1+j%24,2)}
  c.strokeStyle='#a89770';c.lineWidth=2;c.strokeRect(47,47,1346,1826);c.strokeRect(58,58,1324,1804);
  c.fillStyle='#204236';c.font='bold 116px "KaiTi","STKaiti",serif';c.fillText(state.title||'水色留痕',126,248,965);
  drawSealOnContext(c,1196,150,104,state.sealText,state.sealMode);
  c.fillStyle='#776441';c.font='39px "SimSun",serif';c.fillText(single?'水拓漆扇　 /　 '+({folding:'折扇',round:'团扇',mark:'书签'})[current]:'水拓漆扇　 /　 一纹三作',129,330);
  c.beginPath();c.moveTo(129,388);c.lineTo(1311,388);c.stroke();
  if(single)inkItem(c,current,720,current==='round'?890:1030,current==='mark'?4.25:current==='round'?3.31:3.96);
  else{
   inkItem(c,'folding',640,730,3.09);
   inkItem(c,'round',544,1297,1.90);
   c.save();c.translate(1091,1218);c.rotate(.128);inkItem(c,'mark',0,0,3.12);c.restore()
  }
  const palette=PALETTES[state.paletteIndex];c.font='33px "SimSun",serif';c.fillStyle='#705a36';c.fillText(palette.name+'　·　'+(state.line1||'落色于水')+'　'+(state.line2||'浮光入扇'),125,1788,955);
  palette.colors.forEach((color,j)=>{c.fillStyle=color;c.beginPath();c.arc(1140+j*41,1776,17,0,Math.PI*2);c.fill()});
  return sheet;
}
function inkOpen(){
 if(!baseTexture)return;
 current=state.shape;displayInk();desk.showModal();desk.scrollTop=0;
}
document.querySelectorAll('.ink-launch').forEach(btn=>btn.onclick=inkOpen);
desk.querySelector('.close-studio').onclick=()=>desk.close();
desk.querySelectorAll('[data-ink]').forEach(b=>b.onclick=()=>{current=b.dataset.ink;displayInk()});
desk.querySelectorAll('input').forEach(q=>q.oninput=()=>{
 const f=frames[current];f.zoom=Number(byId('ink-scale').value);f.x=Number(byId('ink-x').value);f.y=Number(byId('ink-y').value);displayInk();
});
byId('ink-reset').onclick=()=>{frames[current]=newFrame();displayInk()};
byId('ink-current').onclick=()=>webOutput.save(createFolio(true),'水拓漆扇-'+({folding:'折扇',round:'团扇',mark:'书签'})[current]+'.png');
byId('ink-all').onclick=()=>webOutput.save(createFolio(false),'一纹三作-'+state.title+'.png');
byId('ink-apply').onclick=()=>{
 if(current!=='mark'){
   state.shape=current;state.dyedTexture=framed(current);
   byId('card-'+current).click();
   if(state.step===6)buildAndShowPoster();else renderShowcaseFan();
 }
 desk.close();
};
const undos=[],redos=[];
function waterSnapshot(){return {title:state.title,line1:state.line1,line2:state.line2,seal:state.sealText,method:state.dipMethod,shape:state.shape,palette:state.paletteIndex,active:state.activeColor,data:basinEngine.pixels.slice(),colors:basinEngine.usedColors.slice(),count:basinEngine.dropCount}}
function cancelWet(){
 clearSeedQueue();fallingDrops.length=0;activeBlooms.length=0;stirAnimFrames=0;stirTrails.length=0;ripples.length=0;pointerState=null;
}
function setUndoButtons(){byId('water-undo').disabled=!undos.length;byId('water-redo').disabled=!redos.length}
function checkpoint(){
 undos.push(waterSnapshot());if(undos.length>12)undos.shift();redos.length=0;setUndoButtons()
}
function returnWater(from,to){
 if(!from.length)return;
 cancelWet();to.push(waterSnapshot());const item=from.pop();basinEngine.pixels.set(item.data);
 state.paletteIndex=item.palette;state.activeColor=item.active;
  state.title=item.title;state.line1=item.line1;state.line2=item.line2;state.sealText=item.seal;
  document.querySelector('[data-method="'+item.method+'"]').click();byId('card-'+item.shape).click();renderPaletteControls();basinEngine.usedColors=item.colors;basinEngine.dropCount=item.count;basinEngine.dirty=true;basinEngine.flush();setUndoButtons()
}
byId('water-undo').onclick=()=>returnWater(undos,redos);
byId('water-redo').onclick=()=>returnWater(redos,undos);
byId('btn-stir').addEventListener('click',checkpoint,true);
byId('btn-clear').addEventListener('click',()=>{checkpoint();cancelWet()},true);
byId('basin-well').addEventListener('pointerdown',checkpoint,true);
setUndoButtons();

/* Only runs on deliberate save, never during a visit or share. */
function recordStore(key,capacity,valid){
 function read(){
  const raw=localStorage.getItem(key),list=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(list)||list.length>capacity||list.some(x=>!x||typeof x.id!=='string'||!Number.isFinite(x.time)||!valid(x))||new Set(list.map(v=>v.id)).size!==list.length)throw Error('本机记录异常，未覆盖已有内容。');
  return list
 }
 function save(data,old){
  const prior=read();
  if(old&&JSON.stringify(prior.find(x=>x.id===old.id))!==JSON.stringify(old))throw Error('另一页面已更新本条，请重新打开核对。');
  if(!old&&prior.length>=capacity)throw Error('已存满 '+capacity+' 份，先删除不需要的记录，再保存。');
  const now=Date.now(),v=Object.assign({},data,{id:old?old.id:now+'-'+Math.random().toString(36).slice(2),time:now});
  if(!valid(v))throw Error('当前内容无效，没有保存。');
  localStorage.setItem(key,JSON.stringify([v,...prior.filter(x=>x.id!==v.id)]));return v;
 }
 function remove(old){
  const rows=read();
  if(JSON.stringify(rows.find(x=>x.id===old.id))!==JSON.stringify(old))throw Error('本机内容已更新，请重开后再试。');
  localStorage.setItem(key,JSON.stringify(rows.filter(x=>x.id!==old.id)));
 }
 return {read,save,remove};
}
const problem=e=>(e instanceof DOMException||e instanceof SyntaxError)?'本机存储不可用或空间不足，原记录已保留。请先下载成品。':e.message;
const when=v=>new Date(v).toLocaleDateString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const element=(tag,label,cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=label;return e};
function control(text,fn,cls=''){
 const el=element('button',text,cls);el.type='button';el.onclick=fn;return el
}
function deliberateDelete(parent,action){
 const group=element('div','','remove-record');
 group.append(control('删除',()=>{
  group.replaceChildren(control('取消',()=>{group.remove();deliberateDelete(parent,action)}),control('确认删除',action,'dangerous'))
 }));
 parent.appendChild(group);
}
function loadImageFrom(url){
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('这张图片无法读取，原记录已保留。'));img.src=url})
}
function localDownload(link,name){
 const a=document.createElement('a');a.href=link;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove()
}
function synchronizeHidden(){
 document.querySelectorAll('.stage').forEach(s=>{
   const hide=!s.classList.contains('is-active');
   s.setAttribute('aria-hidden',String(hide));
   s.querySelectorAll('button,input,a[download],[tabindex="0"]').forEach(n=>{
    if(hide&&n.tabIndex>=0){n.dataset.preTab=String(n.tabIndex);n.tabIndex=-1}
    else if(!hide&&'preTab' in n.dataset){n.tabIndex=Number(n.dataset.preTab);delete n.dataset.preTab}
   });
   if(s.id==='stage-0')s.tabIndex=hide?-1:0;
 });
}
document.querySelectorAll('.stage').forEach(section=>new MutationObserver(synchronizeHidden).observe(section,{attributes:true,attributeFilter:['class']}));
synchronizeHidden();

function paintOpening(){
 const canvas=byId('intro-canvas'),c=canvas.getContext('2d'),d=document.createElement('canvas');d.width=d.height=660;
 const brush=d.getContext('2d'),palette=['#063e3e','#1e665b','#d8d3a1','#658d73','#10473c','#285b59','#bb9149','#ecd998','#326e65','#859475'];
 const pi=Math.PI,tau=2*pi;
 function whirl(x,y,rad,turn){
  for(let i=0;i<47;i++){
   const k=1-i/49;brush.beginPath();
   for(let j=0;j<192;j++){
    const a=j*tau/192,r=a+turn+k*.81;
    const q=k*rad*(1+.18*Math.cos(r*3+2.8*k)+.11*Math.sin(r*8-.4*k)+.027*Math.cos(22*r-7*k));
    brush.lineTo(x+q*Math.cos(a)+77*k*Math.sin(3*k),y+q*Math.sin(a)+31*k*Math.cos(5*k));
   }
   brush.closePath();brush.fillStyle=palette[(i*7+Math.floor(turn*3))%palette.length];brush.fill();
   if(i%3===0){brush.lineWidth=i%2===0?2.4:1;brush.strokeStyle='#E6C574';brush.stroke()}
  }
 }
 brush.fillStyle='#29574c';brush.fillRect(0,0,660,660);
 whirl(275,390,750,.5);whirl(468,145,198,2.86);whirl(140,224,185,1.3);
 c.clearRect(0,0,960,830);const g=c.createRadialGradient(565,399,8,530,433,386);g.addColorStop(0,'#b4c7ad');g.addColorStop(1,'#cfdac100');
 c.fillStyle=g;c.fillRect(0,0,960,830);
 for(let n=0;n<5;n++){c.beginPath();c.ellipse(490,480,365+22*n,248+20*n,-.31,0,tau);c.lineWidth=2;c.strokeStyle='#b695504b';c.stroke()}
 for(let i=0;i<192;i++){c.fillStyle=['#b993457e','#e3c383','#9c853868'][i%3];c.fillRect(45+(i*i*3.65)%840,75+(i*134.75)%574,3+i%5,3)}
 drawRealisticFan(c,{cx:455,cy:393,scale:2.77,shape:'folding',textureCanvas:d,rotation:-.12});
 const ox=455+98*2.77*Math.sin(.12),oy=393+98*2.77*Math.cos(.12);
 c.lineWidth=4;c.strokeStyle='#9c3e29';c.beginPath();c.moveTo(ox,oy);c.bezierCurveTo(ox-12,747,597,731,618,741);c.stroke();
 c.fillStyle='#ab3f2f';c.beginPath();c.arc(622,742,10,0,tau);c.fill();
 for(let i=0;i<15;i++){c.strokeStyle=i%4?'#a6472f':'#bd7949';c.lineWidth=2;c.beginPath();c.moveTo(630,742+i*.6);c.bezierCurveTo(657,766,685,736,724+i,756+2*i);c.stroke()}
}
paintOpening();
const recipeBook=recordStore('huazizai:fan:water:v1',8,x=>typeof x.title==='string'&&x.title.length<=18&&Number.isInteger(x.palette)&&!!PALETTES[x.palette]&&typeof x.surface==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x.surface)&&Number.isSafeInteger(x.drops)&&x.drops>=0&&Array.isArray(x.colors)&&x.colors.every(c=>typeof c==='string')&&/^#[0-9a-f]{6}$/i.test(x.active));
const recipeDialog=byId('water-book'),recipeInfo=byId('recipe-status');
function renderRecipes(){
 const list=byId('recipe-list');list.replaceChildren();
 try{
  const rows=recipeBook.read();
  if(!rows.length){list.append(element('p','还没有留样。选好水纹后，给它起个名字吧。'));return}
  rows.forEach(row=>{
   const item=element('article',''),header=element('div','','list-line'),pic=new Image(),meta=element('div',''),acts=element('div','','list-actions');
   pic.src=row.surface;pic.alt='水纹缩略图';meta.append(element('b',row.title),element('small',PALETTES[row.palette].name+' · '+when(row.time)));
   header.append(pic,meta);item.append(header,acts);
   acts.append(control('接着点漆',()=>applyRecipe(row,false),'resume-water'),control('换把扇形',()=>applyRecipe(row,true),'new-shape'));
   deliberateDelete(acts,()=>{try{recipeBook.remove(row);renderRecipes();recipeInfo.textContent='已删除本机留样。'}catch(e){recipeInfo.textContent=problem(e)}});
   list.append(item)
  })
 }catch(e){recipeInfo.textContent=problem(e)}
}
async function applyRecipe(row,shape){
 try{
  const pic=await loadImageFrom(row.surface);
  const z=basinEngine.size;
  if(pic.width!==z||pic.height!==z)throw Error('水纹尺寸不匹配，当前水面未改动。');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=z;const c=canvas.getContext('2d');c.drawImage(pic,0,0);
  const paint=new Uint32Array(c.getImageData(0,0,z,z).data.buffer);checkpoint();cancelWet();
  basinEngine.pixels.set(paint);basinEngine.usedColors=row.colors.slice();basinEngine.dropCount=row.drops;basinEngine.render();
  state.paletteIndex=row.palette;state.activeColor=row.active;state.title=PALETTES[row.palette].name;
  [state.line1,state.line2]=PALETTES[row.palette].couplet;renderPaletteControls();basinHint.classList.add('is-hidden');
  recipeDialog.close();if(shape)goToStep(2);else showToast('水面已恢复，可以继续点漆。')
 }catch(e){recipeInfo.textContent=problem(e)}
}
function openRecipes(){
 byId('water-name').value=PALETTES[state.paletteIndex].name;
 recipeInfo.textContent='';byId('water-preview').src=basinCanvas.toDataURL('image/png');
 renderRecipes();recipeDialog.showModal();recipeDialog.scrollTop=0;
}
byId('water-open').onclick=openRecipes;
byId('water-book').querySelector('.close-studio').onclick=()=>recipeDialog.close();
byId('water-save').onclick=()=>{
 try{
  if(!basinEngine.dropCount)throw Error('请先在水面点一滴漆。');
  const name=byId('water-name').value.trim()||PALETTES[state.paletteIndex].name;
  const surface=basinCanvas.toDataURL('image/png');
  recipeBook.save({title:name,palette:state.paletteIndex,active:state.activeColor,surface,drops:basinEngine.dropCount,colors:basinEngine.usedColors.slice()});
  byId('water-preview').src=surface;renderRecipes();recipeInfo.textContent='已留在这台设备。下次打开「水纹谱」可继续。';
 }catch(e){recipeInfo.textContent=problem(e)}
};
byId('collect-fan').onclick=()=>{
 try{showToast(saveToFanBox()?'已收进扇匣，保留最近 8 枚成品缩略图。':'扇匣没有写入，请先下载作品。')}catch(e){showToast(problem(e))}
};

byId('golden-water').onclick=()=>{
 if(!basinEngine.dropCount){showToast('先在水中点几滴颜色。');return}
 checkpoint();cancelWet();
 const field=basinEngine.pixels.slice(),n=basinEngine.size;
 const swatch=PALETTES[state.paletteIndex].colors.map(c=>basinEngine.hexToRGB(c)),leaf=basinEngine.hexToRGB('#d9b868');
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,dx=u-.49,dy=v-.52,rad=Math.hypot(dx,dy),a=Math.atan2(dy,dx)+1.65*Math.sin(4.3*rad);
  const p=field[y*n+x],hue=((p&255)+((p>>8)&255)+((p>>16)&255))/765;
  const t=rad*18.2+Math.sin(2*a+6*rad)*.64+Math.sin(6*a)*rad*.81+Math.sin(4*u+v)*1.58+hue*3.4;
  const band=Math.abs(t-Math.round(t)),shade=swatch[Math.abs(Math.floor(t))%swatch.length];
  const w=band<.076?.94:band<.14?.61:.29,ink=band<.076?leaf:shade;
  const rgb=ink.map((value,i)=>Math.round(((p>>>(8*i))&255)*(1-w)+value*w));
  basinEngine.pixels[y*n+x]=basinEngine.packRGBA(rgb[0],rgb[1],rgb[2]);
 }
 basinEngine.render();basinHint.classList.add('is-hidden');showToast('已沿水纹描金。想保留这一池，请打开水纹谱。');
};


const basicCount=PALETTES.length;
const folios=[
 ['月落潮生','沿着两列交错点蓝，拖出浪尖，最后以细线扫过月白。','275168 3f8c99 f5e4b6 0d344b','潮声到枕','月色过桥','潮','diagonal','folding','交错排滴','斜推浪尖','拢潮'],
 ['柿染晚秋','浓柿红铺底，赭色围成双环，顺时针轻搅，让果实浮出来。','9a3621 e97437 f9c563 334d35','霜浓柿熟','灯暖归家','秋','rotate','round','落柿红','添枝叶','轻转'],
 ['青花细雨','蓄一池瓷白，落大小青点。横向往返推开，看青花化成细雨。','f2ebd3 164c7a 92bbca 2b8296','烟雨入瓷','青山见白','青','zigzag','folding','铺瓷白','添青点','横梳'],
 ['金桂夜航','先以靛色打底，沿弧线点碎金。自下而上推三道，留下灯影。','172638 375572 d5a04b f8d17d','一舟碎月','满袖桂香','夜','vertical','round','靛蓝夜','散碎金','推灯影'],
 ['春涧桃雪','在浅绿水面点三丛桃花，留住花心，沿两侧慢慢拢起花瓣。','86ad9a eeb0af a4405c fff1ce','涧里桃花','枝头春雪','春','vertical','round','铺春涧','点桃花','拢花瓣'],
 ['山茶红笺','用墨绿大滴压住纸边，胭红从中间落下，以牙白勾出花蕊。','164237 a52a39 ea7560 f1cd91','红笺未寄','山茶先开','笺','rotate','round','压墨绿','开红花','勾花蕊'],
 ['风过麦田','铺开深浅两层麦黄，用整齐细滴做穗子，向右上推成风的方向。','897335 c99e43 f6d88b 3a655a','麦浪千叠','一径秋风','风','diagonal','folding','铺田垄','缀麦粒','顺风推'],
 ['松烟鹤影','把浓墨与灰白交替落在一条斜线上，左右梳开，最后添一点朱砂。','21292d 99a6a0 f0e7d2 b4412b','松烟入墨','鹤影横江','鹤','zigzag','folding','铺松烟','梳羽纹','落朱砂']
].map(([name,poetic,swatches,a,b,seal,dip,shape,...steps],i)=>({id:'view-'+i,name,poetic,colors:swatches.split(' ').map(c=>'#'+c),couplet:[a,b],seal,dip,shape,steps}));
PALETTES.push(...folios);
const library=byId('lacquer-folio'),folioPreview=new LacquerBasinEngine(byId('folio-sample'),240);
let currentFolio=0,phase=2;
function applyLayers(e,index,limit){
 const c=folios[index].colors,D=(x,y,r,i)=>e.dropPigment(x*2.4,y*2.4,r*2.4,c[i],true),pull=(x,y,a,b,r=.19)=>e.swirlStroke(x*2.4,y*2.4,a*2.4,b*2.4,r,true);
 const spin=angle=>e.vortexStir(angle,true);
 e.clearWater();D(50,50,72,0);
 const row=(y,start,step,count,r,col)=>{for(let j=0;j<count;j++)D(start+step*j,y+Math.sin(j*.87)*3,r,col)};
 const ring=(x,y,r,n,radius,col,offset=0)=>{for(let j=0;j<n;j++){const v=offset+j*2*Math.PI/n;D(x+r*Math.cos(v),y+r*Math.sin(v),radius,col)}};
 if(index===0){
  for(let j=0;j<6;j++){D(18+j*12,30+(j%2)*14,15,j%2?1:3);D(23+j*13,64-8*(j%2),11,j%2?2:1)}
  if(limit>0)for(let k=0;k<6;k++)pull(15+12*k,67,38+12*k,32,.23);
  if(limit>1){row(48,9,12,8,3,2);for(let j=0;j<8;j++)pull(8+j*12,46,20+j*12,72,.15);spin(-1.27)}
 }else if(index===1){
  ring(54,56,29,8,16,1);ring(44,43,23,6,10,2,.26);D(55,52,13,1);
  if(limit>0){ring(43,38,34,6,6,3);for(let j=1;j<6;j++)pull(13*j,21,18*j,7,.15)}
  if(limit>1){spin(1.43);ring(53,58,20,7,3,2);D(58,39,4,3);spin(.46)}
 }else if(index===2){
  for(let i=0;i<4;i++)D(12+21*i,32+12*i,22,0);
  if(limit>0)for(let i=0;i<5;i++){row(16+16*i,10+i%2*7,15,6,5+i%3,1);row(20+16*i,10+i%2*7,15,6,3,2)}
  if(limit>1){for(let j=0;j<5;j++)for(let i=0;i<7;i++)pull(i*14+5,17+j*16,i*14+5+(j%2?-25:25),24+j*16,.16);spin(-.62)}
 }else if(index===3){
  D(43,36,28,1);D(44,39,23,0);D(64,76,29,1);D(64,76,24,0);
  if(limit>0){ring(44,43,23,19,3.8,2,.13);ring(44,43,24,12,1.85,3);D(44,45,11,3);D(47,43,9,0);row(76,18,9,8,2.3,2)}
  if(limit>1){for(let j=0;j<4;j++){pull(18+18*j,87,24+18*j,48,.17);pull(30+19*j,67,22+19*j,47,.12)}spin(.81)}
 }else if(index===4){
  D(26,43,15,3);D(72,52,19,3);
  if(limit>0)for(const [x,y,r]of [[23,35,11],[61,27,10],[51,69,17],[78,48,8]]){ring(x,y,r*.84,5,r*.72,1);ring(x,y,r*.52,5,r*.37,2,.35);D(x,y,r*.4,3)}
  if(limit>1){pull(28,45,44,38,.22);pull(74,68,54,47,.21);spin(-.91);ring(48,63,13,9,1.6,3)}
 }else if(index===5){
  ring(52,48,33,7,15,0);ring(52,48,26,7,9,2,.2);
  if(limit>0){ring(50,49,28,9,11,1);ring(51,52,18,8,10,2,.3);ring(54,49,18,8,8,1,.64);D(50,50,11,1)}
  if(limit>1){spin(1.37);ring(49,50,9,12,1.8,3);ring(47,47,5,6,1.5,2);D(50,50,2,3);spin(.56)}
 }else if(index===6){
  for(let j=0;j<4;j++)row(15+22*j,12,21,5,12,j%2?0:1);
  if(limit>0){for(let j=0;j<8;j++)row(10+j*12,11+(j%2)*5,14,6,3.8,j%3?2:3)}
  if(limit>1)for(let j=0;j<9;j++)for(let i=0;i<7;i++)pull(i*13+4,10+j*11,i*13+18,j*11-5,.11);
 }else{
  for(let i=0;i<15;i++)D(10+i*6,15+i*5,13, i%3);
  if(limit>0){for(let j=0;j<9;j++){let u=12+j*9;pull(u,u,u-18,u+15,.19);pull(u,u,u+18,u-26,.19)}spin(.98)}
  if(limit>1){D(61,32,6,3);D(30,62,3,3);pull(63,31,77,37,.12)}
 }
 e.flush()
}
function renderFolio(){
 const f=folios[currentFolio];
 byId('folio-edition').textContent='第 '+(currentFolio+1)+' 景 · '+DIP_METHODS[f.dip].label+'入水';
 byId('folio-name').textContent=f.name;
 byId('folio-tip').textContent=f.poetic;
 byId('folio-poem').textContent=f.couplet.join('，')+'。　印「'+f.seal+'」';
 const acts=byId('folio-steps');acts.replaceChildren();
 f.steps.forEach((s,i)=>{
  const b=control((i+1)+' '+s,()=>{phase=i;renderFolio()});
  b.dataset.phase=i;b.setAttribute('aria-pressed',String(i===phase));acts.append(b)
 });
 byId('folio-index').querySelectorAll('button').forEach((e,i)=>e.setAttribute('aria-pressed',String(i===currentFolio)));
 applyLayers(folioPreview,currentFolio,phase)
}
function openFolio(i=0){
 currentFolio=i;phase=2;byId('folio-labels').checked=false;renderFolio();library.showModal();library.scrollTop=0
}
folios.forEach((f,i)=>{
 const b=control('',()=>{currentFolio=i;phase=2;renderFolio();library.scrollTop=0});
 b.dataset.folio=i;b.append(element('b',f.name));
 const colors=element('span','','chips');
 f.colors.forEach(hex=>{const swatch=document.createElement('i');swatch.style.backgroundColor=hex;colors.append(swatch)});
 b.append(colors);byId('folio-index').append(b)
});
function acceptFolio(chooseShape){
 const f=folios[currentFolio];
 checkpoint();cancelWet();
 basinEngine.pixels.set(folioPreview.pixels);basinEngine.dropCount=folioPreview.dropCount;basinEngine.usedColors=folioPreview.usedColors.slice();
 state.paletteIndex=basicCount+currentFolio;state.activeColor=f.colors[2];
 if(byId('folio-labels').checked){
   state.title=f.name;[state.line1,state.line2]=f.couplet;state.sealText=f.seal;
 }
 renderPaletteControls();basinEngine.render();basinHint.classList.add('is-hidden');
 document.querySelector('[data-method="'+f.dip+'"]').click();byId('card-'+f.shape).click();
 library.close();spawnRipple(120,120,105);
 if(chooseShape)goToStep(2);else showToast('已铺好「'+f.name+'」的第 '+(phase+1)+' 步，继续推色试试。')
}
byId('open-folio').onclick=()=>openFolio(Math.max(0,state.paletteIndex-basicCount));
byId('folio-edit').onclick=()=>acceptFolio(false);
byId('folio-apply').onclick=()=>acceptFolio(true);
library.querySelector('.close-studio').onclick=()=>library.close();

})();

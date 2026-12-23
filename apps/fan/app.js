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
   throw Error('作品还未生成。');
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
        label: '直浸',
        tip: '垂直入水，保留原纹'
      },
      diagonal: {
        label: '斜染',
        tip: '斜插，漆纹斜展'
      },
      rotate: {
        label: '旋染',
        tip: '漆纹随扇面回旋'
      },
      zigzag: {
        label: '摇染',
        tip: '左右摆动，漆纹起伏'
      },
      free: {
        label: '手拓',
        tip: '手拓'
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

    
    // Surface finish travels with the pigment. Only the display buffer receives light.
    let mounted=false;
    const finishes = ['素漆','金漆','银漆','珠光'];
    let finish=0, dropMode=0, drift=null, tool=0, amount=100, brushWidth=100, power=100;
    let depth=1;
    function dipStops(){
      // Fractions of travel, calibrated separately for circular and pleated paper.
      return state.shape==='folding'?[.58,.67,1]:[.49,.6875,1];
    }
    const toolNames=['漆棒','漆针','木梳','旋漆','弹漆','描金','生花'];
    const dropModes=['顺纹','自由','点染'];
    function illuminate(out,base,material,n,light=.42,wet=0){
      out.set(base);
      for(let i=0;i<base.length;i++){
        const m=material[i],p=base[i];
        if(!p||(!m&&!wet))continue;
        const x=i%n/n,y=Math.floor(i/n)/n;
        const d=x+.34*y-light;
        const grain=((Math.imul(i^i>>>9,1597334677)>>>24)/255-.5);
        const shine=(1/(1+60*d*d))*(.35+grain*.33);
        // Broad silk sheen under a narrow, grain-sensitive metallic reflection.
        const streak=1/(1+420*d*d);
        const flash=wet*streak*(m ? .78+grain*.48 : .13);
        const l=Math.min(.97,flash+wet*.58*shine+(m?shine+.13+grain*.15:0));
        const r=m===2?217:m===3?224+28*Math.sin(y*9+light*6):255;
        const g=m===1?204:235,b=m===1?92:255;
        const tone=(v,tint)=>Math.round(v*(1-l)+(tint+(255-tint)*flash)*l);
        out[i]=(p&0xff000000)|tone(p&255,r)|tone(p>>>8&255,g)<<8|tone(p>>>16&255,b)<<16;
      }
    }

    class LacquerBasinEngine {
      constructor(canvas, size = 240, { deferInit = false } = {}) {
        this.canvas = canvas;
        this.size = size;
        this.ctx = null;
        this.imageData = null;
        this.imageU32 = null;
        this.pixels = null;
        this.buffer = null;
        this.material = null;
        this.nextMaterial = null;
        this.usedColors = [];
        this.dropCount = 0;
        this.dirty = false;
        this.initialized = false;
        this.spin = null;
        this.flow = null;
        if (!deferInit) {
          this.ensureInitialized();
        }
      }

      ensureInitialized() {
        if (this.initialized) return;
        this.initialized = true;
        const size = this.size;
        this.canvas.width = size;
        this.canvas.height = size;
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        this.imageData = this.ctx.createImageData(size, size);
        this.imageU32 = new Uint32Array(this.imageData.data.buffer);
        this.pixels = new Uint32Array(size * size);
        this.buffer = new Uint32Array(size * size);
        this.material = new Uint8Array(size * size);
        this.nextMaterial = new Uint8Array(size * size);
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
        if (!this.initialized) {
          this.ensureInitialized();
          return;
        }
        this.material.fill(0);
        this.spin=this.flow=null;
        const bg = ((255 << 24) | (234 << 16) | (241 << 8) | 244) >>> 0; // #F4F1EA
        this.pixels.fill(bg);
        this.usedColors = [];
        this.dropCount = 0;
        this.render();
      }

      dropPigment(cx, cy, radius, hexColor, deferRender = false, brush=null) {
        if (!this.initialized) this.ensureInitialized();
        this.spin=this.flow=null;
        const [cr, cg, cb] = this.hexToRGB(hexColor);
        const phase=cx*.17+cy*.11;
        const stretch=brush?.stretch??1;
        const ca=Math.cos(brush?.angle??0),sa=Math.sin(brush?.angle??0);
        const mat=brush?.finish??0;
        this.nextMaterial.set(this.material);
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
            // Area-preserving ellipse with two scales of edge variation.
            let local=radius;
            if(d2<(radius*stretch*1.6+2)**2){
              const a=(dx*ca+dy*sa)/stretch,b=(dy*ca-dx*sa)*stretch;
              const t=Math.atan2(b,a);
              const edge=1+.115*Math.sin(3*t+phase)+.055*Math.sin(7*t-phase)+.024*Math.sin(17*t+phase);
              const influence=1-smooth((Math.sqrt(d2)/radius/stretch-1.2)/.4);
              local*=1+(Math.sqrt(d2/(a*a+b*b||1))*edge-1)*influence;
              if(!d2)local=radius;
            }
            const softEdge=Math.min(1.6,local*.15),r2=local*local;
            const outerR2=(local+softEdge)**2;
            if (d2 <= r2) {
              this.nextMaterial[idx]=mat;

              const d = Math.sqrt(d2);
              const t = d > local - softEdge ? (local - d) / softEdge : 1;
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
                this.nextMaterial[idx]=this.material[Math.round(sy)*size+Math.round(sx)];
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
                const r = Math.round(((p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11));
                const g = Math.round((((p00 >>> 8) & 255) * w00 + ((p10 >>> 8) & 255) * w10 + ((p01 >>> 8) & 255) * w01 + ((p11 >>> 8) & 255) * w11));
                const b = Math.round((((p00 >>> 16) & 255) * w00 + ((p10 >>> 16) & 255) * w10 + ((p01 >>> 16) & 255) * w01 + ((p11 >>> 16) & 255) * w11));
                if (d2 < outerR2) {
                  const blend = 1 - (Math.sqrt(d2) - local) / softEdge;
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

        this.material.set(this.nextMaterial);
        this.pixels.set(dst);
        this.dropCount++;
        if (!this.usedColors.includes(hexColor)) {
          this.usedColors.push(hexColor);
        }
        if (deferRender) this.dirty = true;
        else this.render();
      }

      swirlStroke(x0, y0, x1, y1, radiusFactor = 0.28, deferRender = false) {
        if (!this.initialized) this.ensureInitialized();
        this.spin=null;
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 0.8) return;
        const amount = Math.min(len * 0.62, this.size * 0.068);
        const ux = (x1 - x0) / len;
        const uy = (y1 - y0) / len;
        const radius = this.size * radiusFactor;
        const r2 = radius * radius;
        const invR2 = 1 / r2;
        const size = this.size;
        // Advect source coordinates, not an already interpolated colour.
        if (!this.flow) {
          const xy=new Float32Array(size*size*2);
          for(let i=0;i<size*size;i++){xy[i*2]=i%size;xy[i*2+1]=Math.floor(i/size)}
          this.flow={material:this.material.slice(),xy,work:new Float32Array(xy.length),base:this.pixels.slice()};
        }
        const {xy,work,base:src}=this.flow;
        const dst = this.buffer;

        const minY = Math.max(0, Math.floor(y0 - radius));
        const maxY = Math.min(size - 1, Math.ceil(y0 + radius));
        const minX = Math.max(0, Math.floor(x0 - radius));
        const maxX = Math.min(size - 1, Math.ceil(x0 + radius));

        dst.set(this.pixels);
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
            const cross=(dy*ux-dx*uy)/radius;
            const curl=shift*(.31*Math.sin(cross*6)+.09*Math.sin(cross*17));
            const sx = Math.max(0, Math.min(size - 1.001, x - ux * shift+uy*curl));
            const sy = Math.max(0, Math.min(size - 1.001, y - uy * shift-ux*curl));
            const sampleIndex=row+x;
            const ix0=Math.floor(sx),iy0=Math.floor(sy),pos=2*(iy0*size+ix0);
            const tx=sx-ix0,ty=sy-iy0;
            for(let axis=0;axis<2;axis++){
              const a=pos+axis,b=a+size*2;
              work[sampleIndex*2+axis]=(xy[a]*(1-tx)+xy[a+2]*tx)*(1-ty)
                              +(xy[b]*(1-tx)+xy[b+2]*tx)*ty;
            }
            const u=Math.min(size-1.001,work[sampleIndex*2]),v=Math.min(size-1.001,work[sampleIndex*2+1]);
            this.material[sampleIndex]=this.flow.material[Math.round(v)*size+Math.round(u)];
            const ix = u | 0;
            const iy = v | 0;
            const fx = u - ix;
            const fy = v - iy;
            const i00 = iy * size + ix;
            const p00 = src[i00];
            const p10 = src[i00 + 1];
            const p01 = src[i00 + size];
            const p11 = src[i00 + size + 1];
            const w00 = (1 - fx) * (1 - fy);
            const w10 = fx * (1 - fy);
            const w01 = (1 - fx) * fy;
            const w11 = fx * fy;
            const r = Math.round(((p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11));
            const g = Math.round((((p00 >>> 8) & 255) * w00 + ((p10 >>> 8) & 255) * w10 + ((p01 >>> 8) & 255) * w01 + ((p11 >>> 8) & 255) * w11));
            const b = Math.round((((p00 >>> 16) & 255) * w00 + ((p10 >>> 16) & 255) * w10 + ((p01 >>> 16) & 255) * w01 + ((p11 >>> 16) & 255) * w11));
            dst[row + x] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
          }
        }
        for(let y=minY;y<=maxY;y++){
          for(let x=minX;x<=maxX;x++){
            if((x-x0)**2+(y-y0)**2>=r2)continue;
            const i=2*(y*size+x);xy[i]=work[i];xy[i+1]=work[i+1];
          }
        }
        this.pixels.set(dst);
        if (deferRender) this.dirty = true;
        else this.render();
      }

      vortexStir(angleStrength = 1.35, deferRender = false) {
        if (!this.initialized) this.ensureInitialized();
        const size = this.size;
        const half = size * 0.5;
        const maxR = half * 0.94;
        // Compose concentric rotations before resampling the untouched pigment.
        this.flow=null;
        if (!this.spin) this.spin={material:this.material.slice(),base:this.pixels.slice(),angle:0};
        this.spin.angle+=angleStrength;
        angleStrength=this.spin.angle;
        const src = this.spin.base;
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
            this.material[idx]=this.spin.material[Math.round(sy)*size+Math.round(sx)];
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
            const rC = Math.round(((p00 & 255) * w00 + (p10 & 255) * w10 + (p01 & 255) * w01 + (p11 & 255) * w11));
            const gC = Math.round((((p00 >>> 8) & 255) * w00 + ((p10 >>> 8) & 255) * w10 + ((p01 >>> 8) & 255) * w01 + ((p11 >>> 8) & 255) * w11));
            const bC = Math.round((((p00 >>> 16) & 255) * w00 + ((p10 >>> 16) & 255) * w10 + ((p01 >>> 16) & 255) * w01 + ((p11 >>> 16) & 255) * w11));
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

      render() {
        if (!this.initialized) this.ensureInitialized();
        illuminate(this.imageU32,this.pixels,this.material,this.size);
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
  const fanCorruptKeys=new Map();
  let fanStorageRestricted=false;
  let fanQuotaExceeded=false;
  function isFanQuotaError(err){
    if(!err)return false;
    const name=String(err.name||'');
    const msg=String(err.message||'');
    return name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||err.code===22||err.code===1014||/quota/i.test(msg);
  }
  function isFanSecurityError(err){
    if(!err)return false;
    const name=String(err.name||'');
    const msg=String(err.message||'');
    return name==='SecurityError'||err.code===18||(!isFanQuotaError(err)&&/security|storage|denied|disabled|access/i.test(msg));
  }
  function getFanStorage(){
    try{return localStorage;}catch{fanStorageRestricted=true;return null;}
  }
  function buildFanCorruptExportText(key,raw){
    return [
      '《水拓漆扇》损坏存档原始数据备份',
      '导出时间: '+new Date().toISOString(),
      '存储键名: '+key,
      '----------------------------------------',
      String(raw??''),
      ''
    ].join('\n');
  }
  function mountFanStorageGuard(){
    if(typeof document==='undefined')return;
    const existing=document.getElementById('fan-storage-guard');
    if(!fanCorruptKeys.size&&!fanStorageRestricted&&!fanQuotaExceeded){
      if(existing)existing.remove();
      return;
    }
    if(!document.body){
      document.addEventListener('DOMContentLoaded',mountFanStorageGuard,{once:true});
      return;
    }
    if(!document.getElementById('fan-storage-guard-style')){
      const st=document.createElement('style');
      st.id='fan-storage-guard-style';
      st.textContent='#fan-storage-guard{position:fixed;top:calc(var(--host-top,0px) + var(--safe-top,0px) + 12px);left:50%;transform:translateX(-50%);z-index:9500;box-sizing:border-box;width:min(calc(100vw - 24px),496px);max-width:calc(100vw - 24px);max-height:calc(100vh - 32px);overflow-y:auto;padding:14px 16px;border-radius:14px;border:1.5px solid #a33528;background:#fff8f4;color:#2e1611;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 12px 32px rgba(46,22,17,.18)}#fan-storage-guard *{box-sizing:border-box}#fan-storage-guard .guard-block+.guard-block{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(163,53,40,.28)}#fan-storage-guard .guard-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}#fan-storage-guard h2{margin:0 0 6px;font:700 15px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#8a2318}#fan-storage-guard p{margin:0;font-size:13px;line-height:1.6;color:#4a2016;overflow-wrap:anywhere}#fan-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}#fan-storage-guard button{cursor:pointer;font:inherit;font-size:13px;min-height:36px;padding:6px 12px;border-radius:8px;border:1px solid rgba(163,53,40,.4);background:#fff;color:#6c1f10}#fan-storage-guard button:hover{background:#fdebe4}#fan-storage-guard .guard-danger{background:#a33528;border-color:#a33528;color:#fff}#fan-storage-guard .guard-danger:hover{background:#85271d;border-color:#85271d;color:#fff}#fan-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(163,53,40,.35);background:#fff}#fan-storage-guard .guard-confirm[hidden]{display:none}#fan-storage-guard details{margin-top:10px}#fan-storage-guard summary{cursor:pointer;font-size:13px;font-weight:600;color:#8a2318;min-height:34px;display:inline-flex;align-items:center}#fan-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(46,22,17,.06);font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto;user-select:text;-webkit-user-select:text;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}';
      document.head.append(st);
    }
    if(existing)existing.remove();
    const banner=document.createElement('div');
    banner.id='fan-storage-guard';
    banner.setAttribute('role','alert');
    banner.setAttribute('aria-live','assertive');
    banner.setAttribute('aria-label','水拓漆扇本机数据提醒');
    if(fanStorageRestricted){
      const block=document.createElement('div');
      block.className='guard-block';
      block.setAttribute('role','status');
      block.setAttribute('aria-live','polite');
      const head=document.createElement('div');
      head.className='guard-head';
      const h=document.createElement('h2');
      h.textContent='本地存储受限，扇匣仅本次会话有效';
      const dismiss=document.createElement('button');
      dismiss.type='button';dismiss.textContent='知道了';
      dismiss.onclick=()=>{fanStorageRestricted=false;mountFanStorageGuard();};
      head.append(h,dismiss);
      const p=document.createElement('p');
      p.textContent='当前浏览器禁用了本地存储（隐私模式或存储权限受限），扇匣记录仅在本次会话中生效，仍可下载漆扇成品图。';
      block.append(head,p);
      banner.append(block);
    }
    for(const [corruptKey,rawVal] of fanCorruptKeys.entries()){
      const block=document.createElement('div');
      block.className='guard-block';
      const h=document.createElement('h2');
      h.textContent='本机扇匣数据似乎已损坏，已暂停自动保存';
      const p=document.createElement('p');
      p.textContent='为避免覆盖原始记录（键名：'+corruptKey+'），当前扇匣改动暂不会自动写入本机存储。你可以先查看或导出原始数据，再决定是否重置该损坏键以恢复保存。';
      const actions=document.createElement('div');
      actions.className='guard-actions';
      const exportBtn=document.createElement('button');
      exportBtn.type='button';exportBtn.id='fan-storage-export-raw';exportBtn.textContent='导出原始数据';
      exportBtn.onclick=()=>{
        const dump=buildFanCorruptExportText(corruptKey,rawVal);
        const url=URL.createObjectURL(new Blob([dump],{type:'text/plain;charset=utf-8'}));
        const a=document.createElement('a');a.href=url;a.download='水拓漆扇-损坏原始数据-'+new Date().toISOString().slice(0,10)+'.txt';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      };
      const resetTrigger=document.createElement('button');
      resetTrigger.type='button';resetTrigger.id='fan-storage-reset-trigger';resetTrigger.textContent='重置此键并恢复保存';
      actions.append(exportBtn,resetTrigger);
      const confirmBox=document.createElement('div');
      confirmBox.id='fan-storage-reset-confirm';confirmBox.className='guard-confirm';confirmBox.hidden=true;
      const confirmText=document.createElement('p');
      confirmText.textContent='确认仅清除损坏的本机记录（'+corruptKey+'）并恢复扇匣保存吗？此操作无法撤销，不会影响其他水纹存档，建议先导出原始数据。';
      const confirmActions=document.createElement('div');
      confirmActions.className='guard-actions';
      const confirmBtn=document.createElement('button');
      confirmBtn.type='button';confirmBtn.id='fan-storage-reset-confirm-btn';confirmBtn.className='guard-danger';confirmBtn.textContent='确认重置';
      const cancelBtn=document.createElement('button');
      cancelBtn.type='button';cancelBtn.id='fan-storage-reset-cancel-btn';cancelBtn.textContent='取消';
      resetTrigger.onclick=()=>{confirmBox.hidden=false;confirmBtn.focus();};
      cancelBtn.onclick=()=>{confirmBox.hidden=true;resetTrigger.focus();};
      confirmBtn.onclick=()=>{
        fanCorruptKeys.delete(corruptKey);
        const st=getFanStorage();
        if(st){try{st.removeItem(corruptKey);}catch{}}
        mountFanStorageGuard();
        showToast('已重置损坏扇匣记录，已恢复自动保存。');
      };
      confirmActions.append(confirmBtn,cancelBtn);
      confirmBox.append(confirmText,confirmActions);
      const details=document.createElement('details');
      details.id='fan-storage-raw-details';
      const summary=document.createElement('summary');
      summary.textContent='查看原始数据';
      const pre=document.createElement('pre');
      pre.id='fan-storage-raw-content';
      pre.textContent=rawVal;
      details.append(summary,pre);
      block.append(h,p,actions,confirmBox,details);
      banner.append(block);
    }
    if(fanQuotaExceeded){
      const block=document.createElement('div');
      block.className='guard-block';
      block.setAttribute('role','status');
      block.setAttribute('aria-live','polite');
      const head=document.createElement('div');
      head.className='guard-head';
      const h=document.createElement('h2');
      h.textContent='本地存储空间已满';
      const dismiss=document.createElement('button');
      dismiss.type='button';dismiss.textContent='知道了';
      dismiss.onclick=()=>{fanQuotaExceeded=false;mountFanStorageGuard();};
      head.append(h,dismiss);
      const p=document.createElement('p');
      p.textContent='浏览器本地存储空间已满，本次扇匣更改未能保存（已有记录未受影响）。建议先下载漆扇成品图或清理旧记录后重试。';
      block.append(head,p);
      banner.append(block);
    }
    document.body.prepend(banner);
  }
  function loadFanBox(){
    const st=getFanStorage();
    if(!st){
      fanStorageRestricted=true;
      mountFanStorageGuard();
      showToast('本地存储受限，仍可下载漆扇。');
      return;
    }
    let raw=null;
    try{
      raw=st.getItem(FANBOX_KEY);
    }catch(err){
      if(isFanSecurityError(err)||!isFanQuotaError(err)){
        fanStorageRestricted=true;
      }else{
        fanQuotaExceeded=true;
      }
      mountFanStorageGuard();
      showToast('暂时无法打开扇匣，仍可下载漆扇。');
      return;
    }
    if(raw===null||raw===''){
      state.fanBox=[];
      return;
    }
    try{
      const items=JSON.parse(raw);
      if(!Array.isArray(items))throw Error('invalid');
      state.fanBox=items.filter(x=>x&&typeof x.title==='string'&&typeof x.thumb==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x.thumb)&&['folding','round'].includes(x.shape)).slice(0,8);
    }catch{
      fanCorruptKeys.set(FANBOX_KEY,String(raw));
      state.fanBox=[];
      mountFanStorageGuard();
      showToast('扇匣数据异常，已暂停自动保存，仍可下载漆扇。');
    }
  }
  function persistFanBox(){
    if(fanCorruptKeys.has(FANBOX_KEY)){
      mountFanStorageGuard();
      return false;
    }
    const st=getFanStorage();
    if(!st){
      fanStorageRestricted=true;
      mountFanStorageGuard();
      return false;
    }
    try{
      st.setItem(FANBOX_KEY,JSON.stringify(state.fanBox));
      if(fanQuotaExceeded){
        fanQuotaExceeded=false;
        mountFanStorageGuard();
      }
      return true;
    }catch(err){
      if(isFanSecurityError(err)){
        fanStorageRestricted=true;
      }else{
        fanQuotaExceeded=true;
      }
      mountFanStorageGuard();
      return false;
    }
  }
  window.__fanStorageGuard={
    key:FANBOX_KEY,
    isBlocked:(key=FANBOX_KEY)=>fanCorruptKeys.has(key),
    getCorruptKeys:()=>[...fanCorruptKeys.keys()],
    isRestricted:()=>fanStorageRestricted,
    isQuotaExceeded:()=>fanQuotaExceeded,
    mountGuard:mountFanStorageGuard,
    loadFanBox,
    persistFanBox
  };
      
    let toastTimer = null;
    function showToast(msg, duration = 2200) {
      const el = document.getElementById('toast-pill');
      el.textContent = msg;
      el.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('is-visible'), duration);
    }

    let deskPainted = false;
    let initialBasinReady = false;
    let shapeCardsDrawn = false;
    let cancelDeskIdle = null;
    let cancelBasinIdle = null;
    let cancelShapeCardsIdle = null;

    function scheduleIdle(fn, timeout = 300) {
      if (typeof requestIdleCallback === 'function') {
        const id = requestIdleCallback(fn, { timeout });
        return () => cancelIdleCallback(id);
      }
      const id = setTimeout(fn, 1);
      return () => clearTimeout(id);
    }

    function ensureDeskPainted() {
      if (deskPainted) return;
      deskPainted = true;
      if (cancelDeskIdle) {
        cancelDeskIdle();
        cancelDeskIdle = null;
      }
      paintDesk();
      const blank = document.getElementById('blank-prop');
      if (blank) {
        drawRealisticFan(blank.getContext('2d'), { cx: 150, cy: 157, scale: 1.21, shape: 'round', isBlank: true });
      }
    }

    function ensureInitialBasin() {
      if (initialBasinReady) return;
      initialBasinReady = true;
      if (cancelBasinIdle) {
        cancelBasinIdle();
        cancelBasinIdle = null;
      }
      basinEngine.ensureInitialized();
      applyLayers(basinEngine, pattern, 2);
    }

    function ensureShapeCardsDrawn() {
      if (shapeCardsDrawn) return;
      shapeCardsDrawn = true;
      if (cancelShapeCardsIdle) {
        cancelShapeCardsIdle();
        cancelShapeCardsIdle = null;
      }
      for (const card of document.querySelectorAll('.shape-card')) {
        const shape = card.dataset.shape;
        drawRealisticFan(card.querySelector('canvas').getContext('2d'), {
          cx: 200, cy: shape === 'round' ? 184 : 205, scale: shape === 'round' ? 1.31 : 1.26, shape, isBlank: true
        });
      }
    }

    function goToStep(nextStep) {
      if (nextStep > 0) {
        basinEngine.ensureInitialized();
      }
      if (nextStep === 1) {
        ensureDeskPainted();
        ensureInitialBasin();
      }
      if (nextStep === 2) {
        ensureShapeCardsDrawn();
      }
      document.getElementById('stage-'+nextStep).inert=false;
      const prevStep = state.step;
      const appRoot = document.getElementById('app');
      if (appRoot) {
        appRoot.dataset.navDir = nextStep < prevStep ? 'back' : 'forward';
      }
      if(prevStep===5)restoreLight();
      if(nextStep!==3)document.getElementById('hand-guide').hidden=true;
      document.getElementById('toast-pill').classList.remove('is-visible');
      state.step = nextStep;
      for (let i = 0; i <= 6; i++) {
        const el = document.getElementById('stage-' + i);
        if (el){
          el.inert=i!==nextStep;
          el.classList.toggle('is-active', i === nextStep);
        }
      }
      

      if (nextStep === 1) {
        startRippleLoop();
      } else {
        stopRippleLoop();
      }

      if(nextStep===2){
        byId('reserved').getContext('2d').drawImage(basinCanvas,0,0);
      }
      if (nextStep === 3) {
        startDipScene();
      } else {
        stopDipScene();
      }



      if (nextStep === 5) {
        renderShowcaseFan();
      }
      followObject(prevStep,nextStep);
      if (nextStep === 6) {
        buildAndShowPoster();
      }
    }

    
    document.getElementById('stage-0').addEventListener('click', () => {
      if(state.step!==0)return;
      setAct('点漆');
      goToStep(1);
      spawnRipple(basinEngine.size/2,basinEngine.size/2,160);
    });

    const basinCanvas = document.getElementById('basin-canvas');
    const rippleCanvas = document.getElementById('ripple-canvas');
    const basinEngine = new LacquerBasinEngine(basinCanvas, 384, { deferInit: true });
    rippleCanvas.width = basinEngine.size;
    rippleCanvas.height = basinEngine.size;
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

    // Principal tangent of the local colour gradient, independent of palette order.
    function brushAt(x,y){
      basinEngine.ensureInitialized();
      const n=basinEngine.size,p=basinEngine.pixels;
      let xx=0,xy=0,yy=0;
      for(let j=-12;j<=12;j+=4)for(let i=-12;i<=12;i+=4){
        const k=Math.round(y+j)*n+Math.round(x+i);
        if(k<2*n||k>=p.length-2*n||k%n<2||k%n>=n-2)continue;
        for(const shift of [0,8,16]){
          const gx=(p[k+2]>>shift&255)-(p[k-2]>>shift&255);
          const gy=(p[k+2*n]>>shift&255)-(p[k-2*n]>>shift&255);
          xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;
        }
      }
      const angle=xx+yy>100 ? .5*Math.atan2(2*xy,xx-yy)+Math.PI/2:
        (pattern===3?-.64:.22*Math.sin(y*.08));
      return {angle,stretch:dropMode===0&&basinEngine.dropCount?(xx+yy>100?2.55:1.46):1,finish};
    }

    function animatedDropInk(x, y, targetR, hexColor, withFallingVisual = true) {
      const brush=withFallingVisual?brushAt(x,y):null;
      const startBloom = () => {
        spawnRipple(x, y, Math.min(115, targetR * 2.4 + 26));
        activeBlooms.push({
          x,
          y,
          brush, color: hexColor,
          step: 0,
          totalSteps: 7,
          stepRadius: targetR / 2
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
          animatedDropInk(cx + ox * s, cy + oy * s, rad*s/240, colors[ci % colors.length], true);
        }, idx * 145);
        seedQueueTimers.push(tid);
      });
      const stirTid = setTimeout(() => {
        stirAnimFrames = 16;
        spawnRipple(cx, cy, 128);
      }, drops.length * 145 + 220);
      seedQueueTimers.push(stirTid);
    }

    let rippleRaf = null;

    function stopRippleLoop() {
      if (rippleRaf !== null) {
        cancelAnimationFrame(rippleRaf);
        rippleRaf = null;
      }
    }

    function startRippleLoop() {
      if (state.step !== 1 || document.hidden || rippleRaf !== null) return;
      rippleRaf = requestAnimationFrame(animateRipples);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopRippleLoop();
      else startRippleLoop();
    });

    function animateRipples() {
      rippleRaf = null;
      if (state.step !== 1 || document.hidden) return;
      waterShimmerT += 0.025;
      if(drift&&!pointerState&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const d=drift,now=performance.now(),dt=now-d.time;
        if(dt>250||Math.hypot(d.vx,d.vy)<.84)drift=null;
        else if(dt>=24){
          const decay=Math.exp(-dt/215);
          d.time=now;d.vx*=decay;d.vy*=decay;
          const x=d.x+d.vx,y=d.y+d.vy;
          basinEngine.swirlStroke(d.x,d.y,x,y,.19,true);
          d.x=x;d.y=y;
        }
      }

      for (let i = activeBlooms.length - 1; i >= 0; i--) {
        const b = activeBlooms[i];
        const rPulse = b.stepRadius * Math.sqrt(1 - b.step / b.totalSteps);
        basinEngine.dropPigment(b.x, b.y, rPulse, b.color, true,b.brush);

        b.step++;
        if (b.step >= b.totalSteps) {
          activeBlooms.splice(i, 1);
        }
      }

      if (stirAnimFrames > 0) {
        drift=null;
        basinEngine.vortexStir(0.095, true);
        stirAnimFrames--;
      }

      if (pointerState && !pointerState.moved && pointerState.holding) {
        const holdElapsed = performance.now() - pointerState.downTime;
        if (holdElapsed > 350 && (holdElapsed - pointerState.lastHoldPulse) > 95 && pointerState.holdPulses < 12) {
          pointerState.lastHoldPulse = holdElapsed;
          pointerState.holdPulses++;
          basinEngine.dropPigment(pointerState.x, pointerState.y, accentRadius(pointerState.x,pointerState.y)*.58, state.activeColor, true,brushAt(pointerState.x,pointerState.y));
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

      rippleRaf = requestAnimationFrame(animateRipples);
    }
    startRippleLoop();

    const basinWell = document.getElementById('basin-well');
    const basinHint = document.getElementById('basin-hint');

    function getBasinCoords(event) {
      const rect = basinWell.getBoundingClientRect();
      const offset=event.pointerType==='touch'&&[1,5].includes(tool)?23:0;
      return {
        x: ((event.clientX - rect.left) / rect.width) * basinEngine.size,
        y: Math.max(0,((event.clientY - rect.top-offset) / rect.height) * basinEngine.size)
      };
    }

    // All brushes edit the same pigment and material buffers.
    function stroke(x,y,u,v,tap=false) {
      basinEngine.ensureInitialized();
      const e=basinEngine,n=e.size,w=brushWidth/100,f=power/100;
      const len=Math.hypot(u-x,v-y)||1,tx=(u-x)/len,ty=(v-y)/len;
      const pull=(a,b,dx,dy,r)=>e.swirlStroke(a,b,a+dx*f,b+dy*f,r*w,true);
      if(tool===4){
        for(let i=0;i<Math.ceil(5*f);i++){
          const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*32*w;
          e.dropPigment(u+Math.cos(a)*d,v+Math.sin(a)*d,(1+Math.random()*2)*amount/100,state.activeColor,true,{finish,stretch:1});
        }
      }else if(tool===5){
        e.spin=e.flow=null;
        const r=9*w, gold=e.packRGBA(223,173,76);
        for(let j=Math.max(0,Math.floor(Math.min(y,v)-r));j<=Math.min(n-1,Math.ceil(Math.max(y,v)+r));j++){
          for(let i=Math.max(0,Math.floor(Math.min(x,u)-r));i<=Math.min(n-1,Math.ceil(Math.max(x,u)+r));i++){
            const t=Math.min(len,Math.max(0,(i-x)*tx+(j-y)*ty));
            const d=Math.hypot(i-x-tx*t,j-y-ty*t);
            if(d>r)continue;
            const k=j*n+i,p=e.pixels[k];
            let edge=0;
            for(const c of [0,8,16])edge+=Math.abs((p>>c&255)-(e.pixels[k+1]>>c&255))+Math.abs((p>>c&255)-(e.pixels[k+n]>>c&255));
            if(d<1.35*w*f||edge>112&&e.material[k+1]!==1&&e.material[k+n]!==1){
              e.pixels[k]=gold;e.material[k]=1;
            }
          }
        }
        e.dropCount++;e.dirty=true;
      }else if(tool===6){
        const r=16*w,theta=tap?0:Math.atan2(v-y,u-x);
        const colors=PALETTES[state.paletteIndex].colors;
        for(let i=0;i<5;i++){
          const a=theta+i*Math.PI*.4,dx=Math.cos(a),dy=Math.sin(a);
          e.dropPigment(x+r*dx,y+r*dy,r*.62,state.activeColor,true,{angle:a,stretch:1.42,finish});
          pull(x+r*dx,y+r*dy,r*.82*dx,r*.82*dy,.043);
        }
        e.dropPigment(x,y,r*.42,colors[2],true,{finish:1});
      }else if(tool===3){
        const r=n*.21*w;
        e.flow=e.spin=null;
        const pixels=e.buffer,metal=e.nextMaterial;
        pixels.set(e.pixels);metal.set(e.material);
        for(let j=Math.max(0,Math.floor(v-r));j<Math.min(n,v+r);j++)for(let i=Math.max(0,Math.floor(u-r));i<Math.min(n,u+r);i++){
          const dx=i-u,dy=j-v,d=Math.hypot(dx,dy)/r;
          if(d>=1)continue;
          const a=(tap?2.4:.62)*f*(1-d)**2;
          const X=Math.round(u+dx*Math.cos(a)-dy*Math.sin(a)),Y=Math.round(v+dy*Math.cos(a)+dx*Math.sin(a));
          if(X<0||X>=n||Y<0||Y>=n)continue;
          e.pixels[j*n+i]=pixels[Y*n+X];e.material[j*n+i]=metal[Y*n+X];
        }
        e.dirty=true;
      }else if(tap){
        animatedDropInk(x,y,accentRadius(x,y),state.activeColor);
      }else if(tool===2){
        for(let i=-2;i<=2;i++){
          const d=i*19*w;
          pull(x-ty*d,y+tx*d,u-x,v-y,.024);
        }
      }else pull(x,y,u-x,v-y,tool===1?.049:.28);
    }

    basinWell.addEventListener('pointerdown', event => {
      if(!event.isPrimary||event.button!==0||pointerState)return;
      checkpoint();
      event.preventDefault();
      clearSeedQueue();
      basinWell.setPointerCapture(event.pointerId);
      const pt = getBasinCoords(event);
      drift=null;
      pointerState = {
        id: event.pointerId,
        x: pt.x,
        y: pt.y,
        startX: pt.x,
        startY: pt.y,
        moved: false,
        holding: tool<3,
        downTime: performance.now(),
        lastHoldPulse: 0,
        holdPulses: 0
      };
      toolAt(pt,true);
      spawnRipple(pt.x,pt.y,38);
      basinHint.classList.add('is-hidden');


      
    });

    let basinKeyDropIndex = 0;
    basinCanvas.addEventListener('keydown', event => {
      if (state.step !== 1 || pointerState) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      checkpoint();
      clearSeedQueue();
      drift = null;
      const s = basinEngine.size;
      const ring = basinKeyDropIndex % 5;
      const angle = basinKeyDropIndex * 2.39996;
      const dist = ring * s * 0.045;
      basinKeyDropIndex++;
      const pt = {
        x: s * 0.5 + Math.cos(angle) * dist,
        y: s * 0.5 + Math.sin(angle) * dist
      };
      toolAt(pt, true);
      stroke(pt.x, pt.y, pt.x, pt.y, true);
      spawnRipple(pt.x, pt.y, 38);
      basinHint.classList.add('is-hidden');
      putBack();
    });

    basinWell.addEventListener('pointermove', event => {
      if (!pointerState || pointerState.id !== event.pointerId) return;
      const pt = getBasinCoords(event);
      const dist = Math.hypot(pt.x - pointerState.x, pt.y - pointerState.y);
      if (dist > (tool===4?16:3)) {
        const speed=Math.min(1,22/dist,16/Math.max(1,performance.now()-pointerState.downTime));
        if(tool===0)drift={x:pt.x,y:pt.y,vx:(pt.x-pointerState.x)*speed,vy:(pt.y-pointerState.y)*speed,time:performance.now()};
        pointerState.downTime=performance.now();
        pointerState.moved = true;
        pointerState.holding = false;
        if(tool!==6)stroke(pointerState.x,pointerState.y,pt.x,pt.y);
        stirTrails.push({ x0: pointerState.x, y0: pointerState.y, x1: pt.x, y1: pt.y, alpha: 0.52 });
        if (Math.random() < 0.38) spawnRipple(pt.x, pt.y, 46);
        pointerState.direction=Math.atan2(pt.y-pointerState.y,pt.x-pointerState.x);
        pointerState.x = pt.x;
        pointerState.y = pt.y;
        toolAt(pt);
        
      }
    });

    function accentRadius(x,y){
      const base=dropMode===2?basinEngine.size*.014:autoRadius(x,y);
      return base*amount/100;
    }
    function autoRadius(x,y) {
      basinEngine.ensureInitialized();
      const n=basinEngine.size;
      if(!basinEngine.dropCount)return n*.096;
      // Sample local contrast, preserving narrow veins and template centres.
      const sample=(u,v)=>basinEngine.pixels[Math.min(n-1,Math.max(0,Math.round(v)))*n+Math.min(n-1,Math.max(0,Math.round(u)))];
      const base=sample(x,y);
      let contrast=0;
      for(let i=0;i<12;i++){
        const p=sample(x+n*.055*Math.cos(i*Math.PI/6),y+n*.055*Math.sin(i*Math.PI/6));
        for(const shift of [0,8,16])contrast=Math.max(contrast,Math.abs((base>>shift&255)-(p>>shift&255)));
      }
      if(dropMode===1)return n*.066;
      const detailed=state.paletteIndex>=basicCount||pattern!==0;
      return n*(detailed?.038:.074)/(1+contrast/170);
    }

    function finishBasinPointer(event) {
      if (!pointerState || pointerState.id !== event.pointerId) return;
      if(event.type!=='pointerup')drift=null;
      if(event.type==='pointerup'&&!pointerState.holdPulses&&(!pointerState.moved||tool===6)){
        const {startX,startY,x,y,moved}=pointerState;
        stroke(startX,startY,x,y,!moved);
      }
      putBack();
      pointerState = null;
    }

    basinWell.addEventListener('pointerup', finishBasinPointer);
    basinWell.addEventListener('pointercancel', finishBasinPointer);
    basinWell.addEventListener('lostpointercapture',finishBasinPointer);

    function syncActivePearl() {
      const pearlRow = document.getElementById('pearl-row');
      const target = state.activeColor.toLowerCase();
      pearlRow.querySelectorAll('.pearl-dot').forEach(btn => {
        const isActive = (btn.dataset.color || '').toLowerCase() === target;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });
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
        const isActive = state.activeColor.toLowerCase() === hex.toLowerCase();
        btn.className = 'pearl-dot' + (isActive ? ' is-active' : '');
        btn.dataset.color = hex;
        btn.setAttribute('aria-pressed', String(isActive));
        btn.style.setProperty('--pearl-color', hex);
        const isInk = hex.toLowerCase() === '#23201d';
        btn.setAttribute('aria-label', isInk ? '松烟墨' : `${palette.name} 漆色 ${idx + 1}`);
        btn.title = isInk ? '松烟墨（滴墨）' : `${palette.name} 色 ${idx + 1}`;
        btn.addEventListener('click', () => {
          state.activeColor = hex;
          syncActivePearl();
        });
        pearlRow.appendChild(btn);
        hold(btn,()=>{state.activeColor=hex;syncActivePearl();restTools();byId('ink-btn').click()});
      });

      document.getElementById('active-palette-label').textContent = palette.name;
      if(mounted)restTools();
    }

    document.getElementById('btn-clear').addEventListener('click', () => {
      basinEngine.clearWater();
      spawnRipple(basinEngine.size * 0.5, basinEngine.size * 0.5, 92);
      
      showToast('已换一盆新水');
    });

    document.getElementById('btn-stir').addEventListener('click', () => {
      clearSeedQueue();
      stirAnimFrames += 18;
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

    function settlePool(){
      clearSeedQueue();
      drift=null;
      fallingDrops.splice(0).forEach(d=>d.onHit());
      for(const b of activeBlooms.splice(0)){
        let area=0;
        for(let i=b.step;i<b.totalSteps;i++)area+=b.stepRadius**2*(1-i/b.totalSteps);
        basinEngine.dropPigment(b.x,b.y,Math.sqrt(area),b.color,true,b.brush);
      }
      if(stirAnimFrames)basinEngine.vortexStir(.095*stirAnimFrames,true);
      stirAnimFrames=0;
      basinEngine.flush();
    }
    document.getElementById('btn-to-step2').addEventListener('click', () => {
      settlePool();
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

        silkKnot(ctx,0,centerY+r+80,.88);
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

    
    function setupHiDpiCanvas(canvas, logicalW, logicalH) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(logicalW * dpr);
      const targetH = Math.round(logicalH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return ctx;
    }

    const dipCanvas = document.getElementById('dip-canvas');
    const DIP_W = 420;
    const DIP_H = 492;
    const dipCtx = setupHiDpiCanvas(dipCanvas, DIP_W, DIP_H);

    let dipRaf = null;
    let dipProgress = 0; // 0 = hovering above water, 1 = fully dipped
    let dipAutoPlaying = false;
    let dipDragging = false;
    let dipDragStartY = 0;
    let dipDragStartX = 0;
    let dipLastTime = 0;

    function draw25DBasinBack(ctx, w, h, waterY, rx, ry) {

      ctx.save();
      const sh = ctx.createRadialGradient(w * 0.5, waterY + 62, 18, w * 0.5, waterY + 62, rx * 1.04);
      sh.addColorStop(0, 'rgba(35, 30, 24, 0.16)');
      sh.addColorStop(1, 'rgba(35, 30, 24, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, waterY + ry + 36, rx * 1.05, 28, 0, 0, Math.PI * 2);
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
      ctx.quadraticCurveTo(w * 0.5 - rx * 0.88, waterY + ry + 38, w * 0.5, waterY + ry + 36);
      ctx.quadraticCurveTo(w * 0.5 + rx * 0.88, waterY + ry + 38, w * 0.5 + rx + 10, waterY);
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


      ctx.save();
      ctx.translate(w*.5,waterY);
      ctx.scale(rx/remaining.width*2,ry/remaining.height*2);
      ctx.globalAlpha*=.94;
      // Gentle lateral return of the film after the fan lifts.
      const half=remaining.width/2;
      const drift=.97-.055*retreat;
      ctx.scale(drift,drift);
      ctx.beginPath();ctx.arc(0,0,half-2,0,Math.PI*2);ctx.clip();
      ctx.drawImage(remaining,-half,-half);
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

    // A texel is written once, when its projected position crosses the water.
    const lineY = 323;
    const clamp01 = v => Math.max(0, Math.min(1, v));
    function smooth(value){const t=clamp01(value);return t*t*(3-2*t)}
    let plate, paint, texels, film, pose, elapsed, startDepth, dragId;
    const remaining=document.createElement('canvas');
    const waterCtx=remaining.getContext('2d');
    let waterImage,waterBits,finishMap,lit,manual=false,stained=false,dragDepth=0;
    let lastLight=0,retreat=0,dragSide=0;
    // Stable fibres in paper coordinates, shared by the trial and full transfer.
    function noise(x,seed=0){
      const hash=i=>{
        let v=Math.imul(i+seed,0x45d9f3b);
        v=Math.imul(v^(v>>>16),0x45d9f3b);
        return ((v^(v>>>16))>>>0)/2147483648-1;
      };
      const i=Math.floor(x),t=x-i;
      return hash(i)+(hash(i+1)-hash(i))*t*t*(3-2*t);
    }
    const edgeProfile=Float32Array.from({length:basinEngine.size},(_,i)=>
      3.1*noise(i/47,7)+1.5*noise(i/14,2)+.72*noise(i/4,59)+.37*noise(i,37));

    // Keep the source pool intact. Only the dipping scene loses pigment.
    function lightPlate(light,wet){
      illuminate(lit,texels,finishMap,plate.width,light,wet);
      plate.getContext('2d').putImageData(paint,0,0);
    }
    const tip = document.getElementById('dip-tip-capsule');
    const play = document.getElementById('btn-start-dip');
    function position(p,method=state.dipMethod) {
      const fold = state.shape==='folding';
      let x=0, angle=0;
      switch(method) {
        case 'diagonal': angle=-.36; x=(p-.5)*36; break;
        case 'rotate': angle=1.05*Math.sin(p*Math.PI); break;
        case 'zigzag': x=28*Math.sin(p*Math.PI*3.4); angle=.12*Math.cos(p*Math.PI*3.4); break;
        case 'free': x=state.freeOffset.x*44; angle=state.freeOffset.tilt; break;
      }
      return {x:210+x,y:(fold?196:205)+(fold?182:173)*p,angle,scale:fold?.86:.82,
        tilt:1-.49*smooth(p),offset:fold?0:20};
    }

    function resetTransfer() {
      basinEngine.ensureInitialized();
      // The shorter folding fan has not reached the water at 40% travel.
      if(depth!==1)depth=dipStops()[depth<.63?0:1];
      const hand=state.dipMethod==='free';
      byId('hand-guide').hidden=!hand;
      play.hidden=hand;
      dipProgress=elapsed=0;
      dipDragging=dipAutoPlaying=false;
      byId("dip-methods-row").inert=false;
      state.freeOffset={x:0,y:0,tilt:0};
      pose=position(0);
      plate=document.createElement('canvas');
      plate.width=plate.height=basinEngine.size;
      paint=plate.getContext('2d').createImageData(plate.width,plate.height);
      manual=stained=false;
      retreat=0;
      remaining.width=remaining.height=plate.width;
      waterImage=basinEngine.ctx.getImageData(0,0,plate.width,plate.height);
      waterBits=new Uint32Array(waterImage.data.buffer);
      waterCtx.putImageData(waterImage,0,0);
      lit=new Uint32Array(paint.data.buffer);
      texels=new Uint32Array(lit.length);
      finishMap=new Uint8Array(lit.length);
      film=basinEngine.pixels.slice();
      document.getElementById('trial').hidden=false;
      tip.textContent=DIP_METHODS[state.dipMethod].tip;
      play.setAttribute('aria-label','开始入水');
      play.title='开始入水';play.textContent='入水 ↓';
      if(depth!==1&&state.dipMethod!=='free')tip.textContent=depth<.63?'浅染':'半扇';
    }

    function contact(p,flush=true,preview=null) {
      const projected=position(p,preview?.method);
      if(!preview)pose=projected;
      const target=preview?.pixels??texels;
      const {x,y,angle,scale,tilt}=projected;
      const n=preview?.size??plate.width, fold=state.shape==='folding';
      const cos=Math.cos(angle), sin=Math.sin(angle);
      const radius=fold?166:116;
      const k=(n-1)/2,reach=(plate.width-1)/2;
      const ox=reach,oy=reach;
      for(let j=0;j<n;j++){
        const v=j/(n-1), ly=(fold?68:116)-v*radius*(fold?1.42:2);
        for(let i=0;i<n;i++){
          const idx=j*n+i;
          if((target[idx]>>>24)===255)continue;
          const u=i/k-1, lx=-u*radius;
          const distance=y+(lx*sin+ly*cos)*scale*tilt-lineY;
          const px=Math.round(i*(plate.width-1)/(n-1));
          const edge=distance-edgeProfile[px];
          if(p<1&&edge<-1.28)continue;
          const a=u*cos+(2*v-1)*sin-(x-210)/120;
          const b=(2*v-1)*cos-u*sin;
          const r=Math.max(1,Math.hypot(a,b));
          const source=Math.round(oy+b/r*reach)*plate.width+Math.round(ox+a/r*reach);
          const old=target[idx]>>>24;
          const coverage=p>=1?255:Math.round(255*smooth((edge+1.28)/2.2));
          if(coverage<=old)continue;
          const pigment=old?target[idx]:(preview?basinEngine.imageU32[source]:film[source]);
          target[idx]=(coverage<<24)|(pigment&0xffffff);
          if(preview)continue;
          if(!old)finishMap[idx]=basinEngine.material[source];
          const radial=lx*lx+(ly+98)**2;
          const inside=fold?radial>=74**2&&radial<=166**2&&ly+98>=.55*Math.abs(lx):u*u+(2*v-1)**2<=1;
          if(inside&&coverage>96){
            stained=true;
            waterBits[source]=0;
            // Cover gaps between neighbouring samples during oblique transfer.
            if(angle||x!==210){
              if(source%n<n-1)waterBits[source+1]=0;
              if(source+n<waterBits.length)waterBits[source+n]=0;
            }
          }
        }
      }
      if(flush){
        waterCtx.putImageData(waterImage,0,0);
        lightPlate(.21+p*.59,.95);
      }
    }

    // Fixed samples make skipping and playback independent of frame rate.
    function advance(p){
      const steps=64;
      const goal=Math.floor(p*steps);
      for(let i=Math.floor(dipProgress*steps)+1;i<=goal;i++)contact(i/steps,i===goal);
      dipProgress=Math.max(dipProgress,goal/steps);
    }
    function drawScene(now,lift,turn,dry=0) {
      const c=dipCtx, q=dipProgress*(1-lift);
      const x=pose.x+(210-pose.x)*lift, y=pose.y+(208-pose.y)*lift+turn*51;
      const angle=pose.angle*(1-lift)+Math.PI*turn;
      const tilt=pose.tilt+(1-pose.tilt)*lift;
      retreat=lift;
      if(stained && (lift||turn) && now-lastLight>32){
        lightPlate(.8-.52*lift+.14*turn,1-dry);
        lastLight=now;
      }
      c.clearRect(0,0,DIP_W,DIP_H);
      c.save();
      const focus=smooth(q*2)*(1-lift);
      const zoom=1+.075*focus+.085*turn;
      c.translate(210,260-11*focus);
      c.scale(zoom,zoom);c.translate(-210,-260);
      c.save();
      c.globalAlpha=1-turn;
      draw25DBasinBack(c,DIP_W,DIP_H,lineY,181,72+q*24);
      c.restore();
      c.save();
      c.translate(x,y);
      c.scale(1,tilt);
      c.rotate(angle);
      drawRealisticFan(c,{cx:0,cy:-pose.offset*pose.scale,scale:pose.scale,
        shape:state.shape,textureCanvas:plate,inverted:true});
      c.restore();

      // A translucent water layer leaves submerged lacquer legible.
      if(q>0) {
        c.save();
        c.beginPath();c.ellipse(210,lineY,181,72+q*24,0,0,Math.PI);c.clip();
        const g=c.createLinearGradient(0,lineY,0,lineY+105);
        g.addColorStop(0,'rgba(232,251,245,.10)');
        g.addColorStop(1,'rgba(63,117,112,.32)');
        c.fillStyle=g;c.fillRect(0,lineY,420,110);
        c.strokeStyle='rgba(255,255,245,.83)';
        for(let i=0;i<3;i++){
          const t=(now/1450+i/3)%1;
          c.globalAlpha=(1-t)*smooth(q*6);
          c.beginPath();c.ellipse(x,lineY,65+78*t,2+23*t,0,0,Math.PI);c.stroke();
        }
        c.restore();
      }
      if(q>.12&&q<.97){
        c.strokeStyle='rgba(250,250,223,.85)';
        c.beginPath();
        const span=84*Math.sin(Math.PI*(q-.12)/.85);
        c.moveTo(x-span,lineY);
        c.quadraticCurveTo(x,lineY-5,x+span,lineY);c.stroke();
      }
      if(lift>0 && turn<1){
        for(let i=0;i<3;i++){
          const t=clamp01((lift-.56-i*.09)*4.5);
          if(!t||t===1)continue;
          c.fillStyle='rgba(106,153,145,.68)';
          c.beginPath();c.ellipse(x+(i-1)*26,lineY-34+68*t*t,2,4,0,0,7);c.fill();
        }
      }
      c.restore();
    }

    function renderDipFrame(now) {
      if(dipAutoPlaying) {
        elapsed+=Math.min(.06,(now-dipLastTime)/1000);
        const duration=manual?0:1.92*(depth-startDepth)+.1;
        if(!manual)advance(startDepth+(depth-startDepth)*smooth(elapsed/duration));
        const t=elapsed-duration;
        const lift=smooth((t-.26)/1.34),turn=smooth((t-1.6)/.96);
        const dry=smooth((t-2.56)/.84);
        tip.textContent=t>=2.56?'晾干':t>=1.6?'翻扇':t>.26?'出水':dipProgress>.98?'浸染':dipProgress>.15?'漆色上扇':'入水';
        drawScene(now,lift,turn,dry);
        if(dry===1){finishTransfer();return}
      } else drawScene(now,0,0);
      dipLastTime=now;
      dipRaf=requestAnimationFrame(renderDipFrame);
    }
    function startDipScene(){
      stopDipScene();
      resetTransfer();
      dipRaf=requestAnimationFrame(renderDipFrame);
    }
    function stopDipScene(){cancelAnimationFrame(dipRaf);dipRaf=null}
    function finishTransfer(){
      dipAutoPlaying=false;
      if(!manual)advance(depth);
      lightPlate(.42,0);
      state.dyedTexture=plate;
      setRawSurface(plate);
      goToStep(5);
    }
    function beginDip(){
      if(state.dipMethod==='free'&&!stained)return;
      manual=stained&&state.dipMethod==='free';
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){finishTransfer();return}
      startDepth=dipProgress;
      elapsed=0;
      dipLastTime=performance.now();
      dipAutoPlaying=true;
      byId("dip-methods-row").inert=true;
      document.getElementById('trial').hidden=true;
      play.setAttribute('aria-label','跳过动画');
      play.title='跳过动画';play.textContent='跳过';
    }
    document.querySelectorAll('#dip-methods-row .hairline-btn').forEach(btn=>{
      btn.onclick=()=>{
        state.dipMethod=btn.dataset.method;
        document.querySelectorAll('[data-method]').forEach(b=>{
          b.classList.toggle('is-selected',b===btn);
          b.setAttribute('aria-pressed',String(b===btn));
        });
        if(state.step===3)resetTransfer();
      };
    });
    dipCanvas.onpointerdown=e=>{
      if(dipAutoPlaying||dipDragging||!e.isPrimary||e.button!==0)return;
      if(state.dipMethod!=='free')document.querySelector('[data-method=free]').click();
      byId('hand-guide').hidden=true;
      dragId=e.pointerId;
      dipCanvas.setPointerCapture(dragId);
      dipDragging=true;
      dragDepth=dipProgress;dragSide=state.freeOffset.x;
      dipDragStartX=e.clientX;dipDragStartY=e.clientY;
      document.getElementById('trial').hidden=true;
    };
    dipCanvas.onpointermove=e=>{
      if(!dipDragging||dragId!==e.pointerId)return;
      const previous=dipProgress;
      dipProgress=clamp01(dragDepth+(e.clientY-dipDragStartY)/(dipCanvas.clientHeight*.37));
      state.freeOffset.x=Math.max(-1,Math.min(1,dragSide+(e.clientX-dipDragStartX)/90));
      state.freeOffset.tilt=state.freeOffset.x*.34;
      const goal=dipProgress;
      const priorX=pose.x;
      const finalX=state.freeOffset.x;
      const count=Math.max(1,Math.ceil(Math.abs(goal-previous)*64));
      for(let i=1;i<=count;i++){
        const f=i/count;
        state.freeOffset.x=(priorX-210)/44*(1-f)+finalX*f;
        state.freeOffset.tilt=state.freeOffset.x*.34;
        contact(previous+(goal-previous)*f,i===count);
      }
    };
    dipCanvas.onpointerup=e=>{
      if(!dipDragging||dragId!==e.pointerId)return;
      dipDragging=false;
      if(!stained){resetTransfer();return}
      tip.textContent='再拖动补染 · 右下角收扇';
      play.hidden=false;
      play.title='收扇';play.textContent='收扇 ↑';
      play.setAttribute('aria-label','收扇');
    };
    dipCanvas.onpointercancel=dipCanvas.onpointerup;
    dipCanvas.addEventListener('keydown', event => {
      if (state.step !== 3 || dipAutoPlaying || dipDragging || state.dipMethod !== 'free') return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        byId('hand-guide').hidden = true;
        document.getElementById('trial').hidden = true;
        const previous = dipProgress;
        const firstStop = dipStops()[0];
        const goal = clamp01(previous < firstStop ? firstStop : previous + 0.14);
        dipProgress = goal;
        const count = Math.max(1, Math.ceil(Math.abs(goal - previous) * 64));
        for (let i = 1; i <= count; i++) {
          contact(previous + (goal - previous) * (i / count), i === count);
        }
        if (stained) {
          tip.textContent = '再拖动补染 · 右下角收扇';
          play.hidden = false;
          play.title = '收扇';
          play.textContent = '收扇 ↑';
          play.setAttribute('aria-label', '收扇');
        }
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const delta = event.key === 'ArrowLeft' ? -0.15 : 0.15;
        state.freeOffset.x = Math.max(-1, Math.min(1, state.freeOffset.x + delta));
        state.freeOffset.tilt = state.freeOffset.x * 0.34;
        contact(dipProgress, true);
        if (stained) {
          tip.textContent = '再拖动补染 · 右下角收扇';
          play.hidden = false;
          play.title = '收扇';
          play.textContent = '收扇 ↑';
          play.setAttribute('aria-label', '收扇');
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (stained) beginDip();
      }
    });
    document.getElementById('btn-back-step2').onclick=()=>goToStep(2);
    play.onclick=()=>{if(dipAutoPlaying)finishTransfer();else if(!dipDragging)beginDip()};
    // A separate light study keeps the mounted print and the stored surface unchanged.
    let viewingFrame=0;
    let lightMoveFrame=0;
    let pendingLightFraction=null;
    const study=document.createElement('canvas');
    let originalView=null;
    function restoreLight(){
      stopViewing();
      if(originalView)byId('showcase-canvas').getContext('2d').putImageData(originalView,0,0);
      originalView=null;
    }
    function stopViewing(){
      cancelAnimationFrame(viewingFrame);
      viewingFrame=0;
      cancelAnimationFrame(lightMoveFrame);
      lightMoveFrame=0;
      pendingLightFraction=null;
      byId('showcase-canvas').style.transform='';
      byId('showcase-canvas').style.filter='';
    }
    function showLight(fraction){
      const face=byId('showcase-canvas');
      if(!originalView)originalView=face.getContext('2d').getImageData(0,0,face.width,face.height);
      const n=plate.width;
      if(study.width!==n)study.width=study.height=n;
      const c=study.getContext('2d');
      illuminate(lit,texels,finishMap,n,fraction*1.65-.16,1);
      c.putImageData(paint,0,0);
      paintExhibit(state.dyedTexture===plate?study:framed(state.shape,study,displayCrop));
      if(!motion.matches){
        face.style.transform='perspective(820px) rotateY('+((fraction-.5)*34)+'deg) rotateX(3deg)';
        face.style.filter='drop-shadow('+((.5-fraction)*28)+'px 16px 15px #432b1e45)';
      }
    }
    function paintExhibit(texture) {
      const canvas = document.getElementById('showcase-canvas');
      const ctx = setupHiDpiCanvas(canvas, 520, 520);
      ctx.clearRect(0, 0, 520, 520);

      drawRealisticFan(ctx, {
        cx: 260,
        cy: state.shape === 'folding' ? 270 : 210,
        scale: state.shape === 'folding' ? 1.24 : 1.32,
        shape: state.shape,
        textureCanvas: texture,
        isBlank: false
      });
    }
    function renderShowcaseFan(){
      stopViewing();
      originalView=null;
      paintExhibit(state.dyedTexture);
      document.getElementById('step5-title').textContent = state.title || '水拓成扇';
      const seal=byId('step5-tiny-seal');
      seal.dataset.mode=state.sealMode;
      seal.textContent=state.sealText||'印';
      seal.classList.toggle('double',seal.textContent.length>2);
      const placardTitle = document.getElementById('placard-title');
      const placardMeta = document.getElementById('placard-meta');
      if (placardTitle && placardMeta) {
        const paletteName = (PALETTES[state.paletteIndex] && PALETTES[state.paletteIndex].name) || '水拓';
        const shapeLabel = state.shape === 'folding' ? '折扇' : '团扇';
        const dipLabel = (DIP_METHODS[state.dipMethod] && DIP_METHODS[state.dipMethod].label) || '垂直';
        placardTitle.textContent = state.title || '水拓成扇';
        placardMeta.replaceChildren();
        [shapeLabel, paletteName, dipLabel + '入水'].forEach((part, idx) => {
          if (idx > 0) placardMeta.appendChild(document.createElement('i'));
          const sp = document.createElement('span');
          sp.textContent = part;
          placardMeta.appendChild(sp);
        });
      }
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
      const fontFamily = scriptFace;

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

    let draftMode=state.sealMode;
    function updateSealPreview() {
      document.querySelectorAll('.seal-mode-pill').forEach(pill=>{
        const active=pill.dataset.sealMode===draftMode;
        pill.classList.toggle('is-active',active);
        pill.setAttribute('aria-pressed',String(active));
      });
      const canvas = document.getElementById('seal-preview-canvas');
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawSealOnContext(ctx, 28, 28, 240, document.getElementById('seal-text-input').value, draftMode);
    }

    const sealSubpage = document.getElementById('seal-subpage');
    let sealTriggerEl = null;
    function setSealBackgroundInert(isInert) {
      document.querySelectorAll('#app > :not(#seal-subpage)').forEach(el => {
        el.inert = isInert;
      });
      document.querySelectorAll('body > :not(#main-content)').forEach(el => {
        if (el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE') el.inert = isInert;
      });
    }
    sealSubpage.inert = true;
    document.getElementById('btn-open-seal').addEventListener('click', (event) => {
      sealTriggerEl = event.currentTarget;
      draftMode=state.sealMode;
      document.getElementById('seal-text-input').value = state.sealText;
      updateSealPreview();
      sealSubpage.inert = false;
      sealSubpage.classList.add('is-open');
      setSealBackgroundInert(true);
      document.getElementById('seal-text-input').focus();
    });

    function closeSealSubpage() {
      if (!sealSubpage.classList.contains('is-open')) return;
      sealSubpage.classList.remove('is-open');
      sealSubpage.inert = true;
      setSealBackgroundInert(false);
      const target = sealTriggerEl || document.getElementById('btn-open-seal');
      sealTriggerEl = null;
      if (target && typeof target.focus === 'function') target.focus();
    }

    document.addEventListener('keydown', (event) => {
      if (!sealSubpage.classList.contains('is-open')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSealSubpage();
      } else if (event.key === 'Tab') {
        const focusables = Array.from(sealSubpage.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')).filter(el => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === first || !sealSubpage.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !sealSubpage.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    document.getElementById('btn-close-seal').addEventListener('click', closeSealSubpage);
    document.getElementById('btn-confirm-seal').addEventListener('click', () => {
      const val = document.getElementById('seal-text-input').value.trim();
      state.sealMode=draftMode;
      state.sealText = val.slice(0, 4) || '漆';
      closeSealSubpage();
      renderShowcaseFan();
      
      showToast('已钤印「' + state.sealText + '」');
    });

    document.getElementById('seal-text-input').addEventListener('input', updateSealPreview);
    document.querySelectorAll('.seal-mode-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        draftMode=pill.dataset.sealMode;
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
      byId('inscription-dialog').querySelector('h3').textContent=state.shape==='round'?'团扇题款':'折扇题款';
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

    const scriptFace='"STKaiti","KaiTi","Kaiti SC","FangSong","STSong","Songti SC","SimSun","Noto Serif CJK SC",serif';
    function silkKnot(c,x,y,scale){
      c.save();c.translate(x,y);c.scale(scale,scale);
      c.lineCap='round';
      const reds=['#722525','#993733','#bf4a32','#d08250','#9c3525'];
      for(let j=0;j<2;j++){
        c.strokeStyle=reds[j];c.lineWidth=1.35;c.beginPath();c.moveTo(-3+j*5,0);
        c.bezierCurveTo(-6+j*8,6,5+j*4,8,4,14);c.stroke();
      }
      c.translate(4,14);
      for(let i=0;i<4;i++){
        c.rotate(Math.PI/2);c.beginPath();c.moveTo(-1,0);
        c.bezierCurveTo(-6,-6,6,-6,1,0);
        c.strokeStyle=reds[i];c.lineWidth=1.5;c.stroke();
      }
      c.fillStyle='#bf8c42';c.beginPath();c.arc(0,0,1.9,0,Math.PI*2);c.fill();
      for(let j=0;j<29;j++){
        const t=j/28-.5;
        c.strokeStyle=reds[j%5];c.lineWidth=.56;c.beginPath();c.moveTo(t*2,4);
        c.bezierCurveTo(t*6-1,11,t*9+1,19,5+t*12,26+noise(j*3,37)*2.8);c.stroke();
      }
      c.fillStyle='#b58a42';c.fillRect(-2.4,5,4.6,1.6);c.restore();
    }

    // Seeded paper pulp, with a soft layered wash instead of geometric scenery.
    let mountPaper;
    function paperGround(c,w,h){
      if(mountPaper){c.drawImage(mountPaper,0,0,w,h);return}
      const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=1440;
      const t=sheet.getContext('2d'),img=t.createImageData(sheet.width,sheet.height),data=img.data;
      let seed=854;
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const heights=Array.from({length:9},(_,k)=>Float32Array.from({length:1080},(_,x)=>
        870+k*52+120*noise(x/510,k*31)+44*noise(x/115,k*33)+14*noise(x/36,k*57)+5*noise(x/9,k*17)));
      const xTone=Float32Array.from({length:1080},(_,x)=>(.4+.6*smooth((x-290)/740))*4.4);
      let minWashY=1440;
      for(let k=0;k<9;k++)for(let x=0;x<1080;x++)if(heights[k][x]<minWashY)minWashY=heights[k][x];
      const washStartY=Math.max(0,Math.floor(minWashY-245));
      for(let y=0;y<1440;y++){
        const inWash=y>=washStartY;
        const rowOff=y*1080;
        for(let x=0;x<1080;x++){
          const i=4*(rowOff+x);
          let tone=0;
          if(inWash){
            let wash=0;
            for(let k=0;k<9;k++){
              const delta=y-heights[k][x];
              if(delta>-245&&delta<245)wash+=smooth((delta+18)/42)*(1-Math.abs(delta)/245);
            }
            tone=wash*xTone[x];
          }
          const pulp=(random()+random()-1)*12+2*noise((x+y*.32)/99,7);
          data[i]=247+pulp-tone*1.55;
          data[i+1]=241+pulp-tone;
          data[i+2]=223+pulp-tone*.63;
          data[i+3]=255;
        }
      }
      t.putImageData(img,0,0);
      const fiberPaths=[new Path2D(),new Path2D(),new Path2D(),new Path2D()];
      for(let i=0;i<32000;i++){
        const x=random()*1080,y=random()*1440;
        const cx=x+random()*4,ex=x+random()*11-3,ey=y+random()*9-4;
        const thick=random()>=.5?1:0;
        const p=fiberPaths[(i%4?0:2)+thick];
        p.moveTo(x,y);p.quadraticCurveTo(cx,y-2,ex,ey);
      }
      const fiberSpecs=[['#907c5316',.44],['#907c5316',.72],['#ffffff60',.44],['#ffffff60',.72]];
      for(let b=0;b<4;b++){
        t.strokeStyle=fiberSpecs[b][0];t.lineWidth=fiberSpecs[b][1];t.stroke(fiberPaths[b]);
      }
      mountPaper=sheet;c.drawImage(sheet,0,0,w,h);
    }

    function generateMountedPosterCanvas() {
      const W = 1080;
      const H = 1440;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const palette = PALETTES[state.paletteIndex];
      paperGround(ctx,W,H);
      ctx.strokeStyle='#95744283';ctx.lineWidth=1.3;ctx.strokeRect(43,43,W-86,H-86);
      ctx.strokeStyle='#9e824347';ctx.lineWidth=3;ctx.strokeRect(57,57,W-114,H-114);
      const fanScale = state.shape === 'folding' ? 2.26 : 2.38;
      const fanCy = state.shape === 'folding' ? H * 0.59 : H * 0.55;
      drawRealisticFan(ctx, {
        cx: W * 0.50,
        cy: fanCy,
        scale: fanScale,
        shape: state.shape,
        textureCanvas: state.dyedTexture,
        isBlank: false
      });

      const calliFont = scriptFace;
      const serifFont = scriptFace;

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
      return `《${state.title}》 · ${shapeName}\n${paletteName===state.title?'落色于水':paletteName}，浮光入扇。`;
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
      goToStep(1);
      byId('new-pool').click();
    });

    document.querySelectorAll('[data-close-dialog]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.dataset.closeDialog);
        if (dlg) dlg.close();
      });
    });

    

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
 document.getElementById('share-dialog').addEventListener('close',()=>{const p=document.querySelector('.web-status');if(p)p.remove()});
const desk=document.querySelector('#ink-studio');
const byId=id=>document.getElementById(id);
const newFrame=()=>({x:0,y:0,zoom:100});
let displayCrop,frames={},current='folding',baseTexture=null;
function setRawSurface(texture){
  baseTexture=texture;frames={folding:newFrame(),round:newFrame(),mark:newFrame()};
}
function framed(kind,source=baseTexture,a=frames[kind]){
  const k=a.zoom/100;
  const buf=document.createElement('canvas');buf.width=baseTexture.width;buf.height=baseTexture.height;
  const w=buf.width,h=buf.height,fw=w/k,fh=h/k;
  buf.getContext('2d').drawImage(source,(w-fw)*(a.x+100)/200,(h-fh)*(a.y+100)/200,fw,fh,0,0,w,h);
  return buf;
}
function drawMark(ctx,tex,x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.save();ctx.fillStyle='#eadab7';ctx.shadowColor='#24200947';ctx.shadowBlur=10;ctx.shadowOffsetY=4;
  ctx.beginPath();ctx.roundRect(-43,-120,86,240,4);ctx.fill();ctx.restore();
  ctx.save();ctx.beginPath();ctx.roundRect(-42,-119,84,238,3);ctx.clip();
  ctx.drawImage(tex,tex.width*.315,0,tex.width*.37,tex.height,-42,-119,84,238);
  ctx.translate(-15,-94);ctx.rotate(.011);
  ctx.fillStyle='#f8efd7ed';ctx.fillRect(0,0,30,128);
  ctx.strokeStyle='#9771359a';ctx.lineWidth=.5;ctx.strokeRect(2,2,26,124);
  ctx.font='18px '+scriptFace;ctx.textAlign='center';ctx.fillStyle='#1e4038';
  [...(state.title||'浮光')].slice(0,6).forEach((v,i)=>ctx.fillText(v,15,21+i*19));
  ctx.restore();
  ctx.save();ctx.translate(0,-107);ctx.rotate(2.58);
  ctx.fillStyle='#d4ac6a';ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();
  silkKnot(ctx,0,0,.93);ctx.restore();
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
  byId('ink-apply').textContent=current==='mark'?'返回扇面':'用这把扇';
}
function createFolio(single){
  const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=1920;
  const c=sheet.getContext('2d');
  paperGround(c,1440,1920);
  c.strokeStyle='#a89770';c.lineWidth=2;c.strokeRect(47,47,1346,1826);c.strokeRect(58,58,1324,1804);
  c.fillStyle='#204236';c.font='bold 116px '+scriptFace;c.fillText(state.title||'水色留痕',126,248,965);
  drawSealOnContext(c,1196,150,104,state.sealText,state.sealMode);
  c.fillStyle='#776441';c.font='39px ' + scriptFace;c.fillText(single?'水拓漆扇　 /　 '+({folding:'折扇',round:'团扇',mark:'书签'})[current]:'水拓漆扇　 /　 一纹三作',129,330);
  c.beginPath();c.moveTo(129,388);c.lineTo(1311,388);c.stroke();
  if(single)inkItem(c,current,720,current==='round'?890:1030,current==='mark'?4.25:current==='round'?3.31:3.96);
  else{
   inkItem(c,'folding',592,730,2.92);
   inkItem(c,'round',544,1297,1.90);
   c.save();c.translate(1114,1265);c.rotate(.078);inkItem(c,'mark',0,0,2.92);c.restore()
  }
  const palette=PALETTES[state.paletteIndex];c.font='33px ' + scriptFace;c.fillStyle='#705a36';c.fillText(palette.name+'　·　'+(state.line1||'落色于水')+'　'+(state.line2||'浮光入扇'),125,1788,955);
  palette.colors.forEach((color,j)=>{c.fillStyle=color;c.beginPath();c.arc(1140+j*41,1776,17,0,Math.PI*2);c.fill()});
  return sheet;
}
function inkOpen(){
 if(!baseTexture)return;
 current=state.shape;displayInk();webOutput.open(desk);desk.scrollTop=0;
}
document.querySelectorAll('.ink-launch').forEach(btn=>btn.onclick=inkOpen);
desk.querySelector('.close-studio').onclick=()=>desk.close();
desk.querySelectorAll('[data-ink]').forEach(b=>b.onclick=()=>{current=b.dataset.ink;displayInk()});
desk.querySelectorAll('input').forEach(q=>q.oninput=()=>{
 const f=frames[current];f.zoom=Number(byId('ink-scale').value);f.x=Number(byId('ink-x').value);f.y=Number(byId('ink-y').value);displayInk();
});
byId('ink-reset').onclick=()=>{frames[current]=newFrame();displayInk()};
byId('ink-current').onclick=()=>{
 try{showToast(webOutput.save(createFolio(true),'水拓漆扇-'+({folding:'折扇',round:'团扇',mark:'书签'})[current]+'.png'))}
 catch(e){showToast(e&&e.message?e.message:'保存未完成，请重试')}
};
byId('ink-all').onclick=()=>{
 try{showToast(webOutput.save(createFolio(false),'一纹三作-'+state.title+'.png'))}
 catch(e){showToast(e&&e.message?e.message:'保存未完成，请重试')}
};
byId('ink-apply').onclick=()=>{
 if(current!=='mark'){
   state.shape=current;displayCrop={...frames[current]};state.dyedTexture=framed(current);
   byId('card-'+current).click();
   if(state.step===6)buildAndShowPoster();else renderShowcaseFan();
 }
 desk.close();
};
const undos=[],redos=[];
function waterSnapshot(){basinEngine.ensureInitialized();return {pattern,variation,material:basinEngine.material.slice(),title:state.title,line1:state.line1,line2:state.line2,seal:state.sealText,method:state.dipMethod,shape:state.shape,palette:state.paletteIndex,active:state.activeColor,data:basinEngine.pixels.slice(),colors:basinEngine.usedColors.slice(),count:basinEngine.dropCount}}
function cancelWet(){
 if(pointerState)putBack();
 drift=null;
 basinEngine.spin=basinEngine.flow=null;
 clearSeedQueue();fallingDrops.length=0;activeBlooms.length=0;stirAnimFrames=0;stirTrails.length=0;ripples.length=0;pointerState=null;
}
function setUndoButtons(){byId('water-undo').disabled=!undos.length;byId('water-redo').disabled=!redos.length}
function checkpoint(){
 settlePool();
 undos.push(waterSnapshot());if(undos.length>12)undos.shift();redos.length=0;setUndoButtons()
}
function returnWater(from,to){
 if(!from.length)return;
 settlePool();cancelWet();to.push(waterSnapshot());const item=from.pop();basinEngine.pixels.set(item.data);basinEngine.material.set(item.material);
 pattern=item.pattern;variation=item.variation;state.paletteIndex=item.palette;state.activeColor=item.active;
  state.title=item.title;state.line1=item.line1;state.line2=item.line2;state.sealText=item.seal;
  document.querySelector('[data-method="'+item.method+'"]').click();byId('card-'+item.shape).click();renderPaletteControls();basinEngine.usedColors=item.colors;basinEngine.dropCount=item.count;basinEngine.dirty=true;basinEngine.flush();setUndoButtons()
}
byId('water-undo').onclick=()=>returnWater(undos,redos);
byId('water-redo').onclick=()=>returnWater(redos,undos);
byId('btn-stir').addEventListener('click',checkpoint,true);
byId('btn-clear').addEventListener('click',()=>{checkpoint();cancelWet()},true);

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
  if(!old&&prior.length>=capacity)throw Error('已存满 '+capacity+' 份，可在记录中腾出位置。');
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
   s.querySelectorAll('button,input,a[download],[tabindex="0"],[data-pre-tab]').forEach(n=>{
    if(hide&&n.tabIndex>=0){n.dataset.preTab=String(n.tabIndex);n.tabIndex=-1}
    else if(!hide&&'preTab' in n.dataset){n.tabIndex=Number(n.dataset.preTab);delete n.dataset.preTab}
   });
 });
}
document.querySelectorAll('.stage').forEach(section=>new MutationObserver(synchronizeHidden).observe(section,{attributes:true,attributeFilter:['class']}));
synchronizeHidden();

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
   acts.append(control('接着点漆',()=>applyRecipe(row,false),'resume-water'),control('用这池择扇',()=>applyRecipe(row,true),'new-shape'));
   deliberateDelete(acts,()=>{try{recipeBook.remove(row);renderRecipes();recipeInfo.textContent='已删除本机留样。'}catch(e){recipeInfo.textContent=problem(e)}});
   list.append(item)
  })
 }catch(e){recipeInfo.textContent=problem(e)}
}
async function applyRecipe(row,shape){
 try{
  basinEngine.ensureInitialized();
  initialBasinReady=true;
  if(cancelBasinIdle){cancelBasinIdle();cancelBasinIdle=null;}
  const pic=await loadImageFrom(row.surface);
  const z=basinEngine.size;
  if(!(row.layers?[144,z]:[240,z]).includes(pic.width)||pic.height!==pic.width)throw Error('水纹尺寸不匹配，当前水面未改动。');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=z;const c=canvas.getContext('2d');c.drawImage(pic,0,0,z,z);
  const material=new Uint8Array(z*z);
  if(row.layers){
    if(!/^data:image\/png;base64,/.test(row.layers))throw Error('材质记录不完整');
    const layers=await loadImageFrom(row.layers);
    if(layers.width!==z||layers.height!==z*2)throw Error('材质尺寸不匹配');
    c.drawImage(layers,0,-z);
    const bytes=c.getImageData(0,0,z,z).data;
    for(let i=0;i<material.length;i++)material[i]=bytes[i*4]&3;
    c.drawImage(layers,0,0);
  }
  const paint=new Uint32Array(c.getImageData(0,0,z,z).data.buffer);checkpoint();cancelWet();
  basinEngine.material.set(material);
  basinEngine.pixels.set(paint);basinEngine.usedColors=row.colors.slice();basinEngine.dropCount=row.drops;basinEngine.render();
  pattern=Number.isInteger(row.pattern)&&folios[row.pattern]?row.pattern:Math.max(0,row.palette-basicCount);
  variation=Number.isSafeInteger(row.variation)&&row.variation>=0?row.variation:0;
  state.paletteIndex=row.palette;state.activeColor=row.active;state.title=PALETTES[row.palette].name;
  [state.line1,state.line2]=PALETTES[row.palette].couplet;renderPaletteControls();basinHint.classList.add('is-hidden');
  recipeDialog.close();if(shape)goToStep(2);else showToast('水面已恢复，可以继续点漆。')
 }catch(e){recipeInfo.textContent=problem(e)}
}
function openRecipes(){
 basinEngine.ensureInitialized();
 settlePool();
 byId('water-name').value=PALETTES[state.paletteIndex].name;
 recipeInfo.textContent='';byId('water-preview').src=basinCanvas.toDataURL('image/png');
 renderRecipes();webOutput.open(recipeDialog);recipeDialog.scrollTop=0;
}
byId('water-open').onclick=openRecipes;
byId('water-book').querySelector('.close-studio').onclick=()=>recipeDialog.close();
byId('water-save').onclick=()=>{
 try{
  basinEngine.ensureInitialized();
  if(!basinEngine.dropCount)throw Error('水面还是空的。');
  const name=byId('water-name').value.trim()||PALETTES[state.paletteIndex].name;
  const thumb=document.createElement('canvas');
  thumb.width=thumb.height=144;
  thumb.getContext('2d').drawImage(basinCanvas,0,0,144,144);
  const surface=thumb.toDataURL('image/png');
  // Pack finish in opaque RGB, never in premultiplied alpha.
  const store=document.createElement('canvas'),n=basinEngine.size;
  store.width=n;store.height=n*2;
  const ctx=store.getContext('2d'),data=ctx.createImageData(n,n*2),bits=new Uint32Array(data.data.buffer);
  bits.set(basinEngine.pixels);
  for(let i=0;i<n*n;i++)bits[n*n+i]=0xff000000|basinEngine.material[i];
  ctx.putImageData(data,0,0);
  const layers=store.toDataURL();
  recipeBook.save({title:name,pattern,variation,palette:state.paletteIndex,active:state.activeColor,surface,layers,drops:basinEngine.dropCount,colors:basinEngine.usedColors.slice()});
  byId('water-preview').src=surface;renderRecipes();recipeInfo.textContent='已留在这台设备。可从「我的水纹」接着点漆。';
 }catch(e){recipeInfo.textContent=problem(e)}
};
byId('collect-fan').onclick=()=>{
 try{showToast(saveToFanBox()?'已收进扇匣，保留最近 8 枚成品缩略图。':'扇匣没有写入，请先下载作品。')}catch(e){showToast(problem(e))}
};

byId('golden-water').onclick=()=>{
 basinEngine.ensureInitialized();
 settlePool();
 if(!basinEngine.dropCount){showToast('有漆色后就能描金。');return}
 cancelWet();
 const field=basinEngine.pixels.slice(),n=basinEngine.size;
 // Trace one side of a pigment boundary, keeping the colour fields intact.
 const gold=basinEngine.packRGBA(221,178,88);
 let count=0;
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const i=y*n+x,p=field[i];
   if(basinEngine.material[i]===1)continue;
   const q=field[i+1],r=field[i+n];
   let edge=0;
   for(const channel of [0,8,16]){
     const c=p>>>channel&255;
     edge+=Math.abs(c-(q>>>channel&255))+Math.abs(c-(r>>>channel&255));
   }
   if(edge<108||Math.sin(x*.064+y*.035+Math.sin(y*.073))<-.72)continue;
   if(!count)checkpoint();
   basinEngine.material[i]=1;
   basinEngine.pixels[i]=gold;
   count++;
 }
 if(!count){showToast('这片水面还没有新的色纹');return}
 basinEngine.render();basinHint.classList.add('is-hidden');showToast('金线已入纹');
};


const basicCount=PALETTES.length;
const folios=[
 ['月落潮生','两重潮蓝，浪尖浮着月白。','275168 3f8c99 f5e4b6 0d344b','潮声到枕','月色过桥','潮','diagonal','folding','铺潮蓝','映月','勾浪尖'],
 ['柿染晚秋','柿红深浅相间，一抹绿藏在果间。','9a3621 e97437 f9c563 334d35','霜浓柿熟','灯暖归家','秋','rotate','round','落柿红','添枝叶','轻转'],
 ['青花细雨','瓷白底上，青花散成一场细雨。','f2ebd3 164c7a 92bbca 2b8296','烟雨入瓷','青山见白','青','zigzag','folding','铺瓷白','添青点','横梳'],
 ['金桂夜航','靛蓝水面，一弯碎金拖着灯影。','172638 375572 d5a04b f8d17d','一舟碎月','满袖桂香','夜','vertical','round','靛蓝夜','散碎金','推灯影'],
 ['春涧桃雪','浅绿的涧水里，桃花半开。','86ad9a eeb0af a4405c fff1ce','涧里桃花','枝头春雪','春','vertical','round','铺春涧','点桃花','拢花瓣'],
 ['山茶红笺','墨绿衬着胭红，花心一点牙白。','164237 a52a39 ea7560 f1cd91','红笺未寄','山茶先开','笺','rotate','round','压墨绿','开红花','勾花蕊'],
 ['风过麦田','麦穗斜向一边，田垄里有风。','897335 c99e43 f6d88b 3a655a','麦浪千叠','一径秋风','风','diagonal','folding','铺田垄','缀麦粒','顺风推'],
 ['松烟鹤影','松烟与灰白相间，羽尖一点朱砂。','21292d 99a6a0 f0e7d2 b4412b','松烟入墨','鹤影横江','鹤','zigzag','folding','铺松烟','梳羽纹','落朱砂']
].map(([name,poetic,swatches,a,b,seal,dip,shape,...steps],i)=>({id:'view-'+i,name,poetic,colors:swatches.split(' ').map(c=>'#'+c),couplet:[a,b],seal,dip,shape,steps}));
PALETTES.push(...folios);
const library=byId('lacquer-folio');
let folioPreview=null;
function getFolioPreview(){
 if(!folioPreview){
  folioPreview=new LacquerBasinEngine(byId('folio-sample'),basinEngine.size);
 }
 return folioPreview;
}
let currentFolio=0,phase=2;
let variation=0,pattern=0;
function applyLayers(e,index,limit,palette=folios[index].colors){
  e.ensureInitialized();
  // Four compositions: open space, full field, streaming bands and clustered motifs.
  // Sample the narrow gold veins at four subpixel centres, once at creation.
  const scale=index===3&&limit===2?2:1;
  const size=e.size,n=size*scale,mode=variation%4;
  const colors=palette.map(hex=>e.packRGBA(...e.hexToRGB(hex)));
  const angle=[-.09,.27,-.44,.12][mode]+.16*Math.sin(variation*2.11);
  const cs=Math.cos(angle),sn=Math.sin(angle),seed=variation*1.77+index;
  const zoom=[1.22,.76,.92,1.14][mode];
  const sx=[.16,.03,0,-.14][mode],sy=[-.15,0,.04,.06][mode];
  const sin=Math.sin,cos=Math.cos,abs=Math.abs;
  e.clearWater();
  const samples=scale===1?e.pixels:new Uint32Array(n*n);
  const metals=scale===1?e.material:new Uint8Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const delta=scale===2?-.5:0;
    const a=(i+delta)/n-.5+sx,b=(j+delta)/n-.5+sy;
    let x=(a*cs-b*sn)*zoom,y=(b*cs+a*sn)*zoom;
    // Fold a narrow band of coordinates back across the local flow, like a comb.
    const fold=x*.68+y*.73+.066*sin(x*8+seed)+.025*sin(16*y+seed);
    const curl=index===3
      ? .011*sin(68*fold+2*sin(11*x+seed))+.0013*sin(132*fold)
      : .017*sin(85*fold+3*sin(13*x+seed))+.005*sin(193*fold);
    x+=curl*.76;
    y-=curl*.49;
    const warp=sin(8*y+seed+sin(7*x))*.034+sin(18*x-16*y+seed)*.012;
    const wave=y+warp+.067*sin(x*6+seed)+.014*sin(x*21+seed+sin(y*12));
    x+=.052*sin(7*wave+seed)+.009*sin(20*wave+8*x);
    y+=warp+(mode===2?.075*sin(x*9):0);
    const fine=sin(23*x+sin(y*16)+seed)*.004+sin(60*x+seed)*.0016;
    // Keep flakes fixed across preview steps without a repeating row pattern.
    let hash=Math.imul(Math.floor(i/scale)+Math.floor(j/scale)*size,0x9e3779b1);
    hash=Math.imul(hash^(hash>>>16),0x85ebca6b);
    const grain=(hash>>>24)/255;
    const k=j*n+i;
    let col=0,m=0;
    if(index===0){
      const tide=wave+fine+.055*sin(12*wave+4*x);
      if(tide>-.14)col=sin(tide*38)>-.15?1:3;
      if(limit&&Math.hypot(a-.15,b+.18)<.088)col=2;
      if(limit===2&&tide>-.12&&sin(tide*102+sin(x*13))>.94){col=2;m=3}
    }else if(index===1||index===4||index===5){
      const peach=index===4,camellia=index===5;
      if(peach&&sin(wave*26)>.54)col=3;
      if(camellia&&!limit){e.pixels[k]=colors[0];continue}
      if(!peach&&limit&&abs(wave+.04+sin(8*x)*.08)<.026)col=camellia?2:3;
      const count=mode===1?9:mode===3?5:3;
      for(let h=0;h<count;h++){
        const theta=h*2.39+seed*.27,dist=h===0?0:(mode===3?.13:.24)*Math.sqrt(h);
        const dx=x-cos(theta)*dist,dy=y-sin(theta)*dist;
        const f=Math.atan2(dy,dx)+h,rad=Math.sqrt(dx*dx+dy*dy);
        const size=(camellia?.238:peach?.14:.175)*(h?.74:1);
        const d=rad/size+fine*4;
        if(peach&&!limit)continue;
        if(d>1+.14*cos(f*(peach?5:camellia?7:3)+d*2))continue;
        if(peach||camellia){
          col=sin(14*d+cos(f*5+d*4)*1.8)>(peach?.65:.36)?2:1;
          if(limit===2&&d<.24+.05*cos(f*13)){col=3;m=1}
        }else{
          col=d>.78?0:dx+dy<-.075?2:1;
          if(limit&&dy<-.065&&d<.71+.18*cos(5*f))col=3;
        }
        break;
      }
    }else if(index===2){
      const rain=x+y*.23+.042*sin(6*y+seed)+fine;
      const t=rain*13,dist=t-Math.round(t);
      const v=y*3+sin(Math.round(t)*31+seed);
      if(limit&&dist*dist*7+(v-Math.round(v))**2<.18)col=abs(dist)<.065?1:2;
      if(limit===2&&abs(sin(118*rain+v))<.095&&sin(v*3)>.12)col=3;
    }else if(index===3){
      const stream=wave+.58*x+.05*sin(9*x+seed)+fine;
      const d=abs(stream);
      col=sin(24*stream+sin(14*x))>.19?1:0;
      if(limit&&d<.17&&grain>.67+d*1.9){col=2;m=1}
      if(limit===2&&(abs(sin(65*stream+2*sin(x*8)))<.115&&d<.13||d<.006)){col=3;m=1}
    }else if(index===6){
      const furrow=wave+.25*x+fine;
      col=sin(32*furrow)>.2?1:0;
      if(limit&&sin(73*furrow+sin(x*30))>.48)col=2;
      if(limit===2&&cos(46*furrow+sin(x*8)*2)>.87)col=3;
    }else{
      const ridge=wave-.28*x+abs(x+.1)*.3+fine;
      col=ridge<0?2:sin(ridge*20)>-.23?1:0;
      if(limit&&ridge>-.085&&sin(89*ridge+sin(x*11))>.84){col=2;m=2}
      if(limit===2&&Math.hypot(x-.19,y+.19)<.038)col=3;
    }
    if(mode===0&&wave<-.28&&index!==7&&index!==0)col=m=0;
    if(limit===2){
      // Thin neighbouring ribbons use the same palette as the main masses.
      const slope=[.04,-.34,.12,.58,-.22,.32,.25,-.28][index];
      const strand=index===2?x+.23*y+fine:wave+slope*x+fine;
      const thread=strand*17+sin(13*strand+seed)+.14*sin(14*x+seed);
      const width=abs(thread-Math.round(thread));
      const taper=sin(9*x+seed+sin(22*strand))*.5+.5;
      if(!m&&width<.052*taper){
        const accent=[2,2,1,3,3,3,2,2][index];
        col=col===accent?1:accent;
        if(index===3||index===5)m=1;
        if(index===7)m=2;
      }
      if(!m&&width>.092&&width<.115&&taper>.48)col=col===1?0:1;
    }
    samples[k]=colors[col];metals[k]=m;
  }
  if(scale===2){
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=2*(y*n+x),dst=y*size+x;
      const a=samples[i],b=samples[i+1],c=samples[i+n],d=samples[i+n+1];
      const channel=shift=>((a>>>shift&255)+(b>>>shift&255)+(c>>>shift&255)+(d>>>shift&255)+2)>>2;
      e.pixels[dst]=e.packRGBA(channel(0),channel(8),channel(16));
      e.material[dst]=metals[i]+metals[i+1]+metals[i+n]+metals[i+n+1]>=2?1:0;
    }
  }
  e.dropCount=1;e.usedColors=palette.slice();
  if(limit===2){
    for(let h=0;h<5;h++){
      const x=size*(.15+h*.17),y=size*(.48+.24*sin(seed+h*1.84));
      const tilt=[0,-.71,1.32,-.62,.35,1.14,-.26,.73][index]+angle;
      if(index===0&&y<n*.44)continue;
      e.swirlStroke(x,y,x+size*.12*cos(tilt),y+size*.12*sin(tilt),.16,true);
    }
    if([1,4,5].includes(index))e.vortexStir(index===5?1.52:.69,true);
    // Several fine pulls, driven by the existing inverse coordinate map.
    for(let j=0;j<10;j++){
      const x=size*(.14+.72*(j%5)/4),y=size*(.24+.5*(j%2)+.13*noise(j,19+variation));
      const a=angle+seed*.3+j*.56;
      e.swirlStroke(x,y,x+size*.09*cos(a),y+size*.09*sin(a),.11,true);
    }
  }
  e.render();
}
byId('new-pool').onclick=()=>{
  checkpoint();cancelWet();changeVariation();
  applyLayers(basinEngine,pattern,2,PALETTES[state.paletteIndex].colors);
  basinHint.classList.add('is-hidden');
  spawnRipple(basinEngine.size/2,basinEngine.size/2,145);
};
byId('next-view').onclick=()=>{changeVariation();renderFolio()};
function changeVariation(){
  variation++;
}
function renderFolio(){
 const f=folios[currentFolio];
 byId('folio-edition').textContent='第 '+(currentFolio+1)+' 景 · '+DIP_METHODS[f.dip].label+'入水 · '+['疏','满','流','聚'][variation%4];
 byId('folio-name').textContent=f.name;
 byId('folio-tip').textContent=f.poetic;
 byId('folio-poem').textContent=f.couplet.join('，')+'。　印「'+f.seal+'」';
 const acts=byId('folio-steps');acts.replaceChildren();
 f.steps.forEach((s,i)=>{
  const b=control((i+1)+' '+s,()=>{phase=i;renderFolio()});
  b.dataset.phase=i;b.setAttribute('aria-pressed',String(i===phase));acts.append(b)
 });
 byId('folio-index').querySelectorAll('button').forEach((e,i)=>e.setAttribute('aria-pressed',String(i===currentFolio)));
 applyLayers(getFolioPreview(),currentFolio,phase)
}
function openFolio(){
 byId('palette-details').open=false;
 [...colorsPanel.children].forEach((button,j)=>button.setAttribute('aria-pressed',String(state.paletteIndex===j)));
 currentFolio=pattern;phase=2;byId('folio-labels').checked=false;renderFolio();webOutput.open(library);library.scrollTop=0
}
folios.forEach((f,i)=>{
 const b=control('',()=>{currentFolio=i;phase=2;renderFolio();library.scrollTop=0});
 b.dataset.folio=i;b.append(element('b',f.name));
 const colors=element('span','','chips');
 f.colors.forEach(hex=>{const swatch=document.createElement('i');swatch.style.backgroundColor=hex;colors.append(swatch)});
 b.append(colors);byId('folio-index').append(b)
});
function acceptFolio(chooseShape){
 basinEngine.ensureInitialized();
 initialBasinReady=true;
 if(cancelBasinIdle){cancelBasinIdle();cancelBasinIdle=null;}
 const preview=getFolioPreview();
 const wasDefault=!state.title||state.title===PALETTES[state.paletteIndex].name;
 const f=folios[currentFolio];
 checkpoint();cancelWet();
 basinEngine.material.set(preview.material);basinEngine.pixels.set(preview.pixels);basinEngine.dropCount=preview.dropCount;basinEngine.usedColors=preview.usedColors.slice();
 pattern=currentFolio;state.paletteIndex=basicCount+currentFolio;state.activeColor=f.colors[2];
 if(wasDefault)state.title=f.name;
 if(byId('folio-labels').checked){
   state.title=f.name;[state.line1,state.line2]=f.couplet;state.sealText=f.seal;
 }
 renderPaletteControls();basinEngine.render();basinHint.classList.add('is-hidden');
 document.querySelector('[data-method="'+f.dip+'"]').click();byId('card-'+f.shape).click();
 library.close();spawnRipple(basinEngine.size/2,basinEngine.size/2,105);
 if(chooseShape)goToStep(2);else showToast('「'+f.name+'」 · 第 '+(phase+1)+' 步')
}
byId('open-folio').onclick=openFolio;
byId('folio-edit').onclick=()=>acceptFolio(false);
byId('folio-apply').onclick=()=>acceptFolio(true);
library.querySelector('.close-studio').onclick=()=>library.close();


// A single drawer keeps the pool visible between tool selections.
const drawer=byId('workbench'),body=byId('bench-content');
function panel(title){
  drawer.classList.remove('preview-mode');
  byId('bench-title').textContent=title;
  body.replaceChildren();
  if(!drawer.open)webOutput.open(drawer);
  drawer.scrollTop=0;
}
byId('bench-close').onclick=()=>drawer.close();
function launch(id){drawer.close();byId(id).click()}
function choices(names,selected,apply,cols=names.length){
  const group=element('div','','choices');
  group.style.setProperty('--cols',cols);
  names.forEach((name,i)=>{
    const b=control(name,()=>{
      for(const child of group.children)child.setAttribute('aria-pressed',String(b===child));
      apply(i);
    });
    if(selected!==null)b.setAttribute('aria-pressed',String(i===selected));
    group.append(b);
  });
  body.append(group);
  return [...group.children];
}
function updateBench(){
  restTools();
  byId('ink-btn').lastChild.textContent=finish?finishes[finish]:'漆料';
  byId('tool-btn').lastChild.textContent=toolNames[tool]+' · 工具';
  byId('ink-btn').title=finishes[finish]+' · '+dropModes[dropMode];
  byId('tool-btn').title=toolNames[tool];
}
byId('ink-btn').onclick=()=>{
  panel('漆料');
  const swatches=choices(finishes,finish,i=>{finish=i;updateBench()});
  const light=['#ffffff45','#f6c654ee','#dce8faff','#bff4efdd'];
  swatches.forEach((btn,i)=>{
    const orb=element('i','');
    orb.style.background='radial-gradient(circle at 30% 23%,#fff9,transparent 30%),linear-gradient(128deg,transparent 16%,'+light[i]+' 42%,transparent 72%),'+state.activeColor;
    btn.prepend(orb);
  });
  choices(['小滴','中滴','大滴'],[60,100,145].indexOf(amount),i=>{amount=[60,100,145][i];updateBench()});
  const desc=element('p','');
  const select=i=>{
    dropMode=i;desc.textContent=['沿原有漆纹铺展','圆润铺开，推开邻色','小滴落色，留住细纹'][i];
    updateBench();
  };
  choices(dropModes,dropMode,select);select(dropMode);body.append(desc);

};
const paths=[
  'M6 26L22 4Q25 1 28 5L11 28Z',
  'M4 28L24 4L28 6Z M7 28H17',
  'M3 7H29V12H3ZM5 12V25M10 12V25M16 12V25M22 12V25M27 12V25',
  'M28 16a12 12 0 1 1-12-12c12 0 12 19 1 19s-8-13-1-13 6 8 1 7',
  'M8 12a3 3 0 1 0 .1 0M22 5a2 2 0 1 0 .1 0M17 18a4 4 0 1 0 .1 0M27 15a1 1 0 1 0 .1 0M6 24a1 1 0 1 0 .1 0',
  'M3 24Q9 12 15 22T29 18M18 4L20 10L26 12L20 14L18 20L16 14L10 12L16 10Z',
  'M16 15C2 -4 30 -4 16 15C34 1 34 29 17 17C31 34 1 34 15 17C-2 30 -2 2 16 15Z'
];
byId('tool-btn').onclick=()=>{
  panel('器具');
  const info=element('p','');
  function pick(i){
    tool=i;updateBench();
    info.textContent=['轻点落漆，拖动推色','细划勾花，轻点落漆','五齿平梳，轻点落漆','轻点卷起漆纹，拖动连续回旋','轻点散落漆星，划过留下一串碎点','沿途点金，贴近色纹时勾边','点按开花，拖动确定花瓣朝向'][tool];
  }
  choices(toolNames,tool,pick,4).forEach((b,i)=>{
    b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+paths[i]+'"/></svg>');
  });
  pick(tool);body.append(info);
  choices(['细','中','粗'],[65,100,140].indexOf(brushWidth),i=>{brushWidth=[65,100,140][i];power=[78,100,125][i]});
  choices(['整池旋漆','整池描金'],null,i=>launch(i?'golden-water':'btn-stir'));
};
function historyView(){
  settlePool();
  panel('水纹回望');
  if(!undos.length){body.append(element('p','点漆或推纹后，上一池会留在这里。'));return}
  const rows=undos.slice().reverse();
  const items=choices(rows.map((_,i)=>i?'前 '+(i+1)+' 步':'上一步'),null,i=>{
    const snapshot=rows[i];checkpoint();
    returnWater([snapshot],[]);
    drawer.close();
  },3);
  const tmp=element('canvas','');tmp.width=tmp.height=basinEngine.size;
  const ctx=tmp.getContext('2d'),img=ctx.createImageData(tmp.width,tmp.height);
  rows.forEach((row,i)=>{
    illuminate(new Uint32Array(img.data.buffer),row.data,row.material,tmp.width);
    ctx.putImageData(img,0,0);
    const c=element('canvas','');c.width=c.height=112;
    c.getContext('2d').drawImage(tmp,0,0,112,112);items[i].prepend(c);
  });
}
function hold(id,action){
  const el=typeof id==='string'?byId(id):id;
  let timer,fired;
  el.onpointerdown=()=>{fired=false;timer=setTimeout(()=>{fired=true;action()},550)};
  el.onpointercancel=el.onpointerup=el.onpointerleave=()=>clearTimeout(timer);
  el.addEventListener('click',e=>{if(fired&&e.detail){e.stopImmediatePropagation();fired=false}},true);
  el.oncontextmenu=e=>e.preventDefault();
}
hold('water-undo',historyView);
byId('extra').onclick=()=>{
  panel('更多');
  const buttons=choices(['水纹回望','留存水纹','我的扇匣','清空水面'],null,i=>{
    if(i===0)historyView();else launch(['','water-open','btn-fanbox','btn-clear'][i]);
  },2);
  buttons[3].classList.add('danger');
  if(location.pathname.includes('/apps/fan/')){
    const back=element('a','回到化自在作品集','back-to-works');
    back.href='../../#works';body.append(back);
  }
};
byId('quiet').onclick=()=>{
  const on=byId('stage-1').classList.toggle('quiet');
  byId('quiet').textContent=on?'退出':'⛶';
  byId('quiet').setAttribute('aria-label',on?'退出沉浸':'沉浸模式');
};
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&state.step===1&&byId('stage-1').classList.contains('quiet'))byId('quiet').click()
});
byId('library-btn').onclick=()=>byId('open-folio').click();
const colorsPanel=byId('palette-grid');
PALETTES.slice(0,basicCount).forEach((palette,index)=>{
  const button=control(palette.name,()=>{
    checkpoint();cancelWet();
    const keepTitle=state.title!==PALETTES[state.paletteIndex].name;
    state.paletteIndex=index;state.activeColor=palette.colors[0];
    if(!keepTitle)state.title=palette.name;
    renderPaletteControls();library.close();
  });
  const chips=element('span','','chips');
  for(const color of palette.colors){
    const ink=element('i','');ink.style.background=color;chips.append(ink);
  }
  button.prepend(chips);colorsPanel.append(button);
});
byId('folio-stored').onclick=()=>{library.close();openRecipes()};
for(const [id,label] of [['btn-to-step3','拓纹'],['btn-to-step6','装裱']]){
  byId(id).textContent=label+' →';byId(id).setAttribute('aria-label',label);
}
byId('trial').onclick=()=>{
  panel('试染');
  drawer.classList.add('preview-mode');
  const methods=Object.keys(DIP_METHODS).filter(k=>k!=='free');
  const items=choices(methods.map(k=>DIP_METHODS[k].label),methods.indexOf(state.dipMethod),i=>{
    document.querySelector('[data-method='+methods[i]+']').click();
    drawer.close();
  },2);
  const size=192;
  const views=items.map(b=>{
    const canvas=element('canvas','');canvas.width=canvas.height=154;b.prepend(canvas);return canvas;
  });
  function preview(){
    methods.forEach((method,i)=>{
      const texture=element('canvas','');texture.width=texture.height=size;
      const c=texture.getContext('2d'),img=c.createImageData(size,size);
      const sample={method,size,pixels:new Uint32Array(img.data.buffer)};
      for(let step=1;step<=Math.floor(depth*64);step++)contact(step/64,false,sample);
      c.putImageData(img,0,0);
      const ctx=views[i].getContext('2d');
      ctx.clearRect(0,0,154,154);
      drawRealisticFan(ctx,{cx:77,cy:state.shape==='round'?68:70,scale:.45,shape:state.shape,textureCanvas:texture});
    });
  }
  const stops=dipStops();
  choices(['浅染','半扇','满染'],stops.indexOf(depth),i=>{
    depth=stops[i];resetTransfer();preview();
  });
  preview();
};
// Static paper, elm grain and distant washes share the light from the upper left.
function paintDesk(){
  const paper=byId('tabletop'),c=paper.getContext('2d');
  const w=paper.width,h=paper.height;
  let seed=427;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const light=c.createLinearGradient(0,0,w,h);
  light.addColorStop(0,'#cbb38d');light.addColorStop(.35,'#f6e5bc');light.addColorStop(1,'#bf9a6f');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  const grainStyles=['#fffeeb13','#71422110'];
  const grainWidths=[.85,1.8,2.75];
  const grainPaths=Array.from({length:6},()=>new Path2D());
  for(let i=0;i<1650;i++){
    const y=rand()*h;
    const width=rand();
    const p=grainPaths[(i%3?3:0)+(width<.33?0:width<.66?1:2)];
    const dyKnot=y-1490;
    const hasKnot=Math.abs(dyKnot)<460;
    const knotY2=dyKnot*dyKnot;
    const y018=y*.018,y01=y*.01;
    let first=true;
    for(let x=-20;x<=w+25;x+=32){
      let dy=11*Math.sin(y018+x*.006)+3*Math.sin(x*.021+y01);
      if(hasKnot)dy+=26*Math.exp(-((x-380)**2+knotY2)/25000);
      const py=y+dy+rand()*1.5;
      if(first){p.moveTo(x,py);first=false;}else p.lineTo(x,py);
    }
  }
  for(let b=0;b<6;b++){
    c.strokeStyle=grainStyles[b<3?0:1];
    c.lineWidth=grainWidths[b%3];
    c.stroke(grainPaths[b]);
  }
  c.save();c.translate(w*.5,h*.43);c.rotate(-.052);c.translate(-w*.5,-h*.43);
  c.shadowColor='#623f2540';c.shadowBlur=16;c.shadowOffsetY=6;
  c.fillStyle='#f2ebd8';c.fillRect(-90,-100,w+170,h*.91);
  c.shadowColor='transparent';
  for(let k=0;k<6;k++){
    c.beginPath();c.moveTo(-100,-100);
    for(let x=-100;x<w+120;x+=4){
      const y=220-26*k+60*Math.sin(x*.006+k*.48)+28*Math.sin(x*.022+k)+9*Math.sin(x*.078+k)+12*rand();
      c.lineTo(x,y);
    }
    c.lineTo(w+120,-100);c.fillStyle='rgba(70,104,94,.045)';c.fill();
  }
  const maxY=h*.81,gh=Math.ceil(maxY)+2;
  const grainCanvas=document.createElement('canvas');
  grainCanvas.width=w;grainCanvas.height=gh;
  const gc=grainCanvas.getContext('2d');
  const grainImg=gc.createImageData(w,gh);
  const gdata=grainImg.data;
  for(let i=0;i<43000;i++){
    const x0=rand()*w|0,y0=rand()*maxY|0;
    const rw=rand()*4+.5,rh=rand()*2;
    const dark=i%3!==0;
    const sr=dark?126:255,sg=dark?103:255,sb=dark?49:255,baseA=dark?23:67;
    const cols=Math.min(w-x0,Math.max(1,Math.round(rw)));
    if(cols<=0||y0>=gh)continue;
    const rows=rh>1?2:1;
    for(let dy=0;dy<rows;dy++){
      const py=y0+dy;
      if(py>=gh)break;
      const cov=dy===0?(rh<1?rh:1):(rh-1);
      const sa=Math.round(baseA*cov);
      if(sa<=0)continue;
      let idx=(py*w+x0)*4;
      for(let dx=0;dx<cols;dx++,idx+=4){
        const da=gdata[idx+3];
        if(da===0){
          gdata[idx]=sr;gdata[idx+1]=sg;gdata[idx+2]=sb;gdata[idx+3]=sa;
        }else{
          const a=sa/255,inv=1-a,daF=da/255,outA=a+daF*inv;
          gdata[idx]=(sr*a+gdata[idx]*daF*inv)/outA;
          gdata[idx+1]=(sg*a+gdata[idx+1]*daF*inv)/outA;
          gdata[idx+2]=(sb*a+gdata[idx+2]*daF*inv)/outA;
          gdata[idx+3]=outA*255;
        }
      }
    }
  }
  gc.putImageData(grainImg,0,0);
  c.drawImage(grainCanvas,0,0);
  c.restore();
  const sun=c.createLinearGradient(0,0,w,h*.54);
  for(const [t,col] of [[0,'#42574533'],[.36,'#fffdee42'],[.78,'#fff2ca29'],[1,'#70553413']])sun.addColorStop(t,col);
  c.fillStyle=sun;c.fillRect(0,0,w,h);
}

// The active implement and its resting counterpart use the same local tip.
function paintImplement(canvas,kind,wet=false){
  const c=canvas.getContext('2d');
  c.setTransform(canvas.width/76,0,0,canvas.height/178,0,0);
  c.clearRect(0,0,76,178);
  const bamboo=(x,y,w,h,r=2)=>{
    const g=c.createLinearGradient(x,0,x+w,0);
    ['#633819','#c98c41','#f1cc7a','#bd8138','#794524'].forEach((col,i)=>g.addColorStop(i/4,col));
    c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const ink=kind===5?'#d5a343':state.activeColor;
  if(kind===2){
    bamboo(33,9,10,121,5);
    for(let i=-2;i<=2;i++){
      const x=36+i*15;
      bamboo(x,121,4,48);
      if(wet){c.fillStyle=ink;c.fillRect(x,162,4,7)}
    }
    c.fillStyle='#8f5825';c.beginPath();c.roundRect(3,111,70,19,5);c.fill();
    for(const y of [114,126]){c.fillStyle='#ebbf73';c.fillRect(5,y,66,1)}
  }else{
    const thick=kind===1?6:kind===0?12:10;
    bamboo(38-thick/2,6,thick,139,thick/2);
    for(const y of [16,19,104,110,135,137,139]){
      c.fillStyle=y<100?'#502d1c':'#724722';c.fillRect(38-thick/2,y,thick,2)
    }
    c.fillStyle=kind===1?'#977344':'#453120';
    c.beginPath();c.moveTo(38-thick/2,141);c.quadraticCurveTo(38-thick,158,38,169);
    c.quadraticCurveTo(38+thick,157,38+thick/2,141);c.fill();
    c.save();c.clip();c.fillStyle=ink;c.fillRect(12,wet?148:157,52,23);c.restore();
    if(wet){c.fillStyle=ink;c.beginPath();c.arc(38,168,2.6,0,Math.PI*2);c.fill()}
    if(kind===3||kind===6){
      c.strokeStyle=ink;c.lineWidth=1.7;c.beginPath();
      for(let t=0;t<Math.PI*2;t+=.04){
        const r=kind===3?2+t*1.9:9+4*Math.cos(5*t);
        c.lineTo(38+r*Math.cos(t),164+r*Math.sin(t));
      }
      c.stroke();
    }
    if(kind===4)for(let i=0;i<8;i++){
      c.beginPath();c.arc(24+i*4,161+9*Math.sin(i*9),1+i%3*.55,0,Math.PI*2);c.fill();
    }
  }
  c.fillStyle='#1d403a';c.fillRect(33,27,10,9);
  c.fillStyle='#e0b355';c.fillRect(33,30,10,1);
}
const held=byId('held'),rack=[],work=byId('stage-1');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function setAct(name){byId('act').textContent=name}
function restTools(){
  for(const [i,b] of rack.entries()){
    b.setAttribute('aria-pressed',String(tool===i));
    paintImplement(b.firstChild,i,true);
  }
}
function toolAt(pt,first=false){
  const rect=basinWell.getBoundingClientRect(),root=work.getBoundingClientRect();
  const x=rect.left-root.left+pt.x*rect.width/basinEngine.size;
  const y=rect.top-root.top+pt.y*rect.height/basinEngine.size;
  const scale=tool===2?rect.width/basinEngine.size*19/15*brushWidth/100:1;
  let angle=tool===2?(pointerState?.direction??Math.PI/2)-Math.PI/2:.52;
  if(tool===2&&Math.cos(angle)<0)angle+=Math.PI;
  if(tool!==2&&x>root.width*.68)angle=-angle;
  held.style.transform='translate('+(x-38)+'px,'+(y-169)+'px) rotate('+angle+'rad) scale('+scale+',1)';
  if(!first)held.getAnimations().forEach(a=>a.cancel());
  if(first){
    held.getAnimations().forEach(a=>a.cancel());
    setAct('理纹');work.classList.add('working');
    paintImplement(held,tool,true);
    rack[tool]?.classList.add('away');
    held.style.opacity='1';
    if(!motion.matches){
      const source=(rack[tool]||byId('tool-btn')).getBoundingClientRect();
      const start='translate('+(source.left-root.left+source.width/2-38)+'px,'+(source.bottom-root.top-169)+'px) rotate(.2rad) scale(.56)';
      if(source.width)held.animate([{transform:start,opacity:.65},{transform:held.style.transform,opacity:1}],{duration:145,easing:'ease-out'});
    }
  }
}
function putBack(){
  held.getAnimations().forEach(a=>a.cancel());
  const b=rack[tool]||byId('tool-btn');
  const root=work.getBoundingClientRect(),r=b.getBoundingClientRect();
  const end='translate('+(r.left-root.left+r.width/2-38)+'px,'+(r.bottom-root.top-169)+'px) rotate(.2rad) scale(.56)';
  if(!motion.matches&&r.width)held.animate([{transform:held.style.transform,opacity:1},{transform:end,opacity:0}],{duration:360,easing:'ease-out'});
  held.style.opacity='0';
  rack.forEach(b=>b.classList.remove('away'));
  setAct('点漆');work.classList.remove('working');
}
function mountWorkshop(){
  for(let i=0;i<3;i++){
    const b=control('',()=>{tool=i;updateBench() },'utensil');
    b.id='implement-'+i;
    b.setAttribute('aria-label',toolNames[i]);b.title=toolNames[i]+' · 长按调节';
    b.style.left=(38+i*10.6)+'%';
    const surface=element('canvas','');surface.width=152;surface.height=356;b.append(surface);
    byId('objects').append(b);rack.push(b);
    hold(b.id,()=>{tool=i;updateBench();byId('tool-btn').click()});
  }
  byId('pearl-row').addEventListener('click',restTools);

  const first=folios[pattern];
  state.paletteIndex=basicCount+pattern;
  state.activeColor=first.colors[0];
  state.title=first.name;
  [state.line1,state.line2]=first.couplet;
  renderPaletteControls();
  setAct('水拓漆扇');
  requestAnimationFrame(()=>{
    if(!deskPainted){
      cancelDeskIdle=scheduleIdle(()=>{
        cancelDeskIdle=null;
        ensureDeskPainted();
      },200);
    }
    if(!initialBasinReady){
      cancelBasinIdle=scheduleIdle(()=>{
        cancelBasinIdle=null;
        ensureInitialBasin();
      },400);
    }
    if(!shapeCardsDrawn){
      cancelShapeCardsIdle=scheduleIdle(()=>{
        cancelShapeCardsIdle=null;
        ensureShapeCardsDrawn();
      },600);
    }
  });
}
function followObject(from,to){
  if(motion.matches)return;
  const current=byId('card-'+state.shape).querySelector('canvas');
  const pair=from===1&&to===2?[basinWell,byId('reserved')]:
    from===2&&to===1?[byId('reserved'),basinWell]:
    from===2&&to===3?[current,dipCanvas]:
    from===3&&to===5?[dipCanvas,byId('showcase-canvas')]:null;
  if(!pair)return;
  const [start,end]=pair.map(el=>el.getBoundingClientRect());
  const dx=start.x+start.width/2-end.x-end.width/2;
  const dy=start.y+start.height/2-end.y-end.height/2;
  const scale=to===3 ? .65 : to===5 ? .8 : start.width/end.width;
  if(!Number.isFinite(scale))return;
  const target=to===2?byId('reserved').parentElement:to===1?basinWell.parentElement:pair[1];
  target.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'},{}],
    {duration:620,easing:'cubic-bezier(.21,.76,.22,1)'});
}
const exhibit=byId('showcase-canvas');
function lightFraction(e){
  const r=exhibit.getBoundingClientRect();
  return clamp01((e.clientX-r.left)/r.width);
}
function shiftLight(e){
  showLight(lightFraction(e));
}
function queueShiftLight(e){
  pendingLightFraction=lightFraction(e);
  if(lightMoveFrame)return;
  lightMoveFrame=requestAnimationFrame(()=>{
    lightMoveFrame=0;
    if(pendingLightFraction===null)return;
    const fraction=pendingLightFraction;
    pendingLightFraction=null;
    showLight(fraction);
  });
}
exhibit.onpointerdown=e=>{
  if(!e.isPrimary)return;
  stopViewing();exhibit.setPointerCapture(e.pointerId);shiftLight(e);
};
exhibit.onpointermove=e=>{if(exhibit.hasPointerCapture(e.pointerId))queueShiftLight(e)};
exhibit.onlostpointercapture=()=>{
  if(state.step===5)restoreLight();
};
byId('catch-light').onclick=()=>{
  stopViewing();
  const start=performance.now();
  function tick(now){
    const progress=clamp01((now-start)/2100);
    if(progress>=1){restoreLight();return}
    if(!motion.matches||progress===0)showLight(motion.matches ? .51 : progress);
    viewingFrame=requestAnimationFrame(tick);
  }
  tick(start);
};
mountWorkshop();

mounted=true;
document.querySelectorAll('.stage:not(.is-active)').forEach(el=>el.inert=true);
updateBench();
})();

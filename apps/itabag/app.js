(function(){
'use strict';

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

  var CARD_W = 1080;
  var CARD_H = 1440;
  var MAX_BADGES = 6;
  var BASE_R = 100;
  var MIN_R = 62;
  var MAX_R = 142;
  var MAX_FILE_BYTES = 8 * 1024 * 1024;
  var MAX_SOURCE_EDGE = 760;

  var FONT_CALL = '"ZCOOL XiaoWei","LXGW WenKai","Kaiti SC","STKaiti","Songti SC",serif';
  var FONT_SERIF = '"Noto Serif SC","Songti SC","STSong",Georgia,serif';

  var BAGS = [
    { id: 'pink', name: '粉色痛包', body: '#E7C7CD', dark: '#CFA3AC', ink: '#3A1F26' },
    { id: 'black', name: '黑色痛包', body: '#2E2B2F', dark: '#1B191D', ink: '#F2ECE0' },
    { id: 'white', name: '白色痛包', body: '#F1E9DC', dark: '#D6CABA', ink: '#23201D' }
  ];
  // A single repeat supplies the picker, workbench and full-size card.
  function textile(id,name,fill){
    const tile=document.createElement('canvas');
    tile.width=120;tile.height=id==='tide'?60:120;
    const c=tile.getContext('2d');
    c.fillStyle=fill;c.fillRect(0,0,tile.width,tile.height);
    function dot(x,y,r,ink){
      c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    if(id==='tide'){
      for(let j=0;j<=3;j++)for(let i=-1;i<3;i++){
        const x=60*i+30*(j%2),y=30*j;
        c.fillStyle=fill;c.strokeStyle='#deeee1';c.lineWidth=1.7;
        for(let r=30;r>=6;r-=6){
          c.beginPath();c.arc(x,y,r,Math.PI,Math.PI*2);c.fill();c.stroke();
        }
      }
    }else if(id==='night'){
      for(const [x,y,r] of [[30,29,17],[90,89,12],[92,32,6],[22,94,4]]){
        c.save();c.translate(x,y);c.scale(.7,1);c.fillStyle='#ffe2a9';c.beginPath();c.moveTo(0,-r);
        for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,r,0);c.rotate(Math.PI/2)}
        c.fill();c.restore();
      }
      for(const [x,y] of [[8,48],[55,67],[89,7],[111,63],[46,10],[42,106],[67,40]])dot(x,y,1.9,'#c4d8f2');
    }else{
      for(const [x,y,r] of [[30,30,1],[90,90,.8],[92,28,.42],[31,93,.48]]){
        c.save();c.translate(x,y);c.scale(r,r);c.rotate(y*.13);
        for(let i=0;i<5;i++){
          c.fillStyle='#fff8ee';c.beginPath();c.moveTo(0,0);
          c.bezierCurveTo(-16,-13,-8,-28,0,-20);
          c.bezierCurveTo(8,-28,16,-13,0,0);c.fill();
          dot(0,-7,1.6,'#cf8180');c.rotate(Math.PI*2/5);
        }
        dot(0,0,3.6,'#cf9952');c.restore();
      }
      for(const [x,y] of [[13,60],[61,13],[53,82],[104,52],[68,105]])dot(x,y,2,'#d69898');
    }
    return {id,name,fill,tile,css:'url('+tile.toDataURL()+') 0 0 / 48px '+tile.height*.4+'px repeat'};
  }
  function ensureTextile(cloth){
    if(cloth&&cloth.patterned&&!cloth.tile){
      Object.assign(cloth,textile(cloth.id,cloth.name,cloth.fill));
    }
    return cloth;
  }
  var CLOTHS = [
    { id: 'clear', name: '透明痛布', fill: 'rgba(252,248,240,0.58)', plaid: false },
    { id: 'cream', name: '米白痛布', fill: '#EFE7D8', plaid: false },
    { id: 'plaid', name: '格纹痛布', fill: '#F2EADA', plaid: true },
    { id: 'night', name: '暮蓝星芒', fill: '#273552', patterned: true },
    { id: 'bloom', name: '樱花薄雾', fill: '#f6ddd9', patterned: true },
    { id: 'tide', name: '青瓷海波', fill: '#a1cfc8', patterned: true }
  ];

  
  var L = {
    borderOuter: 36,
    borderInner: 50,
    eyebrowY: 112,
    titleY: 200,
    subY: 250,
    body: { x: 170, y: 400, w: 740, h: 760, r: 36 },
    handle: { cx: 540, cy: 400, r: 196, w: 32 },
    win: { x: 204, y: 500, w: 672, h: 570, r: 16 },
    plate: { x: 440, y: 1092, w: 200, h: 40 },
    ruleY: 1218,
    lineY: 1276,
    footY: 1340,
    seal: { x: 932, y: 1246, s: 60 }
  };

  var state = { step: 0, charm:0, bow:0, bagIdx: 0, clothIdx: 0, badges: [], selected: -1, drag: null, card: null };

  var el = {};
  var canvas = null;
  var shareDialog = null;
  var fileInput = null;
  var fileMode = 'add';
  var toastTimer = null;
  var paintQueued = false;
  var resizeTimer = null;

  

  function $(id) { return document.getElementById(id); }

  function toast(message) {
    var node = el.toast;
    if (!node) return;
    node.textContent = message;
    node.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove('is-visible'); }, 2400);
  }

  function clamp(value, min, max) {
    return value < min ? min : (value > max ? max : value);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function slotCenter(index) {
    var col = index % 3;
    var row = Math.floor(index / 3);
    return {
      x: L.win.x + (L.win.w * (col + 0.5)) / 3,
      y: L.win.y + (L.win.h * (row + 0.5)) / 2
    };
  }

  function clampBadge(badge) {
    var margin = badge.r * 0.42;
    badge.x = clamp(badge.x, L.win.x + margin, L.win.x + L.win.w - margin);
    badge.y = clamp(badge.y, L.win.y + margin, L.win.y + L.win.h - margin);
  }

  
  function pickFreeSlot() {
    var best = 0;
    var bestScore = -1;
    var slot;
    for (slot = 0; slot < MAX_BADGES; slot += 1) {
      var center = slotCenter(slot);
      var nearest = Infinity;
      var i;
      for (i = 0; i < state.badges.length; i += 1) {
        var badge = state.badges[i];
        var dx = badge.x - center.x;
        var dy = badge.y - center.y;
        var distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < nearest) nearest = distance;
      }
      if (nearest === Infinity) nearest = 1e9;
      if (nearest > bestScore) {
        bestScore = nearest;
        best = slot;
      }
    }
    return best;
  }

  


  

  function drawPlaid(ctx, win) {
    var step = 64;
    var i;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#C08C86';
    ctx.lineWidth = 5;
    for (i = win.y - win.w; i < win.y + win.h; i += step) {
      ctx.beginPath();
      ctx.moveTo(win.x, i);
      ctx.lineTo(win.x + win.w, i + win.w);
      ctx.stroke();
    }
    for (i = win.x - win.h; i < win.x + win.w; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, win.y);
      ctx.lineTo(i - win.h, win.y + win.h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function brushedMetal(ctx,x,y,r,warm){
    const g=ctx.createLinearGradient(x-r,y-r*.6,x+r,y+r*.6);
    const tones=warm?['#67462b','#f6d597','#fff6dc','#a97536','#ffdf9d','#fffcea','#87613b']:
      ['#666676','#dbe4ee','#ffffff','#86808b','#d8d5ce','#fffdf1','#585564'];
    [0,.19,.32,.51,.7,.84,1].forEach((pos,i)=>g.addColorStop(pos,tones[i]));
    return g;
  }

  // 0 is bare. Odd/even pairs are the left and right clasp of each satin colour.
  const ribbons=[['无缎带'],['莓红','#631a34','#be3a5d','#ffb1b8'],['月白','#947355','#f2dbc0','#fffef5'],['雾蓝','#283965','#637db2','#d7efff']];
  function drawBow(c,x,y,code){
    if(!code)return;
    const [,dark,base,light]=ribbons[Math.ceil(code/2)];
    c.save();c.translate(x,y);c.rotate(code%2?-.17:.17);
    c.shadowColor='#32152f44';c.shadowOffsetY=4;c.shadowBlur=6;
    function satin(shape,start,end){
      const g=c.createLinearGradient(0,start,0,end);
      [dark,base,light,base,dark].forEach((v,i)=>g.addColorStop([0,.23,.36,.62,1][i],v));
      const path=new Path2D(shape);
      c.fillStyle=g;c.fill(path);c.strokeStyle=dark;c.lineWidth=1.3;c.stroke(path);
    }
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      satin('M0 1 Q19 54 62 68 L57 46 L80 42 Q39 29 16 -6 Z',-4,68);
      satin('M4 -9 C34 -33 85 -65 92 -36 Q102 -7 88 21 C79 40 33 16 3 9 Z',-48,34);
      c.save();c.shadowBlur=0;c.shadowOffsetY=0;c.fillStyle=dark;
      c.beginPath();c.ellipse(61,12,29,8,.21,0,2*Math.PI);c.fill();
      c.strokeStyle=light;c.lineWidth=2;c.beginPath();c.moveTo(8,0);c.quadraticCurveTo(42,-20,59,-18);c.stroke();c.restore();
      c.restore();
    }
    satin('M-15 -16 Q0 -23 15 -16 Q21 0 14 17 Q0 22 -14 17 Q-21 0 -15 -16Z',-20,20);
    c.fillStyle=brushedMetal(c,0,0,9,true);c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fill();
    c.restore();
  }
  const charms=['无挂件','星糖','桃心','玉穗'];
  function drawCharm(c,x,y,code){
    if(!code)return;
    const kind=Math.ceil(code/2);
    c.save();c.translate(x,y);c.scale(code%2?-1:1,1);
    const gold=brushedMetal(c,0,0,38,true);
    c.shadowColor='#36132755';c.shadowBlur=5;c.shadowOffsetY=4;
    function enamel(path,paint,edge,width){
      c.fillStyle=paint;c.fill(path);c.strokeStyle=edge;c.lineWidth=width;c.stroke(path);
    }
    function oval(x,y,r,h,ink,line,width){
      const p=new Path2D();p.ellipse(x,y,r,h,0,0,Math.PI*2);enamel(p,ink,line,width);
    }
    oval(-27,0,14,14,'#875f38',gold,6);
    for(let j=0;j<5;j++){
      c.save();c.translate(j===0?-10:j===1?-2:0,j*16+5);c.rotate(j===0?-1.15:-.15);
      oval(0,0,j%2?4:8,12,'transparent',gold,4);c.restore();
    }
    c.translate(0,115);c.rotate(-.12);
    const paint=c.createLinearGradient(-22,-39,19,43);
    [[],['#fff8be','#ffce58','#c16b20'],['#ffe3df','#ec6687','#8d173a'],['#d3fff6','#4cbab0','#126462']][kind].forEach((v,i)=>paint.addColorStop(i/2,v));
    if(kind===1)enamel(new Path2D('M0 -40 L13 -14 L42 -9 L21 12 L26 41 L0 27 L-27 41 L-21 12 L-42 -9 L-13 -14 Z'),paint,gold,6);
    if(kind===2)enamel(new Path2D('M0 39 C-12 26 -54 0 -39 -26 Q-20 -47 0 -25 Q23 -47 39 -26 C54 0 12 26 0 39Z'),paint,gold,6);
    if(kind===3){
      oval(0,-14,23,23,paint,gold,5);
      c.shadowColor='transparent';
      for(let i=-5;i<=5;i++){
        c.beginPath();c.moveTo(i*2,18);c.quadraticCurveTo(i*3,55,i*5-8,88-Math.abs(i)*2);
        c.lineWidth=6;c.strokeStyle=i%2?'#26827c':'#60b7aa';c.stroke();
      }
      c.fillStyle=gold;c.fillRect(-14,9,28,16);
    }
    c.shadowColor='transparent';oval(-10,-14,5,7,'#ffffffbd','transparent',0);
    c.restore();
  }
  function syncCharm(){
    const code=state.charm||0,mini=$('mini-charm');
    if(mini){
      mini.style.left=code%2?'-12%':'96%';
      mini.width=120;drawCharm(mini.getContext('2d'),60,20,code);
    }
    syncPicker('charm',code);
  }
  function syncBow(){
    syncCharm();
    const code=state.bow||0,mini=$('mini-bow');
    if(mini){
      mini.style.left=code%2?'10%':'54%';
      mini.width=240;drawBow(mini.getContext('2d'),120,79,code);
    }
    syncPicker('ribbon',code);
  }
  function syncPicker(type,code){
    document.querySelectorAll('.'+type+'-picker').forEach(box=>{
      box.querySelectorAll('button').forEach((b,i)=>{
        b.disabled=i>=4&&!code;
        b.setAttribute('aria-pressed',String(i<4?i===Math.ceil(code/2):!!code&&i===4+(code%2===0?1:0)));
      });
    });
  }
  const pickerSamples={ribbon:[],charm:[]};
  function pickerSample(type,i){
    const cache=pickerSamples[type];
    if(!cache[i]){
      const bow=type==='ribbon';
      const sample=document.createElement('canvas');sample.width=bow?240:152;sample.height=bow?180:152;
      const c=sample.getContext('2d');
      if(bow)drawBow(c,120,79,i*2-1);
      else{c.scale(.8,.8);drawCharm(c,95,-24,i*2)}
      cache[i]=sample;
    }
    return cache[i];
  }
  function setupPicker(type,title,labels,root){
    if(!root)return;
    const bow=type==='ribbon',key=bow?'bow':'charm';
    root.querySelectorAll('.'+type+'-picker').forEach(box=>{
      if(box.dataset.ready)return;
      box.dataset.ready='1';
      box.innerHTML=title+'<div></div><div></div>';
      box.setAttribute('role','group');box.setAttribute('aria-label',title);
      [...labels,'左侧','右侧'].forEach((label,i)=>{
        const b=document.createElement('button');b.type='button';
        if(i>0&&i<4){
          const src=pickerSample(type,i);
          const sample=document.createElement('canvas');sample.width=src.width;sample.height=src.height;
          sample.getContext('2d').drawImage(src,0,0);
          b.append(sample);
        }
        b.append(label);
        b.onclick=()=>{
          const current=state[key]||0;
          const left=current?current%2:bow?1:0;
          const code=i<4?(i?i*2-left:0):Math.ceil(current/2)*2-(i===4?1:0);
          if(code===current)return;
          checkpoint();state[key]=code;state.card=null;syncBow();schedulePaint();
        };
        box.children[i<4?0:1].append(b);
      });
    });
  }
  function ensurePickers(root){
    if(!root)return;
    setupPicker('charm','侧边挂件',charms,root);
    setupPicker('ribbon','提手蝴蝶结',ribbons.map(r=>r[0]),root);
    syncBow();
  }

  function strapClasp(ctx,x,y,bag){
    ctx.save();
    ctx.translate(x,y);
    const metal=brushedMetal(ctx,0,20,27,bag.id!=='black');
    ctx.shadowColor='rgba(28,12,9,.28)';ctx.shadowOffsetY=3;ctx.shadowBlur=5;
    roundRectPath(ctx,-19,13,38,58,12);
    ctx.fillStyle=bag.dark;ctx.fill();
    ctx.shadowColor='transparent';
    ctx.strokeStyle='rgba(255,255,255,.42)';ctx.lineWidth=1.6;
    ctx.setLineDash([4,4]);roundRectPath(ctx,-14,18,28,48,9);ctx.stroke();ctx.setLineDash([]);
    for(const [width,ink] of [[11,'#574235'],[8,metal]]){
      ctx.strokeStyle=ink;ctx.lineWidth=width;
      roundRectPath(ctx,-23,-10,46,36,12);ctx.stroke();
    }
    roundRectPath(ctx,-15,-24,30,23,5);
    ctx.fillStyle=bag.dark;ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(-11,-21,2,16);
    ctx.fillStyle=brushedMetal(ctx,0,48,8,bag.id!=='black');
    ctx.beginPath();ctx.arc(0,48,8,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(33,20,18,.3)';ctx.lineWidth=1;ctx.stroke();
    ctx.restore();
  }

  function drawBadge(ctx, badge, isSelected, isDragging) {
    var r = badge.r;
    ctx.save();
    ctx.translate(badge.x, badge.y);
    if (isDragging) ctx.scale(1.035, 1.035);
    ctx.save();
    ctx.rotate((badge.rot * Math.PI) / 180);

    ctx.save();
    ctx.shadowColor = isDragging ? 'rgba(35,32,29,0.34)' : 'rgba(35,32,29,0.26)';
    ctx.shadowBlur = r * (isDragging ? 0.34 : 0.22);
    ctx.shadowOffsetY = r * (isDragging ? 0.14 : 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#FDFBF6';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    if (badge.img && badge.img.width) {
      var iw = badge.img.width;
      var ih = badge.img.height;
      var scale = Math.max((r * 2) / iw, (r * 2) / ih);
      var dw = iw * scale;
      var dh = ih * scale;
      ctx.drawImage(HZZ.toned(badge.img,badge.tone), -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = '#E3D9C9';
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();
    ctx.restore();
    // Light stays in the room when the artwork rotates.
    const dome=ctx.createRadialGradient(-r*.08,-r*.12,r*.47,0,0,r);
    dome.addColorStop(0,'rgba(255,255,255,0)');
    dome.addColorStop(.75,'rgba(47,27,33,.03)');
    dome.addColorStop(1,'rgba(21,14,24,.39)');
    ctx.fillStyle=dome;ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();
    ctx.save();ctx.rotate(-.58);
    const light=ctx.createLinearGradient(0,-r,0,-.34*r);
    light.addColorStop(0,'rgba(255,255,255,.46)');light.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(0,-.59*r,.63*r,.28*r,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    ctx.beginPath();ctx.arc(0,0,r*.976,0,2*Math.PI);
    ctx.lineWidth=Math.max(2,r*.059);ctx.strokeStyle=brushedMetal(ctx,0,0,r,false);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,r*.918,3.55,4.46);
    ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=.018*r;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,r*1.016,0,2*Math.PI);
    ctx.strokeStyle=isSelected?'#A93B2F':'rgba(43,32,36,.54)';
    ctx.lineWidth=isSelected?r*.032:r*.018;ctx.stroke();

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, r + r * 0.16, 0, Math.PI * 2);
      ctx.setLineDash([10, 9]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(169,59,47,0.85)';
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawEmptyHint(ctx) {
    var cx = L.win.x + L.win.w / 2;
    var cy = L.win.y + L.win.h / 2;
    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(110,103,95,0.42)';
    ctx.beginPath();
    ctx.arc(cx, cy - 26, 84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(110,103,95,0.62)';
    ctx.font = '34px ' + FONT_SERIF;
    ctx.fillText('＋', cx, cy - 14);
    ctx.font = '24px ' + FONT_SERIF;
    ctx.fillText('选择照片，做成吧唧', cx, cy + 96);
    ctx.restore();
  }

  let backdrop=0;
  function drawBackdrop(c,night){
    c.save();
    const wash=c.createLinearGradient(0,0,0,1210);
    const colors=night?['#11142e','#2a295b','#7863a1','#241e46']:['#ffead4','#ffa884','#ffdd99','#65b6b5'];
    [0,.42,.65,1].forEach((v,i)=>wash.addColorStop(v,colors[i]));
    c.fillStyle=wash;c.fillRect(0,0,1080,1440);
    function ellipse(x,y,rx,ry,ink){
      c.fillStyle=ink;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
    }
    if(night){
      for(let i=0;i<240;i++){
        const x=(i*359.43)%1080,y=(i*i*37.8+31)%1030;
        if(x<465&&y<270)continue;
        ellipse(x,y,1+i%3*.52,1+i%3*.52,i%2?'#ffe9b9bb':'#dedfffa8');
      }
      c.strokeStyle='#efd7a588';c.lineWidth=2;
      for(let i=0;i<3;i++){
        c.beginPath();c.ellipse(548,640,655+i*28,324+i*12,-.85,0,Math.PI*2);c.stroke();
      }
      for(const [x,y,r] of [[870,148,39],[972,326,19],[144,380,31],[81,812,16],[966,976,27]]){
        c.save();c.translate(x,y);c.fillStyle='#ffe8ae';c.beginPath();c.moveTo(0,-r);
        for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,r,0);c.rotate(Math.PI/2)}
        c.fill();c.restore();
      }
      ellipse(540,1155,521,96,'#c6b1e1');
      ellipse(540,1146,521,96,'#e9dcff');
      ellipse(540,1146,510,88,'#a694c6');
    }else{
      ellipse(861,191,98,98,'#fffad5');
      for(const [x,y,k] of [[686,128,1],[756,99,.65],[936,298,.8]]){
        c.beginPath();c.moveTo(x-34*k,y-10*k);c.quadraticCurveTo(x-10*k,y-9*k,x,y+8*k);c.quadraticCurveTo(x+12*k,y-10*k,x+33*k,y-14*k);c.strokeStyle='#973f42';c.lineWidth=4;c.stroke();
      }
      const sea=c.createLinearGradient(0,580,0,1170);
      sea.addColorStop(0,'#4e8f98');sea.addColorStop(.7,'#8acdc3');sea.addColorStop(1,'#fff1cb');
      c.fillStyle=sea;c.fillRect(0,580,1080,620);
      for(let i=0;i<210;i++){
        const y=589+(i*83.12)%507;
        ellipse((i*267.34)%1080,y,8+i%24,1+i%3,'#fffae6a6');
      }
      c.fillStyle='#f4cd9c';c.beginPath();c.moveTo(0,1032);c.bezierCurveTo(340,900,650,1200,1080,1000);c.lineTo(1080,1230);c.lineTo(0,1230);c.fill();
    }
    c.fillStyle=night?'#1d193a':'#fff0d9';c.fillRect(0,1210,1080,230);
    c.restore();
  }
  function drawScene(ctx, options, model=state) {
    var bag = BAGS[model.bagIdx];
    var cloth = ensureTextile(CLOTHS[model.clothIdx]);
    var showSelection = Boolean(options && options.showSelection);
    var collection=model===state&&workingId>=0?prints[workingId]:null;
    if(collection&&collection.bag===model.bagIdx)bag={...bag,body:collection.ink[1],dark:collection.ink[0]};
    var body = L.body;
    var win = L.win;
    var handle = L.handle;
    var i;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    
    ctx.fillStyle = '#F6F2EA';
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    const scene=options?.backdrop||0,night=scene===2;
    if(scene)drawBackdrop(ctx,night);
    ctx.strokeStyle = scene?'#fff7df99':'#B8AF9F';
    ctx.lineWidth = 2;
    ctx.strokeRect(L.borderOuter, L.borderOuter, CARD_W - L.borderOuter * 2, CARD_H - L.borderOuter * 2);
    ctx.strokeStyle = '#CFC8BC';
    ctx.lineWidth = 1;
    ctx.strokeRect(L.borderInner, L.borderInner, CARD_W - L.borderInner * 2, CARD_H - L.borderInner * 2);

    
    ctx.fillStyle = night?'#dacde7':scene?'#804940':'#9C9489';
    ctx.font = '22px ' + FONT_SERIF;
    ctx.fillText(['痛 包 搭 版 · 3 : 4','海 岸 日 记 · 夕 照','星 夜 展 台 · 夜 游'][scene], 88, L.eyebrowY);
    ctx.fillStyle = night?'#fff3d4':'#23201D';
    ctx.font = '58px ' + FONT_CALL;
    ctx.fillText(collection?collection.name:bag.name, 88, L.titleY,310);
    ctx.fillStyle = night?'#f6e9ec':scene?'#683638':'#6E675F';
    ctx.font = '25px ' + FONT_SERIF;
    ctx.fillText(cloth.name + ' · ' + model.badges.length + ' 个吧唧', 88, L.subY);

    
    ctx.save();
    ctx.lineCap = 'round';
    if(night&&bag.id==='black'){
      const rim=ctx.createLinearGradient(0,handle.cy-handle.r,0,handle.cy);
      rim.addColorStop(0,'#f5d6ff');rim.addColorStop(1,'#c5b4ff44');
      ctx.strokeStyle=rim;ctx.lineWidth=handle.w+6;
      ctx.beginPath();ctx.arc(handle.cx,handle.cy,handle.r,Math.PI,Math.PI*2);ctx.stroke();
    }
    ctx.strokeStyle = bag.dark;
    ctx.lineWidth = handle.w;
    ctx.beginPath();
    ctx.arc(handle.cx, handle.cy, handle.r, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(handle.cx, handle.cy, handle.r - 9, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.restore();

    
    ctx.save();
    ctx.shadowColor = 'rgba(35,32,29,0.18)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    roundRectPath(ctx, body.x, body.y, body.w, body.h, body.r);
    ctx.fillStyle = bag.body;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, body.x, body.y, body.w, body.h, body.r);
    ctx.clip();
    var shade = ctx.createLinearGradient(0, body.y, 0, body.y + body.h * 0.55);
    shade.addColorStop(0, 'rgba(255,255,255,0.2)');
    shade.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(body.x, body.y, body.w, body.h);
    ctx.restore();

    
    ctx.save();
    ctx.setLineDash([12, 14]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = bag.dark;
    ctx.globalAlpha = 0.55;
    roundRectPath(ctx, body.x + 18, body.y + 18, body.w - 36, body.h - 36, body.r - 10);
    ctx.stroke();
    ctx.restore();
    strapClasp(ctx,handle.cx-handle.r,body.y,bag);
    strapClasp(ctx,handle.cx+handle.r,body.y,bag);
    drawCharm(ctx,model.charm%2?body.x-22:body.x+body.w+22,body.y+49,model.charm);
    drawBow(ctx,handle.cx+(model.bow%2?-1:1)*handle.r,body.y+12,model.bow);

    
    ctx.save();
    roundRectPath(ctx, win.x, win.y, win.w, win.h, win.r);
    ctx.fillStyle = cloth.tile ? ctx.createPattern(cloth.tile,'repeat') : cloth.fill;
    ctx.fill();
    ctx.clip();
    if (cloth.plaid) drawPlaid(ctx, win);
    if (cloth.id === 'clear') {
      var vinyl = ctx.createLinearGradient(win.x, win.y, win.x, win.y + win.h);
      vinyl.addColorStop(0, 'rgba(255,255,255,0.34)');
      vinyl.addColorStop(0.35, 'rgba(255,255,255,0)');
      vinyl.addColorStop(1, 'rgba(35,32,29,0.05)');
      ctx.fillStyle = vinyl;
      ctx.fillRect(win.x, win.y, win.w, win.h);
    }
    if(collection&&collection.cloth===model.clothIdx)dressWindow(ctx,win,collection);
    if (model.badges.length) {
      for (i = 0; i < model.badges.length; i += 1) {
        drawBadge(ctx, model.badges[i], showSelection && i === model.selected, Boolean(showSelection && model.drag && model.drag.index === i));
      }
    } else {
      drawEmptyHint(ctx);
    }
    ctx.restore();

    
    ctx.save();
    roundRectPath(ctx, win.x, win.y, win.w, win.h, win.r);
    ctx.lineWidth = 2;
    ctx.strokeStyle = cloth.id === 'clear' ? 'rgba(110,103,95,0.5)' : 'rgba(60,54,48,0.26)';
    if (cloth.id === 'clear') ctx.setLineDash([10, 10]);
    ctx.stroke();
    ctx.restore();

    
    ctx.save();
    roundRectPath(ctx, L.plate.x, L.plate.y, L.plate.w, L.plate.h, L.plate.h / 2);
    ctx.fillStyle = bag.id === 'black' ? 'rgba(253,251,246,0.16)' : 'rgba(253,251,246,0.72)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(60,54,48,0.16)';
    ctx.stroke();
    ctx.fillStyle = bag.id === 'black' ? 'rgba(253,251,246,0.8)' : 'rgba(58,31,38,0.66)';
    ctx.font = '19px ' + FONT_SERIF;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('电 子 痛 包', L.plate.x + L.plate.w / 2, L.plate.y + L.plate.h / 2 + 1);
    ctx.restore();

    
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = '#CFC8BC';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(88, L.ruleY);
    ctx.lineTo(992, L.ruleY);
    ctx.stroke();

    ctx.fillStyle = night?'#f6e9ec':scene?'#683638':'#6E675F';
    ctx.font = '31px ' + FONT_SERIF;
    ctx.fillText(collection?collection.saying:['先搭一版 · 再决定买不买','带着喜欢的你，等海面亮起最后一道金光。','今夜的展台，只为我的收藏亮灯。'][scene],88,L.lineY,818);decorateBag(ctx,collection);

    ctx.fillStyle = '#A93B2F';
    ctx.fillRect(L.seal.x, L.seal.y, L.seal.s, L.seal.s);
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '27px ' + FONT_CALL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(collection?collection.mark[0]:'痛', L.seal.x + L.seal.s / 2, L.seal.y + L.seal.s / 2 + 1);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = night?'#dacde7':scene?'#804940':'#9C9489';
    ctx.font = '20px ' + FONT_SERIF;
    ctx.fillText('电子痛包 · 个人收藏', 88, L.footY);
  }

  

  function paintPreview() {
    if (!canvas || (state.step !== 2 && state.step !== 3)) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var scale = canvas.width / CARD_W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, CARD_W, CARD_H);
    drawScene(ctx, { showSelection: true });
  }

  function schedulePaint() {
    if (paintQueued) return;
    paintQueued = true;
    var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    raf(function () {
      paintQueued = false;
      paintPreview();
    });
  }

  function layoutCanvas() {
    if (!canvas) return;
    var wrap = el.canvasWrap;
    var availW = wrap.clientWidth;
    var availH = wrap.clientHeight;
    if (availW <= 0 || availH <= 0) return;
    var width = Math.min(availW, (availH * 3) / 4);
    var height = (width * 4) / 3;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var bufferW = Math.round(width * dpr);
    var bufferH = Math.round(height * dpr);
    if (canvas.width !== bufferW || canvas.height !== bufferH) {
      canvas.width = bufferW;
      canvas.height = bufferH;
    }
    paintPreview();
  }

  

  function renderChoices() {
    var bagRow = el.bagRow;
    var clothRow = el.clothRow;
    var i;

    bagRow.innerHTML = '';
    for (i = 0; i < BAGS.length; i += 1) {
      bagRow.appendChild(makeChoiceCard(i, 'bag'));
    }
    clothRow.innerHTML = '';
    for (i = 0; i < CLOTHS.length; i += 1) {
      clothRow.appendChild(makeChoiceCard(i, 'cloth'));
    }
    updateMiniBag();
  }

  var miniSwitchTimer = null;

  function updateMiniBag(animate) {
    if (!el.miniBag) return;
    var bag = BAGS[state.bagIdx];
    var cloth = ensureTextile(CLOTHS[state.clothIdx]);
    el.miniBag.style.background = bag.body;
    el.miniHandle.style.borderColor = bag.dark;
    el.miniWindow.style.background = cloth.fill;
    el.miniWindow.style.backgroundImage = cloth.plaid
      ? 'repeating-linear-gradient(45deg, rgba(192,140,134,0.5) 0, rgba(192,140,134,0.5) 2px, transparent 2px, transparent 11px), repeating-linear-gradient(-45deg, rgba(192,140,134,0.36) 0, rgba(192,140,134,0.36) 2px, transparent 2px, transparent 11px)'
      : 'none';
    if(cloth.tile)el.miniWindow.style.background=cloth.css;
    el.miniPlate.style.color = bag.id === 'black' ? 'rgba(246,242,234,0.66)' : 'rgba(35,32,29,0.55)';
    el.miniCaption.textContent = bag.name + ' · ' + cloth.name;
    if (animate) {
      el.miniBag.classList.add('is-switching');
      if (miniSwitchTimer) clearTimeout(miniSwitchTimer);
      miniSwitchTimer = setTimeout(function () { el.miniBag.classList.remove('is-switching'); }, 220);
    }
  }

  function makeChoiceCard(index, kind) {
    var isBag = kind === 'bag';
    var selected = isBag ? index === state.bagIdx : index === state.clothIdx;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-card' + (selected ? ' is-selected' : '');
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');

    var swatch = document.createElement('span');
    swatch.className = 'swatch';
    var cloth = ensureTextile(CLOTHS[isBag ? state.clothIdx : index]);
    if (isBag) {
      swatch.style.background = BAGS[index].body;
    } else {
      swatch.style.background = cloth.css || cloth.fill;
      if (cloth.plaid) {
        swatch.style.backgroundImage = 'repeating-linear-gradient(45deg, rgba(192,140,134,0.55) 0, rgba(192,140,134,0.55) 3px, transparent 3px, transparent 17px), repeating-linear-gradient(-45deg, rgba(192,140,134,0.4) 0, rgba(192,140,134,0.4) 3px, transparent 3px, transparent 17px)';
      }
    }
    var win = document.createElement('span');
    win.className = 'swatch-window';
    win.style.background = isBag ? (cloth.css||cloth.fill) : 'rgba(252,248,240,0.6)';
    if(isBag||!cloth.tile)swatch.appendChild(win);

    var label = document.createElement('span');
    label.textContent = isBag ? BAGS[index].name : cloth.name;

    button.appendChild(swatch);
    button.appendChild(label);
    button.addEventListener('click', function () {
      if(state.badges.length)checkpoint();
      if (isBag) state.bagIdx = index;
      else state.clothIdx = index;
      workingId = -1;
      renderChoices();
      updateMiniBag(true);
      if (state.step === 2 || state.step === 3) {
        paintPreview();
        syncUI();
      }
    });
    return button;
  }

  

  function goStep(step) {
    state.step = step;
    var i;
    for (i = 0; i <= 4; i += 1) {
      var node = $('stage-' + i);
      if (!node) continue;
      node.className = 'stage' + (i === step ? ' is-active' : '') + (i === 2 || i === 3 ? ' pass-through' : '');
    }
    el.workbench.style.display = step === 2 || step === 3 ? 'flex' : 'none';

    if (step === 0) state.selected = -1;
    if (step === 1) {
      renderChoices();
      ensurePickers($('stage-1'));
    }
    if (step === 3 && state.selected < 0 && state.badges.length) state.selected = 0;
    if (step === 2 || step === 3) {
      layoutCanvas();
      paintPreview();
    }
    if (step === 4) buildCard();
    syncUI();
  }

  function syncUI() {
    var dots = document.querySelectorAll('.step-dot');
    var i;
    for (i = 0; i < dots.length; i += 1) {
      dots[i].className = 'step-dot' + (i === state.step ? ' is-on' : '');
    }
    el.badgeCount.textContent = '已放 ' + state.badges.length + ' / ' + MAX_BADGES + ' 个吧唧';

    var hasBadges = state.badges.length > 0;
    var selected = state.selected >= 0 && state.badges[state.selected] ? state.badges[state.selected] : null;
    el.sizeLabel.textContent = selected ? Math.round((selected.r / BASE_R) * 100) + '%' : '大小';
    el.rotLabel.textContent = selected ? selected.rot + '°' : '角度';
    el.sizeMinus.disabled = !selected || selected.r <= MIN_R;
    el.sizePlus.disabled = !selected || selected.r >= MAX_R;
    el.rotMinus.disabled = !selected || selected.rot <= -14;
    el.rotPlus.disabled = !selected || selected.rot >= 14;
    el.btnReplace.disabled = !selected;
    el.btnDelete.disabled = !selected;
    el.btnAdd.disabled = state.badges.length >= MAX_BADGES;
    if (el.btnToS4) el.btnToS4.disabled = !hasBadges;
    if (el.btnS3Add) {
      el.btnS3Add.hidden = hasBadges;
      el.btnS3Add.disabled = state.badges.length >= MAX_BADGES;
    }
    el.hint3.textContent = !hasBadges
      ? '当前没有吧唧：可直接加一个吧唧、点右上角撤销，或返回上一步选图'
      : selected
        ? '已选中第 ' + (state.selected + 1) + ' / ' + state.badges.length + ' 个吧唧：拖动、用方向键（Shift 精细）或在排版面板微调'
        : '按住吧唧拖动，或聚焦画布用方向键微调；点选后可缩放、转角度';
    el.hint3.classList.toggle('is-selected-hint', Boolean(hasBadges && selected));
    synchronizeHidden();
  }

  const scenes=document.querySelectorAll('#backdrops button');
  scenes.forEach((button,i)=>button.onclick=()=>{
    backdrop=i;
    scenes.forEach((item,j)=>item.setAttribute('aria-pressed',String(j===i)));
    buildCard();
  });
  function buildCard() {
    var card = document.createElement('canvas');
    card.width = CARD_W;
    card.height = CARD_H;
    var ctx = card.getContext('2d');
    drawScene(ctx, { showSelection: false,backdrop });
    state.card = card;
    el.cardImg.classList.remove('is-revealed');
    el.cardImg.src = card.toDataURL('image/png');
    var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    raf(function () { el.cardImg.classList.add('is-revealed'); });
  }

  

  function downscale(image) {
    var w = image.width || image.naturalWidth || 0;
    var h = image.height || image.naturalHeight || 0;
    if (!w || !h) return image;
    var ratio = Math.min(1, MAX_SOURCE_EDGE / Math.max(w, h));
    if (ratio >= 1) return image;
    var surface = document.createElement('canvas');
    surface.width = Math.round(w * ratio);
    surface.height = Math.round(h * ratio);
    surface.getContext('2d').drawImage(image, 0, 0, surface.width, surface.height);
    return surface;
  }

  var imageReadSeq = 0;

  function readImageFile(file, done) {
    var seq = (imageReadSeq += 1);
    toast('正在读取照片');
    try {
      var reader = new FileReader();
      reader.onload = function () {
        if (seq !== imageReadSeq) return;
        var image = new Image();
        image.onload = function () {
          if (seq !== imageReadSeq) return;
          try {
            done(downscale(image));
          } catch (error) {
            toast('这张图读不出来，换一张试试');
          }
        };
        image.onerror = function () {
          if (seq !== imageReadSeq) return;
          toast('这张图读不出来，换一张试试');
        };
        image.src = String(reader.result);
      };
      reader.onerror = function () {
        if (seq !== imageReadSeq) return;
        toast('这张图读不出来，换一张试试');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      if (seq !== imageReadSeq) return;
      toast('这张图读不出来，换一张试试');
    }
  }

  function addBadge(image) {
    if (state.badges.length >= MAX_BADGES) {
      toast('最多 6 个吧唧，先删一个再加');
      return;
    }
    checkpoint();
    var center = slotCenter(pickFreeSlot());
    state.badges.push({ img: image, x: center.x, y: center.y, r: BASE_R, rot: 0 });
    state.selected = state.badges.length - 1;
    paintPreview();
    syncUI();
    toast('已做成第 ' + state.badges.length + ' 个吧唧');
  }

  

  function bindFileInput() {
    fileInput.addEventListener('change', function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (file.size > MAX_FILE_BYTES) {
        toast('图片超过 8MB，换一张小一点的');
        fileInput.value = '';
        return;
      }
      readImageFile(file, function (image) {
        if (fileMode === 'replace' && state.selected >= 0 && state.badges[state.selected]) {
          checkpoint();
          state.badges[state.selected].img = image;
          paintPreview();
          syncUI();
          toast('已换图');
        } else {
          addBadge(image);
        }
      });
      fileInput.value = '';
    });
  }

  function openPicker(mode) {
    if (mode === 'add' && state.badges.length >= MAX_BADGES) {
      toast('最多 6 个吧唧，先删一个再加');
      return;
    }
    if (mode === 'replace' && state.selected < 0) {
      toast('先点一个吧唧，再换图');
      return;
    }
    fileMode = mode;
    try {
      fileInput.click();
    } catch (error) {
      toast('无法打开文件选择器，请检查浏览器权限');
    }
  }

  function adjustSize(delta) {
    var badge = state.badges[state.selected];
    if (!badge) return;
    checkpoint();
    badge.r = clamp(badge.r + delta, MIN_R, MAX_R);
    clampBadge(badge);
    paintPreview();
    syncUI();
  }

  function adjustRotation(delta) {
    var badge = state.badges[state.selected];
    if (!badge) return;
    checkpoint();
    badge.rot = clamp(badge.rot + delta, -14, 14);
    paintPreview();
    syncUI();
  }

  function removeSelected() {
    if (state.selected < 0) return;
    checkpoint();
    state.badges.splice(state.selected, 1);
    state.selected = state.badges.length ? Math.min(state.selected, state.badges.length - 1) : -1;
    paintPreview();
    syncUI();
    toast('已移出这个吧唧');
    if (state.step === 3 && state.badges.length === 0) {
      announceCanvas('已移出最后一个吧唧，当前没有吧唧，可点加一个吧唧、撤销或返回上一步选图。');
      if (el.btnS3Add && !el.btnS3Add.hidden) {
        el.btnS3Add.focus();
      }
    }
  }

  

  function pointToDesign(event) {
    var rect = canvas.getBoundingClientRect();
    var contentW = canvas.clientWidth || rect.width || 1;
    var contentH = canvas.clientHeight || rect.height || 1;
    return {
      x: ((event.clientX - rect.left - (canvas.clientLeft || 0)) / contentW) * CARD_W,
      y: ((event.clientY - rect.top - (canvas.clientTop || 0)) / contentH) * CARD_H
    };
  }

  function hitTest(point) {
    var i;
    for (i = state.badges.length - 1; i >= 0; i -= 1) {
      var badge = state.badges[i];
      var dx = point.x - badge.x;
      var dy = point.y - badge.y;
      if (dx * dx + dy * dy <= badge.r * badge.r) return i;
    }
    return -1;
  }

  function bindCanvasDrag() {
    if (!canvas) return;

    canvas.addEventListener('pointerdown', function (event) {
      if (state.step !== 2 && state.step !== 3) return;
      var point = pointToDesign(event);
      var index = hitTest(point);
      if (index < 0) {
        state.selected = -1;
        syncUI();
        paintPreview();
        return;
      }
      if(state.drag)return;
      const before=captureBag();
      state.selected = index;
      state.drag = {
        before,pointer:event.pointerId,
        index: state.selected,
        dx: point.x - state.badges[state.selected].x,
        dy: point.y - state.badges[state.selected].y
      };
      canvas.classList.add('is-dragging');
      try { canvas.setPointerCapture(event.pointerId); } catch (error) {  }
      event.preventDefault();
      syncUI();
      paintPreview();
    });

    canvas.addEventListener('pointermove', function (event) {
      var drag = state.drag;
      if (!drag) {
        if (state.step === 2 || state.step === 3) {
          canvas.classList.toggle('is-hover-badge', hitTest(pointToDesign(event)) >= 0);
        }
        return;
      }
      if(event.pointerId!==drag.pointer)return;
      var badge = state.badges[drag.index];
      if (!badge) return;
      var point = pointToDesign(event);
      badge.x = point.x - drag.dx;
      badge.y = point.y - drag.dy;
      clampBadge(badge);
      event.preventDefault();
      schedulePaint();
    });

    canvas.addEventListener('pointerleave', function () {
      if (!state.drag) canvas.classList.remove('is-hover-badge');
    });

    function endDrag(event) {
      if (!state.drag) return;
      var drag = state.drag;
      if(event.pointerId!==drag.pointer)return;
      if(drag.before.badges.some((b,i)=>b.x!==state.badges[i]?.x||b.y!==state.badges[i]?.y||b.img!==state.badges[i]?.img))checkpoint(drag.before);
      state.drag = null;
      canvas.classList.remove('is-dragging');
      try { canvas.releasePointerCapture(event.pointerId); } catch (error) {  }
      if (state.badges[drag.index]) {
        paintPreview();
        syncUI();
      }
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);
  }

  

  function commentLine() {
    return '我搭了一版「' + BAGS[state.bagIdx].name + '」痛包——' + state.badges.length + ' 个吧唧，先看效果再决定买不买✨ 附成品图～';
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', 'open');
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  async function publishToComment(){
    if(!state.card)return;
    try{shareNote(await webOutput.share(state.card,commentLine(),'电子痛包.png'))}
    catch{shareNote('请长按保存图片。')}
  }
  function copyComment(){copyShort()}
    function cacheElements() {
    el.toast = $('toast');
    el.workbench = $('workbench');
    el.canvasWrap = $('canvas-wrap');
    el.bagRow = $('bag-row');
    el.clothRow = $('cloth-row');
    el.badgeCount = $('badge-count');
    el.sizeLabel = $('size-label');
    el.rotLabel = $('rot-label');
    el.sizeMinus = $('size-minus');
    el.sizePlus = $('size-plus');
    el.rotMinus = $('rot-minus');
    el.rotPlus = $('rot-plus');
    el.btnAdd = $('btn-add');
    el.btnS3Add = $('btn-s3-add');
    el.btnReplace = $('btn-replace');
    el.btnDelete = $('btn-delete');
    el.btnToS4 = $('btn-to-s4');
    el.hint3 = $('hint-3');
    el.cardImg = $('card-img');
    el.btnSave = $('btn-save');
    el.btnShare = $('btn-share');
    el.btnPublish = $('btn-publish-comment');
    el.btnCopy = $('btn-copy-comment');
    el.shareNote = $('share-note');
    el.commentText = $('comment-text');
    el.miniBag = $('mini-bag');
    el.miniHandle = $('mini-handle');
    el.miniWindow = $('mini-window');
    el.miniPlate = $('mini-plate');
    el.miniCaption = $('mini-caption');
    canvas = $('bag-canvas');
    fileInput = $('badge-file');
    shareDialog = $('share-dialog');
  }

  function bindStages() {
    $('stage-0').addEventListener('click', function () { goStep(1); });
    $('btn-to-s2').addEventListener('click', function () { goStep(2); });
    $('btn-to-s3').addEventListener('click', function () {
      if (!state.badges.length) {
        toast('先加一个吧唧，再来排布');
        return;
      }
      goStep(3);
    });
    $('btn-to-s4').addEventListener('click', function () {
      if (!state.badges.length) {
        toast('先加一个吧唧，再出成品卡');
        return;
      }
      goStep(4);
    });
    $('back-1').addEventListener('click', function () { goStep(0); });
    $('back-2').addEventListener('click', function () { goStep(1); });
    $('back-3').addEventListener('click', function () { goStep(2); });
    $('back-4').addEventListener('click', function () { goStep(3); });
  }

  function bindActions() {
    el.btnAdd.addEventListener('click', function () { openPicker('add'); });
    if (el.btnS3Add) el.btnS3Add.addEventListener('click', function () { openPicker('add'); });
    el.btnReplace.addEventListener('click', function () { openPicker('replace'); });
    el.btnDelete.addEventListener('click', removeSelected);
    el.sizeMinus.addEventListener('click', function () { adjustSize(-12); });
    el.sizePlus.addEventListener('click', function () { adjustSize(12); });
    el.rotMinus.addEventListener('click', function () { adjustRotation(-4); });
    el.rotPlus.addEventListener('click', function () { adjustRotation(4); });

    el.btnSave.addEventListener('click', async function () {
      if (!state.card) return;
      el.btnSave.disabled = true;
      try {
        toast(webOutput.save(state.card,'电子痛包.png'));
      } catch (error) {
        toast('保存没完成，请再试一次');
      } finally {
        el.btnSave.disabled = false;
      }
    });

    el.btnShare.addEventListener('click', function () {
      if (!state.card) return;
      el.commentText.textContent = commentLine();
      el.shareNote.textContent='分享时会包含所选照片。若设备不支持分享，会下载 PNG。';
      openDialog(shareDialog);
    });

    el.btnPublish.addEventListener('click', publishToComment);
    el.btnCopy.addEventListener('click', copyComment);
    $('close-share').addEventListener('click', function () { closeDialog(shareDialog); });
    shareDialog.addEventListener('click', function (event) {
      if (event.target === shareDialog) closeDialog(shareDialog);
    });
  }

  function bindViewport() {
    function relayout() {
      if (state.step !== 2 && state.step !== 3) return;
      layoutCanvas();
      paintPreview();
    }
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayout, 80);
    });
    window.addEventListener('orientationchange', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayout, 220);
    });
    if (window.ResizeObserver && el.canvasWrap) {
      new ResizeObserver(function () { relayout(); }).observe(el.canvasWrap);
    }
    if (window.matchMedia) {
      var mq = window.matchMedia('(min-width: 960px)');
      var onBp = function () { relayout(); };
      if (mq.addEventListener) mq.addEventListener('change', onBp);
      else if (mq.addListener) mq.addListener(onBp);
    }
  }

  function init() {
    cacheElements();

    bindFileInput();
    bindCanvasDrag();
    bindStages();
    bindActions();
    bindViewport();
    syncUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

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
const planner=$('planner'),ids=['win-w','win-h','margin','gutter','win-d','owned','cost'];
let lastPlan=null;
const rawPlan=()=>ids.map(id=>$(id).value.trim());
function calculatePlan(){
  const vals=rawPlan(),[w,h,m,g,d,n,price]=vals.map(Number);
  if(vals.slice(0,6).some((v,i)=>!v||!Number.isFinite(+v)||!new RegExp(i===5?'^[0-9]+$':'^[0-9]+([.][0-9]{1,2})?$').test(v)))throw Error('请检查尺寸和数量。尺寸最多两位小数，数量填整数。');
  if(w<1||h<1||w>2000||h>2000||d<5||d>500||m<0||g<0||g>500||n<0||n>100000)throw Error('内宽、内高为 1–2000，直径为 5–500，间隙为 0–500，数量不超过十万枚。');
  if(m*2>=Math.min(w,h))throw Error('两侧留白已占满内窗，请减小每边留白。');
  if(vals[6]!==''&&(!Number.isFinite(price)||!/^[0-9]+([.][0-9]{1,2})?$/.test(vals[6])||price<0||price>100000))throw Error('单价请填写 0–100000 元，最多两位小数，也可留空。');
  const unit=v=>Math.round(v*100);
  const axis=len=>Math.floor((unit(len)-2*unit(m)+unit(g))/(unit(d)+unit(g)));
  const cols=axis(w),rows=axis(h),cap=cols*rows,short=Math.max(0,cap-n),extra=Math.max(0,n-cap);
  return {w,h,m,g,d,n,price,cols,rows,cap,short,extra,total:vals[6]===''?null:unit(price)*short/100}
}
function windowDiagram(c,p,bounds,forExport=false){
  const {w,h,m,g,d,n,cols,rows,cap}=p,{x,y,width,height}=bounds;
  const k=Math.min(width/w,height/h);const bw=w*k,bh=h*k,x0=x+(width-bw)/2,y0=y+(height-bh)/2;
  c.save();
  c.fillStyle='#fffaf3';c.strokeStyle='#b6897e';c.lineWidth=3;roundRectPath(c,x0,y0,bw,bh,16);c.fill();c.stroke();
  c.strokeStyle='#ae8178';c.lineWidth=1.8;c.setLineDash([9,7]);c.strokeRect(x0+m*k,y0+m*k,bw-2*m*k,bh-2*m*k);c.setLineDash([]);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 25px Georgia';c.fillStyle='#764645';c.fillText(w+' mm',x0+bw/2,y0-25);
  c.save();c.translate(x0-30,y0+bh/2);c.rotate(-Math.PI/2);c.fillText(h+' mm',0,0);c.restore();
  if(cap>650){
   c.fillStyle='#754841';c.font='32px "Microsoft YaHei",sans-serif';c.fillText('密集网格 · '+cap+' 枚',x+width/2,y+height/2,width-30);
  }else if(!cap){
   c.fillStyle='#754841';c.font='30px "Microsoft YaHei",sans-serif';c.fillText('这个尺寸放不下',x+width/2,y+height/2,width-30);
  }else{
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
     const i=row*cols+col,b=state.badges[i%state.badges.length];
     const dx=x0+bw/2+(col-(cols-1)/2)*k*(d+g),dy=y0+bh/2+(row-(rows-1)/2)*k*(d+g);
     const r=d*k*.455;
     if(i<n&&b)drawBadge(c,{img:b.img,tone:b.tone,x:dx,y:dy,r,rot:b.rot},false);
     else{
      c.lineWidth=2;c.strokeStyle=i<n?'#cb978f':'#b38376';c.fillStyle=i<n?'#e8bdb7':'#efe3db';
      if(i>=n)c.setLineDash([4,4]);
      c.beginPath();c.arc(dx,dy,r,0,Math.PI*2);c.fill();c.stroke();c.setLineDash([]);
      if(r>13){c.fillStyle='#833e37';c.font='bold '+Math.min(r*.65,32)+'px Georgia';c.fillText(i<n?String(i+1):'+',dx,dy)}
     }
   }
  }c.restore()
}
function paintPlan(){
  const preview=$('matrix'),c=preview.getContext('2d');
  c.clearRect(0,0,preview.width,preview.height);
  planner.querySelectorAll('[data-mm]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.mm)===Number($('win-d').value))));
  try{
    const p=calculatePlan();$('plan-error').textContent='';$('export-plan').disabled=false;$('pin-plan').disabled=false;
    windowDiagram(c,p,{x:74,y:60,width:800,height:478});
    $('max-count').textContent=p.cols+' 列 × '+p.rows+' 行　可放 '+p.cap+' 枚';
    const desc=(p.short?'差 '+p.short+' 枚':p.extra?'余 '+p.extra+' 枚':'数量正好');
    $('estimate').textContent=desc+(p.total===null?'':'　·　补购 '+p.total.toFixed(2)+' 元');
    return p
  }catch(e){$('plan-error').textContent=e.message;$('max-count').textContent='请检查输入';$('estimate').textContent='';$('export-plan').disabled=true;$('pin-plan').disabled=true;return null}
}
function memoLine(p){return p.w+' × '+p.h+' 毫米，直径 '+p.d+'，留白 '+p.m+'，间隙 '+p.g+'，可放 '+p.cap+' 枚。'}
$('pin-plan').onclick=()=>{const p=paintPlan();if(!p)return;lastPlan=rawPlan();$('restore-plan').disabled=false;$('plan-note').textContent='已记住　'+memoLine(p)};
$('restore-plan').onclick=()=>{if(!lastPlan)return;const now=paintPlan(),previous=rawPlan();lastPlan.forEach((x,i)=>$(ids[i]).value=x);paintPlan();if(now){lastPlan=previous;$('plan-note').textContent='可换回　'+memoLine(now)}};
planner.querySelectorAll('input').forEach(e=>e.oninput=paintPlan);
planner.querySelectorAll('[data-mm]').forEach(b=>b.onclick=()=>{$('win-d').value=b.dataset.mm;paintPlan()});
document.querySelectorAll('.plan-open').forEach(e=>e.onclick=()=>{paintPlan();webOutput.open(planner);planner.scrollTop=0});
planner.querySelector('.close-studio').onclick=$('preview-arrangement').onclick=()=>planner.close();
$('export-plan').onclick=()=>{
 const p=paintPlan();if(!p)return;let fees;try{fees=extraCost()}catch(e){$('plan-error').textContent=e.message;return}
 const out=document.createElement('canvas');out.width=1440;out.height=1920;
 const c=out.getContext('2d');const bg=c.createLinearGradient(0,0,1250,1920);bg.addColorStop(0,'#fbf3e7');bg.addColorStop(1,'#f1d9d6');c.fillStyle=bg;c.fillRect(0,0,1440,1920);
 c.strokeStyle='#c39185';c.lineWidth=2;c.strokeRect(49,49,1342,1822);
 c.fillStyle='#8b4645';c.font='36px Georgia';c.fillText('MY COLLECTION    /    LAYOUT STUDY',111,151);
 c.font='bold 111px "SimSun",serif';c.fillStyle='#3e2830';c.fillText('我的痛包排布单',106,311);
 c.font='39px "Microsoft YaHei",sans-serif';c.fillStyle='#934e4d';c.fillText('直径 '+p.d+' mm     /     留边 '+p.m+' mm     /     间隙 '+p.g+' mm',112,403,1170);
 windowDiagram(c,p,{x:160,y:512,width:1166,height:872},true);
 c.font='bold 73px "SimSun",serif';c.fillStyle='#492633';c.fillText($('max-count').textContent,108,1535,1214);
 c.font='50px "Microsoft YaHei",sans-serif';c.fillStyle='#8b4040';c.fillText('已有 '+p.n+' 枚　'+$('estimate').textContent,112,1644,1200);
 c.font='36px "Microsoft YaHei",sans-serif';c.fillText(summaryAmount(p,fees),112,1714,1180);
 c.font='29px "Microsoft YaHei",sans-serif';c.fillText('电子痛包　 /　矩形直排估算，虚线空位待补。实际请核对拉链和弧边。',112,1793,1190);
 try{const msg=webOutput.save(out,'电子痛包-排布单.png');notifyPlan(msg);toast(msg);}
 catch(e){const err='排布图导出失败，请再试一次';notifyPlan(err);toast(err);}
};

/* @itabag-storage-guard:start */
function classifyStorageError(e){
 const name=String(e&&e.name||'');
 const msg=String(e&&e.message||'');
 const code=e&&e.code;
 // Check quota BEFORE restricted so Chromium DOMException quota errors are not misclassified.
 if(name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||code===22||code===1014||/quota|exceeded|storage\s*full|空间不足/i.test(msg)){
  return {kind:'quota',message:'存储空间不足，原记录已保留。请先下载工程或清理部分记录后再试。'};
 }
 if((typeof SyntaxError!=='undefined'&&e instanceof SyntaxError)||name==='SyntaxError'||code==='CORRUPT_STORAGE'||msg==='收藏记录异常，未覆盖已有内容。'){
  return {kind:'corrupt',message:'本机记录已损坏，原数据已保留且已暂停写入。请先查看或导出原始数据，再决定是否清空此项。'};
 }
 if(name==='SecurityError'||name==='InvalidAccessError'||name==='NotAllowedError'||(typeof DOMException!=='undefined'&&e instanceof DOMException)||/存储配置不可用|存储未确认完成|存储返回格式不正确|storage.*(denied|disabled|unavailable|blocked)|access is denied/i.test(msg)){
  return {kind:'restricted',message:'当前浏览器环境限制了本机存储，原记录未受影响。请先下载成品或工程文件。'};
 }
 return {kind:'other',message:msg||'操作失败，原记录已保留。'};
}

function createStorageGuard(driver,store,key){
 let corruptSnapshot=null;
 let lastState={status:'ready',rows:[]};

 function makeUnavailable(err){
  const cls=classifyStorageError(err);
  const reason=cls.kind==='quota'?'quota':'restricted';
  return {status:'unavailable',reason,message:cls.message,error:err};
 }

 function inspect(){
  let raw=null;
  try{
   raw=driver.getItem(key);
  }catch(err){
   corruptSnapshot=null;
   lastState=makeUnavailable(err);
   return lastState;
  }
  try{
   const rows=store.read();
   corruptSnapshot=null;
   lastState={status:'ready',rows,raw};
   return lastState;
  }catch(err){
   const cls=classifyStorageError(err);
   if(cls.kind==='corrupt'){
    const rawStr=typeof raw==='string'?raw:'';
    corruptSnapshot={raw:rawStr};
    const reason=(typeof SyntaxError!=='undefined'&&err instanceof SyntaxError)||String(err&&err.name||'')==='SyntaxError'?'syntax':'schema';
    lastState={status:'corrupt',raw:rawStr,reason,message:cls.message,error:err};
    return lastState;
   }
   corruptSnapshot=null;
   lastState=makeUnavailable(err);
   return lastState;
  }
 }

 function read(){
  const st=inspect();
  if(st.status==='ready')return st.rows;
  const err=Error(st.message);
  err.guardState=st;
  throw err;
 }

 function save(data,old){
  const st=inspect();
  if(st.status!=='ready'){
   return {ok:false,state:st,kind:st.status==='corrupt'?'corrupt':st.reason,message:st.message};
  }
  try{
   const record=store.save(data,old);
   return {ok:true,record,state:inspect()};
  }catch(err){
   const cls=classifyStorageError(err);
   if(cls.kind==='quota'||cls.kind==='restricted'){
    const failState={status:'unavailable',reason:cls.kind,message:cls.message,error:err};
    return {ok:false,state:failState,kind:cls.kind,message:cls.message};
   }
   if(cls.kind==='corrupt'){
    const next=inspect();
    return {ok:false,state:next,kind:'corrupt',message:cls.message};
   }
   return {ok:false,state:inspect(),kind:'other',message:cls.message};
  }
 }

 function remove(old){
  const st=inspect();
  if(st.status!=='ready'){
   return {ok:false,state:st,kind:st.status==='corrupt'?'corrupt':st.reason,message:st.message};
  }
  try{
   store.remove(old);
   return {ok:true,state:inspect()};
  }catch(err){
   const cls=classifyStorageError(err);
   if(cls.kind==='quota'||cls.kind==='restricted'){
    const failState={status:'unavailable',reason:cls.kind,message:cls.message,error:err};
    return {ok:false,state:failState,kind:cls.kind,message:cls.message};
   }
   if(cls.kind==='corrupt'){
    const next=inspect();
    return {ok:false,state:next,kind:'corrupt',message:cls.message};
   }
   return {ok:false,state:inspect(),kind:'other',message:cls.message};
  }
 }

 function exportRaw(downloadFn,filename){
  let liveRaw=null;
  try{
   liveRaw=driver.getItem(key);
  }catch(err){
   const st=makeUnavailable(err);
   return {ok:false,state:st,message:st.message};
  }
  if(liveRaw===null){
   corruptSnapshot=null;
   const next=inspect();
   return {ok:false,changed:true,state:next,message:'另一页面已清空该记录，当前状态已刷新。'};
  }
  try{
   store.read();
   corruptSnapshot=null;
   const next=inspect();
   return {ok:false,changed:true,state:next,message:'另一页面已恢复有效记录，当前状态已刷新。'};
  }catch(err){
   const cls=classifyStorageError(err);
   if(cls.kind!=='corrupt'){
    const st=makeUnavailable(err);
    return {ok:false,state:st,message:st.message};
   }
  }
  corruptSnapshot={raw:liveRaw};
  try{
   const blob=new Blob([liveRaw],{type:'text/plain;charset=utf-8'});
   downloadFn(blob,filename);
   return {ok:true,raw:liveRaw,filename,state:lastState,message:'已导出原始损坏数据，本机存储未被修改。'};
  }catch(err){
   return {ok:false,state:lastState,message:err&&err.message?err.message:'导出原始数据失败，原记录已保留。'};
  }
 }

 function reset(expectedRaw){
  let liveRaw=null;
  try{
   liveRaw=driver.getItem(key);
  }catch(err){
   const st=makeUnavailable(err);
   return {ok:false,state:st,message:st.message};
  }
  const baseline=expectedRaw!==undefined?expectedRaw:(corruptSnapshot?corruptSnapshot.raw:undefined);
  if(liveRaw===null){
   corruptSnapshot=null;
   const next=inspect();
   return {ok:false,aborted:true,reason:'already_cleared',state:next,message:'另一页面已清空该记录，未重复操作，当前状态已刷新。'};
  }
  if(baseline!==undefined&&liveRaw!==baseline){
   const next=inspect();
   return {
    ok:false,
    aborted:true,
    reason:'changed',
    state:next,
    message:next.status==='ready'
     ?'另一页面已恢复有效记录，已取消清空并刷新列表。'
     :'另一页面已修改该记录，已取消清空并刷新原始数据。'
   };
  }
  try{
   store.read();
   const next=inspect();
   return {ok:false,aborted:true,reason:'recovered',state:next,message:'该记录已恢复有效，已取消清空并刷新列表。'};
  }catch(err){
   const cls=classifyStorageError(err);
   if(cls.kind!=='corrupt'){
    const st=makeUnavailable(err);
    return {ok:false,state:st,message:st.message};
   }
  }
  try{
   driver.removeItem(key);
   corruptSnapshot=null;
   const next=inspect();
   return {ok:true,state:next,message:'已清空损坏的本机记录，现在可以重新保存。'};
  }catch(err){
   const st=makeUnavailable(err);
   return {ok:false,state:st,message:st.message};
  }
 }

 return Object.freeze({
  key,
  inspect,
  read,
  save,
  remove,
  exportRaw,
  reset,
  getState:()=>lastState
 });
}
/* @itabag-storage-guard:end */

/* Only runs on deliberate save, never during a visit or share. */
const problem=e=>classifyStorageError(e).message;
const RAW_PREVIEW_LIMIT=2000;
function renderStorageGuard(container,opts,st){
 if(!container)return;
 if(!st||st.status!=='corrupt'){
  container.hidden=true;
  container.replaceChildren();
  return;
 }
 const capturedRaw=typeof st.raw==='string'?st.raw:'';
 container.hidden=false;
 container.setAttribute('role','alert');
 container.replaceChildren();

 const title=element('strong',opts.title+'已损坏，已暂停写入','guard-title');
 const desc=element('p','为避免覆盖原数据，本项保存与删除已锁定（不影响另一项记录和当前画布编辑）。键名：','guard-desc');
 desc.append(element('code',opts.guard.key,'guard-key'));

 const details=document.createElement('details');
 details.className='guard-raw-details';
 const summary=element('summary','查看原始数据（共 '+capturedRaw.length+' 字符）');
 const pre=document.createElement('pre');
 pre.className='guard-raw-content';
 pre.textContent=capturedRaw.length>RAW_PREVIEW_LIMIT
  ?capturedRaw.slice(0,RAW_PREVIEW_LIMIT)+'\n…（已截断显示，共 '+capturedRaw.length+' 字符，请点“导出原始数据”获取完整内容）'
  :capturedRaw;
 details.append(summary,pre);

 const actions=element('div','','guard-actions');
 const confirmBox=element('div','','guard-reset-confirm');
 confirmBox.hidden=true;
 const confirmText=element('p','确认仅清空键 '+opts.guard.key+' 的损坏数据？另一项记录与当前画布内容不会受影响。');
 const confirmRow=element('div','','guard-confirm-row');

 let resetTriggerBtn;
 const exportBtn=control('导出原始数据',()=>{
  const res=opts.guard.exportRaw(HZZ.download,opts.filename);
  if(res.changed)opts.onRefresh();
  opts.onStatus(res.message);
 },'guard-export-btn');

 const cancelBtn=control('取消',()=>{
  confirmBox.hidden=true;
  if(resetTriggerBtn)resetTriggerBtn.focus();
 },'guard-reset-cancel-btn');

 const confirmBtn=control('确认清空',()=>{
  const res=opts.guard.reset(capturedRaw);
  opts.onRefresh();
  opts.onStatus(res.message);
  if(res.ok){
   const target=opts.focusAfterReset&&opts.focusAfterReset();
   if(target&&!target.hidden&&!target.disabled)target.focus();
  }else if(res.aborted&&res.state&&res.state.status==='corrupt'){
   const nextTrigger=container.querySelector('.guard-reset-trigger');
   if(nextTrigger)nextTrigger.focus();
  }
 },'guard-reset-confirm-btn dangerous');

 confirmRow.append(cancelBtn,confirmBtn);
 confirmBox.append(confirmText,confirmRow);

 resetTriggerBtn=control('清空此项损坏数据',()=>{
  confirmBox.hidden=false;
  cancelBtn.focus();
 },'guard-reset-trigger');

 actions.append(exportBtn,resetTriggerBtn);
 container.append(title,desc,details,actions,confirmBox);
}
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
    const nodeHidden=hide||n.hidden;
    if(nodeHidden&&n.tabIndex>=0){n.dataset.preTab=String(n.tabIndex);n.tabIndex=-1}
    else if(!nodeHidden&&'preTab' in n.dataset){n.tabIndex=Number(n.dataset.preTab);delete n.dataset.preTab}
   });
 });
}
document.querySelectorAll('.stage').forEach(section=>new MutationObserver(synchronizeHidden).observe(section,{attributes:true,attributeFilter:['class']}));
synchronizeHidden();

const shell=document.querySelector('.theater-root'),entry=$('stage-0');
function headerMode(){shell.classList.toggle('show-entry',entry.classList.contains('is-active'))}
new MutationObserver(headerMode).observe(entry,{attributes:true,attributeFilter:['class']});headerMode();
const planStorage=HZZ.storage('itabag.plans');
$('plan-scope').textContent=planStorage.mode==='memory'?'清单仅在本页保留，刷新后消失。':'清单保存到'+planStorage.label+'。';
const shopping=HZZ.recordStore(planStorage,'huazizai:bag:shopping:v1',12,r=>typeof r.name==='string'&&r.name.length<=24&&Number.isInteger(r.bag)&&!!BAGS[r.bag]&&Number.isInteger(r.cloth)&&!!CLOTHS[r.cloth]&&Array.isArray(r.values)&&r.values.length===7&&r.values.every(v=>typeof v==='string'&&v.length<=16)&&typeof r.cap==='number'&&typeof r.limit==='string'&&typeof r.extra==='string');
const shoppingGuard=createStorageGuard(planStorage,shopping,'huazizai:bag:shopping:v1');
let linkedPlan=null;
let inProgress=false;
const notifyPlan=s=>$('plan-status').textContent=s;
function extraCost(){
 const fee=$('shipping').value.trim(),limit=$('ceiling').value.trim();
 const allowed=s=>s===''||(/^[0-9]+([.][0-9]{1,2})?$/.test(s)&&Number(s)<=1000000);
 if(!allowed(fee)||!allowed(limit))throw Error('运费与预算请填非负金额，最多两位小数。');
 return {fee,limit}
}
function totalAmount(vals,extra,cap){const n=Number(vals[5]),cost=vals[6];return n>=cap?0:cost===''?null:(cap-n)*Math.round(Number(cost)*100)+Math.round(Number(extra)*100)}
function summaryAmount(p,extra){
 const amount=totalAmount(rawPlan(),extra.fee,p.cap);
 if(amount==null)return '填入单价后就能估算总额。';
 let msg='含运费 '+(amount/100).toFixed(2)+' 元';
 if(extra.limit!==''){
  const balance=Math.round(Number(extra.limit)*100)-amount;
  msg+='　'+(balance<0?'超出 ':'还余 ')+(Math.abs(balance)/100).toFixed(2)+' 元';
 }
 return msg
}
function syncPlanButtons(validInput){
 const st=shoppingGuard.getState();
 const blocked=!validInput||st.status!=='ready';
 $('save-plan').disabled=blocked;
 $('update-plan').disabled=blocked;
}
function updateBudget(){
 try{
  const p=calculatePlan(),extra=extraCost();
  $('buy-delta').textContent=summaryAmount(p,extra);
  syncPlanButtons(true);$('export-plan').disabled=false;
 }catch(e){$('buy-delta').textContent=e.message;syncPlanButtons(false);$('export-plan').disabled=true}
}
function planValues(){
 const p=calculatePlan(),extra=extraCost();
 return {name:$('plan-name').value.trim()||BAGS[state.bagIdx].name+' · '+p.d+' mm',bag:state.bagIdx,cloth:state.clothIdx,values:rawPlan(),limit:extra.limit,extra:extra.fee,cap:p.cap}
}
function renderPlanGuard(st){
 renderStorageGuard($('plan-storage-guard'),{
  guard:shoppingGuard,
  title:'补购清单记录',
  filename:'itabag-shopping-corrupt-raw.txt',
  onRefresh:()=>{linkedPlan=null;$('update-plan').hidden=true;listPlans();updateBudget()},
  onStatus:notifyPlan,
  focusAfterReset:()=>$('save-plan')
 },st);
}
function listPlans(){
 const list=$('saved-plans');list.replaceChildren();
 const st=shoppingGuard.inspect();
 renderPlanGuard(st);
 if(st.status!=='ready'){
  if(st.status==='corrupt'){
   $('saved-count').textContent='我的清单 · 异常';
   $('purchase-details').open=true;
  }
  syncPlanButtons(false);
  notifyPlan(st.message);
  return;
 }
 const rows=st.rows;
 $('saved-count').textContent='我的清单 · '+rows.length;
 if(!rows.length){list.append(element('p','还没有清单。把手里的数量、单价与用得上的尺寸存下来。'));return}
 rows.forEach(row=>{
  const c=element('article',''),d=element('div','','list-line'),s=element('div',''),a=element('div','','list-actions');
  const quote=totalAmount(row.values,row.extra,row.cap),need=Math.max(0,row.cap-Number(row.values[5]));
  s.append(element('b',row.name),element('small',row.values[0]+' × '+row.values[1]+' mm　·　'+row.cap+' 枚 / 缺 '+need+' 枚'),element('small',(quote===null?'未计单价':(quote/100).toFixed(2)+' 元含运费')+'　·　'+when(row.time),'saved-metrics'));d.append(s);
  a.append(control('载入重算',()=>{
   row.values.forEach((v,i)=>$(ids[i]).value=v);$('plan-name').value=row.name;$('shipping').value=row.extra;$('ceiling').value=row.limit;
   linkedPlan=row;$('update-plan').hidden=false;
   if(state.step===1||state.step===4){state.bagIdx=row.bag;state.clothIdx=row.cloth;workingId=-1;renderChoices();if(state.step===4)buildCard()}
   paintPlan();updateBudget();notifyPlan('已载入「'+row.name+'」，请修改数量或单价后重算。');toast('已载入「'+row.name+'」');
   planner.scrollTop=0;
  },'load-plan'));
  a.append(control('对比当前',()=>{
   const p=paintPlan();if(!p)return;
   try{
    const now=totalAmount(rawPlan(),extraCost().fee,p.cap),diff=p.cap-row.cap;
    const money=quote==null||now==null?'请补齐单价后比较。':now===quote?'补购金额相同。':'本次'+(now<quote?'省 ':'多付 ')+(Math.abs(now-quote)/100).toFixed(2)+' 元。';
    notifyPlan('与「'+row.name+'」相比，'+(diff===0?'可放数量相同。':'当前'+(diff<0?'少放 ':'多放 ')+Math.abs(diff)+' 枚。')+money);
   }catch(e){notifyPlan(e.message)}
  },'compare-plan'));
  deliberateDelete(a,()=>{
   const res=shoppingGuard.remove(row);
   if(res.ok){
    if(linkedPlan?.id===row.id){linkedPlan=null;$('update-plan').hidden=true}
    listPlans();updateBudget();notifyPlan('清单已删除。');
   }else{
    if(res.kind==='corrupt'){listPlans();updateBudget()}
    notifyPlan(res.message);
   }
  });
  c.append(d,a);list.append(c)
 });
}
function writePlan(update){
 if(update&&!linkedPlan)return;
 let values;
 try{values=planValues()}catch(e){notifyPlan(problem(e));return}
 const res=shoppingGuard.save(values,update?linkedPlan:null);
 if(res.ok){
  linkedPlan=res.record;$('update-plan').hidden=false;listPlans();updateBudget();
  notifyPlan('已存「'+res.record.name+'」。没有保存徽章照片。');
 }else{
  if(res.kind==='corrupt'){listPlans();updateBudget()}
  notifyPlan(res.message);
 }
}
$('save-plan').onclick=()=>writePlan(false);$('update-plan').onclick=()=>writePlan(true);
planner.addEventListener('input',updateBudget);
planner.addEventListener('click',e=>{if(e.target.closest('[data-mm],#restore-plan'))updateBudget()});
document.querySelectorAll('.plan-open').forEach(b=>b.addEventListener('click',()=>{
 notifyPlan('');listPlans();updateBudget()
}));
$('saved-count').onclick=()=>{$('purchase-details').open=true;$('saved-plans').scrollIntoView({block:'start'})};


/* Original illustrations. Each plate is constructed at runtime and never leaves this page. */
const {prints,drawEdition}=window.HZZEditions;


const formations=[
 [[-184,-140,102,-8],[35,-136,86,7],[208,-72,96,9],[-148,90,112,3],[103,129,121,-7]],
 [[-176,-139,91,-8],[4,-121,101,12],[191,-142,88,8],[-143,80,111,-5],[109,108,122,7]],
 [[-198,-96,114,-12],[68,-157,86,9],[211,-33,96,-8],[-54,55,122,-11],[163,153,89,4]],
 [[-221,-124,91,-8],[0,-124,91,0],[221,-124,91,8],[-221,124,91,8],[0,124,91,0],[221,124,91,-8]],
 [[-218,0,83,-8],[-103,-177,79,0],[103,-177,79,5],[218,0,83,10],[0,177,87,-3],[0,-14,110,0]],
 [[-168,-141,104,0],[139,-138,121,7],[-145,123,123,-5],[160,116,99,-2]]
];
formations.push(
 [[-200,-114,95,-8],[0,-70,98,0],[200,-114,95,8],[-108,123,102,6],[108,123,102,-6]],
 [[-191,-125,96,-7],[22,-150,95,4],[206,-47,88,9],[-162,102,112,0],[68,124,104,-4]]
);
const arrangements=['踏浪五枚','林间五枚','错落五枚','双排六枚','环绕六枚','对角四枚','花冠五枚','逐风五枚'];
let clubId=0,formationId=0,clubShelf=new Map(),workingId=-1;
function captureBag(){
 return {charm:state.charm||0,bow:state.bow||0,bagIdx:state.bagIdx,clothIdx:state.clothIdx,badges:state.badges.map(b=>({...b})),selected:state.selected,design:workingId};
}
function rememberCurrent(){if(state.badges.length)clubShelf.set(workingId,captureBag())}
function assignBag(v,record=true){
 if(record)checkpoint();
 imageReadSeq++;
 canvas.classList.remove('is-dragging');
 state.charm=v.charm||0;state.bow=v.bow||0;syncBow();state.bagIdx=v.bagIdx;state.clothIdx=v.clothIdx;state.badges=v.badges;state.selected=v.selected;workingId=v.design;state.card=null;state.drag=null;
 renderChoices();$('badge-themes').close();$('back-original').hidden=!clubShelf.has(-1)||workingId===-1;goStep(v.badges.length?3:2);
}
function restorePersonal(){
 const prev=clubShelf.get(-1);if(!prev)return;
 rememberCurrent();assignBag(prev);toast('已恢复原先的照片与摆法')
}
function clubBadges(){
 return formations[formationId].map(([x,y,r,rot],i)=>({img:drawEdition(clubId,i%4,485,true),x:540+x,y:785+y,r:Math.min(r,MAX_R),rot}))
}
function makeBagPreview(){
 const style=prints[clubId],sample=$('club-board'),q=sample.getContext('2d');
 q.fillStyle=style.ink[0];q.fillRect(0,0,720,530);q.save();q.translate(360,265);q.scale(.85,.85);q.translate(-540,-785);
 dressWindow(q,L.win,style);
 clubBadges().forEach(b=>drawBadge(q,b,false));q.restore();
 $('club-name').textContent=style.name;$('club-badge').textContent=arrangements[formationId];
 $('club-caption').textContent=style.saying;
 $('return-mine').hidden=!clubShelf.has(-1)&&!(workingId===-1&&state.badges.length);
 $('club-options').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===clubId)));
 $('club-use').textContent=clubShelf.has(clubId)&&formationId===clubId?'接着摆这套':'用这套试摆';
}
function dressWindow(ctx,w,f){
 if(!f)return;
 ctx.save();ctx.fillStyle=f.ink[3];ctx.fillRect(w.x,w.y,w.w,w.h);ctx.lineWidth=2;
 if(f.name==='行星剧场'){
  ctx.fillStyle='#23213e';ctx.fillRect(w.x,w.y,w.w,w.h);
  for(let n=0;n<120;n++){ctx.fillStyle='#f4d990';ctx.fillRect(w.x+((60+n*145.35)%w.w),w.y+((14+n*117.5)%w.h),2+n%5,2+n%5)}
 }else{
  ctx.strokeStyle=f.ink[1]+'49';
  for(let i=-18;i<26;i++){ctx.beginPath();ctx.moveTo(w.x+i*38,w.y);ctx.lineTo(w.x+i*38+450,w.y+w.h);ctx.moveTo(w.x+i*38,w.y);ctx.lineTo(w.x+i*38-450,w.y+w.h);ctx.stroke()}
 }
 ctx.restore()
}
function decorateBag(ctx,f){
 if(!f)return;
 ctx.save();ctx.fillStyle=f.ink[1];ctx.fillRect(87,276,157,5);
 ctx.font='bold 20px Georgia';ctx.textAlign='left';ctx.fillStyle=f.ink[0];ctx.fillText(f.en,88,321,289);
 ctx.textAlign='right';ctx.fillStyle=f.ink[0];ctx.font='italic 31px Georgia';ctx.fillText('Vol. 0'+(workingId+1),984,116);
 for(let i=0;i<4;i++){
  ctx.fillStyle=f.ink[i];ctx.beginPath();ctx.arc(827+i*44,220,17,0,Math.PI*2);ctx.fill()
 }
 ctx.strokeStyle='#e8c07e';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(880,426);ctx.bezierCurveTo(985,393,968,558,932,547);ctx.stroke();
 ctx.fillStyle='#df9b32';ctx.beginPath();
 for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?19:40;ctx.lineTo(932+Math.cos(a)*r,559+Math.sin(a)*r)}
 ctx.closePath();ctx.fill();ctx.strokeStyle='#a96634';ctx.lineWidth=1.5;ctx.stroke();ctx.restore()
}
let clubOptionsReady=false;
function ensureClubOptions(){
 if(clubOptionsReady)return;
 clubOptionsReady=true;
 prints.forEach((f,i)=>{
  const button=control('',()=>{clubId=formationId=i;makeBagPreview();$('badge-themes').scrollTop=0});
  button.dataset.club=i;button.append(element('b',f.name),element('small',f.en));const row=element('span','','coin-list');
  for(let j=0;j<4;j++)row.append(drawEdition(i,j,132,true));
  button.append(row);$('club-options').append(button)
 });
}
$('open-club').onclick=()=>{ensureClubOptions();clubId=workingId<0?0:workingId;formationId=clubId;rememberCurrent();makeBagPreview();webOutput.open($('badge-themes'));$('badge-themes').scrollTop=0};
$('club-turn').onclick=()=>{formationId=(formationId+1)%formations.length;makeBagPreview()};
$('club-use').onclick=()=>{
 const item=prints[clubId];rememberCurrent();const candidate=clubShelf.get(clubId),position=formations[formationId];
 const next=candidate?{...candidate,badges:candidate.badges.map(b=>({...b}))}:{bagIdx:item.bag,clothIdx:item.cloth,badges:clubBadges(),selected:0,design:clubId};
 if(candidate&&formationId!==clubId){
  next.badges.forEach((b,i)=>{if(i<position.length){const [x,y,r,rot]=position[i];Object.assign(b,{x:540+x,y:785+y,r:Math.min(r,MAX_R),rot})}})
 }
 assignBag(next)
};
$('return-mine').onclick=$('back-original').onclick=restorePersonal;
$('badge-themes').querySelector('.close-studio').onclick=()=>$('badge-themes').close();

const edits=HZZ.history(24),transfer=$('bag-transfer'),message=$('bag-message');
const controls=[];
function refreshEdits(){
 for(const bar of controls){
  bar.children[0].disabled=!edits.canUndo;
  bar.children[1].disabled=!edits.canRedo;
 }
}
function checkpoint(before=captureBag()){
 edits.record(before);refreshEdits();
}
function travel(direction){
 if(state.drag)return;
 const next=edits[direction](captureBag());
 if(next)assignBag(next,false);
 refreshEdits();
}
function openTransfer(){
 message.textContent='';
 $('bag-export').disabled=!state.badges.length;
 $('bag-new').hidden=!state.badges.length;
 $('bag-title').value='';
 listBags();
 openDialog(transfer);
 transfer.scrollTop=0;
}
const layerPanel=$('layer-panel'),layerActions=Array.from($('layer-actions').children);
const layerNudgeButtons=Array.from(document.querySelectorAll('#layer-nudge button[data-nudge]'));
const canvasStatus=$('canvas-status');
function announceCanvas(msg){
 if(canvasStatus)canvasStatus.textContent=msg;
}
function badgeBounds(badge){
 const margin=badge.r*0.42;
 return {
  minX:L.win.x+margin,
  maxX:L.win.x+L.win.w-margin,
  minY:L.win.y+margin,
  maxY:L.win.y+L.win.h-margin
 };
}
function moveSelectedBadge(dx,dy){
 const badge=state.selected>=0?state.badges[state.selected]:null;
 if(!badge){
  const msg='请先选择一枚吧唧。';
  announceCanvas(msg);
  return msg;
 }
 const prevX=badge.x,prevY=badge.y;
 const nextX=clamp(prevX+dx,L.win.x+badge.r*0.42,L.win.x+L.win.w-badge.r*0.42);
 const nextY=clamp(prevY+dy,L.win.y+badge.r*0.42,L.win.y+L.win.h-badge.r*0.42);
 if(Math.abs(nextX-prevX)<0.01&&Math.abs(nextY-prevY)<0.01){
  const msg='第 '+(state.selected+1)+' 层吧唧已到达透明窗边缘。';
  announceCanvas(msg);
  return msg;
 }
 checkpoint();
 badge.x+=dx;
 badge.y+=dy;
 clampBadge(badge);
 state.card=null;
 paintPreview();
 syncUI();
 const dir=dx<0?'左移':dx>0?'右移':dy<0?'上移':'下移';
 const msg='第 '+(state.selected+1)+' 层吧唧已'+dir+'，位置 ('+Math.round(badge.x)+', '+Math.round(badge.y)+')。';
 announceCanvas(msg);
 return msg;
}
const bagCanvasEl=$('bag-canvas');
if(bagCanvasEl){
 bagCanvasEl.addEventListener('keydown',function(event){
  if(state.step!==2&&state.step!==3)return;
  const key=event.key;
  const handled=['Enter',' ','[',']','PageUp','PageDown','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  if(!handled.includes(key))return;
  event.preventDefault();
  const count=state.badges.length;
  if(!count){
   announceCanvas('当前没有吧唧，请先添加吧唧。');
   return;
  }
  if(key==='Enter'||key===' '){
   if(state.selected<0||!state.badges[state.selected]){
    state.selected=count-1;
    syncUI();
    paintPreview();
   }
   announceCanvas('已选中第 '+(state.selected+1)+' / '+count+' 枚吧唧，可用方向键移动位置。');
   return;
  }
  if(key==='['||key==='PageUp'){
   state.selected=state.selected<0?count-1:(state.selected-1+count)%count;
   syncUI();
   paintPreview();
   announceCanvas('已切换到第 '+(state.selected+1)+' / '+count+' 枚吧唧。');
   return;
  }
  if(key===']'||key==='PageDown'){
   state.selected=state.selected<0?0:(state.selected+1)%count;
   syncUI();
   paintPreview();
   announceCanvas('已切换到第 '+(state.selected+1)+' / '+count+' 枚吧唧。');
   return;
  }
  if(state.selected<0||!state.badges[state.selected]){
   state.selected=count-1;
   syncUI();
   paintPreview();
  }
  const step=event.shiftKey?4:16;
  if(key==='ArrowUp')moveSelectedBadge(0,-step);
  else if(key==='ArrowDown')moveSelectedBadge(0,step);
  else if(key==='ArrowLeft')moveSelectedBadge(-step,0);
  else if(key==='ArrowRight')moveSelectedBadge(step,0);
 });
}
const syncTone=HZZ.toneControl($('layer-tone'),tone=>{
 const badge=state.badges[state.selected];
 if(!badge)return;
 checkpoint();badge.tone=tone;state.card=null;paintPreview();renderLayers();
});
// Fit the full metal rim in the display window, including on rounded corners.
function badgeLayout(count,mode){
 const {x,y,w,h}=L.win;
 const points=[];
 for(let i=0;i<count;i++){
  let dx=0,dy=0;
  if(mode===1&&count>1){
   const angle=2*Math.PI*i/count-(count===2?.65:Math.PI/2);
   dx=209*Math.cos(angle);dy=177*Math.sin(angle);
  }else if(mode===2){
   const cols=Math.ceil(count/2);
   const col=Math.floor(i/2);
   dx=(col-(cols-1)/2)*215;
   dy=(col-(cols-1)/2)*-57+(2*col+1<count?(i%2?108:-108):0);
  }else{
   const cols=count<=3?count:Math.ceil(count/2);
   const row=i<cols?0:1;
   dx=(i-row*cols-((row?count-cols:cols)-1)/2)*(cols===2?284:211);
   dy=count<=3?0:row?121:-121;
  }
  points.push({x:Math.round(x+w/2+dx),y:Math.round(y+h/2+dy)});
 }
 let radius=MAX_R;
 for(const a of points){
  radius=Math.min(radius,a.x-x,x+w-a.x,a.y-y,y+h-a.y);
  for(const b of points)if(a!==b)radius=Math.min(radius,Math.hypot(a.x-b.x,a.y-b.y)/2);
 }
 const r=Math.max(MIN_R,Math.floor((radius-9)/1.04));
 return points.map(item=>({...item,r}));
}
function applyArrangement(mode,fill){
 if(!state.badges.length||state.drag)return;
 const seed=state.badges[state.selected];
 if(fill&&!seed)return;
 checkpoint();
 if(fill)while(state.badges.length<MAX_BADGES)state.badges.push({...seed});
 badgeLayout(state.badges.length,mode).forEach((pos,i)=>Object.assign(state.badges[i],pos));
 state.card=null;
 closeDialog(layerPanel);syncUI();schedulePaint();
}
function renderArrangement(){
 const n=state.badges.length,box=$('arrange-options');
 $('arrange-box').hidden=!n;
 if(!n)return;
 $('arrange-hint').textContent=n===1?'单枚可居中放大，也可以复制选中的图铺满六枚。':n+' 枚徽章 · 点选构图调整大小和位置，保留角度与滤镜。';
 box.replaceChildren();
 const cloth=ensureTextile(CLOTHS[state.clothIdx]);
 (n===1?['居中']:['齐列',n===2?'对角':'环绕',n===2?'竖排':'阶梯']).forEach((label,mode)=>{
  const button=document.createElement('button'),sample=document.createElement('canvas');
  sample.width=224;sample.height=190;
  const c=sample.getContext('2d');
  c.scale(1/3,1/3);c.fillStyle=cloth.tile?c.createPattern(cloth.tile,'repeat'):cloth.fill;
  c.fillRect(0,0,L.win.w,L.win.h);
  if(cloth.plaid)drawPlaid(c,{x:0,y:0,w:L.win.w,h:L.win.h});
  c.translate(-L.win.x,-L.win.y);
  badgeLayout(n,mode).forEach((pos,i)=>drawBadge(c,{...state.badges[i],...pos},false,false));
  button.append(sample,label);button.onclick=()=>applyArrangement(mode,false);box.append(button);
 });
 const fill=$('fill-six');
 fill.hidden=n>=MAX_BADGES||!state.badges[state.selected];
 fill.textContent='复制选中图 '+(MAX_BADGES-n)+' 次，齐列成六枚';
 fill.onclick=()=>applyArrangement(0,true);
}
const outfits=[
 ['午夜星邮',1,3,3,2,1],
 ['樱桃汽水',0,4,2,3,2],
 ['青瓷听雨',2,5,5,6,0],
 ['莓果野餐',2,2,1,4,2],
 ['黑糖奶霜',1,1,4,1,0],
 ['晴空来信',0,0,6,5,1]
];
let lookIndex=0;
function outfitModel(){
 const [,bagIdx,clothIdx,bow,charm,mode]=outfits[lookIndex];
 const snapshot=captureBag();
 if(!$('keep-layout').checked){
  const layout=badgeLayout(snapshot.badges.length,mode);
  snapshot.badges.forEach((badge,i)=>Object.assign(badge,layout[i]));
 }
 return {...snapshot,bagIdx,clothIdx,bow,charm,design:-1};
}
function showLook(){
 if(!state.badges.length)return;
 const model=outfitModel(),preview=$('look'),ctx=preview.getContext('2d');
 preview.width=540;
 ctx.scale(.56,.56);ctx.translate(-58,-110);
 drawScene(ctx,{},model);
 $('look-info').textContent=[BAGS[model.bagIdx].name,CLOTHS[model.clothIdx].name,ribbons[Math.ceil(model.bow/2)][0]+'结',charms[Math.ceil(model.charm/2)]].join(' · ');
 $('wear').textContent='应用「'+outfits[lookIndex][0]+'」';
 Array.from($('look-options').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===lookIndex)));
}
outfits.forEach(([name],i)=>{
 const b=document.createElement('button');
 b.textContent=name;b.onclick=()=>{lookIndex=i;showLook()};
 $('look-options').append(b);
});
$('outfit').ontoggle=()=>{if($('outfit').open)showLook()};
$('keep-layout').onchange=showLook;
$('wear').onclick=()=>{
 if(!state.badges.length||state.drag)return;
 const next=outfitModel();
 closeDialog(layerPanel);assignBag(next);
};
function renderLayers(){
 ensurePickers(layerPanel);
 $('outfit').open=false;
 renderArrangement();
 $('layer-tone').hidden=!state.badges[state.selected];
 $('layer-tone').style.display=state.badges[state.selected]?'flex':'none';
 syncTone(state.badges[state.selected]?.tone);
 const list=$('layer-list'),top=state.badges.length-1;
 list.replaceChildren();
 for(let i=top;i>=0;i--){
  const b=state.badges[i],btn=document.createElement('button');
  const pic=document.createElement('canvas');pic.width=pic.height=88;
  const ctx=pic.getContext('2d');ctx.translate(44,44);ctx.rotate(b.rot*Math.PI/180);
  HZZ.drawImageFrame(ctx,HZZ.toned(b.img,b.tone),-44,-44,88,88);
  const meta=document.createElement('small');
  meta.textContent=Math.round(b.r/BASE_R*100)+'% · '+b.rot+'°';
  btn.append(pic,'第 '+(i+1)+' 层'+(i===top?' · 顶层':i===0?' · 底层':''),meta);
  btn.setAttribute('aria-pressed',String(state.selected===i));
  btn.onclick=()=>{
   state.selected=i;syncUI();paintPreview();renderLayers();
   list.children[top-i].focus({preventScroll:true});
  };
  list.append(btn);
 }
 const i=state.selected;
 layerActions.forEach((btn,n)=>{
  const to=[top,i+1,i-1,0][n];
  btn.disabled=i<0||to===i||to<0||to>top;
  btn.onclick=()=>{
   checkpoint();state.badges=HZZ.reorder(state.badges,i,to);state.selected=to;
   state.card=null;syncUI();paintPreview();renderLayers();
   list.children[top-to].scrollIntoView({block:'nearest'});
  };
 });
 const selectedBadge=i>=0?state.badges[i]:null;
 const bounds=selectedBadge?badgeBounds(selectedBadge):null;
 const nudgeMap={
  up:{dx:0,dy:-16,atEdge:bounds?selectedBadge.y<=bounds.minY+0.5:true},
  down:{dx:0,dy:16,atEdge:bounds?selectedBadge.y>=bounds.maxY-0.5:true},
  left:{dx:-16,dy:0,atEdge:bounds?selectedBadge.x<=bounds.minX+0.5:true},
  right:{dx:16,dy:0,atEdge:bounds?selectedBadge.x>=bounds.maxX-0.5:true}
 };
 layerNudgeButtons.forEach(btn=>{
  const dir=btn.dataset.nudge;
  const spec=nudgeMap[dir];
  btn.disabled=!selectedBadge||spec.atEdge;
  btn.onclick=()=>{
   const msg=moveSelectedBadge(spec.dx,spec.dy);
   renderLayers();
   $('layer-state').textContent=msg;
   if(!btn.disabled){
    btn.focus({preventScroll:true});
   }else{
    const fallback=layerNudgeButtons.find(b=>!b.disabled)||$('layer-done');
    if(fallback)fallback.focus({preventScroll:true});
   }
  };
 });
 $('layer-state').textContent=top<0?'添加徽章后就能调整图层。':i<0?'请选择一枚徽章。':'当前选中第 '+(i+1)+' 层，共 '+(top+1)+' 层。';
}
$('layer-done').onclick=()=>closeDialog(layerPanel);
for(const step of [2,3]){
 const bar=document.createElement('div');
 bar.className='bag-edit';
 bar.innerHTML='<button>撤销</button><button>重做</button><button>工程</button><button>排版</button>';
 bar.children[0].onclick=()=>travel('undo');
 bar.children[1].onclick=()=>travel('redo');
 bar.children[2].onclick=openTransfer;
 bar.children[3].onclick=()=>{if(!state.drag){renderLayers();openDialog(layerPanel);layerPanel.scrollTop=0}};
 $('stage-'+step).append(bar);controls.push(bar);
}
refreshEdits();
const entryButton=document.createElement('button');
entryButton.className='hz-action';entryButton.id='resume-bag';
entryButton.textContent='我的痛包 · 打开工程';
entryButton.onclick=openTransfer;
$('open-club').after(entryButton);
const validIndex=(v,list)=>Number.isInteger(v)&&v>=0&&v<list.length;
const validBag=v=>v&&(v.charm===undefined||(Number.isInteger(v.charm)&&v.charm>=0&&v.charm<=6))&&(v.bow===undefined||(Number.isInteger(v.bow)&&v.bow>=0&&v.bow<=6))&&validIndex(v.bagIdx,BAGS)&&validIndex(v.clothIdx,CLOTHS)&&
 (v.design===-1||validIndex(v.design,prints))&&Array.isArray(v.badges)&&v.badges.length>=1&&v.badges.length<=MAX_BADGES&&
 v.badges.every(b=>b&&[b.x,b.y,b.r,b.rot].every(Number.isFinite)&&b.x>=0&&b.x<=CARD_W&&b.y>=0&&b.y<=CARD_H&&
 b.r>=MIN_R&&b.r<=MAX_R&&Math.abs(b.rot)<=14&&HZZ.validTone(b.tone)&&typeof b.png==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(b.png));
const codec=HZZ.projectFile('itabag',1,validBag,16*1024*1024);
const bagStorage=HZZ.storage('itabag.designs');
const library=HZZ.recordStore(bagStorage,'huazizai:bag:designs:v1',6,row=>typeof row.name==='string'&&row.name.length<=24&&validBag(row));
const libraryGuard=createStorageGuard(bagStorage,library,'huazizai:bag:designs:v1');
$('bag-scope').textContent=(bagStorage.mode==='memory'?'仅本页保留，刷新前请下载工程。':'保存到'+bagStorage.label+'。')+'最多 6 套，徽章为压缩副本。';
function renderBagGuard(st){
 renderStorageGuard($('bag-storage-guard'),{
  guard:libraryGuard,
  title:'痛包作品记录',
  filename:'itabag-designs-corrupt-raw.txt',
  onRefresh:()=>{clearReview();listBags()},
  onStatus:s=>{message.textContent=s},
  focusAfterReset:()=>!$('bag-new').hidden&&!$('bag-keep').disabled?$('bag-keep'):$('bag-dismiss')
 },st);
}
function listBags(){
 const list=$('bag-records');
 list.replaceChildren();
 const st=libraryGuard.inspect();
 renderBagGuard(st);
 if(st.status!=='ready'){
  $('bag-count').textContent=st.status==='corrupt'?'异常 / 6':'不可用';
  $('bag-keep').disabled=true;
  message.textContent=st.message;
  return;
 }
 const rows=st.rows;
 $('bag-count').textContent=rows.length+' / 6';
 $('bag-keep').disabled=rows.length>=6;
 for(const row of rows){
  const entry=element('article',''),desc=element('div',''),img=new Image();
  img.alt='';img.src=row.badges.at(-1).png;
  desc.append(element('b',row.name),element('small',row.badges.length+' 枚 · '+when(row.time)));
  desc.append(control('打开副本',()=>{
   clearReview();message.scrollIntoView({block:'nearest'});
   reviewBag(row,requestId);
  }));
  deliberateDelete(desc,()=>{
   const res=libraryGuard.remove(row);
   if(res.ok){
    clearReview();listBags();message.textContent='已删除这套收藏，当前编辑内容不变。';
   }else{
    if(res.kind==='corrupt')listBags();
    message.textContent=res.message;
   }
  });
  entry.append(img,desc);list.append(entry);
 }
}
$('bag-keep').onclick=()=>{
 const {bow,charm,bagIdx,clothIdx,design,badges}=captureBag();
 const name=$('bag-title').value.trim()||BAGS[bagIdx].name;
 const res=libraryGuard.save({name,bow,charm,bagIdx,clothIdx,design,badges:badges.map(b=>badgeCopy(b,192))});
 if(res.ok){
  listBags();message.textContent='已保存到'+bagStorage.label+'。';
 }else{
  if(res.kind==='corrupt')listBags();
  message.textContent=res.message;
 }
};
function badgeCopy({img,x,y,r,rot,tone},limit=640){
 const square=document.createElement('canvas');
 square.width=square.height=Math.min(limit,img.width,img.height);
 HZZ.drawImageFrame(square.getContext('2d'),img,0,0,square.width,square.height);
 return {x,y,r,rot,tone,png:square.toDataURL('image/png')};
}
$('bag-export').onclick=async()=>{
 try{
  const {bow,charm,bagIdx,clothIdx,design,badges}=captureBag();
  const file=await codec.encode({bow,charm,bagIdx,clothIdx,design,badges:badges.map(b=>badgeCopy(b))});
  HZZ.download(file,BAGS[bagIdx].name+'.itabag.json');
  message.textContent='已请求下载工程。图片仅保留方形副本，请保管原图。';
 }catch(e){message.textContent=e.message}
};
let pending,requestId=0;
function clearReview(){
 requestId++;pending=null;$('bag-review').hidden=true;
 $('bag-sample').width=312;
}
transfer.addEventListener('close',clearReview);
$('bag-dismiss').onclick=()=>transfer.close();
$('bag-open').onclick=()=>{clearReview();message.textContent='';$('bag-file').value='';$('bag-file').click()};
$('bag-file').onchange=async event=>{
 const file=event.target.files[0];
 if(!file)return;
 clearReview();const token=requestId;
 message.textContent='正在校验工程…';
 try{
  const data=await codec.decode(file);
  if(token===requestId)await reviewBag(data,token);
 }catch(e){if(token===requestId)message.textContent=e.message}
};
async function reviewBag({bow=0,charm=0,bagIdx,clothIdx,design,badges},token){
 try{
  const layers=[];
  for(const {x,y,r,rot,tone,png} of badges){
   const head=atob(png.slice(22,54));
   const dims=new DataView(Uint8Array.from(head,c=>c.charCodeAt(0)).buffer);
   const size=dims.getUint32(16);
   if(!size||size>640||size!==dims.getUint32(20))throw Error('图片尺寸不符合工程要求。');
   const img=new Image();img.src=png;await img.decode();
   if(token!==requestId)return;
   if(img.width!==size||img.height!==size)throw Error('徽章图片无效。');
   layers.push({img,x,y,r,rot,tone});
  }
  const ctx=$('bag-sample').getContext('2d');
  const fabric=ensureTextile(CLOTHS[clothIdx]);
  ctx.save();
  ctx.scale(.39,.39);
  ctx.fillStyle=fabric.tile?ctx.createPattern(fabric.tile,'repeat'):fabric.fill;
  ctx.fillRect(0,0,800,621);
  if(fabric.plaid)drawPlaid(ctx,{x:0,y:0,w:800,h:621});
  ctx.restore();
  ctx.translate(156,121);ctx.scale(.39,.39);ctx.translate(-540,-785);
  layers.forEach(layer=>drawBadge(ctx,layer,false,false));
  pending={bow,charm,bagIdx,clothIdx,design,badges:layers,selected:layers.length-1};
  message.textContent=BAGS[bagIdx].name+' · '+CLOTHS[clothIdx].name+' · '+layers.length+' 枚徽章 · '+ribbons[Math.ceil(bow/2)][0]+(bow?(bow%2?'左结':'右结'):'')+' · '+charms[Math.ceil(charm/2)]+(charm?(charm%2?'左挂':'右挂'):'')+'。打开后可撤销。';
  $('bag-review').hidden=false;
  $('bag-confirm').focus();
 }catch(e){if(token===requestId)message.textContent=e.message}
};
$('bag-confirm').onclick=()=>{
 if(!pending)return;
 const next=pending;rememberCurrent();transfer.close();assignBag(next);
};
const editionNumber=Number(new URLSearchParams(location.search).get('edition'));
if(!globalThis.HZZ_PROFILE&&!location.hash&&Number.isInteger(editionNumber)&&editionNumber>=1&&editionNumber<=prints.length){
 window.addEventListener('load',()=>{
  goStep(1);
  $('open-club').click();clubId=formationId=editionNumber-1;makeBagPreview();$('badge-themes').scrollTop=0;
 },{once:true});
}
if(!globalThis.HZZ_PROFILE&&location.hash.startsWith('#work='))window.addEventListener('load',()=>{
 const id=new URLSearchParams(location.hash.slice(1)).get('work');
 goStep(1);openTransfer();
 const st=libraryGuard.inspect();
 if(st.status==='ready'){
  const row=st.rows.find(item=>item.id===id);
  if(row)reviewBag(row,requestId);
  else message.textContent='没有找到这套搭配，可能已经移除。';
 }else{
  message.textContent=st.message;
 }
},{once:true});

})();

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
  var CLOTHS = [
    { id: 'clear', name: '透明痛布', fill: 'rgba(252,248,240,0.58)', plaid: false },
    { id: 'cream', name: '米白痛布', fill: '#EFE7D8', plaid: false },
    { id: 'plaid', name: '格纹痛布', fill: '#F2EADA', plaid: true }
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

  var state = { step: 0, bagIdx: 0, clothIdx: 0, badges: [], selected: -1, drag: null, card: null };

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

  
  function bringToFront(index) {
    if (index === state.badges.length - 1) return index;
    var badge = state.badges.splice(index, 1)[0];
    state.badges.push(badge);
    return state.badges.length - 1;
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

  function drawBadge(ctx, badge, isSelected, isDragging) {
    var r = badge.r;
    ctx.save();
    ctx.translate(badge.x, badge.y);
    ctx.rotate((badge.rot * Math.PI) / 180);
    if (isDragging) ctx.scale(1.035, 1.035);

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
      ctx.drawImage(badge.img, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = '#E3D9C9';
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    var gloss = ctx.createLinearGradient(-r, -r, r * 0.6, r);
    gloss.addColorStop(0, 'rgba(255,255,255,0.32)');
    gloss.addColorStop(0.44, 'rgba(255,255,255,0.05)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.985, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(2, r * 0.055);
    ctx.strokeStyle = 'rgba(253,251,246,0.92)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r + r * 0.05, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, r * 0.03);
    ctx.strokeStyle = isSelected ? '#A93B2F' : 'rgba(90,84,76,0.5)';
    ctx.stroke();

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

  function drawScene(ctx, options) {
    var bag = BAGS[state.bagIdx];
    var cloth = CLOTHS[state.clothIdx];
    var showSelection = Boolean(options && options.showSelection);
    var collection=workingId<0?null:prints[workingId];
    if(collection&&collection.bag===state.bagIdx)bag={...bag,body:collection.ink[1],dark:collection.ink[0]};
    var body = L.body;
    var win = L.win;
    var handle = L.handle;
    var i;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    
    ctx.fillStyle = '#F6F2EA';
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    ctx.strokeStyle = '#B8AF9F';
    ctx.lineWidth = 2;
    ctx.strokeRect(L.borderOuter, L.borderOuter, CARD_W - L.borderOuter * 2, CARD_H - L.borderOuter * 2);
    ctx.strokeStyle = '#CFC8BC';
    ctx.lineWidth = 1;
    ctx.strokeRect(L.borderInner, L.borderInner, CARD_W - L.borderInner * 2, CARD_H - L.borderInner * 2);

    
    ctx.fillStyle = '#9C9489';
    ctx.font = '22px ' + FONT_SERIF;
    ctx.fillText('痛 包 搭 版 · 3 : 4', 88, L.eyebrowY);
    ctx.fillStyle = '#23201D';
    ctx.font = '58px ' + FONT_CALL;
    ctx.fillText(collection?collection.name:bag.name, 88, L.titleY,310);
    ctx.fillStyle = '#6E675F';
    ctx.font = '25px ' + FONT_SERIF;
    ctx.fillText(cloth.name + ' · ' + state.badges.length + ' 个吧唧', 88, L.subY);

    
    ctx.save();
    ctx.lineCap = 'round';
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

    
    ctx.save();
    roundRectPath(ctx, win.x, win.y, win.w, win.h, win.r);
    ctx.fillStyle = cloth.fill;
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
    if(collection&&collection.cloth===state.clothIdx)dressWindow(ctx,win,collection);
    if (state.badges.length) {
      for (i = 0; i < state.badges.length; i += 1) {
        drawBadge(ctx, state.badges[i], showSelection && i === state.selected, Boolean(showSelection && state.drag && state.drag.index === i));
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

    ctx.fillStyle = '#6E675F';
    ctx.font = '31px ' + FONT_SERIF;
    ctx.fillText(collection?collection.saying:'先搭一版 · 再决定买不买',88,L.lineY,818);decorateBag(ctx,collection);

    ctx.fillStyle = '#A93B2F';
    ctx.fillRect(L.seal.x, L.seal.y, L.seal.s, L.seal.s);
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '27px ' + FONT_CALL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(collection?collection.mark[0]:'痛', L.seal.x + L.seal.s / 2, L.seal.y + L.seal.s / 2 + 1);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#9C9489';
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
    var cloth = CLOTHS[state.clothIdx];
    el.miniBag.style.background = bag.body;
    el.miniHandle.style.borderColor = bag.dark;
    el.miniWindow.style.background = cloth.fill;
    el.miniWindow.style.backgroundImage = cloth.plaid
      ? 'repeating-linear-gradient(45deg, rgba(192,140,134,0.5) 0, rgba(192,140,134,0.5) 2px, transparent 2px, transparent 11px), repeating-linear-gradient(-45deg, rgba(192,140,134,0.36) 0, rgba(192,140,134,0.36) 2px, transparent 2px, transparent 11px)'
      : 'none';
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
    if (isBag) {
      swatch.style.background = BAGS[index].body;
    } else {
      swatch.style.background = CLOTHS[index].fill;
      if (CLOTHS[index].plaid) {
        swatch.style.backgroundImage = 'repeating-linear-gradient(45deg, rgba(192,140,134,0.55) 0, rgba(192,140,134,0.55) 3px, transparent 3px, transparent 17px), repeating-linear-gradient(-45deg, rgba(192,140,134,0.4) 0, rgba(192,140,134,0.4) 3px, transparent 3px, transparent 17px)';
      }
    }
    var win = document.createElement('span');
    win.className = 'swatch-window';
    win.style.background = isBag ? CLOTHS[state.clothIdx].fill : 'rgba(252,248,240,0.6)';
    swatch.appendChild(win);

    var label = document.createElement('span');
    label.textContent = isBag ? BAGS[index].name : CLOTHS[index].name;

    button.appendChild(swatch);
    button.appendChild(label);
    button.addEventListener('click', function () {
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
    if (step === 1) renderChoices();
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
    el.hint3.textContent = selected
      ? '已选中 1 个吧唧 · 共 ' + state.badges.length + ' 个：拖它，或用下面的按钮缩放、转角度'
      : '按住吧唧拖动；点选后可缩放、微调角度';
    el.hint3.classList.toggle('is-selected-hint', Boolean(selected));
  }

  function buildCard() {
    var card = document.createElement('canvas');
    card.width = CARD_W;
    card.height = CARD_H;
    var ctx = card.getContext('2d');
    drawScene(ctx, { showSelection: false });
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
    badge.r = clamp(badge.r + delta, MIN_R, MAX_R);
    clampBadge(badge);
    paintPreview();
    syncUI();
  }

  function adjustRotation(delta) {
    var badge = state.badges[state.selected];
    if (!badge) return;
    badge.rot = clamp(badge.rot + delta, -14, 14);
    paintPreview();
    syncUI();
  }

  function removeSelected() {
    if (state.selected < 0) return;
    state.badges.splice(state.selected, 1);
    state.selected = state.badges.length ? Math.min(state.selected, state.badges.length - 1) : -1;
    paintPreview();
    syncUI();
    toast('已移出这个吧唧');
  }

  

  function pointToDesign(event) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CARD_W,
      y: ((event.clientY - rect.top) / rect.height) * CARD_H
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
      state.selected = bringToFront(index);
      state.drag = {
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
    el.btnReplace = $('btn-replace');
    el.btnDelete = $('btn-delete');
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
      resizeTimer = setTimeout(relayout, 140);
    });
    window.addEventListener('orientationchange', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayout, 260);
    });
  }

  function init() {
    cacheElements();

    bindFileInput();
    bindCanvasDrag();
    bindStages();
    bindActions();
    bindViewport();
    renderChoices();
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
 const initial=document.getElementById('stage-0');
 initial.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();initial.click()}});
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
     if(i<n&&b)drawBadge(c,{img:b.img,x:dx,y:dy,r,rot:b.rot},false);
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

const shell=document.querySelector('.theater-root'),entry=$('stage-0');
function headerMode(){shell.classList.toggle('show-entry',entry.classList.contains('is-active'))}
new MutationObserver(headerMode).observe(entry,{attributes:true,attributeFilter:['class']});headerMode();
const shopping=recordStore('huazizai:bag:shopping:v1',12,r=>typeof r.name==='string'&&r.name.length<=24&&Number.isInteger(r.bag)&&!!BAGS[r.bag]&&Number.isInteger(r.cloth)&&!!CLOTHS[r.cloth]&&Array.isArray(r.values)&&r.values.length===7&&r.values.every(v=>typeof v==='string'&&v.length<=16)&&typeof r.cap==='number'&&typeof r.limit==='string'&&typeof r.extra==='string');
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
function updateBudget(){
 try{
  const p=calculatePlan(),extra=extraCost();
  $('buy-delta').textContent=summaryAmount(p,extra);
  $('save-plan').disabled=false;$('export-plan').disabled=false;
 }catch(e){$('buy-delta').textContent=e.message;$('save-plan').disabled=true;$('export-plan').disabled=true}
}
function planValues(){
 const p=calculatePlan(),extra=extraCost();
 return {name:$('plan-name').value.trim()||BAGS[state.bagIdx].name+' · '+p.d+' mm',bag:state.bagIdx,cloth:state.clothIdx,values:rawPlan(),limit:extra.limit,extra:extra.fee,cap:p.cap}
}
function listPlans(){
 const list=$('saved-plans');list.replaceChildren();
 try{
  const rows=shopping.read();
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
   deliberateDelete(a,()=>{try{shopping.remove(row);if(linkedPlan?.id===row.id){linkedPlan=null;$('update-plan').hidden=true}listPlans();notifyPlan('本机清单已删除。')}catch(e){notifyPlan(problem(e))}});
   c.append(d,a);list.append(c)
  });
 }catch(e){notifyPlan(problem(e))}
}
function writePlan(update){
 try{if(update&&!linkedPlan)return;const record=shopping.save(planValues(),update?linkedPlan:null);linkedPlan=record;$('update-plan').hidden=false;listPlans();notifyPlan('已存「'+record.name+'」。没有保存徽章照片。')}
 catch(e){notifyPlan(problem(e))}
}
$('save-plan').onclick=()=>writePlan(false);$('update-plan').onclick=()=>writePlan(true);
planner.addEventListener('input',updateBudget);
planner.addEventListener('click',e=>{if(e.target.closest('[data-mm],#restore-plan'))updateBudget()});
document.querySelectorAll('.plan-open').forEach(b=>b.addEventListener('click',()=>{
 notifyPlan('');listPlans();updateBudget()
}));
$('saved-count').onclick=()=>{$('purchase-details').open=true;$('saved-plans').scrollIntoView({block:'start'})};


/* Original illustrations. Each plate is constructed at runtime and never leaves this page. */
const prints=[
 {name:'晚风航线',en:'THE LIGHTHOUSE',paper:'night',bag:1,cloth:2,ink:['#132d46','#336c8a','#efb456','#eff0d9','#d75d43'],titles:['黎明航标','泊在湾里','潮水来信','下弦月'],sub:['沿着亮处走','让船靠岸','潮汐替我回信','等夜风经过'],mark:'晚风航线',layout:[0,1,2,3],saying:'航标、帆船、鱼与弯月，沿着夜色散开。'},
 {name:'山野菌集',en:'WOODLAND NOTES',paper:'warm',bag:2,cloth:1,ink:['#163e36','#609071','#d85037','#f8e8b8','#d4a034'],titles:['林间小伞','雨后初逢','蕨叶生长','红果点灯'],sub:['松针下藏着一把伞','湿润的木头香','回到森林的呼吸','留一串秋天'],mark:'山林拾趣',layout:[3,0,3,0],saying:'红伞、蘑菇、蕨叶与野果，像一本小小植物志。'},
 {name:'橘子汽水',en:'SODA CLUB',paper:'red',bag:0,cloth:1,ink:['#155b54','#f5b948','#e76627','#fff1cc','#89b78d'],titles:['一片阳光','冰块叮当','剥个橘子','午后三点'],sub:['留一片给夏天','汽泡向上跑','指尖的柑橘香','和朋友分一杯'],mark:'夏日有橘',layout:[2,2,0,2],saying:'鲜切橘子、汽水杯和小冰棍，像夏天的汽水摊。'},
 {name:'蓝瓷花信',en:'BLUE BOTANICA',paper:'night',bag:2,cloth:0,ink:['#163d67','#4d82ae','#aac9c6','#f5eed7','#b76c4d'],titles:['折枝一朵','青瓷瓶','花开四时','玉兰照影'],sub:['枝头初绽','小瓶插春','花砖上的风','檐下听雨'],mark:'花信如约',layout:[3,3,3,3],saying:'蓝花、瓶器和玉兰成对排列，用冷蓝与留白呼应。'},
 {name:'行星剧场',en:'ORBIT THEATRE',paper:'night',bag:1,cloth:0,ink:['#151a3e','#614b82','#d98774','#f5da9c','#8badd2'],titles:['环星','月食','北方星','沿轨道走'],sub:['在星环上散步','月亮藏了一半','先找那颗亮星','和重力玩一会'],mark:'银河散步',layout:[1,1,0,1],saying:'星体与轨道围成六角星阵，中心留给最爱的一枚。'},
 {name:'窗边电台',en:'JAZZ AT DUSK',paper:'red',bag:0,cloth:2,ink:['#431f32','#973f52','#f7a36c','#ffecd0','#446c6d'],titles:['晚间唱片','旧收音机','咖啡续杯','一卷旧歌'],sub:['转到唱片的背面','调到熟悉的频率','窗外的天色暗了','再听一次副歌'],mark:'日落电台',layout:[1,2,1,2],saying:'唱片、收音机、咖啡杯与磁带，复古红配小格纹。'}
];
const sketchArchive=new Map();
function drawEdition(index,face,edge=740,medal=false){
 const code=[index,face,edge,medal].join('/');
 if(sketchArchive.has(code))return sketchArchive.get(code);
 const art=document.createElement('canvas');art.width=art.height=edge;
 const c=art.getContext('2d');c.scale(edge/600,edge/600);c.lineCap='round';c.lineJoin='round';
 const p=prints[index],[A,B,C,D,E]=p.ink,T=2*Math.PI;
 function draw(fill,stroke,w=1){if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}}
 function rect(x,y,w,h,col,r=0,stroke,width=2){c.beginPath();c.roundRect(x,y,w,h,r);draw(col,stroke,width)}
 function oval(x,y,rx,ry,col,stroke,w=2,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,T);draw(col,stroke,w)}
 function circle(x,y,r,col,stroke,w=2){oval(x,y,r,r,col,stroke,w)}
 function curve(shape,fill,stroke,w=2){const path=new Path2D(shape);if(fill){c.fillStyle=fill;c.fill(path)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(path)}}
 function line(x,y,u,v,col,w=3){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);draw(null,col,w)}
 function around(x,y,angle,fn){c.save();c.translate(x,y);c.rotate(angle);fn();c.restore()}
 function spark(x,y,r,col){c.beginPath();for(let i=0;i<8;i++){const a=i*T/8,l=r*(i%2?.22:1);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();draw(col)}
 function leaf(x,y,r,theta,fill){around(x,y,theta,()=>{c.scale(r/100,r/100);curve('M 0 0 Q 82 -72 123 0 Q 73 58 0 0',fill);curve('M 0 0 Q 52 -7 103 0',null,D+'ab',3)})}
 let z=index*1278+face*433+1372;
 function rnd(){z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}
 const background=[[A,B,A,'#19284b'],[D,'#e8d7a5',D,A],[D,A,C,'#f5c684'],[D,'#d5e2d9',A,D],[A,B,A,A],[D,C,E,A]][index][face];
 rect(0,0,600,600,background);
 if(!medal){
  rect(25,25,550,550,null,23,(background===D?A:D)+'72',3);rect(33,33,534,534,null,17,(background===D?A:D)+'4a',1);
 }
 if(index===0){
  const sky=face===1?C:D;circle(face===0?418:169,face===2?193:160,face===1?88:56,sky);
  if(face===3){circle(187,144,51,background);for(let i=0;i<45;i++)spark(rnd()*600,rnd()*380,2+rnd()*9,C)}
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(0,600);for(let i=0;i<=600;i+=4)c.lineTo(i,359+59*j+18*Math.sin(i/75+j+face)+12*Math.cos(i/41+j*2));c.lineTo(600,600);draw([B,'#205174','#122d43'][j],D,3)
  }
  for(let j=0;j<36;j++){let x=rnd()*600,y=401+rnd()*163;line(x,y,x+14+rnd()*76,y,D+'81',2)}
  if(face===0){
   curve('M 140 427 L 193 388 L 245 366 L 304 371 L 346 354 L 467 438Z',A);
   curve('M 235 381 L 268 169 L 328 169 L 361 381Z',D);
   for(let y of [204,301])curve('M '+(268-(y-169)*.156)+' '+y+' l '+(60+(y-169)*.312)+' 0 l 8 45 l -'+(74+(y-169)*.312)+' 0 Z',E);
   rect(250,160,98,18,A,4,D,4);rect(268,103,62,55,C,4,A,5);curve('M249 105L296 67L349 105Z',E);
   curve('M 277 125 L -40 41 L -30 210 Z',D+'35');line(296,77,296,56,D);rect(287,343,25,38,A,4);
   for(let j=0;j<3;j++){let x=110+j*47,y=236-(j%2)*30;curve('M'+x+' '+y+' q 13 -7 20 5 q 8 -12 21 -12',null,D,4)}
  }else if(face===1){
   line(291,108,291,395,A,7);curve('M 274 128 L 274 350 L 101 350 Z',D);curve('M 309 170 L 458 355 L 309 355 Z',E);
   curve('M 96 382 Q 309 399 498 370 L 446 431 L 152 433Z',A);line(153,405,426,402,C,7)
  }else if(face===2){
   around(310,292,-.31,()=>{oval(0,0,139,73,C);curve('M -114 -9 L -193 -67 Q -175 -6 -194 71 L -113 14Z',E);circle(82,-11,14,A);circle(86,-16,5,D);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){c.beginPath();c.arc(-88+36*j,-34+32*i,17,-1.32,1.32);draw(null,D,4)}});
   for(let j=0;j<5;j++)circle(452+j*19,210-j*26,13-j,null,D,2.3)
  }else{
   curve('M 124 400 C 240 176 378 317 398 221 Q 437 300 535 344 Q 390 298 401 390 Q 300 338 124 400Z',B);
   spark(317,230,68,D);spark(426,170,33,C)
  }
 }else if(index===1){
  const light=face===3?D:A;
  for(let i=0;i<14;i++){const x=rnd()*600,y=100+rnd()*430;spark(x,y,5+rnd()*9,face===3?D:E)}
  const sprig=(xx,yy,r,rot)=>{
   around(xx,yy,rot,()=>{c.scale(r,r);curve('M 0 0 Q -32 -87 0 -210',null,light,4);
   for(let j=0;j<6;j++)for(let side of [-1,1])leaf(-13+side*5,-24-j*28,46-j*3,side===1?-.62:-2.55,j%2?B:light);
   if(face===3||face===2)for(let j=0;j<7;j++)circle(Math.sin(j*2.52)*33,-168-j*5,14,j%2?E:C,light,1)})
  };
  if(face<2){
   sprig(202,492,.91,-.45);sprig(415,490,.72,.52);
   function cap(x,y,m,r,col){around(x,y,r,()=>{c.scale(m,m);curve('M-36 18 Q-25 107 -57 174 Q 0 203 63 174 Q 24 92 35 14Z',D,A,6);
   curve('M-158 0 C-145 -93 -72 -146 0 -149 C91 -153 151 -86 158 0 Q0 72 -158 0Z',col,A,7);
   oval(0,7,156,28,'#edc785',A,5);
   for(let i=0;i<14;i++){let w=-125+i*19;line(w,1,w*.23,19,A+'7e',3)}
   for(const [dx,dy,r]of [[-70,-50,19],[-24,-103,25],[74,-59,28],[9,-45,13],[-114,-25,9],[24,-124,10]])circle(dx,dy,r,D);
   curve('M -34 86 Q -30 126 -40 161',null,E,5)
   })}
   if(!face)cap(310,282,1.1,-.12,C);else{cap(370,266,.88,.15,E);cap(192,339,.65,-.23,C)}
  }else{sprig(224,482,1.17,-.39);sprig(368,485,1.36,.46);sprig(298,480,1.84,.08);line(254,439,353,442,E,14)}
 }else if(index===2){
  const orange=(x,y,r)=>{
   circle(x,y,r,C,A,4);circle(x,y,.86*r,D);
   for(let i=0;i<9;i++){c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.8,i*T/9+.04,(i+1)*T/9-.04);c.closePath();draw(i%2?'#f59a33':'#ea6b26')}
   circle(x,y,r*.10,D);for(let i=0;i<36;i++){const a=i*T/36;circle(x+Math.cos(a)*r*.93,y+Math.sin(a)*r*.93,1.8,D)}
  };
  if(face===0){leaf(289,167,113,-2.5,A);leaf(341,151,77,-.69,E);orange(301,321,164)}
  if(face===1){curve('M 208 155 L 409 155 L 373 484 L 243 484Z',E,D,9);curve('M224 239L392 239L367 471L251 471Z',C);line(339,286,392,89,D,11);orange(230,191,78);
   for(let j=0;j<19;j++)circle(266+rnd()*83,261+rnd()*188,rnd()*10+2,D+'b0')}
  if(face===2){leaf(353,185,107,-.67,A);leaf(293,188,130,-2.69,E);circle(285,302,161,B,D,7);
   for(let j=0;j<4;j++){c.beginPath();c.ellipse(284,302,36+j*31,153,0,-1.38,1.38);draw(null,C,4)}oval(281,166,29,12,A)}
  if(face===3){around(302,264,.33,()=>{rect(-17,80,34,148,'#af6642',15);rect(-92,-145,184,285,C,70,D,6);
    for(let q=-1;q<=1;q++)rect(q*44-10,-95,20,176,B,10);orange(28,82,64)})}
  for(let j=0;j<15;j++){const a=T*j/15;circle(300+202*Math.cos(a),300+209*Math.sin(a),5+j%5,null,face===1?D:A,2)}
 }else if(index===3){
  const dark=face===2?D:A;
  function flower(x,y,r,num,fg){
   for(let j=0;j<num;j++)around(x,y,j*T/num,()=>{
    oval(0,-r*.52,r*.24,r*.53,fg,face===2?A:D,2);
    line(0,-r*.24,0,-r*.76,face===2?B:D,2)
   });
   circle(x,y,r*.24,E);circle(x,y,r*.09,D)
  }
  for(let i=0;i<24;i++)around(300,300,i*T/24,()=>{line(0,-264,0,-242,dark,3);oval(0,-236,6,12,B)});
  if(face===0){curve('M 120 470 Q 326 420 394 121',null,A,8);leaf(268,378,84,-.06,B);leaf(312,314,115,-2.72,A);flower(375,172,75,6,A);flower(234,296,53,6,B);flower(407,314,42,5,B)}
  if(face===1){curve('M 285 366 Q 254 270 173 178 M 304 334 Q 336 232 372 117',null,A,5);flower(189,177,70,5,B);flower(380,160,58,8,A);leaf(300,268,90,-.45,B);
   curve('M 242 256 L 375 256 Q 327 298 378 347 Q 453 410 365 489 L 228 489 Q 153 389 235 345 Q 284 290 242 256 Z',A);rect(231,246,155,19,B,8);flower(299,399,53,8,C)}
  if(face===2){flower(300,300,182,8,D);flower(300,300,108,8,B);flower(300,300,59,8,D)}
  if(face===3){curve('M295 483Q297 318 308 243',null,A,8);leaf(297,450,127,-.42,B);leaf(294,408,124,-2.61,A);for(let j=-2;j<3;j++)around(300,330,j*.36,()=>oval(0,-109,40,105,j%2?B:C,A,3))}
  circle(300,300,268,null,dark,4)
 }else if(index===4){
  for(let i=0;i<58;i++)spark(40+rnd()*520,40+rnd()*520,3+10*rnd(),i%3?D:E);
  for(let i=0;i<3;i++)oval(300,300,198+i*18,198+i*18,null,D+'87',1.7);
  if(face===0){
   circle(295,297,124,C,D,4);around(295,297,-.41,()=>{for(let i=0;i<6;i++){c.beginPath();c.ellipse(0,0,197+i*9,35+i*8,0,-.2,Math.PI+.18);draw(null,i%2?D:E,i%2?6:4)}})
  }else if(face===1){
    circle(280,290,139,D);circle(345,232,137,B);spark(326,289,74,D);spark(409,248,25,E);
  }else if(face===2){for(let i=0;i<28;i++)around(300,300,i*T/28,()=>line(0,-166,0,-184,C,4));spark(300,300,154,D);around(300,300,.785,()=>spark(0,0,106,C));circle(300,300,46,A,D,5);circle(300,300,27,C)}
  else{for(let i=0;i<4;i++)oval(300,300,72+i*39,72+i*39,null,E,4);circle(300,300,49,D);circle(182,184,34,C);circle(355,203,23,E);circle(444,319,26,B,D,2)}
 }else{
  for(let x=0;x<670;x+=54)line(x-96,0,x+100,600,face===0?C+'47':D+'21',22);
  if(face===0){circle(285,308,179,A);for(let i=0;i<6;i++)circle(285,308,96+i*14,null,'#974e55',3);circle(285,308,70,C);circle(285,308,14,D);line(438,127,367,327,E,13);circle(438,127,22,C);rect(347,318,32,45,D,6);spark(163,189,44,D)}
  if(face===1){line(219,273,390,84,A,6);rect(119,185,367,228,B,27,A,9);circle(225,300,75,D,A,4);for(let i=-2;i<3;i++)line(190,300+20*i,263,300+20*i,E,7);rect(325,245,119,34,D,4);circle(357,334,23,C,D,4);circle(414,334,23,C,D,4)}
  if(face===2){oval(297,407,192,56,C);oval(301,403,153,34,A);circle(426,307,58,null,D,25);curve('M168 237 L417 237 Q408 396 336 407 L240 407 Q172 392 168 237',D);oval(293,238,123,39,B,D,9);oval(293,238,91,25,A);
    for(let j=0;j<3;j++)curve('M'+(228+61*j)+' 153 q -25 -24 0 -56',null,D,9)}
  if(face===3){around(300,300,-.11,()=>{rect(-176,-114,352,228,C,21,D,7);rect(-144,-87,288,115,D,13);for(let x of [-72,72])circle(x,-29,32,A,E,10);curve('M-100 107L-60 64L60 64L100 107Z',B);line(-22,-30,22,-30,E,5)})}
 }
 c.save();c.globalCompositeOperation='source-over';
 for(let i=0;i<(medal?320:1900);i++){c.fillStyle=i%2?'#ffffff21':'#1c1a2016';c.fillRect(rnd()*598,rnd()*598,rnd()*2+1,rnd()*3+1)}
 if(medal){circle(300,300,271,null,D+'99',3);circle(300,300,255,null,D+'5c',1.4)}
 c.restore();
 if(sketchArchive.size>40)sketchArchive.delete(sketchArchive.keys().next().value);
 sketchArchive.set(code,art);return art
}


const formations=[
 [[-184,-140,102,-8],[35,-136,86,7],[208,-72,96,9],[-148,90,112,3],[103,129,121,-7]],
 [[-176,-139,91,-8],[4,-121,101,12],[191,-142,88,8],[-143,80,111,-5],[109,108,122,7]],
 [[-198,-96,114,-12],[68,-157,86,9],[211,-33,96,-8],[-54,55,122,-11],[163,153,89,4]],
 [[-221,-124,91,-8],[0,-124,91,0],[221,-124,91,8],[-221,124,91,8],[0,124,91,0],[221,124,91,-8]],
 [[-218,0,83,-8],[-103,-177,79,0],[103,-177,79,5],[218,0,83,10],[0,177,87,-3],[0,-14,110,0]],
 [[-168,-141,104,0],[139,-138,121,7],[-145,123,123,-5],[160,116,99,-2]]
];
const arrangements=['踏浪五枚','林间五枚','错落五枚','双排六枚','环绕六枚','对角四枚'];
let clubId=0,formationId=0,clubShelf=new Map(),workingId=-1;
function captureBag(){
 return {bagIdx:state.bagIdx,clothIdx:state.clothIdx,badges:state.badges.map(b=>({...b})),selected:state.selected,design:workingId};
}
function rememberCurrent(){if(state.badges.length)clubShelf.set(workingId,captureBag())}
function assignBag(v){
 state.bagIdx=v.bagIdx;state.clothIdx=v.clothIdx;state.badges=v.badges;state.selected=v.selected;workingId=v.design;state.card=null;state.drag=null;
 renderChoices();$('badge-themes').close();goStep(v.badges.length?3:2); $('back-original').hidden=!clubShelf.has(-1)||workingId===-1;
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
prints.forEach((f,i)=>{
 const button=control('',()=>{clubId=formationId=i;makeBagPreview();$('badge-themes').scrollTop=0});
 button.dataset.club=i;button.append(element('b',f.name),element('small',f.en));const row=element('span','','coin-list');
 for(let j=0;j<4;j++)row.append(drawEdition(i,j,132,true));
 button.append(row);$('club-options').append(button)
});
$('open-club').onclick=()=>{clubId=workingId<0?0:workingId;formationId=clubId;rememberCurrent();makeBagPreview();webOutput.open($('badge-themes'));$('badge-themes').scrollTop=0};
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

})();

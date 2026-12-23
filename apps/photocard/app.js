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
   HZZ.download(urlOf(source),fileName(name));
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
    const LAYOUTS = [
      { id: 'gallery', name: '画展典藏', bg: '#F2ECE0', ink: '#23201D', accent: '#A93B2F' },
      { id: 'cinema', name: '复古电影', bg: '#23201D', ink: '#F2ECE0', accent: '#D5B05A' },
      { id: 'magazine', name: '日杂拍立得', bg: '#F8F5EE', ink: '#2E2B27', accent: '#5E8E7B' },
      { id: 'porcelain', name: '宋瓷留白', bg: '#EEF1EC', ink: '#263B35', accent: '#A93B2F' }
    ];
    const state = { step: 0, layoutIdx: 0, title: '春日来信', sub: '风轻云淡 · 见字如面', img: null, posterCanvas: null };
    let toastT = null;
    function toast(m) { const el = document.getElementById('toast'); el.textContent = m; el.classList.add('is-visible'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-visible'), 2200); }

    function renderStage2Layouts() {
      const box = document.getElementById('stage2-layouts');
      if (!box) return;
      if (!box.childElementCount) {
        LAYOUTS.forEach((l, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = l.name;
          b.onclick = () => { state.layoutIdx = i; renderStage2Layouts(); buildPoster(); };
          box.appendChild(b);
        });
      }
      box.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.layoutIdx)));
    }

    function renderLayouts() {
      const g = document.getElementById('layout-grid'); g.innerHTML = '';
      LAYOUTS.forEach((l, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'layout-card' + (i === state.layoutIdx ? ' is-selected' : '');
        b.innerHTML = `<div style="height:86px;border-radius:6px;background:${l.bg};border:1px solid #CFC8BC;margin-bottom:10px;display:flex;align-items:center;justify-content:center;color:${l.ink};font-size:13px;">3:4</div>${l.name}`;
        const image=new Image();image.src=filmImages[i].src;image.alt='';image.className='sample-image';
        b.replaceChildren(image,document.createTextNode(l.name));b.setAttribute('aria-pressed',String(i===state.layoutIdx));
        b.onclick = () => { state.layoutIdx = i; renderLayouts();  };
        g.appendChild(b);
      });
      renderStage2Layouts();
    }

    const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function pulseSurface(el) {
      if (!el || reducedMotion()) return;
      el.classList.add('is-updating');
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-updating')));
    }
    function formatOffset(v) { const n = Number(v) || 0; return n > 0 ? '+' + n : String(n); }

    function buildPoster() {
      const W = 1080, H = 1440, c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d'), l = LAYOUTS[state.layoutIdx];
      const stage2 = document.getElementById('stage-2');
      if (stage2) stage2.dataset.layout = l.id;

      ctx.fillStyle = l.bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = l.id === 'cinema' ? 'rgba(242,236,224,0.28)' : (l.id === 'porcelain' ? '#8CA59D' : '#B8AF9F');
      ctx.lineWidth = l.id === 'porcelain' ? 2 : 1.5;
      ctx.strokeRect(36, 36, W - 72, H - 72);
      ctx.strokeStyle = l.id === 'cinema' ? 'rgba(242,236,224,0.14)' : (l.id === 'porcelain' ? 'rgba(112,145,136,0.45)' : '#CFC8BC');
      ctx.lineWidth = 1;
      ctx.strokeRect(48, 48, W - 96, H - 96);

      const px = 110, py = l.id === 'cinema' ? 136 : 120, pw = W - 220, ph = l.id === 'cinema' ? 840 : (l.id === 'porcelain' ? 884 : 920);
      ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
      if (state.img) {
        HZZ.drawImageFrame(ctx,state.img,px,py,pw,ph);
      } else {
        const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        grad.addColorStop(0, '#D4C5A9'); grad.addColorStop(0.55, '#8DA798'); grad.addColorStop(1, '#36584D');
        ctx.fillStyle = grad; ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = 'rgba(255,252,245,0.25)'; ctx.beginPath(); ctx.arc(px + pw * 0.65, py + ph * 0.34, 120, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      if (l.id === 'gallery') {
        ctx.strokeStyle = 'rgba(35,32,29,0.16)'; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph);
        ctx.strokeStyle = 'rgba(255,252,245,0.65)'; ctx.lineWidth = 1.5; ctx.strokeRect(px - 8, py - 8, pw + 16, ph + 16);
      } else if (l.id === 'cinema') {
        ctx.fillStyle = 'rgba(213,176,90,0.46)';
        for (let k = 0; k < 20; k++) {
          ctx.fillRect(px + 14 + k * 42, py - 34, 18, 22);
          ctx.fillRect(px + 14 + k * 42, py + ph + 12, 18, 22);
        }
        ctx.fillStyle = 'rgba(238,219,180,0.86)'; ctx.font = '22px Georgia, serif'; ctx.textAlign = 'left';
        ctx.fillText('FRAME  01  /  35MM  PROOF', px, py + ph + 66);
      } else if (l.id === 'magazine') {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 14; ctx.strokeRect(px - 4, py - 4, pw + 8, ph + 8);
        ctx.strokeStyle = 'rgba(46,43,39,0.12)'; ctx.lineWidth = 1.5; ctx.strokeRect(px - 11, py - 11, pw + 22, ph + 22);
        ctx.save(); ctx.translate(W / 2, py - 6); ctx.rotate(-0.055);
        ctx.fillStyle = 'rgba(209,189,144,0.72)'; ctx.fillRect(-130, -24, 260, 48);
        ctx.restore();
      } else if (l.id === 'porcelain') {
        ctx.strokeStyle = '#709188'; ctx.lineWidth = 2; ctx.strokeRect(px - 12, py - 12, pw + 24, ph + 24);
      }

      const textBaseY = l.id === 'cinema' ? py + ph + 148 : py + ph + 116;
      const isCentered = l.id === 'porcelain';
      ctx.fillStyle = l.ink; ctx.font = '64px "ZCOOL XiaoWei", "Kaiti SC", serif'; ctx.textAlign = isCentered ? 'center' : 'left';
      ctx.fillText(state.title, isCentered ? W / 2 : px, textBaseY, isCentered ? pw - 160 : pw - 90);
      ctx.fillStyle = l.id === 'cinema' ? 'rgba(242,236,224,0.74)' : '#6E675F'; ctx.font = '26px "Noto Serif SC", serif';
      ctx.fillText(state.sub, isCentered ? W / 2 : px, textBaseY + 56, isCentered ? pw - 140 : pw);

      ctx.fillStyle = l.accent;
      if (l.id === 'porcelain') {
        ctx.beginPath(); ctx.arc(W - px - 28, textBaseY - 8, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F6F2EA'; ctx.font = '26px "ZCOOL XiaoWei", serif'; ctx.textAlign = 'center'; ctx.fillText('卡', W - px - 28, textBaseY + 2);
      } else {
        ctx.fillRect(W - px - 54, textBaseY - 38, 54, 54);
        ctx.fillStyle = '#F6F2EA'; ctx.font = '26px "ZCOOL XiaoWei", serif'; ctx.textAlign = 'center'; ctx.fillText('卡', W - px - 27, textBaseY - 2);
      }

      state.posterCanvas = c;
      const posterEl = document.getElementById('poster-img');
      posterEl.src = c.toDataURL('image/png');
      pulseSurface(posterEl);
    }

    function goStep(n) {
      state.step = n;
      for (let i = 0; i <= 2; i++) document.getElementById('stage-' + i).classList.toggle('is-active', i === n);
      
      if (n === 1) renderLayouts();
      if(n===2){
        if(!state.img){const image=new Image();image.onload=()=>{if(!state.img){state.img=image;buildPoster()}};image.src=filmImages[state.layoutIdx].dataset.fullSrc||filmImages[state.layoutIdx].src}
        buildPoster()
      }
    }

    function commentLine() { return `我用「小卡工作室」做了一张「${LAYOUTS[state.layoutIdx].name}」3:4 典藏小卡——${state.title}✨ 附成品图～`; }

    document.getElementById('stage-0').onclick = () => goStep(1);
    document.getElementById('btn-to-s2').onclick = () => goStep(2);
    document.getElementById('btn-back-s1').onclick = () => goStep(1);
    document.getElementById('btn-pick').onclick = () => document.getElementById('card-file').click();
    let photoRequest = 0;
    document.getElementById('card-file').onchange = async e => {
      const input = e.target;
      const file = input.files && input.files[0];
      if (!file) return;
      input.value = '';
      if (file.size > 16 * 1024 * 1024) { toast('照片过大，请选择不超过 16 MB 的图片'); return; }
      const request = ++photoRequest;
      const save = document.getElementById('btn-save');
      const share = document.getElementById('btn-share');
      save.disabled = share.disabled = true;
      toast('正在读取照片');

      const url = URL.createObjectURL(file);
      try {
        const photo = new Image();
        photo.src = url;
        await photo.decode();
        if (request !== photoRequest) return;
        const w = photo.naturalWidth || photo.width;
        const h = photo.naturalHeight || photo.height;
        const scale = Math.min(1, 2200 / Math.max(w, h));
        const temp = document.createElement('canvas');
        temp.width = Math.max(1, Math.round(w * scale));
        temp.height = Math.max(1, Math.round(h * scale));
        temp.getContext('2d').drawImage(photo, 0, 0, temp.width, temp.height);
        state.img = temp;
        buildPoster();
        toast('已替换照片');
      } catch {
        if (request === photoRequest) toast('照片未能打开，已保留原图。请重新选择 JPG 或 PNG。');
      } finally {
        URL.revokeObjectURL(url);
        if (request === photoRequest) save.disabled = share.disabled = false;
      }
    };
    function syncEditCounts() {
      const t = document.getElementById('in-title'), s = document.getElementById('in-sub');
      const tc = document.getElementById('in-title-count'), sc = document.getElementById('in-sub-count');
      if (t && tc) {
        const len = Array.from(t.value).length;
        tc.textContent = `${len} / 10`;
        tc.classList.toggle('is-limit', len >= 10);
      }
      if (s && sc) {
        const len = Array.from(s.value).length;
        sc.textContent = `${len} / 16`;
        sc.classList.toggle('is-limit', len >= 16);
      }
    }
    document.getElementById('in-title').oninput = syncEditCounts;
    document.getElementById('in-sub').oninput = syncEditCounts;
    document.getElementById('in-title').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btn-confirm-edit').click(); } });
    document.getElementById('in-sub').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btn-confirm-edit').click(); } });
    document.getElementById('btn-edit').onclick = () => { document.getElementById('in-title').value = state.title; document.getElementById('in-sub').value = state.sub; syncEditCounts(); webOutput.open(document.getElementById('edit-dialog')); };
    document.getElementById('btn-confirm-edit').onclick = () => { state.title = document.getElementById('in-title').value.trim() || '今日小卡'; state.sub = document.getElementById('in-sub').value.trim() || '见字如面'; document.getElementById('edit-dialog').close(); buildPoster(); toast('题字已更新'); };
    document.getElementById('btn-save').onclick = async () => {
      if (!state.posterCanvas) return;
      const btn = document.getElementById('btn-save');
      btn.dataset.busy = 'true';
      try {
        toast(webOutput.save(state.posterCanvas, `小卡工作室-${state.title}.png`));
      } catch (e) {
        toast(e && e.message ? e.message : '保存未完成');
      } finally {
        setTimeout(() => delete btn.dataset.busy, 420);
      }
    };
    document.getElementById('btn-share').onclick = () => { document.getElementById('comment-text').textContent = commentLine(); webOutput.open(document.getElementById('share-dialog')); };
    document.getElementById('btn-publish-comment').onclick = async () => { if (!state.posterCanvas) return; try { shareNote(await webOutput.share(state.posterCanvas,commentLine(),'小卡工作室.png')); } catch (e) { toast(e && e.message ? e.message : '请先保存小卡'); } };
    document.getElementById('btn-copy-comment').onclick = () => { copyShort(); };
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => document.getElementById(b.dataset.close).close());
  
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
const serial=document.getElementById('serial-desk'),field=id=>document.getElementById(id),a4=field('save-print');
let slots=null,which=0,readToken=0;
const defaults=()=>({zoom:100,x:0,y:0,mirror:false});
function restartSlot(i){
 return {img:state.img,layout:(state.layoutIdx+i)%4,title:state.title,sub:state.sub,seal:'卡',...defaults()}
}
function fitImage(ctx,pic,x,y,w,h,q){
 HZZ.drawImageFrame(ctx,HZZ.toned(pic,q.tone),x,y,w,h,q);
}
function stampCard(ctx,q,x,y,w,h,idx){
 const l=LAYOUTS[q.layout];
 ctx.save();ctx.translate(x,y);ctx.scale(w/630,h/880);ctx.fillStyle=l.bg;ctx.fillRect(0,0,630,880);
 ctx.lineWidth=1.9;ctx.strokeStyle=q.layout===1?'#938678':'#bdaf95';ctx.strokeRect(20,20,590,840);
 const top=52,sz=530,imgH=[596,502,561,542][q.layout];
 if(q.img)fitImage(ctx,q.img,50,top,sz,imgH,q);
 else{
  const z=ctx.createLinearGradient(15,35,630,620);z.addColorStop(0,'#dcc79a');z.addColorStop(.5,'#86a68c');z.addColorStop(1,'#254e45');
  ctx.fillStyle=z;ctx.fillRect(50,top,sz,imgH);ctx.fillStyle='#ffe8b8aa';ctx.beginPath();ctx.arc(285,240,86,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fffcf3';ctx.font='36px "STSong",serif';ctx.textAlign='center';ctx.fillText('等一张照片',315,450)
 }
 if(q.layout===1){
  ctx.fillStyle='#b9b2a2';for(let k=0;k<20;k++)for(let j of [70,top+imgH-45])ctx.fillRect(63+k*25,j,11,17);
  ctx.fillStyle='#eedbb4';ctx.font='21px Georgia';ctx.textAlign='left';ctx.fillText('FRAME    0'+(idx+1)+'    /    04',52,600);
 }
 if(q.layout===2){
  ctx.lineWidth=8;ctx.strokeStyle='#fff';ctx.strokeRect(50,top,sz,imgH);
  ctx.save();ctx.translate(310,54);ctx.rotate(-.067);ctx.fillStyle='#c8b484bb';ctx.fillRect(-84,-18,168,36);ctx.restore()
 }
 if(q.layout===3){
  ctx.strokeStyle='#709188';ctx.lineWidth=2;ctx.strokeRect(42,top-8,sz+16,imgH+16);ctx.strokeRect(34,34,562,810)
 }
 const tx=q.layout===3?315:54;
 ctx.fillStyle=l.ink;ctx.font='bold 49px "STSong",serif';ctx.textAlign=q.layout===3?'center':'left';
 ctx.fillText(q.title.trim()||'无题',tx,718,q.layout===3?408:450);
 ctx.font='25px "Microsoft YaHei",sans-serif';ctx.fillText(q.sub,tx,772,q.layout===3?407:461);
 ctx.fillStyle=l.accent;ctx.beginPath();ctx.arc(538,721,36,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#F6F0E0';ctx.font='bold 38px "KaiTi",serif';ctx.textAlign='center';ctx.fillText(q.seal||'卡',538,735);
 ctx.fillStyle=l.ink;ctx.font='20px Georgia,"STSong",serif';ctx.textAlign='left';ctx.fillText((field('series').value||'一日光影')+'    /    0'+(idx+1),54,831,510);
 ctx.restore()
}
function sheet(){
 const c=field('series-preview').getContext('2d'),night=field('stock').value==='night';
 c.fillStyle=({warm:'#d9cbac',night:'#152839',red:'#7c332a'})[field('stock').value];c.fillRect(0,0,1440,1920);
 c.fillStyle=night||field('stock').value==='red'?'#f8e4b4':'#332717';c.font='bold 73px "STSong",serif';c.textAlign='center';c.fillText(field('series').value||'一日光影',720,132,1230);
 c.font='27px Georgia';c.fillText('P H O T O   A R C H I V E       /       I    —    I V',720,195);
 slots.forEach((q,i)=>{
  const x=125+i%2*610,y=250+Math.floor(i/2)*814;
  c.save();c.shadowColor='#25150551';c.shadowBlur=22;c.shadowOffsetY=15;c.fillStyle='#f3eddd';c.fillRect(x,y,573,788);c.restore();
  stampCard(c,q,x,y,573,788,i)
 });
}
function syncCropReadout(){
 const q=slots[which];
 const zEl=field('series-zoom-val'),xEl=field('series-x-val'),yEl=field('series-y-val'),meta=field('series-active-meta');
 if(zEl)zEl.textContent=Math.round(q.zoom)+'%';
 if(xEl)xEl.textContent=formatOffset(q.x);
 if(yEl)yEl.textContent=formatOffset(q.y);
 if(meta)meta.textContent='正在编辑第 0'+(which+1)+' / 04 枚';
}
const syncTone=HZZ.toneControl(field('series-tone'),tone=>{
 slots[which].tone=tone;sheet();recordChange();
});
function reloadControls(){
 syncTone(slots[which].tone);
 const q=slots[which];
 for(const id of ['title','sub','zoom','x','y'])field('series-'+id).value=q[id];
 field('series-mark').value=q.seal;field('series-frame').selectedIndex=q.layout;
 serial.querySelectorAll('[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.id)===which)));
 field('series-mirror').setAttribute('aria-pressed',String(q.mirror));field('series-error').textContent='';
 syncCropReadout();
 sheet()
}
function printCards(){
 const c=document.createElement('canvas');c.width=2480;c.height=3508;const g=c.getContext('2d'),u=300/25.4;
 g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height);
 const w=63*u,h=88*u,pad=10*u;
 slots.forEach((q,i)=>{
  const x=1240-w-pad/2+(w+pad)*(i%2),y=1754-h-pad/2+(h+pad)*Math.floor(i/2);
  stampCard(g,q,x,y,w,h,i);
  g.lineWidth=2;g.strokeStyle='#48433b';
  for(let a of [-1,1])for(let b of [-1,1]){
   let dx=x+(a===1?w:0),dy=y+(b===1?h:0);
   g.beginPath();g.moveTo(dx+a*9,dy);g.lineTo(dx+a*46,dy);g.moveTo(dx,dy+b*9);g.lineTo(dx,dy+b*46);g.stroke()
  }
 });
 const k=1240-25*u;
 g.font='38px "SimSun",serif';g.fillStyle='#5c594d';g.textAlign='center';
 g.fillText('A4   /   63 × 88 毫米   ·   请沿裁切标记修剪',1240,382);g.fillText('50 毫米校准线',1240,3138);
 g.fillStyle='#4c4a42';g.fillRect(k,3192,50*u,3);g.fillRect(k,3177,3,32);g.fillRect(1240+25*u-3,3177,3,32);
 return c;
}
function png300(c){
 const s=atob(c.toDataURL().split(',')[1]),raw=Uint8Array.from(s,x=>x.charCodeAt(0));
 const unit=Uint8Array.of(0,0,0,9,112,72,89,115,0,0,46,35,0,0,46,35,1,0,0,0,0);
 let crc=0xffffffff;for(const b of unit.subarray(4,17)){crc^=b;for(let n=0;n<8;n++)crc=(crc>>>1)^(crc&1?0xedb88320:0)}
 new DataView(unit.buffer).setUint32(17,(crc^0xffffffff)>>>0);
 const pieces=[raw.slice(0,33),unit],view=new DataView(raw.buffer);
 for(let pos=33;pos<raw.length;){const length=view.getUint32(pos)+12;
  if(view.getUint32(pos+4)!==0x70485973)pieces.push(raw.slice(pos,pos+length));pos+=length
 }
 return new Blob(pieces,{type:'image/png'})
}
a4.onclick=async()=>{
 if(a4.disabled)return;
 const idleLabel='A4 打印版';
 a4.disabled=true;
 a4.dataset.busy='true';
 a4.textContent='正在打样 A4…';
 keepNote.textContent='正在生成 A4 打印版（300 dpi）…';
 try{
  await new Promise(r=>requestAnimationFrame(r));
  const image=png300(printCards());
  const title=(field('series').value.trim()||'一日光影').replace(/[\\/:*?"<>|\n]/g,'-');
  HZZ.download(image,`四格套印-${title}-A4-300dpi.png`);
  keepNote.textContent='已请求下载 A4 打印版（300 dpi，含 50 mm 校准线）。';
  toast('已请求下载 A4 打印版（300 dpi）');
  a4.textContent='已请求下载 A4';
  setTimeout(()=>{if(!a4.disabled)a4.textContent=idleLabel},1600);
 }catch(e){
  keepNote.textContent=e&&e.message?e.message:'A4 打印版生成失败，请稍后重试。';
  a4.textContent=idleLabel;
 }finally{
  a4.disabled=false;
  delete a4.dataset.busy;
 }
};
const proofDialog=field('card-proof'),proofArt=field('proof-art');
function displayProof(){
 stampCard(proofArt.getContext('2d'),slots[which],0,0,proofArt.width,proofArt.height,which);
 field('proof-count').textContent='0'+(which+1)+' / 04';
 field('proof-note').textContent='1260 × 1760 px · PNG';
}
field('inspect-card').onclick=()=>{displayProof();webOutput.open(proofDialog)};
for(const [id,step] of [['proof-prev',-1],['proof-next',1]]){
 field(id).onclick=()=>{
  serial.querySelector('[data-id="'+((which+step+4)%4)+'"]').click();
  displayProof();
 };
}
field('proof-close').onclick=()=>proofDialog.close();
field('save-proof').onclick=()=>{
 field('proof-note').textContent=webOutput.save(proofArt,'小卡-0'+(which+1)+'-'+(slots[which].title.trim()||'无题')+'.png');
};
field('save-quartet').onclick=async()=>{
 const note=field('proof-note'),buttons=proofDialog.querySelectorAll('button');
 const prevent=e=>e.preventDefault();
 proofDialog.addEventListener('cancel',prevent);
 buttons.forEach(b=>b.disabled=true);
 const art=document.createElement('canvas');
 art.width=proofArt.width;art.height=proofArt.height;
 try{
  const files=new Map();
  for(let i=0;i<4;i++){
   note.textContent='正在生成高清小卡 '+(i+1)+' / 4';
   stampCard(art.getContext('2d'),slots[i],0,0,art.width,art.height,i);
   const blob=await new Promise(resolve=>art.toBlob(resolve,'image/png'));
   if(!blob)throw new Error('PNG encoding failed');
   files.set('card-0'+(i+1)+'.png',new Uint8Array(await blob.arrayBuffer()));
  }
  const link=document.createElement('a');
  link.href=URL.createObjectURL(window.HZZArchive.zip(files));
  link.download='四格小卡.zip';
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  link.click();
  note.textContent='已请求下载 · 解压后可查看四张 PNG';
 }catch{
  note.textContent='打包失败，请重试或逐张保存';
 }finally{
  art.width=0;
  proofDialog.removeEventListener('cancel',prevent);
  buttons.forEach(b=>b.disabled=false);
 }
};
field('save-set').onclick=()=>{
 const saveSetBtn=field('save-set');
 saveSetBtn.dataset.busy='true';
 try{
  const title=field('series').value.trim()||'一日光影';
  const msg=webOutput.save(field('series-preview'),`四格套印-${title}.png`);
  keepNote.textContent=msg;
  toast(msg);
  saveSetBtn.textContent='已请求下载';
  setTimeout(()=>{saveSetBtn.textContent='保存四格合页'},1400);
 }catch(e){
  const msg=e&&e.message?e.message:'保存未完成，请稍后重试。';
  keepNote.textContent=msg;
  toast(msg);
 }finally{
  setTimeout(()=>delete saveSetBtn.dataset.busy,320);
 }
};
// History belongs to an editing session. Stored records and image pixels are never mutated.
let edits=HZZ.history(24),group=null,baseline;
function editSnapshot(){
 return {slots:slots.map(q=>({...q})),title:field('series').value,paper:field('stock').value,which};
}
function syncHistory(){
 field('card-undo').disabled=!edits.canUndo;
 field('card-redo').disabled=!edits.canRedo;
 baseline=editSnapshot();
}
function recordChange(input=null){
 const now=editSnapshot();
 if(now.title===baseline.title&&now.paper===baseline.paper&&now.slots.every((q,i)=>
  Object.keys(q).every(k=>q[k]===baseline.slots[i][k])))return;
 if(!input||input!==group)edits.record(baseline);
 group=input;syncHistory();
}
function travel(direction){
 const next=edits[direction](editSnapshot());
 if(!next)return;
 group=null;readToken++;which=next.which;slots=next.slots;
 field('series').value=next.title;field('stock').value=next.paper;
 field('consent-series').checked=false;keepNote.textContent='';
 reloadControls();syncHistory();
}
field('card-undo').onclick=()=>travel('undo');
field('card-redo').onclick=()=>travel('redo');
serial.addEventListener('focusout',()=>{group=null});
serial.addEventListener('change',e=>{if(e.target.type==='range')group=null});
serial.addEventListener('keydown',e=>{
 if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target.matches('input:not([type=range]),textarea,select'))return;
 const key=e.key.toLowerCase();
 if(key!=='z'&&key!=='y')return;
 e.preventDefault();travel(key==='y'||e.shiftKey?'redo':'undo');
});
serial.addEventListener('close',()=>{readToken++;group=null});
serial.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{which=Number(b.dataset.id);group=null;syncHistory();reloadControls();pulseSurface(field('series-preview'))});
serial.querySelector('.close-studio').onclick=()=>serial.close();
field('series').oninput=sheet;field('stock').oninput=()=>{sheet();pulseSurface(field('series-preview'))};
for(const k of ['title','sub','zoom','x','y'])field('series-'+k).oninput=e=>{slots[which][k]=['title','sub'].includes(k)?e.target.value:Number(e.target.value);if(!['title','sub'].includes(k))syncCropReadout();sheet()};
field('series-mark').oninput=e=>{slots[which].seal=Array.from(e.target.value)[0]||'卡';sheet()};
field('series-frame').onchange=e=>{slots[which].layout=e.target.selectedIndex;sheet();pulseSurface(field('series-preview'))};
field('series-fill').onclick=()=>{slots.forEach(q=>q.layout=slots[which].layout);sheet();pulseSurface(field('series-preview'));keepNote.textContent='四张小卡已统一为「'+LAYOUTS[slots[which].layout].name+'」图框。'};
field('series-mirror').onclick=()=>{slots[which].mirror=!slots[which].mirror;reloadControls()};
field('series-reset').onclick=()=>{Object.assign(slots[which],defaults());reloadControls();keepNote.textContent='已恢复第 0'+(which+1)+' 枚的默认取景。'};
field('series-use').onclick=()=>{slots[which].img=state.img;Object.assign(slots[which],defaults());reloadControls()};
field('series-next').onclick=()=>{const next=(which+1)%4;[slots[which],slots[next]]=[slots[next],slots[which]];which=next;reloadControls()};
field('series-photo').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>16*1024*1024){field('series-error').textContent='请选 16 MB 以内的 JPG、PNG 或 WebP 图片。';return}
 const target=slots[which],url=URL.createObjectURL(f);let seq=++readToken;
 try{const image=new Image();image.src=url;await image.decode();if(seq!==readToken)return;
 const temp=document.createElement('canvas'),scale=Math.min(1,2200/Math.max(image.width,image.height));
 temp.width=Math.max(1,Math.round(image.width*scale));temp.height=Math.max(1,Math.round(image.height*scale));
 temp.getContext('2d').drawImage(image,0,0,temp.width,temp.height);target.img=temp;Object.assign(target,defaults());reloadControls();recordChange()}
 catch{field('series-error').textContent='这张照片暂时无法读取，原小卡保留。'}finally{URL.revokeObjectURL(url)}
};

/* Only runs on deliberate save, never during a visit or share. */
for(const id of ['series','stock','series-title','series-sub','series-mark','series-zoom','series-x','series-y']){
 const input=field(id);
 input.addEventListener('input',()=>recordChange(id==='stock'?null:input));
}
field('series-frame').addEventListener('change',()=>recordChange());
for(const id of ['fill','mirror','reset','use','next']){
 field('series-'+id).addEventListener('click',()=>recordChange());
}
const cardStorage=HZZ.storage('photocard.sets');
if(cardStorage.mode!=='local'){
 const temporary=cardStorage.mode==='memory';
 field('consent-series').parentNode.lastChild.textContent='保存四张缩略图和题字到'+cardStorage.label;
 field('card-ledger').querySelector('.inner p').textContent=temporary?'最多 6 组。仅本页暂存，刷新或关闭后消失，请另存成品。':'最多 6 组。缩略图和题字由宿主保存。';
}
const problem=e=>(e instanceof DOMException||e instanceof SyntaxError)?'收藏存储不可用或空间不足，原记录已保留。请先下载成品。':e.message;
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

const filmImages=Array.from(document.querySelectorAll('#stage-0 img.art-source'));
let selectedSaved=null;
const validSet=s=>!!s&&typeof s.name==='string'&&s.name.length<=12&&['night','red','warm'].includes(s.paper)&&Array.isArray(s.frames)&&s.frames.length===4&&s.frames.every(q=>
 q&&typeof q.title==='string'&&typeof q.sub==='string'&&typeof q.seal==='string'&&q.title.length<=12&&q.sub.length<=20&&q.seal.length<=2&&Number.isInteger(q.layout)&&!!LAYOUTS[q.layout]&&Number.isFinite(q.zoom)&&q.zoom>=100&&q.zoom<=220&&Number.isFinite(q.x)&&Math.abs(q.x)<=100&&Number.isFinite(q.y)&&Math.abs(q.y)<=100&&HZZ.validTone(q.tone)&&typeof q.mirror==='boolean'&&(q.picture===null||(typeof q.picture==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(q.picture))))&&typeof s.cover==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s.cover);
const cardBook=HZZ.recordStore(cardStorage,'huazizai:photocard:sets:v1',6,validSet);
const archiveCodec=HZZ.projectFile('photocard-collection',1,rows=>Array.isArray(rows)&&rows.length>0&&rows.length<=6&&
 rows.every(v=>validSet(v)&&Number.isSafeInteger(v.time)&&v.time>=0&&v.time<=8640000000000000),16*1024*1024);
const archiveReview=field('archive-review'),archiveStatus=field('collection-status');
let archiveRequest=0,mergePlan;
function resetArchive(){
 archiveRequest++;mergePlan=null;archiveReview.hidden=true;
 archiveReview.querySelector('p').textContent='';
}
function contentOf({name,paper,frames}){
 return {name,paper,frames:frames.map(({title,sub,seal,layout,zoom,x,y,mirror,tone,picture})=>
  ({title,sub,seal,layout,zoom,x,y,mirror,tone,picture}))};
}
field('card-ledger').addEventListener('close',resetArchive);
field('archive-save').onclick=async()=>{
 try{
  const rows=cardBook.read();
  if(!rows.length)throw Error('暂无收藏可备份。');
  const snapshot=rows.map(v=>({...contentOf(v),cover:v.cover,time:v.time}));
  HZZ.download(await archiveCodec.encode(snapshot),'小卡集-'+Date.now()+'.json');
  archiveStatus.textContent='已请求下载 '+rows.length+' 套收藏。请检查下载目录。';
 }catch(e){archiveStatus.textContent=problem(e)}
};
field('archive-open').onclick=()=>{
 resetArchive();archiveStatus.textContent='';
 const input=field('archive-file');input.value='';input.click();
};
field('archive-cancel').onclick=()=>{resetArchive();archiveStatus.textContent='已取消，原收藏不变。'};
field('archive-file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 resetArchive();const token=archiveRequest;
 archiveStatus.textContent='正在校验备份…';
 try{
  const incoming=await archiveCodec.decode(file);
  if(token!==archiveRequest)return;
  const prior=cardBook.read(),seen=new Set(prior.map(v=>JSON.stringify(contentOf(v))));
  const rows=[];
  for(const item of incoming){
   const content=contentOf(item),signature=JSON.stringify(content);
   if(seen.has(signature))continue;
   seen.add(signature);
   for(const src of [item.cover,...content.frames.map(q=>q.picture)].filter(Boolean)){
    const img=await loadImageFrom(src);
    if(token!==archiveRequest)return;
    if(Math.max(img.naturalWidth,img.naturalHeight)>850)throw Error('照片超出收藏规格。');
   }
   rows.push({...content,time:item.time,cover:item.cover,id:Date.now()+'-'+Math.random().toString(36).slice(2)});
  }
  if(!rows.length)throw Error('备份中的内容都已收藏，无需合并。');
  if(rows.length+prior.length>6)throw Error('还可收藏 '+(6-prior.length)+' 套，备份有 '+rows.length+' 套新内容。未写入任何记录。');
  mergePlan={rows,expected:JSON.stringify(prior)};
  archiveReview.querySelector('p').textContent='将新增 '+rows.length+' 套至'+cardStorage.label+'，跳过重复 '+(incoming.length-rows.length)+' 套。'+rows.map(v=>'《'+v.name+'》').join('、');
  archiveStatus.textContent='';archiveReview.hidden=false;
 }catch(e){if(token===archiveRequest)archiveStatus.textContent=problem(e)}
};
field('archive-merge').onclick=()=>{
 if(!mergePlan)return;
 try{
  const {rows,expected}=mergePlan;
  cardBook.append(rows,expected);viewCollection();
  archiveStatus.textContent='已合并 '+rows.length+' 套。'+(cardStorage.mode==='memory'?'仅本页保留，刷新前请备份。':'');
 }catch(e){archiveStatus.textContent=problem(e)}
};
const projectCodec=HZZ.projectFile('photocard',1,validSet,24*1024*1024);
const projectInput=field('project-file'),review=field('project-preview');
let pendingProject,importId=0;
function dismissProject(){
 importId++;pendingProject=null;review.hidden=true;
 review.querySelectorAll('img').forEach(img=>img.remove());
}
for(const panel of [serial,field('card-ledger')])panel.addEventListener('close',dismissProject);
field('project-cancel').onclick=dismissProject;
field('project-export').onclick=async()=>{
 const button=field('project-export');
 button.disabled=true;
 try{
  const name=field('series').value.trim()||'一日光影';
  const frames=slots.map(({img,...q})=>({...q,picture:reducedPhoto(img,2200)}));
  const file=await projectCodec.encode({name,paper:field('stock').value,frames,cover:reducedPhoto(field('series-preview'),220)});
  HZZ.download(file,name+'.photocard.json');
  keepNote.textContent='已请求下载可编辑工程。照片为 JPEG 副本，请另外保留原图。';
 }catch(e){keepNote.textContent=e.message}
 finally{button.disabled=false}
};
field('project-open').onclick=field('project-import').onclick=()=>{
 dismissProject();projectInput.value='';projectInput.click();
};
projectInput.onchange=async()=>{
 const file=projectInput.files[0];
 if(!file)return;
 const token=++importId,ledger=collections.open;
 const note=ledger?field('collection-status'):keepNote;
 note.textContent='正在校验工程…';
 try{
  const book=await projectCodec.decode(file);
  const frames=[];
  for(const {title,sub,seal,layout,zoom,x,y,mirror,tone,picture} of book.frames){
   const img=picture?await loadImageFrom(picture):null;
   if(token!==importId)return;
   if(img&&Math.max(img.naturalWidth,img.naturalHeight)>2200)throw Error('照片尺寸超出工程限制。');
   frames.push({title,sub,seal,layout,zoom,x,y,mirror,tone,img});
  }
  const cover=await loadImageFrom(book.cover);
  if(token!==importId)return;
  cover.width=100;cover.alt='工程封面';
  pendingProject={index:-1,slots:frames,paper:book.paper,title:book.name,which:0,selectedSaved:null};
  note.textContent='';
  note.before(review);review.prepend(cover);
  review.querySelector('p').textContent='《'+book.name+'》 · 4 张小卡。打开后可继续编辑，不会覆盖收藏。';
  review.hidden=false;field('project-accept').focus();
 }catch(e){if(token===importId)note.textContent=e.message}
};
field('project-accept').onclick=()=>{
 if(!pendingProject)return;
 const copy=pendingProject;
 dismissProject();activeBefore=snapshotProject();
 if(collections.open)collections.close();
 restoreProject(copy);
 keepNote.textContent='已作为副本打开。需要保留时，请重新收藏或下载工程。';
};
const collections=field('card-ledger'),keepNote=field('keep-status');
function reducedPhoto(src,size){
 if(!src)return null;
 const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;
 if(!w||!h)throw Error('这张图尚未准备好，请稍后再存。');
 const c=document.createElement('canvas'),scale=Math.min(1,size/Math.max(w,h));
 c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
 const g=c.getContext('2d');g.fillStyle='#f5eddd';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.82)
}
function rememberSeries(update){
 if(!field('consent-series').checked){keepNote.textContent='请先勾选「保存四张缩略图和题字」。';return}
 try{
  const frames=slots.map(({img,...q})=>({...q,picture:reducedPhoto(img,850)}));
  const model={name:field('series').value.trim()||'一日光影',paper:field('stock').value,frames,cover:reducedPhoto(field('series-preview'),220)};
  if(update&&!selectedSaved)return;
  selectedSaved=cardBook.save(model,update?selectedSaved:null);
  keepNote.textContent='已存到'+cardStorage.label+'。'+(cardStorage.mode==='memory'?'刷新或关闭后消失。':'')+'打印请优先使用本次的原图。';field('update-set').hidden=false;field('consent-series').checked=false;
 }catch(e){keepNote.textContent=problem(e)}
}
function showSerial(){
 group=null;syncHistory();
 if(!serial.open)webOutput.open(serial);field('switch-set').hidden=!activeBefore;
 field('consent-series').checked=false;keepNote.textContent='';field('update-set').hidden=!selectedSaved;reloadControls();serial.scrollTop=0
}
async function useSeries(book,duplicate){
 try{
  const incoming=await Promise.all(book.frames.map(async({picture,...f})=>({...f,img:picture?await loadImageFrom(picture):null})));
  if(!collections.open)return;
  activeBefore=snapshotProject();edits=HZZ.history(24);activeSet=-1;selectedSaved=duplicate?null:book;readToken++;slots=incoming;which=0;
  field('stock').value=book.paper;field('series').value=duplicate?book.name.slice(0,9)+'·续作':book.name;
  collections.close();showSerial();
  if(duplicate)keepNote.textContent='续作会另存一组，原系列不受影响。'
 }catch(e){field('collection-status').textContent=problem(e)}
}
function viewCollection(){
 resetArchive();
 const list=field('card-items'),status=field('collection-status');if(!collections.open)webOutput.open(collections);
 list.replaceChildren();status.textContent='';
 try{
  const saved=cardBook.read();
  if(!saved.length){list.append(element('p','还没有保存的套卡。选一组风景试做，或换上自己的照片。'));return}
  saved.forEach(v=>{
   const row=element('article',''),line=element('div','','list-line'),meta=element('div',''),img=new Image(),actions=element('div','','list-actions');
   img.src=v.cover;img.className='cover-card';img.alt=v.name;meta.append(element('b',v.name),element('small',when(v.time)+' · '+({warm:'奶油纸',red:'朱砂红',night:'暗房蓝'})[v.paper]));
   line.append(img,meta);row.append(line,actions);list.append(row);
   actions.append(control('继续编辑',()=>useSeries(v,false),'edit-set'),control('复制为续作',()=>useSeries(v,true),'duplicate-set'));
   deliberateDelete(actions,()=>{try{cardBook.remove(v);if(selectedSaved?.id===v.id){selectedSaved=null;field('update-set').hidden=true}viewCollection();status.textContent='这组收藏已删除。'}catch(e){status.textContent=problem(e)}})
  });
 }catch(e){status.textContent=problem(e)}
}
async function introSet(){
 try{
  const words=['海风','雪线','午后','远山'];
  const incoming=await Promise.all(filmImages.map(async(img,i)=>{
   const full=await loadImageFrom(img.dataset.fullSrc||img.src);
   if(full.decode)await full.decode();
   return {...restartSlot(i),img:full,title:words[i],sub:'风景来信　/　0'+(i+1),layout:i,seal:'山海回信'[i]};
  }));
  activeBefore=snapshotProject();edits=HZZ.history(24);activeSet=-1;readToken++;slots=incoming;
  selectedSaved=null;which=0;field('series').value='山海回信';field('stock').value='night';showSerial()
 }catch{toast('样片未能打开，请再试一次。')}
}
field('sample-set').onclick=introSet;
field('card-shelf').onclick=field('show-series').onclick=viewCollection;
field('keep-series').onclick=()=>rememberSeries(false);
field('update-set').onclick=()=>rememberSeries(true);
collections.querySelector('.close-studio').onclick=()=>collections.close();
field('collection-open').onclick=()=>{if(!slots)slots=[0,1,2,3].map(restartSlot);showSerial()};


/* Original illustrations. Each plate is constructed at runtime and never leaves this page. */
const {prints,drawEdition}=window.HZZEditions;


const setsDialog=field('card-themes'),storageTray=new Map();
let setId=0,activeSet=-1,activeBefore=null;
function showPaper(){
 const style=prints[setId];field('print-title').textContent=style.name;field('print-n').textContent='VOL. 0'+(setId+1);
 field('print-verse').textContent=style.titles.map((t,i)=>t+' · '+style.sub[i]).join('　');
 setsDialog.querySelectorAll('[data-print]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.print)===setId)));
 const samples=field('print-sheet');samples.replaceChildren();samples.style.background=style.ink[0];
 for(let j=0;j<4;j++){
  const section=element('figure','');const img=drawEdition(setId,j,270,false);
  section.append(img,element('figcaption',style.titles[j]));samples.append(section)
 }
 pulseSurface(samples);
 field('apply-series').textContent=storageTray.has(setId)?'接着编辑':'编辑整套'
}
prints.forEach((f,i)=>{
 const b=control('',()=>{setId=i;showPaper();setsDialog.scrollTop=0});
 b.dataset.print=i;b.append(element('b',f.name),element('small',f.en));
 const bar=element('span','','chips');f.ink.forEach(c=>{const chip=document.createElement('i');chip.style.background=c;bar.append(chip)});
 b.append(bar);field('print-themes').append(b)
});
function snapshotProject(){
 if(!slots)return null;
 return {index:activeSet,...editSnapshot(),selectedSaved,edits}
}
function restoreProject(project){
 if(!project)return;
 activeSet=project.index;slots=project.slots.map(q=>({...q}));which=project.which;
 edits=project.edits||HZZ.history(24);
 selectedSaved=project.selectedSaved;field('series').value=project.title;field('stock').value=project.paper;readToken++;
 showSerial();field('switch-set').hidden=!activeBefore;
}
function turnProject(){
 const temp=activeBefore;
 activeBefore=snapshotProject();restoreProject(temp);
}
function openPaper(){
 const here=snapshotProject();
 if(here)storageTray.set(here.index,here);
 setId=activeSet<0?0:activeSet;field('back-project').hidden=!activeBefore;
 field('apply-lettering').disabled=!slots;showPaper();if(!setsDialog.open)webOutput.open(setsDialog);setsDialog.scrollTop=0
}
function startEdition(justText){
 const f=prints[setId],original=snapshotProject();
 if(justText&&!slots)return;
 if(original)activeBefore=original;
 const series=storageTray.get(setId);
 setsDialog.close();
 if(series&&!justText){restoreProject(series);return}
 edits=HZZ.history(24);
 slots=[0,1,2,3].map(i=>({...((justText&&original)?original.slots[i]:restartSlot(i)),
  ...(justText?{}:{layout:f.layout[i],img:drawEdition(setId,i,1050,false)}),
  title:f.titles[i],sub:f.sub[i],seal:f.mark[i]
 }));
 activeSet=justText?-1:setId;selectedSaved=null;which=0;readToken++;
 field('series').value=f.name;if(!justText)field('stock').value=f.paper;
 showSerial();field('switch-set').hidden=!activeBefore;
 keepNote.textContent=justText?'已沿用原图与取景，换成这套题字。':'本页可以随时换照片和改字，请及时保存成品。'
}
field('switch-set').onclick=turnProject;
field('back-project').onclick=()=>{setsDialog.close();turnProject()};
field('apply-series').onclick=()=>startEdition(false);
field('apply-lettering').onclick=()=>startEdition(true);
field('print-library').onclick=field('swap-volume').onclick=openPaper;
const editionNumber=Number(new URLSearchParams(location.search).get('edition'));
if(!globalThis.HZZ_PROFILE&&!location.hash&&Number.isInteger(editionNumber)&&editionNumber>=1&&editionNumber<=prints.length){
 window.addEventListener('load',()=>{
  goStep(1);
  openPaper();setId=editionNumber-1;showPaper();setsDialog.scrollTop=0;
 },{once:true});
}
if(!globalThis.HZZ_PROFILE&&location.hash.startsWith('#work=')){
 const id=new URLSearchParams(location.hash.slice(1)).get('work');
 goStep(1);viewCollection();
 try{
  const book=cardBook.read().find(item=>item.id===id);
  if(book)useSeries(book,false);
  else field('collection-status').textContent='没有找到这套收藏，可能已经移除。';
 }catch(e){field('collection-status').textContent=problem(e)}
}
setsDialog.querySelector('.close-studio').onclick=()=>setsDialog.close();

})();

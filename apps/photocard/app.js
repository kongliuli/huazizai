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
    const LAYOUTS = [
      { id: 'gallery', name: '画展典藏', bg: '#F2ECE0', ink: '#23201D', accent: '#A93B2F' },
      { id: 'cinema', name: '复古电影', bg: '#23201D', ink: '#F2ECE0', accent: '#D5B05A' },
      { id: 'magazine', name: '日杂拍立得', bg: '#F8F5EE', ink: '#2E2B27', accent: '#5E8E7B' },
      { id: 'porcelain', name: '宋瓷留白', bg: '#EEF1EC', ink: '#263B35', accent: '#A93B2F' }
    ];
    const state = { step: 0, layoutIdx: 0, title: '春日来信', sub: '风轻云淡 · 见字如面', img: null, posterCanvas: null };
    let toastT = null;
    function toast(m) { const el = document.getElementById('toast'); el.textContent = m; el.classList.add('is-visible'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('is-visible'), 2200); }

    function renderLayouts() {
      const g = document.getElementById('layout-grid'); g.innerHTML = '';
      LAYOUTS.forEach((l, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'layout-card' + (i === state.layoutIdx ? ' is-selected' : '');
        b.innerHTML = `<div style="height:86px;border-radius:6px;background:${l.bg};border:1px solid #CFC8BC;margin-bottom:10px;display:flex;align-items:center;justify-content:center;color:${l.ink};font-size:13px;">3:4</div>${l.name}`;
        b.onclick = () => { state.layoutIdx = i; renderLayouts();  };
        g.appendChild(b);
      });
    }

    function buildPoster() {
      const W = 1080, H = 1440, c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d'), l = LAYOUTS[state.layoutIdx];
      ctx.fillStyle = l.bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = l.id === 'cinema' ? 'rgba(242,236,224,0.28)' : '#B8AF9F'; ctx.lineWidth = 1.5; ctx.strokeRect(36, 36, W - 72, H - 72);
      ctx.strokeStyle = l.id === 'cinema' ? 'rgba(242,236,224,0.14)' : '#CFC8BC'; ctx.lineWidth = 1; ctx.strokeRect(48, 48, W - 96, H - 96);

      const px = 110, py = 120, pw = W - 220, ph = 920;
      ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
      if (state.img) {
        const sc = Math.max(pw / state.img.width, ph / state.img.height);
        ctx.drawImage(state.img, px + (pw - state.img.width * sc) / 2, py + (ph - state.img.height * sc) / 2, state.img.width * sc, state.img.height * sc);
      } else {
        const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        grad.addColorStop(0, '#D4C5A9'); grad.addColorStop(0.55, '#8DA798'); grad.addColorStop(1, '#36584D');
        ctx.fillStyle = grad; ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = 'rgba(255,252,245,0.25)'; ctx.beginPath(); ctx.arc(px + pw * 0.65, py + ph * 0.34, 120, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = l.ink; ctx.font = '64px "ZCOOL XiaoWei", "Kaiti SC", serif'; ctx.textAlign = 'left';
      ctx.fillText(state.title,px,py+ph+116,pw-90);
      ctx.fillStyle = l.id === 'cinema' ? 'rgba(242,236,224,0.72)' : '#6E675F'; ctx.font = '26px "Noto Serif SC", serif';
      ctx.fillText(state.sub,px,py+ph+172,pw);
      ctx.fillStyle = l.accent; ctx.fillRect(W - px - 54, py + ph + 78, 54, 54);
      ctx.fillStyle = '#F6F2EA'; ctx.font = '26px "ZCOOL XiaoWei", serif'; ctx.textAlign = 'center'; ctx.fillText('卡', W - px - 27, py + ph + 114);

      state.posterCanvas = c;
      document.getElementById('poster-img').src = c.toDataURL('image/png');
    }

    function goStep(n) {
      state.step = n;
      for (let i = 0; i <= 2; i++) document.getElementById('stage-' + i).classList.toggle('is-active', i === n);
      
      if (n === 1) renderLayouts();
      if (n === 2) buildPoster();
    }

    function commentLine() { return `我用「小卡工作室」做了一张「${LAYOUTS[state.layoutIdx].name}」3:4 典藏小卡——${state.title}✨ 附成品图～`; }

    document.getElementById('stage-0').onclick = () => goStep(1);
    document.getElementById('btn-to-s2').onclick = () => goStep(2);
    document.getElementById('btn-back-s1').onclick = () => goStep(1);
    document.getElementById('btn-pick').onclick = () => document.getElementById('card-file').click();
    let photoRequest = 0;
    document.getElementById('card-file').onchange = e => {
      const input = e.target;
      const file = input.files && input.files[0];
      if (!file) return;
      input.value='';if(file&&file.size>16*1024*1024){toast('照片过大，请选择不超过 16 MB 的图片');return}
      const request = ++photoRequest;
      const save = document.getElementById('btn-save');
      const share = document.getElementById('btn-share');
      save.disabled = share.disabled = true;
      toast('正在读取照片');

      function finish(photo) {
        if (request !== photoRequest) return;
        save.disabled = share.disabled = false;
        if (!photo) {
          toast('照片未能打开，已保留原图。请重新选择 JPG 或 PNG。');
          return;
        }
        state.img = photo;
        buildPoster();
        toast('已替换照片');
      }

      const reader = new FileReader();
      reader.onerror = reader.onabort = () => finish(null);
      reader.onload = () => {
        const photo = new Image();
        photo.onerror = () => finish(null);
        photo.onload = () => finish(photo);
        photo.src = String(reader.result);
      };
      try { reader.readAsDataURL(file); } catch (error) { finish(null); }
    };
    document.getElementById('btn-edit').onclick = () => { document.getElementById('in-title').value = state.title; document.getElementById('in-sub').value = state.sub; webOutput.open(document.getElementById('edit-dialog')); };
    document.getElementById('btn-confirm-edit').onclick = () => { state.title = document.getElementById('in-title').value.trim() || '今日小卡'; state.sub = document.getElementById('in-sub').value.trim() || '见字如面'; document.getElementById('edit-dialog').close(); buildPoster(); };
    document.getElementById('btn-save').onclick = async () => { if (!state.posterCanvas) return; try { toast(webOutput.save(state.posterCanvas, `小卡工作室-${state.title}.png`)); } catch (e) { toast(e && e.message ? e.message : '保存未完成'); } };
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
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 const scale=Math.max(w/pic.width,h/pic.height)*q.zoom/100;
 const a=pic.width*scale,b=pic.height*scale;
 ctx.translate(x,y);
 if(q.mirror){ctx.translate(w,0);ctx.scale(-1,1)}
 ctx.drawImage(pic,(w-a)*(q.x+100)/200,(h-b)*(q.y+100)/200,a,b);ctx.restore()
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
function reloadControls(){
 const q=slots[which];
 for(const id of ['title','sub','zoom','x','y'])field('series-'+id).value=q[id];
 field('series-mark').value=q.seal;field('series-frame').selectedIndex=q.layout;
 serial.querySelectorAll('[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.id)===which)));
 field('series-mirror').setAttribute('aria-pressed',String(q.mirror));field('series-error').textContent='';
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
a4.onclick=()=>{const url=URL.createObjectURL(png300(printCards())),a=document.createElement('a');a.href=url;a.download='四格套印-A4-300dpi.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),25000)};
field('save-set').onclick=()=>webOutput.save(field('series-preview'),'四格套印-'+field('series').value+'.png');
serial.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{which=Number(b.dataset.id);reloadControls()});
serial.querySelector('.close-studio').onclick=()=>serial.close();
field('collection-open').onclick=()=>{if(!slots)slots=[0,1,2,3].map(restartSlot);serial.showModal();reloadControls();serial.scrollTop=0};
field('series').oninput=sheet;field('stock').oninput=sheet;
for(const k of ['title','sub','zoom','x','y'])field('series-'+k).oninput=e=>{slots[which][k]=['title','sub'].includes(k)?e.target.value:Number(e.target.value);sheet()};
field('series-mark').oninput=e=>{slots[which].seal=Array.from(e.target.value)[0]||'卡';sheet()};
field('series-frame').onchange=e=>{slots[which].layout=e.target.selectedIndex;sheet()};
field('series-fill').onclick=()=>{slots.forEach(q=>q.layout=slots[which].layout);sheet()};
field('series-mirror').onclick=()=>{slots[which].mirror=!slots[which].mirror;reloadControls()};
field('series-reset').onclick=()=>{Object.assign(slots[which],defaults());reloadControls()};
field('series-use').onclick=()=>{slots[which].img=state.img;Object.assign(slots[which],defaults());reloadControls()};
field('series-next').onclick=()=>{const next=(which+1)%4;[slots[which],slots[next]]=[slots[next],slots[which]];which=next;reloadControls()};
field('series-photo').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>16*1024*1024){field('series-error').textContent='请选 16 MB 以内的 JPG、PNG 或 WebP 图片。';return}
 const target=slots[which],url=URL.createObjectURL(f);let seq=++readToken;
 try{const image=new Image();image.src=url;await image.decode();if(seq!==readToken)return;
 const temp=document.createElement('canvas'),scale=Math.min(1,2200/Math.max(image.width,image.height));
 temp.width=Math.max(1,Math.round(image.width*scale));temp.height=Math.max(1,Math.round(image.height*scale));
 temp.getContext('2d').drawImage(image,0,0,temp.width,temp.height);target.img=temp;Object.assign(target,defaults());reloadControls()}
 catch{field('series-error').textContent='这张照片暂时无法读取，原小卡保留。'}finally{URL.revokeObjectURL(url)}
};

})();

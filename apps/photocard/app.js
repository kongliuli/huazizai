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
})();

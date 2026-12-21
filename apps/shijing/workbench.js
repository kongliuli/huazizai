(() => {
'use strict';
const own = document.currentScript.src;
const $=(sel,scope=document)=>scope.querySelector(sel), all=(sel,scope=document)=>Array.from(scope.querySelectorAll(sel));
const esc=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const serif='Georgia,"Songti SC","SimSun",serif',sans='"PingFang SC","Microsoft YaHei",sans-serif';
function art(c){
 const g=c.getContext('2d');c.width=1080;c.height=1440;
 const fill=(x,y,w,h,col,r=0)=>{g.fillStyle=col;g.beginPath();if(r&&g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()};
 const line=(x,y,X,Y,col,n=2)=>{g.strokeStyle=col;g.lineWidth=n;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
 const circle=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
 const txt=(str,x,y,size,col,font=sans,weight=400,align='left',max=932)=>{
    g.font=weight+' '+size+'px '+font;g.textBaseline='middle';g.textAlign=align;g.fillStyle=col;g.fillText(String(str),x,y,max)
 };
 const picture=(img,x,y,w,h)=>{
    const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
    g.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
 };
 return {g,fill,line,circle,txt,picture};
}
const image=async src=>{const i=new Image();i.src=src;await i.decode();return i};
const init=(selector,label,small,palette,load)=>{
 const host=document.createElement('div');
 host.setAttribute('data-workbench','true');
 host.style.cssText='display:block;width:100%;max-width:100%;min-width:0;';
 const shadow=host.attachShadow({mode:'open'});
 const [ink,muted,paper,accent,light,border,cta]=palette;
 shadow.innerHTML=`<style>
 *{box-sizing:border-box}
 :host{font:14px/1.55 "PingFang SC","Microsoft YaHei",sans-serif;color:${ink}}
 button,select{cursor:pointer;color:inherit;font:inherit;min-height:44px;touch-action:manipulation}
 button{padding:0 12px;border:0;background:transparent;transition:background-color .18s ease,border-color .18s ease,color .18s ease,box-shadow .2s ease,transform .16s ease}
 button:active:not(:disabled){transform:translateY(1px)}
 button:disabled{cursor:default;opacity:.45;box-shadow:none}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #9b5232;outline-offset:2px}
 .entry{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 18px;width:100%;text-align:left;background:linear-gradient(100deg,${light} 0%,${paper} 68%);color:${ink};border:1px solid ${border};border-left:3px solid ${accent};border-radius:8px;margin:14px 0 8px;box-shadow:inset 0 0 0 1px rgba(255,253,246,.82),0 8px 20px -16px rgba(18,52,42,.34)}
 .entry:hover{border-color:#ad9362;border-left-color:#964c2d;background:linear-gradient(100deg,#ece3ce 0%,#fcf9f0 68%);box-shadow:inset 0 0 0 1px rgba(255,253,246,.9),0 12px 24px -16px rgba(18,52,42,.45)}
 .entry b{font-family:Georgia,"Songti SC","Noto Serif SC",serif;font-size:15.5px;color:${accent};font-weight:600;letter-spacing:.03em}
 .entry em{display:block;font-size:12px;line-height:1.62;color:${muted};font-style:normal;margin-top:4px}
 .entry>span+span{font:22px Georgia;color:#964c2d;transition:transform .2s ease}
 .entry:hover>span+span{transform:translate(2px,-2px)}
 dialog{position:fixed;inset:0;margin:auto;width:min(890px,calc(100vw - 24px));max-width:none;max-height:91vh;max-height:91dvh;overflow:auto;background:${paper};color:${ink};border:1px solid ${border};border-radius:14px;padding:20px 24px calc(22px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain;font:14px/1.62 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 26px 64px -22px rgba(10,26,20,.64),inset 0 0 0 1px rgba(255,253,246,.76);scrollbar-color:#c6b28b #f2ead8}
 dialog::backdrop{background:rgba(11,24,20,.74);backdrop-filter:blur(6px)}
 h2,p,small{margin:0}
 header,.row,.buttons{display:flex;align-items:center;justify-content:space-between;gap:8px}
 header{border-bottom:1px solid ${border};margin:-20px -24px 18px;padding:12px 24px 10px;position:sticky;z-index:4;top:-20px;background:rgba(251,247,236,.96);backdrop-filter:blur(8px);box-shadow:0 1px 0 rgba(255,253,246,.85),0 8px 18px -14px rgba(18,52,42,.26)}
 h2{font:600 21px/1.35 Georgia,"Songti SC","Noto Serif SC",serif;letter-spacing:.04em;color:#15382f}
 .close{font-size:22px;min-width:44px;min-height:44px;border-radius:8px;border:1px solid transparent;color:#314d43;display:grid;place-items:center;padding:0}
 .close:hover{background:#efe7d4;border-color:${border};color:#14362d}
 .studio{display:grid;grid-template-columns:1.05fr 1fr;gap:24px;align-items:start}
 .visual{position:relative;display:flex;align-items:center;justify-content:center;padding:18px;border-radius:10px;background:radial-gradient(ellipse at 50% 34%,#235244 0%,#163a30 72%,#102b23 100%);border:1px solid #bfa474;box-shadow:inset 0 0 0 4px rgba(16,43,35,.9),inset 0 0 0 5px rgba(219,191,136,.32),0 14px 28px -18px rgba(10,28,22,.52)}
 canvas,.visual img{width:100%;height:auto;max-height:68vh;max-height:68dvh;object-fit:contain;display:block;border-radius:3px;box-shadow:0 14px 32px -10px rgba(0,0,0,.58),0 0 0 1px rgba(255,250,236,.32)}
 [hidden]{display:none!important}
 .controls{min-width:0}
 p{font-size:14px;line-height:1.78;color:${muted};margin:7px 0 12px}
 .key,fieldset legend{font-family:Georgia,"Songti SC","Noto Serif SC",serif;font-size:15.5px;line-height:1.55;font-weight:600;color:#173930;letter-spacing:.02em}
 .draw-state{color:${accent};margin:10px 0 9px;font-size:12.5px;line-height:1.6;display:block;padding:6px 10px;border-radius:6px;background:rgba(24,75,62,.07);border:1px solid rgba(24,75,62,.16)}
 .note{font-size:12px;line-height:1.72;color:#626e65;margin-top:10px}
 fieldset{display:block;margin:0 0 14px;border:none;padding:0}
 label{display:block;margin:5px 0}
 select{display:block;width:100%;min-width:0;padding:5px 10px;background:#fffdf7;border:1px solid ${border};border-radius:7px}
 .row{align-items:end}
 .row label{flex:1;min-width:0}
 input[type=checkbox]{width:17px;height:17px;accent-color:${accent};margin:0 8px 0 0;flex-shrink:0}
 .check{display:flex;align-items:center;gap:4px;min-height:44px;line-height:1.55;padding:4px 10px;margin:4px -10px 8px;border-radius:7px;cursor:pointer;color:#223a32;transition:background-color .16s ease}
 .check:hover{background:rgba(207,192,162,.24)}
 .check input{margin-right:6px}
 .line{height:1px;background:${border};margin:12px 0}
 .chip{padding:6px 12px;line-height:1.45;background:#fffdf7;border:1px solid #c5b494;border-radius:7px;color:#244238;font-size:13.5px}
 .chip:hover{background:#f2ebda;border-color:#9e8559}
 .chips{display:flex;gap:8px;flex-wrap:wrap;margin:9px 0 12px}
 .chip[aria-pressed=true]{font-weight:600;border-color:#12362d;color:${cta};background:linear-gradient(180deg,#1d5647,#153f34);box-shadow:0 4px 12px -5px rgba(18,54,44,.48)}
 .focus{padding:13px 16px;background:linear-gradient(180deg,#f5efdf,#efe7d3);border:1px solid rgba(196,176,138,.65);border-left:3px solid #964c2d;border-radius:2px 8px 8px 2px;line-height:1.78;margin:10px 0 14px;color:${ink};box-shadow:inset 0 1px 0 rgba(255,253,246,.7)}
 .focus small{color:${muted}}
 .save{display:flex;justify-content:center;align-items:center;gap:10px;padding:11px 14px;border-radius:8px;color:${cta};background:linear-gradient(180deg,#1e5949,#153f34);border:1px solid #103229;width:100%;font-weight:600;font-size:14.5px;min-height:46px;letter-spacing:.03em;box-shadow:0 6px 16px -6px rgba(18,56,46,.52),inset 0 1px 0 rgba(232,206,154,.28)}
 .save:hover:not(:disabled){background:linear-gradient(180deg,#236654,#18493c);box-shadow:0 8px 20px -6px rgba(18,56,46,.62),inset 0 1px 0 rgba(232,206,154,.38)}
 .lbl{margin-top:7px;font-size:12px;color:${muted}}
 .meta{font-size:13px;line-height:1.72;color:#3d5047;word-break:break-word}
 .error{color:#8e3c28;padding:12px 0;font-weight:500}
 .workspace-problem{padding:14px 4px;font-size:14px;line-height:1.8}
 .workspace-problem strong{color:${accent}}
 @media(max-width:680px){
 dialog{padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px));border-radius:12px}
 header{margin:-14px -16px 12px;padding:8px 16px 6px;top:-14px}
 .studio{display:block}
 .visual{padding:10px;border-radius:8px}
 canvas,.visual img{height:auto;max-height:38vh;max-height:38dvh}
 .controls{padding-top:12px}
 .entry{padding:13px 14px}
 .entry b{font-size:14.5px}
 .row{gap:7px}
 h2{font-size:18px}
 .save{font-size:14px}
 .footer{position:sticky;bottom:0;background:linear-gradient(180deg,rgba(251,247,236,.92),${paper} 24%);backdrop-filter:blur(6px);padding:6px 0 calc(10px + env(safe-area-inset-bottom,0px));margin-top:6px}
 }
 @media(prefers-reduced-motion:no-preference){
 dialog[open]{animation:wb-open .22s cubic-bezier(.2,.8,.2,1)}
 @keyframes wb-open{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}
 }
 @media(prefers-reduced-motion:reduce){
 button,.entry>span+span,.check{transition:none}
 .entry:hover>span+span{transform:none}
 }
 </style><button class="entry" type="button"><span><b>${label}</b><em>${small}</em></span><span aria-hidden="true">↗</span></button>
 <dialog aria-label="${label}"><header><h2>${label}</h2><button class="close" aria-label="关闭工作台" type="button">×</button></header><div class="body"></div></dialog>`;
 const entry=$('.entry',shadow),d=$('dialog',shadow),body=$('.body',d);
 const update=()=>{
  const anchor=$(selector);
  if(!anchor){if(host.isConnected)host.remove();return}
  if(host.parentNode!==anchor)anchor.append(host);
 };
 new MutationObserver(update).observe(document.getElementById('root'),{childList:true,subtree:true});
 update();
 let run=0;
 $('.close',d).onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 d.addEventListener('close',()=>{run++;body.replaceChildren();if(entry.isConnected)entry.focus({preventScroll:true})});
 entry.setAttribute('aria-label',label);
 entry.addEventListener('click',async()=>{
   const id=++run;
   body.innerHTML='<p>正在整理画面…</p>';d.showModal();d.scrollTop=0;
   try{
     const spec=await load();if(id!==run||!d.open)return;
     if(spec.empty){body.innerHTML='<div class="workspace-problem">'+spec.empty+'</div>';return}
     body.innerHTML=`<div class="studio"><div class="visual"><canvas role="img" aria-label="${label}预览" width="1080" height="1440"></canvas><img class="preview-img" alt="${label}预览" hidden></div><div class="controls">${spec.controls}<div class="footer"><span class="draw-state" role="status"></span><button type="button" class="save">保存${spec.noun} PNG</button></div><p class="note">${spec.privacy}</p></div></div>`;
     const canvas=$('canvas',body),img=$('.preview-img',body),state=$('.draw-state',body),save=$('.save',body);
     let lastUrl='';
     const refresh=()=>{
       save.disabled=true;canvas.hidden=false;img.hidden=true;lastUrl='';
       try{
         const result=spec.draw(body,art(canvas));state.textContent=result.hint;save.disabled=!result.ok;
         if(result.ok){try{lastUrl=canvas.toDataURL('image/png');img.src=lastUrl;img.hidden=false;canvas.hidden=true}catch{}}
       }
       catch(e){state.textContent='未能完成绘图，请关闭后重新打开。'}
     };
     body.onchange=refresh;
     body.onclick=e=>{
       const b=e.target.closest('[data-choice]');
       if(!b)return;
       const scope=b.closest('.chips');
       all('[data-choice]',scope).forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
       refresh()
     };
     refresh();
     save.onclick=()=>{
       if(save.disabled)return;
       try{const url=lastUrl||canvas.toDataURL('image/png');const a=document.createElement('a');a.href=url;a.download=spec.file+'.png';a.click();state.textContent='已请求保存 · 1080 × 1440（手机也可长按预览图保存）';}
       catch(e){if(lastUrl){img.src=lastUrl;img.hidden=false;canvas.hidden=true}state.textContent='未能自动下载，可长按上方预览图保存。'}
     };
   }catch(error){if(id===run&&d.open)body.innerHTML='<div class="error" role="alert">资料还没准备好。请检查当前页面，稍后重试。</div>'}
 });
};
const choices=(label,entries)=>`<fieldset><legend>${label}</legend><div class="chips">${entries.map((s,i)=>`<button type="button" class="chip" data-choice="${i}" aria-pressed="${i===0}">${esc(s)}</button>`).join('')}</div></fieldset>`;
const picked=scope=>Number($('.chip[aria-pressed=true]',scope).dataset.choice);
init('.result-hero-card','双人六维对照卡','把两位人物放进同一张图，看你在哪些方面更接近谁。',
 ['#1d352d','#55675d','#fbf7ec','#184b3e','#f2ebda','#cbb996','#fff9eb'],async()=>{
 const names=all('.result-switcher-body strong').map(x=>x.textContent.trim());
 const items=all('.dimension-row').map(el=>({title:$('h3',el).textContent.trim(),value:Number.parseFloat($('.dimension-user',el).style.left)}));
 if(items.length!==6||names.length!==2||items.some(i=>!Number.isFinite(i.value)))return {empty:'请等待两位人物与六维读数出现后再打开。'};
 const load=async p=>{const r=await fetch(new URL(p,own));if(!r.ok)throw Error();return r.json()};
 const loadIndex=()=>{const pkg=window.__MIRROR_PACKAGE__?.table?.['/data/figures/index.json'];if(pkg)return Promise.resolve(pkg);return window.__SHIJING_CATALOG__?.getFiguresIndex?window.__SHIJING_CATALOG__.getFiguresIndex():load('data/figures/index.json')};
 const loadCredits=()=>{const pkg=window.__MIRROR_PACKAGE__?.table?.['/portraits/credits.json'];if(pkg)return Promise.resolve(pkg);return window.__SHIJING_CATALOG__?.getPortraitCredits?window.__SHIJING_CATALOG__.getPortraitCredits():load('portraits/credits.json')};
 const [catalog,catalogCredits]=await Promise.all([loadIndex(),loadCredits().catch(()=>({entries:[]}))]);
 const f=names.map(n=>catalog.figures.find(i=>i.name===n));
 const credits=f.map(i=>catalogCredits.entries.find(c=>c.id===i.id));
 const photos=await Promise.all(f.map(i=>image(new URL(i.portraitUrl.replace(/^\//,''),own).href)));
 const keys=['reason','order','social','drive','empathy','risk'];
 const rows=items.map((item,i)=>{
   const a=f[0].vector[keys[i]],b=f[1].vector[keys[i]];
   const ea=Math.abs(a-item.value),wb=Math.abs(b-item.value);
   return {...item,a,b,ea,wb,delta:Math.abs(a-b),closest:ea===wb?2:ea<wb?0:1}
 });
 const calc=(index)=>rows.filter(r=>r.closest===index).length;
 return {noun:'双人卡',file:'史镜-双人六维对照',privacy:'人物分数来自本作设定。默认只导出两位人物，勾选后才会显示本人的六维数值。不会写入原答卷。',controls:
 `<div class="key">你的六项读数更接近谁？</div><p>按每一项分数的距离分别比较。此处不重新计算人物总相似度。</p>
 <div class="focus">${esc(names[0])}　${calc(0)} 项<br>${esc(names[1])}　${calc(1)} 项<br><small>与双方距离相同　${calc(2)} 项</small></div>
 ${choices('先看什么',['人物反差','原有顺序','我的不同'])}
 <p class="meta"></p>
 <label class="check"><input type="checkbox" name="mine">在图片中加上我的读数</label>`,
 draw(scope,a){
  const {g,fill,line,circle,txt,picture}=a;
  const self=$('[name=mine]',scope).checked,order=picked(scope);
  const list=rows.slice();
  if(order===0)list.sort((x,y)=>y.delta-x.delta);
  if(order===2)list.sort((x,y)=>Math.min(y.ea,y.wb)-Math.min(x.ea,x.wb));
  const top=list[0];
  $('.meta',scope).textContent=order===2?`${top.title}上，你与两人的距离分别是 ${top.ea}、${top.wb} 分。`:
     `首项「${top.title}」两位相差 ${top.delta} 分。你的读数为 ${top.value}，${top.closest===2?'与两人距离相同':'更靠近'+names[top.closest]}。`;
  const ink='#153f35',gold='#9b582e',sheet='#f6efe1',white='#fffaf0',gray='#5d655a';
  fill(0,0,1080,1440,sheet);fill(0,0,1080,501,ink);
  txt('史  镜',68,73,55,white,serif,700);txt('双人物对照  /  六维性格',1012,74,28,'#e2cda2',sans,500,'right');
  line(68,121,1012,121,'#88957c',1);
  f.forEach((r,i)=>{
    const x=i?799:281,tx=x-126;
    g.save();g.beginPath();g.moveTo(tx,438);g.lineTo(tx,265);g.arc(x,265,126,Math.PI,Math.PI*2);g.lineTo(tx+252,438);g.closePath();g.fillStyle='#e5d2ab';g.fill();g.clip();
    picture(photos[i],tx,144,252,306);g.restore();
    txt(i?'西 方':'东 方',i?969:103,250,24,'#e6cb9f',serif,600,'center',95);
    txt(r.name,x,476,37,white,serif,700,'center',465);
  });
  line(540,172,540,426,'#82917b',1.5);circle(540,272,33,'#a73d2e');txt('镜',540,271,36,white,serif,700,'center');
  txt(self?'三个人，六个切面':'从六个角度看两位人物',69,571,45,ink,serif,700);
  const cols=self?[811,891,975]:[864,958];
  ['东','西',...(self?['我']:[])].forEach((s,i)=>{circle(cols[i],634,20,[ink,gold,'#973545'][i]);txt(s,cols[i],635,24,white,sans,600,'center')});
  txt('0',245,631,22,gray);txt('50',504,631,22,gray,sans,400,'center');txt('100',761,631,22,gray,sans,400,'right');
  const visible=(!self&&order===2)?rows:list;
  for(let i=0;i<6;i++){
    const v=visible[i],y=696+i*69;
    txt(v.title,69,y,30,ink,serif,600);
    line(246,y,763,y,'#cbbda6',3);line(504,y-14,504,y+14,'#bdac8d',2);
    const vals=[v.a,v.b,...(self?[v.value]:[])];
    vals.forEach((num,k)=>{const x=246+5.17*num,c=[ink,gold,'#973545'][k],off=k===0?-9:k===1?9:0;
      circle(x,y+off,10,sheet);circle(x,y+off,8,c);txt(num,cols[k],y,30,c,'Georgia,serif',600,'center')})
  }
  line(68,1093,1012,1093,'#bba989',2);
  txt('分数是倾向坐标，不代表高低优劣。',70,1139,25,gray);
  credits.forEach((cr,i)=>{
    if(!cr)return;
    const y=1200+i*101;
    txt(`${names[i]} · ${cr.kindLabel||'画像'} · ${(cr.artist||'作者不详').replace('Unknown author Unknown author','作者不详')} · ${cr.license||''}`,70,y,23,ink,sans,500,'left',935);
    txt(`commons.wikimedia.org/?curid=${cr.commonsPageId||''}   ·   ${cr.licenseUrl||''}`,70,y+33,20,gray,sans,400,'left',935);
  });
  txt(credits.some(cr=>cr?.license?.includes('BY-SA'))?'画像沿用各自原许可；本图编排遵循相应的相同方式共享条款。':'图像来源与许可见上方。人物读数仅作自我探索参考。',70,1392,21,gray,sans,400,'left',935);
  return {ok:true,hint:self?'图片含本人六维读数，不含答案':order===2?'为保密，图片恢复常规顺序，不显示个人分数':'仅两位历史人物 · 不含个人分数'};
 }};
});

})();

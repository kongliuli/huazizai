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
 :host{font:14px/1.55 "Microsoft YaHei","PingFang SC",sans-serif;color:${ink}}
 button,select{cursor:pointer;color:inherit;font:inherit;min-height:44px;touch-action:manipulation}
 button{padding:0 12px;border:0;background:transparent}
 button:disabled{cursor:default;opacity:.45}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid ${accent};outline-offset:2px}
 .entry{
  display:flex;align-items:center;justify-content:space-between;gap:14px;
  padding:15px 18px;width:100%;text-align:left;
  background:
   repeating-linear-gradient(0deg,rgba(120,88,56,.024) 0 1px,transparent 1px 5px),
   linear-gradient(135deg,${paper} 0%,${light} 100%);
  color:${ink};border:1px solid ${border};border-radius:10px;margin:14px 0 8px;
  box-shadow:0 3px 10px rgba(69,56,44,.06);
  transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease;
 }
 .entry:hover{border-color:${accent};box-shadow:0 6px 16px rgba(69,56,44,.11);transform:translateY(-1px)}
 .entry:active{transform:translateY(0)}
 .entry b{font:600 16px/1.4 Georgia,"Songti SC",serif;color:${accent};letter-spacing:.03em}
 .entry em{display:block;font-size:12px;line-height:1.65;color:${muted};font-style:normal;margin-top:4px}
 .entry>span+span{
  font:20px Georgia;color:${accent};
  width:34px;height:34px;flex-shrink:0;
  display:inline-flex;align-items:center;justify-content:center;
  border-radius:50%;border:1px solid ${border};background:${paper};
  transition:transform .18s ease,background-color .18s ease,color .18s ease,border-color .18s ease;
 }
 .entry:hover>span+span{transform:translate(2px,-1px);background:${accent};border-color:${accent};color:${cta}}
 dialog{
  position:fixed;inset:0;margin:auto;
  width:min(880px,calc(100vw - 24px));max-width:none;max-height:91vh;max-height:91dvh;
  overflow:auto;
  background:
   repeating-linear-gradient(0deg,rgba(120,88,56,.018) 0 1px,transparent 1px 5px),
   ${paper};
  color:${ink};border:1px solid ${border};border-radius:16px;padding:20px 24px;
  overscroll-behavior:contain;font:14px/1.6 "Microsoft YaHei","PingFang SC",sans-serif;
  box-shadow:0 24px 60px rgba(24,18,12,.28),0 2px 8px rgba(24,18,12,.12);
 }
 dialog::backdrop{background:rgba(19,17,14,.72);backdrop-filter:blur(5px)}
 h2,p,small{margin:0}
 header,.row,.buttons{display:flex;align-items:center;justify-content:space-between;gap:8px}
 header{
  border-bottom:1px solid ${border};margin:-20px -24px 18px;padding:12px 24px 10px;
  position:sticky;z-index:4;top:-20px;
  background:rgba(255,250,242,.94);backdrop-filter:blur(6px);
 }
 h2{font:600 21px Georgia,"Songti SC","SimSun",serif;letter-spacing:.04em}
 .close{
  font-size:22px;min-width:44px;min-height:44px;
  border-radius:8px;border:1px solid ${border};background:${light};color:${ink};
  display:inline-flex;align-items:center;justify-content:center;
  transition:background-color .16s ease,border-color .16s ease;
 }
 .close:hover{background:${border};border-color:${accent}}
 .studio{display:grid;grid-template-columns:1.05fr 1fr;gap:24px;align-items:start}
 .visual{
  position:relative;display:flex;align-items:center;justify-content:center;
  padding:18px;border-radius:10px;
  background:
   radial-gradient(rgba(120,88,56,.11) 1px,transparent 1px) 0 0/14px 14px,
   ${light};
  border:1px solid ${border};
  box-shadow:inset 0 1px 5px rgba(69,56,44,.08);
 }
 canvas,.visual img.fallback-img{
  width:100%;height:auto;max-height:69vh;object-fit:contain;display:block;
  border-radius:4px;
  box-shadow:0 10px 28px rgba(48,36,20,.16),0 1px 3px rgba(48,36,20,.1);
 }
 .controls{min-width:0}
 p{font-size:14px;line-height:1.75;color:${muted};margin:7px 0 11px}
 .key,fieldset legend{font-size:14px;line-height:1.6;font-weight:600;color:${ink};letter-spacing:.03em;margin-bottom:6px}
 .draw-state{
  color:${accent};margin:0 0 10px;font-size:12px;line-height:1.55;display:block;
  padding:6px 10px;border-radius:6px;background:${light};border:1px solid ${border};
 }
 .draw-state:empty{display:none}
 .note{font-size:12px;line-height:1.7;color:${muted};margin-top:10px}
 fieldset{display:block;margin:0 0 14px;border:none;padding:0}
 label{display:block;margin:5px 0}
 select{
  display:block;width:100%;min-width:0;padding:6px 10px;
  background:${paper};border:1px solid ${border};border-radius:6px;
  transition:border-color .16s ease;
 }
 select:hover{border-color:${accent}}
 .row{align-items:end}
 .row label{flex:1;min-width:0}
 .days{gap:6px;margin:4px 0 10px}
 input[type=checkbox]{width:16px;height:16px;accent-color:${accent};margin:0 8px 0 0;flex-shrink:0}
 .check{
  display:flex;align-items:center;gap:2px;min-height:44px;line-height:1.5;
  padding:0 10px;margin:0;border-radius:7px;
  border:1px solid ${border};background:${paper};
  font-variant-numeric:tabular-nums;
  transition:background-color .16s ease,border-color .16s ease;
 }
 .check:hover{background:${light};border-color:${accent}}
 .check:has(input:checked){background:${light};border-color:${accent};font-weight:500}
 .controls>.check{margin:6px 0 12px}
 .line{height:1px;background:${border};margin:12px 0}
 .chip{
  padding:6px 13px;line-height:1.5;
  background:${paper};border:1px solid ${border};border-radius:7px;
  transition:background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease;
 }
 .chip:hover{background:${light};border-color:${accent}}
 .chips{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px}
 .chip[aria-pressed=true]{
  font-weight:600;border:1px solid ${accent};color:${cta};background:${accent};
  box-shadow:0 2px 6px rgba(120,88,56,.22);
 }
 .focus{
  padding:12px 14px;border-radius:7px;
  background:${light};border:1px solid ${border};border-left:3px solid ${accent};
  line-height:1.7;margin:10px 0 14px;color:${ink};
 }
 .focus strong{letter-spacing:.02em}
 .focus small{color:${muted}}
 .footer{
  margin-top:14px;padding-top:12px;border-top:1px solid ${border};
  padding-bottom:env(safe-area-inset-bottom);
 }
 .save{
  display:flex;justify-content:center;align-items:center;gap:10px;
  padding:11px 14px;border-radius:8px;
  color:${cta};background:linear-gradient(180deg,${accent} 0%,#63462a 100%);
  width:100%;font-weight:600;letter-spacing:.03em;min-height:46px;
  box-shadow:0 3px 10px rgba(99,70,42,.24);
  transition:filter .16s ease,transform .14s ease,box-shadow .16s ease;
 }
 .save:hover:not(:disabled){filter:brightness(1.06);box-shadow:0 5px 14px rgba(99,70,42,.3)}
 .save:active:not(:disabled){transform:translateY(1px)}
 .lbl{margin-top:7px;font-size:12px;color:${muted}}
 .meta{font-size:13px;word-break:break-word}
 .error{color:${accent};padding:10px 0}
 .workspace-problem{padding:12px 2px;font-size:14px;line-height:1.8}
 .workspace-problem strong{color:${accent}}
 @media(max-width:680px){
  dialog{padding:14px}
  header{margin:-14px -14px 12px;padding:10px 14px 8px;top:-14px}
  .studio{display:block}
  .visual{padding:10px}
  canvas,.visual img.fallback-img{height:auto;max-height:37vh;max-height:37dvh}
  .controls{padding-top:12px}
  .entry{padding:13px 14px}
  .entry b{font-size:15px}
  .row{gap:7px}
  h2{font-size:18px}
  .save{font-size:14px}
  .footer{
   position:sticky;bottom:-14px;z-index:3;
   background:rgba(255,250,242,.96);backdrop-filter:blur(6px);
   margin:12px -14px 0;padding:10px 14px calc(12px + env(safe-area-inset-bottom));
  }
 }
 @media(prefers-reduced-motion:reduce){
  .entry,.entry>span+span,.close,select,.check,.chip,.save{transition:none!important}
  .entry:hover,.entry:hover>span+span,.save:active:not(:disabled){transform:none}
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
 d.addEventListener('click',e=>{
   if(e.target!==d)return;
   const r=d.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 });
 d.addEventListener('close',()=>{run++;body.replaceChildren();if(entry.isConnected)entry.focus({preventScroll:true})});
 entry.setAttribute('aria-label',label);
 entry.addEventListener('click',async()=>{
   const id=++run;
   body.innerHTML='<p>正在整理画面…</p>';d.showModal();d.scrollTop=0;
   try{
     const spec=await load();if(id!==run||!d.open)return;
     if(spec.empty){body.innerHTML='<div class="workspace-problem">'+spec.empty+'</div>';return}
     body.innerHTML=`<div class="studio"><div class="visual"><canvas role="img" aria-label="${label}预览" width="1080" height="1440"></canvas></div><div class="controls">${spec.controls}<div class="footer"><span class="draw-state" role="status"></span><button type="button" class="save">保存${spec.noun} PNG</button></div><p class="note">${spec.privacy}</p></div></div>`;
     const canvas=$('canvas',body),visual=$('.visual',body),state=$('.draw-state',body),save=$('.save',body);
     const clearFallback=()=>{const img=$('.fallback-img',visual);if(img)img.remove();canvas.hidden=false};
     const refresh=()=>{
       save.disabled=true;clearFallback();
       try{const result=spec.draw(body,art(canvas));state.textContent=result.hint;save.disabled=!result.ok;}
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
       let url='';
       try{url=canvas.toDataURL('image/png')}catch(e){state.textContent='未能生成图片，请稍后重试。';return}
       try{const a=document.createElement('a');a.href=url;a.download=spec.file+'.png';a.click();state.textContent='已请求保存 · 1080 × 1440';}
       catch(e){
         clearFallback();
         const img=document.createElement('img');
         img.className='fallback-img';img.src=url;img.alt=spec.noun+'预览图，可长按保存';
         canvas.hidden=true;visual.append(img);
         state.textContent='未能自动下载，已切换为图片，请长按预览图保存。';
       }
     };
   }catch(error){if(id===run&&d.open)body.innerHTML='<div class="error" role="alert">资料还没准备好。请检查当前页面，稍后重试。</div>'}
 });
};
const choices=(label,entries)=>`<fieldset><legend>${label}</legend><div class="chips">${entries.map((s,i)=>`<button type="button" class="chip" data-choice="${i}" aria-pressed="${i===0}">${esc(s)}</button>`).join('')}</div></fieldset>`;
const picked=scope=>Number($('.chip[aria-pressed=true]',scope).dataset.choice);
init('.weekstudio','七日配色手册','把排好的颜色收进一张图，按天筛选，找到可以重复穿的主色。',
 ['#45382c','#6c6253','#fffaf2','#785838','#f1e9db','#d4c9b4','#fffaf1'],async()=>{
 const plans=all('.ws-days button').flatMap(el=>{
   const label=el.getAttribute('aria-label')||'';
   const date=label.match(/^\d{4}-\d\d-\d\d/)?.[0];
   if(!date||!label.includes('已安排'))return [];
   const colors=all('em',el).map(piece=>{
      const parts=getComputedStyle(piece).backgroundColor.match(/\d+/g);
      return '#'+parts.slice(0,3).map(v=>Number(v).toString(16).padStart(2,'0')).join('').toUpperCase();
   });
   if(colors.length!==3)return [];
   return [{date,weekday:'周'+'日一二三四五六'[new Date(date+'T12:00:00').getDay()],colors}]
 });
 if(!plans.length)return {empty:'<strong>这一周还没有保存过搭配。</strong><p>回到「配色试穿」点「保存这天」，或点「排满七天」。只有已经保存的颜色会进入手册，推荐草稿不会自动导出。</p>'};
 const light='#f8f4eb',ink='#382f28',tan='#866348',muted='#705d50';
 return {file:'今日穿搭签-配色手册',noun:'配色手册',privacy:'只用已保存的颜色。默认隐去年月日，不读取、导出或上传衣物照片、地点与穿后记录。',controls:
 `<p class="key">挑几天一起看</p><div class="days" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">${plans.map((p,i)=>`<label class="check"><input name="day" value="${i}" type="checkbox" checked>${p.date.slice(5)} ${p.weekday}</label>`).join('')}</div>
   <div class="focus"></div>
   ${choices('查看顺序',['按日期','主色由浅到深'])}
   <label class="check"><input type="checkbox" name="dates">图片加上具体日期</label>`,
 draw(scope,a){
   const {g,fill,line,circle,txt}=a;
   const order=picked(scope),dates=$('input[name=dates]',scope).checked;
   const data=all('[name=day]:checked',scope).map(t=>plans[Number(t.value)]);
   const luminance=hex=>[1,3,5].reduce((n,v,i)=>n+parseInt(hex.slice(v,v+2),16)*[.2126,.7152,.0722][i],0);
   if(order)data.sort((a,b)=>luminance(b.colors[0])-luminance(a.colors[0]));
   fill(0,0,1080,1440,light);
   if(!data.length){$('.focus',scope).textContent='请保留至少一天。';txt('请选择一天搭配',540,705,63,tan,serif,600,'center');return {ok:false,hint:'未选择日期'}}
   const counts={};for(const d of data)counts[d.colors[0]]=(counts[d.colors[0]]||0)+1;
   const most=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
   const unique=Object.keys(counts).length;
   $('.focus',scope).innerHTML='<strong>'+data.length+' 天 · '+unique+' 种主色</strong><br><small>'+(data.length===1?'再选一天，就能看出哪种主色可以复用。':most[1]>1?'主色 '+most[0]+' 用了 '+most[1]+' 次，可优先准备一件同色基础款。':'所选主色各不相同。试着复用同一件基础色单品，减少换装。')+'</small>';
   txt('今日穿搭签',64,90,44,ink,serif,600);
   txt('MY CLOSET    /    COLOUR NOTES',1014,90,24,tan,'Georgia',400,'right');
   line(65,152,1015,152,tan,2);
   txt('一周的配色手册',63,245,75,ink,serif,600);
   txt('选了 '+data.length+' 天，'+unique+' 种主色。',69,341,31,muted);
   const top=416,h=Math.min(224,802/data.length),k=data.length<=3?2:1;
   for(let i=0;i<data.length;i++){
     const y=top+i*h,v=data[i],p=v.colors;
     line(64,y,1015,y,'#d4c8b3',1);
     txt(v.weekday,69,y+h*.39,36,ink,serif,600);
     if(dates)txt(v.date.slice(5).replace('-',' / '),70,y+h*.72,22,muted,'Georgia');
     else txt(String(i+1).padStart(2,'0'),70,y+h*.72,23,tan,'Georgia');
     const weights=[.53,.29,.18];
     let x=213;
     for(let j=0;j<3;j++){
       const width=802*weights[j];
       fill(x,y+14,width-7,h-28,p[j]);
       const tcol=luminance(p[j])>132?'#251e17':'#fff9ed';
       txt(p[j],x+15,y+h*.5,23,tcol,'Georgia',500,'left',width-35);
       x+=width
     }
   }
   const bottom=top+data.length*h;
   line(65,bottom,1014,bottom,'#cbbba3',1.5);
   if(k===2&&data.length<3){
     const y=bottom+90;
     txt('主色留给外套或下装，',70,y,44,ink,serif,500);
     txt('把点缀留给围巾或包。',70,y+77,44,ink,serif,500);
   }
   txt('从左到右　 主色 / 辅色 / 点缀',69,1297,31,ink,sans,600);
   txt(order?'按主色明暗排列':'按保存的日期顺序排列',70,1362,25,muted);
   txt('MY WEEK',1011,1360,24,tan,'Georgia',500,'right');
   return {ok:true,hint:'图片含 '+data.length+' 组配色，'+(dates?'显示日期':'不显示具体日期')};
 }};
});

})();

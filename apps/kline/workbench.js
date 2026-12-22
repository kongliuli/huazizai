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
 :host{font:14px/1.55 "PingFang SC","Microsoft YaHei",sans-serif;color:${ink};font-variant-numeric:tabular-nums}
 button,select,input{font:inherit;color:inherit}
 button,select{cursor:pointer;min-height:44px;touch-action:manipulation;transition:color .18s ease,background-color .18s ease,border-color .18s ease,box-shadow .18s ease,transform .15s ease}
 button{padding:0 12px;border:0;background:transparent}
 button:disabled{cursor:default;opacity:.45;box-shadow:none;transform:none}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #1b4438;outline-offset:2px}
 .entry{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 18px;width:100%;text-align:left;background:linear-gradient(102deg,${light} 58%,rgba(199,155,82,.12));color:${ink};border:1px solid ${border};border-left:3px solid ${accent};border-radius:0 8px 8px 0;margin:14px 0 8px;box-shadow:0 4px 12px -10px rgba(42,31,20,.26)}
 .entry:hover{border-color:#c2af8c;border-left-color:${accent};box-shadow:0 8px 18px -12px rgba(42,31,20,.32)}
 .entry b{font:600 15.5px/1.5 Georgia,"Songti SC",serif;color:${accent};letter-spacing:.01em}
 .entry em{display:block;font-size:12.5px;line-height:1.65;color:${muted};font-style:normal;margin-top:4px}
 .entry>span+span{font:22px Georgia;color:${accent};transition:transform .18s ease}
 .entry:hover>span+span{transform:translate(2px,-2px)}
 dialog{position:fixed;inset:0;margin:auto;width:min(892px,calc(100vw - 24px));max-width:none;max-height:91vh;max-height:91dvh;overflow:auto;background:${paper};color:${ink};border:1px solid #cbb998;border-radius:15px;padding:20px 24px calc(22px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain;font:14px/1.62 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 26px 64px -24px rgba(15,24,20,.55),0 4px 16px -6px rgba(42,31,20,.16)}
 dialog::backdrop{background:rgba(15,22,20,.72);backdrop-filter:blur(5px)}
 h2,p,small{margin:0}
 header,.row,.buttons{display:flex;align-items:center;justify-content:space-between;gap:10px}
 header{border-bottom:1px solid ${border};margin:-20px -24px 18px;padding:12px 24px 10px;position:sticky;z-index:4;top:0;background:rgba(253,249,237,.94);backdrop-filter:blur(8px)}
 h2{font:600 21px/1.4 Georgia,"Songti SC","SimSun",serif;color:#1b3b32;letter-spacing:.02em}
 .close{font-size:24px;min-width:44px;min-height:44px;border-radius:8px;color:${muted}}
 .close:hover{background:${light};color:${ink}}
 .studio{display:grid;grid-template-columns:1.05fr 1fr;gap:24px;align-items:start}
 .visual{position:relative;display:flex;align-items:center;justify-content:center;padding:18px;border-radius:10px;background:radial-gradient(rgba(27,59,50,.11) 1px,transparent 1px) 0 0/14px 14px,linear-gradient(180deg,#f3ead7 0%,#ede2cb 100%);border:1px solid #d5c5a6;box-shadow:inset 0 2px 8px rgba(42,31,20,.08)}
 canvas,.visual img{width:100%;height:auto;max-height:68vh;max-height:68dvh;object-fit:contain;display:block;border-radius:4px;border:1px solid rgba(164,142,106,.38);box-shadow:0 16px 34px -16px rgba(20,40,34,.36),0 2px 8px rgba(42,31,20,.1)}
 .controls{min-width:0}
 p{font-size:13.5px;line-height:1.72;color:${muted};margin:8px 0 11px}
 .key,fieldset legend{font:600 15.5px/1.55 Georgia,"Songti SC",serif;color:#1d3b32;margin-bottom:8px}
 .draw-state{color:#1c4539;background:#efe7d5;border-left:3px solid #c79b52;border-radius:4px;padding:7px 11px;margin:12px 0 10px;font-size:12.5px;line-height:1.55;display:block;font-variant-numeric:tabular-nums}
 .note{font-size:12px;line-height:1.7;color:${muted};margin-top:10px}
 fieldset{display:block;margin:0 0 14px;border:none;padding:0}
 label{display:block;margin:6px 0;font-size:13px;color:${muted}}
 select{display:block;width:100%;min-width:0;margin-top:5px;padding:8px 11px;background:#fffdf7;color:${ink};border:1px solid #cbb999;border-radius:6px;font-variant-numeric:tabular-nums;font-weight:500;box-shadow:inset 0 1px 2px rgba(42,31,20,.05)}
 select:hover{border-color:#ae9872}
 .row{align-items:end;padding:12px 13px 13px;border-radius:8px;background:${light};border:1px solid ${border};margin-bottom:12px}
 .row label{flex:1;min-width:0;margin:0;font-weight:500;color:#4f4135}
 input[type=checkbox]{width:18px;height:18px;accent-color:#1c4438;margin:0 9px 0 0;flex-shrink:0;cursor:pointer}
 .check{display:flex;align-items:center;gap:4px;min-height:44px;padding:6px 12px;margin:7px 0;border-radius:7px;border:1px solid #e1d4bc;background:#fffdf7;color:${ink};font-size:13.5px;line-height:1.55;cursor:pointer;transition:border-color .16s ease,background-color .16s ease}
 .check:hover{border-color:#c4b18e;background:${light}}
 .check input{margin-right:8px}
 .line{height:1px;background:${border};margin:12px 0}
 .chip{padding:6px 11px;line-height:1.5;background:#fffdf7;border:1px solid ${border};border-radius:6px}
 .chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
 .chip[aria-pressed=true]{font-weight:600;border:1px solid ${accent};color:${accent};background:${light}}
 .focus{padding:12px 14px;background:#f7efe0;border:1px solid #dfd0b4;border-left:3px solid #1d4438;border-radius:0 7px 7px 0;line-height:1.7;margin:12px 0;color:${ink};font-variant-numeric:tabular-nums}
 .focus strong{font-size:15px;color:#1b3b32;font-variant-numeric:tabular-nums}
 .focus small{display:inline-block;margin-top:2px;color:${muted};font-variant-numeric:tabular-nums}
 .save{display:flex;justify-content:center;align-items:center;gap:10px;padding:11px 14px;border-radius:7px;color:${cta};background:#1b4438;width:100%;font-weight:600;letter-spacing:.03em;min-height:46px;box-shadow:0 8px 18px -12px rgba(20,52,42,.65)}
 .save:hover:not(:disabled){background:#235547}
 .lbl{margin-top:7px;font-size:12px;color:${muted}}
 .meta{font-size:12.5px;line-height:1.65;color:${muted};word-break:break-word;margin:8px 0 4px}
 .error{color:${accent};padding:10px 0;font-weight:600}
 .workspace-problem{padding:12px 2px;font-size:14px;line-height:1.8}
 .workspace-problem strong{color:${accent}}
 @media(max-width:680px){
 dialog{padding:14px 14px calc(16px + env(safe-area-inset-bottom,0px))}
 .studio{display:block}
 .visual{padding:10px}
 canvas,.visual img{height:auto;max-height:38vh;max-height:38dvh}
 .controls{padding-top:12px}
 .entry{padding:13px 14px}
 .entry b{font-size:14.5px}
 .row{gap:8px;padding:10px}
 header{margin:-14px -14px 12px;padding:10px 14px 8px}
 h2{font-size:18px}
 .save{font-size:14px}
 .footer{background:${paper};padding:4px 0 calc(12px + env(safe-area-inset-bottom,0px))}
 }
 @media(prefers-reduced-motion:reduce){
 button,select,.entry>span+span,.check{transition:none}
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
 let run=0,opener=null;
 $('.close',d).onclick=()=>d.close();
 d.addEventListener('click',e=>{
   if(e.target!==d)return;
   const r=d.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 });
 d.addEventListener('close',()=>{
   run++;body.replaceChildren();
   const back=opener?.isConnected?opener:(entry.isConnected?entry:null);
   opener=null;
   back?.focus({preventScroll:true});
 });
 entry.addEventListener('click',async()=>{
   opener=document.activeElement||entry;
   const id=++run;
   body.innerHTML='<p>正在整理画面…</p>';d.showModal();d.scrollTop=0;
   try{
     const spec=await load();if(id!==run||!d.open)return;
     if(spec.empty){body.innerHTML='<div class="workspace-problem">'+spec.empty+'</div>';return}
     body.innerHTML=`<div class="studio"><div class="visual"><canvas role="img" aria-label="${label}预览" width="1080" height="1440"></canvas></div><div class="controls">${spec.controls}<div class="footer"><span class="draw-state" role="status"></span><button type="button" class="save">保存${spec.noun} PNG</button></div><p class="note">${spec.privacy}</p></div></div>`;
     const canvas=$('canvas',body),state=$('.draw-state',body),save=$('.save',body);
     const refresh=()=>{
       save.disabled=true;canvas.hidden=false;
       const img=$('.visual img',body);if(img)img.hidden=true;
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
       try{url=canvas.toDataURL('image/png')}catch(e){state.textContent='未能导出图片，请关闭后重试。';return}
       const showFallbackImg=()=>{
         let img=$('.visual img',body);
         if(!img){img=document.createElement('img');img.alt=label+'预览';$('.visual',body).append(img)}
         img.src=url;img.hidden=false;canvas.hidden=true;
       };
       try{const a=document.createElement('a');a.href=url;a.download=spec.file+'.png';a.click();showFallbackImg();state.textContent='已请求保存 · 1080 × 1440（手机可长按预览图保存）';}
       catch(e){showFallbackImg();state.textContent='未能下载，可长按预览图保存。'}
     };
   }catch(error){if(id===run&&d.open)body.innerHTML='<div class="error" role="alert">资料还没准备好。请检查当前页面，稍后重试。</div>'}
 });
};
const choices=(label,entries)=>`<fieldset><legend>${label}</legend><div class="chips">${entries.map((s,i)=>`<button type="button" class="chip" data-choice="${i}" aria-pressed="${i===0}">${esc(s)}</button>`).join('')}</div></fieldset>`;
const picked=scope=>Number($('.chip[aria-pressed=true]',scope).dataset.choice);
init('.life-notes','时间切片 · 区间回顾','从眼前十年挑一段，生成独立的时间卡。经历和胶囊原文始终不进入图片。',
 ['#422f25','#6e5745','#fdf9ed','#893d2e','#f5ebd7','#d9cbb1','#fff7e2'],async()=>{
 const rows=all('.life-columns button').map(el=>{
  const labelText=el.getAttribute('aria-label')||'';
  const yearMatch=labelText.match(/(\d{4})\s*年/);
  if(!yearMatch)return null;
  const scoreMatch=labelText.match(/自评\s*(\d+)/);
  const calendar=Number(yearMatch[1]),score=scoreMatch?Number(scoreMatch[1]):null;
  const sim=$('.life-algo',el);
  return {calendar,score,sim:sim?Math.round(114-parseFloat(sim.style.top)*1.28):null}
 }).filter(Boolean);
 if(!rows.length)return {empty:'请等当前年表加载完成后再试。'};
 const personal=!!$('.personal-book'),sample=!!$('section[aria-label*=免填示例]');
 function dateChoice(n,x){return rows.map((r,i)=>`<option value="${i}" ${i===n?'selected':''}>${r.calendar} 年</option>`).join('')}
 return {file:'人生K线-区间回顾',noun:'时间卡',privacy:'图片仅使用区间年份与明确勾选的分数。自评分默认隐藏，不附姓名、生辰或胶囊原文。圆点间有空白时不补线。',controls:
   `<div class="key">这段时间，从哪一年开始？</div>
   <div class="row"><label>起始年<select name="from">${dateChoice(0)}</select></label><label>结束年<select name="to">${dateChoice(rows.length-1)}</select></label></div>
   <div class="focus"></div>
   ${!personal?'<label class="check"><input type="checkbox" name="sim" checked>附上本机模拟分</label>':''}
   <label class="check"><input type="checkbox" name="personal">附上我的自评分（如有）</label>
   <p class="meta"></p>`,
 draw(scope,a){
   const {g,fill,line,circle,txt}=a;
   const start=Number($('[name=from]',scope).value),end=Number($('[name=to]',scope).value);
   const showSim=!!$('[name=sim]',scope)?.checked,showMe=$('[name=personal]',scope).checked;
   const list=rows.slice(start,end+1);
   const green='#16443b',red='#9c422c',milk='#fbf5e7',gold='#d0ab67',gray='#647467';
   fill(0,0,1080,1440,milk);
   if(start>=end){$('.focus',scope).textContent='结束年要晚于起始年。';$('.meta',scope).textContent='';txt('请至少选择连续两年',540,720,50,red,serif,600,'center');return {ok:false,hint:'请调整区间'}}
   const scored=list.filter(row=>row.score!=null);
   const active=showMe&&scored.length;
   const diff=scored.length>=2?scored[scored.length-1].score-scored[0].score:undefined;
   const simulated=list.filter(r=>r.sim!==null);
   const simMean=simulated.length?simulated.reduce((s,r)=>s+r.sim,0)/simulated.length:null;
   $('.focus',scope).innerHTML=`<strong>${list.length} 年 · ${scored.length} 年有自评</strong><br><small>${diff!==undefined?'首末两次自评相差 '+Math.abs(diff)+' 分，不对空白年份补分。':'还没有两次自评，可以只保存年份和回忆问题。'}</small>`;
   $('.meta',scope).textContent=showMe&&!active?'所选区间没有自评。自评不会出现在图片中。':'已选内容会在下载前显示在预览中。';
   fill(0,0,1080,440,green);txt('岁  序   /   时间切片',79,103,33,gold,serif,600);
   txt(list[0].calendar+' — '+list[list.length-1].calendar,76,239,124,milk,'Georgia,serif',500,'left',935);
   txt('把这一段时间，留作一页。',80,362,45,milk,serif,600);
   if(showSim||active){
    const y=s=>903-s*3.08,x=i=>124+(i*843/(list.length-1));
    for(let n=0;n<=100;n+=25){line(120,y(n),976,y(n),'#ded3bd',1.7);txt(n,91,y(n),24,gray,'Georgia',500,'right')}
    const draw=(key,color,width,dashed=false)=>{
      g.save();if(dashed)g.setLineDash([12,11]);
      list.forEach((r,i)=>{if(i&&r[key]!=null&&list[i-1][key]!=null)line(x(i-1),y(list[i-1][key]),x(i),y(r[key]),color,width)});
      g.restore();list.forEach((r,i)=>{if(r[key]!=null){
       circle(x(i),y(r[key]),12,milk);circle(x(i),y(r[key]),9,color);
       const dy=key==='score'?(showSim&&r.sim!==null&&r.score<r.sim?31:-31):(active&&r.score!=null&&r.score<r.sim?-31:31);
       txt(r[key],x(i),y(r[key])+dy,26,color,'Georgia',600,'center')
      }});
    };
    if(showSim){g.setLineDash([9,6]);line(74,515,128,515,green,4);g.setLineDash([]);txt('模拟综合',148,516,31,green);draw('sim',green,4,true)}
    if(active){circle(747,515,10,red);txt('我的自评',773,516,31,red);draw('score',red,5)}
    list.forEach((r,i)=>txt(String(r.calendar).slice(2),x(i),978,28,gray,'Georgia',400,'center'));
    line(79,1036,1000,1036,'#d8c9ad');
    const statement=active&&diff!==undefined?'首末两次自评相差 '+Math.abs(diff)+' 分':active?'一共留下 '+scored.length+' 次自评分':simMean!==null?'这段时间的模拟均值为 '+simMean.toFixed(1)+' 分':'这段时间暂无模拟读数';
    txt(statement,80,1125,49,green,serif,600);
    txt(active?'没有自评的年份保持空白。':'读数依照本机规则生成，不代表个人真实经历。',81,1223,30,gray);
   }else{
     txt('这些年里，有哪件小事',90,652,66,green,serif,600);
     txt('让你改变了看法？',90,759,66,green,serif,600);
     for(let p=0;p<4;p++)line(82,949+94*p,998,949+94*p,'#d6c5a6',2);
   }
   line(80,1310,1000,1310,gold,2);txt('人生 K 线',80,1370,36,green,serif,600);
   txt((showSim?(sample?'示例年表 · ':'')+'模拟仅供自我探索':'不含模拟分'),1000,1370,23,gray,sans,500,'right');
   return {ok:true,hint:'图片含年份'+(showSim?'、模拟分':'')+(active?'、自评分':'')+'，没有私人文字'};
 }};
});

})();

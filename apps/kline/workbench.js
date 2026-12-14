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
 :host{font:14px/1.5 "Microsoft YaHei",sans-serif;color:${ink}}
 button,select{cursor:pointer;color:inherit;font:inherit;min-height:42px}
 button{padding:0 10px;border:0;background:transparent}
 button:disabled{cursor:default;opacity:.45}
 button:focus-visible,select:focus-visible{outline:2px solid ${accent};outline-offset:2px}
 .entry{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 17px;width:100%;text-align:left;background:${light};color:${ink};border:1px solid ${border};border-radius:8px;margin:14px 0 8px}
 .entry b{font-size:15px;color:${accent};font-weight:600}
 .entry em{display:block;font-size:12px;line-height:1.6;color:${muted};font-style:normal;margin-top:4px}
 .entry>span+span{font:24px Georgia;color:${accent}}
 dialog{position:fixed;inset:0;margin:auto;width:min(875px,calc(100vw - 24px));max-width:none;max-height:91vh;max-height:91dvh;overflow:auto;background:${paper};color:${ink};border:1px solid ${border};border-radius:15px;padding:20px 22px;overscroll-behavior:contain;font:14px/1.6 "Microsoft YaHei",sans-serif}
 dialog::backdrop{background:#0d131eab;backdrop-filter:blur(4px)}
 h2,p,small{margin:0}
 header,.row,.buttons{display:flex;align-items:center;justify-content:space-between;gap:8px}
 header{border-bottom:1px solid ${border};margin-bottom:16px;padding-bottom:6px;position:sticky;z-index:4;top:-15px;background:${paper}}
 h2{font:600 22px Georgia,"SimSun",serif}
 .close{font-size:24px;min-width:41px}
 .studio{display:grid;grid-template-columns:1.03fr 1fr;gap:24px;align-items:start}
 .visual{position:relative;display:flex;align-items:center;justify-content:center;padding:14px;background:${light};border:1px solid ${border}}
 canvas{width:100%;height:auto;max-height:69vh;object-fit:contain;display:block}
 .controls{min-width:0}
 p{font-size:14px;line-height:1.75;color:${muted};margin:7px 0 11px}
 .key,fieldset legend{font-size:15px;line-height:1.6;font-weight:600;color:${ink}}
 .draw-state{color:${accent};margin:9px 0;font-size:13px;display:block}
 .note{font-size:12px;line-height:1.7}
 fieldset{display:block;margin:0 0 14px;border:none;padding:0}
 label{display:block;margin:5px 0}
 select{display:block;width:100%;min-width:0;padding:5px 8px;background:${paper};border:1px solid ${border};border-radius:5px}
 .row{align-items:end}
 .row label{flex:1;min-width:0}
 input[type=checkbox]{width:16px;height:16px;accent-color:${accent};margin:0 7px 0 0;flex-shrink:0}
 .check{display:flex;align-items:center;gap:3px;min-height:40px;line-height:1.55}
 .check input{margin-right:6px}
 .line{height:1px;background:${border};margin:12px 0}
 .chip{padding:6px 9px;line-height:1.5;background:${paper};border:1px solid ${border};border-radius:6px}
 .chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
 .chip[aria-pressed=true]{font-weight:600;border:1px solid ${accent};color:${accent};background:${light}}
 .focus{padding:13px 15px;background:${light};border-left:3px solid ${accent};line-height:1.7;margin:10px 0;color:${ink}}
 .focus small{color:${muted}}
 .save{display:flex;justify-content:center;align-items:center;gap:12px;padding:10px 8px;border-radius:6px;color:${cta};background:${accent};width:100%;font-weight:600;min-height:46px}
 .lbl{margin-top:7px;font-size:12px;color:${muted}}
 .meta{font-size:13px;word-break:break-word}
 .error{color:${accent};padding:10px 0}
 .workspace-problem{padding:12px 2px;font-size:14px;line-height:1.8}
 .workspace-problem strong{color:${accent}}
 @media(max-width:680px){
 dialog{padding:14px}
 .studio{display:block}
 .visual{padding:6px}
 canvas{height:auto;max-height:37vh;max-height:37dvh}
 .controls{padding-top:10px}
 .entry{padding:12px}
 .entry b{font-size:14px}
 .row{gap:7px}
 header{margin-bottom:9px;padding:0 0 4px}
 h2{font-size:18px}
 .save{font-size:14px}
 .footer{background:${paper};padding:4px 0 12px}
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
 d.addEventListener('close',()=>{run++;body.replaceChildren();entry.focus({preventScroll:true})});
 entry.setAttribute('aria-label',label);
 entry.addEventListener('click',async()=>{
   const id=++run;
   body.innerHTML='<p>正在整理画面…</p>';d.showModal();d.scrollTop=0;
   try{
     const spec=await load();if(id!==run||!d.open)return;
     if(spec.empty){body.innerHTML='<div class="workspace-problem">'+spec.empty+'</div>';return}
     body.innerHTML=`<div class="studio"><div class="visual"><canvas role="img" aria-label="${label}预览" width="1080" height="1440"></canvas></div><div class="controls">${spec.controls}<div class="footer"><span class="draw-state" role="status"></span><button type="button" class="save">保存${spec.noun} PNG</button></div><p class="note">${spec.privacy}</p></div></div>`;
     const canvas=$('canvas',body),state=$('.draw-state',body),save=$('.save',body);
     const refresh=()=>{
       save.disabled=true;canvas.hidden=false;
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
       try{const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=spec.file+'.png';a.click();state.textContent='已请求保存 · 1080 × 1440';}
       catch(e){state.textContent='未能下载，可长按预览图保存。'}
     };
   }catch(error){if(id===run&&d.open)body.innerHTML='<div class="error" role="alert">资料还没准备好。请检查当前页面，稍后重试。</div>'}
 });
};
const choices=(label,entries)=>`<fieldset><legend>${label}</legend><div class="chips">${entries.map((s,i)=>`<button type="button" class="chip" data-choice="${i}" aria-pressed="${i===0}">${esc(s)}</button>`).join('')}</div></fieldset>`;
const picked=scope=>Number($('.chip[aria-pressed=true]',scope).dataset.choice);
init('.life-notes','时间切片 · 区间回顾','从眼前十年挑一段，生成独立的时间卡。经历和胶囊原文始终不进入图片。',
 ['#422f25','#6e5745','#fdf9ed','#893d2e','#f5ebd7','#d9cbb1','#fff7e2'],async()=>{
 const rows=all('.life-columns button').map(el=>{
  const [calendar,score]=el.getAttribute('aria-label').match(/\d+/g).map(Number);
  const sim=$('.life-algo',el);
  return {calendar,score,sim:sim?Math.round(114-parseFloat(sim.style.top)*1.28):null}
 });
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
    const statement=active&&diff!==undefined?'首末两次自评相差 '+Math.abs(diff)+' 分':active?'一共留下 '+scored.length+' 次自评分':'这段时间的模拟均值为 '+simMean.toFixed(1)+' 分';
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

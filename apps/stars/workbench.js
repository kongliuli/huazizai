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
 button,select{cursor:pointer;color:inherit;font:inherit;min-height:44px;touch-action:manipulation;transition:background-color .2s ease,border-color .2s ease,color .2s ease,transform .18s ease,box-shadow .2s ease}
 button{padding:0 12px;border:0;background:transparent}
 button:active:not(:disabled){transform:scale(.98)}
 button:disabled{cursor:default;opacity:.42}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid ${accent};outline-offset:2px}
 .entry{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:16px 18px;width:100%;text-align:left;background:linear-gradient(125deg,#d3ad621a,#8b6fc41a 65%,transparent),${light};color:${ink};border:1px solid ${border};border-left:3px solid ${accent};border-radius:10px;margin:14px 0 8px;box-shadow:inset 0 1px 0 #fff1cc1c,0 6px 18px #07081236}
 .entry:hover{border-color:${accent};box-shadow:inset 0 1px 0 #fff1cc29,0 10px 24px #0708124d}
 .entry b{font:650 16px/1.4 "Songti SC","STSong","SimSun",Georgia,serif;color:${accent};letter-spacing:.02em}
 .entry em{display:block;font-size:12.5px;line-height:1.62;color:${muted};font-style:normal;margin-top:4px}
 .entry>span+span{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;border:1px solid ${border};background:#ffdf9514;font:20px Georgia,serif;color:${accent};flex-shrink:0;transition:transform .24s cubic-bezier(.22,1,.36,1),background-color .2s ease,border-color .2s ease}
 .entry:hover>span+span{transform:translate(2px,-2px);background:#ffdf9526;border-color:${accent}}
 dialog{position:fixed;inset:0;margin:auto;width:min(900px,calc(100vw - 24px));max-width:none;max-height:91vh;max-height:91dvh;overflow:auto;background:radial-gradient(ellipse at 18% 0%,#4f3c6638,transparent 52%),${paper};color:${ink};border:1px solid #c8a5666e;border-radius:16px;padding:22px 24px calc(22px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain;box-shadow:0 24px 60px #050610b8,inset 0 1px 0 #fff2cf24;font:14px/1.62 "PingFang SC","Microsoft YaHei",sans-serif}
 dialog::backdrop{background:#090c17bf;backdrop-filter:blur(6px)}
 h2,p,small{margin:0}
 header,.row,.buttons{display:flex;align-items:center;justify-content:space-between;gap:10px}
 header{border-bottom:1px solid #c8a5664a;margin:-22px -24px 18px;padding:18px 24px 13px;position:sticky;z-index:4;top:-22px;background:#161529eb;backdrop-filter:blur(8px)}
 h2{font:650 22px/1.35 "Songti SC","STSong","SimSun",Georgia,serif;letter-spacing:.03em;color:${ink}}
 .close{font-size:22px;line-height:1;min-width:44px;min-height:44px;border-radius:50%;border:1px solid #c8a56647;background:#ffdf950d;color:${muted};display:inline-flex;align-items:center;justify-content:center;padding:0}
 .close:hover{color:${accent};border-color:${accent};background:#ffdf951f}
 .studio{display:grid;grid-template-columns:1.06fr 1fr;gap:26px;align-items:start}
 .visual{position:relative;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(ellipse at 50% 34%,#322b4d,#18172b 76%);border:1px solid #c8a5665e;border-radius:12px;box-shadow:inset 0 0 0 1px #ffefc814,inset 0 14px 30px #06071159}
 canvas,.save-fallback{width:100%;height:auto;max-height:69vh;object-fit:contain;display:block;border-radius:6px;border:1px solid #d9ba7b5e;box-shadow:0 16px 34px #050610a6}
 .controls{min-width:0}
 p{font-size:13.5px;line-height:1.75;color:${muted};margin:7px 0 12px}
 .key,fieldset legend{font-size:15px;line-height:1.55;font-weight:600;color:${ink};letter-spacing:.02em}
 .key{font-family:"Songti SC","STSong","SimSun",Georgia,serif;font-size:17px;color:${accent}}
 .draw-state{color:${accent};margin:10px 0 9px;font-size:12.5px;display:block;letter-spacing:.02em}
 .note{font-size:12px;line-height:1.72;color:${muted};opacity:.9}
 fieldset{display:block;margin:0 0 14px;border:none;padding:0}
 label{display:block;margin:5px 0}
 select{display:block;width:100%;min-width:0;padding:7px 10px;background:${light};border:1px solid ${border};border-radius:8px}
 .row{align-items:end}
 .row label{flex:1;min-width:0}
 input[type=checkbox]{width:17px;height:17px;accent-color:${accent};margin:0 8px 0 0;flex-shrink:0;cursor:pointer}
 .check{display:flex;align-items:center;gap:4px;min-height:44px;padding:4px 10px;margin:8px 0 6px;border-radius:8px;border:1px solid #c8a56633;background:#ffdf9508;line-height:1.55;cursor:pointer;transition:background-color .2s ease,border-color .2s ease}
 .check:hover{background:#ffdf9514;border-color:#c8a56666}
 .check input{margin-right:6px}
 .line{height:1px;background:${border};margin:12px 0}
 .chips{display:flex;gap:8px;flex-wrap:wrap;margin:9px 0 13px}
 .chip{padding:7px 13px;line-height:1.45;background:${light};border:1px solid #c8a56647;border-radius:8px;color:${ink}}
 .chip:hover{border-color:#e5c88a99;background:#2a2746}
 .chip[aria-pressed=true]{font-weight:650;border-color:#f3d89b;color:${cta};background:linear-gradient(180deg,#f5dca5,#dfba72);box-shadow:0 3px 10px #06071066,inset 0 1px 0 #fff7df99}
 .focus{padding:14px 16px;background:linear-gradient(135deg,#cfa55814,#8a70c710),${light};border:1px solid #c8a56645;border-left:3px solid ${accent};border-radius:0 9px 9px 0;line-height:1.72;margin:10px 0 12px;color:${ink}}
 .focus b{display:block;color:${accent};font:600 14.5px/1.5 "Songti SC","STSong","SimSun",Georgia,serif;letter-spacing:.03em;margin-bottom:4px}
 .focus p{margin:4px 0 6px;color:${ink};font-size:14.5px;line-height:1.68}
 .focus small{display:block;color:${muted};font-size:12.5px;line-height:1.65;padding-top:6px;border-top:1px dashed #c8a5663d}
 .save{display:flex;justify-content:center;align-items:center;gap:10px;padding:11px 14px;border-radius:9px;color:${cta};background:linear-gradient(180deg,#f5dca4,#dfb971);border:1px solid #f7e3b6;width:100%;font-weight:650;font-size:15px;letter-spacing:.03em;min-height:48px;box-shadow:0 6px 18px #06071166,inset 0 1px 0 #fff6dc99}
 .save:hover:not(:disabled){background:linear-gradient(180deg,#fae5b4,#e8c682);box-shadow:0 8px 22px #0607117a,inset 0 1px 0 #fff9e8b8}
 .lbl{margin-top:7px;font-size:12px;color:${muted}}
 .meta{font-size:13px;word-break:break-word}
 .error{color:${accent};padding:10px 0}
 .workspace-problem{padding:14px 4px;font-size:14px;line-height:1.85}
 .workspace-problem strong{color:${accent}}
 @media(max-width:680px){
 dialog{padding:14px 15px calc(16px + env(safe-area-inset-bottom,0px));border-radius:14px}
 .studio{display:block}
 .visual{padding:10px}
 canvas,.save-fallback{height:auto;max-height:38vh;max-height:38dvh}
 .controls{padding-top:12px}
 .entry{padding:13px 14px}
 .entry b{font-size:15px}
 .row{gap:7px}
 header{margin:-14px -15px 12px;padding:13px 15px 10px;top:-14px}
 h2{font-size:18px}
 .save{font-size:14px}
 .footer{background:transparent;padding:4px 0 10px}
 }
 @media(prefers-reduced-motion:reduce){*{animation:none!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}
 </style><button class="entry" type="button"><span><b>${label}</b><em>${small}</em></span><span aria-hidden="true">↗</span></button>
 <dialog aria-label="${label}"><header><h2>${label}</h2><button class="close" aria-label="关闭工作台" type="button">×</button></header><div class="body"></div></dialog>`;
 const entry=$('.entry',shadow),d=$('dialog',shadow),body=$('.body',d);
 let raf=0,lastAnchor=null;
 const update=()=>{
  raf=0;
  if(host.isConnected&&host.parentNode===lastAnchor)return;
  const anchor=$(selector);
  lastAnchor=anchor;
  if(!anchor){if(host.isConnected)host.remove();return}
  if(host.parentNode!==anchor)anchor.append(host);
 };
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(update)};
 const root=document.getElementById('root');
 if(root)new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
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
     body.innerHTML=`<div class="studio"><div class="visual"><canvas role="img" aria-label="${label}预览" width="1080" height="1440"></canvas></div><div class="controls">${spec.controls}<div class="footer"><span class="draw-state" role="status"></span><button type="button" class="save">保存${spec.noun} PNG</button></div><p class="note">${spec.privacy}</p></div></div>`;
     const visual=$('.visual',body),canvas=$('canvas',body),state=$('.draw-state',body),save=$('.save',body);
     const clearFallback=()=>{const img=$('.save-fallback',visual);if(img)img.remove();canvas.hidden=false};
     const showFallback=url=>{
       let img=$('.save-fallback',visual);
       if(!img){img=document.createElement('img');img.className='save-fallback';img.alt=label+'，长按可保存';visual.append(img)}
       img.src=url;canvas.hidden=true;
     };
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
       try{
         url=canvas.toDataURL('image/png');
         const a=document.createElement('a');
         const canDownload='download' in a&&!/MicroMessenger|QQ\//i.test(navigator.userAgent||'');
         if(!canDownload){showFallback(url);state.textContent='当前浏览器不支持直接下载，请长按预览图保存。';return}
         a.href=url;a.download=spec.file+'.png';
         shadow.append(a);a.click();a.remove();
         if(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches){
           showFallback(url);
           state.textContent='已请求保存 · 若未自动下载，可长按预览图保存';
         }else{
           state.textContent='已请求保存 · 1080 × 1440';
         }
       }
       catch(e){
         if(url)showFallback(url);
         state.textContent='未能下载，请长按预览图保存。';
       }
     };
   }catch(error){if(id===run&&d.open)body.innerHTML='<div class="error" role="alert">资料还没准备好。请检查当前页面，稍后重试。</div>'}
 });
};
const choices=(label,entries)=>`<fieldset><legend>${label}</legend><div class="chips">${entries.map((s,i)=>`<button type="button" class="chip" data-choice="${i}" aria-pressed="${i===0}">${esc(s)}</button>`).join('')}</div></fieldset>`;
const picked=scope=>Number($('.chip[aria-pressed=true]',scope)?.dataset.choice||0);
init('.field','三张牌，串成一个问题','依次翻开三张，选一张当主角，带走一张行动签。',
 ['#f7ecd0','#ddd1bc','#161529','#ffdf95','#212039','#51475e','#161529'],async()=>{
 const nodes=all('.hero-spread__card.is-open');
 if(nodes.length!==3)return {empty:'<strong>还差 '+(3-nodes.length)+' 张。</strong><p>先回到上面的牌桌，翻开这一组。这里只读取已经翻开的三张牌，不会提前剧透。</p>'};
 const names=nodes.map((e,i)=>$('.hero-spread__name',e)?.textContent?.trim()||('第 '+(i+1)+' 张'));
 const imgs=await Promise.all(nodes.map(async e=>{
    const item=$('img',e);
    if(item?.src)return image(item.src);
    throw Error('No visible art');
 }));
 const current=$('.field-nav button[aria-pressed=true]')?.textContent?.trim()||'今日三张';
 const packs={
  '今日三张':[['留意','松开','试试'],['想起今天最亮的一个瞬间。','把一件不急的事从清单移走。','留十五分钟做一直想做的事。'],['今天有什么，值得再看一眼？','哪件事可以不必做到满分？','最想为明天留一点什么？']],
  '一段对话':[['听见','想说','再问'],['把记得的原话写在纸上。','试着用“我当时觉得”开头。','把猜测改成一个开放的问题。'],['我听到的和猜到的，差在哪里？','当时没说出口的是什么？','下一次，我想多听哪一句？']],
  '手头的事':[['卡点','资源','起步'],['写下上一次停笔的具体原因。','找回一条曾帮到你的消息。','先写下第一句，不急着改。'],['上一次，我停在了哪一步？','谁或什么能让我继续？','五分钟内，我能做完哪一步？']],
  '雾岛夜航':[['离岸','途中','抵达'],['写下一件想暂时留在码头的事。','在今天的路上，停下来听一会儿。','给明早的自己写一行字。'],['离岸时，哪件行李可以留下？','如果停靠一站，我想做什么？','靠岸时，我最想带走哪个词？']]
 };
 const [roles,tasks,qs]=packs[current]||packs['今日三张'];
 return {file:'星星发牌了-三张行动签',noun:'行动签',privacy:'只画出牌面和预设问题，不读取心情、笔记或私人手账。卡图采用 1909 年公版扫描。',controls:
   `<p class="key">${esc(current)} · 选一张主角</p><p>从左到右读一遍，再挑一张。主角决定这次的问题和可以尝试的小行动。</p>
    ${choices('三张牌',names)}
    <div class="focus"></div>
    <label class="check"><input name="prompt" type="checkbox" checked>附上可以做的小事</label>`,
 draw(scope,a){
   const i=picked(scope),act=$('[name=prompt]',scope).checked;
   const {g,fill,line,circle,txt,picture}=a;
   $('.focus',scope).innerHTML='<b>'+roles[i]+' · '+esc(names[i])+'</b><p>'+qs[i]+'</p><small>'+tasks[i]+'</small>';
   const night='#15172d',gold='#efd395',cream='#fff4d9',muted='#d0bfd4';
   fill(0,0,1080,1440,night);
   g.strokeStyle='#c9ab724a';g.lineWidth=1.5;g.strokeRect(28,28,1024,1384);
   g.strokeStyle='#c9ab7228';g.lineWidth=1;g.strokeRect(38,38,1004,1364);
   [[38,38],[1042,38],[38,1402],[1042,1402]].forEach(([cx,cy])=>circle(cx,cy,3.5,'#d9ba7b88'));
   for(let j=0;j<90;j++){const x=50+(j*83)%980,y=175+(j*319)%648;circle(x,y,1.4+(j%4)*.37,j%3?'#665270':gold)}
   g.save();g.translate(540,646);
   for(let r=405;r<471;r+=24){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.lineWidth=1;g.strokeStyle='#887455';g.stroke()}
   for(let j=0;j<72;j++){const t=Math.PI*j/36;line(Math.cos(t)*415,Math.sin(t)*415,Math.cos(t)*(j%3?424:443),Math.sin(t)*(j%3?424:443),gold,1.3)}
   g.restore();
   txt('星星发牌了',68,84,42,gold,serif,700);
   txt(current,1012,85,31,cream,sans,500,'right');
   line(68,138,1012,138,'#ad936b8c',1.5);
   txt('从「'+names[i]+'」读起',540,236,52,cream,serif,700,'center',920);
   txt('三 张 行 动 签',540,308,24,gold,sans,500,'center');
   imgs.forEach((im,k)=>{
     const x=221+319*k,h=i===k?502:428,y=i===k?370:412,w=h*im.naturalWidth/im.naturalHeight;
     if(i===k){fill(x-w/2-13,y-13,w+26,h+26,'#efd39529',12)}
     fill(x-w/2-8,y-8,w+16,h+16,i===k?gold:'#6d6073',8);
     picture(im,x-w/2,y,w,h);
     txt(roles[k]+' · '+names[k],x,940,i===k?30:26,i===k?gold:muted,sans,600,'center',305);
     if(i===k)circle(x,982,5.5,gold)
   });
   fill(68,1034,944,232,'#25243e',12);
   g.strokeStyle='#c9ab7259';g.lineWidth=1.5;g.beginPath();if(g.roundRect)g.roundRect(68,1034,944,232,12);else g.rect(68,1034,944,232);g.stroke();
   txt(qs[i],540,act?1112:1150,44,cream,serif,600,'center',860);
   if(act)txt(tasks[i],540,1198,33,gold,sans,400,'center',864);
   txt('图像  /  Pamela Colman Smith  ·  1909',540,1328,23,muted,sans,400,'center');
   txt('留作自我观察，不作预测',540,1372,22,gold,sans,400,'center');
   return {ok:true,hint:'主角为'+names[i]+' · 不含私人文字'};
 }};
});

})();

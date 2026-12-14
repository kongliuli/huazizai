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
init('.field','三张牌，串成一个问题','依次翻开三张，选一张当主角，带走一张行动签。',
 ['#f7ecd0','#ddd1bc','#161529','#ffdf95','#212039','#51475e','#161529'],async()=>{
 const nodes=all('.hero-spread__card.is-open');
 if(nodes.length!==3)return {empty:'<strong>还差 '+(3-nodes.length)+' 张。</strong><p>先回到上面的牌桌，翻开这一组。这里只读取已经翻开的三张牌，不会提前剧透。</p>'};
 const names=nodes.map(e=>$('.hero-spread__name',e).textContent.trim());
 const imgs=await Promise.all(nodes.map(async e=>{
    const item=$('img',e);
    if(item?.src)return image(item.src);
    throw Error('No visible art');
 }));
 const current=$('.field-nav button[aria-pressed=true]').textContent.trim();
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
   const night='#16182e',gold='#efd395',cream='#fff4d9',muted='#d0bfd4';
   fill(0,0,1080,1440,night);
   for(let j=0;j<90;j++){const x=50+(j*83)%980,y=175+(j*319)%648;circle(x,y,1.4+(j%4)*.37,j%3?'#665270':gold)}
   g.save();g.translate(540,646);
   for(let r=405;r<471;r+=24){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.lineWidth=1;g.strokeStyle='#887455';g.stroke()}
   for(let j=0;j<72;j++){const t=Math.PI*j/36;line(Math.cos(t)*415,Math.sin(t)*415,Math.cos(t)*(j%3?424:443),Math.sin(t)*(j%3?424:443),gold,1.3)}
   g.restore();
   txt('星星发牌了',65,77,43,gold,serif,700);
   txt(current,1012,78,32,cream,sans,500,'right');
   line(66,134,1014,134,'#ad936b',1.5);
   txt('从「'+names[i]+'」读起',540,235,54,cream,serif,700,'center',935);
   txt('三张行动签',540,309,26,gold,sans,500,'center');
   imgs.forEach((im,k)=>{
     const x=221+319*k,h=i===k?505:432,y=i===k?371:413,w=h*im.naturalWidth/im.naturalHeight;
     fill(x-w/2-9,y-9,w+18,h+18,i===k?gold:'#6d6073',9);
     picture(im,x-w/2,y,w,h);
     txt(roles[k]+' · '+names[k],x,943,i===k?31:27,i===k?gold:muted,sans,600,'center',305);
     if(i===k)circle(x,985,6,gold)
   });
   fill(63,1040,954,225,'#282740',10);
   txt(qs[i],540,act?1113:1154,45,cream,serif,600,'center',876);
   if(act)txt(tasks[i],540,1199,34,gold,sans,400,'center',879);
   txt('图像  /  Pamela Colman Smith  ·  1909',540,1333,24,muted,sans,400,'center');
   txt('留作自我观察，不作预测',540,1380,23,gold,sans,400,'center');
   return {ok:true,hint:'主角为'+names[i]+' · 不含私人文字'};
 }};
});

})();

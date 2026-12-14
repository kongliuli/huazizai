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
init('.result-hero-card','双人六维对照卡','把两位人物放进同一张图，看你在哪些方面更接近谁。',
 ['#20342d','#55685d','#fffdf6','#205749','#edf3ed','#d8ded2','#fffaf0'],async()=>{
 const names=all('.result-switcher-body strong').map(x=>x.textContent.trim());
 const items=all('.dimension-row').map(el=>({title:$('h3',el).textContent.trim(),value:Number.parseFloat($('.dimension-user',el).style.left)}));
 if(items.length!==6||names.length!==2||items.some(i=>!Number.isFinite(i.value)))return {empty:'请等待两位人物与六维读数出现后再打开。'};
 const load=async p=>{const r=await fetch(new URL(p,own));if(!r.ok)throw Error();return r.json()};
 const [catalog,catalogCredits]=await Promise.all([load('data/figures/index.json'),load('portraits/credits.json')]);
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
    const y=1200+i*101;
    txt(`${names[i]} · ${cr.kindLabel} · ${cr.artist.replace('Unknown author Unknown author','作者不详')} · ${cr.license}`,70,y,23,ink,sans,500,'left',935);
    txt(`commons.wikimedia.org/?curid=${cr.commonsPageId}   ·   ${cr.licenseUrl}`,70,y+33,20,gray,sans,400,'left',935);
  });
  txt(credits.some(cr=>cr.license.includes('BY-SA'))?'画像沿用各自原许可；本图编排遵循相应的相同方式共享条款。':'图像来源与许可见上方。人物读数仅作自我探索参考。',70,1392,21,gray,sans,400,'left',935);
  return {ok:true,hint:self?'图片含本人六维读数，不含答案':order===2?'为保密，图片恢复常规顺序，不显示个人分数':'仅两位历史人物 · 不含个人分数'};
 }};
});

})();

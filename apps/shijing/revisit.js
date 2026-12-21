(() => {
 'use strict';
 const script=document.currentScript.src;
 const $=(selector,scope=document)=>scope.querySelector(selector),all=(selector,scope=document)=>Array.from(scope.querySelectorAll(selector));
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const root=document.getElementById('root');
 function slot(anchor,selector,placement='end'){
   let el=$('.'+selector,anchor);
   if(!el){
      el=document.createElement('section');
      el.className='hz-r '+selector;
      if(placement==='start')anchor.prepend(el);
      else if(placement.startsWith('before:')&&$(placement.slice(7),anchor))anchor.insertBefore(el,$(placement.slice(7),anchor));
      else anchor.append(el);
   }
   return el;
 }
 function shelf(key,valid,max){
   let fallback=null,unavailable=false,corruptRaw=null;
   function mountGuard(){
     if(corruptRaw===null)return;
     if(!document.body){document.addEventListener('DOMContentLoaded',mountGuard,{once:true});return;}
     if(!document.getElementById('shijing-storage-guard-style')){
       const st=document.createElement('style');
       st.id='shijing-storage-guard-style';
       st.textContent='html{overflow-anchor:none}#shijing-storage-guard{box-sizing:border-box;max-width:min(960px,calc(100% - 24px));margin:12px auto;padding:14px 16px;border-radius:12px;border:1.5px solid #b43c24;background:#fff6f2;color:#3d1810;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 6px 20px rgba(180,60,36,.1)}#shijing-storage-guard *{box-sizing:border-box}#shijing-storage-guard h2{margin:0 0 6px;font:700 15.5px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#8f2511}#shijing-storage-guard p{margin:0;font-size:13.5px;line-height:1.65;color:#4a2016;overflow-wrap:anywhere}#shijing-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}#shijing-storage-guard button{cursor:pointer;font:inherit;font-size:13px;min-height:38px;padding:6px 12px;border-radius:8px;border:1px solid rgba(180,60,36,.4);background:#fff;color:#6c1f10}#shijing-storage-guard button:hover{background:#fdebe4}#shijing-storage-guard .guard-danger{background:#b43c24;border-color:#b43c24;color:#fff}#shijing-storage-guard .guard-danger:hover{background:#932e1a;border-color:#932e1a;color:#fff}#shijing-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(180,60,36,.35);background:#fff}#shijing-storage-guard .guard-confirm[hidden]{display:none}#shijing-storage-guard details{margin-top:10px}#shijing-storage-guard summary{cursor:pointer;font-size:13px;font-weight:600;color:#8f2511;min-height:34px;display:inline-flex;align-items:center}#shijing-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(61,24,16,.06);font-size:12.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}';
       document.head.append(st);
     }
     let banner=document.getElementById('shijing-storage-guard');
     if(banner)return;
     banner=document.createElement('section');
     banner.id='shijing-storage-guard';
     banner.setAttribute('role','alert');
     banner.setAttribute('aria-live','assertive');
     banner.setAttribute('aria-label','本机数据异常提醒');
     const h=document.createElement('h2');
     h.textContent='本机保存的书架数据似乎已损坏，已暂停自动保存';
     const p=document.createElement('p');
     p.textContent='为避免覆盖原始记录（键名：'+key+'），当前阅读书签变更暂不会自动写入本机存储。你可以先导出或查看原始数据，或在确认无需保留后重置本机书架记录以恢复保存。';
     const actions=document.createElement('div');
     actions.className='guard-actions';
     const exportBtn=document.createElement('button');
     exportBtn.type='button';exportBtn.id='shijing-storage-export-raw';exportBtn.textContent='导出原始数据';
     exportBtn.onclick=()=>{
       const url=URL.createObjectURL(new Blob([corruptRaw||''],{type:'text/plain;charset=utf-8'}));
       const a=document.createElement('a');a.href=url;a.download='史镜-书架损坏原始数据-'+new Date().toISOString().slice(0,10)+'.txt';a.click();
       setTimeout(()=>URL.revokeObjectURL(url),30000);
     };
     const resetTrigger=document.createElement('button');
     resetTrigger.type='button';resetTrigger.id='shijing-storage-reset-trigger';resetTrigger.textContent='重置并恢复自动保存';
     actions.append(exportBtn,resetTrigger);
     const confirmBox=document.createElement('div');
     confirmBox.id='shijing-storage-reset-confirm';confirmBox.className='guard-confirm';confirmBox.hidden=true;
     const confirmText=document.createElement('p');
     confirmText.textContent='确认清除损坏的本机书架记录（'+key+'）并恢复自动保存吗？此操作无法撤销，建议先导出原始数据。';
     const confirmActions=document.createElement('div');
     confirmActions.className='guard-actions';
     const confirmBtn=document.createElement('button');
     confirmBtn.type='button';confirmBtn.id='shijing-storage-reset-confirm-btn';confirmBtn.className='guard-danger';confirmBtn.textContent='确认重置';
     const cancelBtn=document.createElement('button');
     cancelBtn.type='button';cancelBtn.id='shijing-storage-reset-cancel-btn';cancelBtn.textContent='取消';
     resetTrigger.onclick=()=>{confirmBox.hidden=false;confirmBtn.focus();};
     cancelBtn.onclick=()=>{confirmBox.hidden=true;resetTrigger.focus();};
     confirmBtn.onclick=()=>{
       const pending=Array.isArray(fallback)&&fallback.length?fallback.slice():null;
       corruptRaw=null;fallback=null;unavailable=false;
       try{
         if(pending)localStorage.setItem(key,JSON.stringify(pending));
         else localStorage.removeItem(key);
       }catch{unavailable=true;fallback=pending||[];}
       banner.remove();
       update();
       if(reader.open&&!nowId)showShelf('已重置损坏的本机书架记录，并恢复自动保存。');
       else if(reader.open&&nowId)void openBook(nowId,step,'已重置损坏的本机书架记录，并恢复自动保存。');
     };
     confirmActions.append(confirmBtn,cancelBtn);
     confirmBox.append(confirmText,confirmActions);
     const details=document.createElement('details');
     details.id='shijing-storage-raw-details';
     const summary=document.createElement('summary');
     summary.textContent='查看原始数据';
     const pre=document.createElement('pre');
     pre.id='shijing-storage-raw-content';
     pre.textContent=corruptRaw;
     details.append(summary,pre);
     banner.append(h,p,actions,confirmBox,details);
     document.body.prepend(banner);
     const reveal=()=>{if(banner.isConnected&&window.scrollY>0&&banner.getBoundingClientRect&&banner.getBoundingClientRect().top<0)window.scrollTo({top:0,behavior:'instant'});};
     reveal();
     if(typeof requestAnimationFrame==='function')requestAnimationFrame(reveal);
     if(typeof window.addEventListener==='function')window.addEventListener('load',()=>{reveal();if(typeof requestAnimationFrame==='function')requestAnimationFrame(reveal);setTimeout(reveal,0);},{once:true});
   }
   function inspect(){
     if(corruptRaw!==null||unavailable)return;
     let raw;
     try{raw=localStorage.getItem(key);}catch{unavailable=true;fallback=[];return;}
     if(raw===null||raw==='')return;
     try{
       const records=JSON.parse(raw);
       if(!Array.isArray(records))throw Error();
     }catch{
       corruptRaw=raw;fallback=[];mountGuard();
     }
   }
   function read(){
     if(fallback!==null)return fallback;
     let raw;
     try{raw=localStorage.getItem(key);}catch{unavailable=true;fallback=[];return fallback;}
     if(raw===null||raw==='')return [];
     try{
        const records=JSON.parse(raw);
        if(!Array.isArray(records))throw Error();
        return records.filter(valid);
     }catch{
        corruptRaw=raw;fallback=[];mountGuard();
        return fallback;
     }
   }
   function put(items){
      if(!Array.isArray(items)||!items.every(valid))throw Error('无法识别这条记录');
      if(items.length>max)return '已到 '+max+' 条。请先移除一条不再需要的记录。';
      if(corruptRaw!==null){
        fallback=items;mountGuard();
        return '本机书架数据已损坏，已暂停自动保存，本次变更仅在当前页面有效。';
      }
      if(!unavailable&&fallback===null){
        try{
          localStorage.setItem(key,JSON.stringify(items));return '';
        }catch{unavailable=true;}
      }
      fallback=items;
      return '本机存储不可用，这次变更仅在当前页面有效。';
   }
   return {read,put,inspect,key,corrupt:()=>corruptRaw!==null,temporary:()=>fallback!==null};
 }
 function onRoot(cb){
   let raf=0;
   const rerun=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(cb)};
   const watch=new MutationObserver(rerun);
   watch.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','aria-label','data-profile-scope']});
   rerun();
   return rerun;
 }
 function focusModal(dialog){
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
 }
  const reader=document.createElement('dialog');
 reader.className='hz-r museum-reader';
 reader.setAttribute('aria-label','随身人物志');
 document.body.append(reader);
 const fetchLocal=async(path)=>{const r=await fetch(new URL(path,script));if(!r.ok)throw Error();return r.json()};
 const loadIndex=()=>{const pkg=window.__MIRROR_PACKAGE__?.table?.['/data/figures/index.json'];if(pkg)return Promise.resolve(pkg);return window.__SHIJING_CATALOG__?.getFiguresIndex?window.__SHIJING_CATALOG__.getFiguresIndex():fetchLocal('data/figures/index.json')};
 const loadCredits=()=>{const pkg=window.__MIRROR_PACKAGE__?.table?.['/portraits/credits.json'];if(pkg)return Promise.resolve(pkg);return window.__SHIJING_CATALOG__?.getPortraitCredits?window.__SHIJING_CATALOG__.getPortraitCredits():fetchLocal('portraits/credits.json')};
 let index=[],map=new Map(),credits=[],nowId='',step=0,trigger=null;
 const saved=shelf('history_mirror_reading_v1',r=>!!r&&typeof r.id==='string'&&map.has(r.id)&&Number.isInteger(r.n)&&r.n>=0&&r.n<4,120);
 saved.inspect();
 const sections=new Map();let serial=0;
 let featured=null;
 const photo=person=>new URL(person.portraitUrl.replace(/^\//,''),script).href;
 const coverCard=(r,n)=>`<button type="button" data-sj-book="${esc(r.id)}" aria-label="阅读 ${esc(r.name)} ${n!=null?'上次读到第 '+(n+1)+' 节':esc(r.role)}"><img alt="" loading="lazy" src="${esc(photo(r))}"><span><b>${esc(r.name)}</b><small>${n!=null?'上次读到第 '+(n+1)+' 节':esc(r.role)}</small></span></button>`;
 function byName(e){
   if(!e)return;
   const name=e.textContent.trim();
   return index.find(r=>r.name===name);
 }
 function update(){
   if(!index.length)return;
   const sn=saved.read(),home=$('.home-showcase');
   if(home){
     const el=slot(home,'museum-shelf');
     const top=sn.length?map.get(sn[0].id):featured;
     const sig=sn.map(q=>q.id+'_'+q.n).join(',')+'|'+top.id;
     if(el.dataset.sig!==sig){
       el.dataset.sig=sig;
       el.innerHTML=`<div class="museum-label"><b>${sn.length?'接着上次读':'今日翻一页'}</b><span>随身人物志 · ${sn.length} 本</span></div>
       <div class="shelf-front">${coverCard(top,sn[0]?.n)}<button type="button" data-sj-open>我的书架 →</button></div>`;
     }
   }
   const places=[[$('.gallery-dialog>div'),$('#gallery-figure-title'),'gallery'],[$('.result-hero-card'),$('.result-hero-name'),'result']];
   for(const [container,title,kind] of places){
     const fig=byName(title);
     if(!container||!fig)continue;
     const el=slot(container,'museum-link',kind==='gallery'?'before:div:nth-child(2)':'end');
     const found=sn.find(r=>r.id===fig.id);
     const sig=fig.id+'-'+found?.n;
     if(el.dataset.sig===sig)continue;
     el.dataset.sig=sig;
     el.innerHTML=`<button type="button" data-sj-book="${esc(fig.id)}"><span>${found?'从第 '+(found.n+1)+' 节继续':'读人物志，夹一张书签'}</span><b>阅读 →</b></button>`;
   }
 }
 function showShelf(message=''){
    serial++;nowId='';const list=saved.read();
    reader.innerHTML=`<header class="reading-bar"><b>史镜 · 我的书架</b><button aria-label="关闭人物志" data-sj-close>关闭</button></header>
     <p class="shelf-privacy">只在主动保存时记录人物和章节。书架只在当前浏览器，不包含答题内容，也不进入测评备份。</p>
     <p role="status">${esc(message)}</p>
     ${list.length?'<div class="museum-list">'+list.map(r=>`<div>${coverCard(map.get(r.id),r.n)}<button type="button" class="museum-remove" aria-label="移除${esc(map.get(r.id).name)}" data-sj-remove="${esc(r.id)}">移除</button></div>`).join('')+'</div>':'<p class="museum-blank">还没有书签。先读一节，在想停下的地方点「夹到这一节」。</p>'}
     <h3>从这几位读起</h3>
     <div class="museum-list">${[featured,map.get('su-shi'),map.get('marie-curie'),map.get('li-qingzhao')].filter(Boolean).filter((r,i,arr)=>arr.indexOf(r)===i).map(r=>coverCard(r)).join('')}</div>`;
    focusModal(reader)
 }
 async function openBook(id,newStep,message=''){
   const token=++serial,person=map.get(id);if(!person)return;
   const record=saved.read().find(v=>v.id===id);
   nowId=id;
   const chapter=newStep??record?.n??0;
   const key=person.shardId;
   try{
     const creditsPromise=credits.length?Promise.resolve():loadCredits().then(pics=>{if(Array.isArray(pics?.entries))credits=pics.entries}).catch(()=>{});
     if(!sections.has(key)){
       reader.innerHTML='<p class="shelf-privacy">正在翻开档案…</p>';focusModal(reader);
       const [shard]=await Promise.all([fetchLocal('data/figures/shards/'+encodeURIComponent(key)+'.json'),creditsPromise]);
       sections.set(key,shard);
     }else{
       await creditsPromise;
     }
     if(token!==serial)return;
     const full=sections.get(key).find(r=>r.id===id);
     const chapters=full.biographyMilestones.slice(0,3);
     step=Math.min(chapter,chapters.length-1);
     const ch=chapters[step],credit=credits.find(t=>t.id===id);
     const creditHtml=credit?`<p class="shelf-credit">${esc(credit.kindLabel||'画像')} · ${esc((credit.artist||'作者不详').replace('Unknown author Unknown author','作者不详'))} · <a rel="noopener noreferrer" target="_blank" href="${esc(credit.sourceUrl||'#')}">出处</a> · <a rel="noopener noreferrer" target="_blank" href="${esc(credit.licenseUrl||'#')}">${esc(credit.license||'')}</a></p>`:'';
     const next=index[(index.findIndex(f=>f.id===id)+1)%index.length];
     reader.innerHTML=`<header class="reading-bar"><button type="button" data-sj-open>‹ 我的书架</button><span>人物志 · ${step+1} / ${chapters.length}</span><button data-sj-close aria-label="关闭人物志">关闭</button></header>
       <div class="reader-page"><div class="reader-image">
         <img src="${esc(photo(person))}" alt="${esc(person.name)}的${esc(person.portraitKindLabel)}">
         <div><p>${esc(person.era)}　·　${esc(person.role)}</p><h2>${esc(person.name)}</h2><p>${esc(person.lifespan)}</p></div>
       </div>
       ${creditHtml}
       <nav aria-label="生平章节">${chapters.map((x,i)=>`<button type="button" data-sj-chapter="${i}" aria-pressed="${step===i}">${esc(x.period)}</button>`).join('')}</nav>
       <section class="chapter-story"><h3>${esc(ch.title)}</h3><p>${esc(ch.detail)}</p></section>
       <div class="reader-footer"><button data-sj-pin aria-pressed="${record?.n===step}">${record?.n===step?'已夹在这一节':record?'书签移到这里':'夹到这一节'}</button>
       ${step<chapters.length-1?'<button type="button" data-sj-next>下一节 →</button>':`<button data-sj-book="${esc(next.id)}">读下一位 →</button>`}</div>
       <p class="shelf-privacy" role="status">${esc(message||(saved.corrupt()?'本机书架数据已损坏，已暂停自动保存，本次变更仅在当前页面有效。':saved.temporary()?'书签仅在当前页面保留。':'停在喜欢的一页，点按左边的按钮保存到本机。'))}</p>
       </div>`;
     focusModal(reader)
   }catch{
     if(token===serial){reader.innerHTML=`<header class="reading-bar"><button type="button" data-sj-open>‹ 我的书架</button><span>读取失败</span><button type="button" data-sj-close aria-label="关闭人物志">关闭</button></header><p class="shelf-privacy">未能打开这份资料。请检查网络后重试。</p><div class="reader-footer" style="padding-inline:20px"><button type="button" data-sj-retry="${esc(id)}" data-sj-step="${chapter}">重试</button></div>`;focusModal(reader)}
   }
 }
 document.addEventListener('click',event=>{
   const b=event.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-sj-open')||b.dataset.sjBook){
     if(!reader.open)trigger=b;
     if(b.dataset.sjBook)void openBook(b.dataset.sjBook);else showShelf()
   }else if(b.hasAttribute('data-sj-close'))reader.close();
   else if(b.dataset.sjRetry)void openBook(b.dataset.sjRetry,Number(b.dataset.sjStep));
   else if(b.dataset.sjChapter!=null)void openBook(nowId,Number(b.dataset.sjChapter));
   else if(b.hasAttribute('data-sj-next'))void openBook(nowId,step+1);
   else if(b.hasAttribute('data-sj-pin')){
     const msg=saved.put([{id:nowId,n:step},...saved.read().filter(r=>r.id!==nowId)]);
     void openBook(nowId,step,msg||'书签已夹好。下次在首页点人物，即可接着读。');update();
   }else if(b.dataset.sjRemove){
     const msg=saved.put(saved.read().filter(r=>r.id!==b.dataset.sjRemove));
     showShelf(msg||'已移除这本人物志的书签。');update();
   }
 });
 reader.addEventListener('close',()=>{serial++;reader.replaceChildren();if(trigger?.isConnected)trigger.focus({preventScroll:true})});
 window.addEventListener('storage',event=>{if(event.key===saved.key){update();if(reader.open&&!nowId)showShelf()}});
 loadIndex().then(data=>{
   index=data.figures;map=new Map(index.map(r=>[r.id,r]));
   const d=new Date();
   featured=index[Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)%index.length];
   onRoot(update)
 }).catch(()=>{});

})();

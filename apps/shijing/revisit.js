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
   let fallback=null;
   function read(){
     if(fallback!==null)return fallback;
     let raw;
     try{raw=localStorage.getItem(key);}catch{fallback=[];return fallback;}
     try{
        const records=JSON.parse(raw||'[]');
        return Array.isArray(records)?records.filter(valid):[];
     }catch{
        return [];
     }
   }
   function put(items){
      if(!Array.isArray(items)||!items.every(valid))throw Error('无法识别这条记录');
      if(items.length>max)return '已到 '+max+' 条。请先移除一条不再需要的记录。';
      if(fallback===null){
        try{
          localStorage.setItem(key,JSON.stringify(items));return '';
        }catch{}
      }
      fallback=items;
      return '本机存储不可用，这次变更仅在当前页面有效。';
   }
   return {read,put,key,temporary:()=>fallback!==null};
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
 let index=[],map=new Map(),credits=[],nowId='',step=0,trigger=null;
 const saved=shelf('history_mirror_reading_v1',r=>!!r&&typeof r.id==='string'&&map.has(r.id)&&Number.isInteger(r.n)&&r.n>=0&&r.n<4,120);
 const sections=new Map();let serial=0;
 let featured=null;
 const photo=person=>new URL(person.portraitUrl.replace(/^\//,''),script).href;
 const coverCard=(r,n)=>`<button type="button" data-sj-book="${esc(r.id)}" aria-label="阅读${esc(r.name)}"><img alt="" loading="lazy" src="${esc(photo(r))}"><span><b>${esc(r.name)}</b><small>${n!=null?'上次读到第 '+(n+1)+' 节':esc(r.role)}</small></span></button>`;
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
     if(!sections.has(key)){
       reader.innerHTML='<p class="shelf-privacy">正在翻开档案…</p>';focusModal(reader);
       sections.set(key,await fetchLocal('data/figures/shards/'+encodeURIComponent(key)+'.json'));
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
       <p class="shelf-privacy" role="status">${esc(message||(saved.temporary()?'书签仅在当前页面保留。':'停在喜欢的一页，点按左边的按钮保存到本机。'))}</p>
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
 Promise.all([fetchLocal('data/figures/index.json'),fetchLocal('portraits/credits.json')]).then(([data,pics])=>{
   index=data.figures;map=new Map(index.map(r=>[r.id,r]));credits=pics.entries;
   const d=new Date();
   featured=index[Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)%index.length];
   onRoot(update)
 }).catch(()=>{});

})();

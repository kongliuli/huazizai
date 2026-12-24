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
 function isQuotaError(err){
   if(!err)return false;
   const name=String(err.name||'');
   const msg=String(err.message||'');
   return name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||err.code===22||err.code===1014||/quota/i.test(msg);
 }
 function isSecurityError(err){
   if(!err||isQuotaError(err))return false;
   const name=String(err.name||'');
   const msg=String(err.message||'');
   return name==='SecurityError'||/security|storage|denied|disabled|access|insecure/i.test(msg);
 }
 function getStorage(){
   try{return window.localStorage;}catch(err){return {__err:err};}
 }
 function shelf(key,valid,max){
   let fallback=null,corruptRaw=null,restricted=false,quotaExceeded=false,pendingResetRaw=null,resetNotice='';
   function mountGuard(){
     if(typeof document==='undefined')return;
     const existing=document.getElementById('kline-storage-guard');
     if(corruptRaw===null&&!restricted&&!quotaExceeded){
       if(existing&&existing.dataset.key===key)existing.remove();
       return;
     }
     const guardSig=JSON.stringify([key,corruptRaw,restricted,quotaExceeded,resetNotice]);
     if(existing&&existing.dataset.guardSig===guardSig)return;
     if(!document.body){
       document.addEventListener('DOMContentLoaded',mountGuard,{once:true});
       return;
     }
     if(!document.getElementById('kline-storage-guard-style')){
       const st=document.createElement('style');
       st.id='kline-storage-guard-style';
       st.textContent='#kline-storage-guard{box-sizing:border-box;width:100%;max-width:100%;margin:12px 0 16px;padding:14px 16px;border-radius:10px;border:1.5px solid #b43c24;background:#fff6f2;color:#3d1810;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 6px 20px rgba(180,60,36,.08)}#kline-storage-guard *{box-sizing:border-box}#kline-storage-guard .guard-block+.guard-block{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(180,60,36,.28)}#kline-storage-guard h2{margin:0 0 6px;font:700 15.5px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#8f2511}#kline-storage-guard p{margin:0;font-size:13.5px;line-height:1.65;color:#4a2016;overflow-wrap:anywhere}#kline-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}#kline-storage-guard button{cursor:pointer;font:inherit;font-size:13px;min-height:44px;min-width:44px;padding:6px 12px;border-radius:8px;border:1px solid rgba(180,60,36,.4);background:#fff;color:#6c1f10}#kline-storage-guard button:hover{background:#fdebe4}#kline-storage-guard .guard-danger{background:#b43c24;border-color:#b43c24;color:#fff}#kline-storage-guard .guard-danger:hover{background:#932e1a;border-color:#932e1a;color:#fff}#kline-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(180,60,36,.35);background:#fff}#kline-storage-guard .guard-confirm[hidden]{display:none}#kline-storage-guard .guard-notice{margin-top:10px;padding:8px 10px;border-radius:8px;background:rgba(180,60,36,.08);color:#8f2511;font-weight:600}#kline-storage-guard details{margin-top:10px}#kline-storage-guard summary{cursor:pointer;font-size:13px;font-weight:600;color:#8f2511;min-height:36px;display:inline-flex;align-items:center}#kline-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(61,24,16,.06);font-size:12.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}';
       document.head.append(st);
     }
     if(existing)existing.remove();
     const banner=document.createElement('section');
     banner.id='kline-storage-guard';
     banner.dataset.key=key;
     banner.dataset.guardSig=guardSig;
     banner.setAttribute('role','alert');
     banner.setAttribute('aria-live','assertive');
     banner.setAttribute('aria-label','回看夹本机数据提醒');
     if(restricted){
       const block=document.createElement('div');
       block.className='guard-block';
       block.setAttribute('role','status');
       block.setAttribute('aria-live','polite');
       const h=document.createElement('h2');
       h.textContent='本地存储受限，仅本次会话有效';
       const p=document.createElement('p');
       p.textContent='当前浏览器禁用了本地存储（隐私模式或存储权限受限），回看夹改动仅在当前页面生效，刷新后不会保留。';
       block.append(h,p);
       banner.append(block);
     }
     if(corruptRaw!==null){
       const block=document.createElement('div');
       block.className='guard-block';
       const h=document.createElement('h2');
       h.textContent='本机保存的回看夹数据似乎已损坏，已暂停自动保存';
       const p=document.createElement('p');
       p.textContent='为避免覆盖原始记录（键名：'+key+'），当前回看夹改动暂不会自动写入本机存储。你可以先查看或导出原始数据，或在确认无需保留后重置该键以恢复保存。';
       const actions=document.createElement('div');
       actions.className='guard-actions';
       const exportBtn=document.createElement('button');
       exportBtn.type='button';exportBtn.id='kline-storage-export-raw';exportBtn.textContent='导出原始数据';
       exportBtn.onclick=()=>{
         const url=URL.createObjectURL(new Blob([corruptRaw||''],{type:'text/plain;charset=utf-8'}));
         const a=document.createElement('a');a.href=url;a.download='人生K线-回看夹损坏原始数据-'+new Date().toISOString().slice(0,10)+'.txt';a.click();
         setTimeout(()=>URL.revokeObjectURL(url),30000);
       };
       const resetTrigger=document.createElement('button');
       resetTrigger.type='button';resetTrigger.id='kline-storage-reset-trigger';resetTrigger.textContent='重置并恢复自动保存';
       actions.append(exportBtn,resetTrigger);
       const confirmBox=document.createElement('div');
       confirmBox.id='kline-storage-reset-confirm';confirmBox.className='guard-confirm';confirmBox.hidden=true;
       const confirmText=document.createElement('p');
       confirmText.textContent='确认仅清除损坏的本机回看夹记录（'+key+'）并恢复自动保存吗？其他记录不受影响；此操作无法撤销，建议先导出原始数据。';
       const confirmActions=document.createElement('div');
       confirmActions.className='guard-actions';
       const confirmBtn=document.createElement('button');
       confirmBtn.type='button';confirmBtn.id='kline-storage-reset-confirm-btn';confirmBtn.className='guard-danger';confirmBtn.textContent='确认重置';
       const cancelBtn=document.createElement('button');
       cancelBtn.type='button';cancelBtn.id='kline-storage-reset-cancel-btn';cancelBtn.textContent='取消';
       resetTrigger.onclick=()=>{pendingResetRaw=corruptRaw;resetNotice='';confirmBox.hidden=false;confirmBtn.focus();};
       cancelBtn.onclick=()=>{pendingResetRaw=null;confirmBox.hidden=true;resetTrigger.focus();};
       confirmBtn.onclick=()=>{
         const res=resetCorruptKey(pendingResetRaw);
         pendingResetRaw=null;
         if(res.ok){
           message='已重置损坏的回看夹记录，并恢复自动保存。';
         }else if(res.reason==='changed'){
           message='确认前本机回看夹数据已发生变化，已取消删除并同步最新状态。';
         }else{
           message='无法访问或清除本机存储，已取消重置并保持只读保护，原始数据与导出仍可用。';
         }
         render();
       };
       confirmActions.append(confirmBtn,cancelBtn);
       confirmBox.append(confirmText,confirmActions);
       const details=document.createElement('details');
       details.id='kline-storage-raw-details';
       const summary=document.createElement('summary');
       summary.textContent='查看原始数据';
       const pre=document.createElement('pre');
       pre.id='kline-storage-raw-content';
       pre.textContent=corruptRaw;
       details.append(summary,pre);
       block.append(h,p,actions,confirmBox);
       if(resetNotice){
         const notice=document.createElement('p');
         notice.id='kline-storage-reset-status';
         notice.className='guard-notice';
         notice.setAttribute('role','status');
         notice.setAttribute('aria-live','polite');
         notice.textContent=resetNotice;
         block.append(notice);
       }
       block.append(details);
       banner.append(block);
     }
     if(quotaExceeded){
       const block=document.createElement('div');
       block.className='guard-block';
       block.setAttribute('role','status');
       block.setAttribute('aria-live','polite');
       const h=document.createElement('h2');
       h.textContent='本地存储空间已满';
       const p=document.createElement('p');
       p.textContent='浏览器本地存储空间已满，本次回看夹更改未能保存到本机（已有记录未受影响）。请清理空间后重试。';
       block.append(h,p);
       banner.append(block);
     }
     const book=fresh();
     const shelfEl=book?$('.pair-shelf',book):null;
     if(book&&shelfEl&&shelfEl.parentNode)shelfEl.parentNode.insertBefore(banner,shelfEl);
     else if(book)book.prepend(banner);
     else document.body.prepend(banner);
   }
   function inspect(){
     const st=getStorage();
     if(!st||st.__err){
       restricted=true;
       if(fallback===null)fallback=[];
       mountGuard();
       return {ok:false,restricted:true,records:fallback};
     }
     let raw=null;
     try{raw=st.getItem(key);}catch(err){
       if(isQuotaError(err))quotaExceeded=true;
       else restricted=true;
       if(fallback===null)fallback=[];
       mountGuard();
       return {ok:false,restricted,quotaExceeded,records:fallback};
     }
     if(raw===null||raw===''){
       corruptRaw=null;
       if(restricted){restricted=false;mountGuard();}
       return {ok:true,records:fallback!==null?fallback:[]};
     }
     try{
       const records=JSON.parse(raw);
       if(!Array.isArray(records))throw Error('invalid');
       corruptRaw=null;
       if(restricted)restricted=false;
       return {ok:true,records:records.filter(valid)};
     }catch{
       corruptRaw=String(raw);
       if(fallback===null)fallback=[];
       mountGuard();
       return {ok:false,corrupt:true,records:fallback};
     }
   }
   function read(){
     if(corruptRaw!==null)return fallback||[];
     if(fallback!==null&&(restricted||quotaExceeded))return fallback;
     const res=inspect();
     return res.records;
   }
   function syncFromStorage(){
     const prevCorrupt=corruptRaw;
     const st=getStorage();
     if(!st||st.__err)return;
     let raw=null;
     try{raw=st.getItem(key);}catch{return;}
     if(raw===null||raw===''){
       corruptRaw=null;
       fallback=null;
       pendingResetRaw=null;
       resetNotice='';
       if(prevCorrupt!==null)mountGuard();
       return;
     }
     try{
       const parsed=JSON.parse(raw);
       if(!Array.isArray(parsed))throw Error('invalid');
       corruptRaw=null;
       fallback=null;
       pendingResetRaw=null;
       resetNotice='';
       if(prevCorrupt!==null)mountGuard();
     }catch{
       const nextRaw=String(raw);
       corruptRaw=nextRaw;
       if(pendingResetRaw!==null&&pendingResetRaw!==nextRaw)pendingResetRaw=null;
       if(nextRaw!==prevCorrupt)resetNotice='';
       if(fallback===null)fallback=[];
       mountGuard();
     }
   }
   function resetCorruptKey(expectedRaw){
     const targetRaw=expectedRaw!==undefined?expectedRaw:(pendingResetRaw!==null?pendingResetRaw:corruptRaw);
     pendingResetRaw=null;
     if(targetRaw===null||targetRaw===undefined){
       syncFromStorage();
       return {ok:false,reason:'no-expected'};
     }
     const st=getStorage();
     if(!st||st.__err){
       if(st&&st.__err&&isQuotaError(st.__err))quotaExceeded=true;
       else restricted=true;
       resetNotice='无法访问本机存储，已取消重置并保持只读保护，原始数据与导出仍可用。';
       mountGuard();
       return {ok:false,reason:'unavailable'};
     }
     let currentRaw=null;
     try{currentRaw=st.getItem(key);}catch(err){
       if(isQuotaError(err))quotaExceeded=true;
       else restricted=true;
       resetNotice='重新校验本机存储时访问失败，已取消重置并保持只读保护，原始数据与导出仍可用。';
       mountGuard();
       return {ok:false,reason:'read-failed'};
     }
     if(currentRaw!==targetRaw){
       syncFromStorage();
       if(corruptRaw!==null){
         resetNotice='确认前本机回看夹数据已发生变化，已取消删除并更新为最新内容。';
         mountGuard();
       }
       return {ok:false,reason:'changed',currentRaw};
     }
     try{
       st.removeItem(key);
     }catch(err){
       if(isQuotaError(err))quotaExceeded=true;
       else restricted=true;
       resetNotice='清除本机损坏记录失败，已保持只读保护，原始数据与导出仍可用。';
       mountGuard();
       return {ok:false,reason:'remove-failed'};
     }
     corruptRaw=null;
     fallback=null;
     quotaExceeded=false;
     restricted=false;
     resetNotice='';
     mountGuard();
     return {ok:true,reason:'deleted'};
   }
   function put(items){
     if(!Array.isArray(items)||!items.every(valid))throw Error('无法识别这条记录');
     if(items.length>max)return '已到 '+max+' 条。请先移除一条不再需要的记录。';
     if(corruptRaw===null){
       const check=inspect();
       if(check.corrupt){
         fallback=items.slice();
         mountGuard();
         return '本机回看夹数据已损坏，已暂停自动保存，本次变更仅在当前页面有效。';
       }
     }
     if(corruptRaw!==null){
       fallback=items.slice();
       mountGuard();
       return '本机回看夹数据已损坏，已暂停自动保存，本次变更仅在当前页面有效。';
     }
     const st=getStorage();
     if(!st||st.__err){
       restricted=true;
       fallback=items.slice();
       mountGuard();
       return '当前浏览器限制了本地存储，这次变更仅在当前页面有效。';
     }
     try{
       st.setItem(key,JSON.stringify(items));
       fallback=null;
       restricted=false;
       quotaExceeded=false;
       mountGuard();
       return '';
     }catch(err){
       fallback=items.slice();
       if(isQuotaError(err)){
         quotaExceeded=true;
         mountGuard();
         return '本地存储空间已满，这次变更仅在当前页面有效，已有记录未受影响。';
       }
       restricted=true;
       mountGuard();
       return '当前浏览器限制了本地存储，这次变更仅在当前页面有效。';
     }
   }
   return {
     read,put,inspect,syncFromStorage,resetCorruptKey,mountGuard,key,
     corrupt:()=>corruptRaw!==null,
     corruptRaw:()=>corruptRaw,
     resetNotice:()=>resetNotice,
     restricted:()=>restricted,
     quotaExceeded:()=>quotaExceeded,
     temporary:()=>fallback!==null,
     status:()=>corruptRaw!==null?'corrupt':quotaExceeded?'quota':restricted?'restricted':'ok'
   };
 }
 function onRoot(cb){
   let raf=0;
   const rerun=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(cb)};
   const watch=new MutationObserver(rerun);
   if(root)watch.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','aria-label','data-profile-scope']});
   rerun();
   return rerun;
 }
 function focusModal(dialog){
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
 }
  const diary=new Map();
 function memory(scope){
  if(!diary.has(scope))diary.set(scope,shelf('hz_year_pairs_v1:'+scope,x=>!!x&&Number.isInteger(x.a)&&Number.isInteger(x.b)&&x.a!==x.b&&x.a>=1800&&x.b>=1800&&x.a<2300&&x.b<2300,16));
  return diary.get(scope)
 }
 const fresh=()=>$('.personal-book');
 const samePair=(v,a,b)=>(v.a===a&&v.b===b)||(v.a===b&&v.b===a);
 let message='',last='',show=false;
 function render(){
    const book=fresh();
    if(!book){last='';message='';show=false;return}
    const id=book.dataset.profileScope;
    if(!id)return;
    if(last!==id){message='';last=id;show=false}
    const kept=memory(id),pairs=kept.read();
    const years=all('.past-list button',book).map(b=>Number(b.textContent));
    const active=all('.memory-page',book).map(b=>Number(b.dataset.personal));
    const el=slot(book,'pair-shelf','before:.life-notes');
    const st=kept.status();
    const sig=JSON.stringify([id,pairs,years,active,message,show,st]);
    if(el.dataset.sig===sig){kept.mountGuard();return;}
    el.dataset.sig=sig;
    const match=active.length===2&&years.includes(active[0])&&years.includes(active[1]);
    const exists=match&&pairs.some(v=>samePair(v,active[0],active[1]));
    const early=years[years.length-1],late=years[0];
    const defaultNote=kept.corrupt()?'本机回看夹数据已损坏，已暂停自动保存。':kept.quotaExceeded()?'本地存储空间已满，本次更改仅在当前页面有效。':kept.restricted()?'当前浏览器限制了本地存储，仅本次会话有效。':kept.temporary()?'当前浏览器暂时无法保存。':'仅保存当前年表的两个年份，不复制文字、分数，也不放入备份。';
    el.innerHTML=`
      <div class="pair-header"><div><h2>回看夹</h2><p>为两段有记录的年份留一枚书签。</p></div><button data-hz-show aria-expanded="${show}">${show?'收起':'已存 '+pairs.length+' 组'}</button></div>
      <div class="pair-actions">
       ${years.length>1?`<button type="button" data-hz-read="yes" data-first="${late}" data-second="${early}">从 ${early} 读到 ${late}</button>`:'<p>在两个年份写下经历、自评分或时光胶囊，就可以对读了。</p>'}
       ${match?`<button type="button" data-hz-keep="${active.join('-')}" aria-pressed="${exists}" ${exists?'disabled':''}>${exists?'已存这组年份':'存下这组对读'}</button>`:''}
      </div>
      ${show?`<div class="pair-items">${pairs.length?pairs.map((v,i)=>{
       const valid=years.includes(v.a)&&years.includes(v.b);
       return `<div><button type="button" data-hz-read="yes" data-first="${v.a}" data-second="${v.b}" ${valid?'':'disabled'}>${v.a}　/　${v.b}　${valid?'重新对读':'缺少记录'}</button><button data-hz-erase="${i}" aria-label="移除 ${v.a} 和 ${v.b} 的对读">移除</button></div>`
      }).join(''):'<p>尚未保存。选两个年份后，点「存下这组对读」。</p>'}</div>`:''}
      <p class="pair-note" role="status">${esc(message||defaultNote)}</p>`;
    kept.mountGuard();
 }
 document.addEventListener('click',evt=>{
   const b=evt.target.closest('.pair-shelf button');
   if(!b||!fresh())return;
   const store=memory(fresh().dataset.profileScope);
   let eraseIdx=-1;
   if(b.dataset.hzKeep){
     const [a,b2]=b.dataset.hzKeep.split('-').map(Number);
     message=store.put([{a,b:b2},...store.read().filter(v=>!samePair(v,a,b2))])||'已保存在本机。下次进「只看经历」，打开回看夹即可继续。';
     show=true;
   }else if(b.dataset.hzShow!=null){show=!show;message=''}
   else if(b.dataset.hzErase!=null){
     eraseIdx=Number(b.dataset.hzErase);
     message=store.put(store.read().filter((_,n)=>n!==eraseIdx))||'已移除这枚书签。原始记录没有改动。';
   }else if(b.dataset.hzRead==='yes'){
     message='已打开这两个年份。原文保持隐藏，可自行展开。';
     const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
     requestAnimationFrame(()=>$('.review-pages',fresh())?.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'}))
   }
   render();
   if(eraseIdx>=0){
     const shelfEl=$('.pair-shelf',fresh());
     const nextTarget=$(`[data-hz-erase="${eraseIdx}"]`,shelfEl)||$(`[data-hz-erase="${eraseIdx-1}"]`,shelfEl)||$('[data-hz-show]',shelfEl);
     nextTarget?.focus({preventScroll:true});
   }
 });
 const refresh=onRoot(render);
 window.addEventListener('storage',e=>{
   for(const store of diary.values()){
     if(!e||e.key===null||e.key===store.key)store.syncFromStorage();
   }
   refresh();
 });
 window.__klineRevisitStorageGuard={
   getStore:memory,
   isQuotaError,
   isSecurityError,
   render
 };

})();

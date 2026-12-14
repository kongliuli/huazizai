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
     try{
        const records=JSON.parse(localStorage.getItem(key)||'[]');
        return Array.isArray(records)?records.filter(valid):[];
     }catch{
        fallback=[];
        return fallback;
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
    const sig=JSON.stringify([id,pairs,years,active,message,show]);
    if(el.dataset.sig===sig)return;
    el.dataset.sig=sig;
    const match=active.length===2&&years.includes(active[0])&&years.includes(active[1]);
    const exists=match&&pairs.some(v=>samePair(v,active[0],active[1]));
    const early=years[years.length-1],late=years[0];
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
      <p class="pair-note" role="status">${esc(message||(kept.temporary()?'当前浏览器暂时无法保存。':'仅保存当前年表的两个年份，不复制文字、分数，也不放入备份。'))}</p>`;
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
 window.addEventListener('storage',refresh)

})();

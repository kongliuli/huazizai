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
        if(!Array.isArray(records)||!records.every(valid))throw Error();
        return records;
     }catch{
        fallback=[];
        return fallback;
     }
   }
   function put(items){
      if(!Array.isArray(items)||!items.every(valid))throw Error('无法识别这条记录');
      if(items.length>max)return {ok:false,persisted:false,message:'已到 '+max+' 条。请先移除一条不再需要的记录。'};
      if(fallback===null){
        try{
          localStorage.setItem(key,JSON.stringify(items));
          return {ok:true,persisted:true,message:''};
        }catch{
          return {ok:false,persisted:false,message:'未能写入本机存储，本次变更未保存，原色组已保留。'};
        }
      }
      fallback=items;
      return {ok:true,persisted:false,message:'本机存储不可用，这次变更仅在当前页面有效。'};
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
 const palettes=shelf('hz_wardrobe_repeat_v1',item=>!!item&&Array.isArray(item.colors)&&item.colors.length===3&&item.colors.every(s=>/^#[\da-f]{6}$/i.test(s))&&Number.isInteger(item.rank)&&item.rank>=0&&item.rank<3,20);
const tags=['日常','通勤','出游'];
let active=0,visible=false,msg='',selected=0,lastRemoved=null;
const tone=(values,index=0)=>'<span class="swatch-trio" aria-hidden="true">'+values.map((c,i)=>`<i style="background:${esc(c)};--shade:${esc(c)}"></i>`).join('')+'</span>';
const colors=()=>all('.ws-info .ws-tones button').map(b=>b.getAttribute('aria-label')?.match(/#[a-fA-F0-9]{6}/)?.[0]?.toUpperCase());
const eq=(a,b)=>a.length===b.length&&a.every((s,i)=>s===b[i]);
function showCases(){
 const stage=$('.weekstudio');
 if(!stage)return;
 const info=$('.ws-info',stage),hero=$('.cs-head',stage),tones=colors(),saved=palettes.read();
 const label=$('.ws-days button[aria-pressed=true]',stage)?.getAttribute('aria-label')||'';
 const today=label.slice(5,10).replace('-',' / ');
 const available=tones.length===3&&tones.every(Boolean);
 if(hero&&available){
   const run=slot(hero,'palette-rail');
   const sig=tones.join(',')+today+saved.length;
   if(run.dataset.sig!==sig){
     run.dataset.sig=sig;
     run.innerHTML=`<button type="button" data-hz-open-closet>${tone(tones)}<span><small>${esc(today)} · 当前试搭</small><b>复搭色夹　${saved.length} 组</b></span><em>打开 ↗</em></button>`;
   }
 }
 if(!info||!available)return;
 const section=slot(info,'reuse-panel','before:.ws-actions');
 const existing=saved.some(x=>eq(x.colors,tones));
 const sig=JSON.stringify([saved,tones,visible,msg,active,selected,label,Boolean(lastRemoved)]);
 if(section.dataset.sig===sig)return;
 section.dataset.sig=sig;
 const prev=section.contains(document.activeElement)?document.activeElement:null;
 let refocus=null;
 if(prev){
   if(prev.hasAttribute('data-hz-drawer'))refocus=()=>section.querySelector('[data-hz-drawer]');
   else if(prev.hasAttribute('data-hz-scene'))refocus=()=>section.querySelector('[data-hz-scene]');
   else if(prev.hasAttribute('data-hz-fav'))refocus=()=>section.querySelector('[data-hz-fav]:not(:disabled)')||section.querySelector('[data-hz-scene]')||section.querySelector('[data-hz-drawer]');
   else if(prev.hasAttribute('data-hz-undo'))refocus=()=>section.querySelector('[data-hz-undo]')||section.querySelector('[data-hz-drawer]');
   else if(prev.dataset.hzFilter!==undefined){const v=prev.dataset.hzFilter;refocus=()=>section.querySelector(`[data-hz-filter="${v}"]`)||section.querySelector('[data-hz-drawer]');}
   else if(prev.dataset.hzApply!==undefined){const v=prev.dataset.colors;refocus=()=>section.querySelector(`[data-hz-apply][data-colors="${v}"]:not(:disabled)`)||section.querySelector('[data-hz-drawer]');}
   else if(prev.dataset.hzDelete!==undefined){const idx=Number(prev.dataset.hzDelete);refocus=()=>section.querySelector('[data-hz-undo]')||section.querySelector(`[data-hz-delete="${idx}"]`)||section.querySelector(`[data-hz-delete="${idx-1}"]`)||section.querySelector('[data-hz-drawer]');}
 }
 const match=saved.find(m=>eq(m.colors,tones));
 const filtered=saved.map((x,i)=>({...x,index:i})).filter(x=>!selected||selected===x.rank+1);
 const regular={};
 saved.forEach(r=>{regular[r.colors[0]]=(regular[r.colors[0]]||0)+1});
 const top=Object.entries(regular).sort((a,b)=>b[1]-a[1])[0];
 section.innerHTML=`<div class="reuse-head"><button type="button" data-hz-drawer aria-expanded="${visible}"><strong>复搭色夹</strong> · ${saved.length} 组<span aria-hidden="true">${visible?'−':'＋'}</span></button></div>
  ${visible?`<div class="reuse-content">
  <p>留一组穿着舒服的颜色。换到另一天，点「试这组」就能复用。确认后再保存当天搭配。</p>
  <div class="repeat-save">
   <label>适合场景<select aria-label="配色场景" data-hz-scene>${tags.map((s,i)=>`<option value="${i}" ${active===i?'selected':''}>${s}</option>`).join('')}</select></label>
   <button type="button" data-hz-fav ${existing?'disabled':''}>${existing?'已收进'+tags[match.rank]:'收藏当前三色'}</button>
  </div>
  <div class="repeat-status-bar"><p role="status" class="repeat-status">${esc(msg||(palettes.temporary()?'当前浏览器暂时无法保存。':'只在本机保存三种颜色和用途，不记录照片、日期或尺码，不随原备份导出。'))}</p>${lastRemoved?'<button type="button" data-hz-undo>撤销</button>':''}</div>
  ${top&&top[1]>1?`<div class="repeat-trend"><i style="background:${esc(top[0])}"></i><span>有 ${top[1]} 组都用了这个主色。<br>试试保留主色，只换点缀。</span></div>`:''}
  ${saved.length?`<div class="repeat-filter">${['全部',...tags].map((name,i)=>`<button type="button" aria-pressed="${selected===i}" data-hz-filter="${i}">${name}</button>`).join('')}</div>
   <div class="repeat-list">${filtered.map(item=>`<article>
   <div class="repeat-tone">${tone(item.colors)}<span>${tags[item.rank]}</span></div>
   <div class="repeat-actions"><button type="button" data-hz-apply="1" data-colors="${item.colors.join(',')}" ${eq(item.colors,tones)?'disabled':''}>${eq(item.colors,tones)?'当前色':'试这组'}</button>
   <button type="button" data-hz-delete="${item.index}" aria-label="移除第 ${item.index+1} 组配色">移除</button></div>
   </article>`).join('')||'<p>这个场景里还没有收藏。</p>'}</div>`:''}
  </div>`:''}`;
 if(refocus){const next=refocus();if(next)next.focus({preventScroll:true});}
}
const update=onRoot(showCases);
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-hz-open-closet')){
   visible=true;msg='';showCases();
   requestAnimationFrame(()=>$('.reuse-panel')?.scrollIntoView({block:'start'}));return
 }
 if(!b.closest('.reuse-panel'))return;
 const data=palettes.read(),c=colors();
 if(b.dataset.hzFav!==undefined){
   if(c.length!==3||!c.every(Boolean)||data.some(r=>eq(r.colors,c)))return;
   const result=palettes.put([{colors:c,rank:active},...data]);
   if(result.ok){lastRemoved=null;selected=0}
   msg=result.message||'已收藏。下次选择另一天来试搭。';
 }else if(b.dataset.hzDelete!==undefined){
   const idx=Number(b.dataset.hzDelete),removed=data[idx];
   const result=palettes.put(data.filter((_,i)=>i!==idx));
   if(result.ok&&removed){lastRemoved={item:removed,index:idx};if(data.length===1)selected=0}
   msg=result.message||'已移出色夹，七日计划未改动。';
 }else if(b.dataset.hzUndo!==undefined){
   if(lastRemoved){
     if(data.some(r=>eq(r.colors,lastRemoved.item.colors))){lastRemoved=null;msg='这组配色已在色夹中。'}
     else{
       const next=data.slice();
       next.splice(Math.min(lastRemoved.index,next.length),0,lastRemoved.item);
       const result=palettes.put(next);
       if(result.ok){lastRemoved=null;msg=result.message||'已恢复刚才移除的配色。'}else msg=result.message;
     }
   }
 }else if(b.dataset.hzDrawer!==undefined){visible=!visible;msg='';if(!visible)lastRemoved=null}
 else if(b.dataset.hzFilter!==undefined){selected=Number(b.dataset.hzFilter);msg=''}
 else if(b.dataset.hzApply!==undefined){
   const expected=b.dataset.colors.split(',');
   requestAnimationFrame(()=>{
     msg=eq(expected,colors())?'本次只试颜色。点「保存这天」才会改计划；不想保留可点「撤销试搭」。':'当前页面尚未套用，原计划没有变化。';
     showCases();$('.ws-tones')?.scrollIntoView({block:'center'})
   });return;
 }
 showCases()
});
document.addEventListener('change',event=>{if(event.target.hasAttribute('data-hz-scene'))active=Number(event.target.value)});
window.addEventListener('storage',event=>{if(event.key===palettes.key)update()});

})();

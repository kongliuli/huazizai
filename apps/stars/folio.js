(() => {
'use strict';
const key='hz_tarot_folio_v1';
const tasks={
 day:['用一分钟，画下今天最明亮的颜色。','给日程留十分钟空白，什么都不安排。','明早起床，先做一件两分钟能完成的小事。'],
 talk:['挑一句对方说过的原话，再默读一次。','把想表达的感受写在纸上，先不发送。','下次谈话时，先问一句“你是怎么想的？”'],
 make:['把卡住的地方改写成一个具体问题。','找出一页能帮助你继续的旧笔记。','打开空白页，写下草稿的第一行。'],
 harbour:['放下一件可以等到明天的小事。','找个安静的地方，给自己一首歌的时间。','为今天挑一个词，轻声念给自己听。']
};
const names={day:'今日三张',talk:'一段对话',make:'手头的事',harbour:'雾岛夜航'};
const kinds={
 day:['这次从','发觉一处一直忽略的细节，再跟着','放下一点执着，最后借','走出明天的第一步。'],
 talk:['先借','听一遍那句话，再让','替你说出没有讲完的感受，最后向','问一个小问题。'],
 make:['把难题放在','面前，从','找一件可借力的东西，跟着','试做一个小开头。'],
 harbour:['带着','离开码头，途中与','打个照面，把','留作抵达时的纪念。']
};
function exact(v,keys){return v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('/')===keys}
function valid(list){
 try{
  return !!list&&typeof list==='object'&&!Array.isArray(list)&&Object.keys(list).length<=1200&&Object.entries(list).every(([id,r])=>
   exact(r,'cards/day/done/pick/spread')&&id===r.day+'/'+r.spread&&Object.hasOwn(names,r.spread)&&typeof r.done==='boolean'&&
   typeof r.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.day)&&new Date(r.day).toISOString().slice(0,10)===r.day&&
   Number.isInteger(r.pick)&&r.pick>=0&&r.pick<3&&Array.isArray(r.cards)&&r.cards.length===3&&
   new Set(r.cards.map(a=>a.id)).size===3&&r.cards.every(a=>exact(a,'id/name')&&typeof a.name==='string'&&a.name.length>0&&a.name.length<=45&&typeof a.id==='string'&&/^[A-Za-z0-9_-]{1,65}$/.test(a.id)&&a.id.startsWith('harbour-')===(r.spread==='harbour'))
  );
 }catch{return false}
}
window.validFolio=valid;
function safeParse(str,fallback=null){try{return JSON.parse(str)}catch{return fallback}}
function readState(){
 let raw=null;
 try{raw=localStorage.getItem(key);}catch{return {status:'unavailable',value:{},raw:null};}
 if(raw===null||raw==='')return {status:'ok',value:{},raw:null};
 try{
  const value=JSON.parse(raw);
  if(!valid(value))throw Error('invalid');
  return {status:'ok',value,raw};
 }catch{
  if(window.__starsStorageGuard)window.__starsStorageGuard.markCorrupt(key,raw);
  return {status:'corrupt',value:{},raw};
 }
}
readState();
function node(t,cls,label){
 const n=document.createElement(t);n.className=cls;if(label)n.textContent=label;return n;
}
function btn(cls,label,fn){
 const b=node('button',cls,label);b.type='button';b.onclick=fn;return b;
}
class Folio extends HTMLElement{
 static get observedAttributes(){return ['data-entry']}
 constructor(){
  super();this.open=false;this.pick=2;this.start=0;
  this.refresh=e=>{if(e.type!=='storage'||e.key===key||e.key===null)this.paint()};
 }
 connectedCallback(){this.paint();window.addEventListener('storage',this.refresh);window.addEventListener('pageshow',this.refresh);window.addEventListener('stars-storage-recovered',this.refresh)}
 disconnectedCallback(){window.removeEventListener('storage',this.refresh);window.removeEventListener('pageshow',this.refresh);window.removeEventListener('stars-storage-recovered',this.refresh)}
 attributeChangedCallback(k,old,now){
  if(old===now)return;
  const prevData=old?safeParse(old):null,nextData=now?safeParse(now):null;
  if(prevData&&nextData&&prevData.spread!==nextData.spread){this.pick=2;this.start=0;this.open=false}
  if(this.isConnected)this.paint();
 }
 patch(id,previous,next,focusTarget){
  const res=readState();
  if(res.status==='corrupt'){this.warn.textContent='星册本机数据已损坏，已暂停自动保存，原记录不会被覆盖。';return}
  if(res.status==='unavailable'){this.warn.textContent='更改没有保存。请检查浏览器的本机存储权限和可用空间。';return}
  try{
   const list=res.value;
   if(JSON.stringify(previous)!==JSON.stringify(list[id])){this.warn.textContent='这组牌在另一页有更新，请重新打开星册核对。';return}
   if(next)list[id]=next;else delete list[id];
   if(!valid(list))throw Error();
   if(Object.keys(list).length)localStorage.setItem(key,JSON.stringify(list));else localStorage.removeItem(key);
   this.paint(focusTarget);
   this.warn.textContent=!next?'已从这台设备删除。':!previous?'这组三张已留在本机。明天可以再收一组。':next.done?'完成了这一小步。':'这件小事已恢复为待完成。';
  }catch{this.warn.textContent='更改没有保存。请检查浏览器的本机存储权限和可用空间。'}
 }
 paint(focusTarget){
  if(!this.dataset.entry)return;
  const entryData=safeParse(this.dataset.entry);
  if(!entryData||!entryData.day||!entryData.spread||!Array.isArray(entryData.cards))return;
  const {day,spread,name='',roles=[],cards}=entryData;
  const id=day+'/'+spread;
  const ready=cards.every(Boolean);
  const readRes=readState();
  const list=readRes.value,failed=readRes.status!=='ok',corrupt=readRes.status==='corrupt';
  const prev=list[id];
  const subset=Object.values(list).filter(a=>a.spread===spread).sort((a,b)=>a.day.localeCompare(b.day));
  const count=subset.length,group=Math.floor(Math.max(0,count-1)/3),volume=Math.max(0,group-this.start);
  const leaves=subset.slice(volume*3,volume*3+3);
  this.replaceChildren();
  this.classList.toggle('ready',ready);this.classList.toggle('expanded',this.open);
  const header=node('div','folio-top'),h=node('div','folio-caption');
  h.append(node('small','folio-kicker',name+'  /  第 '+(group+1)+' 册'),node('h2','folio-title',ready?'三牌连读':'三日星册'));
  const open=btn('folio-open',this.open?'收起星册':'查看星册 · '+count,()=>{this.open=!this.open;this.start=0;this.paint('.folio-open')});
  open.setAttribute('aria-expanded',String(this.open));
  header.append(h,open);this.append(header);
  if(ready){
   const p=node('p','folio-reading'),copy=kinds[spread];
   for(let i=0;i<3;i++){
    p.append(document.createTextNode(copy[i]),node('b','folio-card','「'+cards[i].name+'」'));
   }
   p.append(document.createTextNode(copy[3]));
   this.append(p);
   if(!prev){
    const group=node('div','folio-choice');
    group.setAttribute('role','group');group.setAttribute('aria-label','从三个牌位挑一件小事');
    this.append(node('h3','folio-step','从一张牌里，挑一件小事'),group);
    for(let i=0;i<3;i++){
     const b=btn('folio-pick',roles[i],()=>{this.pick=i;this.paint(el=>el.querySelectorAll('.folio-pick')[i])});
     b.setAttribute('aria-pressed',String(this.pick===i));group.append(b);
    }
    this.append(node('p','folio-task',tasks[spread][this.pick]));
    const save=btn('folio-save','收进三日星册',()=>{this.start=0;this.patch(id,prev,{day,spread,cards,pick:this.pick,done:false},'.folio-done')});
    save.disabled=failed;this.append(save);
   }else{
    this.append(node('p','folio-task',tasks[spread][prev.pick]),this.doneButton(prev,'top'));
   }
  }else{
   this.append(node('p','folio-how',count?('已存 '+count+' 组 · 完成 '+subset.filter(o=>o.done).length+' 件小事。翻完今天的三张，再收一组。'):'同一主题收集三天，装订成一册九张牌画。翻完这组就能开始。'));
  }
  if(this.open){
   const shelf=node('div','folio-shelf');
   const top=node('div','folio-row');
   const back=btn('folio-prev','上一册',()=>{this.start++;this.paint(el=>el.querySelector('.folio-prev:not(:disabled)')||el.querySelector('.folio-next:not(:disabled)')||el.querySelector('.folio-open'))});
   const next=btn('folio-next','下一册',()=>{this.start--;this.paint(el=>el.querySelector('.folio-next:not(:disabled)')||el.querySelector('.folio-prev:not(:disabled)')||el.querySelector('.folio-open'))});
   back.disabled=volume===0;next.disabled=volume===group;
   top.append(back,node('span','folio-leaf-count','第 '+(volume+1)+' 册 · '+leaves.length+' / 3'),next);
   shelf.append(top);
   const caption=count?'已收好 '+count+' 组。每个主题每天可留一组，不用连续打卡。':'这里会按日期留下你选过的牌组和行动。';
   shelf.append(node('p','folio-how',caption));
   for(const r of leaves.slice().reverse()){
    const entry=node('article','folio-leaf');
    entry.append(node('small','folio-stamp',r.day+'  ·  '+(r.done?'已完成':'待完成')),node('b','folio-triplet',r.cards.map(a=>a.name).join('  /  ')),node('p','folio-task',tasks[r.spread][r.pick]));
    const gallery=node('div','folio-prints');
    for(const card of r.cards){
     const path=window.folioImage(card.id);
     if(!path)continue;
     const img=node('img','folio-art');img.alt=card.name;img.decoding='async';img.loading='lazy';img.src=path;gallery.append(img);
    }
    if(gallery.childElementCount)entry.prepend(gallery);
    const tools=node('div','folio-row');
    const del=btn('folio-delete','删除这组',()=>{if(confirm('删除这组牌和行动？手账及单张收藏不受影响。'))this.patch(r.day+'/'+r.spread,r,null,'.folio-open')});
    tools.append(this.doneButton(r,'shelf'),del);entry.append(tools);shelf.append(entry);
   }
   this.append(shelf);
  }
  this.warn=node('p','folio-status',corrupt?'星册本机数据已损坏，已暂停自动保存，原记录不会被覆盖。':failed?'星册暂时无法读取。请检查浏览器存储，原记录不会被覆盖。':'');
  this.warn.setAttribute('role','status');this.append(this.warn);
  if(ready||this.open)this.append(node('small','folio-privacy','仅在本机保存牌组和小事，可在星册里删除。不会写进分享图。'));
  if(focusTarget){
   const target=typeof focusTarget==='function'?focusTarget(this):this.querySelector(focusTarget);
   target?.focus({preventScroll:true});
  }
 }
 doneButton(r,scope='top'){
  const doneKey=scope+':'+r.day+'/'+r.spread;
  const el=btn('folio-done',r.done?'已完成 · 撤销':'这件事，我做到了',()=>this.patch(r.day+'/'+r.spread,r,{...r,done:!r.done},host=>host.querySelector('[data-done-key="'+doneKey+'"]')));
  el.dataset.doneKey=doneKey;
  el.setAttribute('aria-pressed',String(r.done));return el;
 }
}
customElements.define('star-folio',Folio);
})();

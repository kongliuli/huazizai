(() => {
'use strict';
const $=id=>document.getElementById(id),key='huazizai:starwhisper:reflections:1';
const date=new Date();
$('desk-date').textContent=(date.getMonth()+1)+' 月 '+date.getDate()+' 日   ·   写给此刻';
const due=o=>!!o.revisitAt && Number.isFinite(o.revisitAt) && o.revisitAt<=Date.now() && !o.reply;
let selection='all';
function filter(id) {
 selection=id;
 for(const name of ['all','due','done'])$('letters-'+name).setAttribute('aria-pressed',String(name===id));
 let seen=0;
 const rows=$('ledger-cards').querySelectorAll('article');
 for(const row of rows){
   row.hidden=id!=='all'&&row.dataset.filter!==id;
   if(!row.hidden)seen++;
 }
 if(rows.length)$('ledger-error').textContent=!seen?(id==='due'?'暂时没有到期的手记。':'还没有写过回信。'):'';
}
function refresh(){
 try{
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  const n=list.filter(due).length;
  $('reply-count').textContent=n?' · 待回 '+n:list.length?' · '+list.length:'';
  $('letters-due').textContent='今日待回'+(n?' '+n:'');
 }catch{$('reply-count').textContent=' · 存储异常'}
}
function prepare(next,old,days){
 const now=new Date();now.setDate(now.getDate()+days);now.setHours(0,0,0,0);
 const record={...old,...next,days};
 record.revisitAt=!days?0:old&&old.days===days?old.revisitAt:now.getTime();
 return record;
}
function el(tag,text,cls){
 const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;
}
function decorate(row,n,read,store,active) {
 const body=el('section','','reply-box'),tip=el('p','','reply-state'),btn=el('button','','reply-open');
 const editor=el('div','','reply-editor'),input=el('textarea','','reply-input'),save=el('button','保存回信','reply-save'),del=el('button','删除回信','reply-delete'),view=el('p','','reply-view'),feedback=el('p','','reply-feedback');
 input.maxLength=240;input.rows=3;input.autocomplete='off';
 input.placeholder='现在再看，当初的想法有什么变化？';input.setAttribute('aria-label','给当时的自己写回信');
 feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 editor.append(input,save,del);
 const guide=window.lifePaths.find(t=>t.name===n.topic);
 const prompt=el('p',guide?guide.letter:'回过头看，这句话里你最想改哪一处？','reply-prompt');
 body.append(tip,prompt,view,btn,editor,feedback);row.append(body);
 function paint(){
  row.dataset.filter=n.reply?'done':due(n)?'due':'waiting';
  const on=n.replyAt?' · '+new Date(n.replyAt).toLocaleDateString('zh-CN'):'';
  tip.textContent=n.reply?'我的回信'+on:due(n)?'今天，回来读读这句话':n.revisitAt?new Date(n.revisitAt).toLocaleDateString('zh-CN')+' 再来读':'留给以后的自己';
  view.hidden=!n.reply;view.textContent=n.reply||'';
  btn.textContent=n.reply?'编辑回信':'写一封回信';btn.setAttribute('aria-expanded','false');
  editor.hidden=true;input.value=n.reply||'';del.hidden=!n.reply;
 }
 paint();
 btn.onclick=()=>{
   editor.hidden=!editor.hidden;btn.setAttribute('aria-expanded',String(!editor.hidden));
   btn.textContent=editor.hidden?(n.reply?'编辑回信':'写一封回信'):'收起';
   if(!editor.hidden)input.focus();
 };
 function update(remove){
  if(!remove&&!input.value.trim()){feedback.textContent='先写一句想对自己说的话。';input.focus();return}
  if(remove&&!confirm('只删除这封回信？原来的手记会保留。'))return;
  try{
    const all=read(),i=all.findIndex(c=>c.id===n.id);
    if(i<0||JSON.stringify(all[i])!==JSON.stringify(n))throw Error();
    const next={...n,reply:remove?'':input.value.trim(),replyAt:remove?0:Date.now()};
    all[i]=next;localStorage.setItem(store,JSON.stringify(all));
    Object.assign(n,next);
    const current=active.find(c=>c.id===n.id);if(current)current.last=JSON.stringify(next);
    paint();refresh();feedback.textContent=remove?'已删除回信。':'已保存在本机，导出的牌图不含回信。';
    if(selection!=='all'&&row.dataset.filter!==selection)filter('all');
  }catch{feedback.textContent='更改未保存。请检查本机存储，或重新打开手记核对更新。'}
 }
 save.onclick=()=>update(false);del.onclick=()=>update(true);
}
for(const id of ['all','due','done'])$('letters-'+id).onclick=()=>filter(id);
window.letters={due,refresh,decorate,prepare,filter};
refresh();
window.addEventListener('storage',e=>{if(e.key===key)refresh()});
window.addEventListener('pageshow',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
if(matchMedia('(prefers-reduced-motion:reduce)').matches){$('motion-opt').checked=true;document.body.classList.add('quiet-stars')}
const swatch=$('reading-lucky-swatch');
if(swatch){let t=0;swatch.addEventListener('click',()=>{if(!swatch.dataset.hex)return;swatch.dataset.copied='true';clearTimeout(t);t=setTimeout(()=>{delete swatch.dataset.copied},1600)})}
})();

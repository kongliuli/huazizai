/* No implicit backup. Save only the visible, normalized images on explicit confirmation. */
(() => {
 const keys=['year','tag0','tag1','tag2','closing','from','to'];
 const profile=globalThis.HZZ_PROFILE;
 const mode=profile?.storage?.['film.negatives']||'auto';
 const suffix=profile?.namespace?':'+profile.namespace:'';
 const dbName='huazizai-film-shelf'+suffix,bin='negatives';
 let memory=null,opening;
 function temporary(){
  memory=new Map();
  const warning=document.createElement('p');
  warning.textContent='底片仅本页暂存，刷新或关闭前请导出图片。';
  warning.className='note';
  $('desk').before(warning);
  const note=$('drawer').querySelector('.note');
  if(note)note.textContent=warning.textContent;
 }
 if(mode==='memory')temporary();
 let pending=false,activeId=null,activeRevision=null,task,connection,requestVersion=0;
 function resetSave(){activeId=null;activeRevision=null;$('neg-store').textContent='保存草稿'}
 window.addEventListener('film:new',resetSave);
 let saver;try{if(!memory&&typeof BroadcastChannel==='function')saver=new BroadcastChannel('hzz-film-changes'+suffix)}catch{}
 if(saver)saver.onmessage=()=>{updateCount();if($('drawer').open&&!pending)fill()};
 const conflict='另一页刚更新或删除了这份底片。请从「我的底片」重新打开，或将当前画面另存为新底片。';
 async function commit(current,next){
  const db=await openDB();
  if(memory){
   const prev=current&&memory.get(current.id);
   if(current&&(!prev||prev.version!==current.version))throw Error('conflict');
   if(next)memory.set(next.id,next);else memory.delete(current.id);
   return;
  }
  return new Promise((resolve,reject)=>{
   const t=db.transaction(bin,'readwrite'),s=t.objectStore(bin);
   t.oncomplete=()=>{saver?.postMessage('changed');resolve()};
   t.onabort=t.onerror=()=>reject(t.error||Error('write'));
   if(!current){s.add(next);return}
   const q=s.get(current.id);
   q.onsuccess=()=>{
    const prev=q.result;
    if(!prev||(prev.version||prev.time)!==(current.version||current.time)){reject(Error('conflict'));t.abort();return}
    if(next)s.put(next);else s.delete(current.id);
   }
  })
 }
 function openDB(){
  if(memory)return Promise.resolve(null);
  if(!opening)opening=connect().catch(err=>{
   if(mode!=='auto'||err.name!=='SecurityError')throw err;
   temporary();return null;
  }).finally(()=>{opening=null});
  return opening;
 }
 function connect(){
  if(connection)return Promise.resolve(connection);
  return new Promise((resolve,reject)=>{
   const op=indexedDB.open(dbName,1);
   op.onupgradeneeded=()=>op.result.createObjectStore(bin,{keyPath:'id'});
   op.onblocked=()=>reject(Error('blocked'));op.onerror=()=>reject(op.error||new Error('无法打开存储'));
   op.onsuccess=()=>{connection=op.result;connection.onversionchange=()=>{connection.close();connection=null};resolve(connection)};
  })
 }
 async function store(method,arg){
  const db=await openDB();
  if(memory){
   if(method==='count')return memory.size;
   if(method==='getAll')return [...memory.values()];
   if(method==='get')return memory.get(arg);
   throw Error('不支持的底片操作');
  }
  return new Promise((resolve,reject)=>{
   const t=db.transaction(bin,['get','getAll','count'].includes(method)?'readonly':'readwrite');
   const q=t.objectStore(bin)[method](arg);
   t.oncomplete=()=>resolve(q.result);
   t.onabort=t.onerror=()=>reject(t.error||Error('storage'));
  });
 }
 const encode=(c,q)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('无法编码')),q?'image/jpeg':'image/png',q));
 // ArrayBuffer works in WebKit contexts where structured cloning a Blob into IndexedDB fails.
 const jpeg=data=>data instanceof Blob?data:new Blob([data],{type:'image/jpeg'});
 const revoke=()=>document.querySelectorAll('#library img').forEach(im=>URL.revokeObjectURL(im.src));
 const say=m=>{if($('drawer').open)$('drawer-msg').textContent=m;else msg(m)};
 const warning='没有保存。请允许浏览器使用本地存储或检查空间，也可以直接导出成图。';
 async function updateCount(){
  try{const n=await store('count');$('reel-count').textContent=n?n+' 份':'打开'}
  catch{$('reel-count').textContent='存储不可用'}
 }
 function ask(title,desc,ok,entry,doIt){
  if(pending||busy)return;
  const name=$('negative-name');
  name.parentElement.hidden=entry===null;
  name.value=entry||'';
  $('confirm-negative').textContent=title;
  $('negative-info').textContent=desc;
  $('negative-ok').textContent=ok;
  task=doIt;$('negative-confirm').showModal()
 }
 window.filmConfirm=(title,desc,ok,doIt)=>ask(title,desc,ok,null,doIt);
 function save(current){
  if(pending||busy)return;
  if(current&&current.count>count){say('已切换为另存，原底片的其余照片会保留。');current=null}
  if(missing()){say('再补齐 '+missing()+' 张照片，就能保存底片。');return}
  ask(current?'更新这份底片':'保存可编辑底片',(memory?'刷新或关闭页面后底片会消失。':'')+'把当前 '+count+' 张照片、裁切位置与文字存到这个浏览器。不会上传，也不包含已收进纪念册的页面。'+(current?'确认后会替换「'+current.name+'」旧版。':'不会替换旧底片。'),current?'确认更新':memory?'本页暂存':'存到本机',current?.name||($('year').value+' · '+storyName(presets[layout].name)),async name=>{
   draw();
   const doc={version:Date.now()+'-'+Math.random().toString(36).slice(2),id:current?.id||(Date.now()+'-'+Math.random().toString(36).slice(2)),name:name.trim()||'我的底片',time:Date.now(),layout,count,tone,inDemo,story:storyCode,heading:$('story-heading').value,ending:storyLine,values:keys.map(k=>$(k).value),tiles:[]};
   const preview=document.createElement('canvas');preview.width=240;preview.height=320;preview.getContext('2d').drawImage(canvas,0,0,240,320);
   doc.preview=await (await encode(preview,.83)).arrayBuffer();
   for(const photo of photos.slice(0,count)){
    const bytes=photo.sourceBytes||await (await encode(photo.image,.965)).arrayBuffer();
    doc.tiles.push({data:bytes,x:photo.x,y:photo.y,scale:photo.scale});
   }
   await commit(current,doc);activeRevision=doc.version;
   activeId=doc.id;$('neg-store').textContent='更新草稿';
   if($('drawer').open)await fill();
   say(memory?'已暂存至「我的底片」，刷新后消失。':'已保存在本机的「我的底片」。')
  })
 }
 async function unpack(page){
  if(!page||![4,6,9].includes(page.count)||!presets[page.layout]||!tones[page.tone]||page.values?.length!==7||page.tiles?.length!==page.count)throw Error('invalid');
  const tmp=[];
  for(const frame of page.tiles){
   const img=new Image(),url=URL.createObjectURL(jpeg(frame.data));
   try{
    img.src=url;await img.decode();
    const fixed=document.createElement('canvas');
    fixed.width=img.naturalWidth;fixed.height=img.naturalHeight;
    fixed.getContext('2d').drawImage(img,0,0);
    if(![frame.x,frame.y,frame.scale].every(Number.isFinite))throw Error('invalid');
    tmp.push({image:fixed,sourceBytes:frame.data instanceof Blob?await frame.data.arrayBuffer():frame.data,scale:frame.scale,x:frame.x,y:frame.y});
   }finally{URL.revokeObjectURL(url)}
  }
  cancelAnimationFrame(redrawId);
  layout=page.layout;tone=page.tone;count=page.count;inDemo=page.inDemo;
  photos.splice(0,photos.length,...tmp);keys.forEach((k,i)=>$(k).value=page.values[i]);
  storyCode=Number.isInteger(page.story)&&filmStories[page.story]?page.story:-1;
  storyLine=[0,1,2].includes(page.ending)?page.ending:0;
  $('story-heading').value=storyCode>=0?String(page.heading||'').slice(0,10):'';
  window.dispatchEvent(new Event('story:restored'));
  activeId=page.id;activeRevision=page.version||page.time;$('neg-store').textContent='更新草稿';
  refresh();$('drawer').close();window.scrollTo({top:0,behavior:'auto'});
 }
 let catalog=[];
 const query=$('reel-query'),format=$('reel-format'),order=$('reel-sort');
 const meta=({id,version,time,name,count,layout,preview})=>({id,version,time,name,count,layout,preview});
 async function loadCatalog(){
  const db=await openDB();
  if(memory)return Array.from(memory.values(),meta);
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(bin,'readonly'),cursor=tx.objectStore(bin).openCursor(),rows=[];
   cursor.onsuccess=()=>{
    const next=cursor.result;
    if(next){rows.push(meta(next.value));next.continue()}
   };
   tx.oncomplete=()=>resolve(rows);
   tx.onabort=()=>reject(tx.error);
  });
 }
 async function fill(){
  const revision=++requestVersion;
  try{
   const list=await loadCatalog();
   if(revision!==requestVersion||!$('drawer').open)return;
   catalog=list;renderCatalog()
  }catch{if(revision===requestVersion)say('无法读取底片。你仍可排版和保存图片。')}
 }
 function renderCatalog(){
   const term=query.value.trim().normalize('NFKC').toLowerCase();
   const shown=catalog.filter(v=>(!format.value||v.count===Number(format.value))&&
    (v.name+' '+(presets[v.layout]?.name||'')).normalize('NFKC').toLowerCase().includes(term));
   shown.sort((a,b)=>order.value==='name'?a.name.localeCompare(b.name,'zh'):order.value==='old'?a.time-b.time:b.time-a.time);
   $('reel-total').textContent='底片 '+shown.length+' / '+catalog.length+' 份';
   $('reel-clear').hidden=!term&&!format.value;
   $('drawer-msg').textContent='';
   revoke();$('library').replaceChildren();
   for(const page of shown){
    const div=document.createElement('article'),img=new Image(),label=document.createElement('strong'),copy=document.createElement('div'),line=document.createElement('p');
    label.textContent=page.name;
    if(page.id===activeId){
     div.className='is-current';
     const current=document.createElement('small');current.textContent='编辑中';label.append(current);
    }
    img.alt='底片预览';img.src=URL.createObjectURL(jpeg(page.preview));
    line.textContent=new Date(page.time).toLocaleDateString('zh-CN')+' · '+page.count+' 张 · '+presets[page.layout].name;
    copy.append(label,line);
    const open=document.createElement('button');open.className='re-open';open.textContent='继续编辑';
    open.onclick=()=>ask('打开这份底片？','当前编辑页将被替换。已收进纪念册的页面保持不变。','打开',null,async()=>unpack(await store('get',page.id)));
    const remove=document.createElement('button');remove.className='re-remove';remove.textContent='删除';
    remove.onclick=()=>ask('删除这份底片？','选中的底片将被移除，当前编辑画面和原始照片不受影响。','确认删除',null,async()=>{
     await commit(page,null);
     if(activeId===page.id){activeId=null;$('neg-store').textContent='保存草稿'}
     await fill();say('底片已删除。')
    });
    const duplicate=document.createElement('button');
    duplicate.className='re-copy';duplicate.textContent='另存副本';
    duplicate.onclick=()=>ask('另存这份底片？','复制已保存的照片和构图，当前编辑页保持不变。','保存副本',page.name.slice(0,16)+' · 副本',async name=>{
     const original=await store('get',page.id);
     if(!original||(original.version||original.time)!==(page.version||page.time))throw Error('conflict');
     const now=Date.now();
     await commit(null,{...original,name:name.trim()||'底片副本',time:now,id:now+'-'+Math.random().toString(36).slice(2),version:now+'-'+Math.random().toString(36).slice(2)});
     query.value='';format.value='';order.value='recent';await fill();say('已新增副本，原底片保留。')
    });
    copy.append(open,duplicate,remove);div.append(img,copy);$('library').append(div);
   }
   if(!shown.length)$('drawer-msg').textContent=catalog.length?'没有匹配的底片，请更换关键词或清除筛选。':'还没有底片。点击「保存草稿」留下当前构图。'
 }
 query.oninput=format.onchange=order.onchange=renderCatalog;
 $('reel-clear').onclick=()=>{query.value='';format.value='';renderCatalog();query.focus()};
 $('drawer').onclick=e=>{if(e.target===$('drawer'))$('drawer').close()};
 $('drawer').onclose=()=>{requestVersion++;catalog=[];revoke();$('library').replaceChildren()};
 $('negative-ok').onclick=async()=>{
  if(pending||!task)return;
  const run=task;task=null;pending=true;$('negative-ok').disabled=$('negative-stop').disabled=true;
  try{await run($('negative-name').value);$('negative-confirm').close();await updateCount()}
  catch(e){const opening=$('negative-ok').textContent==='打开';$('negative-confirm').close();say(e.message==='conflict'?conflict:opening?'读取失败，已保留当前页面。':warning)}
  finally{pending=false;$('negative-ok').disabled=$('negative-stop').disabled=false}
 };
 $('negative-confirm').onclick=e=>{if(e.target===$('negative-confirm')&&!pending)$('negative-confirm').close()};
 $('negative-confirm').oncancel=e=>{if(pending)e.preventDefault()};
 $('negative-stop').onclick=()=>{task=null;$('negative-confirm').close()};
 $('negative-confirm').onclose=()=>task=null;
 $('shut').onclick=()=>$('drawer').close();
 $('fresh').onclick=()=>save();
 $('neg-store').onclick=async()=>{try{
  const active=activeId?await store('get',activeId):null;
  if(activeId&&(!active||(active.version||active.time)!==activeRevision)){resetSave();say(conflict);return}
  save(active)
 }catch{msg(warning)}};
 $('reels').onclick=()=>{$('drawer').showModal();$('drawer').scrollTop=0;fill()};
 updateCount();
 if(!profile&&location.hash.startsWith('#work=')){
  const id=new URLSearchParams(location.hash.slice(1)).get('work');
  store('get',id).then(row=>row?unpack(row):say('没有找到这份底片，可能已经移除。'))
   .catch(()=>say('无法打开这份底片，请从我的底片重新选择。'));
 }
})();

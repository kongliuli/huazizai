(() => {
 const packs=window.HZZ_PACKS,root=new URL('../',location.href),$=id=>document.getElementById(id);
 const url=p=>new URL(p,root).href;
 const shell='hzz-pouch-shell-1';
 const chosen=new URLSearchParams(location.search).get('choose');
 const core=['pocket/index.html','pocket/shelf.js','pocket/works.js','pocket/archive.js','pocket/storage.js','pocket/shelf.css','pocket/collection.js','pocket/icon192.png','pocket/icon512.png','app.webmanifest','icon.svg','support.js','return.js','selection.js',...packs.map(p=>p.thumb||'exhibit/'+p.id+'-small.webp')];
 let promptInstall=null,inFlight=false,ready=new Map(),incomplete=new Map(),supported=false;
 const size=n=>n<1024*1024?Math.ceil(n/1024)+' KB':(n/1024/1024).toFixed(1)+' MB';
 const speak=message=>{$('updates').textContent=message};
 const status=()=>{$('availability').textContent=!navigator.onLine?(incomplete.size?'当前离线，缺少文件的作品请联网修复。':'当前离线，已下载的作品可以直接打开。'):supported?'可单独选择下载，随时移除。':'当前浏览器仅支持在线打开。可试试在系统浏览器打开本页。'};
 function index(){
  $('count').textContent=ready.size?'已带走 '+(ready.size-incomplete.size)+' 件作品'+(incomplete.size?' · '+incomplete.size+' 件待修复':''):'挑几件，留在手边';
  const slot=$('all');slot.replaceChildren();
  for(const [saved,title] of [[true,'已经带走'],[false,'选择作品']]){
   const rows=packs.filter(it=>ready.has(it.id)===saved);
   if(!rows.length)continue;
   const sec=document.createElement('section'),header=document.createElement('h2');
   header.textContent=saved&&incomplete.size?'本机离线包':title;sec.append(header);
   for(const it of rows){
    const row=document.createElement('article');
    row.id='app-'+it.id;row.className=it.id===chosen?'selected':'';
    const current=ready.get(it.id);
    const outdated=current&&!current.endsWith('-'+it.version);
    const entry='../apps/'+it.id+'/';
    const thumb=it.thumb||'exhibit/'+it.id+'-small.webp';
    row.innerHTML='<img src="../'+thumb+'" alt="" width="68" height="85" loading="lazy"><div class="copy"><a href="'+entry+'">'+it.name+'</a><p>'+it.line+'</p><small>'+(outdated?'有新版 · ':current?'已离线保存 · ':'')+size(it.total)+'</small></div><div class="actions"><a href="'+entry+'">打开 ↗</a></div>';
    const actions=row.querySelector('.actions');
    const missing=incomplete.get(it.id);
    if(missing){
     const note=row.querySelector('small');
     note.textContent='缺少 '+missing+' 个文件 · '+(navigator.onLine?'重新下载 '+size(it.total):'联网后可修复');
     note.style.fontWeight='bold';
     if(!navigator.onLine){
      for(const a of row.querySelectorAll('a'))a.removeAttribute('href');
      actions.querySelector('a').remove();
     }
    }
    if((!current||outdated||missing)&&supported){
     const get=document.createElement('button');
     get.textContent=missing?'修复离线包':outdated?'更新离线包':'下载离线包';get.className='take';get.onclick=()=>save(it,get);get.disabled=!navigator.onLine||inFlight;actions.append(get);
    }
    if(current){
     const drop=document.createElement('button');
     drop.textContent='移除离线包';drop.className='remove';drop.onclick=()=>remove(it,drop);drop.disabled=inFlight;actions.append(drop);
    }
    sec.append(row)
   }
   slot.append(sec)
  }
 }
 const key=id=>url('pocket/ready-'+id);
 async function copied(meta,it){
  const resp=await meta.match(key(it.id));
  const name=resp?await resp.text():'';
  if(!name.startsWith('hzz-pouch-'+it.id+'-')||!await caches.has(name))return;
  return name;
 }
 async function refresh(){
  const meta=await caches.open(shell),values=await Promise.all(packs.map(it=>copied(meta,it)));
  const broken=new Map();
  await Promise.all(packs.map(async(it,i)=>{
   const name=values[i];
   if(!name)return;
   const entries=new Set((await (await caches.open(name)).keys()).map(req=>req.url));
   // Older packages may legitimately use different assets.
   const expected=name.endsWith('-'+it.version)?it.files:['apps/'+it.id+'/index.html'];
   const missing=expected.filter(file=>!entries.has(url(file))).length;
   if(missing)broken.set(it.id,missing);
  }));
  if(inFlight)return;
  incomplete=broken;
  ready=new Map(packs.map((p,i)=>[p.id,values[i]]).filter(x=>x[1]));
  status();index();
 }
 async function collect(files,where,progress){
  let pos=0,n=0,fail=false;
  const jobs=Array.from({length:4},async()=>{
   while(!fail&&pos<files.length){
    const f=files[pos++],path=url(f);
    try{
     const resp=await fetch(path,{cache:'reload',credentials:'omit',redirect:'error'});
     if(!resp.ok||resp.type==='opaque')throw Error('Incomplete');
     if(!f.endsWith('.html')&&resp.headers.get('content-type')?.includes('text/html'))throw Error('Not an asset');
     await where.put(path,resp);progress(++n,files.length)
    }catch(e){fail=true;throw e}
   }
  });
  const results=await Promise.allSettled(jobs);
  if(results.some(r=>r.status==='rejected'))throw Error('Incomplete');
 }
 async function save(it,button){
  if(inFlight)return;
  inFlight=true;
  const bucket='hzz-pouch-'+it.id+'-'+Date.now().toString(36)+'-'+it.version;
  const original=button.textContent;
  const row=button.closest('article'),note=row.querySelector('small');
  let committed=false;
  document.querySelectorAll('article button').forEach(b=>b.disabled=true);
  try{
   button.textContent='准备中…';note.textContent='正在准备离线入口';
   const registration=await navigator.serviceWorker.register('../worker.js',{scope:'../',updateViaCache:'none'});
   await navigator.serviceWorker.ready;
   if(!registration.active)throw Error('worker');
   const meta=await caches.open(shell);
   const already=await copied(meta,it);
   const present=await Promise.all(core.map(f=>meta.match(url(f))));
   const missing=core.filter((_,i)=>!present[i]||(!!already||ready.size===0));
   if(missing.length)await collect(missing,meta,(n,max)=>note.textContent='准备入口 '+n+' / '+max);
   const cache=await caches.open(bucket);
   await collect(it.files,cache,(n,max)=>{button.textContent=Math.floor(n*100/max)+'%';note.textContent='保存中 '+n+' / '+max});
   if((await cache.keys()).length!==it.files.length)throw Error('partial');
   await meta.put(key(it.id),new Response(bucket));
   committed=true;
   if(already&&already!==bucket)await caches.delete(already).catch(()=>{});
   speak(it.name+' 已保存。关掉网络也可以从这里打开。')
  }catch(e){
   if(!committed)await caches.delete(bucket).catch(()=>{});
   speak('下载未完成，请检查连接和可用空间。原有作品记录不受影响。');
   note.textContent=incomplete.has(it.id)?'修复未完成 · 原离线包已保留':'未完成，可重试';button.textContent=original;
  }finally{
   inFlight=false;
   if(committed){await refresh();$('app-'+it.id).scrollIntoView({block:'nearest'})}
   else if(!navigator.onLine)index();
   else document.querySelectorAll('article button').forEach(b=>b.disabled=false);
  }
 }
 async function remove(it,button){
  if(inFlight)return;
  if(!button.hasAttribute('data-confirm')){
   button.dataset.confirm='1';button.textContent='再点移除';
   setTimeout(()=>{button.removeAttribute('data-confirm');button.textContent='移除离线包'},4500);return
  }
  inFlight=true;
  try{
   const meta=await caches.open(shell),current=await copied(meta,it);
   if(current&&current===ready.get(it.id)){
    await caches.delete(current);
    const check=await meta.match(key(it.id));if(check&&await check.text()===current)await meta.delete(key(it.id));
    speak('已移除 '+it.name+' 的离线包。个人记录仍在原处。')
   }else speak('另一页面刚更新了离线包，请核对后重试。');
  }catch{speak('没有移除。请检查浏览器的存储设置。')}
  finally{inFlight=false;await refresh()}
 }
 function online(){status();if(!inFlight)index()}
 window.addEventListener('pageshow',e=>{if(e.persisted&&supported&&!inFlight)refresh().catch(status)});
 window.addEventListener('offline',online);
 window.addEventListener('online',online);
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e;$('install').textContent='添加到桌面'});
 $('install').onclick=async()=>{
  if(promptInstall){try{await promptInstall.prompt()}finally{promptInstall=null;$('install').textContent='如何放到桌面？'}}
  else $('guide').showModal()
 };
 $('guide').addEventListener('click',e=>{if(e.target===$('guide'))$('guide').close()});
 (async()=>{
  try{
   supported=isSecureContext&&'serviceWorker' in navigator&&'caches' in window;
   if(!supported)throw Error('no cache');
   await refresh();
  }catch{supported=false;status();index()}
  if(chosen&&packs.some(p=>p.id===chosen))$('app-'+chosen).scrollIntoView({block:'center'})
 })()
})();

(() => {
 const packs=window.HZZ_PACKS,root=new URL('../',location.href),$=id=>document.getElementById(id);
 const url=p=>new URL(p,root).href;
 const shell='hzz-pouch-shell-1';
 const chosen=new URLSearchParams(location.search).get('choose');
 const core=[...new Set(['pocket/index.html','pocket/shelf.js','pocket/works.js','pocket/archive.js','pocket/storage.js','pocket/shelf.css','pocket/collection.js','pocket/icon192.png','pocket/icon512.png','app.webmanifest','icon.svg','support.js','return.js','selection.js',...packs.map(p=>p.thumb||'exhibit/'+p.id+'-small.webp')])];
 let promptInstall=null,inFlight=false,ready=new Map(),incomplete=new Map(),verified=new Map(),supported=false,thumbObserver=null;
 const size=n=>n<1024*1024?Math.ceil(n/1024)+' KB':(n/1024/1024).toFixed(1)+' MB';
 const speak=message=>{$('updates').textContent=message};
 const status=()=>{$('availability').textContent=!navigator.onLine?(incomplete.size?'当前离线，待修复的作品请联网修复。':'当前离线，已下载的作品可以直接打开。'):supported?'可单独选择下载，随时移除。':'当前浏览器仅支持在线打开。可试试在系统浏览器打开本页。'};
 function index(){
  $('count').textContent=ready.size?'已带走 '+(ready.size-incomplete.size)+' 件作品'+(incomplete.size?' · '+incomplete.size+' 件待修复':''):'挑几件，留在手边';
  if(thumbObserver){thumbObserver.disconnect();thumbObserver=null}
  const slot=$('all');slot.replaceChildren();
  const useObserver=typeof IntersectionObserver==='function';
  if(useObserver){
   thumbObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
     if(!entry.isIntersecting)continue;
     const img=entry.target,src=img.getAttribute('data-src');
     if(src){img.src=src;img.removeAttribute('data-src')}
     thumbObserver?.unobserve(img);
    }
   },{rootMargin:'40px 0px'});
  }
  let rowIndex=0;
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
    const defer=useObserver&&rowIndex>=2;
    rowIndex++;
    row.innerHTML='<img '+(defer?'data-src':'src')+'="../'+thumb+'" alt="" width="68" height="85" loading="lazy"><div class="copy"><a href="'+entry+'">'+it.name+'</a><p>'+it.line+'</p><small>'+(outdated?'有新版 · ':current?'已离线保存 · ':'')+size(it.total)+'</small></div><div class="actions"><a href="'+entry+'">打开 ↗</a></div>';
    if(defer){
     const img=row.querySelector('img[data-src]');
     if(img)thumbObserver.observe(img);
    }
    const actions=row.querySelector('.actions');
    const missing=incomplete.get(it.id);
    if(missing){
     const note=row.querySelector('small');
     note.textContent=(typeof missing==='string'?missing:'缺少 '+missing+' 个文件')+' · '+(navigator.onLine?'重新下载 '+size(it.total):'联网后可修复');
     note.style.fontWeight='bold';
     if(!navigator.onLine){
      for(const a of row.querySelectorAll('a'))a.removeAttribute('href');
      actions.querySelector('a').remove();
     }
    }
    if((!current||outdated||missing||legacy.has(current))&&supported){
     const get=document.createElement('button');
     get.textContent=missing?'修复离线包':outdated?'更新离线包':current?'重新下载':'下载离线包';get.className='take';get.onclick=()=>save(it,get);get.disabled=!navigator.onLine||inFlight;actions.append(get);
    }
    if(current&&!missing&&!outdated&&!legacy.has(current)){
     const check=document.createElement('button');check.className='verify';
     check.textContent=verified.get(it.id)===current?'已校验 · 复查':'校验内容';
     check.onclick=()=>verify(it,current,check);
     actions.append(check);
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
 const pendingKey=bucket=>url('pocket/pending-'+bucket);
 const BUCKET_RE=/^hzz-pouch-([a-z0-9-]+)-([0-9a-z]+)-([0-9a-z]+)$/;
 const GRACE_MS=15*60*1000;
 const LEASE_TTL_MS=2*60*1000;
 const LEASE_RENEW_MS=30*1000;
 function parseBucket(name){
  if(typeof name!=='string'||name===shell)return null;
  const m=BUCKET_RE.exec(name);
  if(!m)return null;
  const ts=parseInt(m[2],36);
  if(!Number.isFinite(ts)||ts<0)return null;
  return {id:m[1],ts,version:m[3]};
 }
 async function sweepOrphans({packId=null,ignoreGrace=false}={}){
  const names=await caches.keys();
  const readyPrefix=url('pocket/ready-');
  const pendingPrefix=url('pocket/pending-');
  const referenced=new Set();
  const activeLeases=new Set();
  const now=Date.now();
  let meta=null;
  if(names.includes(shell)){
   meta=await caches.open(shell);
   const metaKeys=await meta.keys();
   for(const reqKey of metaKeys){
    const u=reqKey.url;
    if(u.startsWith(readyPrefix)){
     try{
      const resp=await meta.match(reqKey);
      const target=resp?(await resp.text()).trim():'';
      if(target)referenced.add(target);
     }catch{}
    }else if(u.startsWith(pendingPrefix)){
     const leased=u.slice(pendingPrefix.length);
     try{
      const resp=await meta.match(reqKey);
      const exp=resp?Number((await resp.text()).trim()):NaN;
      if(Number.isFinite(exp)&&exp>now)activeLeases.add(leased);
      else await meta.delete(reqKey).catch(()=>{});
     }catch{}
    }
   }
  }
  for(const name of names){
   const parsed=parseBucket(name);
   if(!parsed)continue;
   if(packId&&parsed.id!==packId)continue;
   if(referenced.has(name)||activeLeases.has(name))continue;
   if(!ignoreGrace&&now-parsed.ts<GRACE_MS)continue;
   if(meta){
    let protectedBucket=false;
    try{
     const ref=await meta.match(key(parsed.id));
     if(ref&&(await ref.text()).trim()===name)protectedBucket=true;
    }catch{}
    if(!protectedBucket){
     try{
      const lease=await meta.match(pendingKey(name));
      if(lease){
       const exp=Number((await lease.text()).trim());
       if(Number.isFinite(exp)&&exp>Date.now())protectedBucket=true;
      }
     }catch{}
    }
    if(protectedBucket)continue;
   }
   await caches.delete(name).catch(()=>{});
  }
 }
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
   else{
    const record=await meta.match(key(it.id));
    if(record?.headers.get('X-Pouch-Bad')&&await record.text()===name)
     broken.set(it.id,record.headers.get('X-Pouch-Bad')+' 个文件异常');
   }
  }));
  if(inFlight)return;
  incomplete=broken;
  ready=new Map(packs.map((p,i)=>[p.id,values[i]]).filter(x=>x[1]));
  status();index();
  if(!inFlight)await sweepOrphans().catch(()=>{});
 }
 const legacy=new Set();
 const digestHeader='X-Pouch-SHA256';
 async function notifyWorker(id){
  try{
   const sw=navigator.serviceWorker;
   if(!sw)return;
   const msg={type:'pouch-invalidate',id};
   const send=target=>{
    if(!target)return Promise.resolve();
    if(typeof MessageChannel!=='function'){
     target.postMessage(msg);
     return Promise.resolve();
    }
    return new Promise(resolve=>{
     let done=false,timer=null;
     const ch=new MessageChannel();
     const finish=()=>{
      if(done)return;
      done=true;
      if(timer!=null&&typeof clearTimeout==='function')clearTimeout(timer);
      try{ch.port1.onmessage=null;ch.port1.close?.()}catch{}
      resolve();
     };
     ch.port1.onmessage=finish;
     timer=setTimeout(finish,300);
     try{target.postMessage(msg,[ch.port2])}catch{finish()}
    });
   };
   const tasks=[];
   const ctrl=sw.controller;
   if(ctrl)tasks.push(send(ctrl));
   if(sw.ready){
    tasks.push(new Promise(resolve=>{
     let done=false,timer=null;
     const finish=()=>{
      if(done)return;
      done=true;
      if(timer!=null&&typeof clearTimeout==='function')clearTimeout(timer);
      resolve();
     };
     timer=setTimeout(finish,300);
     Promise.resolve(sw.ready).then(reg=>reg?.active&&reg.active!==ctrl?send(reg.active):null).catch(()=>{}).finally(finish);
    }));
   }
   if(tasks.length)await Promise.all(tasks);
  }catch{}
 }
 const SHA256_K=new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
 ]);
 function sha256HexPure(bytes){
  const len=bytes.length,total=(len+9+63)&~63,buf=new Uint8Array(total);
  buf.set(bytes);buf[len]=0x80;
  const view=new DataView(buf.buffer);
  view.setUint32(total-8,Math.floor(len/0x20000000),false);
  view.setUint32(total-4,(len<<3)>>>0,false);
  let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
  const w=new Int32Array(64);
  for(let off=0;off<total;off+=64){
   for(let i=0;i<16;i++)w[i]=view.getInt32(off+i*4,false);
   for(let i=16;i<64;i++){
    const x=w[i-15],y=w[i-2];
    const s0=((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3);
    const s1=((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10);
    w[i]=(w[i-16]+s0+w[i-7]+s1)|0;
   }
   let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
   for(let i=0;i<64;i++){
    const S1=((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7));
    const ch=(e&f)^(~e&g);
    const t1=(h+S1+ch+SHA256_K[i]+w[i])|0;
    const S0=((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10));
    const maj=(a&b)^(a&c)^(b&c);
    const t2=(S0+maj)|0;
    h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
   }
   h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;
   h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;
  }
  return [h0,h1,h2,h3,h4,h5,h6,h7].map(v=>(v>>>0).toString(16).padStart(8,'0')).join('');
 }
 function hexToBase64(hex){
  let out='';
  for(let i=0;i<hex.length;i+=2)out+=String.fromCharCode(parseInt(hex.slice(i,i+2),16));
  return btoa(out);
 }
 async function sha256Hex(data){
  if(typeof globalThis.HZZ?.sha256Hex==='function')return globalThis.HZZ.sha256Hex(data);
  const raw=ArrayBuffer.isView(data)?new Uint8Array(data.buffer,data.byteOffset,data.byteLength):new Uint8Array(data);
  const subtle=globalThis.crypto?.subtle;
  if(typeof subtle?.digest==='function'){
   try{
    return Array.from(new Uint8Array(await subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
   }catch{}
  }
  return sha256HexPure(raw);
 }
 async function digest(response){
  return hexToBase64(await sha256Hex(await response.arrayBuffer()));
 }
 async function verify(it,name,button){
  if(inFlight)return;
  inFlight=true;
  document.querySelectorAll('article button').forEach(b=>b.disabled=true);
  let message='';
  try{
   const meta=await caches.open(shell),record=await meta.match(key(it.id));
   if(!record||await record.text()!==name)throw Error('changed');
   const saved=record.headers.get(digestHeader)?.split(',');
   if(!saved||saved.length!==it.files.length){
    legacy.add(name);
    message='旧版离线包仍可使用。联网重新下载后即可校验。';
   }else{
    const cache=await caches.open(name);
    let bad=0,pos=0,done=0,scheduled=false;
    const total=it.files.length;
    const paint=()=>{
     scheduled=false;
     button.textContent='校验 '+done+' / '+total;
    };
    const bump=()=>{
     done++;
     if(done===total){
      paint();
     }else if(!scheduled){
      scheduled=true;
      (typeof requestAnimationFrame==='function'?requestAnimationFrame:queueMicrotask)(paint);
     }
    };
    button.textContent='校验 0 / '+total;
    const workers=Array.from({length:Math.min(4,total)},async()=>{
     while(pos<total){
      const i=pos++;
      const response=await cache.match(url(it.files[i]));
      if(!response||await digest(response)!==saved[i])bad++;
      bump();
     }
    });
    await Promise.all(workers);
    if(await copied(meta,it)!==name)throw Error('changed');
    if(bad){
     verified.delete(it.id);
     const headers=new Headers(record.headers);
     headers.set('X-Pouch-Bad',String(bad));
     await meta.put(key(it.id),new Response(name,{headers}));
     await notifyWorker(it.id);
     incomplete.set(it.id,bad+' 个文件异常');
     message=it.name+' 有 '+bad+' 个文件与下载时不一致，请联网修复。';
    }else{
     verified.set(it.id,name);
     message=it.name+' · '+it.files.length+' 个文件与下载时一致。';
    }
   }
  }catch{message='未能完成校验，请刷新后重试。'}
  finally{
   inFlight=false;status();index();speak(message);
   document.querySelector('#app-'+it.id+' .actions button')?.focus({preventScroll:true});
  }
 }
 async function collect(files,where,progress,hashes,cacheMode='reload'){
  let pos=0,n=0,fail=false;
  const jobs=Array.from({length:Math.min(4,files.length)},async()=>{
   while(!fail&&pos<files.length){
    const f=files[pos++],path=url(f);
    try{
     const resp=await fetch(path,{cache:cacheMode,credentials:'omit',redirect:'error'});
     if(!resp.ok||resp.type==='opaque')throw Error('Incomplete');
     if(!f.endsWith('.html')&&resp.headers.get('content-type')?.includes('text/html'))throw Error('Not an asset');
     if(hashes)hashes.set(f,await digest(resp.clone()));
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
  let committed=false,meta=null,leaseKey=null,leaseClosed=false,leasePending=Promise.resolve();
  document.querySelectorAll('article button').forEach(b=>b.disabled=true);
  try{
   button.textContent='准备中…';note.textContent='正在准备离线入口';
   const registration=await navigator.serviceWorker.register('../worker.js',{scope:'../',updateViaCache:'none'});
   await navigator.serviceWorker.ready;
   if(!registration.active)throw Error('worker');
   meta=await caches.open(shell);
   const already=await copied(meta,it);
   const present=await Promise.all(core.map(f=>meta.match(url(f))));
   const missingCore=core.filter((_,i)=>!present[i]);
   const sameVersionRepair=Boolean(already&&already.endsWith('-'+it.version));
   const toRevalidate=sameVersionRepair?[]:(already||ready.size===0?core.filter((_,i)=>present[i]):[]);
   const coreTotal=missingCore.length+toRevalidate.length;
   let coreDone=0;
   if(missingCore.length)await collect(missingCore,meta,()=>{note.textContent='准备入口 '+(++coreDone)+' / '+coreTotal},null,'reload');
   if(toRevalidate.length)await collect(toRevalidate,meta,()=>{note.textContent='准备入口 '+(++coreDone)+' / '+coreTotal},null,'no-cache');
   leaseKey=pendingKey(bucket);
   let lastLease=Date.now();
   await meta.put(leaseKey,new Response(String(lastLease+LEASE_TTL_MS)));
   const renewLease=()=>{
    if(leaseClosed)return;
    const now=Date.now();
    if(now-lastLease<LEASE_RENEW_MS)return;
    lastLease=now;
    const exp=now+LEASE_TTL_MS;
    leasePending=leasePending.then(()=>leaseClosed?null:meta.put(leaseKey,new Response(String(exp)))).catch(()=>{});
   };
   const cache=await caches.open(bucket);
   const hashes=new Map();
   await collect(it.files,cache,(n,max)=>{renewLease();button.textContent=Math.floor(n*100/max)+'%';note.textContent='保存中 '+n+' / '+max},hashes);
   if((await cache.keys()).length!==it.files.length)throw Error('partial');
   const headers=hashes?{[digestHeader]:it.files.map(f=>hashes.get(f)).join(',')}:{};
   await meta.put(key(it.id),new Response(bucket,{headers}));
   await notifyWorker(it.id);
   committed=true;
   if(already&&already!==bucket)await caches.delete(already).catch(()=>{});
   speak(it.name+' 已保存。关掉网络也可以从这里打开。')
  }catch(e){
   if(!committed)await caches.delete(bucket).catch(()=>{});
   speak('下载未完成，请检查连接和可用空间。原有作品记录不受影响。');
   note.textContent=incomplete.has(it.id)?'修复未完成 · 原离线包已保留':'未完成，可重试';button.textContent=original;
  }finally{
   leaseClosed=true;
   await leasePending;
   if(meta&&leaseKey)await meta.delete(leaseKey).catch(()=>{});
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
    await sweepOrphans({packId:it.id,ignoreGrace:true}).catch(()=>{});
    await notifyWorker(it.id);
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

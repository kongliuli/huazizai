const PREFIX='hzz-pouch-';
const base=self.registration.scope;
const addr=s=>new URL(s,base).href;
const indexURL=addr('pocket/index.html');
const common='hzz-pouch-shell-1';
const front=['pocket/index.html','pocket/shelf.js','pocket/works.js','pocket/archive.js','pocket/storage.js','pocket/shelf.css','pocket/collection.js','pocket/icon192.png','pocket/icon512.png','app.webmanifest','icon.svg','support.js','return.js','selection.js'];
const packId=id=>(id==='quiz'||id==='pair')?'tongpin':id;
let commonPromise=null;
const packCache=new Map();
function openCommon(){
 if(!commonPromise){
  commonPromise=caches.open(common).catch(err=>{
   commonPromise=null;
   throw err;
  });
 }
 return commonPromise;
}
function invalidatePack(id){
 if(typeof id==='string'&&id){
  packCache.delete(packId(id));
 }else{
  packCache.clear();
  commonPromise=null;
 }
}
const BUCKET_RE=/^hzz-pouch-([a-z0-9-]+)-([0-9a-z]+)-([0-9a-z]+)$/;
const GRACE_MS=15*60*1000;
function parseBucket(name){
 if(typeof name!=='string'||name===common)return null;
 const m=BUCKET_RE.exec(name);
 if(!m)return null;
 const ts=parseInt(m[2],36);
 if(!Number.isFinite(ts)||ts<0)return null;
 return {id:m[1],ts,version:m[3]};
}
async function sweepOrphans(){
 const names=await caches.keys();
 const readyPrefix=addr('pocket/ready-');
 const pendingPrefix=addr('pocket/pending-');
 const referenced=new Set();
 const activeLeases=new Set();
 const now=Date.now();
 let meta=null;
 if(names.includes(common)){
  meta=await openCommon();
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
  if(!parsed||referenced.has(name)||activeLeases.has(name))continue;
  if(now-parsed.ts<GRACE_MS)continue;
  if(meta){
   let protectedBucket=false;
   try{
    const ref=await meta.match(addr('pocket/ready-'+parsed.id));
    if(ref&&(await ref.text()).trim()===name)protectedBucket=true;
   }catch{}
   if(!protectedBucket){
    try{
     const lease=await meta.match(addr('pocket/pending-'+name));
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
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 try{
  const meta=await openCommon();
  await Promise.allSettled(front.map(async file=>{
   const target=addr(file);
   const resp=await fetch(target,{credentials:'omit'});
   if(!resp.ok||resp.type==='opaque')return;
   const ct=resp.headers?.get('content-type')||'';
   if(!file.endsWith('.html')&&ct.includes('text/html'))return;
   await meta.put(target,resp);
  }));
 }catch{}
 await self.skipWaiting();
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 try{await sweepOrphans()}catch{}
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 const data=event.data;
 if(data&&data.type==='pouch-invalidate'){
  invalidatePack(data.all?null:data.id);
  if(event.ports&&event.ports[0])event.ports[0].postMessage({ok:true});
 }
});
async function getPackEntry(rawId){
 const id=packId(rawId);
 if(packCache.has(id))return packCache.get(id);
 const pending=(async()=>{
  const meta=await openCommon();
  const ref=await meta.match(addr('pocket/ready-'+id));
  if(!ref){
   packCache.delete(id);
   return null;
  }
  const bad=Boolean(ref.headers?.get('X-Pouch-Bad'));
  const key=await ref.text();
  if(!key.startsWith(PREFIX+id+'-')||!await caches.has(key)){
   packCache.delete(id);
   return null;
  }
  const cache=await caches.open(key);
  return {id,key,cache,bad};
 })().catch(err=>{
  packCache.delete(id);
  throw err;
 });
 packCache.set(id,pending);
 return pending;
}
async function matchPackAsset(rawId,target,{onlyHealthy=false}={}){
 const id=packId(rawId);
 const wasCached=packCache.has(id);
 const entry=await getPackEntry(id);
 if(!entry)return null;
 if(onlyHealthy&&entry.bad)return null;
 try{
  const hit=await entry.cache.match(target);
  if(hit)return hit;
 }catch{}
 packCache.delete(id);
 if(wasCached){
  const fresh=await getPackEntry(id);
  if(!fresh||(onlyHealthy&&fresh.bad)||fresh.key===entry.key)return null;
  try{
   const retry=await fresh.cache.match(target);
   if(retry)return retry;
  }catch{}
  packCache.delete(id);
 }
 return null;
}
function appSlugFromPath(path){
 if(!/^apps\/[a-z0-9-]+\//.test(path))return null;
 return path.split('/')[1];
}
async function resolveSharedCaller(req,clientId){
 const client=clientId?await self.clients.get(clientId):null;
 const appsPrefix=addr('apps/');
 let hasCaller=false;
 // Keep shared dependencies on the same installed revision as their caller.
 for(const caller of [client?.url,req.referrer]){
  if(!caller)continue;
  hasCaller=true;
  if(!caller.startsWith(appsPrefix))continue;
  const slug=caller.slice(appsPrefix.length).split('/')[0];
  if(/^[a-z0-9-]+$/.test(slug))return {slug,hasCaller:true};
 }
 return {slug:null,hasCaller};
}
async function matchSharedFromReadyPacks(target,{onlyHealthy=false}={}){
 const meta=await openCommon();
 const readyPrefix=addr('pocket/ready-');
 const keys=await meta.keys();
 for(const reqKey of keys){
  if(!reqKey.url.startsWith(readyPrefix))continue;
  const id=reqKey.url.slice(readyPrefix.length);
  if(!/^[a-z0-9-]+$/.test(id))continue;
  const hit=await matchPackAsset(id,target,{onlyHealthy});
  if(hit)return hit;
 }
 return null;
}
async function cacheFirst(path,req,clientId){
 const slug=appSlugFromPath(path);
 if(slug){
  return matchPackAsset(slug,addr(path.endsWith('/')?path+'index.html':path),{onlyHealthy:true});
 }
 if(path.startsWith('shared/')||path.startsWith('images/')||path.startsWith('games/')){
  const {slug:callerSlug,hasCaller}=await resolveSharedCaller(req,clientId);
  if(callerSlug)return matchPackAsset(callerSlug,addr(path),{onlyHealthy:true});
  if(!hasCaller)return matchSharedFromReadyPacks(addr(path),{onlyHealthy:true});
 }
 return null;
}
async function fallback(path,req,clientId){
 const slug=appSlugFromPath(path);
 if(slug){
  const exact=await matchPackAsset(slug,addr(path.endsWith('/')?path+'index.html':path),{onlyHealthy:true});
  if(exact)return exact;
 }
 // The Pocket shell caches compact thumbnails, while apps keep full exhibit images in their packs.
 if(path.startsWith('shared/')||path.startsWith('images/')||path.startsWith('games/')||path.startsWith('exhibit/')){
  const {slug:callerSlug,hasCaller}=await resolveSharedCaller(req,clientId);
  if(callerSlug){
   const asset=await matchPackAsset(callerSlug,addr(path),{onlyHealthy:true});
   if(asset)return asset;
  }else if(!hasCaller){
   const asset=await matchSharedFromReadyPacks(addr(path),{onlyHealthy:true});
   if(asset)return asset;
  }
 }
 const meta=await openCommon();
 const local=await meta.match(addr(path));
 if(local)return local;
 if(req.mode==='navigate'){
  if(!path||['index.html','pocket/','pocket/index.html'].includes(path)){
   if(!path||path==='index.html')return Response.redirect(addr('pocket/'));
   const page=await meta.match(indexURL);
   if(page)return page;
  }
  return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>化自在 · 离线</title><main style="color:#163e37;font:18px/2 system-ui;max-width:420px;margin:12vh auto;padding:24px"><h1>暂时没有网络</h1><p>这里还没有完整的离线内容。你可以先去打开已经下载的作品。</p><a href="'+addr('pocket/')+'">打开随身作品夹 →</a></main>',{headers:{'Content-Type':'text/html;charset=utf-8'}})
 }
 return Response.error();
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if((req.cache==='reload'&&req.mode!=='navigate')||req.method!=='GET'||!url.href.startsWith(base)||req.headers.has('range'))return;
 const path=url.href.slice(base.length).split(/[?#]/)[0];
 if(!path.startsWith('shared/')&&!path.startsWith('images/')&&!path.startsWith('games/')&&!path.startsWith('exhibit/')&&!path.startsWith('products/')&&!path.startsWith('apps/')&&!path.startsWith('pocket/')&&!front.includes(path)&&!['index.html','return.js','support.js','selection.js'].includes(path)&&req.mode!=='navigate')return;
 event.respondWith((async()=>{
  if(req.cache!=='reload'){
   const cached=await cacheFirst(path,req,event.clientId);
   if(cached)return cached;
  }
  try{
   const response=await fetch(req);
   if(!response.ok&&response.status>=500){
    const backup=await fallback(path,req,event.clientId);
    if(backup.ok)return backup;
   }
   return response;
  }catch{
   return fallback(path,req,event.clientId);
  }
 })());
});

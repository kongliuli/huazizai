const PREFIX='hzz-pouch-';
const base=self.registration.scope;
const addr=s=>new URL(s,base).href;
const indexURL=addr('pocket/index.html');
const common='hzz-pouch-shell-1';
const front=['pocket/index.html','pocket/shelf.js','pocket/works.js','pocket/archive.js','pocket/storage.js','pocket/shelf.css','pocket/collection.js','pocket/icon192.png','pocket/icon512.png','app.webmanifest','icon.svg'];
self.addEventListener('install',ev=>ev.waitUntil(self.skipWaiting()));
self.addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()));
async function readPack(id){
 const meta=await caches.open(common);
 const ref=await meta.match(addr('pocket/ready-'+id));
 if(!ref)return;
 const key=await ref.text();
 if(key.startsWith(PREFIX+id+'-')&&await caches.has(key))return caches.open(key);
}
async function fallback(path,req,clientId){
 const meta=await caches.open(common);
 const index=()=>meta.match(indexURL);
 if(/^apps\/[a-z0-9-]+\//.test(path)){
  const id=path.split('/')[1];
  const cache=await readPack(['quiz','pair'].includes(id)?'tongpin':id);
  if(cache){
   const exact=await cache.match(addr(path.endsWith('/')?path+'index.html':path));
   if(exact)return exact
  }
 }
 if(path.startsWith('shared/')){
  const client=clientId&&await self.clients.get(clientId);
  // Keep shared dependencies on the same installed revision as their caller.
  for(const caller of [client?.url,req.referrer]){
   if(!caller?.startsWith(addr('apps/')))continue;
   const id=caller.slice(addr('apps/').length).split('/')[0];
   if(!/^[a-z0-9-]+$/.test(id))continue;
   const pack=await readPack(id);
   const asset=pack&&await pack.match(addr(path));
   if(asset)return asset;
   break;
  }
 }
 const local=await meta.match(addr(path));
 if(local)return local;
 if(req.mode==='navigate'){
  if(!path||['index.html','pocket/','pocket/index.html'].includes(path)){
   if(!path||path==='index.html')return Response.redirect(addr('pocket/'));
   const page=await index();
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
 if(!path.startsWith('shared/')&&!path.startsWith('exhibit/')&&!path.startsWith('apps/')&&!path.startsWith('pocket/')&&!front.includes(path)&&!['index.html','return.js','support.js','selection.js'].includes(path)&&req.mode!=='navigate')return;
 event.respondWith(fetch(req).then(async response=>{
  if(!response.ok&&response.status>=500){
   const backup=await fallback(path,req,event.clientId);
   if(backup.ok)return backup;
  }
  return response;
 }).catch(()=>fallback(path,req,event.clientId)));
});

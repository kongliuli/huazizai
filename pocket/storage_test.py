from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import sys,json
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
 try:b=p.chromium.launch(channel='msedge')
 except Exception:b=p.chromium.launch()
 c=b.new_context(viewport={'width':375,'height':812})
 t=c.new_page();t.set_default_timeout(6000)
 errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 def shelf():
  t.goto(base+'/pocket/');t.click('#volumes summary')
 shelf()
 kinds=['year','food','book','pet']
 for k in kinds:
  t.click('#app-'+k+' .take');t.wait_for_selector('#app-'+k+' .remove',timeout=20000)
 c.set_offline(True)
 saved={}
 for k in kinds:
  t.goto(base+'/apps/'+k+'/')
  if k=='year':t.locator('textarea:visible').first.fill('往事')
  if k=='food':t.locator('.item-grid button:visible').first.click()
  if k in ('book','pet'):t.fill('#nick','往事')
  t.click('#backup summary')
  with t.expect_download() as d:t.click('#backup-save')
  saved[k]=json.loads(d.value.path().read_bytes())
 shelf();t.click('#usage summary')
 t.locator('#usage-rows').filter(has_text='离线应用 · 4 款').wait_for()
 assert not t.locator('#usage-clean').is_visible()
 assert '残留离线缓存' not in t.inner_text('#usage-rows')
 print(t.inner_text('#usage-rows'))
 assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 # Seed orphaned pack caches + an actively leased bucket and an IndexedDB record to verify targeted cleanup
 t.evaluate("""async()=>{
  const now=Date.now();
  const orphan1='hzz-pouch-shijing-'+(now-1000).toString(36)+'-deadbeef0001';
  const orphan2='hzz-pouch-chat-stories-'+(now-2000).toString(36)+'-deadbeef0002';
  const leased='hzz-pouch-stars-'+(now-3000).toString(36)+'-deadbeef0003';
  const c1=await caches.open(orphan1);await c1.put(new URL('../apps/shijing/a.txt',location.href),new Response('a'.repeat(4096)));
  const c2=await caches.open(orphan2);await c2.put(new URL('../apps/chat-stories/b.txt',location.href),new Response('b'.repeat(2048)));
  const c3=await caches.open(leased);await c3.put(new URL('../apps/stars/c.txt',location.href),new Response('c'.repeat(1024)));
  const meta=await caches.open('hzz-pouch-shell-1');
  await meta.put(new URL('pending-'+leased,location.href),new Response(String(now+120000)));
  await new Promise((resolve,reject)=>{
   const req=indexedDB.open('hzz-storage-test-keep',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('notes');
   req.onsuccess=()=>{const db=req.result;const tx=db.transaction('notes','readwrite');tx.objectStore('notes').put('ok','k1');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=reject};
   req.onerror=reject;
  });
  window.__testBuckets={orphan1,orphan2,leased};
 }""")
 t.click('#usage-refresh')
 t.locator('#usage-rows').filter(has_text='残留离线缓存 · 2 个').wait_for()
 t.locator('#usage-clean').wait_for(state='visible')
 assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 if len(sys.argv)>1:
  t.set_viewport_size({'width':1080,'height':1160})
  t.evaluate("document.querySelector('#usage').scrollIntoView()")
  t.screenshot(path=sys.argv[1])
  t.set_viewport_size({'width':375,'height':812})
 t.click('#usage-clean')
 t.locator('#site-usage').filter(has_text='已清理 2 个残留离线缓存').wait_for()
 t.locator('#usage-clean').wait_for(state='hidden')
 assert '残留离线缓存' not in t.inner_text('#usage-rows')
 state=t.evaluate("""async()=>{
  const keys=await caches.keys();
  const {orphan1,orphan2,leased}=window.__testBuckets;
  const meta=await caches.open('hzz-pouch-shell-1');
  const readyOk=await Promise.all(['year','food','book','pet'].map(async k=>{
   const r=await meta.match(new URL('ready-'+k,location.href));
   const b=r?await r.text():'';
   return Boolean(b&&keys.includes(b));
  }));
  const idbVal=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('hzz-storage-test-keep',1);
   req.onsuccess=()=>{const db=req.result;const tx=db.transaction('notes','readonly');const g=tx.objectStore('notes').get('k1');g.onsuccess=()=>{db.close();resolve(g.result)};g.onerror=reject};
   req.onerror=reject;
  });
  await meta.delete(new URL('pending-'+leased,location.href));
  await caches.delete(leased);
  return {
   hasShell:keys.includes('hzz-pouch-shell-1'),
   hasOrphan1:keys.includes(orphan1),
   hasOrphan2:keys.includes(orphan2),
   hasLeased:keys.includes(leased),
   readyOk:readyOk.every(Boolean),
   idbVal,
   hasLocalStorage:Boolean(localStorage.getItem('year-v1')&&localStorage.getItem('food-v1')),
  };
 }""")
 assert state['hasShell'] and not state['hasOrphan1'] and not state['hasOrphan2'] and state['hasLeased'] and state['readyOk'] and state['idbVal']=='ok' and state['hasLocalStorage'],state
 for i,k in enumerate(kinds):
  card=t.locator('#volume-list article').nth(i)
  with t.expect_download() as d:card.locator('button').click()
  file=d.value.path()
  assert saved[k]==json.loads(file.read_bytes()),k
  t.evaluate("k=>localStorage.removeItem(k+'-v1')",k)
  card.locator('a').last.click()
  t.wait_for_selector('#backup[open]')
  t.set_input_files('#backup-load',file);t.click('#backup-apply')
  t.wait_for_selector('#backup[open]')
  with t.expect_download() as restored:t.click('#backup-save')
  assert saved[k]==json.loads(restored.value.path().read_bytes()),k
  print(k,'restored',flush=True)
  shelf()
 assert not errors,errors
 b.close()
server.shutdown()

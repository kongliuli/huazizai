# Run from repository root. Use only the fresh browser profile created below.
# Drop HTTP cache while preserving Cache Storage, then reopen the shelf offline.
import sys,threading,zipfile
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def test_offline_exports(root=None):
 if not root:
  server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
  threading.Thread(target=server.serve_forever,daemon=True).start()
  root=f'http://127.0.0.1:{server.server_port}/'
 with sync_playwright() as p:
  b=p.chromium.launch(channel='msedge')
  for app in ['film','photocard','itabag']:
   c=b.new_context(viewport={'width':390,'height':820})
   t=c.new_page();t.set_default_timeout(60000)
   t.goto(root+'pocket/?choose='+app)
   row='#app-'+app
   t.click(row+' .take')
   t.wait_for_selector(row+' .remove')
   if app=='film':
    assert t.evaluate("""async()=>{
     const meta=await caches.open('hzz-pouch-shell-1');
     const key=await (await meta.match(new URL('ready-film',location.href))).text();
     return (await caches.open(key)).delete(new URL('../shared/archive.js',location.href));
    }""")
    t.reload()
    repair=t.locator(row+' .take')
    repair.wait_for()
    assert repair.inner_text()=='修复离线包'
    c.set_offline(True)
    t.wait_for_function("document.querySelector('#app-film .take')?.disabled")
    assert not t.locator(row+' a[href]').count()
    c.set_offline(False)
    repair.click()
    t.wait_for_selector(row+' .take',state='detached',timeout=120000)
    assert '已离线保存' in t.inner_text(row+' small')
   if app=='photocard':
    c.set_offline(True)
    t.click(row+' .verify')
    t.wait_for_function("document.querySelector('#app-photocard .verify')?.textContent.includes('已校验')")
    t.evaluate("""async()=>{
     const meta=await caches.open('hzz-pouch-shell-1');
     const key=await (await meta.match(new URL('ready-photocard',location.href))).text();
     await (await caches.open(key)).put(new URL('../shared/archive.js',location.href),new Response('broken'));
    }""")
    t.click(row+' .verify')
    t.wait_for_selector(row+' .take')
    assert '1 个文件异常' in t.inner_text(row+' small')
    t.reload()
    t.wait_for_selector(row+' .take')
    assert t.is_disabled(row+' .take')
    c.set_offline(False)
    t.click(row+' .take')
    t.wait_for_selector(row+' .take',state='detached',timeout=120000)
   if app=='itabag':
    t.evaluate("""async()=>{
     const meta=await caches.open('hzz-pouch-shell-1');
     const url=new URL('ready-itabag',location.href);
     await meta.put(url,new Response(await (await meta.match(url)).text()));
    }""")
    c.set_offline(True)
    t.click(row+' .verify')
    t.wait_for_selector(row+' .take')
    assert t.inner_text(row+' .take')=='重新下载'
    assert t.locator(row+' .actions a[href]').count()==1
   c.new_cdp_session(t).send("Network.clearBrowserCache");t.close();c.set_offline(True);t=c.new_page()
   t.goto(root+'pocket/');t.click(row+' .actions a');t.wait_for_load_state()
   print(app,t.url,flush=True)
   paths=t.eval_on_selector_all('script[src*="/shared/"]','els=>els.map(e=>e.src)')
   assert paths and t.evaluate('''async paths=>(await Promise.all(paths.map(async url=>(await fetch(url)).ok))).every(Boolean)''',paths)
   if app=='itabag':
    assert t.evaluate('!!window.HZZ')
    c.close()
    continue
   assert t.evaluate('!!window.HZZArchive')
   if app=='film':
    t.click('#addPage');button='#toZIP';n=1
   else:
    t.click('#stage-0');t.locator('#stage-1.is-active').wait_for(state='visible');t.click('#sample-set');t.locator('#inspect-card').wait_for(state='visible');t.click('#inspect-card');button='#save-quartet';n=4
   with t.expect_download(timeout=10000) as dl:t.click(button)
   with zipfile.ZipFile(dl.value.path()) as z:
    assert z.testzip()==None and len(z.namelist())==n
    print(z.namelist(),flush=True)
   c.close()

 if 'server' in locals():
  server.shutdown()
  server.server_close()

if __name__=='__main__':
 test_offline_exports(sys.argv[1] if len(sys.argv)>1 else None)

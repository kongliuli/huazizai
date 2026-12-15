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
    t.click('#stage-0');t.click('#sample-set');t.click('#inspect-card');button='#save-quartet';n=4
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

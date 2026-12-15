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
 b=p.chromium.launch(channel='msedge')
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
 print(t.inner_text('#usage-rows'))
 assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 if len(sys.argv)>1:
  t.set_viewport_size({'width':1080,'height':1160})
  t.evaluate("document.querySelector('#volumes').scrollIntoView()")
  t.screenshot(path=sys.argv[1])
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

from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
if len(sys.argv)>1:root=sys.argv[1]
else:
 import threading,http.server
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 root=f'http://127.0.0.1:{server.server_port}/'
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(viewport={'width':320,'height':810})
 t.set_default_timeout(8000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(root+'index.html',timeout=90000)
 t.click('#find-open')
 cases=[('人物小传','book','bio'),('家庭影集','book','gallery'),('家庭年表','book','timeline'),('大字访谈','book','interview'),('美食月报','food','month'),('想再吃','food','again'),('美食手账','food','journal'),('主题收藏册','food','books'),('童年零食','food','books-0'),('地方小吃','food','books-1'),('早市烟火','food','books-2'),('深夜食堂','food','books-3'),('未来信','year','letter'),('电子年刊','year','annual')]
 for term,app,target in cases:
  t.fill('#finder input',term)
  entry='index.html' if root.startswith('file:') else ''
  assert t.locator(f'.find-list a[href="./apps/{app}/{entry}#go-{target}"]').count()==1,term
 t.fill('#finder input','人物小传')
 if out:t.screenshot(path=str(out/'find.png'))
 t.locator('#finder input').press('Enter')
 t.wait_for_selector('#start-guide',timeout=60000)
 t.fill('#author','外婆');t.fill('#note','那年院子里开满了花。');t.click('#put')
 t.click('#start-guide button')
 assert t.is_visible('#bio-fields')
 if out:t.screenshot(path=str(out/'bio.png'))
 for term,app,target in cases:
  if root.startswith('file:'):url=root+'apps/'+app+'/index.html#go-'+target
  else:url=root+'apps/'+app+'/#go-'+target
  t.goto('about:blank')
  t.goto(url,timeout=60000)
  if target=='bio':assert t.is_visible('#bio-fields')
  if target=='gallery':assert t.is_visible('#wall-picks')
  if target=='timeline':assert t.input_value('#edition-order')=='time'
  if target=='interview':assert t.is_visible('#interview-panel')
  if target=='month':
   assert t.is_visible('#meal-guide')
   t.click('#meal-add');t.reload(timeout=60000)
   assert t.is_visible('#meal-report')
  if target=='again':assert t.get_attribute('#meal-stars','aria-pressed')=='true'
  if target=='journal':assert t.is_visible('#meal-dish')
  if target=='books':assert t.is_visible('#book-tabs')
  if target.startswith('books-'):assert term in t.inner_text('#book-tabs [aria-pressed=true]')
  if target=='letter':assert t.is_visible('#letter-editor')
  if target=='annual':
   t.fill('textarea','初夏');t.reload(timeout=60000);assert t.is_visible('#annual-panel')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print(target,'OK',flush=True)
 assert not errors,errors

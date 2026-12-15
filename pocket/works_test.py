from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import sys
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 ctx=b.new_context(viewport={'width':375,'height':812})
 t=ctx.new_page();t.set_default_timeout(6500)
 errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 def shelf():
  t.goto(base+'/pocket/')
  t.click('#works summary')
 t.goto(base+'/apps/photocard/');t.click('#stage-0');t.click('#sample-set')
 t.fill('#series','山风');t.check('#consent-series');t.click('#keep-series')
 t.goto(base+'/apps/itabag/');t.click('#stage-0');t.click('#open-club');t.click('#club-use')
 t.click('#stage-3 .bag-edit button:nth-child(3)');t.fill('#bag-title','春游');t.click('#bag-keep')
 t.goto(base+'/apps/film/');t.click('#neg-store');t.fill('#negative-name','夜市');t.click('#negative-ok')
 t.locator('#reel-count').filter(has_text='1 份').wait_for()
 shelf()
 t.locator('#work-count').filter(has_text='3 / 3').wait_for()
 print(t.inner_text('#work-list'),errors,flush=True)
 for k in ['photocard','itabag','film']:
  t.click('#app-'+k+' .take');t.wait_for_selector('#app-'+k+' .remove',timeout=24000)
 ctx.set_offline(True)
 shelf()
 t.locator('#work-count').filter(has_text='3 / 3').wait_for()
 assert t.locator('#work-list b').all_text_contents()==['夜市','春游','山风']
 t.fill('#works input','山风')
 assert t.locator('#work-list a').count()==1
 t.fill('#works input','');t.select_option('[aria-label=作品类型]','film')
 assert t.locator('#work-list b').all_text_contents()==['夜市']
 t.select_option('[aria-label=作品类型]','')
 assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 if len(sys.argv)>1:
  t.set_viewport_size({'width':1040,'height':760});t.locator('#works').screenshot(path=sys.argv[1])
 for name in ['春游','山风','夜市']:
  t.locator('#work-list a').filter(has_text=name).click()
  if name=='春游':t.click('#bag-confirm');t.wait_for_selector('#stage-3.is-active')
  if name=='山风':t.wait_for_selector('#serial-desk[open]');assert t.input_value('#series')==name
  if name=='夜市':t.locator('#neg-store').filter(has_text='更新草稿').wait_for()
  print(name,'offline ok',errors,flush=True)
  shelf()
 t.click('#archives summary');t.click('#pick-works')
 t.wait_for_selector('#archive-rows label:nth-child(3)')
 with t.expect_download() as d:t.click('#apply-archive')
 backup=d.value.path()
 ctx=b.new_context(viewport={'width':375,'height':812})
 t=ctx.new_page();t.set_default_timeout(6500)
 t.on('pageerror',lambda e:errors.append(str(e)))
 shelf()
 for k in ['photocard','itabag','film']:
  t.click('#app-'+k+' .take');t.wait_for_selector('#app-'+k+' .remove',timeout=24000)
 ctx.set_offline(True)
 t.click('#archives summary')
 def upload(file):
  with t.expect_file_chooser() as chooser:t.click('#open-archive')
  chooser.value.set_files(file)
 upload(backup)
 t.wait_for_selector('#archive-rows label:nth-child(3)')
 t.locator('#archive-rows input').last.uncheck()
 t.click('#apply-archive')
 t.locator('#work-count').filter(has_text='2 / 2').wait_for()
 upload(backup)
 t.locator('#archive-status').filter(has_text='可新增 1 件').wait_for()
 t.click('#apply-archive')
 t.locator('#work-count').filter(has_text='3 / 3').wait_for()
 upload(backup)
 t.locator('#archive-status').filter(has_text='重复 3 件').wait_for()
 import json
 data=json.loads(backup.read_text('utf8'))
 data['body']['items'][0]['work']['name']='修改'
 upload(dict(name='bad.json',mimeType='application/json',buffer=json.dumps(data).encode()))
 t.locator('#archive-status').filter(has_text='损坏').wait_for()
 for name in ['春游','山风','夜市']:
  t.locator('#work-list a').filter(has_text=name).click()
  if name=='春游':t.click('#bag-confirm');t.wait_for_selector('#stage-3.is-active')
  if name=='山风':t.wait_for_selector('#serial-desk[open]');assert t.input_value('#series')==name
  if name=='夜市':t.locator('#neg-store').filter(has_text='更新草稿').wait_for()
  print(name,'migrated offline ok',errors,flush=True)
  shelf()
 t.click('#archives summary')
 t.evaluate("""()=>{
  const key='huazizai:photocard:sets:v1',row=JSON.parse(localStorage.getItem(key))[0]
  row.frames[0].title='不同的题字'
  localStorage.setItem(key,JSON.stringify([row]))
 }""")
 upload(backup)
 t.locator('#archive-status').filter(has_text='可新增 1 件').wait_for()
 t.click('#apply-archive')
 t.locator('#work-count').filter(has_text='4 / 4').wait_for()
 assert t.locator('#work-list b').filter(has_text='山风').count()==2
 t.evaluate("""()=>{
  const key='huazizai:photocard:sets:v1',row=JSON.parse(localStorage.getItem(key))[1]
  localStorage.setItem(key,JSON.stringify(Array.from({length:6},(_,i)=>({...row,id:'old-'+i}))))
  localStorage.removeItem('huazizai:bag:designs:v1')
 }""")
 upload(backup)
 t.locator('#archive-status').filter(has_text='可新增 2 件').wait_for()
 t.click('#apply-archive')
 t.locator('#archive-status').filter(has_text='超过 6 件容量').wait_for()
 assert '痛包新增 1 件' in t.inner_text('#archive-status')
 assert t.evaluate("JSON.parse(localStorage.getItem('huazizai:photocard:sets:v1')).every(w=>w.id.startsWith('old-'))")
 t.evaluate("localStorage.setItem('huazizai:photocard:sets:v1','{')")
 t.click('.work-filter button')
 t.locator('#work-count').filter(has_text='2 / 2').wait_for()
 assert '小卡暂时无法读取' in t.inner_text('#work-count')
 assert t.evaluate("localStorage.getItem('huazizai:photocard:sets:v1')")== '{'
 assert not errors,errors
 b.close()
server.shutdown()

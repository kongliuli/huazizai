from pathlib import Path
import sys,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
url=(out/'吃货图鉴.html' if out else root/'apps/food/index.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':360,'height':800})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(4000)
 p.context.set_offline(True)
 p.goto(url)
 p.locator('#editor section button').first.click()
 code=p.input_value('#myMenu')
 p.click('#food-books summary')
 for i,name in enumerate(['童年零食','地方小吃','早市烟火','深夜食堂']):
  p.locator('#book-tabs button').nth(i).click()
  assert p.is_disabled('#book-share')
  for j in range(16):
   p.locator('#book-grid button').nth(j).click()
   if j in (0,7,15):assert p.evaluate('foodBooks['+str(i)+'].ranks['+str({0:0,7:1,15:2}[j])+']') in p.inner_text('#book-rank')
  p.click('#book-all')
  assert p.locator('#book-grid .on').count()==24
  p.click('#book-share')
  with p.expect_download() as dl:p.click('#save')
  assert dl.value.suggested_filename==name+'收藏册.png'
  assert dl.value.path().read_bytes()[16:24]==bytes.fromhex('00000438000005a0')
  if out and '--sample' in sys.argv:dl.value.save_as(out/(name+'-满册示例.png'))
  p.click('#back')
  assert p.input_value('#myMenu')==code
  assert p.evaluate('document.documentElement.scrollWidth<=360')
 p.reload()
 p.click('#backup summary')
 with p.expect_download() as dl:p.click('#backup-save')
 data=json.loads(dl.value.path().read_bytes())
 assert len(set(data['data']['collection']))==96
 def restore():
  p.set_input_files('#backup-load',{'name':'menu.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
  with p.expect_navigation():p.click('#backup-apply')
  p.click('#backup summary')
  assert p.input_value('#myMenu')==code
 restore()
 p.click('#food-books summary')
 assert p.inner_text('#book-tabs').count('24/24')==4
 assert p.locator('#book-grid .on').count()==24
 del data['data']['collection']
 restore()
 p.click('#food-books summary')
 assert p.inner_text('#book-tabs').count('0/24')==4
 assert p.locator('#book-grid .on').count()==0
 assert not errors,errors
 print('COLLECTIONS PASS')
 b.close()

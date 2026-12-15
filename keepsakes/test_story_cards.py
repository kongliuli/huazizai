from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
out=Path(sys.argv[1])
url=sys.argv[2] if len(sys.argv)>2 else (out/'家庭回忆录.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(8000)
 t.goto(url,timeout=60000)
 story='夏天的傍晚，外公把两把竹椅搬到石榴树下。收音机里唱着戏，风一吹，几朵石榴花就落在他肩上。'
 for who,body in [('外婆',story),('爸爸','不展示的另一篇'),('外婆','春夏秋冬。'*100)]:
  t.fill('#author',who);t.fill('#place','石榴巷');t.fill('#note',body);t.click('#put')
 t.click('#edition')
 t.locator('#edition-list input[type=file]').first.set_input_files(Path('exhibit/book-small.jpg').resolve())
 t.locator('#edition-list img:visible').first.wait_for()
 t.click('#edition-close')
 t.click('#family-cards')
 checks=t.locator('#story-cards input')
 def capture(name):
  t.locator('#story-download:enabled').wait_for()
  with t.expect_download() as dl:t.click('#story-download')
  assert dl.value.path().read_bytes()==base64.b64decode(t.eval_on_selector('#story-cards canvas','c=>c.toDataURL()').split(',')[1])
  dl.value.save_as(out/(name+'.png'))
 assert t.locator('#story-cards input:checked').count()==0
 capture('plain')
 t.select_option('#speaker-filter','0')
 assert t.locator('#speaker-stories button').count()==2
 for i in range(3):checks.nth(i).check()
 capture('with-photo')
 t.click('#story-add')
 t.wait_for_selector('#story-set li')
 checks.first.uncheck()
 t.click('#story-pack')
 assert '设置与套卡不同' in t.inner_text('#pack-state')
 t.click('#story-set li button')
 assert checks.first.is_checked()
 for w in (320,1366):
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('#story-cards','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'story{w}.png'))
 t.locator('#speaker-stories button').last.click()
 assert t.locator('#story-cards input:checked').count()==0
 assert checks.last.is_disabled()
 assert t.eval_on_selector('#story-cards canvas','c=>c.height')>2100
 capture('long')
 import zipfile
 t.click('#story-add')
 t.wait_for_selector('#story-set li:nth-child(2)')
 with t.expect_download() as d:t.click('#story-pack')
 with zipfile.ZipFile(d.value.path()) as z:
  assert z.namelist()==['story-01.png','story-02.png']
  assert z.read('story-01.png')==(out/'with-photo.png').read_bytes()
  assert z.read('story-02.png')==(out/'long.png').read_bytes()
 d.value.save_as(out/'家庭故事卡.zip')
 t.locator('#story-set li button').last.click()
 assert t.locator('#story-set li').count()==1
 t.once('dialog',lambda d:d.dismiss())
 t.select_option('#speaker-filter','1')
 assert t.input_value('#speaker-filter')=='0'
 t.once('dialog',lambda d:d.accept())
 t.select_option('#speaker-filter','1')
 assert t.is_hidden('#story-set')
 assert not errors,errors
 print('STORY CARDS PASS')

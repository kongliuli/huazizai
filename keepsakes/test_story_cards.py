from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
out=Path(sys.argv[1])
url=sys.argv[2] if len(sys.argv)>2 else (out/'家庭回忆录.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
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
 for w in (320,1366):
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('#story-cards','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'story{w}.png'))
 t.locator('#speaker-stories button').last.click()
 assert t.locator('#story-cards input:checked').count()==0
 assert checks.last.is_disabled()
 assert t.eval_on_selector('#story-cards canvas','c=>c.height')>2100
 capture('long')
 print('STORY CARDS PASS')

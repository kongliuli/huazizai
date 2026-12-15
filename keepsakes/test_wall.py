from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,pymupdf
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'家庭回忆录.html').as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(viewport={'width':320,'height':820},offline=url.startswith('file:'))
 t.set_default_timeout(7000)
 t.goto(url,timeout=60000)
 for who,note in [('外婆','晚饭后在院里听收音机。'),('爸爸','和小猫在草地上玩。'),('外婆','一碗汤面，趁热吃。')]:
  t.fill('#author',who);t.fill('#note',note);t.click('#put')
 t.click('#edition')
 t.select_option('#edition-order','speaker')
 t.click('#family-wall summary')
 for i,photo in enumerate(['book','pet','food']):
  t.locator('#edition-list input[type=file]').nth(i).set_input_files(Path(f'exhibit/{photo}-small.jpg').resolve())
  t.locator('#wall-picks button').nth(i+1).wait_for()
  t.locator('#edition-list input[type=text]').nth(i).fill(['堂屋的老物件','陪我长大的小猫','街口的面馆'][i])
  t.locator('#edition-list input[type=text]').nth(i).blur()
 pics=t.locator('#wall-picks img').evaluate_all('els=>els.map(e=>e.src)')
 t.locator('#wall-picks button').nth(2).click()
 t.check('#wall-add')
 assert t.eval_on_selector('#edition-modal','e=>e.scrollWidth<=e.clientWidth')
 t.screenshot(path=str(out/'choose.png'))
 with t.expect_download() as dl:t.click('#edition-save')
 f=out/'家庭影集.html';dl.value.save_as(f)
 t.locator('#edition-list input[type=checkbox]').nth(1).uncheck()
 with t.expect_download() as dl:t.click('#edition-save')
 raw=dl.value.path().read_text('utf8')
 assert pics[2] not in raw and '陪我长大的小猫' not in raw and pics[0] in raw
 t.context.set_offline(True)
 t.goto(f.as_uri())
 assert t.get_attribute('.cover img','src')==pics[2]
 assert t.locator('.gallery img').evaluate_all('els=>els.map(e=>e.src)')==[pics[1],pics[3],pics[2]]
 assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 t.locator('.gallery a').nth(1).click()
 assert t.url.endswith('#story-2') and '汤面' in t.inner_text('#story-2')
 t.locator('#story-2 .return').first.click()
 assert t.url.endswith('#family-photos')
 t.set_viewport_size({'width':1366,'height':840})
 t.locator('.gallery').screenshot(path=str(out/'gallery.png'))
 pdf=t.pdf(path=str(out/'家庭影集.pdf'),prefer_css_page_size=True,print_background=True)
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:
  print(len(doc),doc[1].get_text()[:100])
  assert len(doc)==8
  assert '照片里的故事' in doc[1].get_text()
 print('WALL PASS')

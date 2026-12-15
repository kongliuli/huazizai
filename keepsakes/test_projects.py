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
 t.click('#family-talk')
 t.click('#interview-close')
 t.click('#family-write')
 assert t.eval_on_selector('#note','e=>document.activeElement===e')
 assert t.is_hidden('#family-resume')
 for who,note in [('外婆','晚饭后在院里听收音机。'),('爸爸','和小猫在草地上玩。'),('外婆','一碗汤面，趁热吃。')]:
  t.fill('#author',who);t.fill('#note',note);t.click('#put')
 t.click('#family-make')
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
 t.click('#binding summary')
 t.select_option('#binding-style','album')
 t.fill('#binding-title','外婆的夏天')
 t.fill('#binding-line','留给院子里的孩子们')
 t.locator('#edition-list input[type=checkbox]').first.uncheck()
 t.click('#ed-project summary')
 t.fill('#project-name','全家影集')
 t.click('#project-save')
 assert t.locator('#project-list article').count()==1,t.inner_text('#project-status')
 t.select_option('#edition-order','bio')
 t.fill('#bio-intro','外婆爱听戏。')
 t.fill('#project-name','外婆专辑')
 t.click('#project-save')
 assert t.locator('#project-list article').count()==2
 t.click('#edition-close')
 t.click('#backup summary')
 with t.expect_download() as dl:t.click('#backup-save')
 raw=dl.value.path().read_bytes()
 t.locator('#notes').get_by_text('移除',exact=True).first.click()
 t.click('#edition')
 if not t.is_visible('#project-name'):t.click('#ed-project summary')
 def load(i):
  t.once('dialog',lambda d:d.accept())
  t.locator('#project-list article').nth(i).get_by_text('打开',exact=True).click()
 load(0)
 assert t.input_value('#bio-intro')=='外婆爱听戏。'
 assert t.locator('#edition-list input[type=checkbox]:checked').count()==1
 t.click('#edition-close')
 t.set_input_files('#backup-load',{'name':'project.json','mimeType':'application/json','buffer':raw})
 with t.expect_navigation(timeout=60000):t.click('#backup-apply')
 t.wait_for_selector('#resume-go')
 assert '3 则故事' in t.inner_text('#family-tally')
 assert '3 张照片' in t.inner_text('#family-tally')
 assert t.locator('#resume-pick option').count()==2
 t.click('#family-people');t.click('#stories-back')
 t.select_option('#resume-pick','全家影集')
 for w in [320,360,1366]:
  t.set_viewport_size({'width':w,'height':800})
  t.evaluate('window.scrollTo(0,0)')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert t.locator('#resume-go').bounding_box()['y']<600
  t.screenshot(path=str(out/f'home{w}.png'))
 t.once('dialog',lambda d:d.dismiss())
 t.click('#resume-go')
 assert not t.is_visible('#edition-modal')
 t.once('dialog',lambda d:d.accept())
 t.click('#resume-go')
 assert t.input_value('#binding-title')=='外婆的夏天'
 assert t.input_value('#binding-style')=='album'
 assert t.is_checked('#wall-add')
 for w in (320,1366):
  t.set_viewport_size({'width':w,'height':810})
  t.locator('#ed-project').evaluate('e=>e.scrollIntoView()')
  assert t.eval_on_selector('#edition-modal','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'project{w}.png'))
 with t.expect_download() as dl:t.click('#edition-save')
 html=dl.value.path().read_text('utf8')
 assert pics[1] not in html and pics[2] in html and '外婆爱听戏。' not in html
 f=out/'恢复的家庭影集.html';dl.value.save_as(f)
 t.locator('#edition-list input[type=file]').nth(1).set_input_files(Path('exhibit/year-small.jpg').resolve())
 t.wait_for_function("!document.getElementById('edition-save').disabled && document.querySelector('#wall-picks button').getAttribute('aria-pressed')==='true'")
 load(1)
 assert t.locator('#wall-picks button').first.get_attribute('aria-pressed')=='true'
 t.once('dialog',lambda d:d.accept())
 t.locator('#project-list article').last.get_by_text('覆盖',exact=True).click()
 t.once('dialog',lambda d:d.accept())
 t.locator('#project-list article').first.get_by_text('删除',exact=True).click()
 assert t.locator('#project-list article').count()==1
 t.context.set_offline(True);t.goto(f.as_uri())
 assert t.get_attribute('.cover img','src')==pics[2]
 assert t.locator('article').count()==2
 print('PROJECT PASS')

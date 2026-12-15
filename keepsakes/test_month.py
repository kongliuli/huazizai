from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
root=Path(__file__).resolve().parents[1]
url=sys.argv[1] if len(sys.argv)>1 else (root/'apps/food/index.html').as_uri()
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(7000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url,timeout=60000)
 t.click('#meals summary')
 assert not t.is_visible('#meal-month')
 for i,day in enumerate(['11-30','12-01','12-01','12-04','12-07','12-08','12-12','12-14']):
  t.select_option('#meal-dish',['重庆小面','牛肉锅贴','兰州牛肉面'][i%3])
  t.fill('#meal-date','2026-'+day)
  t.fill('#meal-place','不公开地点')
  if i:t.set_input_files('#meal-file',root/'exhibit/food-small.jpg')
  t.click('#meal-add')
 t.click('#meal-month')
 assert '7 餐 · 3 种菜 · 6 天' in t.inner_text('#report-count')
 def capture(name):
  t.locator('#report-save:enabled').wait_for()
  img=t.eval_on_selector('#meal-report canvas','c=>c.toDataURL()')
  with t.expect_download() as d:t.click('#report-save')
  assert d.value.path().read_bytes()==base64.b64decode(img.split(',')[1])
  if out:d.value.save_as(out/(name+'.png'))
  return img
 default=capture('simple')
 t.check('#report-days')
 assert capture('calendar')!=default
 pics=t.locator('#report-pics button')
 assert pics.count()==7
 for i in range(7):pics.nth(i).click()
 assert t.locator('#report-pics [aria-pressed=true]').count()==6
 assert not t.is_checked('#report-days')
 assert capture('wall')!=default
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('#meal-report','e=>e.scrollWidth<=e.clientWidth')
  if out:t.screenshot(path=str(out/f'ui{w}.png'))
 t.select_option('#report-month','2026-11')
 assert '1 餐 · 1 种菜 · 1 天' in t.inner_text('#report-count')
 assert pics.count()==0
 t.select_option('#report-month','2026-12')
 assert not t.is_checked('#report-days')
 assert capture('simple')==default
 assert not errors,errors
 print('MONTH PASS')

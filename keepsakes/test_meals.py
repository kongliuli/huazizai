from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
url=sys.argv[1] if len(sys.argv)>1 else (root/'apps/food/index.html').as_uri()
with sync_playwright() as pw:
 # Keep this byte-for-byte PNG check on a single raster backend.
 # Accelerated canvas readback can vary by one channel value on Windows.
 b=pw.chromium.launch(channel='msedge',args=['--disable-accelerated-2d-canvas'])
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':820})
 t.set_default_timeout(5000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url,timeout=60000)
 t.locator('#editor section button').first.click()
 code=t.input_value('#myMenu')
 t.click('#quick-month')
 assert '第一餐' in t.inner_text('#meal-guide')
 t.click('#meal-home')
 t.click('#quick-book')
 assert t.is_visible('#book-tabs')
 t.click('#quick-meal')
 t.select_option('#meal-dish','重庆小面')
 t.fill('#meal-date','2026-12-14')
 t.fill('#meal-place','老街口')
 t.fill('#meal-note','第一口就冒了汗，还是想把汤喝完。')
 t.set_input_files('#meal-file',root/'exhibit/food-small.jpg')
 t.click('#meal-add')
 assert '老街口' in t.inner_text('#meal-list'),errors
 assert t.input_value('#myMenu')==code
 t.click('.again')
 assert t.get_attribute('.again','aria-pressed')=='true'
 t.click('#meal-list button:first-child')
 src=t.get_attribute('#meal-photo','src')
 assert src.startswith('data:image/jpeg;base64,')
 t.set_input_files('#meal-file',{'name':'bad.jpg','mimeType':'image/jpeg','buffer':b'bad'})
 t.locator('#meal-msg').filter(has_text='原内容').wait_for()
 assert src==t.get_attribute('#meal-photo','src')
 t.fill('#meal-place','老街口早餐铺')
 t.click('#meal-add')
 t.click('#backup summary')
 with t.expect_download() as dl:t.click('#backup-save')
 raw=dl.value.path().read_bytes()
 assert json.loads(raw)['data']['meals'][0]['photo']==src
 assert json.loads(raw)['data']['meals'][0]['favorite'] is True
 bad=json.loads(raw)
 bad['data']['meals'][0]['photo']='data:image/jpeg;base64,/9j/AAAA'
 t.set_input_files('#backup-load',{'name':'bad.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
 t.locator('#backup-info').filter(has_text='无法读取').wait_for()
 assert t.is_hidden('#backup-apply')
 t.on('dialog',lambda d:d.accept())
 t.locator('#meal-list button').nth(1).click()
 assert t.inner_text('#meal-list')==''
 t.set_input_files('#backup-load',{'name':'menu.json','mimeType':'application/json','buffer':raw})
 with t.expect_navigation():t.click('#backup-apply')
 t.click('#meals summary')
 assert '老街口早餐铺' in t.inner_text('#meal-list')
 assert t.get_attribute('#meal-list img','src')==src
 t.fill('#meal-place','另一家')
 t.click('#meal-add')
 t.click('#quick-again')
 t.click('#quick-month')
 assert t.is_visible('#report-save')
 t.click('#report-close')
 assert t.locator('#meal-list article').count()==1
 t.fill('#meal-search','早餐铺')
 assert '重庆小面' in t.inner_text('#meal-list')
 t.fill('#meal-search','另一家')
 assert not t.locator('#meal-list article').count()
 t.fill('#meal-search','重庆')
 assert t.get_attribute('.again','aria-pressed')=='true'
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':820})
  t.locator('#meal-filters').evaluate('e=>e.scrollIntoView({block:"center"})')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if len(sys.argv)>2:t.screenshot(path=str(Path(sys.argv[2])/f'meals{w}.png'))
 t.get_by_text('制作单餐卡',exact=True).click()
 checks=t.locator('#meal-card input')
 assert checks.count()==4 and not t.locator('#meal-card input:checked').count()
 blank=t.eval_on_selector('#meal-card canvas','c=>c.toDataURL()')
 for i in range(4):checks.nth(i).check()
 t.locator('#meal-png:enabled').wait_for()
 for w in [1366,320]:
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('#meal-card','e=>e.scrollWidth<=e.clientWidth')
  if len(sys.argv)>2:t.screenshot(path=str(Path(sys.argv[2])/f'card{w}.png'))
 import base64
 for mode in ['full','plain']:
  if mode=='plain':
   for i in range(4):checks.nth(i).uncheck()
  preview=t.eval_on_selector('#meal-card canvas','c=>c.toDataURL()')
  assert (preview==blank)==(mode=='plain')
  with t.expect_download() as card:t.click('#meal-png')
  assert card.value.path().read_bytes()==base64.b64decode(preview.split(',')[1])
  if len(sys.argv)>2:card.value.save_as(Path(sys.argv[2])/(mode+'.png'))
 t.click('#meal-close')
 assert t.input_value('#myMenu')==code
 t.click('.again')
 assert not t.locator('#meal-list article').count()
 t.click('#meal-every')
 t.get_by_text('制作单餐卡',exact=True).click()
 assert t.eval_on_selector('#meal-card canvas','c=>c.toDataURL()')==blank
 assert not errors,errors
 print('MEALS PASS')

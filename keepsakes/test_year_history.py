from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True);p=b.new_page();p.set_default_timeout(5000);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 url=sys.argv[1] if len(sys.argv)>1 else Path('apps/year/index.html').resolve().as_uri()
 p.context.set_offline(url.startswith('file:'))
 p.goto(url,timeout=60000)
 for i in range(8):
  p.fill('textarea',f'2026回答{i}' if i else '扎根。我开始记得楼下花店的名字，也有了周末一起散步的朋友。')
  if i<7:p.click('#y-nav button:last-child')
 p.select_option('#yr','2025');p.fill('textarea','出发。带着两个行李箱，我第一次来到这座城市。')
 p.set_input_files('#photo',Path('exhibit/year-small.jpg'))
 p.wait_for_selector('#pics img')
 p.click('#year-history summary')
 assert '2026 年' in p.inner_text('#year-cards') and '2025 年' in p.inner_text('#year-cards')
 p.click('#compare-years')
 assert p.is_hidden('#year-pair canvas')
 p.select_option('#pair-question','2')
 assert p.is_disabled('#pair-save')
 p.select_option('#pair-question','0')
 assert '出发。带着两个行李箱，我第一次来到这座城市。' in p.inner_text('#pair-text')
 assert '扎根。我开始记得楼下花店的名字，也有了周末一起散步的朋友。' in p.inner_text('#pair-text')
 p.click('#pair-save')
 for width in (320,1366):
  p.set_viewport_size({'width':width,'height':840})
  assert p.eval_on_selector('#year-pair','e=>e.scrollWidth<=e.clientWidth')
  if len(sys.argv)>2:p.screenshot(path=str(Path(sys.argv[2])/f'year{width}.png'))
 with p.expect_download() as dl:p.click('#pair-save')
 assert dl.value.path().read_bytes()==base64.b64decode(p.eval_on_selector('#year-pair canvas','c=>c.toDataURL()').split(',')[1])
 if len(sys.argv)>2:dl.value.save_as(Path(sys.argv[2])/'pair.png')
 p.click('#pair-close')
 assert p.input_value('textarea')=='出发。带着两个行李箱，我第一次来到这座城市。' and p.locator('#pics img').count()==1
 p.get_by_text('打开这一年',exact=True).first.click()
 assert p.input_value('textarea')=='扎根。我开始记得楼下花店的名字，也有了周末一起散步的朋友。'
 assert p.locator('#pics img').count()==0
 assert not errs,errs
 print('YEAR HISTORY PASS');b.close()

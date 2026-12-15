from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'kline.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':800})
 t.set_default_timeout(6000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url,timeout=60000)
 t.click('[data-review-start]')
 assert t.is_disabled('[data-gather]')
 a='那年搬家，我最后一次走过熟悉的巷子。'
 z='收拾抽屉时，我找到一张旧车票。'
 t.fill('#step-0',a)
 t.fill('#step-1','私密内容'*55)
 t.click('[data-next-topic]')
 t.fill('#step-0',z)
 t.click('[data-gather]')
 assert t.is_disabled('[data-transfer]')
 t.locator('.memory-gather input').nth(1).uncheck()
 t.locator('.memory-gather li').last.get_by_text('上移').click()
 t.locator('.memory-gather li').nth(1).get_by_text('上移').click()
 t.click('[data-dismiss]')
 t.click('[data-gather]')
 assert t.locator('.memory-gather input:checked').count()==2
 assert t.locator('.memory-gather li p').last.is_hidden()
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':820})
  assert t.eval_on_selector('.memory-gather','e=>e.scrollWidth<=e.clientWidth')
  t.locator('.memory-gather').evaluate('e=>e.scrollTop=0')
  t.screenshot(path=str(out/f'life{w}.png'))
 with t.expect_download() as dl:t.click('[data-text]')
 text=dl.value.path().read_text('utf-8-sig')
 assert text.index(z)<text.index(a) and '私密内容' not in text
 t.once('dialog',lambda d:d.dismiss())
 t.click('[data-transfer]')
 assert t.is_visible('.memory-gather')
 t.once('dialog',lambda d:d.accept())
 t.click('[data-transfer]')
 assert t.input_value('textarea[aria-label=我的经历]')==z+'\n'+a
 assert not errors,errors
 print('GATHER PASS')

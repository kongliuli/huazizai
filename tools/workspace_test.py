from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for src in sys.argv[2:]:
  t=b.new_page();t.set_default_timeout(7500)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('dialog',lambda d:d.accept())
  for i in range(7,19):
   t.goto((src if src.startswith('https') else Path(src).resolve().as_uri())+'#'+str(i),wait_until='domcontentloaded')
   t.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1]",arg=i)
   t.set_viewport_size({'width':1366,'height':880})
   t.locator('.sample-picks button').first.click()
   t.get_by_text('填入这份模板',exact=True).click()
   t.click('#tool form button[type=submit]')
   t.wait_for_selector('.work-output .result:not([role=alert])')
   assert not t.is_visible('.work-hint')
   for w in [320,375,760,959,960,1366]:
    t.set_viewport_size({'width':w,'height':880})
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(i,w)
    if i in (7,14,16) and w in (375,1366):
     t.evaluate('scrollTo(0,0)');t.screenshot(path=str(out/f'{i}-{w}.png'))
   t.set_viewport_size({'width':375,'height':812})
   t.click('.back-edit')
   t.select_option('.sample-bar select','1')
   t.get_by_text('关闭预览',exact=True).click()
   t.get_by_text('恢复填入前的内容').click()
  assert not errors,errors
  print(src,'pass')
 b.close()

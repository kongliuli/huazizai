from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for mode in ['local','memory']:
  url=sys.argv[2] if len(sys.argv)>2 and mode=='local' else (out/('wardrobe.html' if mode=='local' else 'memory.html')).as_uri()
  t=b.new_page(viewport={'width':320 if mode=='local' else 1366,'height':810},offline=url.startswith('file:'))
  t.set_default_timeout(7000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('dialog',lambda d:d.accept())
  t.goto(url,timeout=65000)
  def open_free():
   t.click('[data-fit-enter]');t.click('.free-open');t.click('.look-library summary')
  open_free()
  items=t.locator('.free-items select')
  for i,j in enumerate([1,8,4]):items.nth(i).select_option(str(j))
  target=t.get_attribute('.free-art svg','aria-label')
  t.fill('.look-save input','周一早会')
  t.click('[data-store]')
  assert t.locator('.restore-look').count()==1,t.inner_text('.look-library small')
  t.click('[data-reset]')
  t.get_by_text('对比',exact=True).last.click()
  assert t.locator('.pair-look svg').last.get_attribute('aria-label')==target
  assert t.eval_on_selector('.pair-look','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/(mode+'.png')))
  t.keyboard.press('Escape')
  t.click('.restore-look')
  assert t.get_attribute('.free-art svg','aria-label')==target
  if mode=='memory':assert not t.evaluate("Object.keys(localStorage).some(x=>x.includes('wardrobe:looks'))")
  t.reload(timeout=65000);open_free()
  if mode=='local':
   t.locator('.look-saved').get_by_text('更新',exact=True).click()
   assert t.get_attribute('.restore-look svg','aria-label')==t.get_attribute('.free-art svg','aria-label')
   t.locator('.look-saved').get_by_text('删除',exact=True).click()
  assert t.locator('.restore-look').count()==0
  assert not errors,errors
  print(mode,'PASS',flush=True)
  t.close()

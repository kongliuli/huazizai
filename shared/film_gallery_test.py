from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(reduced_motion='reduce')
 t.set_default_timeout(13000)
 errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 src=sys.argv[1] if len(sys.argv)>1 else Path('products/film/index.html').resolve().as_uri()
 t.goto(src,wait_until='domcontentloaded')
 t.wait_for_selector('.roll-list canvas')
 assert t.locator('.roll-list canvas').count()==32
 for w in [320,375,760,850,851,1366]:
  t.set_viewport_size({'width':w,'height':900})
  t.evaluate("document.querySelector('#rolls').scrollIntoView()")
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  if w in [375,1366]:t.screenshot(path=str(Path(sys.argv[2]) if len(sys.argv)>2 else Path.cwd().parent)+'/rolls-'+str(w)+'.png')
 for i in range(8):
  a=t.locator('.roll-list a').nth(i)
  name=a.locator('strong').inner_text()
  a.click();print(i,t.url,flush=True)
  t.wait_for_selector('#story-library[open]')
  assert name==t.inner_text('#selected-title')
  t.go_back(wait_until='domcontentloaded')
 assert not errors,errors
 print(src,'PASS')
 b.close()

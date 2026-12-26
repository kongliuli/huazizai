from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(reduced_motion='reduce')
 t.set_default_timeout(13000)
 errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 base=sys.argv[1] if len(sys.argv)>1 else Path('index.html').resolve().as_uri()
 def home():
  t.goto(base,wait_until='domcontentloaded')
  t.wait_for_selector('#showroom')
 home()
 for w in [320,375,540,760,761,900,901,1366]:
  t.set_viewport_size({'width':w,'height':870})
  t.evaluate("document.querySelector('#showroom').scrollIntoView()")
  assert t.locator('.theme-shelf a:visible').count()==3,w
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  if w in [375,1366]:
   # Wait for the page's IntersectionObserver to assign every real image URL before decoding.
   t.wait_for_function("""() => {
    const images = [...document.querySelectorAll('#showroom img')];
    return images.length > 0 && images.every(i => i.getAttribute('src') && !i.hasAttribute('data-src'));
   }""")
   t.evaluate("Promise.all([...document.querySelectorAll('#showroom img')].map(i=>{i.loading='eager';return i.decode()}))")
   t.screenshot(path=str(Path(sys.argv[2] if len(sys.argv)>2 else '..')/f'showroom-{w}.png'))
 for i,(k,title,preview) in enumerate([('film','渡口以南','#selected-title'),('photocard','晚风航线','#print-title'),('itabag','行星剧场','#club-name')]):
  t.set_viewport_size({'width':375,'height':812})
  t.locator('.theme-shelf a').nth(i).click()
  t.wait_for_selector('.roll-list a, .theme-list a, #themes a')
  assert t.locator('.roll-list a, #themes a').count()==8
  home();t.click('#classic');t.click('[data-project='+k+'] .sample')
  assert '?' not in t.get_attribute('#artview .play','href')
  t.click('#artview button');t.click('#recent');t.click('[data-project='+k+'] .sample')
  t.click('#artview .play');t.wait_for_selector(preview)
  assert t.inner_text(preview)==title
  home();print(k,'PASS',flush=True)
 assert not errors,errors
 b.close()

from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for src in sys.argv[2:]:
  t=b.new_page();t.set_default_timeout(5000)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  for i in [1,2,3,19,20,29]:
   t.goto((src if src.startswith('https') else Path(src).resolve().as_uri())+'#'+str(i))
   t.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1]",arg=i)
   for w in [320,375,641,959,960,1366]:
    t.set_viewport_size({'width':w,'height':850})
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(i,w)
    a=t.locator('#tool form').bounding_box()
    r=t.locator('#tool>.result').bounding_box()
    assert (r['x']>a['x'] if w>=960 else r['y']>=a['y']+a['height']-1),(i,w)
   t.evaluate('scrollTo(0,0)')
   if i in [1,2,19]:t.screenshot(path=str(out/f'{i}-desktop.png'))
   t.set_viewport_size({'width':375,'height':812})
   t.locator('#tool form input').first.dispatch_event('input')
   assert not t.is_visible('#tool>.result')
   t.locator('#tool form button').first.click()
   t.wait_for_selector('#tool>.result')
   if i==1:t.screenshot(path=str(out/'mobile.png'))
   t.click('.edit-inputs')
   assert t.evaluate("document.activeElement.closest('form')!==null")
  assert not errors,errors
  print('pass',src)
 b.close()

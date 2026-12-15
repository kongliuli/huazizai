from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for src in sys.argv[2:]:
  t=b.new_page(viewport={'width':375,'height':812},offline=not src.startswith('https'))
  t.set_default_timeout(8000);errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(src if src.startswith('https') else Path(src).resolve().as_uri())
  t.click('#neg-store');t.fill('#negative-name','夏日 · 海风');t.click('#negative-ok')
  t.locator('#reel-count').filter(has_text='1 份').wait_for()
  t.click('#reels');t.click('.re-copy');t.fill('#negative-name','海风 · 相册版');t.click('#negative-ok')
  t.locator('#reel-total').filter(has_text='2 / 2').wait_for()
  assert '夏日' in t.inner_text('.is-current')
  t.fill('#reel-query','相册');assert t.locator('#library article').count()==1
  t.select_option('#reel-format','9');assert t.locator('#library article').count()==0
  t.click('#reel-clear');t.select_option('#reel-sort','old')
  assert '夏日' in t.locator('#library strong').first.inner_text()
  for w in [320,375,760,1366]:
   t.set_viewport_size({'width':w,'height':812})
   assert t.evaluate('document.querySelector("#drawer").scrollWidth<=document.querySelector("#drawer").clientWidth')
   if w in [375,1366]:t.screenshot(path=str(Path(sys.argv[1])/f'drawer-{w}.png'))
  t.locator('.re-open').last.click();t.click('#negative-ok')
  t.wait_for_selector('#drawer',state='hidden')
  t.click('#neg-store');t.fill('#negative-name','改后的副本');t.click('#negative-ok')
  t.wait_for_selector('#negative-confirm',state='hidden');t.click('#reels')
  t.locator('#library strong').filter(has_text='改后的副本').wait_for()
  assert '夏日' in t.inner_text('#library')
  t.click('.is-current .re-remove');t.click('#negative-ok')
  t.locator('#reel-total').filter(has_text='1 / 1').wait_for()
  assert '夏日' in t.inner_text('#library')
  assert not errors,errors
  print(src,'PASS')
  t.close()
 b.close()

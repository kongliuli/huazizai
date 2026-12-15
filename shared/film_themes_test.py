from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel="msedge")
 for src in sys.argv[2:]:
  t=b.new_page(offline=not src.startswith('https'),viewport={'width':375,'height':812})
  t.set_default_timeout(10000)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(src if src.startswith('https') else Path(src).resolve().as_uri())
  t.click('#pick-story')
  assert t.locator('[data-volume]').count()==8
  for i in range(8):
   t.click(f'[data-volume="{i}"]')
   assert t.locator('#trail canvas').count()==4
   assert t.locator('#end-opts button').count()==3
  for i,name in [(6,'等你开饭'),(7,'猫的星期天')]:
   t.click(f'[data-volume="{i}"]')
   assert t.inner_text('#selected-title')==name
   for w in [320,375,760,1366]:
    t.set_viewport_size({'width':w,'height':812})
    assert t.evaluate('document.querySelector("#story-library").scrollWidth<=document.querySelector("#story-library").clientWidth')
    if w==375:t.screenshot(path=str(out/f'{i}-theme.png'))
   t.locator('#end-opts button').nth(1).click()
   t.click('#use-samples')
   if i==7:t.click('#negative-ok')
   assert t.inner_text('#selected-story')==name
   t.click('#save')
   with t.expect_download() as d:t.click('#download')
   path=out/(name+'.png');d.value.save_as(path)
   assert Image.open(path).size==(1200,1600)
   t.click('#closeResult')
   t.click('#neg-store');t.fill('#negative-name',name);t.click('#negative-ok')
   t.wait_for_selector('#negative-confirm',state='hidden')
   if i==6:t.click('#pick-story')
  t.click('#reels');t.locator('.re-open').last.click();t.click('#negative-ok')
  t.wait_for_selector('#drawer',state='hidden')
  assert t.inner_text('#selected-story')=='等你开饭'
  assert not errors,errors
  print(src,'PASS')
 b.close()

from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,io
from PIL import Image
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for src in sys.argv[2:]:
  t=b.new_page(viewport={'width':375,'height':812})
  t.set_default_timeout(8500)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(src if src.startswith('https') else Path(src).resolve().as_uri())
  t.wait_for_selector('#contact-sheet button')
  for w in [320,375,760,761,960,1366]:
   t.set_viewport_size({'width':w,'height':812})
   for n in [6,9,4]:
    t.get_by_role('button',name=f'{n} 张',exact=True).click()
    assert t.locator('#contact-sheet button').count()==n
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(n,w)
   t.evaluate('scrollTo(0,0)')
   if w in [375,1366]:t.screenshot(path=str(Path(sys.argv[1])/f'{w}.png'))
  def file(color):
   buf=io.BytesIO();Image.new('RGB',(340,420),color).save(buf,'PNG')
   return dict(name=color+'.png',mimeType='image/png',buffer=buf.getvalue())
  t.set_input_files('#batch',[file('red'),file('blue'),file('yellow')])
  t.wait_for_selector('.vacant')
  with t.expect_file_chooser() as chooser:t.click('.vacant')
  chooser.value.set_files(file('green'));t.wait_for_selector('.vacant',state='detached')
  def red(i):return t.locator('#contact-sheet canvas').nth(i).evaluate('e=>e.getContext("2d").getImageData(80,80,1,1).data[0]')
  assert red(0)>240
  t.locator('#contact-sheet button').first.click();t.click('#next');t.click('#done')
  assert red(1)>240 and red(0)<10
  t.set_input_files('#batch',file('yellow'));assert red(1)>240
  t.click('#save')
  with t.expect_download() as dl:t.click('#download')
  assert Image.open(dl.value.path()).size==(1200,1600)
  assert not errors,errors
  print(src,'PASS')
 b.close()

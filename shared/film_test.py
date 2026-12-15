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
  def edit():t.locator('#contact-sheet button').first.click()
  def pixels():return t.locator('#crop').evaluate('e=>e.toDataURL()')
  edit()
  original=pixels()
  t.click('#grid-toggle')
  assert pixels()==original
  t.fill('#zoom','2.25')
  assert t.inner_text('#zoom-val')=='2.25×'
  t.press('#crop','ArrowRight')
  t.click('#crop-undo');t.click('#crop-undo')
  assert t.input_value('#zoom')=='1'
  t.click('#crop-redo');assert t.input_value('#zoom')=='2.25'
  t.click('#reset-crop')
  assert t.is_disabled('#crop-redo')
  t.click('#next');t.click('#crop-undo')
  assert '第 1 张' in t.inner_text('#frameTitle')
  t.click('#crop-redo');t.click('#done')
  assert red(1)>240 and red(0)<10
  t.set_input_files('#batch',file('yellow'));assert red(1)>240
  edit()
  assert t.is_disabled('#crop-undo')
  blue=pixels()
  t.set_input_files('#single',file('red'))
  t.wait_for_selector('#crop-undo:enabled')
  assert pixels()!=blue
  t.click('#crop-undo');assert pixels()==blue
  t.click('#crop-redo');t.click('#cancel')
  assert red(0)<10
  edit()
  for w in [320,375,760,960,1366]:
   t.set_viewport_size({'width':w,'height':812})
   assert t.evaluate('document.querySelector("#edit").scrollWidth<=document.querySelector("#edit").clientWidth')
   if w in [375,1366]:t.screenshot(path=str(Path(sys.argv[1])/f'crop-{w}.png'))
  t.click('#done')
  t.click('#save')
  with t.expect_download() as dl:t.click('#download')
  assert Image.open(dl.value.path()).size==(1200,1600)
  saved=dl.value.path().read_bytes()
  t.click('#closeResult');edit();t.click('#grid-toggle');t.click('#done');t.click('#save')
  with t.expect_download() as dl:t.click('#download')
  assert saved==dl.value.path().read_bytes()
  assert not errors,errors
  print(src,'PASS')
 b.close()

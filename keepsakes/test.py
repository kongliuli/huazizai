from playwright.sync_api import sync_playwright
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
portable=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
root=Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp, sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 p=b.new_page(viewport={'width':390,'height':844});p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 if portable:
  p.context.set_offline(True)
  p.on('request',lambda request:errors.append(request.url[:100]) if request.resource_type!='document' and not request.url.startswith(('data:','blob:')) else None)
 else:
  p.goto((root/'index.html').as_uri())
  assert p.locator('#keepsakes .ks-card').count()==4
  p.goto((root/'keepsakes'/'index.html').as_uri())
  assert p.locator('.card').count()==4
 for slug in ['food','year','pet','book']:
  f=root/'apps'/slug/'index.html'
  if portable:
   name={'food':'吃货图鉴','year':'年度总结','pet':'毛孩子成就','book':'家庭回忆录'}[slug]
   f=portable/(name+'.html')
  p.goto(f.resolve().as_uri());print(f)
  assert p.evaluate('document.documentElement.scrollWidth<=390')
  if p.locator('#yr').count():
   p.fill('textarea','今年')
   p.select_option('#yr','2025');assert not p.input_value('textarea')
   p.fill('textarea','去年');p.reload();assert p.input_value('textarea')=='去年'
   p.select_option('#yr','2026');p.locator('#steps button').first.click();assert p.input_value('textarea')=='今年'
   for i in range(8):
    p.fill('textarea','我的故事'+str(i))
    if i<7:p.locator('#y-nav button').last.click()
  else:
   for t in p.locator('nav button').all():
    t.click();p.click('#tools button')
   if p.locator('#find').count():assert '100 / 100' in p.inner_text('#count')
   if slug=='food':
    p.click('summary');p.fill('#peer','20-20-20-20-20');assert p.inner_text('#match').count('一样多')==5
    p.fill('#peer','21-20-20-20-20');assert '请输入' in p.inner_text('#match')
   if slug=='pet':
    p.fill('#date',p.get_attribute('#date','max'));assert '第 1 天' in p.inner_text('#days')
   if p.locator('#note').count():
    assert '00年代' in p.inner_text('#cue')
    p.fill('#note','故事');p.click('#put')
    p.locator('#more details summary').click()
    with p.expect_download() as dl:p.click('#send')
    dl.value.save_as(str(Path(tmp)/'test.json'));p.on('dialog',lambda d:d.accept());p.set_input_files('#read',str(Path(tmp)/'test.json'));p.get_by_text('合并完成，已自动去除重复项。',exact=True).wait_for();assert p.locator('#notes p span').all_text_contents()==['家人说：故事']
  if p.locator('#photo').count():
   p.screenshot(path=str(Path(tmp)/'photo.png'));p.set_input_files('#photo',str(Path(tmp)/'photo.png'));p.wait_for_selector('#pics img')
  p.wait_for_function("coverImg && coverImg.naturalWidth > 0")
  p.click('#make');p.wait_for_selector('dialog[open]')
  with p.expect_download() as dl:p.click('#save')
  assert dl.value.path().read_bytes()[16:24]==bytes.fromhex('00000438000005a0')
  assert p.evaluate("""async () => {
   const img=document.querySelector('dialog img')
   await img.decode()
   const g=document.createElement('canvas').getContext('2d')
   g.drawImage(img,100,110,300,380,0,0,100,100)
   return new Set(new Uint32Array(g.getImageData(0,0,100,100).data.buffer)).size > 100
  }"""), 'poster cover missing'
  assert not errors,errors
  p.reload();assert p.is_enabled('#make')
  p.set_viewport_size({'width':1250,'height':850});p.screenshot(path=str(Path(tmp)/(slug+'.png')));p.set_viewport_size({'width':390,'height':844})
 assert not errors,errors
 b.close()

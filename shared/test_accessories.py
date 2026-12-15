from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'wardrobe.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(7500)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url,timeout=70000)
 t.evaluate("""()=>{localStorage.setItem('hzz:wardrobe:looks:v1',JSON.stringify([{id:'v1',time:1,name:'旧款',parts:[1,2,3]}]))}""")
 t.evaluate("()=>localStorage.setItem('hzz:wardrobe:week:v1',JSON.stringify([{id:'w1',time:1,days:Array(7).fill([0,1,2])}]))")
 t.click('[data-closet-route=week]')
 assert '3 件' in t.inner_text('.week-total')
 assert t.locator('.capsule-week .extras-fields select').first.input_value()=='0'
 t.click('[data-exit]')
 t.wait_for_selector('.free-studio',state='detached')
 t.evaluate("()=>localStorage.removeItem('hzz:wardrobe:week:v1')")
 t.click('[data-closet-route=free]')
 extra=t.locator('.free-studio .extras-fields select')
 for i in range(1,5):
  for j in range(2):extra.nth(j).select_option(str(i))
  assert len(t.get_attribute('.free-art svg','aria-label').split('、'))==5
  t.click('.free-studio [data-print]')
  with t.expect_download() as dl:t.click('.edition-preview a')
  assert dl.value.path().read_bytes()==base64.b64decode(t.get_attribute('.edition-preview img','src').split(',')[1])
  dl.value.save_as(out/f'set{i}.png')
  t.click('.edition-preview button')
  t.screenshot(path=str(out/f'edit{i}.png'))
  t.set_viewport_size({'width':1366,'height':810})
 t.click('.look-library summary')
 t.fill('.look-save input','鞋和项链')
 t.click('[data-store]')
 t.locator('.restore-look').last.click()
 assert extra.nth(0).input_value()=='0'
 t.click('.look-library summary')
 t.locator('.restore-look').first.click()
 assert extra.nth(1).input_value()=='4'
 t.click('.free-studio .week-open')
 assert '9 件' in t.inner_text('.week-total')
 t.select_option('.capsule-week .extras-fields select:first-child','1')
 t.click('[data-keep]')
 t.click('[data-sheet]')
 with t.expect_download() as dl:t.click('.edition-preview a')
 dl.value.save_as(out/'week-extra.png')
 t.reload(timeout=70000)
 t.click('[data-closet-route=week]')
 assert '奶白运动鞋' in t.get_attribute('.week-art svg','aria-label')
 assert not errors,errors
 print('EXTRAS PASS')

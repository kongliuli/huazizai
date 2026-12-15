from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':360,'height':800})
 p.context.set_offline(True)
 p.set_default_timeout(4000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((out/'吃货图鉴.html' if out else root/'apps/food/index.html').resolve().as_uri())
 p.click('#medals summary')
 def count(n):expect(p.locator('#medal-count')).to_have_text(f'{n} / 11')
 count(0)
 assert p.is_disabled('#medal-save')
 for i in range(9):p.locator('#editor section button').nth(i).click()
 count(0)
 p.locator('#editor section button').nth(9).click()
 count(1)
 def export(n):
  p.click('#medal-save')
  with p.expect_download() as dl:p.click('#save')
  assert dl.value.path().read_bytes()[16:24]==bytes.fromhex('00000438000005a0')
  if out and n==11:dl.value.save_as(out/'风味勋章-满册示例.png')
  p.click('#back')
 export(1)
 for t in p.locator('#editor nav button').all():
  t.click();p.locator('#tools button').first.click()
 count(7)
 p.click('#food-books summary')
 p.click('#book-all')
 count(8)
 for i in (1,2):
  p.locator('#book-tabs button').nth(i).click()
  p.click('#book-all')
  count(8+i)
 p.locator('#book-tabs button').last.click()
 p.click('#book-all')
 count(11)
 export(11)
 p.reload()
 p.click('#medals summary')
 count(11)
 assert p.evaluate('document.documentElement.scrollWidth<=360')
 p.locator('#editor section button').first.click()
 count(10)
 assert not errors,errors
 print('MEDALS PASS')
 b.close()

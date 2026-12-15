from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
out=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for mode in ['local','memory']:
  url=sys.argv[2] if len(sys.argv)>2 and mode=='local' else (out/('wardrobe.html' if mode=='local' else 'memory.html')).as_uri()
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':320 if mode=='local' else 1366,'height':810})
  t.set_default_timeout(8000);errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('dialog',lambda d:d.accept())
  t.goto(url,timeout=70000)
  def wardrobe():
   t.click('[data-fit-enter]');t.click('.free-open')
  wardrobe()
  t.click('.look-library summary')
  t.fill('.look-save input','私人周三')
  t.click('[data-store]')
  t.locator('.free-items select').first.select_option('3')
  t.click('.free-studio .week-open')
  days=t.locator('.week-days button')
  assert '7 件单品 · 7 套搭配' in t.inner_text('.week-total')
  assert len(set(days.all_text_contents()))==7
  for i in range(7):
   days.nth(i).click()
   assert t.get_attribute('.week-art svg','aria-label')=='、'.join(t.locator('.week-fields option:checked').all_text_contents())
  days.nth(2).click()
  t.select_option('.capsule-week .mix-inner>select','0')
  t.locator('.week-fields select').nth(1).select_option('11')
  assert '香草长裙' in t.get_attribute('.week-art svg','aria-label')
  expected=t.inner_text('.week-total')
  assert sum(int(x) for x in __import__('re').findall(r'× (\d+)',t.locator('.week-count').text_content()))==21
  t.click('[data-keep]')
  assert t.eval_on_selector('.capsule-week','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/(mode+'-week.png')))
  t.click('[data-sheet]')
  with t.expect_download() as dl:t.click('.edition-preview a')
  assert dl.value.path().read_bytes()==base64.b64decode(t.get_attribute('.edition-preview img','src').split(',')[1])
  dl.value.save_as(out/'week.png')
  t.reload(timeout=70000);wardrobe();t.click('.free-studio .week-open')
  days.nth(2).click()
  assert ('香草长裙' in t.get_attribute('.week-art svg','aria-label'))==(mode=='local')
  if mode=='local':assert expected==t.inner_text('.week-total')
  else:assert not t.evaluate("Object.keys(localStorage).some(k=>k.includes('wardrobe:week'))")
  assert not errors,errors
  print(mode,'PASS',flush=True);t.close()

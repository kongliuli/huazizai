from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for f in sys.argv[2:]:
  t=b.new_page(viewport={'width':375,'height':812})
  t.set_default_timeout(5500)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(f if f.startswith('https') else Path(f).resolve().as_uri())
  for w in [320,375,640,760,761,960,1366]:
   t.set_viewport_size({'width':w,'height':812})
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  def tab(s):t.locator('[data-label="'+s+'"]').click()
  t.set_viewport_size({'width':375,'height':812})
  t.click('[data-id="26"]')
  tab('收藏');assert t.locator('.item').count()==1
  t.click('.item a');t.click('#back')
  t.wait_for_selector('#catalog .item')
  assert t.evaluate("document.activeElement.getAttribute('href')")== '#26'
  t.click('[data-id="26"]')
  assert t.locator('.empty').is_visible()
  tab('全部')
  assert t.inner_text('.personal a').startswith('上次使用 · 报名照')
  t.click('.personal a');t.click('#back')
  t.wait_for_selector('.personal a:focus')
  assert t.evaluate('scrollY')==0
  tab('运动与出行');t.click('[href="#22"]');t.click('#back')
  t.wait_for_selector('#catalog .item')
  assert t.locator('.item').count()==4
  tab('最近');assert t.locator('.item b').all_inner_texts()==['球局计分板','报名照体积达标']
  for scope in ['最近','收藏','运动与出行']:
   tab(scope);t.fill('#query','装修 报价')
   assert t.locator('.item').count()==0
   t.click('.search-scope button')
   assert t.input_value('#query')=='装修 报价' and t.locator('.item a:focus').get_attribute('href')=='#9'
   t.click('#resetFilter')
  t.fill('#query','无匹配测试XYZ')
  assert t.locator('.empty').is_visible() and not t.locator('.search-scope').count()
  t.click('#resetFilter')
  tab('全部')
  for w in [375,1366]:
   t.set_viewport_size({'width':w,'height':812})
   t.evaluate('scrollTo(0,0)');t.wait_for_timeout(400)
   t.screenshot(path=str(out/f'tools-{w}.png'))
  assert not errors,errors
  print(f,'pass')
 b.close()

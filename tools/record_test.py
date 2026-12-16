from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for src in sys.argv[2:]:
  t=b.new_page(viewport={'width':375,'height':812})
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.set_default_timeout(7000)
  for i in (21,23,24):
   t.goto((src if src.startswith('https') else Path(src).resolve().as_uri())+'#'+str(i),wait_until='domcontentloaded')
   t.wait_for_selector('.record-desk')
   def fill(k,v):t.fill('#tool form [name='+k+']',v)
   def submit():t.locator('#tool form button').first.click()
   t.get_by_text('填写第一条',exact=True).click()
   assert t.evaluate('document.activeElement.name')=='name'
   for n in range(2):
    fill('name',{21:['A01 · 书籍','B07 · 餐具'],23:['厨房纸','咖啡豆'],24:['蒸南瓜','胡萝卜']}[i][n])
    if i==21:
     fill('room',['书房','厨房'][n]);fill('list',['画册、工具书','瓷碗、马克杯、茶壶'][n]);fill('private','PRIVATE')
    if i==23:fill('stock',str(n));fill('weekly','2')
    if i==24:fill('method','蒸熟后切块')
    submit()
    if n==0:
     assert t.locator('.record-feedback button').evaluate('b=>b.getBoundingClientRect().bottom<=innerHeight+1')
    t.get_by_text('＋ 继续添加',exact=True).click()
    assert t.evaluate('document.activeElement.name')=='name' and not t.input_value('[name=name]')
   t.fill('.record-search input','不存在的物品')
   assert '没有匹配项' in t.inner_text('.record-empty')
   t.click('.record-search button')
   assert 'PRIVATE' not in t.inner_text('#tool .result')
   for w in [320,375,760,959,960,1366]:
    t.set_viewport_size({'width':w,'height':812})
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(i,w)
    if w in [375,1366]:
     t.evaluate('scrollTo(0,0)')
     t.screenshot(path=str(out/f'{i}-{w}.png'),full_page=True)
   name=t.locator('[data-entry="0"] h3').inner_text()
   fill('name','待填草稿');t.fill('.record-search input',name);t.click('[data-op="edit:0"]')
   fill('name','更新内容');submit()
   assert t.input_value('#tool form [name=name]')=='待填草稿'
   assert '不显示' in t.inner_text('.record-feedback')
   t.click('.record-search button')
   assert t.locator('[data-entry]').count()==2
  assert not errors,errors
  print(src,'passed')
 b.close()

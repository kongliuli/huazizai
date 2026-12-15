from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for k in ['tongpin','quiz','pair','kline','starwhisper']:
  t=b.new_page(offline=True,viewport={'width':375,'height':812})
  errors=[];t.set_default_timeout(5500)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('console',lambda e:errors.append(e.text[:130]) if e.type=='error' else None)
  t.on('request',lambda r:errors.append(r.url[:120]) if r.url.startswith('http') else None)
  t.on('requestfailed',lambda r:errors.append(r.url[:120]))
  t.goto((root/(k+'.html')).as_uri())
  if k=='tongpin':
   assert t.locator('.more-games a').count()==2
   t.get_by_text('一个人？看看示例结果').click()
   t.locator('[data-do=share]').click()
  if k=='quiz':
   t.get_by_text('先试猜 5 题',exact=True).click()
   for i in range(5):
    t.locator('[data-do=pick]').first.click();t.click('[data-do=next]')
   assert t.locator('[data-do=pick]').count()==0
  if k=='pair':
   t.get_by_text('一起揭晓',exact=True).first.click()
   t.get_by_text('周末放映',exact=True).first.click()
  if k=='kline':
   t.get_by_text('只看经历',exact=True).first.click()
   t.get_by_text('补记经历',exact=True).first.click()
  if k=='starwhisper':
   assert t.evaluate("async()=>{const all=Object.values(deliveryCards);await Promise.all(all.map(src=>{const i=new Image();i.src=src;return i.decode()}));return all.length}")==78
   t.get_by_text('创作卡点',exact=True).first.click();t.click('#enter-spread-btn')
   t.locator('#step-draw button:visible').first.press('Enter');t.click('#start-reading-btn');t.locator('#star-active-art:visible').wait_for(timeout=12000);assert t.locator('#star-active-art').evaluate('async img=>{await img.decode(); return img.naturalWidth>0}')

  print(k,'ok',flush=True)
  assert not errors
  t.close()
 b.close()

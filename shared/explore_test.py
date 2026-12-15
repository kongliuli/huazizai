from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(sys.argv[1])
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for k in ['wardrobe','stars','shijing']:
  t=b.new_page(offline=True,viewport={'width':375,'height':812})
  errors=[];t.set_default_timeout(5000)
  t.on("pageerror",lambda e:errors.append(str(e)))
  t.on("request",lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
  t.on("requestfailed",lambda r:errors.append(r.url[:100]))
  t.on("console",lambda e:errors.append(e.text[:130]) if e.type=='error' else None)
  t.goto((root/(k+'.html')).resolve().as_uri())
  assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
  def click(s):t.get_by_text(s,exact=True).first.click()
  if k=='wardrobe':
   click('设置天气')
   assert t.get_by_text('可选 · 查询城市天气').count()==0
   t.fill('[aria-label=气温]','23');click('保存天气')
   assert '23°' in t.inner_text('body')
  if k=='stars':
   click('翻开一张');click('再翻一张')
   click('再翻一张');t.get_by_text('读牌 3/3',exact=True).first.wait_for()
   assert t.evaluate("async()=>{let a=[...new Set(document.documentElement.innerHTML.match(/data:image\\/webp;base64,[A-Za-z0-9+/=]+/g))];for(const src of a){let img=new Image;img.src=src;await img.decode()}return a.length}")==80
  if k=='shijing':
   assert t.evaluate("async()=>{const m=window.__MIRROR_PACKAGE__;for(const src of Object.values(m.portraitMap)){let img=new Image;img.src=src;await img.decode()}return [Object.keys(m.table).length,Object.keys(m.portraitMap).length]}")==[10,120]
   t.get_by_text('开始测试',exact=True).last.click()
   for i in range(1,13):t.locator(f'label:has([name=q{i}])').first.click()
   click('揭晓历史镜像');t.get_by_text('保存结果海报',exact=False).first.wait_for(timeout=15000);assert not t.locator('a[href^=http]').count()
  print(k,errors[:3],flush=True);assert not errors
  t.close()
 b.close()

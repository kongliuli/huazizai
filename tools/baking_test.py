from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,url in [(320,Path('tools/化自在工具箱.html').resolve().as_uri()),(1366,sys.argv[2] if len(sys.argv)>2 else Path('tools/index.html').resolve().as_uri())]:
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':w,'height':810})
  t.goto(url+'#3',timeout=65000)
  t.set_default_timeout(7000)
  def run(**kw):
   for k,v in kw.items():t.fill('[name='+k+']',str(v))
   t.click('#tool form button')
   return t.inner_text('#tool')
  assert '24 件需做 3 炉' in run(loss=0)
  r=run(loss=1,items='面粉，1kg，12，250g，300g\n黄油，200g，18，100g\n牛奶，1L，10，100ml，500ml',actual=8)
  for expected in ['24 件需做 4 炉','每炉可交付 7 件','整单损耗 4 件','预计多出 4 件','整炉成本 ¥34.00','整单成本 ¥136.00','预计结余 ¥56.00','采购预算 ¥48.00','每件保本 ¥5.67','目标售价 ¥9.45','预计剩余 100ml']:assert expected in r,expected
  t.locator('#tool .result section').evaluate('e=>e.scrollIntoView()')
  t.screenshot(path=str(out/f'bake{w}.png'))
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  with t.expect_download() as dl:t.get_by_text('保存备料图',exact=True).click()
  dl.value.save_as(out/'备料单.png')
  assert '21 件需做 3 炉' in run(order=21)
  assert '22 件需做 4 炉' in run(order=22)
  assert '损耗应少于' in run(loss=8)
  assert '下一单备料清单' not in run(order=0)
  print(w,'BAKE PASS')

from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,url in [(320,Path('tools/化自在工具箱.html').resolve().as_uri()),(1366,sys.argv[2] if len(sys.argv)>2 else Path('tools/index.html').resolve().as_uri())]:
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':w,'height':810})
  t.set_default_timeout(7000)
  t.goto(url+'#1',timeout=60000)
  read=lambda:t.inner_text('#tool .result')
  assert '保本量 26 份' in read() and '380.00' in read()
  t.select_option('[name=basis]','batch')
  def run(**kw):
   for k,v in kw.items():t.fill('[name='+k+']',str(v))
   t.click('#tool form button')
   return read()
  r=run(profit=300)
  assert all(v in r for v in ['保本量 57 份','结余 ¥280.00','82 份','剩余成本 ¥100.00','最低售价 ¥12.25','售罄后结余 ¥520.00']),r
  t.locator('#tool .result').evaluate('e=>e.scrollIntoView()')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.screenshot(path=str(out/f'stall{w}.png'))
  with t.expect_download() as dl:t.click('#tool .result button')
  dl.value.save_as(out/'出摊计划.png')
  assert '亏损 ¥8.00' in run(qty=56)
  assert '结余 ¥4.00' in run(qty=57)
  assert '超过备货的需求 30 份' in run(qty=130)
  assert '售罄仍差 ¥180.00' in run(price=5)
  assert '售价为零' in run(price=0)
  assert '无法反推售价' in run(qty=0)
  run(stock=0)
  assert '至少 1' in t.inner_text('#tool')
  t.select_option('[name=basis]','sold')
  assert t.is_disabled('[name=stock]')
  print(w,'PASS',flush=True)

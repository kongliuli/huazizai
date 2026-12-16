from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,re
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,url in [(320,Path('tools/化自在工具箱.html').resolve().as_uri()),(1366,sys.argv[2] if len(sys.argv)>2 else Path('tools/index.html').resolve().as_uri())]:
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':w,'height':810})
  t.set_default_timeout(7000);t.goto(url+'#2',timeout=60000)
  def run(**values):
   for k,v in values.items():t.fill('[name='+k+']',str(v))
   t.click('#tool form button')
   return t.inner_text('#tool .result')
  r=run(items='封面设计，1，0.05',rush=0,discount=0,advance=50,mid=50,base=8888,notes='绝密成本')
  assert '预付款 50% · ¥0.03' in r and '中期款 50% · ¥0.02' in r and '尾款 ¥0.00' in r,r
  run(mid=51)
  assert '不能超过 100%' in t.inner_text('#tool')
  r=run(items='品牌标志，1，1200\n产品海报，3，350.01',advance=30,mid=40,terms='初稿确认后支付中期款，交付源文件前结清尾款。')
  assert all(x in r for x in ['675.01','900.01','尾款 ¥675.01','2250.03']),r
  t.locator('#tool .result').evaluate('e=>e.scrollIntoView()')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.screenshot(path=str(out/f'quote{w}.png'))
  for label,name in [('下载客户文字版','报价单.txt'),('导出客户图','报价单.png')]:
   with t.expect_download() as dl:t.get_by_text(label,exact=True).click()
   dl.value.save_as(out/name)
  import pymupdf
  pdf=t.pdf(path=str(out/'报价单.pdf'),print_background=True,prefer_css_page_size=True)
  with pymupdf.open(stream=pdf,filetype='pdf') as doc:
   printed=''.join(page.get_text() for page in doc)
   assert all(x in printed for x in ['675.01','900.01','2250.03']) and all(x not in printed for x in ['绝密','8888','内部核对','6637.97']),printed
  text=(out/'报价单.txt').read_text('utf-8-sig')
  assert all(x in text for x in ['675.01','900.01','2250.03','初稿确认']) and all(x not in text for x in ['绝密','8888','内部核对'])
  t.get_by_text('保存为新版本',exact=True).click()
  run(mid=0)
  t.get_by_text('复制 V1',exact=False).first.click()
  assert t.input_value('[name=mid]')=='40'
  print(w,'QUOTE PASS')

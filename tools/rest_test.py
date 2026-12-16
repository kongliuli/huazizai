from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,url in [(320,Path('tools/化自在工具箱.html').resolve().as_uri()),(1366,sys.argv[2] if len(sys.argv)>2 else Path('tools/index.html').resolve().as_uri())]:
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':w,'height':820})
  t.add_init_script("""window.ink=[];const write=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(...xs){window.ink.push(xs[0]);return write.apply(this,xs)}""")
  t.set_default_timeout(6000);t.goto(url+'#7',timeout=60000)
  def run(**fields):
   for key,v in fields.items():t.fill('#tool form [name='+key+']',str(v))
   t.locator('#tool form button').first.click()
  run(start='2028-02-01',seq='早 早 夜 夜 休 休',length=32,edits='2028-02-29 休私人事务\n2028-03-01 内部会议',**{'from':'2028-02-01'})
  grid=t.locator('.shift-grid')
  assert grid.count()==2
  assert grid.first.locator('button').first.evaluate('e=>e.style.gridColumn')=='2'
  t.locator('.shift-grid .edited').first.click()
  assert '休私人事务' in t.inner_text('.shift-picked')
  t.locator('[data-calendar]').evaluate('e=>e.scrollIntoView()')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.screenshot(path=str(out/f'shift{w}.png'))
  t.get_by_text('只看休息日',exact=True).click()
  assert '内部会议' not in t.inner_text('#tool .result')
  assert '私人事务' not in t.inner_html('[data-calendar]')
  assert not t.get_by_text('下载日历文件 (.ics)',exact=True).is_visible()
  import pymupdf
  with pymupdf.open(stream=t.pdf(),filetype='pdf') as doc:
   text=''.join(page.get_text() for page in doc)
   assert '2028-02-29' in text and '内部会议' not in text and '私人事务' not in text,text
  with t.expect_download() as dl:t.click('[data-rest-file]')
  dl.value.save_as(out/'休息日.ics')
  s=dl.value.path().read_text('utf8')
  assert s.count('SUMMARY:休息日')==t.locator('.shift-grid .rest').count()
  assert 'DTSTART;VALUE=DATE:20280229' in s and 'DTEND;VALUE=DATE:20280301' in s
  assert '私人' not in s and '会议' not in s and '调班' not in s
  with t.expect_download() as dl:t.click('[data-rest-image]')
  dl.value.save_as(out/'休息日.png')
  ink=t.evaluate("ink.join('')")
  assert all(x not in ink for x in ['调班','会议','私人','夜班','夜','早']),ink
  t.get_by_text('完整班表',exact=True).click()
  assert t.get_by_text('下载日历文件 (.ics)',exact=True).is_visible()
  run(seq='白',length=90,edits='')
  assert t.locator('.shift-grid button').count()==90 and t.is_disabled('[data-rest-file]')
  print(w,'PASS',flush=True)

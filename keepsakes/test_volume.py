from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,pymupdf
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'家庭回忆录.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(7000)
 t.goto(url,timeout=60000)
 for author,note in [('外婆','院里的石榴树，夏天总是开得很热闹。'),('爸爸','第一次骑车去上学，路过了三座石桥。'),('外婆','到了秋天，石榴分给邻居家的孩子。'),('未选家人','不公开的段落')]:
  t.fill('#author',author);t.fill('#note',note);t.click('#put')
 t.click('#edition')
 t.locator('#edition-list input[type=checkbox]').last.uncheck()
 t.select_option('#edition-order','speaker')
 assert t.eval_on_selector('#edition-modal','e=>e.scrollWidth<=e.clientWidth')
 with t.expect_download() as dl:t.click('#edition-save')
 f=out/'家庭纪念册-分章示例.html'
 dl.value.save_as(f)
 assert '未选家人' not in f.read_text('utf8') and '不公开的段落' not in f.read_text('utf8')
 t.context.set_offline(True)
 t.goto(f.as_uri())
 assert t.locator('.contents a').count()==2
 assert '秋天' in t.locator('article').nth(1).inner_text()
 t.locator('.contents a').first.click()
 assert t.url.endswith('#speaker-1')
 assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 t.screenshot(path=str(out/'phone.png'))
 t.locator('.section-title .return').first.click()
 assert t.url.endswith('#contents')
 t.set_viewport_size({'width':1366,'height':840})
 t.screenshot(path=str(out/'desk.png'))
 pdf=t.pdf(prefer_css_page_size=True,print_background=True,path=str(out/'家庭纪念册-分章示例.pdf'))
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:
  print(len(doc),[page.get_text().strip()[-8:] for page in doc])
  assert len(doc)==7
  assert all(str(i+1) in page.get_text().splitlines() for i,page in enumerate(doc))
 print('VOLUME PASS')

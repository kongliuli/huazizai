from pathlib import Path
import sys,pymupdf
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'家庭回忆录.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(7000)
 t.goto(url,timeout=60000)
 for author,note in [('外婆','院里的石榴树，夏天总是开得很热闹。'),('爸爸','第一次骑车去上学，路过了三座石桥。'),('外婆','到了秋天，石榴分给邻居家的孩子。'),('未选家人','不公开的段落')]:
  t.fill('#author',author);t.fill('#place','石榴巷');t.fill('#note',note);t.click('#put')
 t.click('#edition')
 t.locator('#edition-list input[type=checkbox]').last.uncheck()
 t.select_option('#edition-order','speaker')
 t.click('#binding summary')
 for style in ['letter','album','report','stress']:
  t.select_option('#binding-style',style if style!='stress' else 'letter')
  title='石榴巷的夏天' if style!='stress' else '一二三四五六七八'*3
  t.fill('#binding-title',title)
  t.fill('#binding-editor','林小满' if style!='stress' else '编'*16)
  t.fill('#binding-line','写给每一个还记得院子里那棵石榴树的人。' if style!='stress' else '字'*60)
  assert t.eval_on_selector('#edition-modal','e=>e.scrollWidth<=e.clientWidth')
  with t.expect_download() as d:t.click('#edition-save')
  f=out/(style+'.html');d.value.save_as(f)
  assert '未选家人' not in f.read_text('utf8')
  q=b.new_page(offline=True,viewport={'width':375,'height':810})
  q.goto(f.as_uri())
  assert q.inner_text('h1')==title
  assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
  q.locator('.cover').screenshot(path=str(out/(style+'.png')))
  data=q.pdf(path=str(out/(style+'.pdf')),prefer_css_page_size=True,print_background=True)
  with pymupdf.open(stream=data,filetype='pdf') as doc:
   print(style,len(doc),flush=True)
   assert len(doc)==7
   doc[0].get_pixmap(matrix=pymupdf.Matrix(.42,.42)).save(out/(style+'-pdf.png'))
  q.close()

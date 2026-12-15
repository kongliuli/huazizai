from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import sys,pymupdf
root=Path(__file__).resolve().parents[1]
portable=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
url=portable/'家庭回忆录.html' if portable else root/'apps/book/index.html'
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':375,'height':812})
 p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.context.set_offline(True)
 p.goto(url.as_uri())
 p.fill('#nick','槐树巷的夏天')
 assert p.is_disabled('#edition')
 def add(author,place,story):
  p.fill('#author',author);p.fill('#place',place);p.fill('#note',story);p.click('#put')
 add('外婆','老家堂屋','吃过晚饭，我就把竹椅搬到门口。你外公慢悠悠地摇着蒲扇，收音机里正放评书。\n你妈妈趴在我膝盖上，问我，明天还讲不讲这一回。')
 add('不公开','秘密地址','绝不能出现在文件里')
 add('妈妈','老槐树下','我记得的是那碗绿豆汤。井水里冰过，端上桌的时候，碗外头全是小水珠。\n后来搬家，竹椅留在了老屋。每到夏天，我还是会在冰箱里给你留一碗。')
 p.click('#edition')
 checks=p.locator('#edition-list input[type=checkbox]')
 for check in checks.all():check.uncheck()
 assert p.is_disabled('#edition-save') and p.is_disabled('#edition-print')
 checks.first.check();checks.last.check()
 p.wait_for_function("!document.getElementById('edition-print').disabled")
 assert p.evaluate("document.querySelector('#edition-modal').scrollWidth<=document.querySelector('#edition-modal').clientWidth")
 def save():
  with p.expect_download() as dl:p.click('#edition-save')
  path=Path(tmp)/'memoir.html'
  dl.value.save_as(path)
  text=path.read_text(encoding='utf8')
  assert all(x not in text for x in ['秘密地址','不公开','绝不能','<script','localStorage'])
  q=b.new_page();q.context.set_offline(True);q.goto(path.as_uri())
  assert q.evaluate('document.images[0].naturalWidth>0')
  pdf=q.pdf(prefer_css_page_size=True,print_background=True)
  q.close()
  return pdf
 pdf=save()
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:
  assert len(doc)==3,len(doc)
  assert '外婆' in doc[1].get_text() and '妈妈' in doc[2].get_text()
 if portable and '--sample' in sys.argv:(portable/'家庭纪念册-虚构样册.pdf').write_bytes(pdf)
 p.click('#edition-close')
 add('爷爷','湖畔','<script>alert(1)</script>\n'+'灯火\n'*148+'最后一句')
 p.click('#edition')
 p.locator('#edition-list input[type=checkbox]').nth(1).uncheck()
 with pymupdf.open(stream=save(),filetype='pdf') as doc:
  assert len(doc)>4 and '最后一句' in doc[-1].get_text()
  assert all(pg.get_text().strip() for pg in doc)
  print('MEMOIR PASS',len(doc),'pages')
 assert not errors,errors
 b.close()

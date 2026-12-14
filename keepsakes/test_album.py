from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright,expect
import sys,pymupdf
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
url=(out/'毛孩子成就.html' if out else root/'apps/pet/index.html').resolve().as_uri()
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':360,'height':820})
 p.set_default_timeout(4000)
 p.context.set_offline(True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url)
 p.fill('#nick','橘子')
 p.fill('#date','2022-04-17')
 for date,text in [('2025-03-02','第一次坐船，趴在窗边看了很久'),('2022-05-09','学会在门口等我回来'),('2023-04-17','一起过的第一个生日'),('2025-05-01','私密记录')]:
  p.fill('#mile-date',date);p.fill('#mile-text',text);p.click('#add-mile')
 p.locator('#tools button').first.click()
 p.fill('#custom-pet','陪我看过流星雨');p.click('#add-pet')
 p.set_input_files('#photo',root/'exhibit/pet-small.jpg')
 p.wait_for_selector('#pics img')
 p.click('#album')
 assert p.is_disabled('#album-save')
 def save():
  expect(p.locator('#album-print')).to_be_enabled()
  with p.expect_download() as d:p.click('#album-save')
  path=Path(tmp)/'album.html';d.value.save_as(path)
  s=path.read_text(encoding='utf8')
  assert not any(v in s for v in ('私密记录','<script','blob:','localStorage','2025-05-01'))
  return s
 p.locator('#album-list input[name=event]').first.check()
 partial=save()
 assert '橘子' not in partial and '2022-04-17' not in partial and '陪我看过流星雨' not in partial
 for check in p.locator('#album-list input').all():
  if '私密记录' not in check.locator('..').inner_text():check.check()
 s=save()
 assert p.evaluate('preCover.src') in partial and p.evaluate('preCover.src') not in s
 assert '橘子' in s and '陪我看过流星雨' in s and '相伴第' in s
 q=b.new_page(viewport={'width':360,'height':820})
 q.context.set_offline(True)
 q.goto((Path(tmp)/'album.html').as_uri())
 assert q.evaluate('document.images[0].naturalWidth>0 && document.documentElement.scrollWidth<=360')
 assert q.locator('time').all_text_contents()==['2022-05-09','2023-04-17','2025-03-02']
 pdf=q.pdf(prefer_css_page_size=True,print_background=True)
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:
  assert all(pg.get_text().strip() for pg in doc)
  assert '流星雨' in doc[-1].get_text()
  print('ALBUM PASS',len(doc))
 if out and '--sample' in sys.argv:(out/'橘子成长纪念册-虚构样册.pdf').write_bytes(pdf)
 p.click('#album-close');p.click('#new-pet');p.fill('#nick','小雪');p.click('#album')
 assert p.locator('#album-list input').count()==1
 p.locator('#album-list input').check()
 second=save()
 assert '小雪' in second and '橘子' not in second and '流星雨' not in second
 assert not errors,errors
 b.close()

from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'kline.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(12000)
 t.on('pageerror',lambda e:print(e,flush=True))
 t.goto(url,timeout=65000)
 for y,note in [(2024,''),(2025,'第一次独自坐夜车去海边。'),(2026,'把工作室搬进了有阳台的小屋。每天清晨，先给窗台上的薄荷浇水，再坐下来写字。')]:
  t.locator(f'button[aria-label^="选择 {y} 年"]').first.click()
  t.click('.life-notes .life-actions button:first-child')
  if y==2024:t.fill('input[aria-label=我的自评]','0')
  t.fill('textarea[aria-label=我的经历]',note)
  t.get_by_text('保存自记',exact=True).click()
 t.get_by_text('只看经历',exact=True).first.click()
 t.click('.personal-book .node-launch')
 assert t.locator('.node-list button').count()==3
 assert t.is_disabled('[data-node-save]')
 t.check('[data-words]')
 assert '薄荷' in t.inner_text('.node-copy')
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('.life-path','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'path{w}.png'))
 with t.expect_download() as d:t.click('[data-node-save]')
 assert d.value.path().read_bytes()==base64.b64decode(t.eval_on_selector('.life-path canvas','c=>c.toDataURL()').split(',')[1])
 d.value.save_as(out/'node.png')
 t.click('[data-node-add]')
 t.locator('.node-list button').first.click()
 assert t.is_disabled('[data-node-save]') and not t.inner_text('.node-copy')
 assert t.is_disabled('[data-words]')
 t.check('[data-score]')
 assert not t.is_disabled('[data-node-save]')
 with t.expect_download() as dl:t.click('[data-node-save]')
 dl.value.save_as(out/'score.png')
 t.click('[data-node-add]')
 t.locator('.node-list button').nth(1).click()
 assert not t.is_checked('[data-score]')
 t.check('[data-words]')
 assert t.inner_text('.node-copy')=='第一次独自坐夜车去海边。'
 import zipfile
 t.locator('.node-batch li').first.locator('button').first.click()
 assert t.is_checked('[data-score]') and not t.is_checked('[data-words]')
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':810})
  t.locator('[data-node-pack]').scroll_into_view_if_needed()
  assert t.eval_on_selector('.life-path','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'batch{w}.png'))
 t.uncheck('[data-score]')
 t.click('[data-node-pack]')
 assert '不同' in t.inner_text('.life-path small')
 t.check('[data-score]')
 with t.expect_download() as pack:t.click('[data-node-pack]')
 with zipfile.ZipFile(pack.value.path()) as z:
  assert z.namelist()==['year-2024.png','year-2026.png']
  assert z.read('year-2024.png')==(out/'score.png').read_bytes()
  assert z.read('year-2026.png')==(out/'node.png').read_bytes()
 pack.value.save_as(out/'人生节点.zip')
 t.click('[data-volume]')
 t.fill('.volume-fields input:first-of-type >> nth=0','从车站到小屋')
 t.locator('.volume-fields input').last.fill('走过的路，慢慢有了自己的方向。')
 t.wait_for_selector('[data-book-print]:enabled')
 for w in (320,1366):
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('.life-volume','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'volume{w}.png'))
 with t.expect_download() as volume:t.click('[data-book-save]')
 f=out/'人生回顾册.html';volume.value.save_as(f)
 html=f.read_text('utf8')
 assert '薄荷' in html and '夜车' not in html and 'year-2025' not in html
 q=b.new_page(offline=True,viewport={'width':320,'height':810})
 q.goto(f.as_uri())
 assert q.locator('#contents b').all_inner_texts()==['2024','2026']
 assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
 q.locator('#contents a').last.click()
 assert q.url.endswith('#year-2026')
 q.locator('#year-2026 a').click()
 assert q.url.endswith('#contents')
 import pymupdf
 pdf=q.pdf(path=str(out/'人生回顾册.pdf'),prefer_css_page_size=True,print_background=True)
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:
  assert len(doc)==4,len(doc)
  for i,page in enumerate(doc):
   assert str(i+1) in page.get_text().splitlines()
   page.get_pixmap(matrix=pymupdf.Matrix(.45,.45)).save(out/f'page{i}.png')
 q.close()
 t.click('.life-volume [data-exit]')
 t.locator('.node-batch li').first.locator('button').last.click()
 assert t.locator('.node-batch li').count()==1
 print('NODES PASS')

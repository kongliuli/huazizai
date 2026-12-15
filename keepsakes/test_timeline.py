from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,pymupdf
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'家庭回忆录.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(6500)
 t.goto(url,timeout=60000)
 for year,note in [('2006年','第一次坐火车去海边。'),('','屋檐下有一窝小燕子。'),('1980年代','外婆第一次买回一台黑白电视。'),('1995年','搬进新家，种下一棵石榴树。')]:
  t.fill('#author','妈妈')
  t.select_option('#story-when',year)
  t.fill('#note',note)
  t.click('#put')
 t.click('#chronological')
 def dates():return t.locator('#notes strong').all_text_contents()
 assert dates()==['1980年代','1995年','2006年','时间待考'],dates()
 t.locator('#notes').get_by_text('编辑',exact=True).nth(1).click()
 t.select_option('#rev-when','1996年')
 t.click('#rev-save')
 t.locator('#notes').get_by_text('移除',exact=True).first.click()
 t.get_by_text('撤销',exact=True).first.click()
 assert dates()==['1980年代','1996年','2006年','时间待考'],dates()
 t.locator('#chronological').evaluate('e=>e.scrollIntoView()')
 t.screenshot(path=str(out/'timeline.png'))
 t.click('#chronological')
 assert dates()==['2006年','1980年代','1996年']
 t.click('#backup summary')
 with t.expect_download() as d:t.click('#backup-save')
 raw=d.value.path().read_bytes()
 assert json.loads(raw)['data']['storyDates']==['2006年','','1980年代','1996年']
 t.locator('#notes').get_by_text('移除',exact=True).first.click()
 t.set_input_files('#backup-load',{'name':'family.json','mimeType':'application/json','buffer':raw})
 with t.expect_navigation(timeout=60000):t.click('#backup-apply')
 t.click('#edition')
 t.select_option('#edition-order','time')
 with t.expect_download() as d:t.click('#edition-save')
 f=out/'家庭年表.html';d.value.save_as(f)
 t.context.set_offline(True);t.goto(f.as_uri())
 assert t.locator('.contents span').all_text_contents()==['1980年代','1996年','2006年','时间待考']
 assert '电视' in t.locator('article').first.inner_text()
 t.set_viewport_size({'width':1366,'height':850})
 t.locator('.contents').evaluate('e=>e.scrollIntoView()')
 t.screenshot(path=str(out/'contents.png'))
 pdf=t.pdf(path=str(out/'家庭年表.pdf'),prefer_css_page_size=True)
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:assert len(doc)==10
 print('TIME PASS')

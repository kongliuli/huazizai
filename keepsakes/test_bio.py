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
 for who,year,note in [('外婆','1996年','搬家那天，我把院子里的石榴树也带了过去。'),('爸爸','1990年','未公开的记录。'),('外婆','1970年代','那时候全家人围着一台收音机，听一出戏。'),('外婆','','春天的第一场雨落下来，正好赶上播种。')]:
  t.fill('#author',who);t.select_option('#story-when',year);t.fill('#note',note);t.click('#put')
 t.click('#edition')
 for i,name in [(1,'food'),(2,'book')]:
  t.locator('#edition-list input[type=file]').nth(i).set_input_files(Path('exhibit/'+name+'-small.jpg').resolve())
  t.locator('#edition-list img').nth(i).wait_for()
 other=t.locator('#edition-list img').nth(1).get_attribute('src')
 t.select_option('#edition-order','bio')
 t.select_option('#bio-person','1')
 t.fill('#bio-intro','另一份私密简介')
 t.select_option('#bio-person','0')
 assert not t.input_value('#bio-intro')
 t.fill('#bio-intro','外婆在石榴巷住了半辈子。她喜欢听戏，记得每种花开的时节，也总能把一件寻常小事讲得有声有色。')
 t.fill('#bio-message','写给那个把院子种成花园的人。')
 assert t.locator('#edition-list input[type=checkbox]:visible').count()==3
 t.screenshot(path=str(out/'phone.png'))
 t.click('#family-wall summary')
 assert t.locator('#wall-picks button').count()==2
 t.locator('#wall-picks button').last.click()
 with t.expect_download() as dl:t.click('#edition-save')
 f=out/'外婆小传.html';dl.value.save_as(f)
 html=f.read_text('utf8')
 assert all(x not in html for x in ['爸爸','未公开','另一份私密简介',other])
 t.context.set_offline(True);t.goto(f.as_uri())
 assert t.inner_text('h1')=='外婆小传'
 assert t.locator('.bio b').all_text_contents()==['1970年代','1996年','时间待考']
 assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 t.locator('.bio a').first.click()
 assert '收音机' in t.inner_text('#story-1')
 t.locator('#story-1 .return').last.click()
 assert t.url.endswith('#life')
 t.set_viewport_size({'width':1366,'height':800})
 t.locator('.bio').screenshot(path=str(out/'life.png'))
 pdf=t.pdf(path=str(out/'外婆小传.pdf'),prefer_css_page_size=True,print_background=True)
 with pymupdf.open(stream=pdf,filetype='pdf') as doc:
  print(len(doc))
  assert len(doc)==5 and '石榴巷' in doc[1].get_text()
  doc[0].get_pixmap(matrix=pymupdf.Matrix(.45,.45)).save(out/'cover.png')
 print('BIO PASS')

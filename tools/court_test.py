import sys,re
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,url in [(320,Path('tools/化自在工具箱.html').resolve().as_uri()),(1366,sys.argv[2] if len(sys.argv)>2 else Path('tools/index.html').resolve().as_uri())]:
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':w,'height':820})
  t.set_default_timeout(7500);t.goto(url+'#6',timeout=60000)
  def fill(**kv):
   for k,v in kv.items():t.fill('#tool [name='+k+']',str(v))
  for n,c,r in [(4,1,3),(7,2,7),(12,2,9),(100,25,3),(9,2,6)]:
   fill(size=n,courts=c,rounds=r)
   t.click('#tool form button')
   counts=[0]*n
   for line in t.locator('.court-row').all_text_contents():
    before,_,after=line.partition('轮空：')
    players=list(map(int,re.findall(r'\d+',re.sub(r'场 \d+：','',before.split('轮')[1]))))
    assert len(players)==len(set(players))==min(n//4,c)*4,line
    assert sorted(players+list(map(int,re.findall(r'\d+',after))))==list(range(1,n+1))
    for player in players:counts[player-1]+=1
   assert max(counts)-min(counts)<=1
  fill(roster='小满,阿晴,小舟,林子,小雨,安安,小乔,橙子,阿夏',begin='23:30')
  t.click('#tool form button')
  t.select_option('[data-player]','9')
  before=t.locator('.court-row').all_text_contents()
  fill(locked=2,excluded=9)
  t.get_by_text('重排未来轮次',exact=True).click()
  rows=t.locator('.court-row').all_text_contents()
  assert before[:2]==rows[:2] and all('阿夏' not in s for s in rows[2:])
  assert '从第 3 轮起不再参赛' in t.inner_text('[data-personal]')
  t.select_option('[data-player]','1')
  detail=t.inner_text('[data-personal]')
  assert '第2天' in detail and '阿晴' in detail
  t.locator('[data-player]').evaluate('e=>e.scrollIntoView()')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.screenshot(path=str(out/f'court{w}.png'))
  with t.expect_download() as dl:t.click('[data-personal-save]')
  dl.value.save_as(out/'个人赛程.png')
  print(w,'PASS',flush=True)

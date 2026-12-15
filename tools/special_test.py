from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for src in sys.argv[2:]:
  t=b.new_page();t.set_default_timeout(6500)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  for i in [4,5,6,26,27,28,30]:
   t.goto((src if src.startswith('https') else Path(src).resolve().as_uri())+'#'+str(i),wait_until='domcontentloaded')
   t.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1]",arg=i)
   if i==5:t.click('#auto-blank')
   if i==28:
    t.fill('#tool textarea','校对展览手册，负责人：小林，截止周三\n汇总报名名单，负责人：小乔，截止周五')
    t.click('#tool form button')
    t.locator('#tool section input[type=checkbox]').first.check()
    assert '1 / 2' in t.inner_text('.check-progress')
    t.locator('[name=task]').first.fill('更新活动海报')
    assert '0 / 2' in t.inner_text('.check-progress')
   for w in (320,375,760,959,960,1366):
    t.set_viewport_size({'width':w,'height':880})
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(i,w)
    if w in [375,1366]:
     t.evaluate('scrollTo(0,0)');t.screenshot(path=str(out/f'{i}-{w}.png'))
  assert not errors,errors
  print(src,'passed')
 b.close()

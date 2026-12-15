from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1]).resolve()
root=sys.argv[2] if len(sys.argv)>2 else Path.cwd().as_uri()+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(viewport={'width':320,'height':810})
 t.set_default_timeout(8000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 for key,term,selector in [('free','自由换装','.free-studio'),('saved','搭配收藏','.look-library[open]'),('week','七日计划','.capsule-week')]:
  t.goto(root+'index.html',timeout=70000)
  t.click('#find-open')
  t.fill('#finder input',term)
  t.locator('.find-list a[href$="#go-'+key+'"]').click()
  t.wait_for_selector(selector,timeout=45000)
  t.keyboard.press('Escape')
  t.wait_for_selector('dialog[open]',state='detached')
  t.evaluate('window.scrollTo(0,0)')
  t.wait_for_function("document.querySelector('.closet-links').getBoundingClientRect().bottom<460")
  assert t.eval_on_selector('.closet-links','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'nav-{key}.png'))
  t.click('[data-closet-route="'+key+'"]')
  t.wait_for_selector(selector)
  t.click('.capsule-week [data-exit]' if key=='week' else '.free-studio [data-end]')
  t.wait_for_selector('dialog[open]',state='detached')
  print(key,'OK',flush=True)
  t.set_viewport_size({'width':1366,'height':810})
 t.context.set_offline(True)
 t.goto((out/'wardrobe.html').as_uri()+'#go-week')
 t.wait_for_selector('.capsule-week')
 assert not errors,errors
 print('ROUTES PASS')

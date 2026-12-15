from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'wardrobe.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(5500)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url,timeout=65000)
 t.click('[data-fit-enter]')
 tops=set()
 for season in range(4):
  t.click(f'[data-season="{season}"]')
  for slot in range(4):
   t.click(f'[data-scene="{slot}"]')
   t.click('.mix-open')
   variants=t.locator('[data-mix] svg').evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
   assert len(set(variants))==4 and len(set(v.split('、')[0] for v in variants))==1
   tops.add(variants[0].split('、')[0])
   t.click('[data-end]')
 assert len(tops)==16
 for i in range(4):
  t.click(f'[data-season="{i}"]')
  t.click(f'[data-scene="{i}"]')
  t.click('.mix-open')
  assert t.locator('[data-mix]').count()==4
  assert t.eval_on_selector('.mix-board','e=>e.scrollWidth<=e.clientWidth')
  labels=t.locator('[data-mix] svg').evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
  assert len(set(labels))==4 and len(set(s.split('、')[0] for s in labels))==1,labels
  t.click(f'[data-mix="{(i+1)%4}"]')
  t.screenshot(path=str(out/f'look{i}.png'))
  t.click('[data-print]')
  with t.expect_download() as dl:t.click('.edition-preview a')
  assert dl.value.path().read_bytes()==base64.b64decode(t.get_attribute('.edition-preview img','src').split(',')[1])
  dl.value.save_as(out/f'four{i}.png')
  t.click('.edition-preview button')
  if i==3:
   t.click('[data-try]')
   t.wait_for_selector('.mix-board',state='detached')
  else:t.click('[data-end]')
  t.set_viewport_size({'width':1366,'height':810})
 assert not errors,errors
 print('MIX PASS')

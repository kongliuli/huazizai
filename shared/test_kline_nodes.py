from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64
out=Path(sys.argv[1]).resolve()
url=sys.argv[2] if len(sys.argv)>2 else (out/'kline.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(6500)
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
 t.locator('.node-list button').first.click()
 assert t.is_disabled('[data-node-save]') and not t.inner_text('.node-copy')
 assert t.is_disabled('[data-words]')
 t.check('[data-score]')
 assert not t.is_disabled('[data-node-save]')
 with t.expect_download() as dl:t.click('[data-node-save]')
 dl.value.save_as(out/'score.png')
 t.locator('.node-list button').nth(1).click()
 assert not t.is_checked('[data-score]')
 t.check('[data-words]')
 assert t.inner_text('.node-copy')=='第一次独自坐夜车去海边。'
 print('NODES PASS')

from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
out=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for mode in ['local','memory']:
  url=sys.argv[2] if len(sys.argv)>2 and mode=='local' else (out/('kline.html' if mode=='local' else 'memory.html')).as_uri()
  t=b.new_page(offline=url.startswith('file:'),viewport={'width':320 if mode=='local' else 1366,'height':812})
  t.set_default_timeout(5500)
  t.on('dialog',lambda d:d.accept())
  t.on('pageerror',lambda e:print(e))
  t.goto(url,timeout=60000)
  t.click('[data-review-start]')
  t.fill('#step-0','搬家时，最后一次沿着石板路走到车站。')
  t.click('[data-next-topic]')
  t.fill('#step-1','一张旧车票')
  t.click('[data-gather]')
  t.locator('.memory-gather li').last.get_by_text('上移').click()
  t.locator('.memory-gather input').last.uncheck()
  t.click('[data-dismiss]')
  t.click('[data-draft-save]')
  assert '已保存' in t.inner_text('[data-draft-state]'),t.inner_text('[data-draft-state]')
  t.screenshot(path=str(out/f'{mode}-draft.png'))
  t.click('[data-guide-back]')
  t.locator('button[aria-label^="选择 2025 年"]').first.click()
  t.click('[data-review-start]')
  assert t.is_disabled('[data-draft-read]')
  t.fill('#step-0','另一个年份。')
  t.click('[data-draft-save]')
  t.click('[data-guide-back]')
  t.locator('button[aria-label^="选择 2026 年"]').first.click()
  t.click('[data-review-start]')
  assert t.input_value('#step-0')==''
  t.click('[data-draft-read]')
  assert '搬家' in t.input_value('#step-0')
  t.click('[data-gather]')
  assert t.locator('.memory-gather input:checked').count()==1
  assert t.locator('.memory-gather li p').first.inner_text()=='一张旧车票'
  if mode=='memory':assert not t.evaluate("Object.keys(localStorage).some(k=>k.includes('hzz:review:'))")
  t.reload(timeout=60000)
  t.click('[data-review-start]')
  assert t.is_disabled('[data-draft-read]')==(mode=='memory')
  if mode=='local':
   t.click('[data-draft-delete]')
   assert t.is_disabled('[data-draft-read]')
  print(mode,'PASS',flush=True)

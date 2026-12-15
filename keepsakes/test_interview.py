from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
out=Path(sys.argv[1])
url=sys.argv[2] if len(sys.argv)>2 else (out/'家庭回忆录.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':800})
 t.set_default_timeout(6000)
 t.goto(url,timeout=60000)
 text='一进门就能看见院子里的石榴树。夏天，我们把竹椅搬到树下，听外公讲故事。'
 t.fill('#note',text)
 t.click('#interview')
 t.fill('#author','外婆')
 t.fill('#place','石榴巷')
 questions=set()
 for i in range(24):
  questions.add(t.inner_text('#ask-text'))
  t.click('#ask-next')
 assert len(questions)==24
 t.click('#ask-prev')
 assert t.select_option('#interview-topic','0')==['0']
 assert t.input_value('#note')==text
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('#interview-panel','e=>e.scrollWidth<=e.clientWidth')
  t.screenshot(path=str(out/f'ask{w}.png'))
 t.keyboard.press('Escape')
 t.wait_for_selector('#more #note')
 assert t.input_value('#note')==text
 t.click('#interview')
 t.click('#ask-save')
 assert t.is_disabled('#ask-save')
 assert t.input_value('#author')=='外婆'
 t.click('#interview-close')
 t.reload(timeout=60000)
 assert text in t.inner_text('#notes')
 assert all(q not in t.inner_text('#notes') for q in questions)
 print('INTERVIEW PASS')

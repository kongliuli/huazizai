from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True);p=b.new_page();p.set_default_timeout(5000);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(Path('apps/year/index.html').resolve().as_uri())
 for i in range(8):
  p.fill('textarea',f'2026回答{i}')
  if i<7:p.click('#y-nav button:last-child')
 p.select_option('#yr','2025');p.fill('textarea','2025关键词')
 p.set_input_files('#photo',Path('exhibit/year-small.jpg'))
 p.wait_for_selector('#pics img')
 p.click('#year-history summary')
 assert '2026 年' in p.inner_text('#year-cards') and '2025 年' in p.inner_text('#year-cards')
 p.get_by_text('打开这一年',exact=True).first.click()
 assert p.input_value('textarea')=='2026回答0'
 assert p.locator('#pics img').count()==0
 assert not errs,errs
 print('YEAR HISTORY PASS');b.close()

from datetime import datetime
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64,json

def launch_browser(pw):
 try:
  return pw.chromium.launch(channel='msedge',headless=True)
 except Exception:
  return pw.chromium.launch(headless=True)

def mock_clock_script(iso_ts):
 return f'''(() => {{
  const RealDate = Date;
  const fixed = new RealDate({json.dumps(iso_ts)}).valueOf();
  class MockDate extends RealDate {{
   constructor(...args) {{
    super(...(args.length ? args : [fixed]));
   }}
   static now() {{ return fixed; }}
  }}
  MockDate.UTC = RealDate.UTC;
  MockDate.parse = RealDate.parse;
  window.Date = MockDate;
 }})();'''

with sync_playwright() as pw:
 b=launch_browser(pw);p=b.new_page();p.set_default_timeout(5000);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 url=sys.argv[1] if len(sys.argv)>1 else Path('apps/year/index.html').resolve().as_uri()
 default_year=str(max(2026,datetime.now().year))
 p.context.set_offline(url.startswith('file:'))
 p.goto(url,timeout=60000)
 for i in range(8):
  p.fill('textarea',f'{default_year}回答{i}' if i else '扎根。我开始记得楼下花店的名字，也有了周末一起散步的朋友。')
  if i<7:p.click('#y-nav button:last-child')
 p.select_option('#yr','2025');p.fill('textarea','出发。带着两个行李箱，我第一次来到这座城市。')
 p.set_input_files('#photo',Path('exhibit/year-small.jpg'))
 p.wait_for_selector('#pics img')
 p.click('#year-history summary')
 assert f'{default_year} 年' in p.inner_text('#year-cards') and '2025 年' in p.inner_text('#year-cards')
 p.click('#compare-years')
 assert p.is_hidden('#year-pair canvas')
 p.select_option('#pair-question','2')
 assert p.is_disabled('#pair-save')
 p.select_option('#pair-question','0')
 assert '出发。带着两个行李箱，我第一次来到这座城市。' in p.inner_text('#pair-text')
 assert '扎根。我开始记得楼下花店的名字，也有了周末一起散步的朋友。' in p.inner_text('#pair-text')
 p.click('#pair-save')
 for width in (320,1366):
  p.set_viewport_size({'width':width,'height':840})
  assert p.eval_on_selector('#year-pair','e=>e.scrollWidth<=e.clientWidth')
  if len(sys.argv)>2:p.screenshot(path=str(Path(sys.argv[2])/f'year{width}.png'))
 with p.expect_download() as dl:p.click('#pair-save')
 assert dl.value.path().read_bytes()==base64.b64decode(p.eval_on_selector('#year-pair canvas','c=>c.toDataURL()').split(',')[1])
 if len(sys.argv)>2:dl.value.save_as(Path(sys.argv[2])/'pair.png')
 p.click('#pair-close')
 assert p.input_value('textarea')=='出发。带着两个行李箱，我第一次来到这座城市。' and p.locator('#pics img').count()==1
 p.get_by_text('打开这一年',exact=True).first.click()
 assert p.input_value('textarea')=='扎根。我开始记得楼下花店的名字，也有了周末一起散步的朋友。'
 assert p.locator('#pics img').count()==0
 p.close()

 # Dynamic rollover checks: clock behind 2026 clamps to 2026; 2027 & 2028 extend automatically
 for iso_ts,expected_default,expected_opts in [
  ('2025-05-01T00:00:00Z','2026',['2026','2025','2024','2023']),
  ('2027-01-01T00:00:00Z','2027',['2027','2026','2025','2024','2023']),
  ('2028-02-01T00:00:00Z','2028',['2028','2027','2026','2025','2024','2023']),
 ]:
  ctx=b.new_context(viewport={'width':1366,'height':840})
  ctx.add_init_script(mock_clock_script(iso_ts))
  ctx.set_offline(url.startswith('file:'))
  tp=ctx.new_page();tp.set_default_timeout(5000);tp.on('pageerror',lambda e:errs.append(str(e)))
  tp.goto(url,timeout=60000)
  assert tp.input_value('#yr')==expected_default
  assert tp.eval_on_selector_all('#yr option','opts => opts.map(o => o.value)')==expected_opts
  if expected_default=='2027':
   tp.fill('textarea','2027新篇')
   tp.select_option('#yr','2025')
   tp.fill('textarea','2025旧梦')
   tp.click('#year-history summary')
   assert '2027 年' in tp.inner_text('#year-cards') and '2025 年' in tp.inner_text('#year-cards')
   tp.get_by_text('打开这一年',exact=True).first.click()
   assert tp.input_value('#yr')=='2027'
   tp.locator('#steps button').first.click()
   assert tp.input_value('textarea')=='2027新篇'
  ctx.close()

 # Saved-year merging: device clock in 2026 still lists restored 2027 year in #yr
 ctx_merge=b.new_context(viewport={'width':360,'height':810})
 ctx_merge.add_init_script(mock_clock_script('2026-12-23T00:00:00Z'))
 ctx_merge.set_offline(url.startswith('file:'))
 mp=ctx_merge.new_page();mp.set_default_timeout(5000);mp.on('pageerror',lambda e:errs.append(str(e)))
 mp.goto(url,timeout=60000)
 mp.evaluate('''() => {
  localStorage.setItem('year-v1', JSON.stringify({
   year: 2027,
   years: {
    '2027': ['提前写下的2027', '', '', '', '', '', '', ''],
    '2026': ['2026本年记录', '', '', '', '', '', '', '']
   },
   answers: ['提前写下的2027', '', '', '', '', '', '', '']
  }))
 }''')
 mp.reload()
 assert mp.eval_on_selector_all('#yr option','opts => opts.map(o => o.value)')==['2027','2026','2025','2024','2023']
 assert mp.input_value('#yr')=='2027'
 assert mp.input_value('textarea')=='提前写下的2027'
 mp.click('#year-history summary')
 assert '2027 年' in mp.inner_text('#year-cards') and '2026 年' in mp.inner_text('#year-cards')
 mp.select_option('#yr','2026')
 mp.locator('#steps button').first.click()
 assert mp.input_value('textarea')=='2026本年记录'
 mp.get_by_text('打开这一年',exact=True).first.click()
 assert mp.input_value('#yr')=='2027'
 mp.locator('#steps button').first.click()
 assert mp.input_value('textarea')=='提前写下的2027'
 ctx_merge.close()

 assert not errs,errs
 print('YEAR HISTORY PASS');b.close()

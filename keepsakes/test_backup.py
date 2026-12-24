from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys,json
root=Path(__file__).resolve().parents[1]

def launch_browser(pw):
 try:
  return pw.chromium.launch(channel='msedge')
 except Exception:
  return pw.chromium.launch()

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

def make_year_backup(year,years,letters=None):
 return {'format':'huazizai-1','kind':'year','data':{'year':year,'years':years,'letters':letters or {}}}

def blank_answers(first=''):
 return [first,'','','','','','','']

with sync_playwright() as pw:
 b=launch_browser(pw)
 errors=[]
 for kind,name in zip(['food','year','pet','book'],['吃货图鉴','年度总结','毛孩子成就','家庭回忆录']):
  url=(Path(sys.argv[1])/(name+'.html') if len(sys.argv)>1 else root/'apps'/kind/'index.html').resolve().as_uri()
  a,c=[b.new_page(viewport={'width':360,'height':810}) for _ in range(2)]
  for p in (a,c):
   p.set_default_timeout(4000)
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.context.set_offline(True)
   p.goto(url)
   p.click('#backup summary')
  if kind=='year':
   a.fill('textarea','当下');a.select_option('#yr','2025');a.fill('textarea','远行')
  else:
   a.locator('#editor section button').first.click()
   if kind=='pet':
    a.fill('#nick','阿宝');a.click('#new-pet');a.fill('#nick','小花')
    a.fill('#custom-pet','追蝴蝶');a.click('#add-pet')
   if kind=='book':
    a.fill('#note','春天的院子');a.click('#put')
  def backup(p):
   with p.expect_download() as d:p.click('#backup-save')
   return json.loads(d.value.path().read_bytes())
  before=backup(c);src=backup(a)
  assert before!=src
  def load(data):
   c.set_input_files('#backup-load',{'name':'test.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
  load(dict(src,kind='other'))
  expect(c.locator('#backup-info')).to_contain_text('无法读取')
  load(dict(src,data={}))
  expect(c.locator('#backup-actions')).to_be_hidden()
  c.evaluate('''() => {
    window.__origGetItem = Storage.prototype.getItem
    Storage.prototype.getItem = function(){
     throw new DOMException('The operation is insecure.', 'SecurityError')
    }
  }''')
  load(src)
  expect(c.locator('#backup-info')).to_contain_text('当前浏览器禁用了本地存储')
  assert '无法读取' not in c.locator('#backup-info').inner_text()
  expect(c.locator('#backup-actions')).to_be_hidden()
  load(dict(src,kind='other'))
  expect(c.locator('#backup-info')).to_contain_text('无法读取')
  c.evaluate('() => { Storage.prototype.getItem = window.__origGetItem }')
  load(src)
  c.click('#backup-cancel')
  assert backup(c)==before
  load(src)
  with c.expect_navigation():c.click('#backup-apply')
  c.click('#backup summary')
  assert backup(c)==src
  assert c.evaluate('document.documentElement.scrollWidth<=360')
  load(before)
  c.evaluate('''() => {
    window.originalSet=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
     if(k.endsWith('-v1'))throw new Error('simulated quota')
     originalSet.call(this,k,v)
    }
  }''')
  c.click('#backup-apply')
  expect(c.locator('#backup-info')).to_contain_text('未替换')
  c.evaluate('() => {Storage.prototype.setItem=originalSet}')
  assert backup(c)==src
  c.click('#backup-undo')
  with c.expect_navigation():c.click('#backup-apply')
  c.click('#backup summary')
  assert backup(c)==before
  print(kind,'PASS')
  a.close();c.close()

 # Dynamic year rollover, clock-skew tolerance, invalid-year rejection, and export error feedback
 year_url=(Path(sys.argv[1])/'年度总结.html' if len(sys.argv)>1 else root/'apps'/'year'/'index.html').resolve().as_uri()
 def upload_backup(page,payload):
  page.set_input_files('#backup-load',{'name':'year.json','mimeType':'application/json','buffer':json.dumps(payload,ensure_ascii=False).encode('utf-8')})

 # 1. 2027 export & restore round-trip
 ctx2027_src=b.new_context(viewport={'width':1366,'height':840},accept_downloads=True)
 ctx2027_src.add_init_script(mock_clock_script('2027-06-15T12:00:00Z'))
 ctx2027_src.set_offline(True)
 p_src=ctx2027_src.new_page()
 p_src.set_default_timeout(4000)
 p_src.on('pageerror',lambda e:errors.append(str(e)))
 p_src.goto(year_url)
 assert p_src.eval_on_selector_all('#yr option','opts => opts.map(o => o.value)')==['2027','2026','2025','2024','2023']
 assert p_src.input_value('#yr')=='2027'
 p_src.fill('textarea','2027新起点')
 p_src.select_option('#yr','2025')
 p_src.fill('textarea','2025旧时光')
 p_src.select_option('#yr','2027')
 p_src.click('#backup summary')
 with p_src.expect_download() as dl2027:
  p_src.click('#backup-save')
 exported_2027=json.loads(dl2027.value.path().read_bytes())
 assert exported_2027['data']['year']==2027
 assert exported_2027['data']['years']['2027'][0]=='2027新起点'
 assert exported_2027['data']['years']['2025'][0]=='2025旧时光'
 ctx2027_src.close()

 ctx2027_dst=b.new_context(viewport={'width':360,'height':810},accept_downloads=True)
 ctx2027_dst.add_init_script(mock_clock_script('2027-06-15T12:00:00Z'))
 ctx2027_dst.set_offline(True)
 p_dst=ctx2027_dst.new_page()
 p_dst.set_default_timeout(4000)
 p_dst.on('pageerror',lambda e:errors.append(str(e)))
 p_dst.goto(year_url)
 p_dst.click('#backup summary')
 upload_backup(p_dst,exported_2027)
 expect(p_dst.locator('#backup-actions')).to_be_visible()
 with p_dst.expect_navigation():
  p_dst.click('#backup-apply')
 assert p_dst.input_value('#yr')=='2027'
 assert p_dst.input_value('textarea')=='2027新起点'
 p_dst.select_option('#yr','2025')
 p_dst.locator('#steps button').first.click()
 assert p_dst.input_value('textarea')=='2025旧时光'
 assert p_dst.evaluate('document.documentElement.scrollWidth<=360')
 ctx2027_dst.close()
 print('year 2027 round-trip PASS')

 # 2. 2023-2026 compatibility, invalid year rejection, +1 clock-skew restore, and export error handling (clock at 2026)
 ctx2026=b.new_context(viewport={'width':360,'height':810},accept_downloads=True)
 ctx2026.add_init_script(mock_clock_script('2026-12-23T12:00:00Z'))
 ctx2026.set_offline(True)
 p26=ctx2026.new_page()
 p26.set_default_timeout(4000)
 p26.on('pageerror',lambda e:errors.append(str(e)))
 p26.goto(year_url)
 p26.click('#backup summary')

 # 2a. 2023-2026 compatibility restore
 legacy_backup=make_year_backup(2023,{
  '2023':blank_answers('2023启程'),
  '2024':blank_answers('2024沉淀'),
  '2025':blank_answers('2025突破'),
  '2026':blank_answers('2026收获'),
 })
 upload_backup(p26,legacy_backup)
 expect(p26.locator('#backup-actions')).to_be_visible()
 with p26.expect_navigation():
  p26.click('#backup-apply')
 assert p26.input_value('#yr')=='2023'
 assert p26.input_value('textarea')=='2023启程'
 p26.select_option('#yr','2026')
 p26.locator('#steps button').first.click()
 assert p26.input_value('textarea')=='2026收获'

 # 2b. Invalid year keys must be rejected
 p26.click('#backup summary')
 for bad_year,bad_key in [(2022,'2022'),(2028,'2028'),(26,'26'),(20260,'20260'),(2026,'02026'),(2026,'abcd')]:
  bad_years={bad_key:blank_answers('非法年份')}
  if str(bad_year)!=bad_key:
   bad_years[str(bad_year)]=blank_answers('正常')
  upload_backup(p26,make_year_backup(bad_year,bad_years))
  expect(p26.locator('#backup-info')).to_contain_text('无法读取')
  expect(p26.locator('#backup-actions')).to_be_hidden()

 # 2c. +1 year clock-skew restore (2027 backup restored when clock is 2026)
 upload_backup(p26,exported_2027)
 expect(p26.locator('#backup-actions')).to_be_visible()
 with p26.expect_navigation():
  p26.click('#backup-apply')
 assert p26.eval_on_selector_all('#yr option','opts => opts.map(o => o.value)')==['2027','2026','2025','2024','2023']
 assert p26.input_value('#yr')=='2027'
 assert p26.input_value('textarea')=='2027新起点'
 p26.select_option('#yr','2025')
 p26.locator('#steps button').first.click()
 assert p26.input_value('textarea')=='2025旧时光'

 # 2d. Simulated backup-save failure writes Chinese feedback to #backup-info without uncaught pageerror
 p26.click('#backup summary')
 p26.evaluate('''() => {
  window.__origCreateObjectURL = URL.createObjectURL
  URL.createObjectURL = function(){ throw new Error('simulated export failure') }
 }''')
 p26.click('#backup-save')
 expect(p26.locator('#backup-info')).to_contain_text('导出备份失败')
 expect(p26.locator('#backup-actions')).to_be_hidden()
 p26.evaluate('() => { URL.createObjectURL = window.__origCreateObjectURL }')

 # 2e. Previous-year restore via #backup-undo still works after +1 clock-skew restore
 p26.click('#backup-undo')
 expect(p26.locator('#backup-actions')).to_be_visible()
 with p26.expect_navigation():
  p26.click('#backup-apply')
 assert p26.input_value('#yr')=='2026'
 assert p26.input_value('textarea')=='2026收获'

 # 2f. Corrupt storage protection + 2027 backup recovery
 p26.evaluate("localStorage.setItem('year-v1', '{corrupt-json')")
 p26.reload()
 expect(p26.locator('#storage-guard')).to_be_visible()
 p26.click('#storage-open-backup')
 upload_backup(p26,exported_2027)
 expect(p26.locator('#backup-actions')).to_be_visible()
 with p26.expect_navigation():
  p26.click('#backup-apply')
 expect(p26.locator('#storage-guard')).to_have_count(0)
 assert p26.input_value('#yr')=='2027'
 assert p26.input_value('textarea')=='2027新起点'
 ctx2026.close()
 print('year rollover/compat/clock-skew/export-error/corrupt-recovery PASS')

 assert not errors,errors
 b.close()

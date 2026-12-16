from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for f in ['tools/index.html','tools/化自在工具箱.html',*sys.argv[1:]]:
  errors=[]
  t=b.new_page(offline=True,viewport={'width':375,'height':800})
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.set_default_timeout(4500)
  def go(i):
   t.goto(Path(f).resolve().as_uri()+'#'+str(i))
   t.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1]",arg=i)
  def run(*wanted,**fields):
   for k,v in fields.items():t.fill('#tool form [name='+k+']',str(v))
   t.locator('#tool form button').first.click()
   text=t.locator('#tool .result').last.inner_text()
   for value in wanted:assert value in text,(value,text[:450])
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  go(7)
  run('最长连休 2 天','1 条调班在查看区间外',start='2026-12-31',seq='早 夜 休',length=4,edits='2026-12-31 休\n2027-01-10 夜',**{'from':'2026-12-30'})
  with t.expect_download() as d:t.get_by_text('下载日历文件 (.ics)').click()
  data=d.value.path().read_bytes()
  assert data.count(b'BEGIN:VEVENT')==4 and b'DTEND;VALUE=DATE:20270103\r\n' in data
  run('有多条调班',edits='2026-12-31 休\n2026-12-31 白')
  run('2028-02-29',start='2028-02-28',edits='',length=3,**{'from':'2028-02-28'})
  go(8)
  run('应收 ¥0.33','已结清','2027-01-01（跨夜） · 第1班 · 00:00–00:01 · 1 分钟 × ¥10.00/时 → ¥0.16',data='2026-12-31 23:59 00:01 0 10',paid='0.33')
  run('重叠',data='2026-12-31 23:30 00:30 0 10\n2027-01-01 00:29 01:00 0 10')
  run('应收 ¥0.34','相差 ¥0.01',data='2026-12-31 23:59 00:01 1 10\n2027-01-01 00:00 00:01 0 10')
  go(9)
  run('可比 1 项','未计入比较 2 项','甲 ¥0.11 / 乙 ¥0.21','单位不同','乙方缺项',area='1.005',a='地板 ㎡ 1 0.11\n灯 个 3 20\n柜子 米 2 100',b='地板 M² 2 0.21\n灯 套 1 70')
  run('甲 ¥0.01 / 乙 ¥0.02',area='0.005',a='砖 平米 1 1',b='砖 m2 1 3')
  go(29)
  run('一次性还清','少付利息 ¥10.00','多支出 ¥2.00','剩余 0 期',p=1000,n=1,rate=12,extra=1000,charge=12)
  run('一次性费用临界值约 ¥10.00','支出不变',charge=10)
  run('少支出 ¥0.01',charge='9.99')
  run('多支出 ¥0.01',charge='10.01')
  run('缩短 3 期','常规月供 ¥75.00','常规月供 ¥100.00',p=1200,n=12,rate=0,extra=300,charge=0)
  run('提前还款不能超过本金',extra=1201)
  run('一次性费用设为 0',extra=0,charge=2)
  run('常规月供 ¥888.49','总利息 ¥661.85',p=10000,n=12,rate=12,extra=0,charge=0)
  assert not errors,errors
  print(f,'passed')
  t.close()
 b.close()

from pathlib import Path
from playwright.sync_api import sync_playwright
import pymupdf,sys,tempfile,subprocess
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for f in ['tools/index.html','tools/化自在工具箱.html',*sys.argv[1:],None]:
  t=b.new_page(offline=True,viewport={'width':375,'height':800})
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('dialog',lambda d:d.accept('-0.5') if d.type=='prompt' else d.accept())
  t.set_default_timeout(4000)
  def go(i):
   path=Path(f) if f else Path(tmp)/f'{i}.html'
   if not f:path.write_bytes(subprocess.check_output(['node','--input-type=module','-e',"import {bundle} from './shared/pack.mjs';process.stdout.write(bundle('tools',{},undefined,["+str(i)+"]))"]))
   t.goto(path.resolve().as_uri()+'#'+str(i))
   t.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1]",arg=i)
  def fill(**fields):
   for k,v in fields.items():t.fill('#tool form [name='+k+']',str(v))
  def run(**fields):
   fill(**fields);t.locator('#tool form button:not([type=button])').first.click()
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  def result():return t.locator('#tool .result').last.inner_text()
  go(11);run(open='2028-02-28',days=3,pack='2028-02-29')
  assert '2028-03-01' in result() and '提前 1 天' in result()
  run(pack='2028-02-27');assert '早于' in result()
  run(open='2028-02-29',days=1,pack='2028-02-29');assert '两项日期一致' in result() and '共 1 天' in result()
  run(open='2028-12-31',days=2,pack='');assert '按开封期限截止' in result() and '2029-01-01' in result()
  go(12);run(start='2025-12-31',end='2026-01-02',daily='确认用品',contact='PRIVATE812')
  assert '2 晚' in result() and result().count('确认用品')==3 and 'PRIVATE812' not in result()
  pdf=pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf')
  assert all('PRIVATE812' not in page.get_text() for page in pdf)
  assert '周三 · 送达日' in result() and '周五 · 接回日' in result()
  run(end='2025-12-31')
  assert '当天送接' in result() and result().count('确认用品')==1
  go(13);run(stock='小米 南瓜 鸡蛋 白饭',first='南瓜',avoid='鸡蛋')
  assert '南瓜小米粥' in result() and '已排除 · 鸡蛋' in result()
  assert '鸡蛋' not in result().split('早餐 · ')[1].split('本次未用')[0]
  t.locator('#tool form [name=only]').check()
  run(stock='小米 南瓜 鸡蛋 白饭')
  assert '南瓜小米粥' in result() and '未安排 · 午餐、晚餐' in result() and '缺料清单' not in result()
  run(stock='西红柿',first='',avoid='番茄')
  assert result().count('暂无匹配菜式')==3 and '暂无缺项' not in result()
  run(first='鸡蛋');assert '不能同时排除' in result()
  for n,fields in [(21,dict(room='厨房',list='杯子',private='PRIVATE812')),(23,dict(stock=3,weekly=7)),(24,dict(date='2024-02-29',method='蒸'))]:
   go(n);run(name='测试甲',**fields)
   if n==21:
    t.click('[data-op="stage:0"]')
    assert '已送达 1 箱' in result()
    doc=pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf')
    assert all('PRIVATE812' not in page.get_text() for page in doc)
   if n==23:
    t.click('[data-op="adjust:0"]')
    assert '库存 2.5' in result() and '11.5' in result()
   t.click('[data-op="del:0"]');run(name='测试乙',**fields)
   t.get_by_text('撤销删除 · 测试甲').click();t.reload()
   assert '测试甲' in result() and '测试乙' in result()
   if n==24:
    t.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('quota')}}")
    t.click('[data-op="del:0"]')
    assert '测试乙' in result() and '未保存' in t.inner_text('#storageStatus')
  t.reload();go(30);today=t.input_value('[name=date]')
  run(target=500,cup=250);run(date='2024-12-31',target=350,cup=350)
  assert '已完成个人计划' in result(),(result(),errors,t.inner_text('#storageStatus'))
  run(date='2025-01-01',target=200,cup=200)
  assert '达成个人计划 2 天' in result()
  assert '记录日均 275 毫升' in result()
  t.click('[data-op=undo]');assert '达成个人计划 1 天' in result()
  assert '记录日均 350 毫升' in result()
  t.reload();assert t.input_value('[name=target]')=='500' and '250 毫升' in result()
  assert not errors,errors
  print(f or 'single','ok',flush=True)
 b.close()

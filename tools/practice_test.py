from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,tempfile,sys
import pymupdf
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as p:
 ids=[5,14,15,16,25,28]
 b=p.chromium.launch(channel='msedge')
 for f in ['tools/index.html','tools/化自在工具箱.html',*sys.argv[1:],None]:
  t=b.new_page(offline=True,viewport={'width':375,'height':812})
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.set_default_timeout(4500)
  def go(i):
   path=Path(f) if f else Path(tmp)/f'{i}.html'
   if not f:path.write_bytes(subprocess.check_output(['node','--input-type=module','-e',"import {bundle} from './shared/pack.mjs';process.stdout.write(bundle('tools',{},undefined,["+str(i)+"]))"]))
   t.goto(path.resolve().as_uri()+'#'+str(i))
   t.wait_for_function('i=>document.querySelector("#title").textContent===titles[i-1]',arg=i)
  def fill(**fields):
   for key,v in fields.items():t.locator('#tool [name='+key+']').first.fill(str(v))
  def submit():t.locator('#tool form button:not([type=button])').first.click()
  def result():return t.locator('#tool .result').last.inner_text()
  go(5);t.click('#auto-blank');t.click('#recite')
  assert not t.is_visible('#tool textarea') and not t.is_visible('.solution')
  t.get_by_text('显示答案',exact=True).click();assert t.is_visible('.solution')
  t.click('#recite');assert not t.is_visible('.solution')
  go(14);fill(data='甲|红色\n乙|蓝色\n丙|白色',pick='2-3 3 1',batch=2)
  t.check('[name=review]');t.check('[name=answers]');submit()
  doc=pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf')
  assert len(doc)==3 and '蓝色' not in doc[0].get_text() and '蓝色' in doc[2].get_text()
  first,second,key=[''.join(p.get_text().split()) for p in doc]
  assert '再练第2题' in first and '再练第3题' in first and '再练第1题' in second
  assert all(s not in first+second for s in ['蓝色','白色','红色'])
  assert key.index('第1组·原题号2、3')<key.index('蓝色')<key.index('白色')<key.index('第2组·原题号1')<key.index('红色')
  t.uncheck('[name=answers]');submit()
  with pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf') as hidden:
   assert len(hidden)==2 and all(s not in p.get_text() for p in hidden for s in ['蓝色','白色','红色'])
  go(15);fill(job='青禾设计师',hide='青禾',s='青禾',t='研究',a='我们写了报告',r='反馈积极');submit()
  assert '青禾' not in result() and '亲自' in result() and '验收反馈' in result(),result()
  fill(job='青禾产品经理 test+cv@example.org',a='联系 +86 138-1234-5678',r='周期缩短到 5 天');submit()
  with pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf') as card:
   for output in [result(),''.join(p.get_text() for p in card)]:
    assert all(s not in output for s in ['青禾','example','5678'])
    assert all(s in ''.join(output.split()) for s in ['[手机]','[邮箱]','统计范围','5天'])
  t.uncheck('[name=mask]');submit()
  assert '138-1234-5678' in result() and 'example.org' in result() and '青禾' not in result()
  go(16);fill(text='第一\n第二段',sample='第一',time=2,pause=1);submit()
  assert '第 2 段 · 3 字 · 约 3.0 秒' in result(),result()
  assert '0:03.0 → 0:06.0' in result()
  fill(text='甲\n乙\n丙',target='62',pause='2',total='120');submit()
  assert all(s in result() for s in ['0:00.0 → 0:20.0','0:21.0 → 0:41.0','0:42.0 → 1:02.0','120.0 字/分钟','超时 60.0 秒'])
  go(25);t.evaluate("()=>{window.base=+new Date(2026,11,31,23,58,30);Date.now=()=>window.base}")
  fill(m0=1,m1=1,m2=1);submit()
  assert all(s in result() for s in ['23:59:30 结束','1月1日 00:00:30 结束','1月1日 00:01:30 结束'])
  for width in (320,375):
   t.set_viewport_size({'width':width,'height':800})
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.evaluate("()=>{window.base+=65000;document.dispatchEvent(new Event('visibilitychange'))}")
  assert '作答 · 0:55' in result(),result()
  t.click('[data-op=toggle]');t.reload();t.wait_for_selector('[data-op=toggle]')
  assert '已暂停' in result() and '0:55' in result()
  assert '恢复后 1:55' in result() and '已完成' in result() and '00:01:30' not in result()
  t.evaluate("()=>{window.base=+new Date(2027,0,1,8,0,0);Date.now=()=>window.base}")
  t.click('[data-op=toggle]')
  assert '08:00:55 结束' in result() and '08:01:55 结束' in result()
  t.evaluate("()=>{window.base+=55000;document.dispatchEvent(new Event('visibilitychange'))}")
  assert '检查 · 1:00' in result() and result().count('已完成')==2
  t.click('[data-op=toggle]')
  t.evaluate("()=>{window.originalSave=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')}}")
  t.click('[data-op=toggle]');assert '已暂停' in result()
  t.evaluate("()=>{Storage.prototype.setItem=window.originalSave}")
  t.click('[data-op=toggle]')
  t.evaluate("()=>{window.base+=60000;document.dispatchEvent(new Event('visibilitychange'))}")
  assert '计时结束' in result() and not t.locator('[data-op=toggle]').count()
  go(28);fill(text='更新到版本 2.5\n负责人：小林\n截止：下周五');submit()
  assert t.input_value('[name=task]')=='更新到版本 2.5' and t.input_value('[name=who]')=='小林' and t.input_value('[name=due]')=='下周五'
  t.check('#tool section input[type=checkbox]')
  t.fill('[name=who]','')
  t.get_by_text('定位待补信息',exact=True).click()
  assert t.evaluate('document.activeElement.name')=='who' and not t.is_checked('#tool section input[type=checkbox]')
  t.fill('[name=who]','小林')
  assert not t.get_by_text('定位待补信息',exact=True).is_visible()
  assert not errors,errors
  print(f or 'six single tools','pass',flush=True);t.close()
 b.close()

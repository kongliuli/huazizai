from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,subprocess
with tempfile.TemporaryDirectory() as temp,sync_playwright() as p:
 single=Path(temp)/'split.html'
 single.write_bytes(subprocess.check_output(['node','--input-type=module','-e',"import {bundle} from './shared/pack.mjs'; process.stdout.write(bundle('tools',{},undefined,[4]))"]))
 b=p.chromium.launch(channel='msedge')
 for source in [Path('tools/index.html'),Path('tools/化自在工具箱.html'),single]:
  t=b.new_page(offline=True,viewport={'width':375,'height':812})
  t.set_default_timeout(4000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('dialog',lambda d:d.accept())
  url=source.resolve().as_uri()
  def fill(key,v):t.fill('[name='+key+']',v)
  def bill():return t.evaluate("JSON.parse(localStorage.getItem('hzz:group-v1'))")
  def submit():t.click('#tool form button')
  def result():return t.inner_text('#tool .result')
  t.goto(url+'#4')
  assert bill() is None
  fill('names','桃子,梨子,阿木')
  t.click('#restart')
  assert bill()['names']==['桃子','梨子','阿木']
  fill('value','10.01');submit()
  assert '梨子 给 桃子 ¥3.34' in result() and '阿木 给 桃子 ¥3.33' in result(),result()
  t.click('[data-copy="0"]');t.check('[name=refund]');submit()
  assert '已结清' in result()
  t.check('[name=custom]');fill('part0','0');fill('part1','4');fill('part2','6');submit()
  assert len(bill()['bills'])==2 and '还差 ¥0.01' in t.inner_text('#portions')
  fill('part2','6.01');submit()
  assert bill()['bills'][-1]['shares']==[0,400,601] and '阿木 给 桃子 ¥6.01' in result()
  t.reload();t.click('[data-copy="2"]');t.check('[name=refund]');submit()
  assert '已结清' in result()
  t.click('[data-row="3"]');assert '已结清' not in result()
  t.get_by_text('撤销上次移除').click();assert '已结清' in result()
  baseline=bill()
  t.evaluate("()=>{Storage.prototype.setItem=()=>{throw new Error('quota')}}")
  fill('memo','保留这一笔');submit()
  assert bill()==baseline and '已结清' in result() and t.input_value('[name=memo]')=='保留这一笔'
  t.click('[data-row="0"]');assert bill()==baseline and '已结清' in result()
  t.reload()
  t.evaluate("localStorage.setItem('hzz:group-v1',JSON.stringify({names:['旧','新'],bills:[]}))")
  submit();assert bill()['names']==['旧','新'] and '已变化' in t.inner_text('#tool [role=alert]')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if source!=single:
   t.goto(url+'#2');fill('items','名片，1，0.05');fill('advance','50');fill('rush','0');fill('discount','0');submit()
   assert '预付款 50% · ¥0.03' in result() and '尾款 ¥0.02' in result()
   t.get_by_text('保存为新版本').click()
   t.evaluate("localStorage.setItem('hzz:quotes-v1','[]')")
   t.get_by_text('保存为新版本').click()
   assert t.evaluate("localStorage.getItem('hzz:quotes-v1')")== '[]'
   t.goto(url+'#1');fill('fixed','0');fill('price','5');submit()
   assert '收支持平' in result()
   fill('price','12');fill('fixed','180');submit()
   assert '保本量 26 份' in result()
  assert not errors,errors
  print(source.name,'passed')
  t.close()
 b.close()

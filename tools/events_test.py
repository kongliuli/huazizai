from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,subprocess,sys,re,io
from PIL import Image
import pymupdf
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for f in ['tools/index.html','tools/化自在工具箱.html',*sys.argv[1:],None]:
  t=b.new_page(offline=True,viewport={'width':375,'height':812})
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.set_default_timeout(6000)
  def go(i):
   path=Path(f) if f else Path(tmp)/f'{i}.html'
   if not f:path.write_bytes(subprocess.check_output(['node','--input-type=module','-e',"import {bundle} from './shared/pack.mjs';process.stdout.write(bundle('tools',{},undefined,["+str(i)+"]))"]))
   t.goto(path.resolve().as_uri()+'#'+str(i))
   t.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1]",arg=i)
  def fill(**fields):
   for k,v in fields.items():t.fill('#tool [name='+k+']',str(v))
  def submit(**fields):
   fill(**fields);t.locator('#tool form button:not([type=button])').first.click()
  def result():return t.locator('#tool .result').last.inner_text()
  def click(op):t.locator('[data-op="'+op+'"]').first.click()
  go(6);submit(size=9,courts=2,rounds=9,begin='23:50')
  assert t.locator('#tool .result .grid').inner_text().count('上场 8 次')==9,result()
  first=t.locator('.result .court-row').first.inner_text()
  fill(locked=1,excluded=9);t.get_by_text('重排未来轮次').click()
  assert t.locator('.result .court-row').first.inner_text()==first
  for row in t.locator('.result .court-row').all_inner_texts()[1:]:
   ids=[int(i) for m in re.findall(r'：(\d+)、(\d+) vs (\d+)、(\d+)',row) for i in m]
   assert sorted(ids)==list(range(1,9)),row
  fill(locked=2,excluded=8);t.get_by_text('重排未来轮次').click()
  assert '保留之前' in t.inner_text('#tool')
  go(17);submit(groups='甲 6\n乙 5\n丙 3\n丁 2\n戊 2\n己 2',capacity=10,limit=2)
  assert '未安排 0 人' in result() and '重新组合' in result(),result()
  submit(groups='甲 6\n甲 5');assert '重复' in result()
  submit(groups='甲 12\n乙 4');assert '超过单桌容量' in result()
  go(18);submit(data='1 托运 行李箱 20 1\n1 托运 小包 0.001 1\n2 托运 行李箱 19.999 1')
  assert '小包 × 1' in result() and '按本方案调整后均在限额内' in result()
  submit(data='1 随身 包 7.001 1');assert '仍超 0.001' in result()
  assert '同类转交无法解决' in result()
  submit(data='1 托运 箱子 18 1\n1 托运 书 2 1\n1 托运 茶 1 1')
  assert '托运 · 茶 × 1（1 kg）' in result() and '2 号托运调整后 1 kg' in result()
  submit(fixed='箱子、茶')
  assert '2 号托运调整后 2 kg' in result() and '1 号托运调整后 19 kg' in result()
  submit(fixed='箱子 茶 书')
  assert '仍超 1 kg' in result() and '→' not in result()
  go(22);t.select_option('[name=n]','1');t.select_option('[name=lead]','2');submit(goal=2)
  click('0');assert '青队 · 赛点' in result()
  click('1');assert '平分' in result() and '赛点' not in result()
  click('0');assert '青队 占先 · 赛点' in result()
  click('0');assert '青队 获胜' in result()
  click('undo');t.reload();assert '占先 · 赛点' in result()
  click('redo');assert '青队 获胜' in result() and '赛点' not in result()
  click('undo');click('1');assert '平分' in result() and '恢复上一分' not in result()
  t.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('quota')}}")
  click('1');assert '平分' in result() and '未保存' in t.inner_text('#storageStatus')
  t.reload()
  def png(n,color=(0,0,0,0)):
   buf=io.BytesIO();Image.new('RGBA',(200,400),color).save(buf,'PNG')
   return dict(name=f'{n}.png',mimeType='image/png',buffer=buf.getvalue())
  go(26);t.set_input_files('[name=photo]',png(1));t.wait_for_selector('.photo-frame canvas')
  t.select_option('[name=bg]','#438edb');submit(w=300,h=400,size=50)
  t.locator('#tool .result h3').wait_for(timeout=25000)
  assert '已达标' in result() and '编码质量' in result(),result()
  with t.expect_download() as dl:click('download')
  path=dl.value.path();im=Image.open(path)
  assert im.size==(300,400) and path.stat().st_size<=51200 and im.getpixel((150,200))[2]>200
  t.get_by_text('按原像素检查',exact=True).click()
  assert t.locator('img[alt=处理结果]').evaluate('i=>i.width===300&&i.height===400')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.get_by_text('适应窗口',exact=True).click()
  t.set_input_files('[name=photo]',png(2))
  t.wait_for_selector('.photo-frame canvas')
  assert not t.locator('[data-op=download]').count()
  submit(size=0.01);t.get_by_text('最低质量仍超出',exact=False).first.wait_for(timeout=30000)
  assert not t.locator('[data-op=download]').count()
  go(27);t.set_input_files('#tool input[type=file]',[png(10,'blue'),png(1,'red'),png(2,'lime')])
  t.wait_for_selector('[data-pages] section:nth-child(3)')
  click('sort');assert t.locator('[data-pages] p').all_inner_texts()==['1.png','2.png','10.png']
  click('turnAll');assert t.locator('[data-pages] canvas').evaluate_all('cs=>cs.every(c=>c.width===400&&c.height===200)')
  click('clear');t.click('#recoverPages');assert t.locator('[data-pages] section').count()==3
  doc=pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf');assert len(doc)==3,len(doc)
  assert '横向' in doc[0].get_text()
  t.get_by_label('仅打印图片',exact=False).check()
  with pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf') as plain:
   assert len(plain)==3 and all('横向' not in p.get_text() and '.png' not in p.get_text() for p in plain)
   for index,page in enumerate(plain):
    pix=page.get_pixmap()
    assert any((rgb:=pix.pixel(x,y))[index]>200 and sum(rgb)<320 for y in range(0,pix.height,10) for x in range(0,pix.width,10))
  assert not errors,errors
  print(f or 'single','ok',flush=True)
  t.close()
 b.close()

from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import sys,tempfile,subprocess
dest=Path(sys.argv[1]) if len(sys.argv)>1 else Path(tempfile.mkdtemp())
dest.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for source in ['tools/index.html','tools/化自在工具箱.html',None]:
  t=b.new_page(offline=True,viewport={'width':375,'height':800})
  t.set_default_timeout(20000)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)));t.on('dialog',lambda d:(print(d.message),d.accept()))
  t.add_init_script("""window.ink=[];const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText;
   proto.fillText=function(text,x,y,...more){
    const width=this.measureText(text).width;
    window.ink.push([text,x-(this.textAlign==='right'?width:this.textAlign==='center'?width/2:0),x+(this.textAlign==='right'?0:this.textAlign==='center'?width/2:width),y]);
    return paint.call(this,text,x,y,...more)
   }""")
  def go(i):
   path=Path(source) if source else dest/(str(i)+'.html')
   if source is None:
    path.write_bytes(subprocess.check_output(['node','--input-type=module','-e',"import {bundle} from './shared/pack.mjs';process.stdout.write(bundle('tools',{},undefined,["+str(i)+"]))"]))
   t.goto(path.resolve().as_uri()+'#'+str(i))
   t.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1]",arg=i)
  def submit(**fields):
   for k,v in fields.items():t.fill('#tool form [name='+k+']',str(v))
   t.locator('#tool form button:not([type=button])').first.click()
  def export(label,name):
   t.evaluate('window.ink=[]')
   with t.expect_download() as d:t.get_by_text(label,exact=True).first.click()
   out=dest/(name+'.png')
   d.value.save_as(out)
   im=Image.open(out);im.load()
   assert im.width==1080
   ink=t.evaluate('window.ink')
   for text,x,r,y in ink:assert x>=60 and r<=1020 and y<im.height-40,(text,x,r,y)
   return ''.join(q[0] for q in ink)

  go(7);submit(start='2028-02-01',seq='早 早 夜 夜 休 休',length='29',edits='2028-02-29 休',**{'from':'2028-02-01'})
  text=export('下载图片','轮班月历')
  ink=t.evaluate('window.ink')
  assert [s for s,*_ in ink if s.isdecimal()]==[f'{i:02}' for i in range(1,30)]
  assert next(x for s,x,r,y in ink if s=='01')==next(x for s,x,r,y in ink if s=='29')
  submit(start='2026-12-30',length=90,edits='',seq='早班值守 晚 休',**{'from':'2026-12-30'})
  t.evaluate('window.ink=[]')
  t.get_by_text('下载图片',exact=True).click()
  while not t.get_by_text('下一张',exact=True).is_disabled():t.get_by_text('下一张',exact=True).click()
  dates=[s for s,*_ in t.evaluate('window.ink') if s.isdecimal()]
  assert len(dates)==90 and dates[:3]==['30','31','01']
  t.get_by_text('关闭',exact=True).click()
  go(8);submit(data='2026-12-30 09:00 18:00 60 25\n2026-12-31 22:00 02:00 0 30',paid=200)
  text=export('下载图片','核薪单')
  assert '待收 ¥120.00' in text and '2027-01-01（跨夜）' in text
  assert all(s in text for s in ['09:00–17:00','22:00–24:00','00:00–02:00'])
  submit(data='2026-12-31 23:59 00:03 2 10\n2027-01-01 01:00 01:02 0 10',paid=0)
  text=export('下载图片','跨年核薪')
  assert all(s in text for s in ['23:59–24:00','00:00–00:01','01:00–01:02','¥0.17','¥0.16','¥0.66','¥0.67'])
  go(18);submit(data='1 托运 箱子 18 1\n1 托运 书本 3 1\n2 随身 背包 4 1')
  text=export('下载图片','行李限重')
  assert '超重 1 kg' in text and '剩余 3 kg' in text
  assert '1 号托运调整后 18 kg' in text and '2 号托运调整后 3 kg' in text
  go(30)
  for date,target,cup in [('2025-12-29',800,350),('2025-12-30',400,400),('2026-01-01',600,450),('2026-01-02',500,500)]:
   submit(date=date,target=target,cup=cup)
  text=export('下载七日记录','七日记录')
  assert '合计 1700 毫升 · 记录日均 425 毫升' in text
  assert '已记录 4 天 · 达成计划 2 天' in text and '350 / 800' in text and text.count('未记录')==4
  assert not errors,errors
  print(source or 'single tools','PASS',flush=True)
  t.close()
 b.close()

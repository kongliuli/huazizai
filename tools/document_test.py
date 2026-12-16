from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import sys,tempfile
dest=Path(sys.argv[1]) if len(sys.argv)>1 else Path(tempfile.mkdtemp())
dest.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for source in ['tools/index.html','tools/化自在工具箱.html']:
  t=b.new_page(offline=True,viewport={'width':375,'height':800})
  t.set_default_timeout(20000)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)));t.on('dialog',lambda d:(print(d.message),d.dismiss()))
  t.add_init_script("""window.ink=[];const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText;
   proto.fillText=function(text,x,y,...more){
    const width=this.measureText(text).width;
    window.ink.push([text,this.textAlign==='right'?x-width:x,this.textAlign==='right'?x:x+width,y]);
    return paint.call(this,text,x,y,...more)
   }""")
  def go(i):
   t.goto(Path(source).resolve().as_uri()+'#'+str(i))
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
  go(11);submit(name='云南日晒咖啡豆',open='2028-02-21',pack='2028-02-29',days=30,copies=24)
  card=export('下载图片','开封日期贴')
  assert all(x in card for x in ['截止日期　2028-02-29','按包装日期截止','含开封日共 9 天'])
  import pymupdf
  path=dest/'开封标签打印.pdf'
  t.pdf(path=path,format='A4',margin=dict(left='12mm',right='12mm',top='12mm',bottom='12mm'))
  with pymupdf.open(path) as pdf:
   content=[p.get_text() for p in pdf]
   print('labels',len(pdf),[page.count('咖啡豆') for page in content])
   assert sum(x.count('咖啡豆') for x in content)==24
   assert sum(''.join(x.split()).count('共9天') for x in content)==24
   assert all(x.count('咖啡豆')==x.count('2028-02-29') and x.count('咖啡豆') for x in content)
  go(12);submit(pet='小满',food='早晚各一份，餐后洗碗',routine='傍晚散步，回家擦脚',care='牵引绳与胸背带\n食盆、水碗和毛巾',daily='换清水\n发送散步照片',start='2027-05-01',end='2027-05-03',contact='PRIVATE555')
  t.locator('#tool section input').first.check()
  text=export('下载图片','寄养交接卡')
  assert 'PRIVATE555' not in text and '☑' in text and text.count('换清水')==3
  assert all(s in text for s in ['周六 · 送达日','周日 · 第 2 天','周一 · 接回日','3 天共 6 项日常照护','已完成 0 项'])
  t.locator('#tool section input').nth(2).check()
  assert '已完成 1 项' in export('下载图片','寄养进度')
  go(17);submit(groups='新郎家人 6\n新娘家人 5\n大学同学 3\n中学同学 2\n邻居 2\n同事 2',capacity=10,limit=2)
  image=export('下载图片','婚宴桌号表')
  assert '已全部入座' in image and '第 2 桌' in image
  submit(groups='亲友 15\n同事 8')
  image=export('下载图片','婚宴待排')
  assert '未安排 15 人' in image and '超过单桌容量' in image
  assert '至少拆成 2 组' in image and '未开 1 桌' in image
  submit(groups='甲 6\n乙 6\n丙 6')
  image=export('下载图片','整组加桌')
  assert all(s in image for s in ['未安排 6 人','已开桌空位 8 席','单桌最多可加 4 人','建议第 3 桌 · 丙 6人'])
  go(28);submit(text='校对春季画册，负责人：小林，截止周五\n整理现场照片，负责人：阿文，截止下周一\nPRIVATE999')
  for n in range(2):t.locator('#tool section [type=checkbox]').nth(n).check()
  image=export('导出已核对项','会议行动清单')
  assert 'PRIVATE999' not in image and '小林' in image and '阿文' in image
  assert not errors,errors
  print(source,'PASS',flush=True)
  t.close()
 b.close()

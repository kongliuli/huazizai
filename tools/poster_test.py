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
  go(2)
  submit(title='南岸书店 · 夏季活动设计',items='主视觉海报，1，1200\n书签插画，3，260\n社交平台预告图，2，180',advance=40,base='12345',notes='私人记录',terms='含印刷用 PDF 与网络发布用 PNG。',rush=0,discount=40)
  text=export('导出客户图','报价单')
  assert '¥2300.00' in text and '私人记录' not in text and '12345' not in text
  submit(title='春日装帧设计与摄影记录'*7,items='较长的项目名称'*10+'，2，350')
  assert '春日装帧设计与摄影记录'*7 in export('导出客户图','长标题')
  go(4);assert '¥180.00' in export('保存结算图','旅行分账')
  go(14);submit(data='写出一组互质的两位数。|SECRET\n用一句话说明什么是平行线。|ANSWER',space='2')
  text=export('下载图片','错题重练')
  assert 'SECRET' not in text and 'ANSWER' not in text
  t.check('[name=answers]');t.click('#tool form button[type=submit]')
  text=export('下载练习图','错题重练')
  assert 'SECRET' not in text and 'ANSWER' not in text
  assert 'SECRET' in export('单独下载答案图','答案测试')
  assert not errors,errors
  print(source,'PASS')
 b.close()

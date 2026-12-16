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
  t.fill('[name=batch]','1');t.check('[name=review]');t.check('[name=answers]');t.click('#tool form button[type=submit]')
  text=export('下载练习图','错题重练')
  assert 'SECRET' not in text and 'ANSWER' not in text
  assert '再练第 2 题' in text
  key=export('单独下载答案图','答案测试')
  assert key.index('第 1 组 · 原题号 1')<key.index('SECRET')<key.index('第 2 组 · 原题号 2')<key.index('ANSWER')
  go(3);submit(items='面粉，1kg，12，250g，300g\n黄油，200g，18，100g\n牛奶，1L，10，100ml，500ml')
  text=export('保存备料图','烘焙备料')
  assert '¥48.00' in text and '库存足够' in text
  go(21);submit(name='B07 · 餐具',room='厨房',list='陶瓷碗、汤勺、玻璃杯、茶壶、咖啡滤杯',private='PRIVATE999')
  text=export('下载公开标签','搬家标签')
  assert 'PRIVATE999' not in text and '咖啡滤杯' in text
  submit(name='A01',room='书房',list='书本',private='PRIVATE888')
  text=export('导出公开交接单（2 箱）','搬家交接')
  assert all(x in text for x in ['2 个房间','书房','厨房','咖啡滤杯','书本']) and 'PRIVATE' not in text
  t.fill('.record-search input','PRIVATE999')
  assert not t.locator('[data-entry]').count()
  t.fill('.record-search input','书房')
  text=export('导出公开交接单（1 箱）','书房交接')
  assert '书本' in text and '厨房' not in text and 'PRIVATE' not in text
  go(6);submit(rounds=3,begin='19:30',courts=2,roster='小林、小米、小乔、小陈、小宁、小方、小宇、小陶')
  assert '19:30' in export('保存排场图','羽毛球赛程')
  submit(rounds=30)
  t.evaluate('window.ink=[]');t.get_by_text('保存排场图').click()
  seen=[]
  while True:
   t.wait_for_selector('.poster-pages canvas')
   seen.extend(t.evaluate('ink.map(row=>row[0])'))
   if t.get_by_text('下一张',exact=True).is_disabled():break
   t.evaluate('window.ink=[]')
   t.get_by_text('下一张',exact=True).click()
  assert all(sum(s.startswith('第 '+str(i)+' 轮　') for s in seen)==1 for i in range(1,31))
  assert t.evaluate('document.querySelector(".poster-pages").scrollWidth<=innerWidth')
  with t.expect_download() as d:t.get_by_text('保存这张',exact=True).click()
  assert d.value.suggested_filename.endswith('-'+t.locator('.poster-pages span').inner_text().split('/')[-1].strip().zfill(2)+'.png')
  Image.open(d.value.path()).verify()
  t.get_by_text('关闭',exact=True).click()
  assert not errors,errors
  print(source,'PASS')
 b.close()

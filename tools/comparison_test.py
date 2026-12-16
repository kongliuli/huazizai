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

  go(9);submit(area=80,a='墙面 ㎡ 82 65\n电路 米 70 32\n灯 个 4 100',b='墙面 平米 81 60\n电路 米 75 36\n灯 套 2 80\n木门 扇 2 1200')
  text=export('下载图片','装修报价对照')
  assert all(x in text for x in ['乙比甲少 ¥120.00','单位不同','甲方缺项','¥7440.00','¥7320.00'])
  assert '1.61%' in text
  submit(a='灯 个 1 0',b='灯 个 1 10')
  assert '甲方为零，不计算比例' in export('下载图片','零基准')
  submit(a='灯 个 1 10',b='灯 个 1 10')
  assert '两份报价相同' in export('下载图片','同价')
  submit(a='开关 个 2 30',b='面板 套 1 50')
  assert '没有同单位可比项目' in export('下载图片','无可比项目')
  go(10);submit(goods='68 19.90',other=10,threshold=100,off=20,extra=15,options='13 6 6.1')
  text=export('下载图片','满减凑单')
  assert all(x in text for x in ['凑单少付 ¥5.00','¥92.90','¥90.00','备选组合'])
  assert '比直接购买少付 ¥7.90' in text and '比拟凑单方案少付 ¥2.90' in text
  submit(options='20')
  assert '比直接购买支出相同' in export('下载图片','等额')
  submit(options='21')
  assert '比直接购买多付 ¥1.00' in export('下载图片','多付')
  go(13);submit(stock='南瓜 小米 牛肉 鸡蛋 米饭',first='南瓜',avoid='鸡蛋',n=2)
  text=export('下载图片','一日三餐')
  assert '南瓜小米粥' in text and '鸡蛋' not in text.split('本次未用')[0]
  t.locator('#tool form [name=only]').check()
  submit(stock='南瓜 小米 鸡蛋 白饭')
  text=export('下载图片','仅用库存')
  assert '已安排 1/3 餐' in text and text.count('暂无匹配菜式')==2 and '鸡蛋' not in text.split('本次未用')[0]
  go(16);submit(text='PRIVATE\n第二段',sample='试读',time=2,pause=1,target=8)
  text=export('下载图片','口播时间表')
  assert 'PRIVATE' not in text and '约 7.0 秒' in text and '建议精简约 3 字' in text
  assert '0:00.0 → 0:04.9' in text and '0:05.9 → 0:08.0' in text and '超时 3.0 秒' in text
  go(19);submit(budget=100,coupon='1.18')
  text=export('下载比较图','促销底价')
  assert '¥53.27' in text and '¥108.00' in text
  assert '保本最多可发券 ¥1.17' in text and '券后整场亏损 ¥0.56' in text
  go(20);submit(count=3)
  text=export('下载比较图','寄件运费')
  assert '合寄计费重 12 kg' in text and '合寄比逐件寄省 ¥14.00' in text
  assert '¥57.00' in text and '单件计费重 4 kg' in text
  go(29);submit(extra=50000,charge=300)
  text=export('下载比较图','还款情境')
  assert '¥300.00' in text and '缩短期限' in text
  submit(p=1000,n=1,extra=1000,rate=12,charge=12)
  text=export('下载比较图','提前还清')
  assert '一次性费用临界值约 ¥10.00' in text
  assert '多支出 ¥2.00' in text and '一次性还清' in text
  assert not errors,errors
  print(source or 'single','PASS',flush=True)
  t.close()
 b.close()

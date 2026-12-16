from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import sys,tempfile,pymupdf
dest=Path(sys.argv[1]) if len(sys.argv)>1 else Path(tempfile.mkdtemp())
dest.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for source in ['tools/index.html','tools/化自在工具箱.html']:
  t=b.new_page(offline=True,viewport={'width':375,'height':800})
  t.set_default_timeout(20000)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)));t.on('dialog',lambda d:(print(d.message),d.accept()))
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
  go(1);submit(profit=480)
  text=export('保存出摊计划图','出摊计划')
  assert '¥380.00' in text and '目标销量 95 份' in text
  go(15);submit(job='PRIVATE项目助理',hide='PRIVATE',s='PRIVATE门店的新品交付延期。',t='我负责找出延期原因并调整排期。',a='我对照三家门店的交接记录，和团队一起合并了重复审批。',r='第二轮交付由 7 天缩短到 5 天。')
  text=export('下载图片','面试练习卡')
  assert 'PRIVATE' not in text and '某单位' in text and '亲自' in text
  submit(job='PRIVATE项目助理 13812345678',s='邮件 cv+test@example.org')
  text=export('下载图片','面试脱敏')
  assert all(s in text for s in ['[手机]','[邮箱]','统计范围']) and not any(s in text for s in ['PRIVATE','13812345678','example.org'])
  go(22);submit(goal=2)
  def point(op):t.click('[data-op="'+op+'"]')
  for side in '0010':point(side)
  assert '青队 · 赛点' in t.inner_text('#tool .result') and '橙队 · 局点' in t.inner_text('#tool .result')
  point('undo')
  for side in '100':point(side)
  text=export('保存赛果图','球局成绩单')
  assert '青队 获胜' in text and '第 3 局' in text
  point('undo')
  text=export('保存实时比分图','实时比分')
  assert '获胜' not in text and '第 3 局　1 : 0' in text
  assert '青队 · 赛点' in text
  go(24)
  submit(name='南瓜',date='2025-03-06',method='煮粥',notes='PRIVATE789')
  submit(name='南瓜',date='2025-03-01',method='蒸熟',notes='PRIVATE123')
  submit(name='土豆',date='2025-03-04',method='')
  text=export('导出公开记录（3 次）','食材汇总')
  assert '2 种食材' in text and '未记录做法' in text and 'PRIVATE' not in text
  t.fill('.record-search input','PRIVATE')
  assert not t.locator('[data-entry]').count()
  t.fill('.record-search input','南瓜')
  t.locator('[data-entry] summary').first.click()
  assert 'PRIVATE789' in t.inner_text('#tool .result')
  with pymupdf.open(stream=t.pdf(format='A4'),filetype='pdf') as pdf:
   printed=''.join(page.get_text() for page in pdf)
   assert '南瓜' in printed and 'PRIVATE' not in printed and '土豆' not in printed
  text=export('导出公开记录（2 次）','南瓜记录')
  assert text.index('蒸熟')<text.index('煮粥') and 'PRIVATE' not in text and '土豆' not in text
  go(23)
  for name,unit,stock,weekly in [('厨房纸','卷',1,2),('洗衣液','瓶',0,1),('咖啡豆','袋',4,1),('PRIVATE','份',1,1)]:
   submit(name=name,unit=unit,stock=stock,weekly=weekly)
  t.fill('#tool input[type=search]','厨')
  text=export('导出当前清单（1 项）','筛选补货单')
  assert '厨房纸' in text and '补 3 卷' in text and 'PRIVATE' not in text
  t.fill('#tool input[type=search]','')
  t.click('[data-op="del:0"]')
  text=export('导出当前清单（3 项）','家庭补货单')
  assert '库存足够' in text and 'PRIVATE' not in text
  t.clock.set_fixed_time('2027-01-01T12:00:00Z')
  submit(name='纸巾',unit='包',stock=14,weekly=7,advance=3)
  t.clock.set_fixed_time('2027-01-08T12:00:00Z')
  t.reload()
  t.fill('#tool input[type=search]','纸巾')
  info=t.inner_text('#tool .result')
  assert all(x in info for x in ['建议下单日 2027-01-12','预计用尽 2027-01-15','今日预计剩余 7 包','还需 7 包']),info
  text=export('导出当前清单（1 项）','提前补货')
  assert '补 7 包' in text and '2027-01-12' in text
  assert not errors,errors
  print(source,'PASS',flush=True)
  t.close()
 b.close()

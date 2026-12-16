from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for w,url in [(320,Path('tools/化自在工具箱.html').resolve().as_uri()),(1366,sys.argv[2] if len(sys.argv)>2 else Path('tools/index.html').resolve().as_uri())]:
  t=b.new_page(viewport={'width':w,'height':820},offline=url.startswith('file:'))
  t.add_init_script("""window.drawn=[];const old=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(...args){window.drawn.push(args[0]);return old.apply(this,args)}""")
  t.goto(url+'#4',timeout=60000)
  t.set_default_timeout(6500)
  t.fill('[name=names]','小满,阿晴,小舟')
  t.click('#restart')
  for who,amount,memo,refund in [(0,'300.01','民宿私密备注',False),(1,'180','晚餐',False),(0,'30','民宿退款',True)]:
   t.select_option('[name=who]',index=who)
   t.fill('[name=value]',amount);t.fill('[name=memo]',memo);t.set_checked('[name=refund]',refund)
   t.click('#tool form button')
  def get(i,show=False):
   box=t.locator('#tool .result details').nth(i)
   if not box.locator('summary').evaluate('e=>e.parentNode.open'):box.locator('summary').click()
   box.locator('[data-reveal]').set_checked(show)
   with t.expect_download() as d:box.locator('[data-statement]').click()
   text=d.value.path().read_text('utf-8-sig')
   if not show:
    assert '民宿' not in text and '晚餐' not in text
    d.value.save_as(out/f'对账{i}.txt')
   return text
  a,c,z=[get(i) for i in range(3)]
  assert '向 小舟 收取 ¥120.00' in a and '向 小舟 收取 ¥30.00' in c,(a,c)
  assert '转给 小满 ¥120.00' in z and '转给 阿晴 ¥30.00' in z,z
  assert '退回分摊 ¥10.00' in z
  box=t.locator('#tool .result details').last
  box.evaluate('e=>e.scrollIntoView()')
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.screenshot(path=str(out/f'split{w}.png'))
  with t.expect_download() as d:box.locator('[data-member]').click()
  d.value.save_as(out/'个人对账.png')
  canvas=t.evaluate("drawn.join('')")
  assert '民宿' not in canvas and '转给 小满' in canvas and '转给 阿晴' in canvas,canvas
  assert '民宿私密备注' in get(2,True)
  print(w,'PASS',flush=True)

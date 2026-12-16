from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for src in ['tools/index.html','tools/化自在工具箱.html',*sys.argv[1:]]:
  t=b.new_page(offline=True,viewport={'width':375,'height':812})
  t.set_default_timeout(4000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  def go(k):
   t.goto(Path(src).resolve().as_uri()+'#'+str(k))
   t.wait_for_function('i=>document.querySelector("#title").textContent===titles[i-1]',arg=k)
  def run(*expected,**fields):
   for k,v in fields.items():
    el=t.locator('#tool form [name='+k+']')
    if k in ('base','step'):el.select_option(str(v))
    else:el.fill(str(v))
   t.locator('#tool form button').first.click()
   text=t.inner_text('#tool')
   for value in expected:assert value in text,(value,text[-600:])
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  go(3)
  run('整炉成本 ¥24.00','采购预算 ¥12.00','预计剩余 250g')
  run('采购预算 ¥0.00','预计剩余 0g',items='面粉，1kg，12，250g，750g')
  run('采购预算 ¥24.00','预计剩余 999.999998g',items='面粉，1kg，12，333.333334g',order=24)
  run('库存单位与采购单位不符',items='面粉，1kg，12，250g，100ml')
  go(10)
  run('第 2 件 ¥6.00 + 第 3 件 ¥6.10','实付 ¥90.00',options='13 6 6.10')
  run('第 4 件 ¥12.10',options='13 6 6.1 12.1')
  run('仍差 ¥0.01',options='6 6.09')
  run('只考虑支出建议不凑单',options='25')
  go(19)
  run('保本售价 ¥46.74','最低售价 ¥52.18','至少 49 单','最低售价 ¥53.27',budget=100)
  run('保本最多可发券 ¥1.17','券后整场结余 ¥0.36',coupon='1.17')
  run('低于保本价','券后整场亏损 ¥0.56',coupon='1.18')
  run('商家券金额不能超过计划促销价',coupon=50)
  run('券后整场结余 ¥0.00','指定抽佣基数不变',coupon=1,base='fixed')
  run('比不发券少 ¥0.00',coupon=0)
  run('保本售价 ¥47.00','最低售价 ¥52.00','最低售价 ¥53.00',base='fixed')
  run('保本售价 ¥0.00',subsidy=90)
  run('最低售价 ¥100.00',base='sale',cost='0.01',pack=0,ship=0,fee='99.99',target=0,subsidy=0,budget=0)
  go(20)
  run('单件计费重 4 千克','运费合计 ¥57.00',count=3)
  run('单件计费重 4.5 千克','运费合计 ¥66.00',step='0.5',kg='4.000001')
  run('单件计费重 4.000001 千克','运费合计 ¥66.00',step=0)
  run('单件计费重 4 千克','运费合计 ¥57.00',kg=4)
  t.fill('[name=firstFee]','9.999')
  assert not t.inner_text('#tool .result') and not t.locator('#tool form').evaluate('e=>e.checkValidity()')
  assert not errors,errors
  print(src,'PASS',flush=True)
  t.close()
 b.close()

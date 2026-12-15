from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
root=Path(__file__).resolve().parents[1]
url=sys.argv[1] if len(sys.argv)>1 else (root/'apps/food/index.html').as_uri()
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 t=b.new_page(offline=url.startswith('file:'),viewport={'width':320,'height':810})
 t.set_default_timeout(7000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url,timeout=60000)
 t.click('#meals summary')
 assert not t.is_visible('#meal-month')
 for i,day in enumerate(['11-30','12-01','12-01','12-04','12-07','12-08','12-12','12-14']):
  t.select_option('#meal-dish',['重庆小面','牛肉锅贴','兰州牛肉面'][i%3])
  t.fill('#meal-date','2026-'+day)
  t.fill('#meal-place','不公开地点')
  if i==6:t.set_input_files('#meal-file',root/'exhibit/food-small.jpg')
  elif i:
   sample=t.evaluate('''n=>{
    const c=document.createElement('canvas'),g=c.getContext('2d')
    c.width=n%2?300:480;c.height=n%2?480:300
    g.fillStyle=['','#bc5639','#448683','#e9aa55','#b55769','#6c8063','#354056','#304957'][n]
    g.fillRect(0,0,c.width,c.height)
    g.translate(c.width/2,c.height/2)
    g.fillStyle='#fff6d6';g.beginPath();g.arc(0,0,112,0,7);g.fill()
    g.fillStyle='#43271a';g.font='bold 62px serif';g.textAlign='center'
    g.fillText(['','壹','贰','叁','肆','伍','陆','柒'][n],0,22)
    return c.toDataURL()
   }''',i)
   t.set_input_files('#meal-file',{'name':'fixture.png','mimeType':'image/png','buffer':base64.b64decode(sample.split(',')[1])})
  t.click('#meal-add')
 t.click('#meal-month')
 assert '7 餐 · 3 种菜 · 6 天' in t.inner_text('#report-count')
 def capture(name):
  t.locator('#report-save:enabled').wait_for()
  img=t.eval_on_selector('#meal-report canvas','c=>c.toDataURL()')
  with t.expect_download() as d:t.click('#report-save')
  assert d.value.path().read_bytes()==base64.b64decode(img.split(',')[1])
  if out:d.value.save_as(out/(name+'.png'))
  return t.eval_on_selector('#meal-report canvas','''src=>{
   const c=document.createElement('canvas');c.width=912;c.height=486
   c.getContext('2d').drawImage(src,84,422,912,486,0,0,912,486)
   return c.toDataURL()
  }''')
 default=capture('simple')
 t.check('#report-days')
 assert capture('calendar')!=default
 pics=t.locator('#report-pics button')
 assert pics.count()==7
 pics.first.click()
 center=capture('center')
 t.locator('#report-y').press('End')
 assert capture('bottom')!=center
 t.click('#report-reset')
 assert capture('center')==center
 for i in range(1,5):pics.nth(i).click()
 five=capture('five')
 t.click('#report-earlier')
 assert capture('shifted')!=five
 t.click('#report-later')
 assert capture('five')==five
 for i in range(5,7):pics.nth(i).click()
 assert t.locator('#report-pics [aria-pressed=true]').count()==6
 assert not t.is_checked('#report-days')
 wall=capture('wall')
 assert wall!=default
 t.locator('#report-x').press('Home')
 assert capture('left')!=wall
 t.click('#report-reset')
 assert capture('wall')==wall
 for w in [320,1366]:
  t.set_viewport_size({'width':w,'height':810})
  assert t.eval_on_selector('#meal-report','e=>e.scrollWidth<=e.clientWidth')
  if out:t.screenshot(path=str(out/f'ui{w}.png'))
 t.select_option('#report-month','2026-11')
 assert '1 餐 · 1 种菜 · 1 天' in t.inner_text('#report-count')
 assert pics.count()==0
 t.select_option('#report-month','2026-12')
 assert not t.is_checked('#report-days')
 assert capture('simple')==default
 assert not errors,errors
 print('MONTH PASS')

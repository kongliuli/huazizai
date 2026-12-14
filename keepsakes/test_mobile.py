from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 for slug,name in zip(['food','year','pet','book'],['吃货图鉴','年度总结','毛孩子成就','家庭回忆录']):
  f=Path(sys.argv[1])/(name+'.html') if len(sys.argv)>1 else root/'apps'/slug/'index.html'
  p.goto(f.resolve().as_uri())
  for w,h in [(320,640),(360,800),(375,812),(768,1024),(1280,800)]:
   p.set_viewport_size({'width':w,'height':h})
   p.evaluate('window.scrollTo(0,0)')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(slug,w)
   if w>920:
    assert p.is_visible('#preview-canvas')
    continue
   button=p.locator('#editor textarea' if slug=='year' else '#editor section button').first
   box=button.bounding_box()
   footer=p.locator('.stage-bar').bounding_box()
   print(slug,w,round(box['y']),round(footer['y']))
   assert box['y']+box['height']<=footer['y']
   assert p.locator('#make').bounding_box()['y']<h
   p.evaluate('window.scrollTo(0,document.body.scrollHeight)')
   assert p.locator('#backup summary').bounding_box()['y']<footer['y']
 assert not errors,errors
 b.close()

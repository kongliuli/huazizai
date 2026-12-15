"""Render the product gallery using real canvases. Default mode validates all published links."""
import base64,sys,html
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
build='--build' in sys.argv
online='--live' in sys.argv
assert not (build and online)
def url(path):
 return 'https://kongliuli.github.io/huazizai/'+path if online else (root/path).as_uri()

with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for k in ('itabag','photocard'):
  page=b.new_page(offline=not online,reduced_motion='reduce')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(12000)
  card=k=='photocard'
  dest=root/'products'/k
  links=[]
  if build:
   (dest/'themes').mkdir(exist_ok=True)
   page.goto(url('apps/'+k+'/index.html'))
   names=page.evaluate('HZZEditions.prints.map(item=>item.name)')
  else:
   page.goto(url('products/'+k+'/index.html'),wait_until='domcontentloaded')
   names=page.locator('#themes strong').all_text_contents()
   for w in [320,375,760,850,851,1366]:
    page.set_viewport_size({'width':w,'height':900})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,w)
    if w in [375,1366]:
     page.evaluate("document.querySelector('#themes').scrollIntoView()")
     page.evaluate("Promise.all([...document.querySelectorAll('#themes img')].map(i=>{i.loading='eager';return i.decode()}))")
     page.screenshot(path=str(root.parent/f'{k}-{w}.png'))
  assert len(names)==8
  for i,name in enumerate(names,1):
   href=f'../../apps/{k}/index.html?edition={i}'
   if build:page.goto(url(f'apps/{k}/index.html')+f'?edition={i}')
   else:page.locator('#themes a').nth(i-1).click()
   page.wait_for_selector('#card-themes[open]' if card else '#badge-themes[open]')
   assert page.inner_text('#print-title' if card else '#club-name')==name
   caption=page.evaluate('HZZEditions.prints['+str(i-1)+'].titles.slice(0,2).join(" · ")') if card else page.inner_text('#club-badge')
   page.click('#apply-series' if card else '#club-use')
   if not card:page.click('#btn-to-s4')
   source=page.locator('#series-preview' if card else '#card-img')
   source.wait_for()
   if build:
    encoded=source.evaluate("""async src=>{
     if(src.decode)await src.decode()
     const c=document.createElement('canvas');c.width=480;c.height=640
     const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,480,640)
     return c.toDataURL('image/webp',0.9).split(',')[1]
    }""")
    image=base64.b64decode(encoded)
    assert image[8:12]==b'WEBP'
    (dest/'themes'/f'{i}.webp').write_bytes(image)
    links.append(f'<a href="{href}"><img src="./themes/{i}.webp" width="480" height="640" alt="" loading="lazy"><strong>{html.escape(name)}</strong><small>{html.escape(caption)}</small></a>')
   else:
    page.go_back(wait_until='domcontentloaded')
  if build:
   path=dest/'index.html'
   s=path.read_text('utf8')
   title='挑一套，装进四张小卡' if card else '选一组徽章，试摆一只包'
   note='先看四张插画和题字，再决定用整套，还是换上自己的照片。' if card else '点开成品，试试不同阵型。进入排布后，还能替换徽章和调整层次。'
   a=s.index('<!-- themes:start -->');z=s.index('<!-- themes:end -->')
   body=f'<section id="themes" aria-labelledby="gallery-heading"><h2 id="gallery-heading">{title}</h2><p>{note}</p><div>'+ '\n'.join(links)+'</div></section>'
   path.write_text(s[:a]+'<!-- themes:start -->'+body+s[z:],encoding='utf8',newline='\n')
  assert not errors,errors
  print(k,len(names),'PASS',flush=True)
  page.close()
 b.close()

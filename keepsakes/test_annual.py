from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright,expect
import sys,pymupdf
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
path=out/'年度总结.html' if out else root/'apps/year/index.html'
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':375,'height':812})
 p.context.set_offline(True)
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(path.resolve().as_uri())
 answers=['出发','在海边的清晨，看见远处一艘船慢慢离开港口。','私密名字','学会用胶片相机拍照，第一次冲洗就留下了喜欢的照片。','私密往事','每周日早上，和朋友去逛花市。','谢谢自己，终于开始认真休息。','别着急，沿途还有许多风景。']
 for i,text in enumerate(answers):
  p.locator('#steps button').nth(i).click()
  p.fill('textarea',text)
 p.set_input_files('#photo',[root/'exhibit'/f'{s}-small.jpg' for s in ['food','year','book']])
 expect(p.locator('#pics img')).to_have_count(3)
 p.locator('#steps button').nth(1).click()
 original=p.input_value('textarea')
 hints=set()
 for _ in range(3):
  hints.add(p.inner_text('.year-hint'))
  p.click('#year-angle')
 assert len(hints)==3 and p.input_value('textarea')==original
 p.click('#annual')
 assert p.is_disabled('#annual-save')
 for i in [0,1,3,5,6,7]:
  p.locator('#annual-list input[name=answer]').nth(i).check()
 for i in [1,2]:p.locator('#annual-list input[name=picture]').nth(i).check()
 p.locator('#annual-list input[name=picture]').nth(2).uncheck()
 import base64
 p.click('#annual-postcard')
 assert p.locator('#chapter-id option').count()==6
 assert p.locator('#chapter-pic option').count()==2 and p.input_value('#chapter-pic')==''
 assert '2' not in p.locator('#chapter-id option').evaluate_all('opts=>opts.map(o=>o.value)')
 p.select_option('#chapter-id','1')
 for style in ['paper','night','photo']:
  if style=='photo':p.select_option('#chapter-pic','1')
  else:p.select_option('#chapter-theme',style)
  with p.expect_download() as card:p.click('#chapter-save')
  assert card.value.path().read_bytes()==base64.b64decode(p.eval_on_selector('#chapter-card canvas','c=>c.toDataURL()').split(',')[1])
  if out and '--sample' in sys.argv:card.value.save_as(out/(style+'.png'))
 import zipfile
 expected={}
 for value in p.locator('#chapter-id option').evaluate_all('opts=>opts.map(o=>o.value)'):
  p.select_option('#chapter-id',value)
  assert p.input_value('#chapter-pic')==('1' if value=='1' else '')
  expected[f'chapter-{int(value)+1:02}.png']=base64.b64decode(p.eval_on_selector('#chapter-card canvas','c=>c.toDataURL()').split(',')[1])
 with p.expect_download() as batch:p.click('#chapter-pack')
 with zipfile.ZipFile(batch.value.path()) as z:
  assert z.namelist()==list(expected) and not z.testzip()
  for key,value in expected.items():assert z.read(key)==value,key
 if out and '--sample' in sys.argv:batch.value.save_as(out/'年度手记-六章示例.zip')
 p.click('#chapter-back')
 styles=[]
 for style in ['paper','night']:
  p.select_option('#annual-style',style)
  expect(p.locator('#annual-print')).to_be_enabled()
  assert p.evaluate("document.querySelector('#annual-panel').scrollWidth<=document.querySelector('#annual-panel').clientWidth")
  with p.expect_download() as dl:p.click('#annual-save')
  f=Path(tmp)/'sample.html';dl.value.save_as(f)
  text=f.read_text(encoding='utf8')
  assert not any(v in text for v in ['私密','<script','blob:','localStorage'])
  assert text.count('data:image/jpeg')==1
  encoded=p.evaluate('''photos.map(im=>{const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0);return c.toDataURL("image/jpeg",.9)})''')
  assert [v in text for v in encoded]==[False,True,False]
  q=b.new_page(viewport={'width':360,'height':780})
  q.context.set_offline(True)
  q.goto(f.as_uri())
  assert q.evaluate('document.images[0].naturalWidth>0 && document.documentElement.scrollWidth<=360')
  assert q.locator('article p').all_text_contents()==[v for v in answers if '私密' not in v]
  styles.append(q.evaluate('getComputedStyle(document.body).backgroundColor'))
  pdf=q.pdf(prefer_css_page_size=True,print_background=True)
  with pymupdf.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)>=2 and all(pg.get_text().strip() for pg in doc)
   assert '风景' in doc[-1].get_text()
  if out and '--sample' in sys.argv:
   (out/('年度手记-虚构样刊-'+style+'.html')).write_bytes(f.read_bytes())
  q.close()
 assert styles[0]!=styles[1]
 p.click('#annual-close');p.click('#annual')
 assert p.is_disabled('#annual-save')
 assert not errors,errors
 b.close()
 print('ANNUAL PASS')

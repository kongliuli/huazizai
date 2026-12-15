from playwright.sync_api import sync_playwright
import pymupdf as pdf
from pathlib import Path
import tempfile
dest=Path(tempfile.mkdtemp(prefix='hzz-print-'))
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for source in ['tools/index.html','tools/化自在工具箱.html']:
  t=b.new_page(offline=True);t.set_default_timeout(3500)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  def go(i):
   t.goto(Path(source).resolve().as_uri()+'#'+str(i))
   t.wait_for_function('i=>document.querySelector("#title").textContent===titles[i-1]',arg=i)
  def make(name):
   raw=t.pdf(format='A4',margin=dict(top='14mm',bottom='14mm',left='16mm',right='16mm'))
   doc=pdf.open(stream=raw,filetype='pdf')
   result=[page.get_text().replace(' ','').replace('\n','') for page in doc]
   print(name,len(result),result[0][:45],flush=True)
   if name:(dest/(name+'.pdf')).write_bytes(raw)
   return result
  go(2)
  t.fill('[name=base]','23456');t.fill('[name=notes]','PRIVATE900');t.fill('[name=terms]','PUBLIC800')
  t.click('#tool form button')
  q=make('quote')
  assert len(q)==1 and 'PUBLIC800' in q[0] and not any(k in q[0] for k in ['PRIVATE','23456','内部','清除'])
  t.fill('[name=terms]','new')
  assert 'PUBLIC800' not in make('')[0]
  go(5);t.click('#auto-blank')
  assert len(make(''))==1
  t.check('#tool input[type=checkbox]')
  assert len(make('practice'))==2
  go(14);t.fill('[name=data]','First | SECRET01\nNext | SECRET02')
  t.click('#tool form button')
  assert 'SECRET' not in make('')[0]
  t.check('[name=answers]');t.click('#tool form button')
  pages=make('review')
  assert len(pages)==2 and 'SECRET' not in pages[0] and 'SECRET02' in pages[1]
  t.on('dialog',lambda d:d.accept())
  for i in [14,*range(7,14),*range(15,19)]:
   go(i)
   for j in range(3):
    t.select_option('#tool > div.no-print select',str(j))
    t.get_by_role('button',name='填入这份模板').click()
    t.click('#tool form button[type=submit]')
    assert t.locator('#tool section .result:not([role=alert])').count()==1,(i,j)
    t.evaluate('window.dispatchEvent(new Event("beforeprint"))')
    assert t.locator('.paper-only section').count()>0,(i,j)
    t.get_by_role('button',name='恢复填入前的内容').click()
    if i==14:assert 'SECRET02' in make('')[1]
  print('36 templates passed')
  go(28);t.fill('[name=text]','PUBLIC800\nPRIVATE900');t.click('#tool form button')
  t.locator('#tool section input[type=checkbox]').first.check()
  q=make('meeting')
  assert 'PUBLIC800' in q[0] and 'PRIVATE900' not in q[0]
  t.locator('[name=who]').first.fill('new')
  assert 'PUBLIC800' not in make('')[0]
  assert not errors,errors
 b.close()

from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,zipfile,subprocess,json
import sys
root=Path(sys.argv[1]).resolve()
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 t=b.new_page(offline=True,viewport={'width':1280,'height':860})
 t.set_default_timeout(20000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('console',lambda e:print(e.text[:140]) if e.type=='error' else None)
 t.goto((root/'交付配置中心.html').as_uri())
 print(t.inner_text('#summary'),errors)
 assert t.locator('#choices input').count()==30
 for w in [320,375,768,1280]:
  t.set_viewport_size({'width':w,'height':850})
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 options=t.locator("#examples option").count()
 for i in range(options):
  if i<options-1:t.select_option('#examples',str(i))
  else:
   t.select_option('#examples','0');t.click('#none');t.fill('#query','报名照');t.click('#all')
   t.check('#photocard');t.check('#itabag')
   t.fill('#brand','暮色画室');t.fill('#namespace','dusk')
   t.select_option('[id="itabag.designs"]','memory')
  with t.expect_download() as d:t.click('#config')
  cfg=d.value.path()
  with t.expect_download() as d:t.click('#download')
  with tempfile.TemporaryDirectory() as temp:
   with zipfile.ZipFile(d.value.path()) as z:
    assert not z.testzip()
    z.extractall(temp)
   subprocess.run(['node','shared/delivery.mjs','verify',str(cfg),temp],check=True)
   t.set_input_files('#file',Path(temp,'manifest.json'))
   t.locator('#status').filter(has_text='已载入').wait_for()
   t.locator('summary').click()
   t.set_input_files('#verify',list(Path(temp).iterdir()))
   t.locator('#status').filter(has_text='校验通过').wait_for()
   Path(temp,'index.html').write_text('changed')
   t.set_input_files('#verify',list(Path(temp).iterdir()))
   t.locator('#status').filter(has_text='文件不一致').wait_for()
   t.locator('summary').click()

 print(errors)
 assert not errors
 b.close()

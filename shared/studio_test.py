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
   with t.expect_download() as pair:t.click('#export-kit')
   with zipfile.ZipFile(pair.value.path()) as kit:
    assert not kit.testzip() and len(kit.namelist())==2
    code=pair.value.suggested_filename.removesuffix('-kit.zip')
    assert kit.read(code+'.zip')==d.value.path().read_bytes()
    check=kit.read(code+'-check.html')
   subprocess.run(['node','shared/delivery.mjs','verify',str(cfg),temp],check=True)
   t.set_input_files('#file',Path(temp,'manifest.json'))
   t.locator('#status').filter(has_text='已载入').wait_for()
   t.locator('summary').click()
   t.set_input_files('#verify',list(Path(temp).iterdir()))
   t.locator('#status').filter(has_text='校验通过').wait_for()
   if i in (0,options-1):
    with t.expect_download() as receipt:t.click('#receipt')
    with tempfile.TemporaryDirectory() as folder:
     page=Path(folder,'receipt.html')
     receipt.value.save_as(page)
     assert page.read_bytes()==check
     assert page.stat().st_size<20000
     tab=b.new_page(offline=True)
     tab.on('pageerror',lambda e:errors.append(str(e)))
     tab.goto(page.as_uri())
     tab.set_input_files('#files',list(Path(temp).iterdir()))
     tab.locator('#state').filter(has_text='核验通过').wait_for()
     tab.set_viewport_size({'width':320,'height':800})
     assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
     tab.set_input_files('#folder',temp)
     tab.locator('#state').filter(has_text='文件夹 · 核验通过').wait_for()
     nested=Path(temp,'误放')
     nested.mkdir()
     target=Path(temp,'index.html')
     copy=nested/'index.html'
     target.rename(copy)
     tab.set_input_files('#folder',temp)
     tab.locator('#state').filter(has_text='文件夹 · 发现 2 项异常').wait_for()
     assert '误放/index.html' in tab.inner_text('#rows')
     assert '缺少文件' in tab.inner_text('#rows')
     copy.rename(target)
     nested.rmdir()
     target.write_bytes(b'X'+target.read_bytes()[1:])
     extra=Path(folder,'extra.txt')
     extra.write_text('extra')
     tab.set_input_files('#files',[f for f in Path(temp).iterdir() if f.name!='manifest.json']+[extra])
     tab.locator('#state').filter(has_text='发现 3 项异常').wait_for()
     assert all(msg in tab.inner_text('#rows') for msg in ['清单外文件','内容不同','缺少文件'])
     tab.close()
   Path(temp,'index.html').write_text('changed')
   t.set_input_files('#verify',list(Path(temp).iterdir()))
   t.locator('#status').filter(has_text='文件不一致').wait_for()
   t.locator('summary').click()

 print(errors)
 assert not errors
 b.close()

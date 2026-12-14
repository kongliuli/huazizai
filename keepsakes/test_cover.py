from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':320,'height':640})
 p.set_default_timeout(4000)
 p.context.set_offline(True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((out/'年度总结.html' if out else root/'apps/year/index.html').resolve().as_uri())
 def export():
  with p.expect_download() as dl:p.click('#cover-export')
  buf=dl.value.path().read_bytes()
  assert buf[16:24]==bytes.fromhex('00000438000005a0')
  return buf
 p.click('#cover-launch')
 original=export()
 p.click('#cover-close')
 p.fill('textarea','私密内容不进入封面')
 p.set_input_files('#photo',[root/'exhibit'/f'{s}-small.jpg' for s in ['book','food']])
 expect(p.locator('#pics img')).to_have_count(2)
 p.click('#cover-launch')
 assert original==export()
 assert p.evaluate('document.querySelector("#cover-studio").scrollWidth<=document.querySelector("#cover-studio").clientWidth')
 p.select_option('#cover-photo','1')
 photo=export()
 assert photo!=original
 p.fill('#cover-focus','10')
 assert export()!=photo
 p.select_option('#cover-photo','-1')
 p.fill('#cover-focus','50')
 p.fill('#cover-title','沿途的光，和回家的路')
 for mode in ['paper','night']:
  p.select_option('#cover-mode',mode)
  buf=export()
  assert buf!=original
  if out:(out/('年度封面-'+mode+'.png')).write_bytes(buf)
 p.click('#cover-close')
 p.select_option('#yr','2025')
 p.click('#cover-launch')
 assert p.locator('#cover-photo option').count()==1
 assert not p.input_value('#cover-title')
 assert not errors,errors
 print('COVER PASS')
 b.close()

from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys,json
root=Path(__file__).resolve().parents[1]
path=Path(sys.argv[1])/'毛孩子成就.html' if len(sys.argv)>1 else root/'apps/pet/index.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':360,'height':820})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(4000)
 p.goto(path.resolve().as_uri())
 def add(date,text):
  p.fill('#mile-date',date)
  p.fill('#mile-text',text)
  p.click('#add-mile')
 def rows():return p.locator('.mile-row span').all_text_contents()
 p.fill('#nick','小满')
 add('2024-08-15','第一次坐高铁')
 add('2023-07-01','第一次去海边')
 add('2023-07-01','第一次去海边')
 p.reload()
 assert rows()==['2023-07-01 · 第一次去海边','2024-08-15 · 第一次坐高铁']
 p.locator('.mile-row button').first.click()
 assert len(rows())==1
 p.get_by_text('撤销',exact=True).click()
 assert len(rows())==2
 p.click('#new-pet')
 assert not rows()
 p.fill('#nick','小白')
 add('2025-01-02','学会开门')
 p.select_option('#pet-select','0')
 assert len(rows())==2 and '学会开门' not in p.inner_text('#mile-list')
 p.select_option('#pet-select','1')
 assert rows()==['2025-01-02 · 学会开门']
 assert p.evaluate('document.documentElement.scrollWidth<=360')
 p.click('#backup summary')
 with p.expect_download() as dl:p.click('#backup-save')
 backup=json.loads(dl.value.path().read_bytes())
 def restore():
  p.set_input_files('#backup-load',{'name':'pet.json','mimeType':'application/json','buffer':json.dumps(backup).encode()})
  with p.expect_navigation():p.click('#backup-apply')
 p.locator('.mile-row button').first.click()
 restore()
 assert rows()==['2025-01-02 · 学会开门']
 p.click('#backup summary')
 for pet in backup['data']['pets']:del pet['milestones']
 restore()
 assert not rows() and p.input_value('#nick')=='小白'
 assert not errors,errors
 b.close()
 print('MILESTONES PASS')

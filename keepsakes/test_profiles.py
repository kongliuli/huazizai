from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
path=Path(sys.argv[1])/'毛孩子成就.html' if len(sys.argv)>1 else root/'apps/pet/index.html'
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge')
    p=b.new_page(viewport={'width':360,'height':800})
    p.set_default_timeout(4000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(path.resolve().as_uri())
    p.evaluate("""localStorage.setItem('pet-v1',JSON.stringify({name:'桔子',date:'2020-01-01',items:['睡成一个圈'],custom:['追过流星']}))""")
    p.reload()
    assert '2 枚' in p.inner_text('#count')
    p.set_input_files('#photo',root/'exhibit/pet-small.jpg')
    p.wait_for_selector('#pics img')
    p.click('#new-pet')
    assert not p.input_value('#nick') and not p.input_value('#date')
    assert p.is_disabled('#make') and not p.locator('#pics img').count()
    p.fill('#nick','小白')
    p.fill('#date','2024-08-15')
    p.fill('#custom-pet','学会接飞盘')
    p.click('#add-pet')
    p.reload()
    assert p.input_value('#nick')=='小白' and '1 枚' in p.inner_text('#count')
    p.evaluate("""() => {window.loadDownsampled=async()=>{await new Promise(r=>window.finishPhoto=r);return new Image()}}""")
    p.set_input_files('#photo',root/'exhibit/pet-small.jpg')
    p.select_option('#pet-select','0')
    p.evaluate('finishPhoto()')
    assert p.locator('#pics img').count()==0
    assert p.input_value('#date')=='2020-01-01' and '追过流星' in p.inner_text('#custom-list')
    assert '学会接飞盘' not in p.inner_text('#custom-list')
    p.select_option('#pet-select','1')
    assert p.input_value('#date')=='2024-08-15' and '学会接飞盘' in p.inner_text('#custom-list')
    assert p.evaluate('document.documentElement.scrollWidth<=360')
    assert not errors,errors
    b.close()
    print('PET PROFILES PASS')

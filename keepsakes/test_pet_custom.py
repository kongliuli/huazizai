from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
path=Path(sys.argv[1])/'毛孩子成就.html' if len(sys.argv)>1 else root/'apps/pet/index.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True)
    page=browser.new_page(viewport={'width':390,'height':844})
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""window.ink=[];const fill=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(t,x,y,...args){
      window.ink.push([t,y]);return fill.call(this,t,x,y,...args)
    }""")
    page.goto(path.resolve().as_uri())
    def add(text):
        page.fill('#custom-pet',text)
        page.click('#add-pet')
    add('一起看过流星')
    add('一起看过流星')
    add('睡成一个圈')
    page.reload()
    assert '1 枚爪印' in page.inner_text('#count')
    assert page.is_enabled('#make')
    page.click('#custom-list button')
    assert page.is_disabled('#make')
    page.get_by_text('撤销',exact=True).click()
    labels=['一起看过流星']+['一起看过流星雨的那个夜晚真的好开心呀第'+str(i)+'次' for i in range(7)]
    for label in labels[1:]:add(label)
    add('超出上限')
    assert page.locator('.custom-pet-row').count()==8
    for tab in page.locator('#editor nav button').all():
        tab.click()
        page.locator('#tools button').first.click()
    assert '32 枚爪印' in page.inner_text('#count')
    page.set_input_files('#photo',root/'exhibit/pet-small.jpg')
    page.wait_for_selector('#pics img')
    page.evaluate('window.ink=[]')
    page.click('#make')
    ink=dict(page.evaluate('window.ink'))
    for text in labels+page.evaluate('all'):
        assert 840<ink[text]<1320,text
    assert '独家故事主角 · 32 枚爪印' in ink
    assert page.evaluate('document.documentElement.scrollWidth<=390')
    with page.expect_download() as dl:page.click('#save')
    assert dl.value.path().read_bytes()[16:24]==bytes.fromhex('00000438000005a0')
    assert not errors,errors
    browser.close()
    print('CUSTOM PET PASS')

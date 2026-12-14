from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,json
root=Path(__file__).resolve().parents[1]
pagefile=Path(sys.argv[1])/'家庭回忆录.html' if len(sys.argv)>1 else root/'apps/book/index.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    errors=[]
    a,b=[browser.new_page(viewport={'width':width,'height':844}) for width in (390,360)]
    for page in (a,b):
        page.set_default_timeout(4000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(pagefile.resolve().as_uri())
        page.click('#more details summary')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert '收音机' in a.inner_text('#cue')
    questions=set()
    for tab in a.locator('#editor nav button').all():
        tab.click()
        for _ in range(3):
            questions.add(a.inner_text('#cue'))
            a.click('#next-cue')
    assert len(questions)==15
    a.locator('#editor section button').first.click()
    assert '上过网吧' in a.inner_text('#cue')
    def add(page,author,place,story):
        page.fill('#author',author)
        page.fill('#place',place)
        page.fill('#note',story)
        page.click('#put')
    def relay(sender,receiver):
        with sender.expect_download() as d:sender.click('#send')
        data=d.value.path().read_bytes()
        receiver.set_input_files('#read',{'name':'family.json','mimeType':'application/json','buffer':data})
        expect(receiver.locator('#notes p')).to_have_count(len(json.loads(data)['notes']))
    add(a,'外婆','老家堂屋','夏天晚上\n一起乘凉')
    relay(a,b)
    add(b,'甲'*12,'乙'*18,'丙'*500)
    relay(b,a)
    a.reload()
    assert a.locator('#notes p span').all_text_contents()==['[老家堂屋] 外婆说：夏天晚上\n一起乘凉','['+'乙'*18+'] '+'甲'*12+'说：'+'丙'*500]
    assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    browser.close()
    print('FAMILY INTERVIEW PASS')

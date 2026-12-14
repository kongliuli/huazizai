from pathlib import Path
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[1]/'apps/food/index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    errors=[]
    a,b=[browser.new_page(viewport={'width':360,'height':780}) for _ in range(2)]
    for page in (a,b):
        page.set_default_timeout(3500)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        page.locator('#dinner summary').first.click()
        page.locator('#editor section button').first.click()
    a.locator('#editor section button').nth(1).click()
    b.locator('#editor section button').nth(2).click()
    code=b.input_value('#myMenu')
    a.fill('#theirMenu',code)
    assert '都吃过 1 道 · 合计尝过 3 道' in a.inner_text('#results')
    assert a.locator('#results details p').all_text_contents()[:3]==['糖葫芦','臭豆腐','烤冷面']
    assert a.evaluate('document.documentElement.scrollWidth<=360')
    before=a.inner_text('#results>p')
    a.get_by_text('换一道',exact=True).click()
    assert before!=a.inner_text('#results>p')
    a.locator('#editor section button').nth(2).click()
    assert '都吃过 2 道' in a.inner_text('#results')
    a.fill('#theirMenu',code[:-1]+('0' if code[-1]!='0' else '1'))
    assert '有误' in a.inner_text('#results')
    for i in range(5):
        b.locator('#editor nav button').nth(i).click()
        b.locator('#tools button').first.click()
    a.fill('#theirMenu',b.input_value('#myMenu'))
    assert '合计尝过 100 道' in a.inner_text('#results')
    a.reload()
    assert not a.input_value('#theirMenu')
    assert not errors,errors
    browser.close()
    print('MENU PASS')

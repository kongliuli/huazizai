"""Offline storage policy and mobile rendering smoke checks."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge")
    for source in ["tools/index.html", "tools/化自在工具箱.html"]:
        for mode in ["auto", "host", "local"]:
            page = browser.new_page(offline=True, viewport={"width": 375, "height": 760})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.set_default_timeout(5000)
            page.add_init_script("""
                Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}});
                window.HZZ_PROFILE={storage:{'tools.23':'%s'}}
            """ % mode)
            url = Path(source).resolve().as_uri()
            page.goto(url + "#23")
            if mode == "auto":
                page.fill('#tool [name=name]', '纸巾')
                page.click('#tool form button:not([type=button])')
                page.wait_for_selector('[data-entry]')
                page.goto(url + "#22")
                page.wait_for_selector('#tool [name=goal]')
                page.goto(url + "#23")
                page.wait_for_selector('[data-entry]')
                assert "本页保留" in page.inner_text('#storageScope')
                page.reload()
                assert page.locator('[data-entry]').count() == 0
            else:
                assert "暂时无法打开记录" in page.inner_text('#tool')
                assert "未切换" in page.inner_text('#storageScope')
                assert not page.locator('#tool form').count()
            for i in (range(1,31) if mode == "auto" else [22,19,23]):
                page.goto(url + "#" + str(i))
                page.wait_for_function("i=>document.querySelector('#title').textContent===titles[i-1] && document.querySelector('#tool').children.length",arg=i)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (source,mode,i)
            assert not errors,errors
            page.close()
            print(source,mode,'PASS')
    browser.close()

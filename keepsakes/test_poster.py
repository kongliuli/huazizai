from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 p=b.new_page(viewport={'width':390,'height':844}); p.set_default_timeout(5000); errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(Path('apps/food/index.html').resolve().as_uri());p.locator('.tabs button').first.click();p.locator('#tools button').first.click();p.wait_for_function("coverImg && coverImg.naturalWidth > 0");p.click('#make');p.wait_for_selector('dialog[open]')
 with p.expect_download() as d:p.click('#save')
 path=d.value.path();data=Path(path).read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n';assert data[16:24]==bytes.fromhex('00000438000005a0');assert not errs,errs
 print('POSTER PASS',len(data));b.close()

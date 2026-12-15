"""Build the eight-page booklet using the same editor and canvas as the website."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from html import escape
import pymupdf
import sys

root=Path(__file__).resolve().parents[1]
destination=root/'exhibit/film-stories.pdf'
online='https://kongliuli.github.io/huazizai/apps/film/'
base=online if '--live' in sys.argv else (root/'apps/film/index.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    page=b.new_page(offline=base.startswith('file:'),viewport={'width':375,'height':812})
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base)
    stories=page.evaluate('window.filmStories')
    assert len(stories)==8
    pages=[]
    for n,story in enumerate(stories,1):
        page.goto(base+f'?story={n}')
        page.wait_for_selector('#story-library[open]')
        assert page.inner_text('#selected-title')==story['name']
        page.click('#use-samples')
        page.click('#save')
        with page.expect_download() as d:page.click('#download')
        raw=d.value.path().read_bytes()
        assert raw.startswith(b'\x89PNG')
        jpg=page.evaluate("document.getElementById('poster').toDataURL('image/jpeg',.91)")
        page.click('#closeResult')
        assert len(story['frames'])==4
        frames=''.join('<li>'+escape(text)+'</li>' for text in story['frames'])
        pages.append(f"""<section>
        <img src="{jpg}">
        <header><b>{n:02}　{escape(story['name'])}</b><a href="{online}?story={n}">打开这一卷 ↗</a></header>
        <p>{escape(story['note'])}</p><ol>{frames}</ol>
        <footer>化自在　／　胶卷档案袋　 ·　四格拍摄清单<span>{n:02}　/　08</span></footer></section>""")
    assert not errors,errors
    if '--live' not in sys.argv:
        page=b.new_page()
        page.set_content("""<!doctype html><meta charset=utf-8><title>胶卷档案袋 · 八卷样片与拍摄清单</title>
        <style>
        @page{size:A4;margin:0}
        *{box-sizing:border-box}body{margin:0;color:#293e3c;font:12pt/1.55 "Microsoft YaHei",sans-serif}
        section{background:#faf6ed;height:296mm;padding:9mm 16mm 7mm;break-after:page;position:relative}
        section:last-child{break-after:auto}
        img{display:block;width:132mm;height:176mm;margin:auto;box-shadow:0 5px 20px #42322424}
        header,footer{display:flex;align-items:center;justify-content:space-between}
        header{margin-top:6mm;border-bottom:1px solid #c6b49c;padding-bottom:2mm}
        b{font:700 19pt "Microsoft YaHei"}a{color:#864224;font-size:11pt;text-decoration:none}
        p{margin:3mm 0;color:#535750}
        ol{display:grid;grid-template-columns:1fr 1fr;gap:3mm 6mm;margin:0;padding:0;list-style:none;counter-reset:step}
        li{padding-left:10mm;position:relative;counter-increment:step}
        li:before{position:absolute;left:0;content:counter(step,decimal-leading-zero);font:bold 14pt Georgia;color:#94502d}
        footer{position:absolute;bottom:7mm;left:16mm;right:16mm;border-top:1px solid #c6b49c;padding-top:2mm;font-size:10pt;color:#696253}
        </style>"""+''.join(pages))
        page.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
        assert page.evaluate("[...document.querySelectorAll('ol')].every(e=>e.getBoundingClientRect().bottom<e.nextElementSibling.getBoundingClientRect().top)")
        raw=page.pdf(print_background=True,prefer_css_page_size=True)
    else:
        raw=page.request.get('https://kongliuli.github.io/huazizai/exhibit/film-stories.pdf').body()
        assert raw==destination.read_bytes()
    with pymupdf.open(stream=raw,filetype='pdf') as doc:
        assert len(doc)==len(stories)
        for n,(sheet,story) in enumerate(zip(doc,stories),1):
            text=''.join(sheet.get_text().split())
            assert all(''.join(x.split()) in text for x in [story['name'],*story['frames']]),n
            assert any(link.get('uri')==online+f'?story={n}' for link in sheet.get_links())
    if '--live' not in sys.argv:destination.write_bytes(raw)
    print('Verified',len(stories),'pages, 32 prompts and 8 links',len(raw))
    b.close()

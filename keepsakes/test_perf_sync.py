from pathlib import Path
import json, sys
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]) if len(sys.argv) > 1 else None

def app_url(slug, cn_name):
    return (out / (cn_name + '.html') if out else root / 'apps' / slug / 'index.html').resolve().as_uri()

def launch_browser(pw):
    try:
        return pw.chromium.launch(channel='msedge')
    except Exception:
        return pw.chromium.launch()

INSTRUMENT = '''
window.__perf = { setItem: 0, posterRenders: 0, medalCanvases: 0 };
const origSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function(k, v) {
    window.__perf.setItem++;
    return origSetItem.call(this, k, v);
};
const origCreate = Document.prototype.createElement;
Document.prototype.createElement = function(tag, ...args) {
    const node = origCreate.call(this, tag, ...args);
    if (String(tag).toLowerCase() === 'canvas') {
        window.__perf.medalCanvases++;
    }
    return node;
};
const origFillText = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function(...args) {
    if (this.canvas && this.canvas.id === 'preview-canvas' && args[0] === '化自在 · 生活纪念册') {
        window.__perf.posterRenders++;
    }
    return origFillText.apply(this, args);
};
'''

food_photo = 'data:image/jpeg;base64,/9j/' + ('A' * 59800)
food_seed = json.dumps({
    'items': ['糖葫芦', '臭豆腐', '烤冷面'],
    'collection': [],
    'meals': [
        {'dish': '糖葫芦', 'date': f'2026-01-{(i % 28) + 1:02d}', 'place': f'小店{i}', 'note': '好吃', 'photo': food_photo}
        for i in range(50)
    ],
}, ensure_ascii=False)

book_photo = 'data:image/jpeg;base64,/9j/' + ('A' * 179800)
book_notes = [f'外婆说：第{i}段家庭往事' for i in range(15)]
book_seed = json.dumps({
    'name': '外婆家',
    'items': ['听收音机', '用过粮票'],
    'notes': book_notes,
    'storyPhotos': [{'note': n, 'src': book_photo, 'caption': f'照片{i}'} for i, n in enumerate(book_notes)],
    'storyDates': ['1980年代'] * 15,
}, ensure_ascii=False)

def dispatch_chars(page, selector, text):
    return page.evaluate('''([sel, str]) => {
        const el = document.querySelector(sel);
        el.focus();
        el.value = '';
        const times = [];
        for (const ch of str) {
            el.value += ch;
            const t0 = performance.now();
            el.dispatchEvent(new Event('input', { bubbles: true }));
            times.push(performance.now() - t0);
        }
        return times;
    }''', [selector, text])

with sync_playwright() as pw:
    browser = launch_browser(pw)
    errors = []

    # 1. Typing 20 chars in #find and switching tabs produces 0 setItem, 0 renderPoster, 0 medal canvases
    for vp in ({'width': 360, 'height': 800}, {'width': 1280, 'height': 900}):
        p = browser.new_page(viewport=vp)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.context.set_offline(True)
        p.add_init_script(f'localStorage.setItem("food-v1", {json.dumps(food_seed)});')
        p.add_init_script(INSTRUMENT)
        p.goto(app_url('food', '吃货图鉴'))
        p.wait_for_timeout(100)
        p.evaluate('window.__perf = { setItem: 0, posterRenders: 0, medalCanvases: 0 }')
        durations = dispatch_chars(p, '#find', '火锅烤鸭麻辣香锅小龙虾煎饼果子肉夹馍生煎')
        p.wait_for_timeout(400)
        perf = p.evaluate('window.__perf')
        assert perf['setItem'] == 0, (vp, perf)
        assert perf['posterRenders'] == 0, (vp, perf)
        assert perf['medalCanvases'] == 0, (vp, perf)
        p95 = sorted(durations)[int(len(durations) * 0.95)]
        assert p95 < 16.0, f'food #find p95 too slow: {p95:.2f}ms'
        # Tab switch should also not trigger sync / persistence / poster / medals
        p.locator('#editor nav button').nth(1).click()
        p.wait_for_timeout(400)
        perf_tab = p.evaluate('window.__perf')
        assert perf_tab['setItem'] == 0 and perf_tab['posterRenders'] == 0 and perf_tab['medalCanvases'] == 0, perf_tab
        p.close()

    # 2. Rapid typing in #nick (book) and year textarea coalesces to 1 setItem after pause, and flushes on hide/unload
    p = browser.new_page(viewport={'width': 1280, 'height': 900})
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.context.set_offline(True)
    p.add_init_script(f'localStorage.setItem("book-v1", {json.dumps(book_seed)});')
    p.add_init_script(INSTRUMENT)
    p.goto(app_url('book', '家庭回忆录'))
    p.wait_for_timeout(100)
    p.evaluate('window.__perf = { setItem: 0, posterRenders: 0, medalCanvases: 0 }')
    durations = dispatch_chars(p, '#nick', '外婆家的老院子春夏秋冬时光记忆故事集锦')
    assert p.evaluate('window.__perf.setItem') == 0
    p.wait_for_timeout(450)
    perf_book = p.evaluate('window.__perf')
    assert perf_book['setItem'] == 1, perf_book
    assert perf_book['posterRenders'] <= 2, perf_book
    # Immediate flush on visibilitychange -> hidden
    p.evaluate('window.__perf.setItem = 0')
    dispatch_chars(p, '#nick', '新家名')
    assert p.evaluate('window.__perf.setItem') == 0
    p.evaluate('''() => {
        Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
    }''')
    assert p.evaluate('window.__perf.setItem') == 1
    assert json.loads(p.evaluate('localStorage.getItem("book-v1")'))['name'] == '新家名'
    # Flush before backup export
    dispatch_chars(p, '#nick', '备份名')
    p.click('#backup summary')
    with p.expect_download() as dl:
        p.click('#backup-save')
    exported = json.loads(dl.value.path().read_bytes())
    assert exported['data']['name'] == '备份名'
    p.close()

    # Year textarea: coalesce to 1 write after pause + flush on pagehide/beforeunload (reload)
    p = browser.new_page(viewport={'width': 1280, 'height': 900})
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.context.set_offline(True)
    p.add_init_script(INSTRUMENT)
    p.goto(app_url('year', '年度总结'))
    p.wait_for_timeout(100)
    p.evaluate('window.__perf = { setItem: 0, posterRenders: 0, medalCanvases: 0 }')
    dispatch_chars(p, 'textarea', '这一年学会了慢慢生活也记住了很多温暖的瞬间')
    assert p.evaluate('window.__perf.setItem') == 0
    p.wait_for_timeout(450)
    assert p.evaluate('window.__perf.setItem') == 1
    # Type and reload immediately (before 280ms debounce fires) to verify unload flush
    dispatch_chars(p, 'textarea', '立即刷新也保存')
    p.reload()
    assert p.input_value('textarea') == '立即刷新也保存'
    p.close()

    # 3. Mobile 360x800: toggling 10 dishes invokes renderPoster 0 times until #make is clicked,
    #    clicking #make renders 1080x1440 PNG, and crossing above 920px triggers repaint.
    # 4. Opening #medals or #dinner after toggling dishes reflects accurate canvases, #medal-count, #myMenu, #results.
    p = browser.new_page(viewport={'width': 360, 'height': 800})
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.context.set_offline(True)
    p.add_init_script(INSTRUMENT)
    p.goto(app_url('food', '吃货图鉴'))
    p.wait_for_timeout(150)
    assert p.evaluate('window.__perf.posterRenders') == 0
    assert p.evaluate('window.__perf.medalCanvases') == 0
    assert p.locator('#medal-grid canvas').count() == 0

    for i in range(10):
        p.locator('#editor section button').nth(i).click()
    p.wait_for_timeout(100)
    assert p.evaluate('window.__perf.posterRenders') == 0
    assert p.evaluate('window.__perf.medalCanvases') == 0
    expect(p.locator('#medal-count')).to_have_text('1 / 11')
    assert p.locator('#medal-grid canvas').count() == 0

    # Clicking #make renders complete 1080x1440 poster PNG
    p.click('#make')
    assert p.evaluate('window.__perf.posterRenders') == 1
    with p.expect_download() as dl:
        p.click('#save')
    assert dl.value.path().read_bytes()[16:24] == bytes.fromhex('00000438000005a0')
    p.click('#back')

    # Opening #medals renders the 11 medal canvases accurately
    p.click('#medals summary')
    expect(p.locator('#medal-grid canvas')).to_have_count(11)
    assert p.evaluate('window.__perf.medalCanvases') == 11
    expect(p.locator('#medal-count')).to_have_text('1 / 11')

    # Dinner panel: open #dinner, verify #myMenu and #results update
    p.click('#dinner summary')
    my_code = p.input_value('#myMenu')
    assert my_code.startswith('F1-')
    p.fill('#theirMenu', my_code)
    expect(p.locator('#results')).to_contain_text('都吃过 10 道 · 合计尝过 10 道')
    # Close #dinner, toggle 1 more dish, verify #results does not rebuild while closed, then open and verify update
    p.click('#dinner summary')
    p.locator('#editor section button').nth(10).click()
    assert '都吃过 10 道 · 合计尝过 10 道' in p.locator('#results').text_content()
    p.click('#dinner summary')
    expect(p.locator('#results')).to_contain_text('都吃过 10 道 · 合计尝过 11 道')

    # Crossing above 920px triggers a fresh poster repaint when dirty
    p.evaluate('window.__perf.posterRenders = 0')
    p.set_viewport_size({'width': 1280, 'height': 900})
    p.wait_for_timeout(150)
    assert p.evaluate('window.__perf.posterRenders') == 1

    p.close()
    assert not errors, errors
    browser.close()

print('PERF SYNC PASS')

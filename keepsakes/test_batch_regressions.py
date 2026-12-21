from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json, math, sys

root = Path(__file__).resolve().parents[1]
apps = ['food', 'pet', 'year', 'book']


def parse_rgb(color: str):
    color = color.strip()
    if color.startswith('rgba('):
        parts = [float(x.strip()) for x in color[5:-1].split(',')]
        return parts[:3], parts[3]
    if color.startswith('rgb('):
        parts = [float(x.strip()) for x in color[4:-1].split(',')]
        return parts[:3], 1.0
    raise ValueError(f'Unexpected color: {color}')


def blend(fg, alpha, bg):
    return [fg[i] * alpha + bg[i] * (1 - alpha) for i in range(3)]


def rel_lum(rgb):
    def ch(v):
        s = v / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])


def contrast_ratio(fg_str: str, bg_str: str) -> float:
    fg, a = parse_rgb(fg_str)
    bg, _ = parse_rgb(bg_str)
    eff = blend(fg, a, bg) if a < 1.0 else fg
    l1, l2 = rel_lum(eff), rel_lum(bg)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def test_quota_restore_fallback(browser):
    p = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.context.set_offline(True)
    p.goto((root / 'apps/book/index.html').as_uri())
    p.fill('#nick', '旧家园')
    p.fill('#author', '外婆')
    p.fill('#note', '旧故事内容')
    p.click('#put')
    p.click('#backup summary')
    with p.expect_download() as dl:
        p.click('#backup-save')
    old_backup = json.loads(dl.value.path().read_bytes())

    # Prepare an incoming backup with different content
    incoming = json.loads(json.dumps(old_backup))
    incoming['data']['name'] = '新家园'
    incoming['data']['notes'] = ['妈妈说：新的恢复记录内容']
    incoming['data']['storyDates'] = ['']
    incoming['data']['storyPhotos'] = []

    p.set_input_files('#backup-load', {
        'name': 'incoming.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(incoming).encode()
    })
    expect(p.locator('#backup-actions')).to_be_visible()

    # Simulate tight quota: writing both book-v1 and book-v1-before-restore exceeds quota,
    # but removing book-v1-before-restore allows writing book-v1 at 1x peak usage.
    p.evaluate('''() => {
        const origSet = Storage.prototype.setItem;
        const origGet = Storage.prototype.getItem;
        Storage.prototype.setItem = function(k, v) {
            if (k === 'book-v1' && origGet.call(this, 'book-v1-before-restore') !== null) {
                throw new DOMException('QuotaExceededError', 'QuotaExceededError');
            }
            return origSet.call(this, k, v);
        };
    }''')

    with p.expect_navigation():
        p.click('#backup-apply')

    assert p.input_value('#nick') == '新家园'
    p.click('#backup summary')
    expect(p.locator('#backup-undo')).to_be_hidden()
    expect(p.locator('#backup-info')).to_contain_text('未保留恢复前的本地撤销副本')
    assert not errors, errors
    p.close()
    print('QUOTA FALLBACK PASS')


def test_memoir_perf_and_debounce(browser):
    p = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.context.set_offline(True)
    p.goto((root / 'apps/book/index.html').as_uri())

    # Seed 5 stories with photos
    p.evaluate('''() => {
        const cv = document.createElement('canvas');
        cv.width = 640; cv.height = 480;
        const g = cv.getContext('2d');
        g.fillStyle = '#335544'; g.fillRect(0, 0, 640, 480);
        g.fillStyle = '#e5b271'; g.fillRect(80, 80, 480, 320);
        const src = cv.toDataURL('image/jpeg', 0.85);
        const notes = [];
        const storyPhotos = [];
        for (let i = 0; i < 5; i++) {
            const note = `外婆说：第${i+1}段家庭往事。`;
            notes.push(note);
            storyPhotos.push({ note, src, caption: `原题注${i+1}` });
        }
        localStorage.setItem('book-v1', JSON.stringify({
            items: [], name: '石榴巷', notes, storyPhotos,
            storyDates: notes.map(() => '1990年'), profiles: [], projects: []
        }));
    }''')
    p.reload()
    p.click('#edition')
    p.wait_for_function("!document.getElementById('edition-print').disabled")
    p.click('#family-wall summary')
    p.check('#wall-add')
    p.wait_for_function("!document.getElementById('edition-print').disabled")

    # Verify live preview uses blob: URLs rather than duplicating base64 data URLs
    preview_srcs = p.evaluate('''() => {
        const doc = document.querySelector('#edition-modal iframe').contentDocument;
        return Array.from(doc.querySelectorAll('figure img, .gallery img')).map(img => img.src);
    }''')
    assert len(preview_srcs) == 10 and all(s.startswith('blob:') for s in preview_srcs), preview_srcs

    # Mark first #wall-picks button node identity & instrument srcdoc/setItem/revokeObjectURL
    p.evaluate('''() => {
        window.__wallBtn0 = document.querySelector('#wall-picks button');
        window.__srcdocCount = 0;
        window.__setItemCount = 0;
        window.__revoked = [];
        const frame = document.querySelector('#edition-modal iframe');
        const desc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'srcdoc');
        Object.defineProperty(frame, 'srcdoc', {
            get() { return desc.get.call(this); },
            set(v) { window.__srcdocCount++; return desc.set.call(this, v); }
        });
        const origSet = Storage.prototype.setItem;
        Storage.prototype.setItem = function(k, v) { window.__setItemCount++; return origSet.call(this, k, v); };
        const origRevoke = URL.revokeObjectURL.bind(URL);
        URL.revokeObjectURL = function(u) { window.__revoked.push(u); return origRevoke(u); };
    }''')

    # Type 20 characters into caption input -> zero srcdoc rebuilds, wall DOM kept, live preview patched
    p.evaluate('''() => {
        const inp = document.querySelector('#edition-list input[type=text]');
        inp.value = '';
        for (let i = 0; i < 20; i++) {
            inp.value += String.fromCharCode(0x4e00 + i);
            inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }''')
    # Also type in binding fields
    p.click('#binding summary')
    p.fill('#binding-title', '新书名测试')
    p.fill('#binding-editor', '林编者')
    p.fill('#binding-line', '寄给未来的一句话')

    p.wait_for_timeout(450)
    state = p.evaluate('''() => {
        const doc = document.querySelector('#edition-modal iframe').contentDocument;
        return {
            srcdocCount: window.__srcdocCount,
            setItemCount: window.__setItemCount,
            wallSameNode: document.querySelector('#wall-picks button') === window.__wallBtn0,
            wallAlt: document.querySelectorAll('#wall-picks img')[1]?.alt || '',
            coverTitle: doc.querySelector('section.cover h1')?.textContent || '',
            coverLine: doc.querySelector('section.cover .message')?.textContent || '',
            coverEditor: doc.querySelector('section.cover footer')?.textContent || '',
            figcaption: doc.querySelector('figure figcaption')?.textContent || '',
            galleryText: doc.querySelector('.gallery a span')?.textContent || ''
        };
    }''')
    assert state['srcdocCount'] == 0, state
    assert state['setItemCount'] == 1, state
    assert state['wallSameNode'] is True, state
    assert len(state['wallAlt']) == 20, state
    assert state['coverTitle'] == '新书名测试', state
    assert state['coverLine'] == '寄给未来的一句话', state
    assert '林编者' in state['coverEditor'], state
    assert len(state['figcaption']) == 20, state
    assert state['wallAlt'] in state['galleryText'], state

    # Verify immediate #edition-save flushes pending caption & embeds inline base64 data URLs with zero <script> and zero blob:
    p.evaluate('''() => {
        const inp = document.querySelector('#edition-list input[type=text]');
        inp.value = '立即导出题注';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
    }''')
    with p.expect_download() as dl:
        p.click('#edition-save')
    exported = dl.value.path().read_text('utf8')
    assert '立即导出题注' in exported
    assert '新书名测试' in exported
    assert 'data:image/jpeg;base64,' in exported
    assert 'blob:' not in exported
    assert '<script' not in exported

    # Verify quota failure rollback on caption flush
    p.evaluate('''() => {
        window.__origSet2 = Storage.prototype.setItem;
        Storage.prototype.setItem = function() { throw new Error('quota'); };
        const inp = document.querySelector('#edition-list input[type=text]');
        inp.value = '会失败的题注';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('blur'));
    }''')
    assert p.locator('#edition-list input[type=text]').first.input_value() == '立即导出题注'
    expect(p.locator('#edition-list [role=status]').first).to_contain_text('原记录已保留')
    p.evaluate('() => { Storage.prototype.setItem = window.__origSet2; }')

    # Verify blob URLs revoked on modal.onclose
    p.click('#edition-close')
    p.wait_for_function('window.__revoked.filter(u => u.startsWith("blob:")).length >= 1')
    revoked = p.evaluate('() => window.__revoked.filter(u => u.startsWith("blob:")).length')
    assert revoked >= 1, revoked
    assert not errors, errors
    p.close()
    print('MEMOIR PERF & DEBOUNCE PASS')


def test_craft_themes_and_a11y(browser):
    desktop_metrics = {}
    for slug in apps:
        for vp_name, vp in [('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 390, 'height': 844})]:
            p = browser.new_page(viewport=vp)
            console_errors = []
            page_errors = []
            failed_reqs = []
            p.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
            p.on('pageerror', lambda e: page_errors.append(str(e)))
            p.on('requestfailed', lambda r: failed_reqs.append(r.url))
            p.context.set_offline(True)
            p.goto((root / 'apps' / slug / 'index.html').as_uri())

            # Zero horizontal overflow
            overflow = p.evaluate('document.documentElement.scrollWidth > window.innerWidth')
            assert not overflow, f'{slug} {vp_name} horizontal overflow'

            # Accessible names on all <dialog> elements in DOM
            unnamed_dialogs = p.evaluate('''() => {
                return Array.from(document.querySelectorAll('dialog')).filter(d => {
                    const label = (d.getAttribute('aria-label') || '').trim();
                    const by = (d.getAttribute('aria-labelledby') || '').trim();
                    return !label && !by;
                }).map(d => d.id || d.outerHTML.slice(0, 60));
            }''')
            assert not unnamed_dialogs, f'{slug} unnamed dialogs: {unnamed_dialogs}'

            # Accessible names on all visible inputs/textareas/selects
            unnamed_inputs = p.evaluate('''() => {
                const els = Array.from(document.querySelectorAll('input, textarea, select'));
                return els.filter(el => {
                    if (el.hidden || el.type === 'hidden') return false;
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                    const label = (el.getAttribute('aria-label') || '').trim();
                    const by = (el.getAttribute('aria-labelledby') || '').trim();
                    const hasLabel = el.labels && el.labels.length > 0;
                    return !label && !by && !hasLabel;
                }).map(el => el.id || el.outerHTML.slice(0, 80));
            }''')
            assert not unnamed_inputs, f'{slug} {vp_name} unnamed inputs: {unnamed_inputs}'

            # Contrast check on card ink & muted text against card background
            colors = p.evaluate('''() => {
                const card = document.querySelector('.card');
                const h1 = document.querySelector('.intro-head h1');
                const intro = document.querySelector('#intro');
                const header = document.querySelector('header.topbar');
                return {
                    bodyBg: getComputedStyle(document.body).backgroundColor,
                    cardBg: getComputedStyle(card).backgroundColor,
                    cardRadius: getComputedStyle(card).borderRadius,
                    h1Color: getComputedStyle(h1).color,
                    h1Size: parseFloat(getComputedStyle(h1).fontSize),
                    introColor: getComputedStyle(intro).color,
                    headerHeight: Math.round(header.getBoundingClientRect().height)
                };
            }''')
            cr_h1 = contrast_ratio(colors['h1Color'], colors['cardBg'])
            cr_muted = contrast_ratio(colors['introColor'], colors['cardBg'])
            assert cr_h1 >= 4.5, f'{slug} h1 contrast {cr_h1:.2f} < 4.5'
            assert cr_muted >= 4.5, f'{slug} muted contrast {cr_muted:.2f} < 4.5'

            if vp_name == 'desktop':
                desktop_metrics[slug] = colors
                # Keyboard activation of #preview-canvas
                canvas = p.locator('#preview-canvas')
                assert canvas.get_attribute('tabindex') == '0'
                assert canvas.get_attribute('role') == 'button'
                assert (canvas.get_attribute('aria-label') or '').strip()
                canvas.focus()
                p.keyboard.press('Enter')
                expect(p.locator('#toast')).to_contain_text('先勾选或填写内容')

                # Focus-visible outline check via Tab navigation
                p.keyboard.press('Tab')
                outline_ok = p.evaluate('''() => {
                    const el = document.activeElement;
                    if (!el) return false;
                    const cs = getComputedStyle(el);
                    return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
                }''')
                assert outline_ok, f'{slug} missing focus-visible outline'

                # Capture desktop screenshot
                p.evaluate('window.scrollTo(0, 0)')
                p.locator('#toast').evaluate('el => el.replaceChildren()')
                p.screenshot(path=f'/tmp/keepsake-{slug}-desktop.png')
            else:
                # Mobile touch targets >= 24x24px (and primary #make >= 44px height)
                small_targets = p.evaluate('''() => {
                    const btns = Array.from(document.querySelectorAll('button, a.home-link, summary'));
                    return btns.filter(el => {
                        const r = el.getBoundingClientRect();
                        if (r.width === 0 || r.height === 0) return false;
                        return r.width < 24 || r.height < 24;
                    }).map(el => ({ text: el.textContent.trim().slice(0, 20), w: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height }));
                }''')
                assert not small_targets, f'{slug} mobile small targets: {small_targets}'
                make_h = p.locator('#make').bounding_box()['height']
                assert make_h >= 44, f'{slug} mobile #make height {make_h} < 44'
                p.screenshot(path=f'/tmp/keepsake-{slug}-mobile.png')

            assert not console_errors, f'{slug} {vp_name} console errors: {console_errors}'
            assert not page_errors, f'{slug} {vp_name} page errors: {page_errors}'
            assert not failed_reqs, f'{slug} {vp_name} failed requests: {failed_reqs}'
            p.close()

    # Verify bespoke craft differentiation across all 4 apps
    assert len({m['h1Size'] for m in desktop_metrics.values()}) == 4, desktop_metrics
    assert len({m['cardRadius'] for m in desktop_metrics.values()}) == 4, desktop_metrics
    assert len({m['bodyBg'] for m in desktop_metrics.values()}) == 4, desktop_metrics
    print('CRAFT THEMES & A11Y PASS', {k: (v['h1Size'], v['headerHeight'], v['cardRadius']) for k, v in desktop_metrics.items()})


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge')
    test_quota_restore_fallback(browser)
    test_memoir_perf_and_debounce(browser)
    test_craft_themes_and_a11y(browser)
    browser.close()

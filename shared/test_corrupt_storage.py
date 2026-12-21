from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json, os
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
shots_dir = Path(os.environ['CORRUPT_SHOTS_DIR']) if os.environ.get('CORRUPT_SHOTS_DIR') else None


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(directory: Path):
    handler = partial(QuietHandler, directory=str(directory))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f'http://127.0.0.1:{server.server_port}'


def launch_browser(pw):
    try:
        return pw.chromium.launch(channel='msedge')
    except Exception:
        return pw.chromium.launch()


def attach_monitors(page, console_errors, page_errors, bad_responses):
    page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: page_errors.append(str(e)))
    page.on('response', lambda r: bad_responses.append(f'{r.status} {r.url}') if r.status >= 400 else None)


def save_shot(page, name):
    if shots_dir:
        shots_dir.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(shots_dir / name), full_page=False)


server, base_url = start_server(root)
console_errors = []
page_errors = []
bad_responses = []

try:
    with sync_playwright() as pw:
        browser = launch_browser(pw)

        # =====================================================================
        # 1. /apps/stars/ — corrupt preservation, banner, inspect/export, reset
        # =====================================================================
        for label, vp in [('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 375, 'height': 812})]:
            ctx = browser.new_context(viewport=vp)
            p = ctx.new_page()
            p.set_default_timeout(8000)
            attach_monitors(p, console_errors, page_errors, bad_responses)

            p.goto(f'{base_url}/apps/stars/')
            p.evaluate("""() => {
                localStorage.clear();
                localStorage.setItem('astral_tarot_codex_bookmarks_v1', '{corrupt-bm');
                localStorage.setItem('astral_tarot_daily_table_v1', '{corrupt-daily');
                localStorage.setItem('astral_tarot_field_notes_v1', '123');
                localStorage.setItem('hz_tarot_folio_v1', '{corrupt-folio');
            }""")
            p.reload()

            guard = p.locator('#stars-storage-guard')
            expect(guard).to_be_visible()
            expect(guard).to_have_attribute('role', 'alert')
            expect(guard).to_contain_text('已损坏')
            expect(guard).to_contain_text('已暂停自动保存')
            expect(guard).to_contain_text('astral_tarot_codex_bookmarks_v1')
            expect(guard).to_contain_text('hz_tarot_folio_v1')
            assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'stars overflow on {label}'
            p.wait_for_timeout(100)
            assert guard.bounding_box()['y'] >= 0, f'stars banner scrolled out of viewport on {label}'

            save_shot(p, f'stars-corrupt-{label}.png')

            # Inspect raw corrupt data
            p.click('#stars-storage-raw-details summary')
            raw_text = p.locator('#stars-storage-raw-content').inner_text()
            assert '{corrupt-bm' in raw_text
            assert '{corrupt-folio' in raw_text

            # Export raw corrupt data
            with p.expect_download() as dl:
                p.click('#stars-storage-export-raw')
            exported = dl.value.path().read_text(encoding='utf-8')
            assert '{corrupt-bm' in exported
            assert '{corrupt-folio' in exported

            # Wait for mount effects + dispatch visibilitychange/pagehide; corrupt keys must remain untouched
            p.wait_for_timeout(400)
            p.evaluate("""() => {
                Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
                document.dispatchEvent(new Event('visibilitychange'));
                window.dispatchEvent(new Event('pagehide'));
            }""")
            assert p.evaluate("localStorage.getItem('astral_tarot_codex_bookmarks_v1')") == '{corrupt-bm'
            assert p.evaluate("localStorage.getItem('astral_tarot_daily_table_v1')") == '{corrupt-daily'
            assert p.evaluate("localStorage.getItem('astral_tarot_field_notes_v1')") == '123'
            assert p.evaluate("localStorage.getItem('hz_tarot_folio_v1')") == '{corrupt-folio'

            # Cancel reset keeps block active and corrupt values intact
            p.click('#stars-storage-reset-trigger')
            expect(p.locator('#stars-storage-reset-confirm')).to_be_visible()
            p.click('#stars-storage-reset-cancel-btn')
            expect(p.locator('#stars-storage-reset-confirm')).to_be_hidden()
            assert p.evaluate("localStorage.getItem('astral_tarot_codex_bookmarks_v1')") == '{corrupt-bm'
            assert p.evaluate("localStorage.getItem('hz_tarot_folio_v1')") == '{corrupt-folio'

            # Confirm reset removes corrupt keys and unblocks saving
            p.click('#stars-storage-reset-trigger')
            p.click('#stars-storage-reset-confirm-btn')
            expect(guard).to_have_count(0)
            assert p.evaluate("localStorage.getItem('astral_tarot_codex_bookmarks_v1')") is None
            assert p.evaluate("localStorage.getItem('hz_tarot_folio_v1')") is None
            assert p.evaluate("window.__starsStorageGuard.writeJson('astral_tarot_codex_bookmarks_v1', ['fool'])") is True
            assert json.loads(p.evaluate("localStorage.getItem('astral_tarot_codex_bookmarks_v1')")) == ['fool']

            ctx.close()
            print(f'stars {label} corrupt-guard + reset PASS')

        # Valid localStorage backward compat for /apps/stars/
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
        p = ctx.new_page()
        p.set_default_timeout(8000)
        attach_monitors(p, console_errors, page_errors, bad_responses)
        p.goto(f'{base_url}/apps/stars/')
        p.evaluate("""() => {
            localStorage.clear();
            localStorage.setItem('astral_tarot_codex_bookmarks_v1', JSON.stringify(['major-0']));
            localStorage.setItem('hz_tarot_folio_v1', JSON.stringify({
                '2026-04-01/day': {
                    day: '2026-04-01',
                    spread: 'day',
                    pick: 0,
                    done: false,
                    cards: [
                        { id: 'major-0', name: '愚者' },
                        { id: 'major-1', name: '魔术师' },
                        { id: 'major-2', name: '女祭司' }
                    ]
                }
            }));
        }""")
        p.reload()
        expect(p.locator('#stars-storage-guard')).to_have_count(0)
        assert json.loads(p.evaluate("localStorage.getItem('astral_tarot_codex_bookmarks_v1')")) == ['major-0']
        assert json.loads(p.evaluate("localStorage.getItem('hz_tarot_folio_v1')"))['2026-04-01/day']['spread'] == 'day'
        ctx.close()
        print('stars valid localStorage backward-compat PASS')

        # =====================================================================
        # 2. /apps/shijing/ — corrupt preservation, banner, inspect/export, reset
        # =====================================================================
        for label, vp in [('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 375, 'height': 812})]:
            ctx = browser.new_context(viewport=vp)
            p = ctx.new_page()
            p.set_default_timeout(8000)
            attach_monitors(p, console_errors, page_errors, bad_responses)

            p.goto(f'{base_url}/apps/shijing/')
            p.evaluate("""() => {
                localStorage.clear();
                localStorage.setItem('history_mirror_reading_v1', '{corrupt-shijing');
            }""")
            p.reload()

            guard = p.locator('#shijing-storage-guard')
            expect(guard).to_be_visible()
            expect(guard).to_have_attribute('role', 'alert')
            expect(guard).to_contain_text('已损坏')
            expect(guard).to_contain_text('已暂停自动保存')
            expect(guard).to_contain_text('history_mirror_reading_v1')
            assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'shijing overflow on {label}'
            p.wait_for_timeout(100)
            assert guard.bounding_box()['y'] >= 0, f'shijing banner scrolled out of viewport on {label}'

            save_shot(p, f'shijing-corrupt-{label}.png')

            # Inspect raw corrupt data
            p.click('#shijing-storage-raw-details summary')
            expect(p.locator('#shijing-storage-raw-content')).to_have_text('{corrupt-shijing')

            # Export raw corrupt data
            with p.expect_download() as dl:
                p.click('#shijing-storage-export-raw')
            assert dl.value.path().read_text(encoding='utf-8') == '{corrupt-shijing'

            # Verify corrupt data is untouched after load + visibilitychange
            p.wait_for_timeout(300)
            p.evaluate("""() => {
                Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
                document.dispatchEvent(new Event('visibilitychange'));
                window.dispatchEvent(new Event('pagehide'));
            }""")
            assert p.evaluate("localStorage.getItem('history_mirror_reading_v1')") == '{corrupt-shijing'

            # Cancel reset keeps block active
            p.click('#shijing-storage-reset-trigger')
            expect(p.locator('#shijing-storage-reset-confirm')).to_be_visible()
            p.click('#shijing-storage-reset-cancel-btn')
            expect(p.locator('#shijing-storage-reset-confirm')).to_be_hidden()
            assert p.evaluate("localStorage.getItem('history_mirror_reading_v1')") == '{corrupt-shijing'

            # Confirm reset removes corrupt key and hides banner
            p.click('#shijing-storage-reset-trigger')
            p.click('#shijing-storage-reset-confirm-btn')
            expect(guard).to_have_count(0)
            assert p.evaluate("localStorage.getItem('history_mirror_reading_v1')") is None

            ctx.close()
            print(f'shijing {label} corrupt-guard + reset PASS')

        # Valid localStorage backward compat for /apps/shijing/
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
        p = ctx.new_page()
        p.set_default_timeout(8000)
        attach_monitors(p, console_errors, page_errors, bad_responses)
        p.goto(f'{base_url}/apps/shijing/')
        valid_shijing = json.dumps([{'title': '关雎', 'line': '关关雎鸠', 'at': 1700000000000}], ensure_ascii=False)
        p.evaluate('(s) => { localStorage.clear(); localStorage.setItem("history_mirror_reading_v1", s); }', valid_shijing)
        p.reload()
        expect(p.locator('#shijing-storage-guard')).to_have_count(0)
        assert json.loads(p.evaluate("localStorage.getItem('history_mirror_reading_v1')"))[0]['title'] == '关雎'
        ctx.close()
        print('shijing valid localStorage backward-compat PASS')

        # =====================================================================
        # 3. /products/pets/#a — corrupt preservation, banner, inspect/export, reset
        # =====================================================================
        for label, vp in [('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 375, 'height': 812})]:
            ctx = browser.new_context(viewport=vp)
            p = ctx.new_page()
            p.set_default_timeout(8000)
            attach_monitors(p, console_errors, page_errors, bad_responses)

            p.goto(f'{base_url}/products/pets/#a')
            p.evaluate("""() => {
                localStorage.clear();
                localStorage.setItem('pet.medals.v1', '{corrupt-medals');
                localStorage.setItem('pet.medals.card.v1', 'null');
            }""")
            p.reload()

            guard = p.locator('#pets-storage-guard')
            expect(guard).to_be_visible()
            expect(guard).to_have_attribute('role', 'alert')
            expect(guard).to_contain_text('已损坏')
            expect(guard).to_contain_text('已暂停自动保存')
            expect(guard).to_contain_text('pet.medals.v1')
            assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'pets overflow on {label}'
            assert guard.bounding_box()['y'] >= 0, f'pets banner scrolled out of viewport on {label}'

            save_shot(p, f'pets-corrupt-{label}.png')

            # Inspect raw corrupt data
            p.click('#pets-storage-raw-details summary')
            expect(p.locator('#pets-storage-raw-content')).to_contain_text('{corrupt-medals')

            # Export raw corrupt data
            with p.expect_download() as dl:
                p.click('#pets-storage-export-raw')
            assert '{corrupt-medals' in dl.value.path().read_text(encoding='utf-8')

            # Clicking a medal card to award it must NOT overwrite corrupt pet.medals.v1
            p.locator('.a-list button').first.click()
            p.wait_for_timeout(200)
            assert p.evaluate("localStorage.getItem('pet.medals.v1')") == '{corrupt-medals'

            # Cancel reset keeps block active and corrupt value intact
            p.click('#pets-storage-reset-trigger')
            expect(p.locator('#pets-storage-reset-confirm')).to_be_visible()
            p.click('#pets-storage-reset-cancel-btn')
            expect(p.locator('#pets-storage-reset-confirm')).to_be_hidden()
            assert p.evaluate("localStorage.getItem('pet.medals.v1')") == '{corrupt-medals'

            # Confirm reset unblocks saving and persists the earned medal
            p.click('#pets-storage-reset-trigger')
            p.click('#pets-storage-reset-confirm-btn')
            expect(guard).to_have_count(0)
            saved_medals = json.loads(p.evaluate("localStorage.getItem('pet.medals.v1')"))
            assert isinstance(saved_medals, list) and len(saved_medals) >= 1

            # Subsequent toggle persists normally
            p.locator('.a-list button').nth(1).click()
            p.wait_for_timeout(150)
            saved_medals2 = json.loads(p.evaluate("localStorage.getItem('pet.medals.v1')"))
            assert len(saved_medals2) >= 2

            ctx.close()
            print(f'pets {label} corrupt-guard + reset PASS')

        # Valid localStorage backward compat for /products/pets/#a (including "null" auto mode)
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
        p = ctx.new_page()
        p.set_default_timeout(8000)
        attach_monitors(p, console_errors, page_errors, bad_responses)
        p.goto(f'{base_url}/products/pets/#a')
        p.evaluate("""() => {
            localStorage.clear();
            localStorage.setItem('pet.medals.v1', JSON.stringify(['first']));
            localStorage.setItem('pet.medals.card.v1', 'null');
        }""")
        p.reload()
        expect(p.locator('#pets-storage-guard')).to_have_count(0)
        assert json.loads(p.evaluate("localStorage.getItem('pet.medals.v1')")) == ['first']
        assert p.evaluate("localStorage.getItem('pet.medals.card.v1')") == 'null'
        ctx.close()
        print('pets valid localStorage backward-compat PASS')

        browser.close()
finally:
    server.shutdown()

assert not console_errors, f'Console errors: {console_errors}'
assert not page_errors, f'Page errors: {page_errors}'
assert not bad_responses, f'HTTP errors: {bad_responses}'
print('ALL STARS / SHIJING / PETS CORRUPT STORAGE TESTS PASS')

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json, os, sys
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


server, base_url = start_server(root)
console_errors = []
page_errors = []
bad_responses = []

try:
    with sync_playwright() as pw:
        browser = launch_browser(pw)

        # 1. Desktop & mobile viewport verification on /apps/year/ with corrupt JSON
        for label, vp in [('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 375, 'height': 812})]:
            ctx = browser.new_context(viewport=vp)
            p = ctx.new_page()
            p.set_default_timeout(5000)
            attach_monitors(p, console_errors, page_errors, bad_responses)

            # Seed corrupt JSON before app loads on the same origin
            p.goto(f'{base_url}/apps/year/')
            p.evaluate("localStorage.setItem('year-v1', '{corrupt-json')")
            p.reload()

            guard = p.locator('#storage-guard')
            expect(guard).to_be_visible()
            expect(guard).to_have_attribute('role', 'alert')
            expect(guard).to_contain_text('已损坏')
            expect(guard).to_contain_text('已暂停自动保存')
            expect(guard).to_contain_text('year-v1')
            assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'overflow on {label}'

            if shots_dir:
                shots_dir.mkdir(parents=True, exist_ok=True)
                p.screenshot(path=str(shots_dir / f'year-corrupt-{label}.png'), full_page=False)

            # Inspect raw corrupt data safely
            p.click('#storage-raw-details summary')
            expect(p.locator('#storage-raw-content')).to_have_text('{corrupt-json')

            # Export raw corrupt data
            with p.expect_download() as dl:
                p.click('#storage-export-raw')
            assert dl.value.path().read_text(encoding='utf-8') == '{corrupt-json'

            # Editing + debounce + visibilitychange/pagehide must NOT overwrite year-v1
            p.fill('#editor textarea', '测试输入不应覆盖损坏数据')
            p.wait_for_timeout(450)
            p.evaluate('''() => {
                Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
                document.dispatchEvent(new Event('visibilitychange'));
                window.dispatchEvent(new Event('pagehide'));
            }''')
            assert p.evaluate("localStorage.getItem('year-v1')") == '{corrupt-json', f'overwritten on {label}'

            # Cancel reset keeps block active and raw data intact
            p.click('#storage-reset-trigger')
            expect(p.locator('#storage-reset-confirm')).to_be_visible()
            p.click('#storage-reset-cancel-btn')
            expect(p.locator('#storage-reset-confirm')).to_be_hidden()
            assert p.evaluate("localStorage.getItem('year-v1')") == '{corrupt-json'

            # Explicit reset confirmation unblocks saving and persists edits
            p.click('#storage-reset-trigger')
            p.click('#storage-reset-confirm-btn')
            expect(guard).to_have_count(0)
            saved = json.loads(p.evaluate("localStorage.getItem('year-v1')"))
            assert saved['answers'][0] == '测试输入不应覆盖损坏数据'

            p.fill('#editor textarea', '重置后正常保存')
            p.wait_for_timeout(450)
            saved2 = json.loads(p.evaluate("localStorage.getItem('year-v1')"))
            assert saved2['answers'][0] == '重置后正常保存'
            ctx.close()
            print(f'year {label} corrupt-guard + reset PASS')

        # 2. Backup restore unblocks saving on /apps/year/
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
        p = ctx.new_page()
        p.set_default_timeout(5000)
        attach_monitors(p, console_errors, page_errors, bad_responses)
        p.goto(f'{base_url}/apps/year/')
        p.evaluate("localStorage.setItem('year-v1', '{corrupt-json')")
        p.reload()
        expect(p.locator('#storage-guard')).to_be_visible()

        p.click('#storage-open-backup')
        assert p.evaluate("document.getElementById('backup').open === true")
        valid_backup = {
            'format': 'huazizai-1',
            'kind': 'year',
            'data': {
                'year': 2026,
                'years': {'2026': ['从备份恢复的关键词', '', '', '', '', '', '', '']},
                'letters': {},
            },
        }
        p.set_input_files('#backup-load', {
            'name': 'year-backup.json',
            'mimeType': 'application/json',
            'buffer': json.dumps(valid_backup, ensure_ascii=False).encode('utf-8'),
        })
        expect(p.locator('#backup-actions')).to_be_visible()
        with p.expect_navigation():
            p.click('#backup-apply')
        expect(p.locator('#storage-guard')).to_have_count(0)
        expect(p.locator('#editor textarea')).to_have_value('从备份恢复的关键词')
        p.fill('#editor textarea', '恢复后继续编辑')
        p.wait_for_timeout(450)
        restored = json.loads(p.evaluate("localStorage.getItem('year-v1')"))
        assert restored['answers'][0] == '恢复后继续编辑'
        ctx.close()
        print('year backup restore unblock PASS')

        # 3. Corrupt-storage guard across food, book, pet
        for kind in ('food', 'book', 'pet'):
            ctx = browser.new_context(viewport={'width': 375, 'height': 812})
            p = ctx.new_page()
            p.set_default_timeout(5000)
            attach_monitors(p, console_errors, page_errors, bad_responses)
            p.goto(f'{base_url}/apps/{kind}/')
            p.evaluate(f"localStorage.setItem('{kind}-v1', '{{corrupt-json')")
            p.reload()
            expect(p.locator('#storage-guard')).to_be_visible()
            assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'overflow on {kind}'
            p.locator('#editor section button').first.click()
            p.wait_for_timeout(450)
            assert p.evaluate(f"localStorage.getItem('{kind}-v1')") == '{corrupt-json', f'{kind} overwritten'
            ctx.close()
            print(f'{kind} corrupt-guard PASS')

        # 4. Backward compatibility for valid localStorage
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
        p = ctx.new_page()
        p.set_default_timeout(5000)
        attach_monitors(p, console_errors, page_errors, bad_responses)
        p.goto(f'{base_url}/apps/year/')
        valid_state = json.dumps({
            'year': 2026,
            'years': {'2026': ['旧版有效记录', '', '', '', '', '', '', '']},
            'answers': ['旧版有效记录', '', '', '', '', '', '', ''],
        }, ensure_ascii=False)
        p.evaluate('(s) => localStorage.setItem("year-v1", s)', valid_state)
        p.reload()
        expect(p.locator('#storage-guard')).to_have_count(0)
        expect(p.locator('#editor textarea')).to_have_value('旧版有效记录')
        p.fill('#editor textarea', '正常更新')
        p.wait_for_timeout(450)
        assert json.loads(p.evaluate("localStorage.getItem('year-v1')"))['answers'][0] == '正常更新'
        ctx.close()
        print('valid localStorage backward-compat PASS')

        browser.close()
finally:
    server.shutdown()

assert not console_errors, f'Console errors: {console_errors}'
assert not page_errors, f'Page errors: {page_errors}'
assert not bad_responses, f'HTTP errors: {bad_responses}'
print('ALL CORRUPT STORAGE TESTS PASS')

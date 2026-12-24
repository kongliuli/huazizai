from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
import re
import sys
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[2]
shots_dir = Path(os.environ['CORRUPT_SHOTS_DIR']) if os.environ.get('CORRUPT_SHOTS_DIR') else None

DESIGNS_KEY = 'huazizai:bag:designs:v1'
SHOPPING_KEY = 'huazizai:bag:shopping:v1'


class QuietHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/favicon.ico' and not (root / 'favicon.ico').exists():
            self.path = '/icon.svg'
        super().do_GET()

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


def enter_with_club_badges(page):
    page.click('#stage-0 button.cover-cta')
    page.click('#open-club')
    page.click('#club-use')
    expect(page.locator('#stage-3')).to_have_class(re.compile(r'\bis-active\b'))


def open_transfer_from_stage3(page):
    page.locator('#stage-3 .bag-edit button', has_text='工程').click()
    expect(page.locator('#bag-transfer')).to_be_visible()


def check_no_overflow(page, dialog_selector, label):
    doc_ok = page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert doc_ok, f'document horizontal overflow on {label}'
    dlg_ok = page.evaluate(
        '(sel) => { const d = document.querySelector(sel); return !d || d.scrollWidth <= d.clientWidth + 1; }',
        dialog_selector,
    )
    assert dlg_ok, f'{dialog_selector} horizontal overflow on {label}'


def main():
    server, base_url = start_server(root)
    console_errors = []
    page_errors = []
    bad_responses = []

    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)

            # ------------------------------------------------------------------
            # 1. Desktop (1280x800) & Mobile (375x812):
            #    Corrupt designs key (malformed JSON & long unbroken string),
            #    per-key isolation with healthy shopping key, raw view/download,
            #    cancel-reset focus/preservation, cross-tab abort, confirm-reset,
            #    and post-reset save + 6-set cap + JSON export/import + canvas edit.
            # ------------------------------------------------------------------
            for label, vp in [('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 375, 'height': 812})]:
                ctx = browser.new_context(viewport=vp, accept_downloads=True)
                p = ctx.new_page()
                p.set_default_timeout(8000)
                attach_monitors(p, console_errors, page_errors, bad_responses)

                long_corrupt_designs = '{"broken":"' + ('X' * 1200)
                p.goto(f'{base_url}/apps/itabag/')
                p.evaluate(
                    '([dk, dv, sk]) => { localStorage.clear(); localStorage.setItem(dk, dv); localStorage.removeItem(sk); }',
                    [DESIGNS_KEY, long_corrupt_designs, SHOPPING_KEY],
                )
                p.reload()

                # Enter with club badges so we have canvas content and #bag-new visible
                enter_with_club_badges(p)

                # Per-key isolation: shopping planner must still work & save cleanly
                p.click('#stage-3 #btn-to-s4')
                expect(p.locator('#stage-4')).to_have_class(re.compile(r'\bis-active\b'))
                p.locator('#stage-4 .plan-open').click()
                expect(p.locator('#planner')).to_be_visible()
                expect(p.locator('#plan-storage-guard')).to_be_hidden()
                p.locator('#purchase-details summary').click()
                p.fill('#plan-name', '隔离测试清单')
                expect(p.locator('#save-plan')).to_be_enabled()
                p.click('#save-plan')
                expect(p.locator('#plan-status')).to_contain_text('已存「隔离测试清单」')
                assert p.evaluate('(k) => localStorage.getItem(k)', DESIGNS_KEY) == long_corrupt_designs
                p.locator('#planner .close-studio').click()
                p.click('#back-4')
                expect(p.locator('#stage-3')).to_have_class(re.compile(r'\bis-active\b'))

                # Open #bag-transfer: corrupt designs banner must appear, #bag-keep locked
                open_transfer_from_stage3(p)
                guard = p.locator('#bag-storage-guard')
                expect(guard).to_be_visible()
                expect(guard).to_have_attribute('role', 'alert')
                expect(guard).to_contain_text('已损坏')
                expect(guard).to_contain_text(DESIGNS_KEY)
                expect(p.locator('#bag-keep')).to_be_disabled()
                expect(p.locator('#bag-message')).to_contain_text('已损坏')
                assert '空间不足' not in p.locator('#bag-message').inner_text()
                check_no_overflow(p, '#bag-transfer', f'bag-transfer-{label}')

                # Expand raw view and verify no horizontal overflow even with long unbroken string
                guard.locator('.guard-raw-details summary').click()
                expect(guard.locator('.guard-raw-content')).to_contain_text('{"broken":"XXXX')
                check_no_overflow(p, '#bag-transfer', f'bag-transfer-raw-{label}')
                save_shot(p, f'itabag-designs-corrupt-{label}.png')

                # Download raw corrupt string and verify exact byte-for-byte content match
                with p.expect_download() as dl_info:
                    guard.locator('.guard-export-btn').click()
                downloaded_text = Path(dl_info.value.path()).read_text(encoding='utf-8')
                assert downloaded_text == long_corrupt_designs, f'raw export mismatch on {label}'
                assert p.evaluate('(k) => localStorage.getItem(k)', DESIGNS_KEY) == long_corrupt_designs

                # Cancel 2-step reset: preserves raw data and restores focus to trigger
                guard.locator('.guard-reset-trigger').click()
                expect(guard.locator('.guard-reset-confirm')).to_be_visible()
                assert p.evaluate('document.activeElement?.classList.contains("guard-reset-cancel-btn")')
                guard.locator('.guard-reset-cancel-btn').click()
                expect(guard.locator('.guard-reset-confirm')).to_be_hidden()
                assert p.evaluate('document.activeElement?.classList.contains("guard-reset-trigger")')
                assert p.evaluate('(k) => localStorage.getItem(k)', DESIGNS_KEY) == long_corrupt_designs

                # Cross-tab overwrite protection: simulate another tab changing the key before confirm
                other_tab_corrupt = '{changed-by-other-tab'
                guard.locator('.guard-reset-trigger').click()
                p.evaluate('([k, v]) => localStorage.setItem(k, v)', [DESIGNS_KEY, other_tab_corrupt])
                guard.locator('.guard-reset-confirm-btn').click()
                expect(p.locator('#bag-message')).to_contain_text('另一页面已修改')
                assert p.evaluate('(k) => localStorage.getItem(k)', DESIGNS_KEY) == other_tab_corrupt
                expect(guard).to_be_visible()

                # Now confirm reset on the refreshed snapshot: clears ONLY designs key, keeps shopping key!
                guard.locator('.guard-reset-trigger').click()
                guard.locator('.guard-reset-confirm-btn').click()
                expect(guard).to_be_hidden()
                assert p.evaluate('(k) => localStorage.getItem(k)', DESIGNS_KEY) is None
                saved_shopping = json.loads(p.evaluate('(k) => localStorage.getItem(k)', SHOPPING_KEY))
                assert len(saved_shopping) == 1 and saved_shopping[0]['name'] == '隔离测试清单'
                expect(p.locator('#bag-keep')).to_be_enabled()

                # Save a valid design after reset
                p.fill('#bag-title', '重置后保存1')
                p.click('#bag-keep')
                expect(p.locator('#bag-count')).to_have_text('1 / 6')

                # Project JSON export still works
                with p.expect_download() as proj_dl:
                    p.click('#bag-export')
                proj_bytes = Path(proj_dl.value.path()).read_bytes()
                assert b'"product":"itabag"' in proj_bytes

                # Project JSON import still works
                p.set_input_files('#bag-file', {
                    'name': 'test.itabag.json',
                    'mimeType': 'application/json',
                    'buffer': proj_bytes,
                })
                expect(p.locator('#bag-review')).to_be_visible()
                p.click('#bag-confirm')
                expect(p.locator('#bag-transfer')).to_be_hidden()

                # Current canvas edits still work after recovery
                p.click('#size-plus')
                p.click('#rot-plus')

                ctx.close()
                print(f'itabag designs corrupt + isolation + recovery ({label}) PASS')

            # ------------------------------------------------------------------
            # 2. Desktop & Mobile: Corrupt shopping key (invalid schema)
            #    while designs key is healthy + 6-set cap verification
            # ------------------------------------------------------------------
            for label, vp in [('desktop', {'width': 1280, 'height': 800}), ('mobile', {'width': 375, 'height': 812})]:
                ctx = browser.new_context(viewport=vp, accept_downloads=True)
                p = ctx.new_page()
                p.set_default_timeout(8000)
                attach_monitors(p, console_errors, page_errors, bad_responses)

                bad_schema_shopping = json.dumps([{'id': 'bad-1', 'time': 123, 'name': 999}])
                p.goto(f'{base_url}/apps/itabag/')
                p.evaluate(
                    '([sk, sv, dk]) => { localStorage.clear(); localStorage.setItem(sk, sv); localStorage.removeItem(dk); }',
                    [SHOPPING_KEY, bad_schema_shopping, DESIGNS_KEY],
                )
                p.reload()

                p.click('#stage-0 button.cover-cta')
                p.locator('#stage-1 .plan-open').click()
                expect(p.locator('#planner')).to_be_visible()

                # Recovery banner must be auto-visible in #planner
                pguard = p.locator('#plan-storage-guard')
                expect(pguard).to_be_visible()
                expect(pguard).to_have_attribute('role', 'alert')
                expect(pguard).to_contain_text('已损坏')
                expect(pguard).to_contain_text(SHOPPING_KEY)
                expect(p.locator('#save-plan')).to_be_disabled()
                expect(p.locator('#plan-status')).to_contain_text('已损坏')
                assert '空间不足' not in p.locator('#plan-status').inner_text()
                check_no_overflow(p, '#planner', f'planner-corrupt-{label}')

                # Editing planner input must NOT re-enable #save-plan while corrupt
                p.fill('#win-w', '300')
                expect(p.locator('#save-plan')).to_be_disabled()
                expect(p.locator('#export-plan')).to_be_enabled()

                pguard.locator('.guard-raw-details summary').click()
                expect(pguard.locator('.guard-raw-content')).to_have_text(bad_schema_shopping)
                save_shot(p, f'itabag-shopping-corrupt-{label}.png')

                # Export raw shopping data
                with p.expect_download() as dl_info:
                    pguard.locator('.guard-export-btn').click()
                assert Path(dl_info.value.path()).read_text(encoding='utf-8') == bad_schema_shopping

                # Cancel reset preserves raw shopping data
                pguard.locator('.guard-reset-trigger').click()
                pguard.locator('.guard-reset-cancel-btn').click()
                assert p.evaluate('(k) => localStorage.getItem(k)', SHOPPING_KEY) == bad_schema_shopping

                # Confirm reset clears shopping key and re-enables #save-plan
                pguard.locator('.guard-reset-trigger').click()
                pguard.locator('.guard-reset-confirm-btn').click()
                expect(pguard).to_be_hidden()
                assert p.evaluate('(k) => localStorage.getItem(k)', SHOPPING_KEY) is None
                expect(p.locator('#save-plan')).to_be_enabled()
                p.fill('#plan-name', '清空后新清单')
                p.click('#save-plan')
                expect(p.locator('#plan-status')).to_contain_text('已存「清空后新清单」')

                ctx.close()
                print(f'itabag shopping invalid-schema + recovery ({label}) PASS')

            # ------------------------------------------------------------------
            # 3. #work= deep-link with corrupt designs key + Quota vs Restricted
            #    + 6-set cap verification
            # ------------------------------------------------------------------
            ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
            p = ctx.new_page()
            p.set_default_timeout(8000)
            attach_monitors(p, console_errors, page_errors, bad_responses)

            p.goto(f'{base_url}/apps/itabag/')
            p.evaluate('(k) => { localStorage.clear(); localStorage.setItem(k, "{corrupt-deeplink"); }', DESIGNS_KEY)
            p.goto(f'{base_url}/apps/itabag/#work=missing-id')
            p.reload()
            expect(p.locator('#bag-transfer')).to_be_visible()
            expect(p.locator('#bag-storage-guard')).to_be_visible()
            expect(p.locator('#bag-message')).to_contain_text('已损坏')
            assert '空间不足' not in p.locator('#bag-message').inner_text()
            ctx.close()
            print('itabag #work= deep-link corrupt reporting PASS')

            # Quota error during save: must show quota message and NO reset banner
            ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
            p = ctx.new_page()
            p.set_default_timeout(8000)
            attach_monitors(p, console_errors, page_errors, bad_responses)
            p.goto(f'{base_url}/apps/itabag/')
            p.evaluate('localStorage.clear()')
            p.reload()
            enter_with_club_badges(p)
            p.evaluate("""() => {
                Storage.prototype.setItem = function() {
                    throw new DOMException('Quota exceeded', 'QuotaExceededError');
                };
            }""")
            open_transfer_from_stage3(p)
            p.fill('#bag-title', '触发配额测试')
            p.click('#bag-keep')
            expect(p.locator('#bag-message')).to_contain_text('空间不足')
            expect(p.locator('#bag-storage-guard')).to_be_hidden()
            ctx.close()
            print('itabag quota error (no destructive reset prompt) PASS')

            # Restricted storage error: must show restricted message and NO reset banner
            ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
            p = ctx.new_page()
            p.set_default_timeout(8000)
            attach_monitors(p, console_errors, page_errors, bad_responses)
            p.goto(f'{base_url}/apps/itabag/')
            p.evaluate('localStorage.clear()')
            p.reload()
            enter_with_club_badges(p)
            p.evaluate("""() => {
                Storage.prototype.getItem = function() {
                    throw new DOMException('Access is denied', 'SecurityError');
                };
            }""")
            open_transfer_from_stage3(p)
            expect(p.locator('#bag-message')).to_contain_text('限制了本机存储')
            assert '空间不足' not in p.locator('#bag-message').inner_text()
            expect(p.locator('#bag-storage-guard')).to_be_hidden()
            expect(p.locator('#bag-keep')).to_be_disabled()
            ctx.close()
            print('itabag restricted storage error (no destructive reset prompt) PASS')

            # 6-set cap verification
            ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
            p = ctx.new_page()
            p.set_default_timeout(8000)
            attach_monitors(p, console_errors, page_errors, bad_responses)
            p.goto(f'{base_url}/apps/itabag/')
            p.evaluate('localStorage.clear()')
            p.reload()
            enter_with_club_badges(p)
            open_transfer_from_stage3(p)
            for idx in range(1, 7):
                p.fill('#bag-title', f'作品 {idx}')
                p.click('#bag-keep')
                expect(p.locator('#bag-count')).to_have_text(f'{idx} / 6')
            expect(p.locator('#bag-keep')).to_be_disabled()
            ctx.close()
            print('itabag 6-set cap PASS')

            browser.close()
    finally:
        server.shutdown()

    assert not console_errors, f'Console errors: {console_errors}'
    assert not page_errors, f'Page errors: {page_errors}'
    assert not bad_responses, f'HTTP errors: {bad_responses}'
    print('ALL ITABAG CORRUPT STORAGE E2E TESTS PASS')


if __name__ == '__main__':
    main()

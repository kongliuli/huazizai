#!/usr/bin/env python3
"""Playwright regression test for StarWhisper per-key corrupt storage recovery.

Verifies on both desktop (1280x800) and mobile (390x844) using synthetic data only:
1. Corrupt `huazizai:starwhisper:history:1` (invalid JSON and invalid schema):
   - Preserves raw corrupt value in localStorage across reload and reading save attempts.
   - Surfaces distinct corrupt-history toast when saving a reading with #save-private checked.
   - Isolates write lock: healthy `huazizai:starwhisper:reflections:1` remains writable.
   - Renders inline recovery UI in #history-modal with <details><pre> raw preview and .txt export.
   - 2-step reset: cancel preserves raw value; confirm removes ONLY `huazizai:starwhisper:history:1`,
     leaving `huazizai:starwhisper:reflections:1` and `huazizai:starwhisper:quiet:1` untouched.
   - Post-reset history save succeeds and persists across reload.
2. Corrupt `huazizai:starwhisper:reflections:1` (invalid JSON and invalid schema):
   - Preserves raw corrupt value in localStorage across reload, opening #sky-ledger, and save attempts.
   - Keeps draft text in #star-note and shows corrupt-data message in #star-message.
   - Distinguishes QuotaExceededError from corrupt-data lock while keeping draft text in #star-note.
   - Isolates write lock: healthy `huazizai:starwhisper:history:1` remains writable.
   - Renders inline recovery UI in #sky-ledger with <details><pre> raw preview and .txt export.
   - 2-step reset: cancel preserves raw value; confirm removes ONLY `huazizai:starwhisper:reflections:1`,
     leaving `huazizai:starwhisper:history:1` and `huazizai:starwhisper:quiet:1` untouched.
   - Post-reset reflection save succeeds, refreshes #reply-count, and persists across reload.
3. Zero console errors, zero uncaught page errors, zero HTTP >= 400 responses, and
   zero horizontal overflow.
"""

from __future__ import annotations

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
from playwright.sync_api import sync_playwright, expect

REPO_ROOT = Path(__file__).resolve().parents[2]
HISTORY_KEY = "huazizai:starwhisper:history:1"
REFLECTIONS_KEY = "huazizai:starwhisper:reflections:1"
QUIET_KEY = "huazizai:starwhisper:quiet:1"
SHOTS_DIR = Path(os.environ["STARWHISPER_SHOTS_DIR"]) if os.environ.get("STARWHISPER_SHOTS_DIR") else None

VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]

CORRUPT_HISTORY_JSON = '{"broken_history": [1, 2,'
CORRUPT_HISTORY_SCHEMA = json.dumps([{"not": "a valid record"}], ensure_ascii=False)
CORRUPT_REFLECTIONS_JSON = '[{"id":"bad_ref","broken":'
CORRUPT_REFLECTIONS_SCHEMA = json.dumps([{"id": "bad_schema", "card": "unknown-card", "question": "q", "words": "w", "when": 1700000000000}], ensure_ascii=False)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(directory: Path):
    handler = partial(QuietHandler, directory=str(directory))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_port}"


def launch_browser(pw):
    try:
        return pw.chromium.launch(headless=True)
    except Exception:
        return pw.chromium.launch(channel="msedge", headless=True)


def attach_monitors(page, console_errors, page_errors, bad_responses):
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("response", lambda r: bad_responses.append(f"{r.status} {r.url}") if r.status >= 400 else None)


def save_shot(page, name: str):
    if SHOTS_DIR:
        SHOTS_DIR.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(SHOTS_DIR / name), full_page=False)


def assert_no_overflow(page, label: str, stage: str):
    ok = page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert ok, f"[{label}] horizontal overflow at {stage}"


def draw_single_and_read(page, question: str, save_private: bool = True):
    page.fill("#question-input", question)
    if save_private:
        page.check("#save-private")
    else:
        page.uncheck("#save-private")
    page.click("#enter-spread-btn")
    expect(page.locator("#step-draw")).to_be_visible()
    page.locator("#fan-track .deck-card-btn").first.click()
    expect(page.locator("#start-reading-btn")).to_be_visible()
    expect(page.locator("#start-reading-btn")).to_be_enabled()
    page.click("#start-reading-btn")
    expect(page.locator("#step-reading")).to_be_visible()


def save_reflection_note(page, note_text: str):
    compose = page.locator("#star-compose")
    if not compose.evaluate("el => el.open"):
        compose.locator("summary").click()
    page.fill("#star-note", note_text)
    page.click("#star-store")


def test_corrupt_history_flow(page, base_url: str, label: str):
    # Seed corrupt JSON history + quiet preference
    page.goto(f"{base_url}/apps/starwhisper/index.html", wait_until="networkidle")
    page.evaluate(
        "([hk, hv, qk]) => { localStorage.clear(); localStorage.setItem(hk, hv); localStorage.setItem(qk, '1'); }",
        [HISTORY_KEY, CORRUPT_HISTORY_JSON, QUIET_KEY],
    )
    page.reload(wait_until="networkidle")
    assert_no_overflow(page, label, "corrupt-history-initial")

    # Initial load preserves raw value and indicates anomaly on altar label
    assert page.evaluate("(k) => localStorage.getItem(k)", HISTORY_KEY) == CORRUPT_HISTORY_JSON
    expect(page.locator("#altar-history-label")).to_have_text("本机记录 · 存储异常")

    # Attempt to draw & save reading -> must NOT overwrite corrupt history, must show distinct toast
    draw_single_and_read(page, "合成测试：损坏历史不应被覆盖", save_private=True)
    expect(page.locator("#toast-region")).to_contain_text("本机记录数据已损坏，已暂停保存")
    assert page.evaluate("(k) => localStorage.getItem(k)", HISTORY_KEY) == CORRUPT_HISTORY_JSON

    # Per-key isolation: healthy reflections key remains writable while history is locked!
    save_reflection_note(page, "历史损坏时，手记仍应正常写入本机。")
    expect(page.locator("#star-message")).to_contain_text("已保存到本机")
    reflections_raw = page.evaluate("(k) => localStorage.getItem(k)", REFLECTIONS_KEY)
    assert reflections_raw is not None
    reflections = json.loads(reflections_raw)
    assert len(reflections) == 1 and reflections[0]["words"] == "历史损坏时，手记仍应正常写入本机。"

    # Open #history-modal -> inline recovery UI shown, raw preview matches, export downloads .txt
    page.click("#open-history-btn")
    expect(page.locator("#history-modal")).to_be_visible()
    guard = page.locator("#history-storage-guard")
    expect(guard).to_be_visible()
    expect(guard).to_contain_text(HISTORY_KEY)
    expect(page.locator("#history-clear-btn")).to_be_hidden()
    expect(page.locator("#history-empty-state")).to_be_hidden()
    expect(page.locator("#history-list")).to_be_hidden()

    # Open <details> raw viewer
    guard.locator("summary").click()
    expect(guard.locator(".sw-guard-raw-content")).to_have_text(CORRUPT_HISTORY_JSON)
    save_shot(page, f"starwhisper-corrupt-history-{label}.png")
    assert_no_overflow(page, label, "corrupt-history-modal")

    # Export raw .txt backup
    with page.expect_download() as dl_info:
        guard.locator(".sw-guard-export-btn").click()
    download = dl_info.value
    assert download.suggested_filename.endswith(".txt")
    exported_text = Path(download.path()).read_text(encoding="utf-8")
    assert HISTORY_KEY in exported_text
    assert CORRUPT_HISTORY_JSON in exported_text
    assert "导出时间:" in exported_text

    # 2-step reset: trigger -> cancel preserves raw value
    guard.locator(".sw-guard-reset-trigger").click()
    expect(guard.locator(".sw-guard-confirm")).to_be_visible()
    guard.locator(".sw-guard-cancel-btn").click()
    expect(guard.locator(".sw-guard-confirm")).to_be_hidden()
    assert page.evaluate("(k) => localStorage.getItem(k)", HISTORY_KEY) == CORRUPT_HISTORY_JSON

    # 2-step reset: trigger -> confirm removes ONLY history key, preserves reflections & quiet
    guard.locator(".sw-guard-reset-trigger").click()
    expect(guard.locator(".sw-guard-confirm")).to_be_visible()
    guard.locator(".sw-guard-confirm-btn").click()

    expect(page.locator("#history-storage-guard")).to_have_count(0)
    expect(page.locator("#history-empty-state")).to_be_visible()
    assert page.evaluate("(k) => localStorage.getItem(k)", HISTORY_KEY) is None
    assert page.evaluate("(k) => localStorage.getItem(k)", REFLECTIONS_KEY) == reflections_raw
    assert page.evaluate("(k) => localStorage.getItem(k)", QUIET_KEY) == "1"
    page.click("#history-close-btn")

    # Verify schema-invalid history is also caught & locked
    page.evaluate("([k, v]) => localStorage.setItem(k, v)", [HISTORY_KEY, CORRUPT_HISTORY_SCHEMA])
    page.click("#open-history-btn")
    expect(page.locator("#history-storage-guard")).to_be_visible()
    page.locator("#history-storage-guard summary").click()
    expect(page.locator("#history-storage-guard .sw-guard-raw-content")).to_have_text(CORRUPT_HISTORY_SCHEMA)
    page.locator("#history-storage-guard .sw-guard-reset-trigger").click()
    page.locator("#history-storage-guard .sw-guard-confirm-btn").click()
    expect(page.locator("#history-storage-guard")).to_have_count(0)
    page.click("#history-close-btn")

    # Post-reset history save succeeds and persists across reload
    page.click("#header-reset-btn")
    expect(page.locator("#step-question")).to_be_visible()
    draw_single_and_read(page, "合成测试：重置后可正常保存历史", save_private=True)
    stored_after = json.loads(page.evaluate("(k) => localStorage.getItem(k)", HISTORY_KEY))
    assert len(stored_after) == 1 and stored_after[0]["question"] == "合成测试：重置后可正常保存历史"
    page.reload(wait_until="networkidle")
    expect(page.locator("#header-history-count")).to_have_text("1")


def test_corrupt_reflections_flow(page, base_url: str, label: str):
    # Seed corrupt JSON reflections + quiet preference (clear history first)
    page.goto(f"{base_url}/apps/starwhisper/index.html", wait_until="networkidle")
    page.evaluate(
        "([rk, rv, qk]) => { localStorage.clear(); localStorage.setItem(rk, rv); localStorage.setItem(qk, '1'); }",
        [REFLECTIONS_KEY, CORRUPT_REFLECTIONS_JSON, QUIET_KEY],
    )
    page.reload(wait_until="networkidle")
    assert_no_overflow(page, label, "corrupt-reflections-initial")

    # letters.js shows storage anomaly indicator on #reply-count
    expect(page.locator("#reply-count")).to_contain_text("存储异常")
    assert page.evaluate("(k) => localStorage.getItem(k)", REFLECTIONS_KEY) == CORRUPT_REFLECTIONS_JSON

    # Per-key isolation: healthy history key remains writable while reflections is corrupt!
    draw_single_and_read(page, "合成测试：手记损坏时历史仍可保存", save_private=True)
    history_raw = page.evaluate("(k) => localStorage.getItem(k)", HISTORY_KEY)
    assert history_raw is not None
    history_items = json.loads(history_raw)
    assert len(history_items) == 1 and history_items[0]["question"] == "合成测试：手记损坏时历史仍可保存"

    # Attempt to save reflection -> blocked with corrupt-specific message, draft text preserved, raw untouched
    draft = "这条草稿在手记损坏时必须保留在输入框里。"
    save_reflection_note(page, draft)
    expect(page.locator("#star-note")).to_have_value(draft)
    expect(page.locator("#star-message")).to_contain_text("本机手记数据已损坏，已暂停保存")
    assert page.evaluate("(k) => localStorage.getItem(k)", REFLECTIONS_KEY) == CORRUPT_REFLECTIONS_JSON

    # Open #sky-ledger -> inline recovery UI shown, raw preview matches, export downloads .txt
    page.click("#star-shelf")
    expect(page.locator("#sky-ledger")).to_be_visible()
    guard = page.locator("#ledger-storage-guard")
    expect(guard).to_be_visible()
    expect(guard).to_contain_text(REFLECTIONS_KEY)
    expect(page.locator("#ledger-error")).to_contain_text("本机手记数据已损坏")

    guard.locator("summary").click()
    expect(guard.locator(".sw-guard-raw-content")).to_have_text(CORRUPT_REFLECTIONS_JSON)
    save_shot(page, f"starwhisper-corrupt-reflections-{label}.png")
    assert_no_overflow(page, label, "corrupt-reflections-ledger")

    with page.expect_download() as dl_info:
        guard.locator(".sw-guard-export-btn").click()
    download = dl_info.value
    assert download.suggested_filename.endswith(".txt")
    exported_text = Path(download.path()).read_text(encoding="utf-8")
    assert REFLECTIONS_KEY in exported_text
    assert CORRUPT_REFLECTIONS_JSON in exported_text
    assert "导出时间:" in exported_text

    # 2-step reset: cancel preserves raw value
    guard.locator(".sw-guard-reset-trigger").click()
    expect(guard.locator(".sw-guard-confirm")).to_be_visible()
    guard.locator(".sw-guard-cancel-btn").click()
    expect(guard.locator(".sw-guard-confirm")).to_be_hidden()
    assert page.evaluate("(k) => localStorage.getItem(k)", REFLECTIONS_KEY) == CORRUPT_REFLECTIONS_JSON

    # 2-step reset: confirm removes ONLY reflections key, preserves history & quiet
    guard.locator(".sw-guard-reset-trigger").click()
    expect(guard.locator(".sw-guard-confirm")).to_be_visible()
    guard.locator(".sw-guard-confirm-btn").click()

    expect(page.locator("#ledger-storage-guard")).to_have_count(0)
    expect(page.locator("#ledger-cards")).to_contain_text("手记还空着")
    assert page.evaluate("(k) => localStorage.getItem(k)", REFLECTIONS_KEY) is None
    assert page.evaluate("(k) => localStorage.getItem(k)", HISTORY_KEY) == history_raw
    assert page.evaluate("(k) => localStorage.getItem(k)", QUIET_KEY) == "1"
    expect(page.locator("#reply-count")).to_have_text("")
    page.locator("#sky-ledger .sky-close").click()

    # Verify schema-invalid reflections is also caught & locked
    page.evaluate("([k, v]) => localStorage.setItem(k, v)", [REFLECTIONS_KEY, CORRUPT_REFLECTIONS_SCHEMA])
    page.click("#star-shelf")
    expect(page.locator("#ledger-storage-guard")).to_be_visible()
    page.locator("#ledger-storage-guard summary").click()
    expect(page.locator("#ledger-storage-guard .sw-guard-raw-content")).to_have_text(CORRUPT_REFLECTIONS_SCHEMA)
    page.locator("#ledger-storage-guard .sw-guard-reset-trigger").click()
    page.locator("#ledger-storage-guard .sw-guard-confirm-btn").click()
    expect(page.locator("#ledger-storage-guard")).to_have_count(0)
    page.locator("#sky-ledger .sky-close").click()

    # Verify QuotaExceededError on reflections save shows distinct quota message & keeps draft
    page.evaluate("""() => {
        window.__origSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function() {
            throw new DOMException('Quota exceeded', 'QuotaExceededError');
        };
    }""")
    page.click("#star-store")
    expect(page.locator("#star-note")).to_have_value(draft)
    expect(page.locator("#star-message")).to_contain_text("本地存储空间已满")
    page.evaluate("() => { Storage.prototype.setItem = window.__origSetItem; }")

    # Post-reset reflection save succeeds and persists across reload
    page.click("#star-store")
    expect(page.locator("#star-message")).to_contain_text("已保存到本机")
    expect(page.locator("#reply-count")).to_contain_text("1")
    saved_refs = json.loads(page.evaluate("(k) => localStorage.getItem(k)", REFLECTIONS_KEY))
    assert len(saved_refs) == 1 and saved_refs[0]["words"] == draft
    page.reload(wait_until="networkidle")
    expect(page.locator("#reply-count")).to_contain_text("1")


def run_tests():
    server, base_url = start_server(REPO_ROOT)
    console_errors: list[str] = []
    page_errors: list[str] = []
    bad_responses: list[str] = []

    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            for label, vp in VIEWPORTS:
                ctx = browser.new_context(viewport=vp, accept_downloads=True)
                page = ctx.new_page()
                page.set_default_timeout(10000)
                attach_monitors(page, console_errors, page_errors, bad_responses)

                test_corrupt_history_flow(page, base_url, label)
                test_corrupt_reflections_flow(page, base_url, label)

                ctx.close()
                print(f"PASS starwhisper corrupt storage recovery ({label} {vp['width']}x{vp['height']})")

            browser.close()
    finally:
        server.shutdown()

    assert not console_errors, f"Console errors: {console_errors}"
    assert not page_errors, f"Page errors: {page_errors}"
    assert not bad_responses, f"HTTP >= 400 responses: {bad_responses}"
    print("ALL STARWHISPER CORRUPT STORAGE RECOVERY TESTS PASS")


if __name__ == "__main__":
    run_tests()

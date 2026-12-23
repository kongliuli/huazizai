#!/usr/bin/env python3
"""Playwright regression test for StarWhisper history delete failure handling.

Verifies on both desktop (1280x800) and mobile (390x844):
1. Single-item delete under QuotaExceededError preserves history records, badge count
   (never "undefined"), history list items, localStorage record, shows failure toast,
   and produces zero console/page errors.
2. Single-item delete under SecurityError while viewing that record from history
   preserves the back button, badge count, and localStorage without crashing.
3. Clear-all delete under SecurityError on Storage.prototype.removeItem preserves
   history records, badge count, list items, and localStorage, and shows failure toast.
4. Normal single-item delete and clear-all delete succeed when localStorage is writable.
5. Zero console errors, zero uncaught page errors, zero HTTP >= 400 responses, and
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
STORAGE_KEY = "huazizai:starwhisper:history:1"
SHOTS_DIR = Path(os.environ["STARWHISPER_SHOTS_DIR"]) if os.environ.get("STARWHISPER_SHOTS_DIR") else None

VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]

SAMPLE_RECORDS = [
    {
        "id": "rec_test_1",
        "createdAt": 1766000000000,
        "question": "今天适合把重点放在哪里？",
        "spreadMode": "single",
        "deckScope": "major",
        "isCollector": True,
        "skin": "default",
        "drawnCards": [
            {
                "cardId": "major-00",
                "nameZh": "愚者",
                "nameEn": "THE FOOL",
                "roman": "0",
                "isReversed": False,
                "orientationZh": "正位",
                "positionZh": "今日指引",
            }
        ],
        "reading": {
            "headline": "轻装出发，先迈出第一步",
            "energy_score": 88,
            "card_reading": "正位「愚者」提醒你保留好奇心。",
            "action_advice": "挑一件最轻快的小事开始。",
            "lucky_element": "鎏金色 · 热拿铁",
            "poster_quote": "风起的时候，轻装的人最先抵达。",
            "poster_excerpt": "正位「愚者」提醒你保留好奇心。",
            "followup_hooks": ["我能先做哪一件小事？"],
            "source": "local",
        },
        "followUp": None,
    },
    {
        "id": "rec_test_2",
        "createdAt": 1765900000000,
        "question": "这周如何保持专注？",
        "spreadMode": "single",
        "deckScope": "major",
        "isCollector": True,
        "skin": "default",
        "drawnCards": [
            {
                "cardId": "major-01",
                "nameZh": "魔术师",
                "nameEn": "THE MAGICIAN",
                "roman": "I",
                "isReversed": False,
                "orientationZh": "正位",
                "positionZh": "今日指引",
            }
        ],
        "reading": {
            "headline": "工具已齐备，专注当下即可",
            "energy_score": 91,
            "card_reading": "正位「魔术师」象征行动力与整合。",
            "action_advice": "关掉多余标签页，专注二十分钟。",
            "lucky_element": "星夜靛蓝 · 钢笔",
            "poster_quote": "把注意力收拢到指尖。",
            "poster_excerpt": "正位「魔术师」象征行动力与整合。",
            "followup_hooks": ["哪一步最关键？"],
            "source": "local",
        },
        "followUp": None,
    },
]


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


def seed_history(page, records):
    page.evaluate(
        "([key, val]) => { localStorage.clear(); localStorage.setItem(key, val); }",
        [STORAGE_KEY, json.dumps(records, ensure_ascii=False)],
    )


def get_stored_records(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", STORAGE_KEY)
    return None if raw is None else json.loads(raw)


def run_tests():
    server, base_url = start_server(REPO_ROOT)
    console_errors: list[str] = []
    page_errors: list[str] = []
    bad_responses: list[str] = []

    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            for label, vp in VIEWPORTS:
                ctx = browser.new_context(viewport=vp)
                page = ctx.new_page()
                page.set_default_timeout(8000)
                attach_monitors(page, console_errors, page_errors, bad_responses)
                page.on("dialog", lambda d: d.accept())

                page.goto(f"{base_url}/apps/starwhisper/index.html", wait_until="networkidle")
                seed_history(page, SAMPLE_RECORDS)
                page.reload(wait_until="networkidle")

                # Verify initial state
                badge = page.locator("#header-history-count")
                expect(badge).to_be_visible()
                expect(badge).to_have_text("2")
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), (
                    f"[{label}] horizontal overflow on initial load"
                )

                # Open history modal
                page.click("#open-history-btn")
                expect(page.locator("#history-modal")).to_be_visible()
                items = page.locator("#history-list .history-item")
                expect(items).to_have_count(2)

                # 1. Single-item delete under QuotaExceededError
                page.evaluate("""() => {
                    window.__origSetItem = Storage.prototype.setItem;
                    Storage.prototype.setItem = function() {
                        throw new DOMException('Quota exceeded', 'QuotaExceededError');
                    };
                }""")
                page.locator(".history-item-delete").first.click()

                expect(badge).to_be_visible()
                expect(badge).to_have_text("2")
                expect(items).to_have_count(2)
                expect(page.locator("#history-empty-state")).to_be_hidden()
                expect(page.locator("#toast-region")).to_contain_text("没有删除，请检查本机存储权限。")
                stored = get_stored_records(page)
                assert stored is not None and len(stored) == 2, f"[{label}] expected 2 stored records after QuotaExceededError"
                save_shot(page, f"starwhisper-delete-quota-error-{label}.png")

                # 2. Single-item delete under SecurityError while viewing that record from history
                page.evaluate("""() => {
                    Storage.prototype.setItem = function() {
                        throw new DOMException('The operation is insecure.', 'SecurityError');
                    };
                }""")
                # Open the first record from history so d.currentRecordId and viewingFromHistory are set
                page.locator(".history-item-open").first.click()
                expect(page.locator("#step-reading")).to_be_visible()
                expect(page.locator("#reading-history-back-btn")).to_be_visible()

                # Re-open history and attempt to delete the currently viewed record
                page.click("#reading-history-back-btn")
                expect(page.locator("#history-modal")).to_be_visible()
                page.locator(".history-item-delete").first.click()

                expect(badge).to_have_text("2")
                expect(items).to_have_count(2)
                expect(page.locator("#toast-region")).to_contain_text("没有删除，请检查本机存储权限。")
                assert len(get_stored_records(page)) == 2, f"[{label}] expected 2 stored records after SecurityError"
                # Close modal and verify back button is still visible (d.currentRecordId / viewingFromHistory preserved)
                page.click("#history-close-btn")
                expect(page.locator("#reading-history-back-btn")).to_be_visible()

                # 3. Clear-all delete under SecurityError on removeItem
                page.click("#reading-history-back-btn")
                expect(page.locator("#history-modal")).to_be_visible()
                page.evaluate("""() => {
                    window.__origRemoveItem = Storage.prototype.removeItem;
                    Storage.prototype.removeItem = function() {
                        throw new DOMException('The operation is insecure.', 'SecurityError');
                    };
                }""")
                page.click("#history-clear-btn")

                expect(badge).to_have_text("2")
                expect(items).to_have_count(2)
                expect(page.locator("#history-empty-state")).to_be_hidden()
                expect(page.locator("#toast-region")).to_contain_text("本机记录暂时无法清除。")
                assert len(get_stored_records(page)) == 2, f"[{label}] expected 2 stored records after failed clear-all"

                # 4. Restore writable localStorage -> normal single-item delete & clear-all succeed
                page.evaluate("""() => {
                    Storage.prototype.setItem = window.__origSetItem;
                    Storage.prototype.removeItem = window.__origRemoveItem;
                }""")
                page.locator(".history-item-delete").first.click()
                expect(badge).to_have_text("1")
                expect(items).to_have_count(1)
                expect(page.locator("#toast-region")).to_contain_text("已删除该条本机记录")
                stored_after_one = get_stored_records(page)
                assert len(stored_after_one) == 1 and stored_after_one[0]["id"] == "rec_test_2"

                page.click("#history-clear-btn")
                expect(badge).to_be_hidden()
                expect(items).to_have_count(0)
                expect(page.locator("#history-empty-state")).to_be_visible()
                expect(page.locator("#toast-region")).to_contain_text("已清空全部本机记录")
                assert get_stored_records(page) is None

                ctx.close()
                print(f"PASS starwhisper history delete regression ({label} {vp['width']}x{vp['height']})")

            browser.close()
    finally:
        server.shutdown()

    assert not console_errors, f"Console errors: {console_errors}"
    assert not page_errors, f"Page errors: {page_errors}"
    assert not bad_responses, f"HTTP >= 400 responses: {bad_responses}"
    print("ALL STARWHISPER HISTORY DELETE REGRESSION TESTS PASS")


if __name__ == "__main__":
    run_tests()

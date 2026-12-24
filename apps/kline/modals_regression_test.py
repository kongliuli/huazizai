"""Regression tests for Kline native <dialog> modals (history drawer & 3:4 poster)."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]
HISTORY_KEY = "chronobazi_local_history_v1"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def launch_browser(pw):
    try:
        return pw.chromium.launch(headless=True)
    except Exception:
        for kwargs in (
            {"headless": True, "executable_path": "/usr/bin/google-chrome"},
            {"headless": True, "channel": "msedge"},
        ):
            try:
                return pw.chromium.launch(**kwargs)
            except Exception:
                continue
        raise


def assert_focus_inside(page, dialog_selector):
    inside = page.evaluate(
        """(sel) => {
            const dlg = document.querySelector(sel);
            const active = document.activeElement;
            return !!(dlg && active && dlg.contains(active));
        }""",
        dialog_selector,
    )
    assert inside, f"Expected activeElement inside {dialog_selector}"


def run_viewport(browser, base_url, label, viewport, shot_dir=None):
    context = browser.new_context(viewport=viewport, accept_downloads=True)
    page = context.new_page()
    page.set_default_timeout(10000)

    console_errors = []
    page_errors = []
    bad_responses = []

    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on(
        "response",
        lambda res: bad_responses.append((res.status, res.url))
        if res.status >= 400
        else None,
    )

    page.goto(f"{base_url}/apps/kline/index.html", wait_until="networkidle")

    # 1. Navigate to input view and generate a chart so a real archive is saved in localStorage
    page.locator('button[aria-label="人生 K 线，返回生辰录入"]').click()
    page.locator("details.birth-details summary").click()
    page.get_by_role("button", name="下一步：查看百年时间轴").click()
    poster_trigger = page.locator('button[aria-label="导出海报 · 预览并导出 3:4 海报"]')
    poster_trigger.wait_for(state="visible")

    saved_before = page.evaluate(f"() => localStorage.getItem({HISTORY_KEY!r})")
    assert saved_before, "Expected localStorage archive to be created after chart generation"
    parsed_before = json.loads(saved_before)
    assert isinstance(parsed_before, list) and len(parsed_before) >= 1

    # 2. Test 3:4 Poster modal (<dialog class="poster-preview-dialog">)
    poster_trigger.focus()
    poster_trigger.click()

    poster_dialog = page.locator("dialog.poster-preview-dialog[open]")
    poster_dialog.wait_for(state="visible")
    assert page.locator("dialog.poster-preview-dialog[open]").count() == 1
    assert page.evaluate("() => getComputedStyle(document.documentElement).overflow") == "hidden"
    assert_focus_inside(page, "dialog.poster-preview-dialog[open]")
    assert page.evaluate("() => document.activeElement?.getAttribute('aria-label')") == "关闭"

    # Verify canvas is visible and rendered (non-blank 1080x1440)
    canvas_info = page.evaluate(
        """() => {
            const c = document.querySelector('dialog.poster-preview-dialog canvas');
            if (!c) return null;
            const ctx = c.getContext('2d');
            const sample = ctx.getImageData(0, 0, Math.min(c.width, 64), Math.min(c.height, 64)).data;
            let nonZero = 0;
            for (let i = 0; i < sample.length; i += 4) {
                if (sample[i + 3] > 0) nonZero++;
            }
            return { width: c.width, height: c.height, hidden: c.hidden, nonZero };
        }"""
    )
    assert canvas_info is not None
    assert canvas_info["width"] == 1080 and canvas_info["height"] == 1440
    assert canvas_info["hidden"] is False
    assert canvas_info["nonZero"] > 0

    if shot_dir:
        page.screenshot(path=str(shot_dir / f"kline-poster-canvas-{label}.png"))

    # Click save -> renders <img> long-press fallback and hides <canvas>
    save_btn = poster_dialog.get_by_role("button", name="保存 1080×1440 海报（PNG）")
    save_btn.click()

    fallback_img = poster_dialog.locator('img[alt="1080×1440 岁序海报预览"]')
    fallback_img.wait_for(state="visible")
    img_src = fallback_img.get_attribute("src") or ""
    assert img_src.startswith("data:image/png;base64,"), "Expected PNG data URL on fallback <img>"
    assert poster_dialog.locator("canvas").evaluate("el => el.hidden") is True
    assert "长按预览图保存" in poster_dialog.locator('[role="status"]').inner_text()

    if shot_dir:
        page.screenshot(path=str(shot_dir / f"kline-poster-img-fallback-{label}.png"))

    # Switching theme hides <img> and shows <canvas> again
    poster_dialog.get_by_role("button", name="天文星历时序仪（深色刻度）").click()
    assert poster_dialog.locator('img[alt="1080×1440 岁序海报预览"]').count() == 0
    assert poster_dialog.locator("canvas").evaluate("el => el.hidden") is False

    # Simulate restricted mobile WebView where temporary <a download>.click() throws
    page.evaluate(
        """() => {
            window.__origAnchorClick = HTMLAnchorElement.prototype.click;
            HTMLAnchorElement.prototype.click = function() {
                throw new Error('Blocked download in WebView');
            };
        }"""
    )
    try:
        poster_dialog.get_by_role("button", name="保存 1080×1440 海报（PNG）").click()
        fallback_img.wait_for(state="visible")
        assert (fallback_img.get_attribute("src") or "").startswith("data:image/png;base64,")
        assert "可长按预览图保存" in poster_dialog.locator('[role="status"]').inner_text()
    finally:
        page.evaluate(
            """() => {
                if (window.__origAnchorClick) {
                    HTMLAnchorElement.prototype.click = window.__origAnchorClick;
                    delete window.__origAnchorClick;
                }
            }"""
        )

    # Toggling birth details hides <img> and shows <canvas> again
    poster_dialog.get_by_role("switch").click()
    assert poster_dialog.locator('img[alt="1080×1440 岁序海报预览"]').count() == 0
    assert poster_dialog.locator("canvas").evaluate("el => el.hidden") is False

    # Escape closes poster modal and restores focus to opener
    page.keyboard.press("Escape")
    poster_dialog.wait_for(state="detached")
    assert page.locator("dialog[open]").count() == 0
    assert page.evaluate("() => getComputedStyle(document.documentElement).overflow") != "hidden"
    assert page.evaluate("() => document.activeElement?.getAttribute('aria-label')") == "导出海报 · 预览并导出 3:4 海报"

    # Backdrop click closes poster modal and restores focus to opener
    poster_trigger.click()
    poster_dialog.wait_for(state="visible")
    page.mouse.click(4, 4)
    poster_dialog.wait_for(state="detached")
    assert page.locator("dialog[open]").count() == 0
    assert page.evaluate("() => document.activeElement?.getAttribute('aria-label')") == "导出海报 · 预览并导出 3:4 海报"

    # 3. Test Local History drawer (<dialog class="history-drawer-dialog">) from header
    history_trigger = page.locator("header button").filter(has_text="历史").first
    history_trigger.wait_for(state="visible")
    history_trigger.focus()
    history_trigger.click()

    history_dialog = page.locator("dialog.history-drawer-dialog[open]")
    history_dialog.wait_for(state="visible")
    assert page.locator("dialog.history-drawer-dialog[open]").count() == 1
    assert page.evaluate("() => getComputedStyle(document.documentElement).overflow") == "hidden"
    assert_focus_inside(page, "dialog.history-drawer-dialog[open]")
    assert page.evaluate("() => document.activeElement?.getAttribute('aria-label')") == "关闭"

    if shot_dir:
        page.screenshot(path=str(shot_dir / f"kline-history-drawer-{label}.png"))

    # Escape closes history drawer and restores focus to opener
    page.keyboard.press("Escape")
    history_dialog.wait_for(state="detached")
    assert page.locator("dialog[open]").count() == 0
    assert page.evaluate("() => getComputedStyle(document.documentElement).overflow") != "hidden"
    assert "历史" in (page.evaluate("() => document.activeElement?.innerText || ''"))

    # Re-open and close via backdrop click (desktop) or close button (mobile where drawer is 100vw)
    history_trigger.click()
    history_dialog.wait_for(state="visible")
    if viewport["width"] > 500:
        page.mouse.click(20, 200)
    else:
        history_dialog.locator('button[aria-label="关闭"]').click()
    history_dialog.wait_for(state="detached")
    assert page.locator("dialog[open]").count() == 0
    assert "历史" in (page.evaluate("() => document.activeElement?.innerText || ''"))

    # 4. Verify localStorage archive is preserved untouched
    saved_after = page.evaluate(f"() => localStorage.getItem({HISTORY_KEY!r})")
    assert saved_after == saved_before, "localStorage archive changed unexpectedly"

    assert not console_errors, f"[{label}] Console errors: {console_errors}"
    assert not page_errors, f"[{label}] Page errors: {page_errors}"
    assert not bad_responses, f"[{label}] HTTP >=400 responses: {bad_responses}"
    context.close()
    print(f"PASS kline modals regression ({label} {viewport['width']}x{viewport['height']})", flush=True)


def main():
    shot_dir = Path(os.environ["KLINE_SHOT_DIR"]) if os.environ.get("KLINE_SHOT_DIR") else None
    if shot_dir:
        shot_dir.mkdir(parents=True, exist_ok=True)

    handler = partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{server.server_port}"

    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            try:
                for label, viewport in VIEWPORTS:
                    run_viewport(browser, base_url, label, viewport, shot_dir=shot_dir)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()

"""Playwright keyboard focus regression tests for Battery 8 (desktop & mobile)."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]
SAFE_PLAYTHROUGH = [
    "s1-lpm",
    "s2-qr",
    "s3-sleep",
    "s4-warm",
    "s5-blind",
    "s6-scan",
]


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


def active_info(page):
    return page.evaluate(
        """() => {
            const el = document.activeElement;
            if (!el) return { tag: null, id: '', cls: '', choiceId: '' };
            return {
                tag: el.tagName,
                id: el.id || '',
                cls: typeof el.className === 'string' ? el.className : '',
                choiceId: el.dataset?.choiceId || '',
            };
        }"""
    )


def assert_no_horizontal_overflow(page, context_label):
    metrics = page.evaluate(
        "() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })"
    )
    assert metrics["scrollWidth"] <= metrics["innerWidth"], (
        f"[{context_label}] Horizontal overflow detected: "
        f"scrollWidth={metrics['scrollWidth']} > innerWidth={metrics['innerWidth']}"
    )


def tab_to_choice(page, choice_id, label):
    """Press Tab from #scene-title (or earlier) and verify first choice is reached, then select target."""
    page.keyboard.press("Tab")
    info = active_info(page)
    assert "choice-btn" in info["cls"], (
        f"[{label}] Expected Tab from #scene-title to land on first .choice-btn, got {info}"
    )
    for _ in range(6):
        if info["choiceId"] == choice_id:
            return
        page.keyboard.press("Tab")
        info = active_info(page)
    raise AssertionError(f"[{label}] Could not reach choice {choice_id} via Tab; last active={info}")


def run_viewport(browser, base_url, label, viewport, shot_dir=None):
    context = browser.new_context(viewport=viewport)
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

    page.goto(f"{base_url}/apps/battery-8/index.html", wait_until="networkidle")
    assert_no_horizontal_overflow(page, f"{label}:initial")

    # 1. Initial load must NOT steal focus from skip link or announce prematurely.
    initial_active = active_info(page)
    assert initial_active["tag"] == "BODY", (
        f"[{label}] Initial load should leave focus on BODY, got {initial_active}"
    )
    assert page.locator("#sr-stage-status").text_content() == "", (
        f"[{label}] #sr-stage-status should be empty on initial load"
    )

    page.keyboard.press("Tab")
    first_tab = active_info(page)
    assert "skip-link" in first_tab["cls"], (
        f"[{label}] First Tab should reach .skip-link, got {first_tab}"
    )

    # Move focus to #scene-title via Tab through skip-link -> main -> ... or direct focus to start keyboard loop.
    page.locator("#scene-title").focus()
    assert active_info(page)["id"] == "scene-title"

    # 2. Full keyboard playthrough across all 6 stages.
    for idx, choice_id in enumerate(SAFE_PLAYTHROUGH):
        tab_to_choice(page, choice_id, f"{label}:stage-{idx + 1}")
        page.keyboard.press("Enter")

        if idx < len(SAFE_PLAYTHROUGH) - 1:
            next_stage_num = idx + 2
            page.wait_for_function(
                """(expectedStep) => {
                    const stepText = document.getElementById('hud-step')?.textContent || '';
                    const btn = document.querySelector('#choices-list button');
                    return stepText.includes(expectedStep) && btn && !btn.disabled;
                }""",
                arg=f"第 {next_stage_num} / 6 段",
            )
            info = active_info(page)
            assert info["id"] == "scene-title", (
                f"[{label}] Stage {next_stage_num} transition dropped focus: expected #scene-title, got {info}"
            )
            headline = page.locator("#scene-title").text_content().strip()
            sr_stage = page.locator("#sr-stage-status").text_content().strip()
            assert f"第 {next_stage_num} / 6 段" in sr_stage, (
                f"[{label}] Missing stage index in #sr-stage-status: {sr_stage!r}"
            )
            assert headline in sr_stage, (
                f"[{label}] Missing headline {headline!r} in #sr-stage-status: {sr_stage!r}"
            )
            assert "%" in sr_stage, (
                f"[{label}] Missing battery percentage in #sr-stage-status: {sr_stage!r}"
            )
            assert_no_horizontal_overflow(page, f"{label}:stage-{next_stage_num}")
            if shot_dir and label == "desktop" and next_stage_num == 2:
                page.screenshot(path=str(shot_dir / "battery8-stage2-focus-desktop.png"))
        else:
            # 3. Ending reveal focuses #ending-title and allows Tab directly to action buttons.
            page.locator("#ending-view").wait_for(state="visible")
            info = active_info(page)
            assert info["id"] == "ending-title", (
                f"[{label}] Ending reveal dropped focus: expected #ending-title, got {info}"
            )
            sr_status = page.locator("#sr-status").text_content().strip()
            assert "本局结束：" in sr_status, (
                f"[{label}] Expected ending announcement in #sr-status, got {sr_status!r}"
            )
            assert page.locator("#sr-stage-status").text_content() == "", (
                f"[{label}] #sr-stage-status should be cleared on ending reveal"
            )
            assert_no_horizontal_overflow(page, f"{label}:ending")
            if shot_dir and label == "desktop":
                page.screenshot(path=str(shot_dir / "battery8-ending-focus-desktop.png"))

            for expected_btn in ("replay-btn", "download-btn", "copy-btn"):
                page.keyboard.press("Tab")
                btn_info = active_info(page)
                assert btn_info["id"] == expected_btn, (
                    f"[{label}] Expected Tab to reach #{expected_btn}, got {btn_info}"
                )

    # 4. Reset via #replay-btn using keyboard.
    page.keyboard.press("Shift+Tab")
    page.keyboard.press("Shift+Tab")
    assert active_info(page)["id"] == "replay-btn"
    page.keyboard.press("Enter")

    page.locator("#play-view").wait_for(state="visible")
    assert page.locator("#ending-view").is_hidden()
    reset_active = active_info(page)
    assert reset_active["id"] == "scene-title", (
        f"[{label}] Reset dropped focus: expected #scene-title, got {reset_active}"
    )
    assert "第 1 / 6 段" in page.locator("#hud-step").text_content()
    assert page.locator("#battery-percent").text_content().strip() == "8"
    assert "已重置到 8% 电量" in page.locator("#sr-status").text_content()
    assert page.locator("#sr-stage-status").text_content() == "", (
        f"[{label}] #sr-stage-status should stay empty on reset to avoid colliding with #sr-status"
    )

    # 5. Gallery dialog focus return & guard against pending stage timer stealing focus.
    page.locator("#gallery-btn").click()
    page.locator("#gallery-dialog[open]").wait_for(state="visible")
    page.locator("#gallery-close").click()
    assert page.locator("#gallery-dialog[open]").count() == 0
    assert active_info(page)["id"] == "gallery-btn", (
        f"[{label}] Closing #gallery-dialog should return focus to #gallery-btn, got {active_info(page)}"
    )

    # Trigger a choice transition, then immediately open #gallery-dialog before the 220ms timeout fires.
    page.locator('button[data-choice-id="s1-lpm"]').click()
    page.locator("#gallery-btn").click()
    page.locator("#gallery-dialog[open]").wait_for(state="visible")
    page.wait_for_timeout(450)
    assert page.locator("#gallery-dialog[open]").count() == 1, (
        f"[{label}] Gallery dialog should remain open after stage timeout"
    )
    dialog_active = active_info(page)
    assert dialog_active["id"] != "scene-title", (
        f"[{label}] Pending stage timeout stole focus out of open #gallery-dialog: {dialog_active}"
    )
    page.keyboard.press("Escape")
    assert page.locator("#gallery-dialog[open]").count() == 0
    assert active_info(page)["id"] == "gallery-btn", (
        f"[{label}] Pressing Escape on #gallery-dialog should return focus to #gallery-btn, got {active_info(page)}"
    )

    # 6. Pointer / touch click should not leave a stray visible outline on #scene-title.
    page.goto(f"{base_url}/apps/battery-8/index.html", wait_until="networkidle")
    page.locator('button[data-choice-id="s1-lpm"]').click()
    page.wait_for_function(
        """() => {
            const stepText = document.getElementById('hud-step')?.textContent || '';
            const btn = document.querySelector('#choices-list button');
            return stepText.includes('第 2 / 6 段') && btn && !btn.disabled;
        }"""
    )
    pointer_outline = page.evaluate(
        """() => {
            const el = document.getElementById('scene-title');
            return {
                isActive: document.activeElement === el,
                matchesFocusVisible: el.matches(':focus-visible'),
                outlineStyle: getComputedStyle(el).outlineStyle,
            };
        }"""
    )
    assert pointer_outline["isActive"] is True
    assert pointer_outline["matchesFocusVisible"] is False, (
        f"[{label}] Pointer click should not trigger :focus-visible on #scene-title: {pointer_outline}"
    )
    assert pointer_outline["outlineStyle"] == "none", (
        f"[{label}] Expected no stray outline on pointer-focused #scene-title, got {pointer_outline}"
    )
    assert_no_horizontal_overflow(page, f"{label}:pointer-stage2")
    if shot_dir and label == "mobile":
        page.screenshot(path=str(shot_dir / "battery8-stage2-pointer-mobile.png"))

    assert not console_errors, f"[{label}] Console errors: {console_errors}"
    assert not page_errors, f"[{label}] Page errors: {page_errors}"
    assert not bad_responses, f"[{label}] HTTP >= 400 responses: {bad_responses}"

    context.close()
    print(f"PASS battery-8 focus regression ({label} {viewport['width']}x{viewport['height']})")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--shots", type=Path, help="Optional directory to save verification screenshots")
    args = parser.parse_args()
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)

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
                    run_viewport(browser, base_url, label, viewport, shot_dir=args.shots)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()

    print("ALL BATTERY-8 KEYBOARD FOCUS REGRESSION CHECKS PASSED")


if __name__ == "__main__":
    sys.exit(main())

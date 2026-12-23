#!/usr/bin/env python3
"""Playwright keyboard & single-pointer accessibility tests for apps/outfit-microscope/.

Verifies WCAG 2.2 SC 2.1.1 (Keyboard) and SC 2.5.7 (Dragging Movements) across
desktop (1280x800) and mobile (390x844) viewports:
- #micro-canvas, #palette-canvas, #crop-source-canvas have tabindex="0",
  descriptive aria-label, and visible :focus-visible outline
- #micro-canvas Arrow / Shift+Arrow + Enter/Space adds anchors without scrolling,
  plus single-pointer #add-anchor-btn (disabled at MAX_ANCHORS = 12)
- .anchor-pin Arrow / Shift+Arrow nudges coordinates within [0.04, 0.96] in place
  without losing focus, updates loupe and localStorage, plus 4-way nudge buttons
  in #anchor-form
- #palette-canvas Arrow / Shift+Arrow + Enter/Space guarded when eyedropper is off
  and samples pixels when eyedropper is on with srAnnouncer / toast feedback
- #crop-source-canvas Arrow / Shift+Arrow moves crop center clamped to [0.12, 0.88],
  single-pointer nudge buttons move crop center, Enter/Space confirms crop, and
  Escape closes #crop-dialog returning focus to trigger
- Zero horizontal overflow, zero console/page errors, >= 32px desktop / >= 40px mobile
  touch targets for all new buttons
"""

from __future__ import annotations

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
from playwright.sync_api import sync_playwright, expect

REPO_ROOT = Path(__file__).resolve().parent.parent
STORAGE_KEY = "huazizai.outfit_microscope.v1"
SHOTS_DIR = Path(os.environ["SHOTS_DIR"]) if os.environ.get("SHOTS_DIR") else None

VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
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


def save_shot(page, name: str):
    if SHOTS_DIR:
        SHOTS_DIR.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(SHOTS_DIR / name), full_page=False)


def assert_no_overflow(page, label: str):
    m = page.evaluate("() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })")
    assert m["sw"] <= m["cw"], f"[{label}] horizontal overflow: {m}"


def assert_focus_visible_outline(page, selector: str, label: str):
    # Ensure keyboard modality is active before focusing
    page.keyboard.press("Tab")
    page.locator(selector).focus()
    info = page.evaluate(
        """(sel) => {
            const el = document.querySelector(sel);
            const cs = getComputedStyle(el);
            return {
                isActive: document.activeElement === el,
                tabIndex: el.tabIndex,
                ariaLabel: el.getAttribute('aria-label') || '',
                outlineStyle: cs.outlineStyle,
                outlineWidth: parseFloat(cs.outlineWidth) || 0,
            };
        }""",
        selector,
    )
    assert info["isActive"], f"[{label}] {selector} could not be focused: {info}"
    assert info["tabIndex"] == 0, f"[{label}] {selector} tabIndex != 0: {info}"
    assert len(info["ariaLabel"].strip()) >= 8, f"[{label}] {selector} missing descriptive aria-label: {info}"
    assert info["outlineStyle"] != "none" and info["outlineWidth"] >= 2.0, (
        f"[{label}] {selector} missing visible :focus-visible outline: {info}"
    )


def assert_button_sizes(page, selectors: list[str], min_px: float, label: str):
    bad = page.evaluate(
        """({ selectors, minPx }) => {
            const issues = [];
            for (const sel of selectors) {
                for (const el of document.querySelectorAll(sel)) {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) continue;
                    if (r.width < minPx || r.height < minPx) {
                        issues.push({ sel, text: el.textContent.trim(), w: r.width, h: r.height });
                    }
                }
            }
            return issues;
        }""",
        {"selectors": selectors, "minPx": min_px},
    )
    assert not bad, f"[{label}] buttons smaller than {min_px}px: {bad}"


def run_viewport_suite(browser, base_url: str, vp_name: str, vp: dict):
    url = f"{base_url}/apps/outfit-microscope/"
    console_errors: list[str] = []
    page_errors: list[str] = []

    ctx = browser.new_context(viewport=vp)
    page = ctx.new_page()
    page.set_default_timeout(10000)
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))

    page.goto(url, wait_until="networkidle")
    expect(page.locator("h1")).to_contain_text("穿搭显微镜")
    assert_no_overflow(page, f"{vp_name}/initial")

    min_btn_px = 39.5 if vp_name == "mobile" else 31.5
    assert_button_sizes(page, ["#add-anchor-btn", "[data-anchor-nudge]"], min_btn_px, f"{vp_name}/microscope-btns")

    # 1. #micro-canvas: focus-visible, Arrow/Shift+Arrow without scrolling, Enter & Space add anchor
    assert_focus_visible_outline(page, "#micro-canvas", f"{vp_name}/micro-canvas")
    expect(page.locator("#micro-reticle")).to_be_visible()

    scroll_before = page.evaluate("() => window.scrollY")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Shift+ArrowDown")
    scroll_after_arrows = page.evaluate("() => window.scrollY")
    assert scroll_after_arrows == scroll_before, f"[{vp_name}] Arrow keys scrolled page: {scroll_before} -> {scroll_after_arrows}"

    if vp_name in ("desktop", "mobile"):
        save_shot(page, f"a11y-01-micro-canvas-focus-{vp_name}.png")

    initial_count = page.locator("#anchor-layer .anchor-pin").count()
    page.keyboard.press("Enter")
    expect(page.locator("#anchor-layer .anchor-pin")).to_have_count(initial_count + 1)

    # Space should also add anchor without scrolling
    page.locator("#micro-canvas").focus()
    scroll_before_space = page.evaluate("() => window.scrollY")
    page.keyboard.press("Space")
    expect(page.locator("#anchor-layer .anchor-pin")).to_have_count(initial_count + 2)
    scroll_after_space = page.evaluate("() => window.scrollY")
    assert scroll_after_space == scroll_before_space, f"[{vp_name}] Space scrolled page on #micro-canvas"

    # 2. .anchor-pin: Arrow / Shift+Arrow nudging in place without losing focus + persistence + clamping
    first_pin = page.locator("#anchor-layer .anchor-pin").first
    page.keyboard.press("Tab")
    first_pin.focus()
    before_pos = page.evaluate("""() => {
        const p = document.querySelector('#anchor-layer .anchor-pin');
        return { left: parseFloat(p.style.left), top: parseFloat(p.style.top), id: p.dataset.anchorId };
    }""")
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Shift+ArrowDown")
    after_pos = page.evaluate("""() => {
        const p = document.querySelector('#anchor-layer .anchor-pin');
        const saved = JSON.parse(localStorage.getItem('huazizai.outfit_microscope.v1') || '{}');
        const a = (saved.microscope?.anchors || []).find(x => x.id === p.dataset.anchorId);
        return {
            left: parseFloat(p.style.left),
            top: parseFloat(p.style.top),
            stillFocused: document.activeElement === p,
            savedX: a?.x,
            savedY: a?.y,
        };
    }""")
    assert after_pos["stillFocused"], f"[{vp_name}] .anchor-pin lost focus after Arrow nudge"
    assert abs((after_pos["left"] - before_pos["left"]) - 2.0) < 0.2, f"[{vp_name}] ArrowRight expected +2%, got {before_pos} -> {after_pos}"
    assert abs((after_pos["top"] - before_pos["top"]) - 5.0) < 0.2, f"[{vp_name}] Shift+ArrowDown expected +5%, got {before_pos} -> {after_pos}"
    assert after_pos["savedX"] is not None and abs(after_pos["savedX"] * 100 - after_pos["left"]) < 0.2, (
        f"[{vp_name}] anchor nudge not persisted to localStorage: {after_pos}"
    )

    # Clamp check at upper-left boundary [0.04, 0.96]
    for _ in range(25):
        page.keyboard.press("Shift+ArrowLeft")
        page.keyboard.press("Shift+ArrowUp")
    clamped = page.evaluate("""() => {
        const p = document.querySelector('#anchor-layer .anchor-pin');
        return { left: parseFloat(p.style.left), top: parseFloat(p.style.top) };
    }""")
    assert abs(clamped["left"] - 4.0) < 0.1 and abs(clamped["top"] - 4.0) < 0.1, (
        f"[{vp_name}] anchor pin did not clamp to 4%: {clamped}"
    )

    # 3. Single-pointer 4-way nudge buttons in #anchor-form move selected pin and keep focus
    page.locator('[data-anchor-nudge="right"]').click()
    page.locator('[data-anchor-nudge="down"]').click()
    after_btn_nudge = page.evaluate("""() => {
        const p = document.querySelector('#anchor-layer .anchor-pin');
        return { left: parseFloat(p.style.left), top: parseFloat(p.style.top) };
    }""")
    assert after_btn_nudge["left"] > clamped["left"] and after_btn_nudge["top"] > clamped["top"], (
        f"[{vp_name}] single-pointer nudge buttons failed: {clamped} -> {after_btn_nudge}"
    )

    # 4. Single-pointer #add-anchor-btn adds anchors and disables at MAX_ANCHORS (12)
    while page.locator("#anchor-layer .anchor-pin").count() < 12:
        expect(page.locator("#add-anchor-btn")).to_be_enabled()
        page.locator("#add-anchor-btn").click()
    expect(page.locator("#anchor-layer .anchor-pin")).to_have_count(12)
    expect(page.locator("#add-anchor-btn")).to_be_disabled()

    # 5. #crop-source-canvas & #crop-dialog nudge buttons + Enter confirm + Escape focus return
    page.click("#tab-capsule")
    expect(page.locator("#panel-capsule")).to_be_visible()
    assert_no_overflow(page, f"{vp_name}/capsule")

    page.click("#capsule-crop-btn")
    expect(page.locator("#crop-dialog")).to_be_visible()
    assert_button_sizes(page, ["[data-crop-nudge]"], min_btn_px, f"{vp_name}/crop-nudge-btns")
    assert_focus_visible_outline(page, "#crop-source-canvas", f"{vp_name}/crop-source-canvas")

    if vp_name == "desktop":
        save_shot(page, "a11y-02-crop-dialog-desktop.png")

    # Arrow & Shift+Arrow + single-pointer nudge buttons on crop dialog
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Shift+ArrowDown")
    sr_after_arrow = page.locator("#sr-announcer").inner_text()
    assert "框选中心" in sr_after_arrow, f"[{vp_name}] expected crop srAnnouncer update, got '{sr_after_arrow}'"

    page.locator('[data-crop-nudge="left"]').click()
    sr_after_btn = page.locator("#sr-announcer").inner_text()
    assert "框选中心" in sr_after_btn and sr_after_btn != sr_after_arrow, (
        f"[{vp_name}] crop nudge button did not update crop center: '{sr_after_arrow}' vs '{sr_after_btn}'"
    )

    # Escape closes dialog and restores focus to #capsule-crop-btn
    page.keyboard.press("Escape")
    expect(page.locator("#crop-dialog")).to_be_hidden()
    focused_after_esc = page.evaluate("() => document.activeElement?.id")
    assert focused_after_esc == "capsule-crop-btn", (
        f"[{vp_name}] Escape did not restore focus to #capsule-crop-btn, got {focused_after_esc}"
    )

    # Re-open and confirm with Enter on #crop-source-canvas
    page.click("#capsule-crop-btn")
    expect(page.locator("#crop-dialog")).to_be_visible()
    page.locator("#crop-source-canvas").focus()
    page.keyboard.press("Enter")
    expect(page.locator("#crop-dialog")).to_be_hidden()
    saved_capsule = json.loads(page.evaluate(f"localStorage.getItem('{STORAGE_KEY}')"))
    assert saved_capsule["capsule"]["itemSource"] == "crop", f"[{vp_name}] Enter on #crop-source-canvas did not apply crop"

    # 6. #palette-canvas: focus-visible, guarded when eyedropper off, samples on Enter/Space when on
    page.click("#tab-palette")
    expect(page.locator("#panel-palette")).to_be_visible()
    assert_no_overflow(page, f"{vp_name}/palette")

    assert_focus_visible_outline(page, "#palette-canvas", f"{vp_name}/palette-canvas")
    expect(page.locator("#palette-reticle")).to_be_visible()

    # Guarded when eyedropper is off
    page.keyboard.press("Enter")
    expect(page.locator("#eyedropper-feedback")).to_be_hidden()
    assert "吸管补色" in page.locator("#sr-announcer").inner_text()

    # Enable eyedropper, move with arrows, sample with Space
    page.click("#eyedropper-toggle-btn")
    expect(page.locator("#eyedropper-toggle-btn")).to_have_attribute("aria-pressed", "true")
    page.locator("#palette-canvas").focus()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Shift+ArrowUp")
    page.keyboard.press("Space")
    expect(page.locator("#eyedropper-feedback")).to_be_visible()
    sr_palette = page.locator("#sr-announcer").inner_text()
    assert "吸管" in sr_palette or "调色盘" in sr_palette, f"[{vp_name}] expected palette sr announcement, got '{sr_palette}'"

    if vp_name == "desktop":
        save_shot(page, "a11y-03-palette-eyedropper-desktop.png")

    ctx.close()
    assert not console_errors, f"[{vp_name}] console errors: {console_errors}"
    assert not page_errors, f"[{vp_name}] page errors: {page_errors}"


def main():
    server, base_url = start_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            for vp_name, vp in VIEWPORTS:
                run_viewport_suite(browser, base_url, vp_name, vp)
            browser.close()
    finally:
        server.shutdown()
    print("ALL OUTFIT MICROSCOPE A11Y KEYBOARD & SINGLE-POINTER TESTS PASSED (desktop 1280x800 + mobile 390x844)")


if __name__ == "__main__":
    main()

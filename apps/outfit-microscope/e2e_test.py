#!/usr/bin/env python3
"""Playwright E2E tests for 《穿搭显微镜》 (apps/outfit-microscope/).

Covers desktop (1280x800) and mobile (390x844) viewports:
- Unified Manifesto presets, custom editing, and reload persistence
- Module 1: Magnifier (sample switch, add/select anchor, 2x/3x/4x zoom, circle/square, PNG card export)
- Module 2: Multi-wear Capsule (2/3-look mode switch, core item crop, scene edit, PNG comparison card export)
- Module 3: Outfit Palette (auto color extraction, eyedropper pick, reorder, Chinese color rename, delete, PNG poster export)
- Day-1 three-state storage guard (SecurityError, Corrupt JSON lock + <details> + .txt export + 2-step reset, QuotaExceededError)
- Accessibility baseline (<header>/<main>/<h1>, >=24x24px touch targets, <dialog> accessible name & Esc close, form labels)
- Zero console.error, zero pageerror, zero HTTP >= 400, zero horizontal overflow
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


def attach_monitors(page, console_errors, page_errors, bad_responses):
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("response", lambda r: bad_responses.append(f"{r.status} {r.url}") if r.status >= 400 else None)


def save_shot(page, name: str):
    if SHOTS_DIR:
        SHOTS_DIR.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(SHOTS_DIR / name), full_page=False)


def assert_no_horizontal_overflow(page, label: str):
    metrics = page.evaluate("""() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        innerWidth: window.innerWidth,
    })""")
    assert metrics["scrollWidth"] <= metrics["clientWidth"], (
        f"[{label}] horizontal overflow detected: {metrics}"
    )


def assert_a11y_baseline(page, label: str):
    info = page.evaluate("""() => {
        const header = document.querySelector('header');
        const main = document.querySelector('main#main-content');
        const h1 = document.querySelector('h1');
        const skip = document.querySelector('a.skip-link');

        const smallTargets = [];
        const interactive = document.querySelectorAll('button, a[href], input:not([type="file"]), select, textarea, summary');
        for (const el of interactive) {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.width < 24 || r.height < 24) {
                smallTargets.push({
                    tag: el.tagName,
                    id: el.id,
                    cls: el.className,
                    w: Math.round(r.width),
                    h: Math.round(r.height),
                });
            }
        }

        const unlabeledControls = [];
        const controls = document.querySelectorAll('input:not([type="hidden"]), select, textarea');
        for (const el of controls) {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const hasLabel = (el.labels && el.labels.length > 0)
                || !!el.getAttribute('aria-label')
                || !!el.getAttribute('aria-labelledby');
            if (!hasLabel) {
                unlabeledControls.append?.(el.id);
                unlabeledControls.push({ tag: el.tagName, id: el.id, cls: el.className });
            }
        }

        const dialogs = Array.from(document.querySelectorAll('dialog')).map((d) => {
            const labelledBy = d.getAttribute('aria-labelledby');
            const labelEl = labelledBy ? document.getElementById(labelledBy) : null;
            return {
                id: d.id,
                hasAccessibleName: !!(d.getAttribute('aria-label') || (labelEl && labelEl.textContent.trim())),
            };
        });

        return {
            hasHeader: !!header,
            hasMain: !!main && main.tabIndex === -1,
            hasH1: !!h1 && h1.textContent.trim().length > 0,
            hasSkip: !!skip && document.body.firstElementChild === skip,
            smallTargets,
            unlabeledControls,
            dialogs,
        };
    }""")

    assert info["hasHeader"], f"[{label}] missing <header>"
    assert info["hasMain"], f"[{label}] missing <main id='main-content' tabindex='-1'>"
    assert info["hasH1"], f"[{label}] missing <h1>"
    assert info["hasSkip"], f"[{label}] missing skip-link as first body child"
    assert not info["smallTargets"], f"[{label}] interactive controls < 24x24px: {info['smallTargets']}"
    assert not info["unlabeledControls"], f"[{label}] form controls missing accessible label: {info['unlabeledControls']}"
    assert info["dialogs"] and all(d["hasAccessibleName"] for d in info["dialogs"]), (
        f"[{label}] dialog missing accessible name: {info['dialogs']}"
    )


def assert_mobile_ux_targets(page, label: str, check_stage_fold: bool = False):
    assert_no_horizontal_overflow(page, label)
    metrics = page.evaluate("""(checkStageFold) => {
        const smallControls = [];
        const interactive = document.querySelectorAll(
            'button, a[href], label.file-label, input:not([type="file"]):not([type="hidden"]), select, textarea, summary'
        );
        for (const el of interactive) {
            if (el.classList.contains('skip-link')) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.height < 39.5 || r.width < 39.5) {
                smallControls.push({
                    tag: el.tagName,
                    id: el.id,
                    cls: el.className,
                    w: Math.round(r.width * 10) / 10,
                    h: Math.round(r.height * 10) / 10,
                });
            }
        }

        const smallTexts = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (!node.nodeValue || !node.nodeValue.trim()) continue;
            const el = node.parentElement;
            if (!el || el.closest('.sr-only, script, style, [hidden]')) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            const fontSize = parseFloat(style.fontSize);
            if (fontSize < 12) {
                smallTexts.push({
                    tag: el.tagName,
                    cls: el.className,
                    fontSize,
                    text: node.nodeValue.trim().slice(0, 24),
                });
            }
        }

        let stageTop = null;
        let presetsHeight = null;
        let pinHeadOverlaps = [];
        if (checkStageFold) {
            const stage = document.getElementById('micro-stage');
            if (stage) stageTop = Math.round(stage.getBoundingClientRect().top * 10) / 10;
            const presets = document.getElementById('manifesto-presets');
            if (presets) presetsHeight = Math.round(presets.getBoundingClientRect().height * 10) / 10;
            const stageHead = document.querySelector('#panel-microscope .stage-head');
            const headRect = stageHead ? stageHead.getBoundingClientRect() : null;
            if (headRect) {
                for (const pin of document.querySelectorAll('#anchor-layer .anchor-pin')) {
                    const pr = pin.getBoundingClientRect();
                    if (pr.top < headRect.bottom) {
                        pinHeadOverlaps.push({ text: pin.textContent.trim(), pinTop: pr.top, headBottom: headRect.bottom });
                    }
                }
            }
        }

        return { smallControls, smallTexts, stageTop, presetsHeight, pinHeadOverlaps };
    }""", check_stage_fold)

    assert not metrics["smallControls"], (
        f"[{label}] visible mobile controls below 40px: {metrics['smallControls']}"
    )
    assert not metrics["smallTexts"], (
        f"[{label}] visible mobile text below 12px: {metrics['smallTexts']}"
    )
    if check_stage_fold:
        assert metrics["stageTop"] is not None and metrics["stageTop"] < 844, (
            f"[{label}] expected #micro-stage top < 844px (above fold), got {metrics['stageTop']}"
        )
        assert metrics["presetsHeight"] is not None and metrics["presetsHeight"] < 64, (
            f"[{label}] expected single-row .manifesto-presets (< 64px), got {metrics['presetsHeight']}"
        )
        assert not metrics["pinHeadOverlaps"], (
            f"[{label}] anchor pins overlap .stage-head: {metrics['pinHeadOverlaps']}"
        )


def run_core_flows(browser, base_url: str, console_errors, page_errors, bad_responses):
    url = f"{base_url}/apps/outfit-microscope/"

    for vp_name, vp in VIEWPORTS:
        ctx = browser.new_context(viewport=vp, accept_downloads=True)
        page = ctx.new_page()
        page.set_default_timeout(10000)
        attach_monitors(page, console_errors, page_errors, bad_responses)

        page.goto(url, wait_until="networkidle")
        expect(page.locator("h1")).to_contain_text("穿搭显微镜")
        assert_no_horizontal_overflow(page, f"{vp_name}/initial")
        assert_a11y_baseline(page, f"{vp_name}/microscope")
        if vp_name == "mobile":
            assert_mobile_ux_targets(page, "mobile/microscope", check_stage_fold=True)

        # Verify local WebP sample image rendered cleanly onto canvas (non-tainted, photographic variance)
        canvas_stats = page.evaluate("""() => {
            const c = document.getElementById('micro-canvas');
            const ctx = c.getContext('2d', { willReadFrequently: true });
            const d = ctx.getImageData(0, 0, c.width, c.height).data;
            const seen = new Set();
            for (let i = 0; i < d.length; i += 400) {
                seen.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3));
            }
            const loadedWebp = performance.getEntriesByType('resource')
                .map((e) => e.name)
                .filter((name) => name.includes('/apps/outfit-microscope/images/') && name.endsWith('.webp'));
            return { uniqueColors: seen.size, loadedWebpCount: loadedWebp.length };
        }""")
        assert canvas_stats["loadedWebpCount"] >= 1, f"[{vp_name}] expected local WebP sample assets to load"
        assert canvas_stats["uniqueColors"] >= 40, f"[{vp_name}] expected rich photographic canvas pixels, got {canvas_stats}"

        # 1. Unified Manifesto: preset click + custom input + reload persistence
        page.locator(".preset-chip").nth(1).click()
        expect(page.locator("#manifesto-input")).to_have_value("把日常穿成流动的画展")
        page.fill("#manifesto-input", "用细节对抗平庸，把今天穿成展览")
        expect(page.locator("#footer-manifesto-preview")).to_contain_text("用细节对抗平庸")

        page.reload(wait_until="networkidle")
        expect(page.locator("#manifesto-input")).to_have_value("用细节对抗平庸，把今天穿成展览")

        # 2. Module 1: Magnifier (sample switch, add anchor, zoom/shape toggle, export dialog + Esc)
        save_shot(page, f"01-microscope-{vp_name}.png")

        page.click('[data-micro-sample="blazer-vintage"]')
        expect(page.locator("#anchor-counter")).to_contain_text("3 / 12")

        # Click canvas to add anchor 04
        canvas_box = page.locator("#micro-canvas").bounding_box()
        page.locator("#micro-canvas").click(
            position={"x": canvas_box["width"] * 0.5, "y": canvas_box["height"] * 0.72}
        )
        expect(page.locator("#anchor-counter")).to_contain_text("4 / 12")
        page.fill("#anchor-title", "高腰阔腿丹宁折痕")
        page.fill("#anchor-material", "13oz 赤耳原色丹宁")

        # Switch zoom 2x -> 4x and square -> circle
        page.click('[data-zoom="2"]')
        expect(page.locator("#loupe-badge")).to_contain_text("2x")
        page.click('[data-zoom="4"]')
        expect(page.locator("#loupe-badge")).to_contain_text("4x")
        page.click('[data-shape="square"]')
        expect(page.locator("#loupe-frame")).to_have_class("loupe-frame is-square is-focusing")
        page.click('[data-shape="circle"]')

        # Export microscope card PNG
        page.click("#export-microscope-btn")
        expect(page.locator("#export-dialog")).to_be_visible()
        expect(page.locator("#export-dialog-meta")).to_contain_text("用细节对抗平庸")
        img_ok = page.evaluate("() => { const i = document.getElementById('export-preview-img'); return i && i.complete && i.naturalWidth >= 1000; }")
        assert img_ok, f"[{vp_name}] microscope poster preview image did not render"
        if vp_name == "desktop":
            save_shot(page, "04-export-microscope-poster.png")

        with page.expect_download() as dl:
            page.click("#export-download-link")
        assert dl.value.suggested_filename.endswith(".png")

        # Close export dialog with Escape key
        page.keyboard.press("Escape")
        expect(page.locator("#export-dialog")).to_be_hidden()

        # Add anchors 05-08 and verify all 01-08 pins and anchor 08 text export cleanly without footer overlap
        extra_coords = [
            (0.18, 0.25),
            (0.82, 0.25),
            (0.18, 0.80),
            (0.82, 0.80),
        ]
        for idx_offset, (rx, ry) in enumerate(extra_coords, start=5):
            page.locator("#micro-canvas").click(
                position={"x": canvas_box["width"] * rx, "y": canvas_box["height"] * ry}
            )
            expect(page.locator("#anchor-counter")).to_contain_text(f"{idx_offset} / 12")
        page.fill("#anchor-title", "手工包边羊绒袖口")
        page.fill("#anchor-material", "苏格兰粗纺羊绒")

        page.evaluate("""() => {
            window.__posterFillTexts = [];
            const orig = CanvasRenderingContext2D.prototype.fillText;
            window.__origFillText = orig;
            CanvasRenderingContext2D.prototype.fillText = function(text, x, y, maxWidth) {
                window.__posterFillTexts.push({ text: String(text), x, y });
                return orig.apply(this, arguments);
            };
        }""")
        page.click("#export-microscope-btn")
        expect(page.locator("#export-dialog")).to_be_visible()
        poster8_info = page.evaluate("""() => {
            if (window.__origFillText) {
                CanvasRenderingContext2D.prototype.fillText = window.__origFillText;
                delete window.__origFillText;
            }
            const img = document.getElementById('export-preview-img');
            const calls = window.__posterFillTexts || [];
            delete window.__posterFillTexts;
            return {
                complete: !!(img && img.complete),
                naturalWidth: img ? img.naturalWidth : 0,
                naturalHeight: img ? img.naturalHeight : 0,
                calls,
            };
        }""")
        assert poster8_info["complete"], f"[{vp_name}] 8-anchor poster preview image did not render"
        assert poster8_info["naturalWidth"] == 1080, (
            f"[{vp_name}] expected 8-anchor poster width 1080, got {poster8_info['naturalWidth']}"
        )
        assert poster8_info["naturalHeight"] == 1240, (
            f"[{vp_name}] expected 8-anchor poster height 1240, got {poster8_info['naturalHeight']}"
        )
        for pin_num in range(1, 9):
            pin_label = f"{pin_num:02d}"
            matches = [c for c in poster8_info["calls"] if c["text"] == pin_label]
            assert len(matches) >= 2, (
                f"[{vp_name}] expected pin and legend '{pin_label}' in 8-anchor poster, got {matches}"
            )
        anchor08_title_calls = [c for c in poster8_info["calls"] if "手工包边羊绒袖口" in c["text"]]
        assert anchor08_title_calls, f"[{vp_name}] missing anchor 08 title in 8-anchor poster"
        footer_line_y = poster8_info["naturalHeight"] - 98
        assert anchor08_title_calls[-1]["y"] + 28 < footer_line_y, (
            f"[{vp_name}] anchor 08 text overlaps manifesto footer: {anchor08_title_calls[-1]} vs footer_y={footer_line_y}"
        )
        if vp_name == "desktop":
            save_shot(page, "05-export-microscope-poster-8-anchors.png")
        page.keyboard.press("Escape")
        expect(page.locator("#export-dialog")).to_be_hidden()

        # 3. Module 2: One-Item Multi-Wear
        page.click("#tab-capsule")
        expect(page.locator("#panel-capsule")).to_be_visible()
        assert_no_horizontal_overflow(page, f"{vp_name}/capsule")
        assert_a11y_baseline(page, f"{vp_name}/capsule")
        if vp_name == "mobile":
            assert_mobile_ux_targets(page, "mobile/capsule")

        # Toggle 2-set / 3-set mode
        expect(page.locator("#capsule-grid .capsule-card")).to_have_count(3)
        page.click('[data-capsule-mode="2"]')
        expect(page.locator("#capsule-grid .capsule-card")).to_have_count(2)
        page.click('[data-capsule-mode="3"]')
        expect(page.locator("#capsule-grid .capsule-card")).to_have_count(3)

        page.fill("#capsule-item-name", "沙色廓形双排扣风衣")
        page.fill("#capsule-scene-look-1", "周一高管例会")

        # Crop from main photo dialog
        page.click("#capsule-crop-btn")
        expect(page.locator("#crop-dialog")).to_be_visible()
        page.click("#crop-dialog-apply")
        expect(page.locator("#crop-dialog")).to_be_hidden()

        save_shot(page, f"02-capsule-{vp_name}.png")

        # Export capsule comparison poster
        page.click("#export-capsule-btn")
        expect(page.locator("#export-dialog")).to_be_visible()
        expect(page.locator("#export-dialog-title")).to_contain_text("一衣多穿对比卡")
        page.keyboard.press("Escape")
        expect(page.locator("#export-dialog")).to_be_hidden()

        # 4. Module 3: Outfit Palette
        page.click("#tab-palette")
        expect(page.locator("#panel-palette")).to_be_visible()
        assert_no_horizontal_overflow(page, f"{vp_name}/palette")
        assert_a11y_baseline(page, f"{vp_name}/palette")
        if vp_name == "mobile":
            assert_mobile_ux_targets(page, "mobile/palette")

        initial_swatches = page.locator("#swatch-list .swatch-item").count()
        assert initial_swatches >= 3, f"[{vp_name}] expected >= 3 auto-extracted swatches, got {initial_swatches}"

        # Eyedropper pick
        page.click("#eyedropper-toggle-btn")
        expect(page.locator("#eyedropper-toggle-btn")).to_have_attribute("aria-pressed", "true")
        pal_box = page.locator("#palette-canvas").bounding_box()
        page.locator("#palette-canvas").click(
            position={"x": pal_box["width"] * 0.5, "y": pal_box["height"] * 0.25}
        )
        expect(page.locator("#eyedropper-feedback")).to_be_visible()

        # Reorder and rename Chinese color name
        first_hex_before = page.locator("#swatch-list .swatch-item").nth(0).locator(".hex-copy-btn").inner_text()
        second_hex_before = page.locator("#swatch-list .swatch-item").nth(1).locator(".hex-copy-btn").inner_text()
        page.locator("#swatch-list .swatch-item").nth(1).locator('[data-move="up"]').click()
        first_hex_after = page.locator("#swatch-list .swatch-item").nth(0).locator(".hex-copy-btn").inner_text()
        assert first_hex_after == second_hex_before and first_hex_after != first_hex_before, (
            f"[{vp_name}] reorder failed: {first_hex_before} vs {first_hex_after}"
        )

        page.locator("#swatch-list .swatch-item").nth(0).locator(".swatch-name-input").fill("法式焦糖")
        save_shot(page, f"03-palette-{vp_name}.png")

        # Delete last swatch
        count_before_del = page.locator("#swatch-list .swatch-item").count()
        page.locator("#swatch-list .swatch-item").last.locator('[data-remove="1"]').click()
        expect(page.locator("#swatch-list .swatch-item")).to_have_count(count_before_del - 1)

        # Export palette poster
        page.click("#export-palette-btn")
        expect(page.locator("#export-dialog")).to_be_visible()
        expect(page.locator("#export-dialog-title")).to_contain_text("个人配色海报")
        page.keyboard.press("Escape")
        expect(page.locator("#export-dialog")).to_be_hidden()

        ctx.close()


def run_storage_guard_tests(browser, base_url: str, console_errors, page_errors, bad_responses):
    url = f"{base_url}/apps/outfit-microscope/"

    # A. SecurityError (restricted storage / private mode)
    ctx_sec = browser.new_context(viewport={"width": 1280, "height": 800})
    page_sec = ctx_sec.new_page()
    attach_monitors(page_sec, console_errors, page_errors, bad_responses)
    page_sec.add_init_script("""
        Object.defineProperty(window, 'localStorage', {
            configurable: true,
            get() {
                const err = new Error('Storage access denied');
                err.name = 'SecurityError';
                throw err;
            }
        });
    """)
    page_sec.goto(url, wait_until="networkidle")
    banner = page_sec.locator("#storage-guard-banner")
    expect(banner).to_be_visible()
    expect(banner).to_have_attribute("role", "alert")
    expect(banner).to_have_attribute("data-guard-mode", "restricted")
    expect(banner).to_contain_text("隐私模式")
    # Reset button must NOT be shown in SecurityError mode
    expect(page_sec.locator("#storage-reset-trigger")).to_be_hidden()
    # App remains interactive in memory
    page_sec.fill("#manifesto-input", "隐私模式下依然流畅")
    expect(page_sec.locator("#footer-manifesto-preview")).to_contain_text("隐私模式下依然流畅")
    ctx_sec.close()

    # B. Corrupt JSON: lock key, preserve raw string, <details>, .txt export, two-step reset preserving other keys
    ctx_corrupt = browser.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
    page_c = ctx_corrupt.new_page()
    attach_monitors(page_c, console_errors, page_errors, bad_responses)
    page_c.goto(url, wait_until="networkidle")
    page_c.evaluate(f"""() => {{
        localStorage.clear();
        localStorage.setItem('{STORAGE_KEY}', '{{corrupt-outfit-json-payload');
        localStorage.setItem('huazizai.unrelated.keep', '{{"intact":true}}');
    }}""")
    page_c.reload(wait_until="networkidle")

    c_banner = page_c.locator("#storage-guard-banner")
    expect(c_banner).to_be_visible()
    expect(c_banner).to_have_attribute("role", "alert")
    expect(c_banner).to_have_attribute("data-guard-mode", "corrupt")
    expect(c_banner).to_contain_text("已损坏")
    assert_no_horizontal_overflow(page_c, "mobile/corrupt-banner")

    # Open <details> to verify raw corrupt string
    page_c.click("#storage-raw-details summary")
    expect(page_c.locator("#storage-raw-content")).to_contain_text("{corrupt-outfit-json-payload")

    # Export .txt raw backup
    with page_c.expect_download() as dl:
        page_c.click("#storage-export-raw")
    txt_content = dl.value.path().read_text(encoding="utf-8")
    assert "{corrupt-outfit-json-payload" in txt_content

    # Editing state while locked MUST NOT overwrite corrupt key
    page_c.fill("#manifesto-input", "锁定期间不覆盖")
    assert page_c.evaluate(f"localStorage.getItem('{STORAGE_KEY}')") == "{corrupt-outfit-json-payload"

    # Two-step reset: cancel preserves corrupt key
    page_c.click("#storage-reset-trigger")
    expect(page_c.locator("#storage-reset-confirm")).to_be_visible()
    page_c.click("#storage-reset-cancel-btn")
    expect(page_c.locator("#storage-reset-confirm")).to_be_hidden()
    assert page_c.evaluate(f"localStorage.getItem('{STORAGE_KEY}')") == "{corrupt-outfit-json-payload"

    # Two-step reset: confirm clears only corrupt key, preserves unrelated key, unblocks saving
    page_c.click("#storage-reset-trigger")
    page_c.click("#storage-reset-confirm-btn")
    expect(c_banner).to_be_hidden()
    assert page_c.evaluate("localStorage.getItem('huazizai.unrelated.keep')") == '{"intact":true}'
    saved_after = json.loads(page_c.evaluate(f"localStorage.getItem('{STORAGE_KEY}')"))
    assert saved_after["manifesto"] == "锁定期间不覆盖"
    ctx_corrupt.close()

    # C. QuotaExceededError: aborts write, preserves previous valid save, shows Chinese quota notice
    ctx_q = browser.new_context(viewport={"width": 1280, "height": 800})
    page_q = ctx_q.new_page()
    attach_monitors(page_q, console_errors, page_errors, bad_responses)
    page_q.goto(url, wait_until="networkidle")
    page_q.fill("#manifesto-input", "上一份完好存档")
    page_q.wait_for_function(
        f"() => (localStorage.getItem('{STORAGE_KEY}') || '').includes('上一份完好存档')"
    )
    previous_raw = page_q.evaluate(f"localStorage.getItem('{STORAGE_KEY}')")
    assert "上一份完好存档" in previous_raw

    page_q.evaluate("""() => {
        Storage.prototype.setItem = function() {
            const err = new DOMException('Quota exceeded', 'QuotaExceededError');
            throw err;
        };
    }""")
    page_q.fill("#manifesto-input", "本次写入触发配额超限")
    q_banner = page_q.locator("#storage-guard-banner")
    expect(q_banner).to_be_visible()
    expect(q_banner).to_have_attribute("data-guard-mode", "quota")
    expect(q_banner).to_contain_text("存储空间不足")
    assert page_q.evaluate(f"localStorage.getItem('{STORAGE_KEY}')") == previous_raw
    ctx_q.close()


def run_perf_regression_tests(browser, base_url: str, console_errors, page_errors, bad_responses):
    url = f"{base_url}/apps/outfit-microscope/"

    for vp_name, vp in VIEWPORTS:
        # 1. Default startup defers hidden capsule-*.webp images until Capsule tab is activated
        ctx = browser.new_context(viewport=vp)
        page = ctx.new_page()
        page.set_default_timeout(10000)
        attach_monitors(page, console_errors, page_errors, bad_responses)

        requested_urls: list[str] = []
        page.on("request", lambda req: requested_urls.append(req.url))

        page.goto(url, wait_until="networkidle")
        capsule_on_boot = [u for u in requested_urls if "capsule-" in u and u.endswith(".webp")]
        assert not capsule_on_boot, f"[{vp_name}] unexpected capsule images loaded on default startup: {capsule_on_boot}"

        # Switching to Capsule loads capsule images and renders cards cleanly
        page.click("#tab-capsule")
        expect(page.locator("#panel-capsule")).to_be_visible()
        expect(page.locator("#capsule-grid .capsule-card")).to_have_count(3)
        page.wait_for_function(
            "() => performance.getEntriesByType('resource').some((e) => e.name.includes('capsule-core-trench.webp'))"
        )

        # Switching to Palette renders swatches cleanly
        page.click("#tab-palette")
        expect(page.locator("#panel-palette")).to_be_visible()
        page.wait_for_function("() => document.querySelectorAll('#swatch-list .swatch-item').length >= 3")

        # Switch back to Microscope and test rapid typing: in-place DOM patch, coalesced setItem, and reload flush
        page.click("#tab-microscope")
        expect(page.locator("#panel-microscope")).to_be_visible()

        page.evaluate("""() => {
            window.__setItemCount = 0;
            const orig = Storage.prototype.setItem;
            Storage.prototype.setItem = function(...args) {
                window.__setItemCount++;
                return orig.apply(this, args);
            };
            window.__pinBefore = document.querySelector('#anchor-layer .anchor-pin.selected');
            window.__stripBefore = document.querySelector('#anchor-strip .anchor-tab.selected');
        }""")
        page.locator("#anchor-title").fill("")
        page.wait_for_timeout(350)
        page.evaluate("() => { window.__setItemCount = 0; }")

        typed_title = "手工牛角扣双排风衣领口细节"
        page.locator("#anchor-title").press_sequentially(typed_title, delay=5)

        typing_stats = page.evaluate("""() => {
            const pin = document.querySelector('#anchor-layer .anchor-pin.selected');
            const strip = document.querySelector('#anchor-strip .anchor-tab.selected');
            return {
                immediateWrites: window.__setItemCount,
                samePinNode: window.__pinBefore === pin,
                sameStripNode: window.__stripBefore === strip,
                pinAria: pin ? pin.getAttribute('aria-label') : '',
                stripText: strip ? strip.textContent : '',
            };
        }""")
        assert typing_stats["immediateWrites"] == 0, f"[{vp_name}] expected 0 writes during rapid typing burst, got {typing_stats}"
        assert typing_stats["samePinNode"], f"[{vp_name}] anchor pin DOM node was replaced during title typing"
        assert typing_stats["sameStripNode"], f"[{vp_name}] anchor strip button DOM node was replaced during title typing"
        assert typed_title in typing_stats["pinAria"], f"[{vp_name}] pin aria-label not updated in place: {typing_stats}"
        assert typed_title in typing_stats["stripText"], f"[{vp_name}] strip text not updated in place: {typing_stats}"

        page.wait_for_timeout(400)
        after_debounce_writes = page.evaluate("() => window.__setItemCount")
        assert after_debounce_writes == 1, f"[{vp_name}] expected 1 coalesced setItem after debounce, got {after_debounce_writes}"

        # Immediate reload before 300ms debounce expires must flush via pagehide/visibilitychange
        flushed_title = "立即刷新不丢失标题"
        page.locator("#anchor-title").fill("")
        page.locator("#anchor-title").press_sequentially(flushed_title, delay=2)
        page.reload(wait_until="networkidle")
        expect(page.locator("#anchor-title")).to_have_value(flushed_title)
        ctx.close()

        # 2. Starting on saved activeTab='capsule' still allows opening crop dialog via #capsule-crop-btn
        ctx_cap = browser.new_context(viewport=vp)
        page_cap = ctx_cap.new_page()
        page_cap.set_default_timeout(10000)
        attach_monitors(page_cap, console_errors, page_errors, bad_responses)
        page_cap.goto(url, wait_until="networkidle")
        page_cap.click("#tab-capsule")
        expect(page_cap.locator("#panel-capsule")).to_be_visible()
        page_cap.reload(wait_until="networkidle")
        expect(page_cap.locator("#panel-capsule")).to_be_visible()

        page_cap.click("#capsule-crop-btn")
        expect(page_cap.locator("#crop-dialog")).to_be_visible()
        crop_variance = page_cap.evaluate("""() => {
            const c = document.getElementById('crop-source-canvas');
            const ctx = c.getContext('2d', { willReadFrequently: true });
            const d = ctx.getImageData(0, 0, c.width, c.height).data;
            const seen = new Set();
            for (let i = 0; i < d.length; i += 400) {
                seen.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3));
            }
            return seen.size;
        }""")
        assert crop_variance >= 20, f"[{vp_name}] expected rendered crop preview when starting on capsule tab, got {crop_variance}"
        page_cap.click("#crop-dialog-apply")
        expect(page_cap.locator("#crop-dialog")).to_be_hidden()
        ctx_cap.close()


def main():
    server, base_url = start_server(REPO_ROOT)
    console_errors: list[str] = []
    page_errors: list[str] = []
    bad_responses: list[str] = []

    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            run_core_flows(browser, base_url, console_errors, page_errors, bad_responses)
            run_storage_guard_tests(browser, base_url, console_errors, page_errors, bad_responses)
            run_perf_regression_tests(browser, base_url, console_errors, page_errors, bad_responses)
            browser.close()
    finally:
        server.shutdown()

    assert not console_errors, f"Console errors: {console_errors}"
    assert not page_errors, f"Page errors: {page_errors}"
    assert not bad_responses, f"HTTP >= 400 responses: {bad_responses}"
    print("ALL OUTFIT MICROSCOPE E2E TESTS PASSED (desktop 1280x800 + mobile 390x844 + 3-state storage + a11y)")


if __name__ == "__main__":
    main()

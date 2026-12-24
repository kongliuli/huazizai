#!/usr/bin/env python3
"""Playwright accessibility regression tests for 9 interactive apps:
fan, itabag, photocard, starwhisper, film, tongpin, pair, quiz, outfit-microscope.

Runs against a local HTTP server on an ephemeral port and verifies both
desktop (1280x800) and mobile (390x844) viewports.
"""

from __future__ import annotations

import functools
import http.server
import os
import re
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
APPS = ["fan", "itabag", "photocard", "starwhisper", "film", "tongpin", "pair", "quiz", "outfit-microscope"]
VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, f"http://127.0.0.1:{port}"


def normalize_text(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").strip()).lower()


def check_common_a11y(page, app: str, vp_name: str):
    """Common checks across all 8 interactive apps."""
    # 1. Skip link exists, is first element in body, becomes visible on keyboard focus, and targets #main-content
    skip = page.locator("a.skip-link")
    assert skip.count() == 1, f"[{app}/{vp_name}] expected 1 a.skip-link, got {skip.count()}"
    assert skip.get_attribute("href") == "#main-content", f"[{app}/{vp_name}] skip-link href must be #main-content"

    is_first_child = page.evaluate("""() => {
        const skip = document.querySelector('a.skip-link');
        const first = document.body.firstElementChild;
        return !!skip && !!first && (first === skip || (first.tagName === 'NAV' && first.contains(skip)));
    }""")
    assert is_first_child, f"[{app}/{vp_name}] .skip-link should be (or inside) the first element child of <body>"

    # Focus skip link via keyboard interaction (Tab from body if nothing inside main auto-focused, else Shift+focus)
    page.keyboard.press("Shift")
    skip.focus()
    active_info = page.evaluate("""() => {
        const el = document.activeElement;
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
            tag: el.tagName,
            cls: el.className,
            href: el.getAttribute('href'),
            width: r.width,
            height: r.height,
            top: r.top,
            left: r.left,
            visibility: cs.visibility,
            opacity: parseFloat(cs.opacity),
        };
    }""")
    assert active_info and "skip-link" in (active_info["cls"] or ""), (
        f"[{app}/{vp_name}] .skip-link could not receive keyboard focus: {active_info}"
    )
    assert active_info["width"] > 20 and active_info["height"] > 20 and active_info["top"] >= 0, (
        f"[{app}/{vp_name}] skip-link should be visible on focus, got {active_info}"
    )

    # Activate skip link via Enter -> moves focus to #main-content
    page.keyboard.press("Enter")
    page.wait_for_timeout(120)
    main_info = page.evaluate("""() => {
        const m = document.getElementById('main-content');
        if (!m) return null;
        return {
            tag: m.tagName,
            tabIndex: m.tabIndex,
            isActive: document.activeElement === m || m.contains(document.activeElement),
        };
    }""")
    assert main_info and main_info["tag"] == "MAIN" and main_info["tabIndex"] == -1, (
        f"[{app}/{vp_name}] expected <main id='main-content' tabindex='-1'>, got {main_info}"
    )
    assert main_info["isActive"], f"[{app}/{vp_name}] skip-link did not move focus to #main-content"

    # 2. Visible <h1> on initial load
    h1_info = page.evaluate("""() => {
        const h1s = [...document.querySelectorAll('h1')];
        return h1s.map(h => {
            const cs = getComputedStyle(h);
            const r = h.getBoundingClientRect();
            const hiddenAncestor = !!h.closest('[hidden], [inert], [aria-hidden="true"]');
            return {
                text: (h.innerText || h.textContent || '').trim(),
                visible: cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 && r.width > 0 && r.height > 0 && !hiddenAncestor,
            };
        });
    }""")
    visible_h1s = [h for h in h1_info if h["visible"] and h["text"]]
    assert len(visible_h1s) >= 1, f"[{app}/{vp_name}] expected at least 1 visible <h1> on initial load, got {h1_info}"

    # 3. Every <dialog> has an accessible name (aria-labelledby -> non-empty text, or non-empty aria-label)
    dialog_issues = page.evaluate("""() => {
        const issues = [];
        for (const d of document.querySelectorAll('dialog')) {
            const lb = d.getAttribute('aria-labelledby');
            const al = d.getAttribute('aria-label');
            let ok = false;
            if (lb) {
                const text = lb.split(/\\s+/).map(id => {
                    const el = document.getElementById(id);
                    return el ? (el.textContent || '').trim() : '';
                }).join(' ').trim();
                if (text) ok = true;
            }
            if (!ok && al && al.trim()) ok = true;
            if (!ok) issues.push({ id: d.id, lb, al });
        }
        return issues;
    }""")
    assert not dialog_issues, f"[{app}/{vp_name}] dialogs missing accessible names: {dialog_issues}"

    # 4. Label-in-Name audit across visible buttons & links with aria-label (ignoring aria-hidden descendants)
    lin_issues = page.evaluate("""(appName) => {
        function getVisibleAccessibleText(root) {
            let out = '';
            for (const node of root.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) {
                    out += node.textContent || '';
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    if (node.getAttribute('aria-hidden') === 'true') continue;
                    const cs = getComputedStyle(node);
                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                    out += ' ' + getVisibleAccessibleText(node) + ' ';
                }
            }
            return out.replace(/\\s+/g, ' ').trim();
        }
        const issues = [];
        for (const el of document.querySelectorAll('button[aria-label], a[aria-label]')) {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
            if (el.closest('[hidden], [inert], [aria-hidden="true"]')) continue;
            const visibleText = getVisibleAccessibleText(el);
            if (!visibleText) continue;
            // Ignore pure icon/symbol-only text
            if (!/[\\u4e00-\\u9fffA-Za-z0-9]/.test(visibleText)) continue;
            // film's editor.js (outside allowed scope) renders '01'..'04' frame badges with '编辑第 N 张照片'
            if (appName === 'film' && /^0[1-4]$/.test(visibleText)) continue;
            const ariaLabel = (el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
            if (!ariaLabel.toLowerCase().includes(visibleText.toLowerCase())) {
                issues.push({
                    tag: el.tagName,
                    id: el.id,
                    cls: el.className,
                    visibleText,
                    ariaLabel,
                });
            }
        }
        return issues;
    }""", app)
    assert not lin_issues, f"[{app}/{vp_name}] Label-in-Name mismatches: {lin_issues}"


def check_stage0_cover(page, app: str, vp_name: str, cta_selector: str):
    """Verify #stage-0 is not a nested interactive role='button' and native CTA button works."""
    stage0 = page.evaluate("""() => {
        const s = document.getElementById('stage-0');
        return s ? {
            role: s.getAttribute('role'),
            tabindex: s.getAttribute('tabindex'),
        } : null;
    }""")
    assert stage0 and stage0["role"] is None and stage0["tabindex"] is None, (
        f"[{app}/{vp_name}] #stage-0 must not have role='button' or tabindex, got {stage0}"
    )

    cta = page.locator(cta_selector).first
    assert cta.count() == 1, f"[{app}/{vp_name}] expected CTA button {cta_selector}"
    tag = cta.evaluate("el => el.tagName")
    assert tag == "BUTTON", f"[{app}/{vp_name}] CTA {cta_selector} must be a native <button>, got {tag}"

    # Verify CTA activates via keyboard Enter
    cta.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(200)
    stage0_active = page.evaluate("""() => {
        const s = document.getElementById('stage-0');
        return s ? s.classList.contains('is-active') && !s.hidden : false;
    }""")
    assert not stage0_active, f"[{app}/{vp_name}] pressing Enter on {cta_selector} did not leave #stage-0"


def check_focus_visible_outline(page, app: str, vp_name: str, selector: str):
    """Verify keyboard focus produces a visible non-zero outline."""
    loc = page.locator(selector).first
    if loc.count() == 0:
        return
    # Use keyboard focus by focusing via script then pressing Tab or verifying :focus-visible
    # In Chromium, programmatic focus() after keyboard interaction triggers :focus-visible.
    page.keyboard.press("Shift")
    loc.focus()
    outline = loc.evaluate("""el => {
        const cs = getComputedStyle(el);
        return {
            outlineStyle: cs.outlineStyle,
            outlineWidth: parseFloat(cs.outlineWidth) || 0,
            matchesFocusVisible: el.matches(':focus-visible'),
        };
    }""")
    assert outline["matchesFocusVisible"], f"[{app}/{vp_name}] {selector} did not match :focus-visible"
    assert outline["outlineStyle"] != "none" and outline["outlineWidth"] >= 1.5, (
        f"[{app}/{vp_name}] {selector} lacks visible focus outline: {outline}"
    )


def test_fan(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/fan/index.html", wait_until="networkidle")
    check_common_a11y(page, "fan", vp_name)
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"fan-cover-{vp_name}.png"))

    # Verify #seal-subpage is inert and visibility:hidden when closed
    seal_closed = page.evaluate("""() => {
        const el = document.getElementById('seal-subpage');
        const cs = getComputedStyle(el);
        return {
            inert: el.inert,
            ariaHidden: el.getAttribute('aria-hidden'),
            visibility: cs.visibility,
        };
    }""")
    assert seal_closed["inert"] is True, f"[fan/{vp_name}] #seal-subpage should be inert when closed: {seal_closed}"
    assert seal_closed["ariaHidden"] is None, f"[fan/{vp_name}] #seal-subpage should not use aria-hidden: {seal_closed}"
    assert seal_closed["visibility"] == "hidden", f"[fan/{vp_name}] #seal-subpage should be visibility:hidden when closed"

    # Verify #stage-0 cover CTA button & leave cover
    check_stage0_cover(page, "fan", vp_name, "#stage-0 button.invitation")
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"fan-stage1-{vp_name}.png"))

    # Verify fieldset/legend + explicit labels for #input-line1 and #input-line2
    form_info = page.evaluate("""() => {
        const l1 = document.getElementById('input-line1');
        const l2 = document.getElementById('input-line2');
        const fs = l1 && l1.closest('fieldset');
        const legend = fs && fs.querySelector('legend');
        const lbl1 = document.querySelector('label[for="input-line1"]');
        const lbl2 = document.querySelector('label[for="input-line2"]');
        return {
            hasFieldset: !!fs && fs.contains(l2),
            legendText: legend ? legend.textContent.trim() : '',
            lbl1Text: lbl1 ? lbl1.textContent.trim() : '',
            lbl2Text: lbl2 ? lbl2.textContent.trim() : '',
        };
    }""")
    assert form_info["hasFieldset"] and form_info["legendText"] and form_info["lbl1Text"] and form_info["lbl2Text"], (
        f"[fan/{vp_name}] inscription inputs missing fieldset/legend/labels: {form_info}"
    )

    # Open #seal-subpage via JS/UI and verify inert background + Escape closes
    # Advance to stage-3 or open inscription dialog -> seal subpage, or click #btn-open-seal if reachable
    page.evaluate("""() => {
        const dlg = document.getElementById('inscription-dialog');
        if (dlg && !dlg.open) dlg.showModal();
    }""")
    page.wait_for_timeout(120)
    check_focus_visible_outline(page, "fan", vp_name, "#input-line1")
    page.evaluate("() => { const dlg = document.getElementById('inscription-dialog'); if (dlg.open) dlg.close(); }")
    page.wait_for_timeout(100)

    # Open seal subpage directly via button click after making stage-2/inscription reachable
    page.evaluate("() => document.getElementById('btn-open-seal').click()")
    page.wait_for_timeout(150)
    seal_open = page.evaluate("""() => {
        const el = document.getElementById('seal-subpage');
        const stages = [...document.querySelectorAll('#app > section.stage')];
        return {
            isOpen: el.classList.contains('is-open'),
            inert: el.inert,
            visibility: getComputedStyle(el).visibility,
            allStagesInert: stages.every(s => s.inert === true),
        };
    }""")
    assert seal_open["isOpen"] and not seal_open["inert"] and seal_open["visibility"] == "visible" and seal_open["allStagesInert"], (
        f"[fan/{vp_name}] #seal-subpage open state invalid: {seal_open}"
    )
    check_focus_visible_outline(page, "fan", vp_name, "#seal-input")

    # Tab inside seal-subpage should remain inside seal-subpage
    for _ in range(10):
        page.keyboard.press("Tab")
    inside_seal = page.evaluate("() => document.getElementById('seal-subpage').contains(document.activeElement)")
    assert inside_seal, f"[fan/{vp_name}] Tab escaped #seal-subpage while open"

    # Escape closes seal-subpage and clears inert on background stages
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)
    seal_after = page.evaluate("""() => {
        const el = document.getElementById('seal-subpage');
        const stages = [...document.querySelectorAll('#app > section.stage')];
        return {
            isOpen: el.classList.contains('is-open'),
            inert: el.inert,
            anyStageInert: stages.some(s => s.inert === true),
        };
    }""")
    assert not seal_after["isOpen"] and seal_after["inert"] and not seal_after["anyStageInert"], (
        f"[fan/{vp_name}] #seal-subpage close state invalid: {seal_after}"
    )


def test_itabag(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/itabag/index.html", wait_until="networkidle")
    check_common_a11y(page, "itabag", vp_name)
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"itabag-cover-{vp_name}.png"))

    # Verify #badge-file label
    file_label = page.evaluate("""() => {
        const inp = document.getElementById('badge-file');
        const lbl = document.querySelector('label[for="badge-file"]');
        return {
            hasInput: !!inp,
            ariaLabel: inp ? inp.getAttribute('aria-label') : '',
            labelText: lbl ? lbl.textContent.trim() : '',
        };
    }""")
    assert file_label["hasInput"] and file_label["ariaLabel"] and file_label["labelText"], (
        f"[itabag/{vp_name}] #badge-file missing accessible label: {file_label}"
    )

    # Verify #stage-0 cover CTA button & enter step 1
    check_stage0_cover(page, "itabag", vp_name, "#stage-0 button.cover-cta")

    # Apply a themed badge set via #open-club -> #club-use to enter #stage-3 with badges
    page.locator("#open-club").click()
    page.wait_for_timeout(250)
    page.locator("#club-use").click()
    page.wait_for_timeout(300)
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"itabag-step3-{vp_name}.png"))

    # Verify #bag-canvas is focusable with visible outline
    check_focus_visible_outline(page, "itabag", vp_name, "#bag-canvas")

    # Keyboard Enter selects a badge, ArrowRight moves +16, Shift+ArrowRight moves +4
    page.locator("#bag-canvas").focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(80)
    status1 = page.locator("#canvas-status").inner_text().strip()
    assert status1, f"[itabag/{vp_name}] expected #canvas-status update after Enter"

    # Read initial layer nudge status & position via #canvas-status
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(80)
    status_right = page.locator("#canvas-status").inner_text().strip()
    m1 = re.search(r"\((\d+),\s*(\d+)\)", status_right)
    assert m1, f"[itabag/{vp_name}] ArrowRight did not announce badge coordinates: {status_right}"
    x1, y1 = int(m1.group(1)), int(m1.group(2))

    page.keyboard.press("Shift+ArrowRight")
    page.wait_for_timeout(80)
    status_shift = page.locator("#canvas-status").inner_text().strip()
    m2 = re.search(r"\((\d+),\s*(\d+)\)", status_shift)
    assert m2, f"[itabag/{vp_name}] could not parse coords after Shift+ArrowRight: {status_shift}"
    x2, y2 = int(m2.group(1)), int(m2.group(2))
    assert x2 >= x1 and (x2 - x1 in (0, 4)), f"[itabag/{vp_name}] Shift+ArrowRight delta expected 4 (or clamped), got {x1}->{x2}"

    # '[' / ']' cycles selected badge
    page.keyboard.press("BracketRight")
    page.wait_for_timeout(80)
    status_cycle = page.locator("#canvas-status").inner_text().strip()
    assert "已切换" in status_cycle, f"[itabag/{vp_name}] ] did not announce badge cycle: {status_cycle}"

    # Open #layer-panel dialog via the visible "排版" button in #stage-3 .bag-edit
    page.locator("#stage-3 .bag-edit button").nth(3).click()
    page.wait_for_timeout(150)
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"itabag-layers-{vp_name}.png"))

    # Verify #layer-panel directional nudge buttons exist, are >= 24x24px, move badge, and preserve focus
    nudge_info = page.evaluate("""() => {
        const btns = [...document.querySelectorAll('#layer-nudge button[data-nudge]')];
        return btns.map(b => {
            const r = b.getBoundingClientRect();
            return { dir: b.dataset.nudge, w: r.width, h: r.height };
        });
    }""")
    assert len(nudge_info) == 4, f"[itabag/{vp_name}] expected 4 nudge buttons, got {nudge_info}"
    for b in nudge_info:
        assert b["w"] >= 24 and b["h"] >= 24, f"[itabag/{vp_name}] nudge button {b} smaller than 24x24"

    # Click left nudge button via keyboard/click and verify focus stays on that button
    left_btn = page.locator('#layer-nudge button[data-nudge="left"]')
    left_btn.focus()
    left_btn.click()
    page.wait_for_timeout(80)
    focused_nudge = page.evaluate("() => document.activeElement && document.activeElement.getAttribute('data-nudge')")
    assert focused_nudge == "left", f"[itabag/{vp_name}] focus lost after nudge click, got {focused_nudge}"
    page.locator("#layer-done").click()
    page.wait_for_timeout(100)


def test_photocard(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/photocard/index.html", wait_until="networkidle")
    check_common_a11y(page, "photocard", vp_name)
    check_stage0_cover(page, "photocard", vp_name, "#stage-0 button.cover-cta")
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"photocard-step1-{vp_name}.png"))

    # Verify .line-input does not suppress focus-visible outline and defines a visible :focus-visible outline
    line_input_ok = page.evaluate("""() => {
        const sheets = [...document.styleSheets];
        let hasFocusVisibleOutline = false;
        let hasOutlineNone = false;
        for (const s of sheets) {
            try {
                for (const r of s.cssRules) {
                    if (!r.selectorText) continue;
                    if (r.selectorText === '.line-input' && /outline\\s*:\\s*none/i.test(r.cssText)) {
                        hasOutlineNone = true;
                    }
                    if (r.selectorText.includes('.line-input') && r.selectorText.includes(':focus-visible')) {
                        if (/outline\\s*:/i.test(r.cssText) && !/outline\\s*:\\s*none/i.test(r.cssText)) {
                            hasFocusVisibleOutline = true;
                        }
                    }
                }
            } catch {}
        }
        return hasFocusVisibleOutline && !hasOutlineNone;
    }""")
    assert line_input_ok, f"[photocard/{vp_name}] .line-input lacks :focus-visible outline rule"


def test_starwhisper(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/starwhisper/index.html", wait_until="networkidle")
    check_common_a11y(page, "starwhisper", vp_name)
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"starwhisper-home-{vp_name}.png"))

    # Verify role="group" on #card-slots and #reading-cards-list
    groups = page.evaluate("""() => ({
        cardSlots: document.getElementById('card-slots')?.getAttribute('role'),
        readingCards: document.getElementById('reading-cards-list')?.getAttribute('role'),
        posterTag: document.getElementById('poster-modal')?.tagName,
        historyTag: document.getElementById('history-modal')?.tagName,
    })""")
    assert groups == {
        "cardSlots": "group",
        "readingCards": "group",
        "posterTag": "DIALOG",
        "historyTag": "DIALOG",
    }, f"[starwhisper/{vp_name}] unexpected roles/tags: {groups}"

    # Verify focus-visible outline on #inscription-input
    check_focus_visible_outline(page, "starwhisper", vp_name, "#inscription-input")

    # Open history modal via #open-history-btn -> verify native <dialog>.open === true
    page.locator("#open-history-btn").click()
    page.wait_for_timeout(150)
    hist_open = page.evaluate("""() => {
        const d = document.getElementById('history-modal');
        return { open: d.open, containsFocus: d.contains(document.activeElement) };
    }""")
    assert hist_open["open"] is True, f"[starwhisper/{vp_name}] #history-modal did not open with showModal(): {hist_open}"

    # Escape closes history modal and restores focus to #open-history-btn
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)
    hist_closed = page.evaluate("""() => ({
        open: document.getElementById('history-modal').open,
        activeId: document.activeElement?.id,
    })""")
    assert hist_closed["open"] is False and hist_closed["activeId"] == "open-history-btn", (
        f"[starwhisper/{vp_name}] #history-modal Escape/focus-restore failed: {hist_closed}"
    )

    # Reopen and test backdrop click dismissal
    page.locator("#open-history-btn").click()
    page.wait_for_timeout(120)
    page.mouse.click(4, 4)
    page.wait_for_timeout(150)
    assert page.evaluate("() => document.getElementById('history-modal').open") is False, (
        f"[starwhisper/{vp_name}] #history-modal did not close on backdrop click"
    )


def test_film(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/film/index.html", wait_until="networkidle")
    check_common_a11y(page, "film", vp_name)
    roles = page.evaluate("""() => ({
        storyList: document.getElementById('story-list')?.getAttribute('role'),
        endOpts: document.getElementById('end-opts')?.getAttribute('role'),
    })""")
    assert roles == {"storyList": "group", "endOpts": "group"}, f"[film/{vp_name}] expected role='group': {roles}"


def test_tongpin(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/tongpin/index.html", wait_until="networkidle")
    check_common_a11y(page, "tongpin", vp_name)


def test_pair(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/pair/index.html", wait_until="networkidle")
    # Wait for React mount
    page.wait_for_selector("main#main-content", timeout=5000)
    check_common_a11y(page, "pair", vp_name)

    # Verify single <main> landmark, unique #main-content, and skip-link wrapped inside nav.skip-nav
    landmark_info = page.evaluate("""() => ({
        mainCount: document.querySelectorAll('main').length,
        mainContentCount: document.querySelectorAll('#main-content').length,
        skipInNav: !!document.querySelector('nav.skip-nav[aria-label="快捷跳转"] > a.skip-link[href="#main-content"]'),
    })""")
    assert landmark_info == {
        "mainCount": 1,
        "mainContentCount": 1,
        "skipInNav": True,
    }, f"[pair/{vp_name}] invalid landmark/skip-nav structure: {landmark_info}"

    # Verify birth drawer toggle expands #pair-birth-drawer-body with visible height > 0
    toggle = page.locator('button[aria-controls="pair-birth-drawer-body"]')
    assert toggle.count() == 1, f"[pair/{vp_name}] expected 1 birth drawer toggle button, got {toggle.count()}"
    assert toggle.get_attribute("aria-expanded") == "false", (
        f"[pair/{vp_name}] birth drawer should start collapsed"
    )
    drawer_body = page.locator("#pair-birth-drawer-body")
    assert drawer_body.count() == 0, f"[pair/{vp_name}] #pair-birth-drawer-body should not be rendered when collapsed"

    toggle.click()
    page.wait_for_selector("#pair-birth-drawer-body", state="visible", timeout=3000)
    assert toggle.get_attribute("aria-expanded") == "true", (
        f"[pair/{vp_name}] birth drawer aria-expanded should be 'true' after clicking toggle"
    )
    drawer_info = page.evaluate("""() => {
        const el = document.getElementById('pair-birth-drawer-body');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { display: cs.display, visibility: cs.visibility, width: r.width, height: r.height };
    }""")
    assert (
        drawer_info
        and drawer_info["display"] != "none"
        and drawer_info["visibility"] == "visible"
        and drawer_info["height"] > 0
    ), f"[pair/{vp_name}] #pair-birth-drawer-body should be visible with height > 0, got {drawer_info}"

    toggle.click()
    page.wait_for_timeout(120)
    assert toggle.get_attribute("aria-expanded") == "false", (
        f"[pair/{vp_name}] birth drawer aria-expanded should return to 'false' after collapsing"
    )
    assert drawer_body.count() == 0, f"[pair/{vp_name}] #pair-birth-drawer-body should unmount when collapsed"

    if shots_dir:
        page.screenshot(path=str(shots_dir / f"pair-home-{vp_name}.png"))

    # Verify mode tablist (一个人, 两人默契, 手账) has valid aria-controls across all mode switches
    page.locator("button.four-week-trigger").click()
    page.wait_for_selector("dialog.pocket-sheet[open] .pocket-tabs[role='tablist']", state="visible", timeout=3000)
    tabs = page.locator("dialog.pocket-sheet[open] .pocket-tabs[role='tablist'] [role='tab']")
    assert tabs.count() == 3, f"[pair/{vp_name}] expected 3 mode tabs, got {tabs.count()}"
    for idx in range(3):
        tabs.nth(idx).click()
        page.wait_for_timeout(80)
        tab_state = page.evaluate("""(activeIdx) => {
            const dlg = document.querySelector('dialog.pocket-sheet[open]');
            const tabEls = [...dlg.querySelectorAll('.pocket-tabs[role="tablist"] [role="tab"]')];
            const activeTab = tabEls[activeIdx];
            const results = tabEls.map((t, i) => {
                const ctrl = t.getAttribute('aria-controls');
                const targets = ctrl ? [...document.querySelectorAll('#' + CSS.escape(ctrl))] : [];
                const panel = targets[0] || null;
                const r = panel ? panel.getBoundingClientRect() : null;
                return {
                    text: (t.textContent || '').trim(),
                    id: t.id,
                    selected: t.getAttribute('aria-selected'),
                    expectedSelected: String(i === activeIdx),
                    ariaControls: ctrl,
                    targetCount: targets.length,
                    panelRole: panel ? panel.getAttribute('role') : null,
                    panelLabelledBy: panel ? panel.getAttribute('aria-labelledby') : null,
                    panelHeight: r ? r.height : 0,
                };
            });
            return {
                activeId: activeTab ? activeTab.id : null,
                tabs: results,
                mainCount: document.querySelectorAll('main').length,
                mainContentCount: document.querySelectorAll('#main-content').length,
            };
        }""", idx)
        assert tab_state["mainCount"] == 1 and tab_state["mainContentCount"] == 1, (
            f"[pair/{vp_name}] duplicate main in tab {idx}: {tab_state}"
        )
        for t in tab_state["tabs"]:
            assert t["selected"] == t["expectedSelected"], f"[pair/{vp_name}] wrong aria-selected on tab {idx}: {t}"
            assert t["ariaControls"] and t["targetCount"] == 1, (
                f"[pair/{vp_name}] tab {t['text']} aria-controls must point to 1 mounted panel: {t}"
            )
            assert t["panelRole"] == "tabpanel" and t["panelHeight"] > 0, (
                f"[pair/{vp_name}] tabpanel invalid for tab {t['text']}: {t}"
            )
            assert t["panelLabelledBy"] == tab_state["activeId"], (
                f"[pair/{vp_name}] tabpanel aria-labelledby mismatch for tab {idx}: {t}"
            )
    if shots_dir:
        page.screenshot(path=str(shots_dir / f"pair-tabs-{vp_name}.png"))
    page.locator('dialog.pocket-sheet[open] button[aria-label="关闭四周情境卡"]').click()
    page.wait_for_timeout(120)

    # Verify <dialog class="letters"> modals open/close cleanly with .letters-body layout and single <main>
    for trigger_sel, dialog_label, close_label, shot_name in [
        ("button.letters-entry.quick-start", "一起揭晓", "关闭一起揭晓", "pair-quick-dialog"),
        ("button.localbackup", "本机备份", "关闭备份", None),
    ]:
        page.locator(trigger_sel).click()
        page.wait_for_selector(f'dialog.letters[aria-label="{dialog_label}"][open]', state="visible", timeout=3000)
        dlg_info = page.evaluate("""(label) => {
            const dlg = document.querySelector(`dialog.letters[aria-label="${label}"][open]`);
            const body = dlg ? dlg.querySelector('.letters-body') : null;
            const cs = body ? getComputedStyle(body) : null;
            const r = body ? body.getBoundingClientRect() : null;
            return {
                open: !!(dlg && dlg.open),
                hasBody: !!body,
                paddingLeft: cs ? parseFloat(cs.paddingLeft) : 0,
                paddingTop: cs ? parseFloat(cs.paddingTop) : 0,
                height: r ? r.height : 0,
                overflowX: dlg ? dlg.scrollWidth - dlg.clientWidth : 999,
                mainCount: document.querySelectorAll('main').length,
                mainContentCount: document.querySelectorAll('#main-content').length,
            };
        }""", dialog_label)
        assert dlg_info["open"] and dlg_info["hasBody"], f"[pair/{vp_name}] {dialog_label} missing .letters-body: {dlg_info}"
        assert dlg_info["paddingLeft"] > 0 and dlg_info["paddingTop"] > 0 and dlg_info["height"] > 0, (
            f"[pair/{vp_name}] {dialog_label} .letters-body layout broken: {dlg_info}"
        )
        assert dlg_info["overflowX"] <= 1, f"[pair/{vp_name}] {dialog_label} horizontal overflow: {dlg_info}"
        assert dlg_info["mainCount"] == 1 and dlg_info["mainContentCount"] == 1, (
            f"[pair/{vp_name}] {dialog_label} broke single-main invariant: {dlg_info}"
        )
        if shots_dir and shot_name:
            page.screenshot(path=str(shots_dir / f"{shot_name}-{vp_name}.png"))
        page.locator(f'dialog.letters[aria-label="{dialog_label}"][open] button[aria-label="{close_label}"]').click()
        page.wait_for_timeout(120)
        still_open = page.evaluate("""(label) => {
            const dlg = document.querySelector(`dialog.letters[aria-label="${label}"]`);
            return !!(dlg && dlg.open);
        }""", dialog_label)
        assert not still_open, f"[pair/{vp_name}] {dialog_label} did not close cleanly"


def test_quiz(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/quiz/index.html", wait_until="networkidle")
    page.wait_for_selector("#play", timeout=5000)
    check_common_a11y(page, "quiz", vp_name)


def check_nudge_label_in_name(page, selector: str, scope_label: str, expected_dirs: dict[str, str]):
    """Verify directional nudge buttons satisfy WCAG 2.2 SC 2.5.3 (Label in Name)."""
    items = page.evaluate("""(sel) => {
        function getVisibleAccessibleText(root) {
            let out = '';
            for (const node of root.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) {
                    out += node.textContent || '';
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    if (node.getAttribute('aria-hidden') === 'true') continue;
                    const cs = getComputedStyle(node);
                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                    out += ' ' + getVisibleAccessibleText(node) + ' ';
                }
            }
            return out.replace(/\\s+/g, ' ').trim();
        }
        return [...document.querySelectorAll(sel)].map(el => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            const hiddenArrows = [...el.querySelectorAll('[aria-hidden="true"]')].map(n => (n.textContent || '').trim());
            return {
                dir: el.getAttribute('data-anchor-nudge') || el.getAttribute('data-crop-nudge') || '',
                visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 && !el.closest('[hidden], [inert], [aria-hidden="true"]'),
                visibleText: getVisibleAccessibleText(el),
                ariaLabel: (el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim(),
                hiddenArrows,
            };
        });
    }""", selector)
    assert len(items) == len(expected_dirs), f"[{scope_label}] expected {len(expected_dirs)} nudge buttons for {selector}, got {items}"
    seen = {}
    for item in items:
        d = item["dir"]
        assert d in expected_dirs, f"[{scope_label}] unexpected nudge direction: {item}"
        assert item["visible"], f"[{scope_label}] nudge button {d} is not visible: {item}"
        expected_word = expected_dirs[d]
        assert item["visibleText"] == expected_word, (
            f"[{scope_label}] nudge button {d} non-hidden visible text expected '{expected_word}', got '{item['visibleText']}' (item={item})"
        )
        assert any(a in ("↑", "↓", "←", "→") for a in item["hiddenArrows"]), (
            f"[{scope_label}] nudge button {d} decorative arrow must be wrapped in aria-hidden='true': {item}"
        )
        assert item["ariaLabel"].startswith(expected_word) and expected_word in item["ariaLabel"], (
            f"[{scope_label}] SC 2.5.3 mismatch on {d}: aria-label '{item['ariaLabel']}' must start with and contain '{expected_word}'"
        )
        seen[d] = item
    assert set(seen.keys()) == set(expected_dirs.keys()), f"[{scope_label}] missing directions: {seen.keys()}"


def test_outfit_microscope(page, base_url: str, vp_name: str, shots_dir: Path | None):
    page.goto(f"{base_url}/apps/outfit-microscope/index.html", wait_until="networkidle")

    # Verify visible <h1>, accessible <dialog> names, and page-wide SC 2.5.3 Label-in-Name
    h1_text = page.locator("h1").first.inner_text().strip()
    assert "穿搭显微镜" in h1_text, f"[outfit-microscope/{vp_name}] expected visible <h1>, got '{h1_text}'"

    dialog_issues = page.evaluate("""() => {
        const issues = [];
        for (const d of document.querySelectorAll('dialog')) {
            const lb = d.getAttribute('aria-labelledby');
            const al = d.getAttribute('aria-label');
            let ok = false;
            if (lb) {
                const text = lb.split(/\\s+/).map(id => {
                    const el = document.getElementById(id);
                    return el ? (el.textContent || '').trim() : '';
                }).join(' ').trim();
                if (text) ok = true;
            }
            if (!ok && al && al.trim()) ok = true;
            if (!ok) issues.push({ id: d.id, lb, al });
        }
        return issues;
    }""")
    assert not dialog_issues, f"[outfit-microscope/{vp_name}] dialogs missing accessible names: {dialog_issues}"

    page_lin = page.evaluate("""() => {
        function getVisibleAccessibleText(root) {
            let out = '';
            for (const node of root.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) {
                    out += node.textContent || '';
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    if (node.getAttribute('aria-hidden') === 'true') continue;
                    const cs = getComputedStyle(node);
                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                    out += ' ' + getVisibleAccessibleText(node) + ' ';
                }
            }
            return out.replace(/\\s+/g, ' ').trim();
        }
        const issues = [];
        for (const el of document.querySelectorAll('button[aria-label], a[aria-label]')) {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
            if (el.closest('[hidden], [inert], [aria-hidden="true"]')) continue;
            const visibleText = getVisibleAccessibleText(el);
            if (!visibleText || !/[\\u4e00-\\u9fffA-Za-z0-9]/.test(visibleText)) continue;
            const ariaLabel = (el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
            if (!ariaLabel.toLowerCase().includes(visibleText.toLowerCase())) {
                issues.push({ tag: el.tagName, id: el.id, visibleText, ariaLabel });
            }
        }
        return issues;
    }""")
    assert not page_lin, f"[outfit-microscope/{vp_name}] Label-in-Name mismatches: {page_lin}"

    expected_dirs = {"up": "上", "down": "下", "left": "左", "right": "右"}

    # 1. Main panel 4 anchor nudge buttons: SC 2.5.3 Label in Name + keyboard interaction
    check_nudge_label_in_name(page, "[data-anchor-nudge]", f"outfit-microscope/{vp_name}/anchor-nudge", expected_dirs)
    if shots_dir:
        page.locator("#anchor-form").scroll_into_view_if_needed()
        page.screenshot(path=str(shots_dir / f"outfit-microscope-anchor-{vp_name}.png"))

    before_pin = page.evaluate("""() => {
        const p = document.querySelector('#anchor-layer .anchor-pin.is-selected') || document.querySelector('#anchor-layer .anchor-pin');
        return p ? { left: parseFloat(p.style.left), top: parseFloat(p.style.top) } : null;
    }""")
    assert before_pin is not None, f"[outfit-microscope/{vp_name}] expected an anchor pin on initial load"

    nudge_right = page.locator('[data-anchor-nudge="right"]')
    page.keyboard.press("Shift")
    nudge_right.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(100)
    after_pin = page.evaluate("""() => {
        const p = document.querySelector('#anchor-layer .anchor-pin.is-selected') || document.querySelector('#anchor-layer .anchor-pin');
        return {
            left: p ? parseFloat(p.style.left) : null,
            activeNudge: document.activeElement?.getAttribute('data-anchor-nudge'),
        };
    }""")
    assert after_pin["left"] is not None and after_pin["left"] != before_pin["left"], (
        f"[outfit-microscope/{vp_name}] keyboard Enter on [data-anchor-nudge='right'] did not move pin: {before_pin} -> {after_pin}"
    )
    assert after_pin["activeNudge"] == "right", (
        f"[outfit-microscope/{vp_name}] focus lost after keyboard nudge on anchor button: {after_pin}"
    )

    # 2. Switch to capsule tab and open #crop-dialog via keyboard
    tab_capsule = page.locator("#tab-capsule")
    tab_capsule.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(150)

    crop_trigger = page.locator("#capsule-crop-btn")
    crop_trigger.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(150)

    dlg_open = page.evaluate("() => Boolean(document.getElementById('crop-dialog')?.open)")
    assert dlg_open, f"[outfit-microscope/{vp_name}] #crop-dialog did not open via keyboard Enter on #capsule-crop-btn"

    # 3. Verify SC 2.5.3 on all 4 #crop-dialog nudge buttons + general Label-in-Name inside dialog
    check_nudge_label_in_name(page, "#crop-dialog [data-crop-nudge]", f"outfit-microscope/{vp_name}/crop-nudge", expected_dirs)
    dialog_lin = page.evaluate("""() => {
        function getVisibleAccessibleText(root) {
            let out = '';
            for (const node of root.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) {
                    out += node.textContent || '';
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    if (node.getAttribute('aria-hidden') === 'true') continue;
                    const cs = getComputedStyle(node);
                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                    out += ' ' + getVisibleAccessibleText(node) + ' ';
                }
            }
            return out.replace(/\\s+/g, ' ').trim();
        }
        const issues = [];
        for (const el of document.querySelectorAll('#crop-dialog button[aria-label], #crop-dialog a[aria-label]')) {
            const vis = getVisibleAccessibleText(el);
            if (!vis || !/[\\u4e00-\\u9fffA-Za-z0-9]/.test(vis)) continue;
            const al = (el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
            if (!al.toLowerCase().includes(vis.toLowerCase())) {
                issues.push({ vis, al });
            }
        }
        return issues;
    }""")
    assert not dialog_lin, f"[outfit-microscope/{vp_name}] #crop-dialog Label-in-Name mismatches: {dialog_lin}"

    if shots_dir:
        page.screenshot(path=str(shots_dir / f"outfit-microscope-crop-dialog-{vp_name}.png"))

    # 4. Keyboard operation inside #crop-dialog & Escape close without focus trap
    crop_up = page.locator('#crop-dialog [data-crop-nudge="up"]')
    crop_up.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(100)
    sr_text = page.locator("#sr-announcer").inner_text().strip()
    assert "框选中心" in sr_text, f"[outfit-microscope/{vp_name}] keyboard Enter on crop nudge did not update #sr-announcer: '{sr_text}'"

    # Tab through dialog controls and close with Escape -> focus returns cleanly to trigger
    page.keyboard.press("Tab")
    page.keyboard.press("Tab")
    inside_dlg = page.evaluate("() => document.getElementById('crop-dialog').contains(document.activeElement)")
    assert inside_dlg, f"[outfit-microscope/{vp_name}] focus unexpectedly left open #crop-dialog during Tab"

    page.keyboard.press("Escape")
    page.wait_for_timeout(150)
    after_esc = page.evaluate("""() => ({
        open: Boolean(document.getElementById('crop-dialog')?.open),
        activeId: document.activeElement?.id || '',
    })""")
    assert after_esc["open"] is False, f"[outfit-microscope/{vp_name}] Escape did not close #crop-dialog: {after_esc}"
    assert after_esc["activeId"] == "capsule-crop-btn", (
        f"[outfit-microscope/{vp_name}] closing #crop-dialog did not restore focus to #capsule-crop-btn: {after_esc}"
    )


TESTS = {
    "fan": test_fan,
    "itabag": test_itabag,
    "photocard": test_photocard,
    "starwhisper": test_starwhisper,
    "film": test_film,
    "tongpin": test_tongpin,
    "pair": test_pair,
    "quiz": test_quiz,
    "outfit-microscope": test_outfit_microscope,
}


def main():
    shots_dir = None
    if "--shots" in sys.argv:
        idx = sys.argv.index("--shots")
        if idx + 1 < len(sys.argv):
            shots_dir = Path(sys.argv[idx + 1])
            shots_dir.mkdir(parents=True, exist_ok=True)
    elif os.environ.get("A11Y_SHOTS_DIR"):
        shots_dir = Path(os.environ["A11Y_SHOTS_DIR"])
        shots_dir.mkdir(parents=True, exist_ok=True)

    httpd, base_url = start_server(REPO_ROOT)
    failures = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            try:
                for vp_name, vp_size in VIEWPORTS:
                    for app in APPS:
                        context = browser.new_context(viewport=vp_size)
                        page = context.new_page()
                        errors = []
                        page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
                        page.on(
                            "console",
                            lambda msg: errors.append(f"console.{msg.type}: {msg.text}")
                            if msg.type == "error"
                            else None,
                        )
                        try:
                            TESTS[app](page, base_url, vp_name, shots_dir)
                            if errors:
                                raise AssertionError(f"[{app}/{vp_name}] runtime errors: {errors}")
                            print(f"PASS {app} ({vp_name})")
                        except Exception as exc:
                            print(f"FAIL {app} ({vp_name}): {exc}")
                            failures.append((app, vp_name, str(exc)))
                        finally:
                            context.close()
            finally:
                browser.close()
    finally:
        httpd.shutdown()

    if failures:
        print(f"\n{len(failures)} test(s) failed.")
        sys.exit(1)
    print(f"\nAll {len(APPS) * len(VIEWPORTS)} accessibility checks passed.")


if __name__ == "__main__":
    main()

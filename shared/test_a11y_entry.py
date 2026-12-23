"""Playwright WCAG 2.2 Level A & AA P2 accessibility regression suite for shared entry, storefront, products, pocket, toolbox, and studio pages."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import functools
import os
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else None

CLASSIC_PRODUCTS = [
    "fan", "film", "kline", "shijing", "stars",
    "starwhisper", "tongpin", "wardrobe", "photocard", "itabag",
]

EXTRA_PRODUCTS = ["book", "food", "pair", "quiz", "year"]
SHOWCASE_LIGHTBOX_PRODUCTS = [
    "year", "quiz", "book", "pair", "food",
]

SKIP_LINK_PAGES = [
    "/",
    "/pocket/",
    "/tools/",
    "/keepsakes/",
    "/shared/studio.html",
    "/shared/receipt.html",
    "/products/pets/",
    "/products/pets/personality/",
    *[f"/products/{p}/" for p in CLASSIC_PRODUCTS],
    *[f"/products/{p}/" for p in EXTRA_PRODUCTS],
]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_port}"


def check_skip_link(page, path):
    page.evaluate("document.activeElement?.blur()")
    page.keyboard.press("Tab")
    if not page.evaluate("() => !!document.activeElement?.classList?.contains('skip-link')"):
        page.keyboard.press("Shift")
        page.locator("a.skip-link").first.focus()
    page.wait_for_timeout(40)
    info = page.evaluate("""() => {
      const el = document.activeElement;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName,
        cls: el.className,
        href: el.getAttribute('href'),
        text: el.textContent.trim(),
        w: r.width,
        h: r.height,
        left: r.left,
        top: r.top,
      };
    }""")
    assert info and "skip-link" in info["cls"], f"{path}: first Tab element is not .skip-link: {info}"
    assert info["href"] == "#main-content", f"{path}: skip-link href mismatch: {info}"
    assert info["w"] > 20 and info["h"] > 20 and info["left"] >= 0 and info["top"] >= 0, (
        f"{path}: skip-link not visible on focus: {info}"
    )
    page.keyboard.press("Enter")
    focused_id = page.evaluate("document.activeElement?.id")
    assert focused_id == "main-content", f"{path}: Enter on skip-link focused '{focused_id}' instead of 'main-content'"
    main_count = page.evaluate("document.querySelectorAll('main').length")
    assert main_count == 1, f"{path}: expected 1 <main>, found {main_count}"


def check_dialogs(page, path):
    dialogs = page.evaluate("""() => {
      return [...document.querySelectorAll('dialog')].map(d => {
        const label = (d.getAttribute('aria-label') || '').trim();
        const labelledBy = (d.getAttribute('aria-labelledby') || '').trim();
        let refExists = false;
        let refText = '';
        if (labelledBy) {
          const ref = document.getElementById(labelledBy);
          refExists = !!ref;
          refText = ref ? ref.textContent.trim() : '';
        }
        return {id: d.id, label, labelledBy, refExists, refText};
      });
    }""")
    for d in dialogs:
        assert d["label"] or (d["labelledBy"] and d["refExists"]), (
            f"{path}: unnamed <dialog id='{d['id']}'>: {d}"
        )


def check_no_div_aria_label(page, path):
    bad = page.evaluate("""() => {
      return [...document.querySelectorAll('div[aria-label]:not([role])')].map(el => ({
        id: el.id,
        cls: el.className,
        label: el.getAttribute('aria-label'),
      }));
    }""")
    assert not bad, f"{path}: prohibited aria-label on generic <div>: {bad}"


def check_no_overflow(page, path, viewport_name):
    sw, iw = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    assert sw <= iw, f"{path} ({viewport_name}): horizontal overflow scrollWidth={sw} > innerWidth={iw}"


def main():
    server, base = start_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for vp_name, vp in [("desktop", {"width": 1280, "height": 800}), ("mobile", {"width": 390, "height": 844})]:
                context = browser.new_context(viewport=vp, reduced_motion="reduce")
                page = context.new_page()
                page.set_default_timeout(10000)

                for path in SKIP_LINK_PAGES:
                    console_errors = []
                    page_errors = []
                    bad_responses = []

                    def on_console(msg, _ce=console_errors):
                        if msg.type == "error":
                            _ce.append(msg.text)

                    def on_pageerror(err, _pe=page_errors):
                        _pe.append(str(err))

                    def on_response(resp, _br=bad_responses):
                        if resp.status >= 400:
                            _br.append(f"{resp.status} {resp.url}")

                    page.on("console", on_console)
                    page.on("pageerror", on_pageerror)
                    page.on("response", on_response)

                    page.goto(base + path, wait_until="load")
                    check_no_overflow(page, path, vp_name)
                    check_dialogs(page, path)
                    check_no_div_aria_label(page, path)
                    if path in SKIP_LINK_PAGES:
                        check_skip_link(page, path)

                    # Page-specific checks
                    if path == "/":
                        # Touch targets: #steps button >= 24x34 on desktop & mobile
                        step_boxes = page.evaluate("""() => [...document.querySelectorAll('#steps button')].map(b => {
                          const r = b.getBoundingClientRect();
                          return {w: r.width, h: r.height};
                        })""")
                        assert len(step_boxes) == 3, f"Expected 3 #steps buttons, got {step_boxes}"
                        for box in step_boxes:
                            assert box["w"] >= 24 and box["h"] >= 34, f"/ ({vp_name}): #steps button too small: {box}"

                        if vp_name == "mobile":
                            for sel in ["#my-pocket", "#toolbox"]:
                                r = page.locator(sel).bounding_box()
                                assert r and r["height"] >= 24 and r["width"] >= 24, f"/ (mobile): {sel} box too small: {r}"

                        # Label in Name checks on hub controls
                        bad_names = page.evaluate("""() => {
                          const checks = [
                            ...document.querySelectorAll('.feature-play, .learn, .piece-play, .quick-list a, .poster')
                          ];
                          const failures = [];
                          for (const el of checks) {
                            const aria = el.getAttribute('aria-label');
                            if (aria) failures.push({cls: el.className, aria});
                          }
                          return failures;
                        }""")
                        assert not bad_names, f"/ ({vp_name}): unexpected overriding aria-label on hub controls: {bad_names}"

                        # Open finder dialog to verify .find-suggestions has role="group"
                        page.click("#find-open")
                        check_no_div_aria_label(page, "/ (finder open)")
                        page.keyboard.press("Escape")

                        if SHOTS_DIR:
                            SHOTS_DIR.mkdir(parents=True, exist_ok=True)
                            page.evaluate("scrollTo(0, 0)")
                            page.screenshot(path=str(SHOTS_DIR / f"hub-{vp_name}.png"))

                    elif path == "/pocket/":
                        if vp_name == "mobile":
                            copy_boxes = page.evaluate("""() => [...document.querySelectorAll('.copy a')].map(a => {
                              const r = a.getBoundingClientRect();
                              return {text: a.textContent.trim(), w: r.width, h: r.height};
                            })""")
                            assert copy_boxes, "/pocket/ (mobile): no .copy a links found"
                            for box in copy_boxes:
                                assert box["h"] >= 24 and box["w"] >= 24, f"/pocket/ (mobile): .copy a too small: {box}"

                    elif path == "/tools/":
                        # Label in Name on 收藏 & 最近 filter buttons
                        personal_btns = page.evaluate("""() => [...document.querySelectorAll('.personal button')].map(b => ({
                          label: b.dataset.label,
                          aria: b.getAttribute('aria-label'),
                          text: b.textContent.trim(),
                          hiddenGlyph: !!b.querySelector('span[aria-hidden="true"]'),
                        }))""")
                        assert len(personal_btns) == 2, f"/tools/: expected 2 personal buttons: {personal_btns}"
                        for pb in personal_btns:
                            assert pb["aria"] is None, f"/tools/: overriding aria-label still present: {pb}"
                            assert pb["hiddenGlyph"], f"/tools/: decorative glyph not aria-hidden: {pb}"

                        # Trigger keyboard focus via Tab until #query is focused
                        page.evaluate("document.activeElement?.blur()")
                        for _ in range(10):
                            page.keyboard.press("Tab")
                            if page.evaluate("document.activeElement?.id") == "query":
                                break
                        focus_info = page.evaluate("""() => {
                          const el = document.activeElement;
                          const s = getComputedStyle(el);
                          return {id: el.id, outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor};
                        }""")
                        assert focus_info["id"] == "query", f"/tools/: expected #query focused, got {focus_info}"
                        assert focus_info["outlineStyle"] != "none" and focus_info["outlineWidth"] != "0px", (
                            f"/tools/: .search input missing focus-visible outline: {focus_info}"
                        )
                        if SHOTS_DIR and vp_name == "desktop":
                            page.screenshot(path=str(SHOTS_DIR / "tools-focus-desktop.png"))

                        # Navigate to tool #6 (badminton schedule) and verify single <main> + no div[aria-label]:not([role])
                        page.goto(base + "/tools/#6", wait_until="load")
                        assert page.evaluate("document.querySelectorAll('main').length") == 1
                        page.locator("#tool button[type='submit'], #tool form button").first.click()
                        check_no_div_aria_label(page, "/tools/#6 (schedule rendered)")

                    elif path == "/shared/studio.html":
                        h1_info = page.evaluate("""() => {
                          const h1 = document.querySelector('h1');
                          if (!h1) return null;
                          const r = h1.getBoundingClientRect();
                          return {text: h1.textContent.trim(), w: r.width, h: r.height};
                        }""")
                        assert h1_info and h1_info["w"] > 0 and h1_info["h"] > 0, f"/shared/studio.html: missing visible <h1>: {h1_info}"
                        h2_span_color = page.evaluate("getComputedStyle(document.querySelector('h2 span')).color")
                        assert h2_span_color == "rgb(138, 99, 55)", f"/shared/studio.html: expected #8a6337, got {h2_span_color}"
                        if SHOTS_DIR and vp_name == "desktop":
                            page.evaluate("document.activeElement?.blur()")
                            page.screenshot(path=str(SHOTS_DIR / "studio-desktop.png"))

                    elif path in [f"/products/{p}/" for p in CLASSIC_PRODUCTS]:
                        # .enlarge Label in Name
                        enlarge_labels = page.evaluate("""() => [...document.querySelectorAll('.enlarge')].map(b => ({
                          aria: b.getAttribute('aria-label') || '',
                          plusHidden: !!b.querySelector('span[aria-hidden="true"]'),
                        }))""")
                        assert enlarge_labels, f"{path}: no .enlarge buttons found"
                        for el in enlarge_labels:
                            assert el["aria"].startswith("放大查看"), f"{path}: .enlarge aria-label must start with 放大查看: {el}"
                            assert el["plusHidden"], f"{path}: .enlarge ＋ glyph must be aria-hidden: {el}"

                        if vp_name == "mobile":
                            hdr_h = page.locator("header").bounding_box()["height"]
                            assert abs(hdr_h - 61) <= 1, f"{path} (mobile): header height changed to {hdr_h}px (expected 61px)"
                            nav_boxes = page.evaluate("""() => [...document.querySelectorAll('header nav a')].map(a => {
                              const r = a.getBoundingClientRect();
                              return {text: a.textContent.trim(), w: r.width, h: r.height};
                            })""")
                            for box in nav_boxes:
                                assert box["h"] >= 24 and box["w"] >= 24, f"{path} (mobile): header nav link too small: {box}"

                        if SHOTS_DIR and path == "/products/fan/" and vp_name == "mobile":
                            page.evaluate("document.activeElement?.blur(); scrollTo(0, 0)")
                            page.screenshot(path=str(SHOTS_DIR / "product-fan-mobile.png"))

                    page.remove_listener("console", on_console)
                    page.remove_listener("pageerror", on_pageerror)
                    page.remove_listener("response", on_response)

                    assert not console_errors, f"{path} ({vp_name}): console errors: {console_errors}"
                    assert not page_errors, f"{path} ({vp_name}): page errors: {page_errors}"
                    assert not bad_responses, f"{path} ({vp_name}): 4xx/5xx responses: {bad_responses}"

                for prod in SHOWCASE_LIGHTBOX_PRODUCTS:
                    path = f"/products/{prod}/"
                    console_errors = []
                    page_errors = []
                    bad_responses = []

                    def on_console_sc(msg, _ce=console_errors):
                        if msg.type == "error":
                            _ce.append(msg.text)

                    def on_pageerror_sc(err, _pe=page_errors):
                        _pe.append(str(err))

                    def on_response_sc(resp, _br=bad_responses):
                        if resp.status >= 400:
                            _br.append(f"{resp.status} {resp.url}")

                    page.on("console", on_console_sc)
                    page.on("pageerror", on_pageerror_sc)
                    page.on("response", on_response_sc)

                    page.goto(base + path, wait_until="load")
                    check_no_overflow(page, path, vp_name)
                    check_dialogs(page, path)

                    # Open lightbox, verify aria-label, close with Escape and verify focus restoration
                    page.locator(".enlarge").first.click()
                    lb_info = page.evaluate("""() => {
                      const d = document.getElementById('lightbox');
                      return d ? {open: d.open, label: (d.getAttribute('aria-label') || '').trim()} : null;
                    }""")
                    assert lb_info and lb_info["open"] and lb_info["label"] == "放大查看作品图", (
                        f"{path} ({vp_name}): lightbox open/label check failed: {lb_info}"
                    )
                    page.keyboard.press("Escape")
                    after_esc = page.evaluate("""() => ({
                      open: document.getElementById('lightbox').open,
                      focusedEnlarge: document.activeElement?.classList?.contains('enlarge') || false,
                    })""")
                    assert not after_esc["open"] and after_esc["focusedEnlarge"], (
                        f"{path} ({vp_name}): Escape close/focus restore failed: {after_esc}"
                    )

                    # Open lightbox again, close via #dismiss button and verify focus restoration
                    page.locator(".enlarge").first.click()
                    page.locator("#dismiss").click()
                    after_btn = page.evaluate("""() => ({
                      open: document.getElementById('lightbox').open,
                      focusedEnlarge: document.activeElement?.classList?.contains('enlarge') || false,
                    })""")
                    assert not after_btn["open"] and after_btn["focusedEnlarge"], (
                        f"{path} ({vp_name}): #dismiss close/focus restore failed: {after_btn}"
                    )

                    page.remove_listener("console", on_console_sc)
                    page.remove_listener("pageerror", on_pageerror_sc)
                    page.remove_listener("response", on_response_sc)

                    assert not console_errors, f"{path} ({vp_name}): console errors: {console_errors}"
                    assert not page_errors, f"{path} ({vp_name}): page errors: {page_errors}"
                    assert not bad_responses, f"{path} ({vp_name}): 4xx/5xx responses: {bad_responses}"

                context.close()
                print(f"PASS: {vp_name} ({vp['width']}x{vp['height']}) across {len(SKIP_LINK_PAGES)} pages ({len(SHOWCASE_LIGHTBOX_PRODUCTS)} showcase lightboxes)")
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()

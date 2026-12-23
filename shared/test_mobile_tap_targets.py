"""Playwright regression suite for mobile tap targets, sub-12px captions, WCAG 2.2 SC 2.5.8 target-size, focus outlines, and layout preservation."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import functools
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else None

EDITION_PRODUCTS = sorted(
    p.parent.name
    for p in (ROOT / "products").glob("*/index.html")
    if "editions.css" in p.read_text(encoding="utf-8")
)

ROUTES = ["/", "/pocket/", *[f"/products/{p}/" for p in EDITION_PRODUCTS]]
RETURN_JS_ROUTES = ["/apps/shijing/", "/apps/stars/"]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_port}"


def audit_visible_controls(page):
    return page.evaluate("""() => {
      const controls = [...document.querySelectorAll('a[href], button, summary, input, select, textarea')];
      const small40 = [];
      const small24 = [];
      for (const el of controls) {
        if (el.classList.contains('skip-link')) continue;
        if (el.closest('dialog:not([open])')) continue;
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const item = {
          tag: el.tagName.toLowerCase(),
          id: el.id || '',
          cls: typeof el.className === 'string' ? el.className.trim() : '',
          text: (el.textContent || '').trim().slice(0, 24),
          w: Math.round(r.width * 10) / 10,
          h: Math.round(r.height * 10) / 10,
        };
        if (r.width < 39.5 || r.height < 39.5) small40.push(item);
        if (r.width < 23.5 || r.height < 23.5) small24.push(item);
      }
      return {
        small40,
        small24,
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      };
    }""")


def assert_min_height(page, path, vp_name, selector, min_h=44, min_w=24, required=False):
    boxes = page.evaluate("""(sel) => {
      return [...document.querySelectorAll(sel)].filter(el => {
        if (el.closest('dialog:not([open])')) return false;
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }).map(el => {
        const r = el.getBoundingClientRect();
        return {
          text: (el.textContent || '').trim().slice(0, 24),
          w: Math.round(r.width * 10) / 10,
          h: Math.round(r.height * 10) / 10,
        };
      });
    }""", selector)
    if required:
        assert boxes, f"{path} ({vp_name}): expected visible elements for '{selector}', found none"
    for box in boxes:
        assert box["h"] >= min_h - 0.5 and box["w"] >= min_w - 0.5, (
            f"{path} ({vp_name}): '{selector}' below {min_w}x{min_h}: {box}"
        )


def check_focus_visible(page, path, selector):
    page.evaluate("document.activeElement?.blur()")
    page.keyboard.press("Tab")
    # Move focus programmatically via keyboard Tab until selector is focused, or verify :focus-visible
    target = page.locator(selector).first
    target.wait_for(state="visible")
    # Trigger keyboard modality then focus target
    page.evaluate("""(sel) => {
      const el = document.querySelector(sel);
      if (el) el.focus({ focusVisible: true });
    }""", selector)
    info = page.evaluate("""(sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        focused: document.activeElement === el,
        outlineStyle: s.outlineStyle,
        outlineWidth: parseFloat(s.outlineWidth) || 0,
        w: Math.round(r.width * 10) / 10,
        h: Math.round(r.height * 10) / 10,
      };
    }""", selector)
    assert info and info["focused"], f"{path}: failed to focus '{selector}': {info}"
    assert info["outlineStyle"] != "none" and info["outlineWidth"] >= 2, (
        f"{path}: missing visible focus outline on '{selector}': {info}"
    )


def main():
    server, base = start_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            viewports = [
                ("mobile-390", {"width": 390, "height": 844}),
                ("mobile-360", {"width": 360, "height": 800}),
                ("desktop-1280", {"width": 1280, "height": 800}),
            ]

            for vp_name, vp in viewports:
                is_mobile = vp["width"] <= 710
                ctx = browser.new_context(viewport=vp, reduced_motion="reduce")
                page = ctx.new_page()
                page.set_default_timeout(10000)

                for path in ROUTES:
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
                    audit = audit_visible_controls(page)
                    assert audit["sw"] <= audit["iw"], (
                        f"{path} ({vp_name}): horizontal overflow scrollWidth={audit['sw']} > innerWidth={audit['iw']}"
                    )

                    if is_mobile:
                        assert not audit["small24"], (
                            f"{path} ({vp_name}): controls below 24x24 CSS px: {audit['small24']}"
                        )
                        assert not audit["small40"], (
                            f"{path} ({vp_name}): controls below 40x40 CSS px: {audit['small40']}"
                        )

                    if path == "/":
                        if is_mobile:
                            assert_min_height(page, path, vp_name, "#my-pocket", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, "#toolbox", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, "#steps button", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, "button.all-samples", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, "button.all-films", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, ".display > a", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, "footer button, footer a", min_h=44, min_w=40, required=True)

                            # Verify zero sub-12px visible text on / (including .polaroid span)
                            small_text = page.evaluate("""() => {
                              const bad = [];
                              const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
                              let node;
                              while ((node = walker.nextNode())) {
                                if (!node.textContent.trim()) continue;
                                const el = node.parentElement;
                                if (!el || el.closest('dialog:not([open])') || el.classList.contains('sr-only')) continue;
                                const s = getComputedStyle(el);
                                if (s.display === 'none' || s.visibility === 'hidden') continue;
                                const r = el.getBoundingClientRect();
                                if (r.width === 0 || r.height === 0) continue;
                                const fs = parseFloat(s.fontSize);
                                if (fs < 12) bad.push({text: node.textContent.trim(), fs, tag: el.tagName});
                              }
                              return bad;
                            }""")
                            assert not small_text, f"/ ({vp_name}): visible text below 12px: {small_text}"

                            polaroid_sizes = page.evaluate("""() => [...document.querySelectorAll('.polaroid span')].map(el => ({
                              text: el.textContent.trim(),
                              fs: parseFloat(getComputedStyle(el).fontSize),
                            }))""")
                            assert len(polaroid_sizes) >= 2, f"/ ({vp_name}): expected .polaroid span elements"
                            for ps in polaroid_sizes:
                                assert ps["fs"] >= 12, f"/ ({vp_name}): .polaroid span below 12px: {ps}"

                            # Verify .pages does not overlap .rubric text or h1
                            overlap = page.evaluate("""() => {
                              const pages = document.querySelector('.pages').getBoundingClientRect();
                              const h1 = document.querySelector('.hero h1').getBoundingClientRect();
                              const rubricParts = [...document.querySelectorAll('.rubric > *')]
                                .filter(el => getComputedStyle(el).display !== 'none')
                                .map(el => el.getBoundingClientRect());
                              const rubricRight = Math.max(...rubricParts.map(r => r.right));
                              const rubricBottom = Math.max(...rubricParts.map(r => r.bottom));
                              const rubricTop = Math.min(...rubricParts.map(r => r.top));
                              const hitRubric = pages.left < rubricRight && pages.top < rubricBottom && pages.bottom > rubricTop;
                              const hitH1 = pages.bottom > h1.top && pages.left < h1.right;
                              return {hitRubric, hitH1, pagesLeft: pages.left, rubricRight, pagesBottom: pages.bottom, h1Top: h1.top};
                            }""")
                            assert not overlap["hitRubric"], f"/ ({vp_name}): .pages overlaps .rubric: {overlap}"
                            assert not overlap["hitH1"], f"/ ({vp_name}): .pages overlaps hero h1: {overlap}"

                            if vp_name == "mobile-390":
                                check_focus_visible(page, path, "#my-pocket")
                                check_focus_visible(page, path, "#steps button")
                        else:
                            assert_min_height(page, path, vp_name, "#steps button", min_h=34, min_w=24, required=True)

                    elif path == "/pocket/":
                        if is_mobile:
                            assert_min_height(page, path, vp_name, "a.back", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, "button#install", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, ".copy a", min_h=44, min_w=40, required=True)
                            if vp_name == "mobile-390":
                                check_focus_visible(page, path, "a.back")
                                check_focus_visible(page, path, ".copy a")

                    elif path.startswith("/products/"):
                        if is_mobile:
                            hdr_h = page.locator("header").bounding_box()["height"]
                            assert abs(hdr_h - 61) <= 1, f"{path} ({vp_name}): header height={hdr_h}px (expected 61px)"
                            assert_min_height(page, path, vp_name, "header nav a", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, ".start a:not(:first-child)", min_h=44, min_w=40, required=True)
                            assert_min_height(page, path, vp_name, ".modes a", min_h=44, min_w=40)
                            assert_min_height(page, path, vp_name, ".cuts a", min_h=44, min_w=40)
                            assert_min_height(page, path, vp_name, ".issue-text .booklet", min_h=44, min_w=40)
                            assert_min_height(page, path, vp_name, ".return-note a", min_h=44, min_w=40)
                            assert_min_height(page, path, vp_name, "footer a", min_h=44, min_w=40, required=True)
                            if vp_name == "mobile-390" and path == "/products/film/":
                                check_focus_visible(page, path, "header nav a")
                                check_focus_visible(page, path, ".start a:not(:first-child)")

                    if SHOTS_DIR and path in ("/", "/pocket/", "/products/film/", "/products/fan/", "/products/book/"):
                        SHOTS_DIR.mkdir(parents=True, exist_ok=True)
                        slug = "home" if path == "/" else path.strip("/").replace("/", "-")
                        page.evaluate("document.activeElement?.blur(); scrollTo(0, 0)")
                        page.screenshot(path=str(SHOTS_DIR / f"{slug}-{vp_name}.png"))

                    page.remove_listener("console", on_console)
                    page.remove_listener("pageerror", on_pageerror)
                    page.remove_listener("response", on_response)

                    assert not console_errors, f"{path} ({vp_name}): console errors: {console_errors}"
                    assert not page_errors, f"{path} ({vp_name}): page errors: {page_errors}"
                    assert not bad_responses, f"{path} ({vp_name}): 4xx/5xx responses: {bad_responses}"

                # Verify return.js Shadow DOM anchor dimensions
                if vp_name in ("mobile-390", "desktop-1280"):
                    for rpath in RETURN_JS_ROUTES:
                        page.goto(base + rpath, wait_until="load")
                        box = page.evaluate("""() => {
                          for (const el of document.querySelectorAll('body > div')) {
                            if (el.shadowRoot) {
                              const a = el.shadowRoot.querySelector('a');
                              if (a) {
                                const r = a.getBoundingClientRect();
                                return {w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10};
                              }
                            }
                          }
                          return null;
                        }""")
                        assert box, f"{rpath} ({vp_name}): return.js shadow anchor not found"
                        if is_mobile:
                            assert box["w"] >= 24 and box["h"] >= 44, f"{rpath} ({vp_name}): return.js too small: {box}"
                        else:
                            assert box["w"] >= 24 and box["h"] >= 24, f"{rpath} ({vp_name}): return.js too small: {box}"

                ctx.close()
                print(f"PASS: {vp_name} ({vp['width']}x{vp['height']}) across {len(ROUTES)} routes + {len(RETURN_JS_ROUTES)} return.js checks")

            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()

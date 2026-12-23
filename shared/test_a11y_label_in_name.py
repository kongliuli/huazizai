#!/usr/bin/env python3
"""Playwright WCAG 2.2 SC 2.5.3 (Label in Name) regression suite.

Audits the 5 routes that previously had label-content-name-mismatch violations
plus dynamic states across desktop (1280x800) and mobile (390x844) viewports:
  - / (including #water enabled & disabled states)
  - /products/pets/ (including #b sub-view)
  - /apps/pair/
  - /apps/stars/ (initial & flipped card states, plus workbench shadow DOM)
  - /apps/kline/ (initial state & workbench shadow DOM year parsing)

Runs both a self-contained DOM/Shadow-DOM Label-in-Name check and (when
AXE_CORE_PATH is set or axe.min.js is available) axe-core's
`label-content-name-mismatch` rule.
"""

from __future__ import annotations

import functools
import http.server
import os
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]
ROUTES = [
    "/",
    "/products/pets/",
    "/apps/pair/",
    "/apps/stars/",
    "/apps/kline/",
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_port}"


def load_axe_source() -> str | None:
    candidates = []
    if os.environ.get("AXE_CORE_PATH"):
        candidates.append(Path(os.environ["AXE_CORE_PATH"]))
    candidates.extend([
        REPO_ROOT / "node_modules" / "axe-core" / "axe.min.js",
        Path("/tmp/axe-audit/node_modules/axe-core/axe.min.js"),
    ])
    for c in candidates:
        if c.is_file():
            return c.read_text(encoding="utf-8")
    return None


def check_dom_label_in_name(page, label: str):
    """Self-contained WCAG 2.5.3 Label-in-Name check across light DOM & open Shadow DOM."""
    issues = page.evaluate(r"""() => {
      function norm(str) {
        return (str || '')
          .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
      }
      function visibleText(el) {
        let out = '';
        for (const node of el.childNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            out += node.textContent || '';
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const cs = getComputedStyle(node);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
            if (node.classList && node.classList.contains('sr-only')) continue;
            out += ' ' + visibleText(node) + ' ';
          }
        }
        return out.replace(/\s+/g, ' ').trim();
      }
      function collectControls(root, out) {
        for (const el of root.querySelectorAll('button[aria-label], a[href][aria-label], [role="button"][aria-label]')) {
          out.push(el);
        }
        for (const host of root.querySelectorAll('*')) {
          if (host.shadowRoot) collectControls(host.shadowRoot, out);
        }
      }
      const controls = [];
      collectControls(document, controls);
      const failures = [];
      for (const el of controls) {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
        if (r.width === 0 || r.height === 0) continue;
        if (el.closest('[hidden], [inert], [aria-hidden="true"], dialog:not([open])')) continue;
        const vis = norm(visibleText(el));
        if (!vis) continue;
        const aria = norm(el.getAttribute('aria-label') || '');
        if (!aria.includes(vis)) {
          failures.push({
            tag: el.tagName,
            id: el.id,
            cls: (el.className || '').toString().slice(0, 60),
            visibleText: visibleText(el),
            ariaLabel: el.getAttribute('aria-label'),
          });
        }
      }
      return failures;
    }""")
    assert not issues, f"[{label}] DOM Label-in-Name violations: {issues}"


def check_axe_label_in_name(page, axe_js: str | None, label: str):
    if not axe_js:
        return
    has_axe = page.evaluate("() => typeof window.axe !== 'undefined'")
    if not has_axe:
        page.add_script_tag(content=axe_js)
    nodes = page.evaluate("""async () => {
      const r = await axe.run(document, {
        runOnly: { type: 'rule', values: ['label-content-name-mismatch'] }
      });
      return r.violations.flatMap(v => v.nodes.map(n => ({
        target: n.target,
        html: n.html.slice(0, 180),
      })));
    }""")
    assert not nodes, f"[{label}] axe-core label-content-name-mismatch violations ({len(nodes)}): {nodes}"


def audit_state(page, axe_js: str | None, label: str):
    check_dom_label_in_name(page, label)
    check_axe_label_in_name(page, axe_js, label)


def main():
    axe_js = load_axe_source()
    server, base = start_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for vp_name, vp in VIEWPORTS:
                context = browser.new_context(viewport=vp, reduced_motion="reduce", bypass_csp=True)
                page = context.new_page()
                page.set_default_timeout(15000)

                for route in ROUTES:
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

                    page.goto(base + route, wait_until="networkidle")
                    page.wait_for_timeout(250)
                    audit_state(page, axe_js, f"{route} ({vp_name})")

                    # Route-specific dynamic states
                    if route == "/":
                        # Toggle #water to enabled state and re-audit
                        page.locator("#water").click()
                        page.wait_for_timeout(120)
                        audit_state(page, axe_js, f"/ #water-enabled ({vp_name})")
                    elif route == "/products/pets/":
                        page.locator('a[href="#b"]').click()
                        page.wait_for_timeout(200)
                        audit_state(page, axe_js, f"/products/pets/#b ({vp_name})")
                    elif route == "/apps/stars/":
                        for sel in [".hero-spread__card--0", ".hero-spread__card--1", ".hero-spread__card--2"]:
                            page.locator(sel).click()
                            page.wait_for_timeout(100)
                        page.locator('button[aria-label*="翻开今日第1张牌"]').click()
                        page.wait_for_timeout(120)
                        audit_state(page, axe_js, f"/apps/stars/ flipped ({vp_name})")
                    elif route == "/apps/kline/":
                        # Verify workbench .entry opens and parses 4-digit years cleanly
                        entry = page.locator('div[data-workbench="true"] button.entry')
                        assert entry.count() == 1, f"/apps/kline/ ({vp_name}): workbench .entry missing"
                        assert entry.get_attribute("aria-label") is None, (
                            f"/apps/kline/ ({vp_name}): workbench .entry should not override native text with aria-label"
                        )
                        entry.click()
                        page.wait_for_timeout(250)
                        opts = page.evaluate("""() => {
                          const host = document.querySelector('div[data-workbench="true"]');
                          const sel = host?.shadowRoot?.querySelector('select[name="from"]');
                          return sel ? [...sel.options].map(o => o.textContent.trim()) : [];
                        }""")
                        assert len(opts) == 10 and all(o.endswith(" 年") and len(o) == 6 for o in opts), (
                            f"/apps/kline/ ({vp_name}): workbench year parsing broken: {opts}"
                        )
                        page.keyboard.press("Escape")
                        page.wait_for_timeout(100)

                    page.remove_listener("console", on_console)
                    page.remove_listener("pageerror", on_pageerror)
                    page.remove_listener("response", on_response)

                    assert not console_errors, f"{route} ({vp_name}): console errors: {console_errors}"
                    assert not page_errors, f"{route} ({vp_name}): page errors: {page_errors}"
                    assert not bad_responses, f"{route} ({vp_name}): 4xx/5xx responses: {bad_responses}"
                    print(f"PASS {route} ({vp_name})")

                context.close()
            browser.close()
    finally:
        server.shutdown()

    mode = "DOM + axe-core" if axe_js else "DOM-only"
    print(f"\nAll {len(ROUTES) * len(VIEWPORTS)} Label-in-Name regression checks passed ({mode}).")


if __name__ == "__main__":
    main()

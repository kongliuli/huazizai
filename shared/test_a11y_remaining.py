#!/usr/bin/env python3
"""Playwright WCAG 2.2 Level A & AA P2 accessibility regression suite for
return.js and the 5 remaining standalone apps:
  - apps/boss-coming
  - apps/battery-8
  - apps/madness-quota
  - apps/chat-stories
  - apps/fan

Verifies desktop (1280x800) and mobile (390x844) viewports, zero console/page/404
errors, landmarks, skip links, touch targets, color contrast, dialog naming and
focus management, ARIA validity, form labels, Label in Name, focus outlines, and
backward-compatible interactive behavior.
"""

from __future__ import annotations

import functools
import http.server
import re
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
SHOTS_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else None

OWNED_APPS = [
    ("boss-coming", "/apps/boss-coming/", True),
    ("battery-8", "/apps/battery-8/", True),
    ("madness-quota", "/apps/madness-quota/", True),
    ("chat-stories", "/apps/chat-stories/", False),
    ("fan", "/apps/fan/", True),
]

VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

    def log_message(self, format, *args):
        pass


def start_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_port}"


def check_return_widget(page, app: str, vp_name: str):
    page.keyboard.press("Shift")
    info = page.evaluate("""() => {
      for (const div of document.querySelectorAll('body > div')) {
        if (div.shadowRoot && div.shadowRoot.querySelector('a')) {
          const sr = div.shadowRoot;
          const nav = sr.querySelector('nav');
          const a = sr.querySelector('a');
          const span = a.querySelector('span');
          const svg = a.querySelector('svg');
          const r = a.getBoundingClientRect();
          a.focus({preventScroll: true});
          const expanded = a.getBoundingClientRect();
          const outlineStyle = getComputedStyle(a).outlineStyle;
          a.blur();
          return {
            hasNav: !!nav,
            navLabel: nav ? (nav.getAttribute('aria-label') || '').trim() : '',
            href: a.getAttribute('href') || '',
            ariaLabel: (a.getAttribute('aria-label') || '').trim(),
            spanText: span ? span.textContent.trim() : '',
            svgAriaHidden: svg ? svg.getAttribute('aria-hidden') : null,
            w: r.width,
            h: r.height,
            top: r.top,
            bottom: r.bottom,
            right: r.right,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            outlineStyle,
            focusedWidth: expanded.width,
            focusedHeight: expanded.height,
            focusedRight: expanded.right,
          };
        }
      }
      return null;
    }""")
    assert info is not None, f"[{app}/{vp_name}] return.js widget not found"
    assert info["hasNav"] and info["navLabel"], f"[{app}/{vp_name}] return.js missing <nav aria-label>: {info}"
    assert info["w"] >= 24 and info["h"] >= 24, (
        f"[{app}/{vp_name}] return.js touch target below 24x24: {info['w']}x{info['h']}"
    )
    assert info["spanText"] and info["spanText"] in info["ariaLabel"], (
        f"[{app}/{vp_name}] return.js Label in Name mismatch: span={info['spanText']!r}, aria={info['ariaLabel']!r}"
    )
    assert info["svgAriaHidden"] == "true", f"[{app}/{vp_name}] return.js svg should be aria-hidden='true'"
    assert abs(info["focusedRight"] - info["viewportWidth"]) <= 2, (
        f"[{app}/{vp_name}] return.js should stay pinned to right edge: {info}"
    )
    if vp_name == "mobile":
        visible = info["viewportWidth"] - (info["right"] - info["w"])
        assert abs(visible - 12) <= 1 and info["h"] >= 44, (
            f"[{app}/{vp_name}] expected a 12px edge handle at rest: {info}"
        )
        assert info["focusedWidth"] >= 46 and info["focusedHeight"] >= 44 and info["outlineStyle"] != "none", (
            f"[{app}/{vp_name}] keyboard focus should expand the return link with a visible outline: {info}"
        )
        bottom_gap = info["viewportHeight"] - info["bottom"]
        assert abs(bottom_gap - 92) <= 2, (
            f"[{app}/{vp_name}] mobile return.js bottom gap expected ~92px, got {bottom_gap:.1f}px: {info}"
        )
        # Verify dragged vertical position clamps inside visible bounds on viewport resize
        page.evaluate("""() => {
          for (const div of document.querySelectorAll('body > div')) {
            if (div.shadowRoot && div.shadowRoot.querySelector('a')) {
              div.style.bottom = 'auto';
              div.style.top = '740px';
              break;
            }
          }
        }""")
        page.set_viewport_size({"width": 390, "height": 600})
        page.wait_for_timeout(50)
        clamped = page.evaluate("""() => {
          for (const div of document.querySelectorAll('body > div')) {
            if (div.shadowRoot && div.shadowRoot.querySelector('a')) {
              const r = div.shadowRoot.querySelector('a').getBoundingClientRect();
              return {top: r.top, bottom: r.bottom, styleTop: div.style.top, vh: window.innerHeight};
            }
          }
          return null;
        }""")
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("""() => {
          for (const div of document.querySelectorAll('body > div')) {
            if (div.shadowRoot && div.shadowRoot.querySelector('a')) {
              div.style.top = '';
              div.style.bottom = '';
              break;
            }
          }
        }""")
        page.wait_for_timeout(50)
        assert clamped and clamped["top"] >= 8 and clamped["bottom"] <= clamped["vh"], (
            f"[{app}/{vp_name}] dragged return.js not clamped inside viewport on resize: {clamped}"
        )
    else:
        assert abs(info["right"] - info["viewportWidth"]) <= 2, info
        expected_top = max(96, 0.27 * info["viewportHeight"])
        assert abs(info["top"] - expected_top) <= 2, (
            f"[{app}/{vp_name}] desktop return.js top expected ~{expected_top:.1f}px, got {info['top']:.1f}px: {info}"
        )


def check_skip_link_and_main(page, app: str, vp_name: str):
    skip = page.locator("a.skip-link")
    assert skip.count() == 1, f"[{app}/{vp_name}] expected 1 a.skip-link, got {skip.count()}"
    assert skip.get_attribute("href") == "#main-content", f"[{app}/{vp_name}] skip-link href must be #main-content"

    is_first = page.evaluate("""() => {
      const skip = document.querySelector('a.skip-link');
      const first = document.body.firstElementChild;
      return !!skip && !!first && (first === skip || (first.tagName === 'NAV' && first.contains(skip)));
    }""")
    assert is_first, f"[{app}/{vp_name}] a.skip-link must be (or inside) first element child of <body>"

    page.keyboard.press("Shift")
    skip.focus()
    box = page.evaluate("""() => {
      const el = document.activeElement;
      if (!el || !el.classList.contains('skip-link')) return null;
      const r = el.getBoundingClientRect();
      return {w: r.width, h: r.height, top: r.top, left: r.left};
    }""")
    assert box and box["w"] > 20 and box["h"] > 20 and box["top"] >= 0 and box["left"] >= 0, (
        f"[{app}/{vp_name}] skip-link not visible on focus: {box}"
    )

    page.keyboard.press("Enter")
    page.wait_for_timeout(80)
    main_info = page.evaluate("""() => {
      const m = document.getElementById('main-content');
      if (!m) return null;
      return {
        tag: m.tagName,
        tabIndex: m.tabIndex,
        mainCount: document.querySelectorAll('main').length,
        focused: document.activeElement === m || m.contains(document.activeElement),
      };
    }""")
    assert main_info and main_info["tag"] == "MAIN" and main_info["mainCount"] == 1, (
        f"[{app}/{vp_name}] invalid <main id='main-content'>: {main_info}"
    )
    assert main_info["tabIndex"] == -1 and main_info["focused"], (
        f"[{app}/{vp_name}] skip-link did not focus #main-content: {main_info}"
    )


def check_headings_aria_dialogs_forms_and_targets(page, app: str, vp_name: str):
    report = page.evaluate(r"""() => {
      const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => {
        const cs = getComputedStyle(h);
        const r = h.getBoundingClientRect();
        const hiddenAnc = !!h.closest('[hidden], [inert], [aria-hidden="true"], dialog:not([open]), .stage:not(.is-active)');
        return {
          level: Number(h.tagName[1]),
          text: (h.innerText || h.textContent || '').trim(),
          visible: cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 && r.width > 0 && r.height > 0 && !hiddenAnc,
        };
      });

      const genericAria = [...document.querySelectorAll('div[aria-label]:not([role]), span[aria-label]:not([role])')].map(el => ({
        tag: el.tagName, id: el.id, cls: el.className, label: el.getAttribute('aria-label')
      }));

      const dialogs = [...document.querySelectorAll('dialog, [role="dialog"]')].map(d => {
        const label = (d.getAttribute('aria-label') || '').trim();
        const lby = (d.getAttribute('aria-labelledby') || '').trim();
        const ref = lby ? document.getElementById(lby) : null;
        const refText = ref ? (ref.textContent || '').trim() : '';
        return {tag: d.tagName, id: d.id, ok: Boolean(label || (ref && refText))};
      });

      const hiddenFocusable = [...document.querySelectorAll('[aria-hidden="true"]')].filter(el => {
        if (el.inert || el.closest('[inert], [hidden]')) return false;
        const focusables = [...el.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(n => {
          const cs = getComputedStyle(n);
          return cs.display !== 'none' && cs.visibility !== 'hidden' && !n.closest('[hidden], [inert]');
        });
        return focusables.length > 0;
      }).map(el => ({tag: el.tagName, id: el.id, cls: el.className}));

      const unlabelledInputs = [...document.querySelectorAll('input, textarea, select')].filter(el => {
        if (el.type === 'hidden') return false;
        const aria = (el.getAttribute('aria-label') || '').trim();
        const lby = (el.getAttribute('aria-labelledby') || '').trim();
        const hasFor = el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        const hasWrap = !!el.closest('label');
        return !aria && !lby && !hasFor && !hasWrap;
      }).map(el => ({tag: el.tagName, id: el.id, cls: el.className}));

      const labelInName = [];
      for (const el of document.querySelectorAll('button, a[href], [role="button"]')) {
        const aria = (el.getAttribute('aria-label') || '').trim();
        if (!aria) continue;
        const clone = el.cloneNode(true);
        clone.querySelectorAll('[aria-hidden="true"], .sr-only').forEach(n => n.remove());
        const vis = (clone.textContent || '').replace(/\s+/g, ' ').trim();
        const normVis = vis.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
        const normAria = aria.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
        if (normVis && !normAria.includes(normVis)) {
          labelInName.push({tag: el.tagName, id: el.id, vis, aria});
        }
      }

      const smallTargets = [];
      for (const el of document.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"]')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
        if (el.closest('[hidden], [inert], dialog:not([open]), .stage:not(.is-active)')) continue;
        if (el.classList.contains('skip-link')) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.width < 24 || r.height < 24) {
          smallTargets.push({tag: el.tagName, id: el.id, cls: el.className, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10});
        }
      }

      return {headings, genericAria, dialogs, hiddenFocusable, unlabelledInputs, labelInName, smallTargets};
    }""")

    vis_headings = [h for h in report["headings"] if h["visible"] and h["text"]]
    assert any(h["level"] == 1 for h in vis_headings), f"[{app}/{vp_name}] missing visible <h1>: {report['headings']}"
    for prev, cur in zip(vis_headings, vis_headings[1:]):
        assert cur["level"] <= prev["level"] + 1, f"[{app}/{vp_name}] skipped heading level: {vis_headings}"

    assert not report["genericAria"], f"[{app}/{vp_name}] prohibited aria-label on div/span: {report['genericAria']}"
    bad_dialogs = [d for d in report["dialogs"] if not d["ok"]]
    assert not bad_dialogs, f"[{app}/{vp_name}] unnamed dialogs: {bad_dialogs}"
    assert not report["hiddenFocusable"], f"[{app}/{vp_name}] focusable inside aria-hidden: {report['hiddenFocusable']}"
    assert not report["unlabelledInputs"], f"[{app}/{vp_name}] unlabelled form inputs: {report['unlabelledInputs']}"
    assert not report["labelInName"], f"[{app}/{vp_name}] Label in Name violations: {report['labelInName']}"
    assert not report["smallTargets"], f"[{app}/{vp_name}] touch targets < 24x24: {report['smallTargets']}"


def check_contrast(page, app: str, vp_name: str):
    issues = page.evaluate("""() => {
      function parseColor(str) {
        if (!str) return null;
        const m = str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
        if (!m) return null;
        return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
      }
      function blend(fg, bg) {
        const a = fg[3];
        return [fg[0]*a + bg[0]*(1-a), fg[1]*a + bg[1]*(1-a), fg[2]*a + bg[2]*(1-a), 1];
      }
      function lum(rgb) {
        const [r, g, b] = rgb.slice(0, 3).map(v => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      function ratio(c1, c2) {
        const l1 = lum(c1), l2 = lum(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }
      function getBg(el) {
        const layers = [];
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const c = parseColor(getComputedStyle(cur).backgroundColor);
          if (c && c[3] > 0) layers.push(c);
          cur = cur.parentElement;
        }
        let bg = [255, 255, 255, 1];
        for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg);
        return bg;
      }
      const out = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      const seen = new Set();
      while ((node = walker.nextNode())) {
        const txt = node.nodeValue.trim();
        if (!txt) continue;
        const el = node.parentElement;
        if (!el || seen.has(el)) continue;
        seen.add(el);
        if (el.closest('[hidden], [inert], [aria-hidden="true"], dialog:not([open]), .stage:not(.is-active), .sr-only, script, style, .arcade-win-bar, .bag-body, .phone-back')) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
        if (cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundColor === 'rgba(0, 0, 0, 0)') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const fg = parseColor(cs.color);
        if (!fg || fg[3] === 0) continue;
        const bg = getBg(el);
        const effFg = blend([fg[0], fg[1], fg[2], fg[3] * parseFloat(cs.opacity)], bg);
        const cr = ratio(effFg, bg);
        const fs = parseFloat(cs.fontSize);
        const fw = parseInt(cs.fontWeight, 10) || 400;
        const minReq = (fs >= 24 || (fs >= 18.66 && fw >= 700)) ? 3.0 : 4.5;
        if (cr < minReq) {
          out.push({tag: el.tagName, id: el.id, cls: (el.className || '').toString(), text: txt.slice(0, 24), cr: Math.round(cr*100)/100, minReq});
        }
      }
      return out;
    }""")
    assert not issues, f"[{app}/{vp_name}] contrast failures: {issues}"


def check_interactive_flows(page, app: str, vp_name: str):
    if app == "boss-coming":
        assert page.locator("#desk-surface").evaluate("el => el.inert")
        assert page.locator("#alert-pill[role=status][aria-live=polite]").count() == 1
        assert not page.locator("#timer-readout").evaluate("el => !!el.closest('[aria-live]')")
        page.click("#start-btn")
        page.wait_for_timeout(120)
        assert page.locator("#start-overlay").is_hidden()
        assert not page.locator("#desk-surface").evaluate("el => el.inert")
        assert page.evaluate("document.activeElement.id") == "main-content"
        page.click("#work-doc-icon")
        page.wait_for_timeout(120)
        assert not page.locator("#work-doc-window").is_hidden()
    elif app == "battery-8":
        page.click("#gallery-btn")
        page.wait_for_timeout(100)
        assert page.evaluate("document.getElementById('gallery-dialog').open")
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        assert not page.evaluate("document.getElementById('gallery-dialog').open")
        page.locator(".choice-btn").first.click()
        page.wait_for_timeout(350)
    elif app == "madness-quota":
        page.click("#btn-history")
        page.wait_for_timeout(100)
        assert page.evaluate("document.getElementById('history-dialog').open")
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        assert not page.evaluate("document.getElementById('history-dialog').open")
        page.click("#btn-start")
        page.wait_for_timeout(120)
        assert page.evaluate("Number(document.body.dataset.quota) > 0")
    elif app == "chat-stories":
        page.locator(".story-card button").first.click()
        page.wait_for_timeout(350)
        assert not page.locator("#game").is_hidden()
        page.click("#game-menu > summary")
        page.click("#gallery")
        page.wait_for_timeout(100)
        assert page.evaluate("document.getElementById('collection').open")
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        assert not page.evaluate("document.getElementById('collection').open")
    elif app == "fan":
        page.click("#stage-0 .invitation")
        page.wait_for_timeout(200)
        assert page.evaluate("document.getElementById('stage-1').classList.contains('is-active')")
        assert page.evaluate("document.getElementById('seal-subpage').inert === true")
        # Verify tool-btn and ink-btn Label in Name on stage-1
        bad = page.evaluate("""() => {
          return ['tool-btn', 'ink-btn'].filter(id => {
            const el = document.getElementById(id);
            const aria = el.getAttribute('aria-label');
            return aria && !aria.includes(el.textContent.trim());
          });
        }""")
        assert not bad, f"[fan/{vp_name}] Label in Name mismatch on stage-1: {bad}"


def main():
    if SHOTS_DIR:
        SHOTS_DIR.mkdir(parents=True, exist_ok=True)

    server, base = start_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for vp_name, vp in VIEWPORTS:
                context = browser.new_context(viewport=vp, reduced_motion="reduce")
                page = context.new_page()
                page.set_default_timeout(10000)

                for app, path, has_return in OWNED_APPS:
                    console_errors = []
                    page_errors = []
                    http_404s = []

                    page.on("console", lambda msg, ce=console_errors: ce.append(msg.text) if msg.type == "error" else None)
                    page.on("pageerror", lambda err, pe=page_errors: pe.append(str(err)))
                    page.on("response", lambda res, h4=http_404s: h4.append(res.url) if res.status == 404 else None)

                    page.goto(base + path, wait_until="networkidle")
                    page.wait_for_timeout(250)

                    if has_return:
                        check_return_widget(page, app, vp_name)
                    check_skip_link_and_main(page, app, vp_name)
                    check_headings_aria_dialogs_forms_and_targets(page, app, vp_name)
                    check_contrast(page, app, vp_name)

                    if SHOTS_DIR:
                        page.screenshot(path=str(SHOTS_DIR / f"{app}_{vp_name}.png"))

                    check_interactive_flows(page, app, vp_name)

                    assert not console_errors, f"[{app}/{vp_name}] console errors: {console_errors}"
                    assert not page_errors, f"[{app}/{vp_name}] page errors: {page_errors}"
                    assert not http_404s, f"[{app}/{vp_name}] HTTP 404s: {http_404s}"
                    print(f"PASS {app} ({vp_name})")

                context.close()
            browser.close()
    finally:
        server.shutdown()

    print("\nAll 10 remaining P2 accessibility checks passed (desktop + mobile).")


if __name__ == "__main__":
    main()

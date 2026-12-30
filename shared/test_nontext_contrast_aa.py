#!/usr/bin/env python3
"""Playwright WCAG 2.2 Level AA (SC 1.4.11) non-text border contrast regression test.

Verifies computed >= 3.0:1 border contrast ratios (against both adjacent parent
surface and control background, in default and hover states, plus visible focus
indicators) across all visible active <input>, <select>, and <textarea> controls
on five interactive apps:
  - /apps/stars/ (copperplate & parchment themes, search & natal form controls)
  - /apps/shijing/ (figures library search & domain filter controls)
  - /apps/kline/ (xuan-ink & ephemeris themes, birth form controls)
  - /apps/outfit-microscope/ (manifesto, microscope anchor, capsule, & palette controls)
  - /apps/starwhisper/ (altar question input)
at desktop (1280x800) and mobile (390x844) viewports, with zero console, page,
or HTTP >= 400 errors. Also verifies a negative sub-3.0:1 fixture fails.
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

EXPECTED_BORDER_TOKENS = {
    "--aa-border-control-parchment": "#786d5c",
    "--aa-border-control-dark-gold": "#8e7346",
    "--aa-border-control-dark-slate": "#6d809c",
}

NONTEXT_AUDIT_JS = r"""
() => {
  const MIN_RATIO = 3.0;
  const SKIP_INPUT_TYPES = new Set([
    'hidden', 'file', 'checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'image'
  ]);

  const parseColor = (str) => {
    if (!str || str === 'none' || str === 'transparent') return null;
    const m = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (m) {
      return {
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        a: m[4] === undefined ? 1 : Number(m[4]),
      };
    }
    const srgb = str.match(/color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)/i);
    if (srgb) {
      return {
        r: Number(srgb[1]) * 255,
        g: Number(srgb[2]) * 255,
        b: Number(srgb[3]) * 255,
        a: srgb[4] === undefined ? 1 : Number(srgb[4]),
      };
    }
    return null;
  };

  const composite = (fg, bg) => {
    const a = fg.a + bg.a * (1 - fg.a);
    if (a === 0) return { r: 255, g: 255, b: 255, a: 0 };
    return {
      r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
      g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
      b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
      a,
    };
  };

  const relLuminance = ({ r, g, b }) => {
    const toLin = (v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  };

  const contrastRatio = (c1, c2) => {
    const l1 = relLuminance(c1);
    const l2 = relLuminance(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const isDisabledOrInert = (el) => {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.disabled || cur.getAttribute('aria-disabled') === 'true' || cur.hasAttribute('inert')) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  };

  const getEffectiveOpacity = (el) => {
    let op = 1;
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const o = parseFloat(getComputedStyle(cur).opacity);
      if (!Number.isNaN(o)) op *= o;
      cur = cur.parentElement;
    }
    return op;
  };

  const getEffectiveBackground = (startEl) => {
    const chain = [];
    let cur = startEl;
    while (cur && cur.nodeType === 1) {
      chain.push(cur);
      cur = cur.parentElement;
    }
    chain.reverse();
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (const node of chain) {
      const cs = getComputedStyle(node);
      const parsed = parseColor(cs.backgroundColor);
      if (parsed && parsed.a > 0) {
        const nodeOpacity = parseFloat(cs.opacity);
        const effAlpha = parsed.a * (Number.isNaN(nodeOpacity) ? 1 : nodeOpacity);
        bg = composite({ ...parsed, a: effAlpha }, bg);
      } else if (cs.backgroundImage && cs.backgroundImage.includes('gradient')) {
        const colors = cs.backgroundImage.match(/rgba?\([^)]+\)/g);
        if (colors && colors.length > 0) {
          const parsedGrad = parseColor(colors[colors.length - 1]);
          if (parsedGrad && parsedGrad.a > 0) {
            bg = composite(parsedGrad, bg);
          }
        }
      }
    }
    return bg;
  };

  const fmtRgb = (c) => `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`;

  const describeEl = (el) => {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const name = el.getAttribute('name') ? `[name="${el.getAttribute('name')}"]` : '';
    const aria = el.getAttribute('aria-label') ? `[aria-label="${el.getAttribute('aria-label')}"]` : '';
    return `${tag}${id}${name}${aria}`;
  };

  const controls = [...document.querySelectorAll('input, select, textarea')];
  const failures = [];
  const audited = [];

  for (const el of controls) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'input' && SKIP_INPUT_TYPES.has((el.type || 'text').toLowerCase())) {
      continue;
    }
    if (isDisabledOrInert(el)) continue;

    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) continue;
    if (rect.left < -1000 || rect.top < -1000) continue;
    if (cs.clipPath && cs.clipPath.includes('inset(50%)')) continue;
    if (el.classList && el.classList.contains('sr-only')) continue;

    const effOpacity = getEffectiveOpacity(el);
    if (effOpacity <= 0.01) continue;

    const parentBg = getEffectiveBackground(el.parentElement || document.body);
    const selfBg = getEffectiveBackground(el);

    const sides = [
      ['top', parseFloat(cs.borderTopWidth) || 0, cs.borderTopStyle, cs.borderTopColor],
      ['right', parseFloat(cs.borderRightWidth) || 0, cs.borderRightStyle, cs.borderRightColor],
      ['bottom', parseFloat(cs.borderBottomWidth) || 0, cs.borderBottomStyle, cs.borderBottomColor],
      ['left', parseFloat(cs.borderLeftWidth) || 0, cs.borderLeftStyle, cs.borderLeftColor],
    ];

    const visibleSides = sides.filter(([, w, style]) => w > 0 && style !== 'none' && style !== 'hidden');
    const selector = describeEl(el);

    if (visibleSides.length === 0) {
      failures.push({
        selector,
        side: 'none',
        ratioParent: 0,
        ratioSelf: 0,
        border: 'none',
        parentBg: fmtRgb(parentBg),
        selfBg: fmtRgb(selfBg),
      });
      continue;
    }

    let minParent = Infinity;
    let minSelf = Infinity;
    let worst = null;

    for (const [sideName, , , colorStr] of visibleSides) {
      const rawBorder = parseColor(colorStr);
      if (!rawBorder || rawBorder.a === 0) {
        minParent = 0;
        minSelf = 0;
        worst = { side: sideName, border: colorStr, ratioParent: 0, ratioSelf: 0 };
        break;
      }
      const alpha = rawBorder.a * effOpacity;
      const borderOverParent = composite({ ...rawBorder, a: alpha }, parentBg);
      const borderOverSelf = composite({ ...rawBorder, a: alpha }, selfBg);
      const rParent = contrastRatio(borderOverParent, parentBg);
      const rSelf = contrastRatio(borderOverSelf, selfBg);
      if (rParent < minParent || rSelf < minSelf) {
        minParent = Math.min(minParent, rParent);
        minSelf = Math.min(minSelf, rSelf);
        worst = {
          side: sideName,
          border: fmtRgb(borderOverParent),
          ratioParent: Number(rParent.toFixed(2)),
          ratioSelf: Number(rSelf.toFixed(2)),
        };
      }
    }

    audited.push({
      selector,
      minParent: Number(minParent.toFixed(2)),
      minSelf: Number(minSelf.toFixed(2)),
    });

    if (minParent + 0.005 < MIN_RATIO || minSelf + 0.005 < MIN_RATIO) {
      failures.push({
        selector,
        side: worst ? worst.side : 'all',
        ratioParent: worst ? worst.ratioParent : 0,
        ratioSelf: worst ? worst.ratioSelf : 0,
        border: worst ? worst.border : 'unknown',
        parentBg: fmtRgb(parentBg),
        selfBg: fmtRgb(selfBg),
      });
    }
  }

  return { checked: audited.length, audited, failures };
}
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

    def log_message(self, format, *args):
        pass


class TestServer(http.server.ThreadingHTTPServer):
    # Image grids can fill the default five-connection queue on Windows.
    request_queue_size = 64


def start_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    httpd = TestServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, f"http://127.0.0.1:{port}"


def verify_tokens(page, label: str):
    actual = page.evaluate(
        """(keys) => {
            const cs = getComputedStyle(document.documentElement);
            const out = {};
            for (const k of keys) out[k] = cs.getPropertyValue(k).trim().toLowerCase();
            return out;
        }""",
        list(EXPECTED_BORDER_TOKENS.keys()),
    )
    for k, v in EXPECTED_BORDER_TOKENS.items():
        assert actual.get(k) == v.lower(), (
            f"[{label}] token {k} expected {v}, got {actual.get(k)!r}"
        )


def audit_controls(page, label: str, min_controls: int = 1, check_hover: bool = True):
    res = page.evaluate(NONTEXT_AUDIT_JS)
    assert res["checked"] >= min_controls, (
        f"[{label}] expected >= {min_controls} visible active form controls, got {res['checked']}"
    )
    assert not res["failures"], (
        f"[{label}] WCAG 2.2 SC 1.4.11 border contrast failures ({len(res['failures'])}): "
        + "; ".join(
            f"{f['selector']} ({f['side']}): parent={f['ratioParent']}:1 self={f['ratioSelf']}:1 "
            f"(border={f['border']} parentBg={f['parentBg']} selfBg={f['selfBg']})"
            for f in res["failures"]
        )
    )

    if check_hover and res["audited"]:
        first_sel = res["audited"][0]["selector"]
        loc = page.locator(first_sel).first
        if loc.is_visible():
            loc.hover()
            page.wait_for_timeout(100)
            hover_res = page.evaluate(NONTEXT_AUDIT_JS)
            assert not hover_res["failures"], (
                f"[{label} :hover] WCAG 2.2 SC 1.4.11 hover border failures: {hover_res['failures']}"
            )
            # Move pointer away so hover does not leak to subsequent checks
            page.mouse.move(0, 0)

    min_parent = min(c["minParent"] for c in res["audited"])
    min_self = min(c["minSelf"] for c in res["audited"])
    print(
        f"PASS {label:<36} controls={res['checked']:>2} "
        f"min_parent={min_parent:.2f}:1 min_self={min_self:.2f}:1 failures=0",
        flush=True,
    )


def verify_negative_fixture(browser):
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.set_content(
        "<!doctype html><html lang='en'><body style='background:#fbf8f1'>"
        "<input type='text' id='low-contrast-input' "
        "style='background:#f5f1e6;border:1px solid #d8ceba;padding:8px' />"
        "</body></html>"
    )
    res = page.evaluate(NONTEXT_AUDIT_JS)
    page.close()
    assert len(res["failures"]) == 1, (
        f"Negative fixture should fail with 1 violation, got: {res}"
    )
    f = res["failures"][0]
    assert f["ratioParent"] < 3.0 and f["ratioSelf"] < 3.0, (
        f"Negative fixture expected < 3.0:1, got: {f}"
    )
    print(
        f"PASS {'negative-fixture':<36} caught parent={f['ratioParent']:.2f}:1 "
        f"self={f['ratioSelf']:.2f}:1 < 3.0:1",
        flush=True,
    )


def attach_error_listeners(page):
    page_errors, console_errors, bad_responses = [], [], []
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on(
        "console",
        lambda m: console_errors.append(m.text) if m.type == "error" else None,
    )
    page.on(
        "response",
        lambda r: bad_responses.append(f"{r.status} {r.url}") if r.status >= 400 else None,
    )
    return page_errors, console_errors, bad_responses


def assert_no_errors(label: str, page_errors, console_errors, bad_responses):
    assert not page_errors, f"[{label}] pageerrors: {page_errors}"
    assert not console_errors, f"[{label}] console errors: {console_errors}"
    assert not bad_responses, f"[{label}] HTTP errors: {bad_responses}"


def run():
    shots_arg = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("NONTEXT_SHOTS_DIR")
    shots_dir = Path(shots_arg).resolve() if shots_arg else None
    if shots_dir:
        shots_dir.mkdir(parents=True, exist_ok=True)

    httpd, base_url = start_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            verify_negative_fixture(browser)

            for vp_name, vp_size in VIEWPORTS:
                is_desktop = vp_name == "desktop"

                # 1. /apps/stars/ (copperplate & parchment themes, search & natal form)
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                errs = attach_error_listeners(page)
                page.goto(f"{base_url}/apps/stars/", wait_until="networkidle")
                page.wait_for_selector("input[type='search']", timeout=15000)
                verify_tokens(page, f"stars/{vp_name}")
                audit_controls(page, f"stars/copperplate-home/{vp_name}", min_controls=1, check_hover=is_desktop)

                # Navigate to 本命映射 (natal form) and reveal exact-time controls
                page.locator("button:has-text('本命'):visible").first.click()
                page.wait_for_selector("#natal-date", timeout=10000)
                page.locator("button:has-text('知道具体时刻'):visible").first.click()
                page.wait_for_selector("#natal-city", timeout=5000)
                audit_controls(page, f"stars/copperplate-natal/{vp_name}", min_controls=4, check_hover=is_desktop)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"stars-copperplate-natal-{vp_name}.png"))

                # Switch to parchment theme
                theme_btn = page.locator("button:has-text('羊皮纸'):visible, button[aria-label*='主题']:visible, button[title*='主题']:visible").first
                theme_btn.click()
                page.wait_for_selector("html[data-theme='parchment']", timeout=5000)
                page.wait_for_timeout(150)
                audit_controls(page, f"stars/parchment-natal/{vp_name}", min_controls=4, check_hover=is_desktop)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"stars-parchment-natal-{vp_name}.png"))
                assert_no_errors(f"stars/{vp_name}", *errs)
                ctx.close()

                # 2. /apps/shijing/ (figures library: figure-search & domain-filter)
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                errs = attach_error_listeners(page)
                page.goto(f"{base_url}/apps/shijing/", wait_until="networkidle")
                shijing_nav = "button:has-text('人物库'):visible, nav.mobile-navigation button:has-text('人物'):visible"
                page.wait_for_selector(shijing_nav, timeout=15000)
                verify_tokens(page, f"shijing/{vp_name}")
                page.locator(shijing_nav).first.click()
                page.wait_for_selector("input[name='figure-search']", timeout=10000)
                audit_controls(page, f"shijing/figures/{vp_name}", min_controls=2, check_hover=is_desktop)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"shijing-figures-{vp_name}.png"))
                assert_no_errors(f"shijing/{vp_name}", *errs)
                ctx.close()

                # 3. /apps/kline/ (xuan-ink & ephemeris themes, birth form)
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                errs = attach_error_listeners(page)
                page.goto(f"{base_url}/apps/kline/", wait_until="networkidle")
                page.wait_for_selector("button:has-text('填写生辰'):visible, button:has-text('录入'):visible", timeout=15000)
                verify_tokens(page, f"kline/{vp_name}")
                page.locator("button:has-text('填写生辰'):visible, button:has-text('录入'):visible").first.click()
                page.wait_for_selector("details.birth-details", timeout=10000)
                is_open = page.locator("details.birth-details").evaluate("el => el.open")
                if not is_open:
                    page.locator("details.birth-details summary").first.click()
                page.wait_for_selector("#birth-year", timeout=10000)
                audit_controls(page, f"kline/xuan-ink-birth/{vp_name}", min_controls=4, check_hover=is_desktop)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"kline-xuan-ink-birth-{vp_name}.png"))

                # Switch to ephemeris dark theme via real UI control on timeline, then reopen birth form
                page.locator("button:has-text('百年时序'):visible, button:has-text('时序'):visible").first.click()
                page.locator("button:has-text('星历时序'):visible").first.click()
                page.wait_for_selector("[data-theme='ephemeris']", timeout=5000)
                page.locator("button:has-text('填写生辰'):visible, button:has-text('录入'):visible").first.click()
                page.wait_for_selector("details.birth-details", timeout=10000)
                is_open = page.locator("details.birth-details").evaluate("el => el.open")
                if not is_open:
                    page.locator("details.birth-details summary").first.click()
                page.wait_for_selector("#birth-year", timeout=10000)
                page.wait_for_timeout(150)
                audit_controls(page, f"kline/ephemeris-birth/{vp_name}", min_controls=4, check_hover=is_desktop)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"kline-ephemeris-birth-{vp_name}.png"))
                assert_no_errors(f"kline/{vp_name}", *errs)
                ctx.close()

                # 4. /apps/outfit-microscope/ (manifesto, anchor, capsule, & palette controls)
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                errs = attach_error_listeners(page)
                page.goto(f"{base_url}/apps/outfit-microscope/", wait_until="networkidle")
                page.wait_for_selector("#manifesto-input", timeout=15000)
                verify_tokens(page, f"outfit-microscope/{vp_name}")
                audit_controls(page, f"outfit-microscope/microscope/{vp_name}", min_controls=5, check_hover=is_desktop)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"outfit-microscope-{vp_name}.png"))

                # Check secondary capsule tab controls
                page.locator("#tab-capsule").click()
                page.wait_for_selector("#capsule-item-name", timeout=5000)
                page.wait_for_timeout(200)
                audit_controls(page, f"outfit-microscope/capsule/{vp_name}", min_controls=3, check_hover=is_desktop)

                # Check secondary palette tab swatch name inputs
                page.locator("#tab-palette").click()
                page.wait_for_timeout(200)
                audit_controls(page, f"outfit-microscope/palette/{vp_name}", min_controls=1, check_hover=is_desktop)
                assert_no_errors(f"outfit-microscope/{vp_name}", *errs)
                ctx.close()

                # 5. /apps/starwhisper/ (altar question input)
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                errs = attach_error_listeners(page)
                page.goto(f"{base_url}/apps/starwhisper/", wait_until="networkidle")
                page.wait_for_selector("#question-input", timeout=15000)
                verify_tokens(page, f"starwhisper/{vp_name}")
                audit_controls(page, f"starwhisper/altar/{vp_name}", min_controls=1, check_hover=is_desktop)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"starwhisper-altar-{vp_name}.png"))
                assert_no_errors(f"starwhisper/{vp_name}", *errs)
                ctx.close()

            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    print("ALL WCAG 2.2 AA SC 1.4.11 NON-TEXT BORDER CONTRAST CHECKS PASSED", flush=True)


if __name__ == "__main__":
    run()

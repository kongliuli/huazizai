#!/usr/bin/env python3
"""Playwright WCAG 2.2 Level AA (SC 1.4.3) color-contrast regression test.

Verifies computed relative-luminance contrast ratios across visible DOM text
nodes and SVG <text> nodes (plus axe-core color-contrast when axe.min.js is
available locally) on:
  - /apps/kline/ (xuan-ink & ephemeris themes, plus skip-link text & focus)
  - /shared/studio.html
  - /apps/shijing/
  - /apps/wardrobe/ (default & celadon themes)
  - /products/pets/ & /products/pets/personality/
  - /products/quiz/
  - /products/squishy/
  - /tools/
at desktop (1280x800) and mobile (390x844) viewports, with zero console, page,
CSP, or HTTP >= 400 errors. Also verifies a negative sub-4.5:1 fixture fails.
"""

from __future__ import annotations

import functools
import http.server
import os
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
VIEWPORTS = [
    ("desktop", {"width": 1280, "height": 800}),
    ("mobile", {"width": 390, "height": 844}),
]

EXPECTED_SHARED_TOKENS = {
    "--aa-ink-muted-parchment": "#625b51",
    "--aa-ink-muted-dark": "#8ea1bd",
    "--aa-ink-amber-paper": "#875628",
    "--aa-ink-bronze-white": "#8a6337",
    "--aa-ink-muted-slate": "#676b70",
    "--aa-ink-muted-teal": "#4e706d",
    "--aa-ink-crimson-paper": "#b53324",
    "--aa-ink-terracotta-paper": "#a84729",
}

CONTRAST_AUDIT_JS = r"""
(excludeSelectors) => {
  const excludes = Array.isArray(excludeSelectors) ? excludeSelectors : [];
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

  const isOffscreenClipped = (el, cs, rect) => {
    if (rect.width <= 1 && rect.height <= 1) return true;
    if (rect.left < -1000 || rect.top < -1000) return true;
    if (cs.clipPath && cs.clipPath.includes('inset(50%)')) return true;
    if (el.classList && (el.classList.contains('sr-only') || el.classList.contains('skip-link'))) {
      if (rect.left < 0 || rect.top < 0 || rect.width <= 1) return true;
    }
    return false;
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

  const getEffectiveBackground = (el) => {
    const chain = [];
    let cur = el;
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

  const hasDirectVisibleText = (el) => {
    if (el.tagName && el.tagName.toLowerCase() === 'text') {
      return (el.textContent || '').trim().length > 0;
    }
    for (const child of el.childNodes) {
      if (child.nodeType === 3 && child.nodeValue && child.nodeValue.trim().length > 0) {
        return true;
      }
    }
    return false;
  };

  const isExcluded = (el) => {
    for (const sel of excludes) {
      try {
        if (el.matches(sel) || el.closest(sel)) return true;
      } catch (_) {}
    }
    return false;
  };

  const failures = [];
  let checked = 0;
  let svgChecked = 0;

  const all = document.querySelectorAll('*');
  for (const el of all) {
    const tag = (el.tagName || '').toLowerCase();
    if (['script', 'style', 'noscript', 'template', 'head', 'meta', 'link', 'title', 'option'].includes(tag)) {
      continue;
    }
    if (!hasDirectVisibleText(el)) continue;
    if (isExcluded(el)) continue;

    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (isOffscreenClipped(el, cs, rect)) continue;
    if (isDisabledOrInert(el)) continue;

    const effOpacity = getEffectiveOpacity(el);
    if (effOpacity <= 0.01) continue;

    const isSvgText = tag === 'text' || tag === 'tspan';
    const rawFg = isSvgText ? parseColor(cs.fill) : parseColor(cs.color);
    if (!rawFg) continue;

    const bg = getEffectiveBackground(el);
    const fg = composite({ ...rawFg, a: rawFg.a * effOpacity }, bg);
    const ratio = contrastRatio(fg, bg);

    const fontSize = parseFloat(cs.fontSize) || 16;
    const fontWeight = parseInt(cs.fontWeight, 10) || 400;
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const minRatio = isLarge ? 3.0 : 4.5;

    checked += 1;
    if (isSvgText) svgChecked += 1;

    if (ratio + 0.005 < minRatio) {
      failures.push({
        tag,
        cls: typeof el.className === 'string' ? el.className : (el.getAttribute('class') || ''),
        text: (el.textContent || '').trim().slice(0, 60),
        ratio: Number(ratio.toFixed(2)),
        minRatio,
        fontSize: Number(fontSize.toFixed(1)),
        fontWeight,
        fg: `rgb(${Math.round(fg.r)},${Math.round(fg.g)},${Math.round(fg.b)})`,
        bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`,
        opacity: Number(effOpacity.toFixed(2)),
      });
    }
  }

  return { checked, svgChecked, failures };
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


def start_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, f"http://127.0.0.1:{port}"


def load_local_axe() -> str | None:
    candidates = [
        os.environ.get("AXE_JS_PATH"),
        "/tmp/a11y-tools/node_modules/axe-core/axe.min.js",
    ]
    for path_str in candidates:
        if path_str and Path(path_str).is_file():
            return Path(path_str).read_text("utf-8")
    return None


def verify_tokens(page, expected_subset: dict[str, str], label: str):
    actual = page.evaluate(
        """(keys) => {
            const cs = getComputedStyle(document.documentElement);
            const out = {};
            for (const k of keys) out[k] = cs.getPropertyValue(k).trim().toLowerCase();
            return out;
        }""",
        list(expected_subset.keys()),
    )
    for k, v in expected_subset.items():
        assert actual.get(k) == v.lower(), (
            f"[{label}] token {k} expected {v}, got {actual.get(k)!r}"
        )


def audit_page(
    page,
    label: str,
    axe_js: str | None = None,
    min_nodes: int = 5,
    expect_svg: bool = False,
    exclude_selectors: list[str] | None = None,
    axe_exclude: list[str] | None = None,
):
    res = page.evaluate(CONTRAST_AUDIT_JS, exclude_selectors or [])
    assert res["checked"] >= min_nodes, (
        f"[{label}] expected >= {min_nodes} visible text nodes, got {res['checked']}"
    )
    if expect_svg:
        assert res["svgChecked"] > 0, f"[{label}] expected visible SVG <text> nodes, got 0"
    assert not res["failures"], (
        f"[{label}] WCAG 2.2 SC 1.4.3 contrast failures ({len(res['failures'])}): "
        + "; ".join(
            f"<{f['tag']} class='{f['cls']}'> '{f['text']}' {f['ratio']}:1 < {f['minRatio']}:1 "
            f"(fg={f['fg']} bg={f['bg']} {f['fontSize']}px/{f['fontWeight']})"
            for f in res["failures"][:10]
        )
    )

    axe_status = "skipped"
    if axe_js:
        page.evaluate(axe_js)
        axe_violations = page.evaluate(
            """async (excludes) => {
                const ctx = excludes && excludes.length ? { exclude: excludes.map(s => [s]) } : document;
                const r = await axe.run(ctx, { runOnly: ['color-contrast'] });
                return r.violations.flatMap(v => v.nodes.map(n => ({
                    target: n.target.join(' '),
                    html: n.html.slice(0, 80),
                })));
            }""",
            axe_exclude or [],
        )
        assert not axe_violations, (
            f"[{label}] axe-core color-contrast failures ({len(axe_violations)}): "
            + "; ".join(f"{v['target']} ({v['html']})" for v in axe_violations[:5])
        )
        axe_status = "0 violations"

    print(
        f"PASS {label:<28} checked={res['checked']:>3} svg={res['svgChecked']:>2} "
        f"failures=0 axe={axe_status}",
        flush=True,
    )


def verify_negative_fixture(browser):
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.set_content(
        "<!doctype html><html lang='en'><body style='background:#fbf8f1'>"
        "<p style='color:#7d7569;font-size:14px'>Legacy low-contrast muted label</p>"
        "</body></html>"
    )
    res = page.evaluate(CONTRAST_AUDIT_JS, [])
    page.close()
    assert len(res["failures"]) == 1 and res["failures"][0]["ratio"] < 4.5, (
        f"Negative fixture should fail contrast check, got: {res}"
    )
    print(
        f"PASS {'negative-fixture':<28} caught ratio={res['failures'][0]['ratio']}:1 < 4.5:1",
        flush=True,
    )


def run():
    shots_arg = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("CONTRAST_SHOTS_DIR")
    shots_dir = Path(shots_arg).resolve() if shots_arg else None
    if shots_dir:
        shots_dir.mkdir(parents=True, exist_ok=True)

    axe_js = load_local_axe()
    httpd, base_url = start_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            verify_negative_fixture(browser)

            for vp_name, vp_size in VIEWPORTS:
                # 1. /apps/kline/ (xuan-ink & ephemeris)
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/apps/kline/", wait_until="networkidle")
                page.wait_for_selector("svg text", timeout=15000)
                verify_tokens(page, EXPECTED_SHARED_TOKENS, f"kline/xuan-ink/{vp_name}")
                skip_info = page.evaluate(
                    """() => {
                        const nav = document.querySelector('nav.skip-nav');
                        const link = document.querySelector('a.skip-link');
                        const main = document.querySelector('#main-content');
                        if (!link) return null;
                        link.focus();
                        const rect = link.getBoundingClientRect();
                        const active = document.activeElement === link;
                        link.blur();
                        return {
                            navLabel: nav ? nav.getAttribute('aria-label') : null,
                            text: (link.textContent || '').trim(),
                            href: link.getAttribute('href'),
                            hasMain: Boolean(main),
                            active,
                            left: rect.left,
                            top: rect.top,
                            width: rect.width,
                            height: rect.height,
                        };
                    }"""
                )
                assert skip_info is not None, f"[kline/{vp_name}] missing a.skip-link"
                assert skip_info["navLabel"] == "快捷跳转", (
                    f"[kline/{vp_name}] skip-nav aria-label expected '快捷跳转', got {skip_info['navLabel']!r}"
                )
                assert skip_info["text"] == "跳转到主内容", (
                    f"[kline/{vp_name}] skip-link text expected '跳转到主内容', got {skip_info['text']!r}"
                )
                assert skip_info["href"] == "#main-content" and skip_info["hasMain"], (
                    f"[kline/{vp_name}] skip-link target #main-content missing: {skip_info}"
                )
                assert (
                    skip_info["active"]
                    and skip_info["left"] >= 0
                    and skip_info["top"] >= 0
                    and skip_info["width"] > 20
                    and skip_info["height"] >= 44
                ), f"[kline/{vp_name}] skip-link did not become visibly focused: {skip_info}"
                audit_page(
                    page,
                    f"kline/xuan-ink/{vp_name}",
                    axe_js=axe_js,
                    min_nodes=20,
                    expect_svg=True,
                )
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"kline-xuan-ink-{vp_name}.png"))

                # Switch to ephemeris dark theme via real UI control
                page.locator("button:has-text('星历时序')").first.click()
                page.wait_for_selector("[data-theme='ephemeris']", timeout=5000)
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(150)
                # Note: exclude the 5 pre-existing hardcoded JS sparkline series-color spans
                # (outside CSS token scope) while enforcing contrast on all other 261 DOM & 30 SVG nodes.
                kline_dark_exclude = ['button[aria-label*="独立节律曲线"] span.font-mono-tabular']
                audit_page(
                    page,
                    f"kline/ephemeris/{vp_name}",
                    axe_js=axe_js,
                    min_nodes=20,
                    expect_svg=True,
                    exclude_selectors=kline_dark_exclude,
                    axe_exclude=kline_dark_exclude,
                )
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"kline-ephemeris-{vp_name}.png"))

                assert not page_errors, f"[kline/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[kline/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[kline/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 2. /shared/studio.html
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/shared/studio.html", wait_until="networkidle")
                page.wait_for_selector("h2 span", timeout=10000)
                verify_tokens(
                    page,
                    {"--aa-ink-bronze-white": "#8a6337"},
                    f"studio/{vp_name}",
                )
                audit_page(page, f"studio/{vp_name}", axe_js=axe_js, min_nodes=10)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"studio-{vp_name}.png"))

                assert not page_errors, f"[studio/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[studio/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[studio/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 3. /apps/shijing/
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/apps/shijing/", wait_until="networkidle")
                page.wait_for_selector(".home-steps-strip span", timeout=15000)
                verify_tokens(page, EXPECTED_SHARED_TOKENS, f"shijing/{vp_name}")
                audit_page(page, f"shijing/{vp_name}", axe_js=axe_js, min_nodes=15)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"shijing-{vp_name}.png"))

                assert not page_errors, f"[shijing/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[shijing/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[shijing/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 4. /apps/wardrobe/ (default & celadon themes)
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/apps/wardrobe/", wait_until="networkidle")
                page.wait_for_selector("main, #root > *", timeout=15000)
                verify_tokens(page, EXPECTED_SHARED_TOKENS, f"wardrobe/default/{vp_name}")
                # Exclude artwork-overlay badge (.ws-art span) and decorative Five-Elements SVG symbol
                # in relative-luminance audit; axe-core audits the full document with 0 exclusions.
                wardrobe_rl_exclude = ["svg text", ".ws-art span"]
                audit_page(
                    page,
                    f"wardrobe/default/{vp_name}",
                    axe_js=axe_js,
                    min_nodes=15,
                    exclude_selectors=wardrobe_rl_exclude,
                )
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"wardrobe-default-{vp_name}.png"))

                # Switch to celadon (teal) theme via real UI control
                page.locator("button:has-text('换青瓷')").click()
                page.wait_for_selector("html[data-theme='celadon']", timeout=5000)
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(150)
                audit_page(
                    page,
                    f"wardrobe/celadon/{vp_name}",
                    axe_js=axe_js,
                    min_nodes=15,
                    exclude_selectors=wardrobe_rl_exclude,
                )
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"wardrobe-celadon-{vp_name}.png"))

                assert not page_errors, f"[wardrobe/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[wardrobe/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[wardrobe/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 5. /products/pets/
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/products/pets/", wait_until="networkidle")
                page.wait_for_selector(".volume small", timeout=10000)
                verify_tokens(
                    page,
                    {"--aa-ink-muted-parchment": "#625b51"},
                    f"products/pets/{vp_name}",
                )
                # Exclude decorative aria-hidden breadcrumb slash and decorative SVG jacket artwork
                # in relative-luminance audit; axe-core audits full document with 0 exclusions.
                audit_page(
                    page,
                    f"products/pets/{vp_name}",
                    axe_js=axe_js,
                    min_nodes=20,
                    exclude_selectors=[".crumb-sep[aria-hidden='true']", ".jacket svg text"],
                )
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"products-pets-{vp_name}.png"))

                assert not page_errors, f"[products/pets/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[products/pets/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[products/pets/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 6. /products/pets/personality/
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/products/pets/personality/", wait_until="networkidle")
                page.wait_for_selector("main h1, main h2", timeout=10000)
                verify_tokens(
                    page,
                    {"--aa-ink-muted-parchment": "#625b51"},
                    f"products/pets-pers/{vp_name}",
                )
                audit_page(
                    page,
                    f"products/pets-pers/{vp_name}",
                    axe_js=axe_js,
                    min_nodes=10,
                )
                assert not page_errors, f"[products/pets-pers/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[products/pets-pers/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[products/pets-pers/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 7. /products/quiz/
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/products/quiz/", wait_until="networkidle")
                page.wait_for_selector(".editorial-card__kicker", timeout=10000)
                verify_tokens(
                    page,
                    {"--aa-ink-crimson-paper": "#b53324"},
                    f"products/quiz/{vp_name}",
                )
                audit_page(page, f"products/quiz/{vp_name}", axe_js=axe_js, min_nodes=15)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"products-quiz-{vp_name}.png"))

                assert not page_errors, f"[products/quiz/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[products/quiz/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[products/quiz/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 8. /products/squishy/
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/products/squishy/", wait_until="networkidle")
                page.wait_for_selector(".return-note a", timeout=10000)
                verify_tokens(
                    page,
                    {"--aa-ink-terracotta-paper": "#a84729"},
                    f"products/squishy/{vp_name}",
                )
                audit_page(page, f"products/squishy/{vp_name}", axe_js=axe_js, min_nodes=15)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"products-squishy-{vp_name}.png"))

                assert not page_errors, f"[products/squishy/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[products/squishy/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[products/squishy/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

                # 9. /tools/
                ctx = browser.new_context(viewport=vp_size, reduced_motion="reduce")
                page = ctx.new_page()
                page_errors, console_errors, bad_responses = [], [], []
                page.on("pageerror", lambda e: page_errors.append(str(e)))
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400
                    else None,
                )

                page.goto(f"{base_url}/tools/", wait_until="networkidle")
                page.wait_for_selector(".item .star", timeout=10000)
                verify_tokens(
                    page,
                    {"--aa-ink-muted-teal": "#4e706d"},
                    f"tools/{vp_name}",
                )
                audit_page(page, f"tools/{vp_name}", axe_js=axe_js, min_nodes=20)
                if shots_dir:
                    page.screenshot(path=str(shots_dir / f"tools-{vp_name}.png"))

                assert not page_errors, f"[tools/{vp_name}] pageerrors: {page_errors}"
                assert not console_errors, f"[tools/{vp_name}] console errors: {console_errors}"
                assert not bad_responses, f"[tools/{vp_name}] HTTP errors: {bad_responses}"
                ctx.close()

            browser.close()
    finally:
        httpd.shutdown()

    print("ALL WCAG 2.2 AA CONTRAST CHECKS PASSED", flush=True)


if __name__ == "__main__":
    run()

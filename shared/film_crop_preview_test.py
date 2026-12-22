from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys
from playwright.sync_api import sync_playwright
from PIL import Image


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify_viewport(browser, base, name, width, height, shot_dir=None):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, accept_downloads=True)
    page = ctx.new_page()
    page.set_default_timeout(8500)

    console_errors = []
    page_errors = []
    not_found = []
    page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: page_errors.append(str(e)))
    page.on('response', lambda r: not_found.append(r.url) if r.status == 404 else None)

    page.goto(base + '/apps/film/')
    page.wait_for_selector('#contact-sheet button')

    # Open crop dialog on slot 0
    page.locator('#contact-sheet button').first.click()
    page.wait_for_selector('#edit[open]')

    # 1. Measure 40 zoom input events + 40 pointermove events + 20 clamped no-op pointermove events
    metrics = page.evaluate("""async () => {
        const cut = document.getElementById('crop');
        const zoom = document.getElementById('zoom');
        const proto = HTMLCanvasElement.prototype;
        const wDesc = Object.getOwnPropertyDescriptor(proto, 'width');
        const hDesc = Object.getOwnPropertyDescriptor(proto, 'height');
        let widthSets = 0, heightSets = 0, redundantSets = 0;
        Object.defineProperty(cut, 'width', {
            get() { return wDesc.get.call(this); },
            set(v) {
                widthSets++;
                if (wDesc.get.call(this) === v) redundantSets++;
                wDesc.set.call(this, v);
            },
            configurable: true
        });
        Object.defineProperty(cut, 'height', {
            get() { return hDesc.get.call(this); },
            set(v) {
                heightSets++;
                if (hDesc.get.call(this) === v) redundantSets++;
                hDesc.set.call(this, v);
            },
            configurable: true
        });

        const c = cut.getContext('2d');
        let drawImageCalls = 0, clearRectCalls = 0;
        const origDrawImage = c.drawImage.bind(c);
        const origClearRect = c.clearRect.bind(c);
        c.drawImage = (...args) => { drawImageCalls++; return origDrawImage(...args); };
        c.clearRect = (...args) => { clearRectCalls++; return origClearRect(...args); };

        // 40 zoom input events in a single tick
        for (let i = 1; i <= 40; i++) {
            zoom.value = (1 + i * 0.05).toFixed(2);
            zoom.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const immediateZoomVal = document.getElementById('zoom-val').textContent;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const afterZoom = { widthSets, heightSets, redundantSets, drawImageCalls, clearRectCalls, immediateZoomVal };
        zoom.dispatchEvent(new Event('change', { bubbles: true }));

        // 40 pointermove events in a single tick
        widthSets = heightSets = redundantSets = drawImageCalls = clearRectCalls = 0;
        const rect = cut.getBoundingClientRect();
        cut.setPointerCapture = () => {};
        cut.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: rect.left + 100, clientY: rect.top + 100, bubbles: true }));
        for (let i = 1; i <= 40; i++) {
            cut.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: rect.left + 100 + i * 2, clientY: rect.top + 100 + i, bubbles: true }));
        }
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const afterDrag = { widthSets, heightSets, redundantSets, drawImageCalls, clearRectCalls };
        cut.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: rect.left + 180, clientY: rect.top + 140, bubbles: true }));

        // Clamp to edge first, then send 20 no-op pointermove events further past the edge
        cut.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2, clientX: rect.left + 100, clientY: rect.top + 100, bubbles: true }));
        cut.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientX: rect.left + 5000, clientY: rect.top + 5000, bubbles: true }));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        widthSets = heightSets = redundantSets = drawImageCalls = clearRectCalls = 0;
        for (let i = 1; i <= 20; i++) {
            cut.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientX: rect.left + 5000 + i * 10, clientY: rect.top + 5000 + i * 10, bubbles: true }));
        }
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const afterNoopDrag = { widthSets, heightSets, redundantSets, drawImageCalls, clearRectCalls };
        cut.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, clientX: rect.left + 5200, clientY: rect.top + 5200, bubbles: true }));

        return { afterZoom, afterDrag, afterNoopDrag, size: [cut.width, cut.height] };
    }""")

    assert metrics['afterZoom']['widthSets'] == 0, metrics
    assert metrics['afterZoom']['heightSets'] == 0, metrics
    assert metrics['afterZoom']['redundantSets'] == 0, metrics
    assert metrics['afterZoom']['drawImageCalls'] == 1, metrics
    assert metrics['afterZoom']['clearRectCalls'] == 1, metrics
    assert metrics['afterZoom']['immediateZoomVal'] == '3.00×', metrics

    assert metrics['afterDrag']['widthSets'] == 0, metrics
    assert metrics['afterDrag']['heightSets'] == 0, metrics
    assert metrics['afterDrag']['redundantSets'] == 0, metrics
    assert metrics['afterDrag']['drawImageCalls'] == 1, metrics
    assert metrics['afterDrag']['clearRectCalls'] == 1, metrics

    assert metrics['afterNoopDrag']['widthSets'] == 0, metrics
    assert metrics['afterNoopDrag']['heightSets'] == 0, metrics
    assert metrics['afterNoopDrag']['redundantSets'] == 0, metrics
    assert metrics['afterNoopDrag']['drawImageCalls'] == 0, metrics

    if shot_dir:
        page.screenshot(path=str(Path(shot_dir) / f'film-crop-{name}.png'))

    # 2. Functional flows: undo/redo, reset, cancel with pending rAF
    page.click('#crop-undo')
    page.click('#crop-undo')
    page.click('#crop-undo')
    assert page.input_value('#zoom') == '1'
    page.click('#crop-redo')
    assert page.input_value('#zoom') == '3'
    page.click('#reset-crop')
    assert page.input_value('#zoom') == '1'
    assert page.is_disabled('#reset-crop')

    # Pending rAF cancelled cleanly on dialog close
    page.evaluate("""() => {
        const zoom = document.getElementById('zoom');
        zoom.value = '2.50';
        zoom.dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    page.click('#cancel')
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")

    # 3. Aspect-ratio resize when switching slots in layout 2 (美术馆)
    page.get_by_role('button', name='美术馆', exact=True).click()
    page.locator('#contact-sheet button').first.click()
    page.wait_for_selector('#edit[open]')
    focal_size = page.locator('#crop').evaluate('e => [e.width, e.height]')
    page.click('#next')
    side_size = page.locator('#crop').evaluate('e => [e.width, e.height]')
    assert focal_size != side_size, (focal_size, side_size)
    page.click('#crop-undo')
    restored_size = page.locator('#crop').evaluate('e => [e.width, e.height]')
    assert restored_size == focal_size, (restored_size, focal_size)
    page.click('#done')

    # 4. PNG export (1200x1600)
    page.click('#save')
    page.wait_for_selector('#result[open]')
    with page.expect_download() as dl:
        page.click('#download')
    exported = Image.open(dl.value.path())
    assert exported.size == (1200, 1600), exported.size
    page.click('#closeResult')

    assert not console_errors, f'{name} console errors: {console_errors}'
    assert not page_errors, f'{name} page errors: {page_errors}'
    assert not not_found, f'{name} 404 responses: {not_found}'

    print(f'PASS {name} ({width}x{height}): {metrics} focal={focal_size} side={side_size} export={exported.size}', flush=True)
    ctx.close()


def main():
    shot_dir = sys.argv[1] if len(sys.argv) > 1 else None
    if shot_dir:
        Path(shot_dir).mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            verify_viewport(browser, base, 'desktop', 1280, 800, shot_dir)
            verify_viewport(browser, base, 'mobile', 390, 844, shot_dir)
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()

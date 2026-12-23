import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const appSource = readFileSync(new URL('./app.js', import.meta.url), 'utf8');

function createHarness() {
  const stats = {
    createImageData: [],
    putImageData: [],
    canvasDraws: new Map(),
    rafQueue: [],
    idleQueue: [],
    cancelledIdleIds: new Set(),
    nextIdleId: 1
  };

  function recordDraw(canvasKey, op) {
    stats.canvasDraws.set(canvasKey, (stats.canvasDraws.get(canvasKey) || 0) + 1);
  }

  function makeContext(canvas) {
    const key = canvas.id || canvas._label || 'anonymous';
    const ctx = {
      canvas,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      shadowColor: 'transparent',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      font: '16px sans-serif',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      createImageData(w, h) {
        stats.createImageData.push({ key, w, h });
        return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
      },
      getImageData(x, y, w, h) {
        return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
      },
      putImageData(img) {
        stats.putImageData.push({ key, w: img.width, h: img.height });
      },
      createLinearGradient() {
        return { addColorStop() {} };
      },
      createRadialGradient() {
        return { addColorStop() {} };
      },
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      scale() {},
      setTransform() {},
      clearRect() {},
      fillRect() { recordDraw(key, 'fillRect'); },
      strokeRect() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      arc() {},
      ellipse() {},
      quadraticCurveTo() {},
      bezierCurveTo() {},
      roundRect() {},
      rect() {},
      clip() {},
      fill() { recordDraw(key, 'fill'); },
      stroke() { recordDraw(key, 'stroke'); },
      drawImage() { recordDraw(key, 'drawImage'); },
      fillText() {},
      measureText(t) { return { width: String(t || '').length * 10 }; }
    };
    return ctx;
  }

  const elementsById = new Map();
  const shapeCards = [];
  const stages = [];

  function makeElement(tag, id = '', opts = {}) {
    const listeners = new Map();
    const classes = new Set(opts.classes || []);
    const attrs = new Map();
    const children = [];
    let ctx2d = null;
    const el = {
      tagName: tag.toUpperCase(),
      id,
      _label: opts.label || id || tag,
      dataset: { ...(opts.dataset || {}) },
      style: { setProperty(k, v) { this[k] = v; } },
      children,
      value: opts.value ?? '',
      checked: false,
      disabled: false,
      hidden: false,
      inert: false,
      open: false,
      tabIndex: 0,
      scrollTop: 0,
      textContent: '',
      innerHTML: '',
      width: opts.width ?? 300,
      height: opts.height ?? 150,
      parentElement: null,
      get firstChild() { return children[0] || null; },
      get lastChild() { return children[children.length - 1] || { textContent: '' }; },
      classList: {
        add(...cs) { cs.forEach(c => classes.add(c)); },
        remove(...cs) { cs.forEach(c => classes.delete(c)); },
        toggle(c, force) {
          if (force === undefined) {
            if (classes.has(c)) { classes.delete(c); return false; }
            classes.add(c); return true;
          }
          if (force) classes.add(c); else classes.delete(c);
          return !!force;
        },
        contains(c) { return classes.has(c); }
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k) ?? null; },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      removeEventListener() {},
      dispatchEvent(ev) {
        const list = listeners.get(ev.type) || [];
        for (const fn of list) fn(ev);
      },
      click() {
        if (typeof el.onclick === 'function') el.onclick({ preventDefault() {}, stopPropagation() {} });
        el.dispatchEvent({ type: 'click', detail: 1, preventDefault() {}, stopPropagation() {} });
      },
      append(...nodes) {
        for (const n of nodes) {
          if (n && typeof n === 'object') {
            n.parentElement = el;
            children.push(n);
          }
        }
      },
      prepend(...nodes) {
        for (const n of nodes.reverse()) {
          if (n && typeof n === 'object') {
            n.parentElement = el;
            children.unshift(n);
          }
        }
      },
      appendChild(n) { el.append(n); return n; },
      replaceChildren(...nodes) { children.length = 0; el.append(...nodes); },
      remove() {},
      close() { el.open = false; },
      showModal() { el.open = true; },
      getBoundingClientRect() { return { left: 0, top: 0, right: 300, bottom: 300, width: 300, height: 300, x: 0, y: 0 }; },
      animate() { return { cancel() {} }; },
      getAnimations() { return []; },
      getContext() {
        if (!ctx2d) ctx2d = makeContext(el);
        return ctx2d;
      },
      toDataURL() { return 'data:image/png;base64,AAAA'; },
      querySelector(sel) {
        if (sel === 'canvas') return children.find(c => c.tagName === 'CANVAS') || makeElement('canvas', '', { label: `${el._label}-canvas` });
        if (sel === '.close-studio') return makeElement('button', '', { label: `${el._label}-close` });
        if (sel === '.dialog-inner') return makeElement('div');
        if (sel === '.ink-focus') return makeElement('canvas', '', { label: 'ink-focus', width: 660, height: 530 });
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'button') return children.filter(c => c.tagName === 'BUTTON');
        return [];
      }
    };
    if (id) elementsById.set(id, el);
    return el;
  }

  for (let i = 0; i <= 6; i++) {
    const st = makeElement('section', `stage-${i}`, { classes: i === 0 ? ['stage', 'is-active'] : ['stage'] });
    stages.push(st);
  }
  const appRoot = makeElement('div', 'app');
  makeElement('canvas', 'basin-canvas', { width: 384, height: 384 });
  makeElement('canvas', 'ripple-canvas', { width: 100, height: 100 });
  makeElement('canvas', 'folio-sample', { width: 384, height: 384 });
  makeElement('canvas', 'tabletop', { width: 800, height: 1200 });
  makeElement('canvas', 'blank-prop', { width: 300, height: 434 });
  makeElement('canvas', 'reserved', { width: 384, height: 384 });
  makeElement('canvas', 'dip-canvas', { width: 420, height: 500 });
  makeElement('canvas', 'showcase-canvas', { width: 520, height: 520 });
  makeElement('canvas', 'poster-canvas', { width: 1080, height: 1440 });
  makeElement('div', 'basin-well').parentElement = makeElement('div');
  makeElement('div', 'reserved').parentElement = makeElement('div');

  for (const shape of ['folding', 'round']) {
    const card = makeElement('button', `card-${shape}`, { classes: ['shape-card'], dataset: { shape } });
    const canvas = makeElement('canvas', `card-${shape}-canvas`, { width: 400, height: 440 });
    card.append(canvas);
    shapeCards.push(card);
  }

  const inkStudio = makeElement('dialog', 'ink-studio');
  const lacquerFolio = makeElement('dialog', 'lacquer-folio');
  const waterBook = makeElement('dialog', 'water-book');
  makeElement('dialog', 'share-dialog');
  makeElement('dialog', 'fanbox-dialog');
  makeElement('dialog', 'workbench');
  makeElement('details', 'palette-details');

  const doc = {
    hidden: false,
    body: makeElement('body'),
    getElementById(id) {
      if (!elementsById.has(id)) makeElement('div', id);
      return elementsById.get(id);
    },
    createElement(tag) {
      return makeElement(tag);
    },
    querySelector(sel) {
      if (sel === '#ink-studio') return inkStudio;
      if (sel.startsWith('#')) return doc.getElementById(sel.slice(1));
      const methodMatch = sel.match(/^\[data-method="([^"]+)"\]$/);
      if (methodMatch) return makeElement('button', '', { dataset: { method: methodMatch[1] } });
      return makeElement('div');
    },
    querySelectorAll(sel) {
      if (sel === '.shape-card') return shapeCards;
      if (sel === '.stage') return stages;
      if (sel === '.stage:not(.is-active)') return stages.filter(s => !s.classList.contains('is-active'));
      return [];
    },
    addEventListener() {},
    createRange() { return { selectNodeContents() {} }; }
  };

  const storageData = new Map();
  const sandbox = {
    window: null,
    document: doc,
    location: { pathname: '/apps/fan/', hash: '' },
    navigator: { clipboard: null },
    localStorage: {
      getItem: k => storageData.get(k) ?? null,
      setItem: (k, v) => storageData.set(k, String(v)),
      removeItem: k => storageData.delete(k)
    },
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    performance: { now: () => 100 },
    requestAnimationFrame(fn) {
      stats.rafQueue.push(fn);
      return stats.rafQueue.length;
    },
    cancelAnimationFrame() {},
    requestIdleCallback(fn) {
      const id = stats.nextIdleId++;
      stats.idleQueue.push({ id, fn });
      return id;
    },
    cancelIdleCallback(id) {
      stats.cancelledIdleIds.add(id);
    },
    setTimeout(fn) {
      return 1;
    },
    clearTimeout() {},
    MutationObserver: class { observe() {} },
    Path2D: class { moveTo() {} lineTo() {} },
    Image: class {},
    DOMException: Error,
    Uint32Array,
    Uint8Array,
    Uint8ClampedArray,
    Float32Array,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Date,
    JSON,
    RegExp,
    Error,
    SyntaxError,
    Promise,
    parseInt,
    webOutput: {
      open(dlg) { if (dlg) dlg.open = true; },
      save() { return 'ok'; },
      copy: async () => 'ok'
    },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.getSelection = () => ({ removeAllRanges() {}, addRange() {} });

  runInNewContext(appSource, sandbox, { filename: 'apps/fan/app.js' });

  function flushIdle() {
    const pendingRafs = stats.rafQueue.splice(0);
    for (const fn of pendingRafs) {
      fn();
    }
    const pendingIdles = stats.idleQueue.splice(0);
    for (const { id, fn } of pendingIdles) {
      if (!stats.cancelledIdleIds.has(id)) fn();
    }
  }

  return { doc, stats, elementsById, flushIdle };
}

test('startup defers basinEngine buffers, removes duplicate clearWater, skips folioPreview and fan card draws', () => {
  const { doc, stats } = createHarness();

  // Zero eager createImageData or putImageData during synchronous startup
  assert.equal(stats.createImageData.length, 0, 'expected 0 createImageData calls during startup');
  assert.equal(stats.putImageData.length, 0, 'expected 0 putImageData calls during startup');

  // Zero eager fan canvas draws during synchronous startup
  assert.equal(stats.canvasDraws.get('blank-prop') || 0, 0, 'expected #blank-prop not drawn during startup');
  assert.equal(stats.canvasDraws.get('card-folding-canvas') || 0, 0, 'expected folding shape card not drawn during startup');
  assert.equal(stats.canvasDraws.get('card-round-canvas') || 0, 0, 'expected round shape card not drawn during startup');

  // basinEngine.size is still ready for rippleCanvas
  assert.equal(doc.getElementById('ripple-canvas').width, 384);
  assert.equal(doc.getElementById('ripple-canvas').height, 384);

  // Source guards: deferInit: true and no redundant top-level clearWater before loadFanBox()
  assert.match(appSource, /new LacquerBasinEngine\(basinCanvas,\s*384,\s*\{\s*deferInit:\s*true\s*\}\)/);
  assert.doesNotMatch(appSource, /basinEngine\.clearWater\(\);\s*\n\s*loadFanBox\(\);/);
  assert.doesNotMatch(appSource, /const\s+library\s*=\s*byId\('lacquer-folio'\)\s*,\s*folioPreview\s*=\s*new\s+LacquerBasinEngine/);
});

test('rapid click on Stage 0 synchronously initializes basinEngine and paints desk + blank-prop before idle callbacks', () => {
  const { doc, stats, flushIdle } = createHarness();

  // Rapid click before any rAF / idle callback runs
  doc.getElementById('stage-0').click();

  // Basin engine allocated once and rendered
  const basinAlloc = stats.createImageData.filter(x => x.key === 'basin-canvas');
  assert.equal(basinAlloc.length, 1, 'basinEngine should allocate exactly once on Stage 0 click');
  assert.deepEqual({ w: basinAlloc[0].w, h: basinAlloc[0].h }, { w: 384, h: 384 });
  assert.ok(stats.putImageData.some(x => x.key === 'basin-canvas'), 'basinCanvas should be rendered on Stage 1 entry');

  // Desk and #blank-prop painted synchronously on goToStep(1)
  assert.ok((stats.canvasDraws.get('tabletop') || 0) > 0, '#tabletop should be painted synchronously on Stage 1');
  assert.ok((stats.canvasDraws.get('blank-prop') || 0) > 0, '#blank-prop should be drawn synchronously on Stage 1');

  // Folio preview and Stage 2 shape cards remain deferred
  assert.equal(stats.createImageData.filter(x => x.key === 'folio-sample').length, 0, 'folioPreview should still be unallocated');
  assert.equal(stats.canvasDraws.get('card-folding-canvas') || 0, 0, 'folding card should still be deferred');
  assert.equal(stats.canvasDraws.get('card-round-canvas') || 0, 0, 'round card should still be deferred');

  const blankDrawsAfterClick = stats.canvasDraws.get('blank-prop');
  const basinAllocsAfterClick = basinAlloc.length;

  // Flushing idle callbacks should draw shape cards but NOT re-initialize basin or re-draw blank-prop
  flushIdle();
  assert.equal(stats.createImageData.filter(x => x.key === 'basin-canvas').length, basinAllocsAfterClick);
  assert.equal(stats.canvasDraws.get('blank-prop'), blankDrawsAfterClick);
  assert.ok((stats.canvasDraws.get('card-folding-canvas') || 0) > 0, 'folding card should draw on idle');
  assert.ok((stats.canvasDraws.get('card-round-canvas') || 0) > 0, 'round card should draw on idle');
});

test('folioPreview is constructed lazily on first folio open and reused across renders and acceptFolio', () => {
  const { doc, stats } = createHarness();

  assert.equal(stats.createImageData.filter(x => x.key === 'folio-sample').length, 0);

  // Open folio directly before idle callbacks
  doc.getElementById('open-folio').click();
  assert.equal(stats.createImageData.filter(x => x.key === 'folio-sample').length, 1, 'folioPreview constructed on first open');
  assert.ok(stats.putImageData.some(x => x.key === 'folio-sample'), 'folioPreview rendered on first open');

  // Switch variation -> reuses folioPreview without reallocating
  doc.getElementById('next-view').click();
  assert.equal(stats.createImageData.filter(x => x.key === 'folio-sample').length, 1, 'folioPreview should be reused');

  // Accept folio and jump straight to Stage 2 -> initializes basinEngine and draws shape cards synchronously
  doc.getElementById('folio-apply').click();
  assert.equal(stats.createImageData.filter(x => x.key === 'basin-canvas').length, 1, 'acceptFolio should initialize basinEngine');
  assert.ok((stats.canvasDraws.get('card-folding-canvas') || 0) > 0, 'goToStep(2) should synchronously draw folding card');
  assert.ok((stats.canvasDraws.get('card-round-canvas') || 0) > 0, 'goToStep(2) should synchronously draw round card');
});

test('rapid openRecipes before idle callbacks initializes basinEngine without throwing', () => {
  const { doc, stats } = createHarness();

  assert.doesNotThrow(() => {
    doc.getElementById('water-open').click();
  });
  assert.equal(stats.createImageData.filter(x => x.key === 'basin-canvas').length, 1, 'openRecipes should initialize basinEngine');
});

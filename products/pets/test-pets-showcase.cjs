// Run with: node products/pets/test-pets-showcase.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const crypto = require('node:crypto')

const dir = __dirname

function makeEl(tag = 'div') {
  const attrs = new Map()
  const children = []
  const el = {
    tagName: tag.toUpperCase(),
    id: '',
    className: '',
    textContent: '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    width: 540,
    height: 720,
    dataset: {},
    children,
    parentNode: null,
    setAttribute(k, v) {
      attrs.set(k, String(v))
      if (k === 'id') this.id = String(v)
    },
    getAttribute(k) {
      return attrs.has(k) ? attrs.get(k) : null
    },
    hasAttribute(k) {
      return attrs.has(k)
    },
    appendChild(child) {
      child.parentNode = this
      children.push(child)
      return child
    },
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'string') this.textContent += n
        else if (n) this.appendChild(n)
      }
    },
    prepend(child) {
      child.parentNode = this
      children.unshift(child)
      return child
    },
    after(child) {
      if (this.parentNode) {
        child.parentNode = this.parentNode
        const idx = this.parentNode.children.indexOf(this)
        this.parentNode.children.splice(idx + 1, 0, child)
      }
    },
    remove() {
      if (this.parentNode) {
        const idx = this.parentNode.children.indexOf(this)
        if (idx >= 0) this.parentNode.children.splice(idx, 1)
        this.parentNode = null
      }
    },
    matches(sel) {
      if (sel === 'canvas[data-theme]') return this.tagName === 'CANVAS' && !!this.dataset.theme
      return false
    },
    querySelector(sel) {
      return findAll(this, sel)[0] || null
    },
    querySelectorAll(sel) {
      return findAll(this, sel)
    },
    focus() {},
  }
  return el
}

function matchesSel(el, sel) {
  if (!el || typeof el !== 'object') return false
  if (sel.startsWith('#')) return el.id === sel.slice(1)
  if (sel.startsWith('.')) return (el.className || '').split(/\s+/).includes(sel.slice(1))
  if (sel === '[role="status"]') return el.getAttribute('role') === 'status'
  return el.tagName === sel.toUpperCase()
}

function findAll(root, sel, out = []) {
  for (const ch of root.children || []) {
    if (matchesSel(ch, sel)) out.push(ch)
    findAll(ch, sel, out)
  }
  return out
}

// 1. Test theme-art.js source image caching + bounded 128-entry LRU cover bitmap cache
{
  const src = fs.readFileSync(path.join(dir, 'theme-art.js'), 'utf8')
  let imageAllocations = 0
  let paintCount = 0
  let drawImageCalls = 0
  const createdCanvases = []

  class MockImage {
    constructor() {
      imageAllocations++
      this.naturalWidth = 100
      this.naturalHeight = 100
      this.width = 100
      this.height = 100
      this.complete = false
    }
    set src(val) {
      this._src = val
      this.complete = true
      if (this.onload) this.onload()
    }
    get src() {
      return this._src
    }
  }

  function makeCanvas(theme, scene, title, sub, w = 540, h = 720, isTarget = true) {
    const c = makeEl('canvas')
    c.width = w
    c.height = h
    c.dataset = { theme, scene: String(scene), title, sub }
    c.getContext = () => ({
      canvas: c,
      save() {}, restore() {}, scale() {}, translate() {}, rotate() {},
      beginPath() {}, arc() {}, ellipse() {}, moveTo() {}, lineTo() {},
      fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, clip() {},
      fillText() {}, clearRect() {},
      drawImage() { if (isTarget) drawImageCalls++ },
    })
    return c
  }

  const canvases = [
    makeCanvas('space', 0, '星际远航', '月背'),
    makeCanvas('space', 0, '星际远航', '月背'),
    makeCanvas('space', 0, '另一个标题', '月背'),
  ]

  const ctx = vm.createContext({
    window: { petArt: { moon: 'data:image/png;base64,AAAA' } },
    petThemes: [{ id: 'space', tag: '幻想', name: '星际远航', mark: 'ORBIT', skin: 'space', art: 'moon', routes: [{ place: '月背' }, { place: '星云' }, { place: '深海' }] }],
    portrait: () => '<svg></svg>',
    Image: MockImage,
    Path2D: class { constructor(d) { this.d = d } },
    document: {
      querySelectorAll: () => canvases,
      createElement: (tag) => {
        const c = makeCanvas('', 0, '', '', 540, 720, false)
        c.tagName = tag.toUpperCase()
        createdCanvases.push(c)
        return c
      },
    },
    Map, Set, Array, Object, Number, String, Math, encodeURIComponent, console,
  })
  vm.runInContext(src, ctx)
  const origPaintTheme = ctx.paintTheme
  ctx.paintTheme = function (...args) {
    paintCount++
    return origPaintTheme.apply(this, args)
  }

  ctx.fillCovers()
  assert.equal(imageAllocations, 1, 'same asset key should only construct 1 Image()')
  assert.equal(paintCount, 2, '2 distinct cover keys should invoke paintTheme twice (3rd hits cache)')
  assert.equal(drawImageCalls, 3, 'all 3 target canvases should be blitted via drawImage')

  // Second fillCovers() pass should hit cache for all 3 canvases with 0 new paints or Image loads
  ctx.fillCovers()
  assert.equal(imageAllocations, 1, 'repeat fillCovers must not allocate new Image()')
  assert.equal(paintCount, 2, 'repeat fillCovers must not re-run paintTheme()')

  // Verify LRU eviction cap (128 entries)
  for (let i = 0; i < 140; i++) {
    const c = makeCanvas('space', 0, 'T' + i, 'S' + i)
    ctx.fillCovers(c)
  }
  assert.equal(vm.runInContext('coverBitmapCache.size', ctx), 128, 'coverBitmapCache must be bounded to 128 entries')
}

// 2. Test c.js 72-card 身份收藏册 in-place filtering (0 paintTheme calls, 0 canvas reallocations)
{
  const eastSrc = fs.readFileSync(path.join(dir, 'themes-east.js'), 'utf8')
  const lifeSrc = fs.readFileSync(path.join(dir, 'themes-life.js'), 'utf8')
  const dreamSrc = fs.readFileSync(path.join(dir, 'themes-dream.js'), 'utf8')
  const cSrc = fs.readFileSync(path.join(dir, 'c.js'), 'utf8')

  const head = makeEl('head')
  const body = makeEl('body')
  const main = makeEl('main')
  const header = makeEl('header')
  main.appendChild(header)
  body.appendChild(main)

  // Seed all 12 themes with all 6 collected roles (72 total)
  const allThemeIds = ['space', 'wuxia', 'court', 'wilds', 'canal', 'bakery', 'railtrip', 'campus', 'garageband', 'spell', 'clue', 'clockwork']
  const storeMap = new Map()
  for (const id of allThemeIds) {
    const key = id === 'space' ? 'petOrbit.v1' : 'petWorld.' + id
    storeMap.set(key, JSON.stringify({ selected: [0, 0, 0], log: [0, 1, 2, 3, 4, 5] }))
  }
  const storage = {
    getItem: k => (storeMap.has(k) ? storeMap.get(k) : null),
    setItem: (k, v) => storeMap.set(k, String(v)),
    removeItem: k => storeMap.delete(k),
  }

  let fillCalls = 0
  const roleNodes = []
  const noWorldNode = makeEl('div')
  noWorldNode.className = 'noWorld'
  const noWorldP = makeEl('p')
  noWorldNode.appendChild(noWorldP)
  const matchCountNode = makeEl('small')
  matchCountNode.className = 'matchCount'

  const coversContainer = {
    querySelectorAll(sel) {
      if (sel === '[data-role-card]') return roleNodes
      return []
    },
    querySelector(sel) {
      if (sel === '.noWorld') return noWorldNode
      return null
    },
  }

  const document = {
    head,
    body,
    createElement: tag => makeEl(tag),
    getElementById: id => findAll(head, '#' + id)[0] || findAll(body, '#' + id)[0] || null,
    querySelector(sel) {
      if (sel === '.hall .covers') return coversContainer
      if (sel === '.hall .matchCount') return matchCountNode
      if (sel === 'main > header') return header
      return null
    },
    addEventListener() {},
  }
  const windowObj = {
    document,
    petThemes: [],
    petCatalog: {},
    petViews: {},
    history: { replaceState() {}, pushState() {} },
    location: { hash: '#c' },
    addEventListener() {},
  }
  windowObj.window = windowObj

  const ctx = vm.createContext({
    window: windowObj,
    document,
    localStorage: storage,
    petThemes: windowObj.petThemes,
    history: windowObj.history,
    location: windowObj.location,
    palettes: {},
    btn: (l) => `<button>${l}</button>`,
    render() {},
    fillCovers() { fillCalls++ },
    Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
  })
  vm.runInContext(eastSrc, ctx)
  vm.runInContext(lifeSrc, ctx)
  vm.runInContext(dreamSrc, ctx)
  vm.runInContext(cSrc, ctx)

  // Switch to 身份收藏册 and build mock role card nodes with persistent canvas references
  windowObj.themeFilter('身份收藏册')
  assert.equal(windowObj.petThemes.length, 12)
  const initialCanvases = []
  for (const t of windowObj.petThemes) {
    for (let j = 5; j >= 0; j--) {
      const btn = makeEl('button')
      btn.className = 'savedRole'
      btn.dataset = { roleCard: `${t.id}:${j}` }
      const cv = makeEl('canvas')
      btn.appendChild(cv)
      roleNodes.push(btn)
      initialCanvases.push(cv)
    }
  }
  assert.equal(roleNodes.length, 72)

  // Dispatch multiple search keystrokes
  fillCalls = 0
  windowObj.filterWorlds('月')
  assert.equal(fillCalls, 0, 'filterWorlds in 身份收藏册 must not call fillCovers/paintTheme')
  const visible1 = roleNodes.filter(n => !n.hidden).length
  assert.ok(visible1 > 0 && visible1 < 72, 'query "月" should match a subset of 72 roles')
  assert.equal(matchCountNode.textContent, visible1 + ' 个身份')
  assert.equal(noWorldNode.hidden, true)

  windowObj.filterWorlds('完全不存在的称号XYZ')
  assert.equal(fillCalls, 0, 'empty match must still make 0 fillCovers calls')
  assert.equal(roleNodes.filter(n => !n.hidden).length, 0)
  assert.equal(noWorldNode.hidden, false)

  windowObj.filterWorlds('')
  assert.equal(fillCalls, 0)
  assert.equal(roleNodes.filter(n => !n.hidden).length, 72)
  assert.equal(matchCountNode.textContent, '72 个身份')
  for (let i = 0; i < 72; i++) {
    assert.strictEqual(roleNodes[i].children[0], initialCanvases[i], 'canvas node must be reused without reallocation')
  }
}

// 3. Test a.js and d.js visible role="status" warning on QuotaExceededError
{
  const aSrc = fs.readFileSync(path.join(dir, 'a.js'), 'utf8')
  const dSrc = fs.readFileSync(path.join(dir, 'd.js'), 'utf8')
  const booksSrc = fs.readFileSync(path.join(dir, 'books.js'), 'utf8')

  const head = makeEl('head')
  const body = makeEl('body')
  const main = makeEl('main')
  const header = makeEl('header')
  main.appendChild(header)
  body.appendChild(main)

  const quotaStorage = {
    getItem: () => null,
    setItem: () => {
      const e = new Error('Quota exceeded')
      e.name = 'QuotaExceededError'
      throw e
    },
    removeItem: () => {},
  }
  const document = {
    head,
    body,
    createElement: tag => makeEl(tag),
    getElementById: id => findAll(head, '#' + id)[0] || findAll(body, '#' + id)[0] || null,
    querySelector: sel => (sel === 'main > header' ? header : findAll(body, sel)[0] || null),
    addEventListener() {},
  }
  const windowObj = {
    document,
    petCatalog: {},
    petViews: {},
    addEventListener() {},
  }
  windowObj.window = windowObj

  const ctx = vm.createContext({
    window: windowObj,
    document,
    localStorage: quotaStorage,
    history: { state: null, replaceState() {} },
    location: { hash: '#a' },
    matchMedia: () => ({ matches: false }),
    scrollTo() {},
    render() {},
    Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
  })
  vm.runInContext(aSrc, ctx)
  vm.runInContext(booksSrc, ctx)
  vm.runInContext(dSrc, ctx)

  // Trigger write in a.js
  windowObj.medalDesk.mark(0)
  const aWarn = document.getElementById('pets-a-storage-warning')
  assert.ok(aWarn, 'a.js must mount #pets-a-storage-warning on QuotaExceededError')
  assert.equal(aWarn.getAttribute('role'), 'status')
  assert.equal(aWarn.getAttribute('aria-live'), 'polite')

  // Trigger write in d.js
  ctx.volume = 0
  ctx.turnBook(1, 0)
  const dWarn = document.getElementById('pets-d-storage-warning')
  assert.ok(dWarn, 'd.js must mount #pets-d-storage-warning on QuotaExceededError')
  assert.equal(dWarn.getAttribute('role'), 'status')
  assert.equal(dWarn.getAttribute('aria-live'), 'polite')
  assert.equal(ctx.page, 1, 'in-memory page state must remain intact after failed write')
}

// 4. Test album.js savePetPrint accepts Blob directly and computes SHA-256
;(async () => {
  const albumSrc = fs.readFileSync(path.join(dir, 'album.js'), 'utf8')
  const stored = []
  const fakeDb = {
    transaction: () => {
      const tx = {}
      return Object.assign(tx, {
        objectStore: () => ({
          put: entry => {
            stored.push(entry)
            queueMicrotask(() => tx.oncomplete && tx.oncomplete())
            return { result: entry.key }
          },
        }),
      })
    },
  }
  const indexedDB = {
    open: () => {
      const req = { result: fakeDb }
      queueMicrotask(() => req.onsuccess && req.onsuccess())
      return req
    },
  }
  const windowObj = {}
  const ctx = vm.createContext({
    window: windowObj,
    document: { getElementById: () => null },
    indexedDB,
    Blob,
    Uint8Array,
    Array,
    Set,
    Date,
    Promise,
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    crypto: crypto.webcrypto,
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    console,
  })
  vm.runInContext(albumSrc, ctx)

  const sampleBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4])
  const expectedHash = crypto.createHash('sha256').update(sampleBytes).digest('hex')

  // Blob input
  const blob = new Blob([sampleBytes], { type: 'image/png' })
  await windowObj.savePetPrint(blob, 'test-blob.png', 2)
  assert.equal(stored.length, 1)
  assert.equal(stored[0].key, expectedHash)
  assert.equal(stored[0].filename, 'test-blob.png')
  assert.ok(stored[0].image instanceof Blob)

  // Data URI backward compatibility
  const dataUri = 'data:image/png;base64,' + Buffer.from(sampleBytes).toString('base64')
  await windowObj.savePetPrint(dataUri, 'test-uri.png', 0)
  assert.equal(stored.length, 2)
  assert.equal(stored[1].key, expectedHash)

  // 5. Parity test: catalog.js IDs, titles, notes, art keys, and read-only progress match a.js, b.js, c.js, d.js
  {
    const catalogSrc = fs.readFileSync(path.join(dir, 'catalog.js'), 'utf8')
    const aSrc = fs.readFileSync(path.join(dir, 'a.js'), 'utf8')
    const bSrc = fs.readFileSync(path.join(dir, 'b.js'), 'utf8')
    const eastSrc = fs.readFileSync(path.join(dir, 'themes-east.js'), 'utf8')
    const lifeSrc = fs.readFileSync(path.join(dir, 'themes-life.js'), 'utf8')
    const dreamSrc = fs.readFileSync(path.join(dir, 'themes-dream.js'), 'utf8')
    const cSrc = fs.readFileSync(path.join(dir, 'c.js'), 'utf8')
    const booksSrc = fs.readFileSync(path.join(dir, 'books.js'), 'utf8')
    const dSrc = fs.readFileSync(path.join(dir, 'd.js'), 'utf8')

    // Seed valid progress + corrupt JSON keys to verify both exact parity and read-only safety
    const storeMap = new Map([
      ['pet.medals.v1', JSON.stringify([0, 1, 4, 17])],
      ['petLetterV6.0', JSON.stringify({ answers: [0, 2], playful: false, note: '' })],
      ['petLetterV6.2', '{corrupt-letter'],
      ['petOrbit.v1', JSON.stringify({ selected: [0, -1, -1], log: [0, 3] })],
      ['petWorld.wuxia', '{corrupt-world'],
      ['petBookV4.auto', JSON.stringify({ page: 3, route: 1 })],
      ['petBookV6.1.auto', 'not-json'],
    ])
    let writeAttempts = 0
    const readOnlyStorage = {
      getItem: k => (storeMap.has(k) ? storeMap.get(k) : null),
      setItem: () => { writeAttempts++ },
      removeItem: () => { writeAttempts++ },
    }

    // Load catalog.js in isolation
    const catWin = { petCatalog: {} }
    catWin.window = catWin
    const catCtx = vm.createContext({
      window: catWin,
      localStorage: readOnlyStorage,
      Map, Set, Array, Object, JSON, String, Number, Math, console,
    })
    vm.runInContext(catalogSrc, catCtx)

    // Load full route modules in a separate context against the same storage
    const head = makeEl('head')
    const body = makeEl('body')
    const main = makeEl('main')
    const header = makeEl('header')
    main.appendChild(header)
    body.appendChild(main)
    const doc = {
      head,
      body,
      createElement: tag => makeEl(tag),
      getElementById: id => findAll(head, '#' + id)[0] || findAll(body, '#' + id)[0] || null,
      querySelector: sel => (sel === 'main > header' ? header : findAll(body, sel)[0] || null),
      addEventListener() {},
    }
    const routeWin = {
      document: doc,
      petThemes: [],
      petCatalog: {},
      petViews: {},
      history: { state: null, replaceState() {}, pushState() {} },
      location: { hash: '#home' },
      addEventListener() {},
    }
    routeWin.window = routeWin
    const routeCtx = vm.createContext({
      window: routeWin,
      document: doc,
      localStorage: {
        getItem: k => (storeMap.has(k) ? storeMap.get(k) : null),
        setItem() {},
        removeItem() {},
      },
      petThemes: routeWin.petThemes,
      history: routeWin.history,
      location: routeWin.location,
      palettes: {},
      matchMedia: () => ({ matches: false }),
      scrollTo() {},
      render() {},
      fillCovers() {},
      Map, Set, Array, Object, JSON, String, Number, Date, Math, Error, console,
    })
    vm.runInContext(aSrc, routeCtx)
    vm.runInContext(bSrc, routeCtx)
    vm.runInContext(eastSrc, routeCtx)
    vm.runInContext(lifeSrc, routeCtx)
    vm.runInContext(dreamSrc, routeCtx)
    vm.runInContext(cSrc, routeCtx)
    vm.runInContext(booksSrc, routeCtx)
    vm.runInContext(dSrc, routeCtx)

    let totalEntries = 0
    for (const k of ['a', 'b', 'c', 'd']) {
      const expected = routeWin.petCatalog[k]()
      const actual = catWin.petHomeCatalog[k]()
      assert.equal(actual.length, expected.length, `catalog.${k} length must match ${k}.js`)
      totalEntries += actual.length
      for (let i = 0; i < expected.length; i++) {
        assert.equal(actual[i].id, expected[i].id, `catalog.${k}[${i}].id mismatch`)
        assert.equal(actual[i].title, expected[i].title, `catalog.${k}[${i}].title mismatch`)
        assert.equal(actual[i].note, expected[i].note, `catalog.${k}[${i}].note mismatch`)
        assert.equal(actual[i].art, expected[i].art, `catalog.${k}[${i}].art mismatch`)
        assert.equal(actual[i].progress, expected[i].progress, `catalog.${k}[${i}].progress mismatch`)
      }
    }
    assert.equal(totalEntries, 25, 'catalog must cover all 25 showcase entries')
    assert.equal(writeAttempts, 0, 'catalog.js must never mutate or overwrite localStorage keys')

    // Verify theme stub descriptors match petThemes skin, mark, tag, art, and first route place
    assert.equal(catWin.petHomeCatalog.themes.length, routeWin.petThemes.length)
    for (let i = 0; i < routeWin.petThemes.length; i++) {
      const exp = routeWin.petThemes[i]
      const act = catWin.petHomeCatalog.themes[i]
      assert.equal(act.id, exp.id)
      assert.equal(act.name, exp.name)
      assert.equal(act.tag, exp.tag)
      assert.equal(act.mark, exp.mark)
      assert.equal(act.art, exp.art)
      assert.equal(act.skin, exp.skin)
      assert.equal(act.routes[0].place, exp.routes[0].place)
    }
  }

  // 6. Entry HTML budget check & loader.js unit tests (order, caching, dedup, stylesheet wait, retry)
  {
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
    const cssLinks = [...html.matchAll(/<link\s+[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)].map(m => m[1])
    const scriptTags = [...html.matchAll(/<script\s+([^>]*)>/gi)].map(m => m[1])
    const syncScripts = scriptTags
      .filter(attrs => /\bsrc=/.test(attrs) && !/\b(?:defer|async)\b/i.test(attrs))
      .map(attrs => attrs.match(/\bsrc=["']([^"']+)["']/i)[1])
    const deferredScripts = scriptTags
      .filter(attrs => /\bsrc=/.test(attrs) && /\bdefer\b/i.test(attrs))
      .map(attrs => attrs.match(/\bsrc=["']([^"']+)["']/i)[1])

    const blockingAssets = [...cssLinks, ...syncScripts]
    assert.equal(syncScripts.length, 0, `index.html must not load synchronous external scripts, got: ${syncScripts.join(', ')}`)
    assert.ok(blockingAssets.length <= 7, `index.html must load <= 7 blocking CSS/JS assets, got ${blockingAssets.length}: ${blockingAssets.join(', ')}`)
    assert.ok(cssLinks.includes('studio.css'), 'core stylesheet studio.css must be loaded in index.html')
    const startupScripts = ['art.js', 'loader.js', 'catalog.js', 'demo.js', 'album.js', 'library.js']
    for (const script of startupScripts) {
      assert.ok(deferredScripts.includes(script), `startup script ${script} must be deferred in index.html`)
    }
    const startupAssets = [...cssLinks, ...startupScripts]
    for (const lazy of ['a.css', 'a.js', 'b.css', 'b.js', 'c.css', 'c.js', 'd.css', 'd.js', 'personality.js', 'samples.js', 'bonus.js', 'print.js', 'theme-art.js']) {
      assert.ok(!blockingAssets.includes(lazy) && !deferredScripts.includes(lazy), `lazy asset ${lazy} must not be eagerly loaded in index.html`)
    }
    const startupBytes = startupAssets.reduce((sum, file) => sum + fs.statSync(path.join(dir, file)).size, 0)
    assert.ok(startupBytes < 55 * 1024, `startup assets must total < 55 KB, got ${startupBytes} B`)
    assert.match(html, /DOMContentLoaded/, 'inline startup script must wait for DOMContentLoaded')
    assert.match(html, /document\.readyState/, 'inline startup script must guard against already-loaded readyState')

    // Test loader.js behavior
    const loaderSrc = fs.readFileSync(path.join(dir, 'loader.js'), 'utf8')
    const events = []
    let failOnce = true
    const head = makeEl('head')
    head.appendChild = function (child) {
      child.parentNode = head
      head.children.push(child)
      const asset = child.getAttribute('data-pet-asset')
      if (asset === 'b.js' && failOnce) {
        failOnce = false
        events.push('fail:' + asset)
        queueMicrotask(() => child.onerror && child.onerror())
      } else {
        events.push('load:' + asset)
        queueMicrotask(() => child.onload && child.onload())
      }
      return child
    }
    const loaderDoc = {
      head,
      createElement: tag => makeEl(tag),
      querySelectorAll: () => [],
    }
    const stubThemes = [{ id: 'space' }]
    stubThemes._isHomeStub = true
    const loaderWin = { petThemes: stubThemes }
    const loaderCtx = vm.createContext({
      window: loaderWin,
      document: loaderDoc,
      Map, Set, Promise, Error, console,
    })
    vm.runInContext(loaderSrc, loaderCtx)

    // Deduplicate concurrent bundle calls & preserve script order
    await Promise.all([loaderWin.petLoader.loadBundle('d'), loaderWin.petLoader.loadBundle('d')])
    assert.equal(loaderWin.petLoader.isLoaded('d'), true)
    assert.deepEqual(events, ['load:d.css', 'load:scenery.js', 'load:books.js', 'load:d.js'])

    // Loading 'c' clears stub window.petThemes before themes-east.js
    events.length = 0
    await loaderWin.petLoader.loadBundle('c')
    assert.equal(loaderWin.petLoader.isLoaded('c'), true)
    assert.equal(loaderWin.petThemes._isHomeStub, undefined)
    assert.deepEqual(events, ['load:c.css', 'load:theme-art.js', 'load:themes-east.js', 'load:themes-life.js', 'load:themes-dream.js', 'load:c.js'])

    // Failed bundle can be retried without reloading cached CSS
    events.length = 0
    await assert.rejects(() => loaderWin.petLoader.loadBundle('b'))
    assert.equal(loaderWin.petLoader.isLoaded('b'), false)
    await loaderWin.petLoader.loadBundle('b')
    assert.equal(loaderWin.petLoader.isLoaded('b'), true)
    assert.deepEqual(events, ['load:b.css', 'fail:b.js', 'load:b.js'])
  }

  // 7. Deterministic all-tab ordering, lazy fallback covers, observer cleanup, and lazy theme-art painting
  {
    const catalogSrc = fs.readFileSync(path.join(dir, 'catalog.js'), 'utf8')
    const librarySrc = fs.readFileSync(path.join(dir, 'library.js'), 'utf8')
    const themeArtSrc = fs.readFileSync(path.join(dir, 'theme-art.js'), 'utf8')

    // 7a. library.js ordering + lazy fallback painting + observer disconnect + deferred theme-art load
    const observerInstances = []
    class MockIntersectionObserver {
      constructor(cb, opts) {
        this.cb = cb
        this.opts = opts
        this.observed = new Set()
        this.disconnected = false
        observerInstances.push(this)
      }
      observe(el) { this.observed.add(el) }
      unobserve(el) { this.observed.delete(el) }
      disconnect() {
        this.disconnected = true
        this.observed.clear()
      }
      trigger(targets) {
        this.cb(targets.map(target => ({ target, isIntersecting: true })))
      }
    }

    const section = makeEl('section')
    let canvasNodes = []
    function buildCanvasNodes(html) {
      const matches = [...html.matchAll(/<canvas\b[^>]*data-theme="([^"]+)"[^>]*data-title="([^"]+)"[^>]*>/g)]
      return matches.map(([, theme, title]) => {
        const c = makeEl('canvas')
        c.width = 405
        c.height = 540
        c.dataset = { theme, scene: '0', title, sub: '平行世界' }
        c._fillRects = 0
        c.getContext = () => ({
          fillStyle: '',
          textAlign: '',
          font: '',
          fillRect() { c._fillRects++ },
          fillText() {},
        })
        return c
      })
    }

    let loadBundleCalls = 0
    const rafQueue = []
    const timeoutQueue = []
    const libWin = {
      petCatalog: {},
      petLoader: {
        loadBundle(name) {
          if (name === 'theme-art') loadBundleCalls++
          return Promise.resolve()
        },
      },
    }
    libWin.window = libWin

    const libDoc = {
      body: { className: 'gallery' },
      querySelector(sel) {
        return sel === 'section' ? section : null
      },
      querySelectorAll(sel) {
        if (sel === 'canvas[data-theme]') {
          canvasNodes = buildCanvasNodes(section.innerHTML)
          return canvasNodes
        }
        return []
      },
    }

    const libCtx = vm.createContext({
      window: libWin,
      document: libDoc,
      localStorage: { getItem: () => null, setItem() {} },
      location: { hash: '' },
      ids: ['a', 'b', 'c', 'd'],
      names: ['成就局', '来信', '平行世界', '故事馆'],
      styles: ['s0', 's1', 's2', 's3'],
      pick: -1,
      $: sel => libDoc.querySelector(sel),
      btn: label => `<button>${label}</button>`,
      poster: () => '<div></div>',
      portrait: () => '<svg></svg>',
      IntersectionObserver: MockIntersectionObserver,
      requestAnimationFrame: fn => rafQueue.push(fn),
      setTimeout: fn => timeoutQueue.push(fn),
      Map, Set, Array, Object, JSON, String, Number, Math, console,
    })
    vm.runInContext(catalogSrc, libCtx)
    vm.runInContext(librarySrc, libCtx)

    libCtx.renderLibrary()
    const renderedLinks = [...section.innerHTML.matchAll(/<a class="volume" href="([^"]+)">/g)].map(m => m[1])
    assert.deepEqual(renderedLinks, [
      '#a/0', '#b/0', '#c/space', '#d/0',
      '#a/1', '#b/1', '#c/wuxia', '#d/1',
      '#a/2', '#b/2', '#c/court', '#d/2',
      '#a/3', '#b/3', '#c/wilds',
      '#a/4', '#c/canal',
      '#a/5', '#c/bakery',
      '#c/railtrip', '#c/campus', '#c/garageband', '#c/spell', '#c/clue', '#c/clockwork',
    ], 'all-tab cards must preserve exact deterministic round-robin group order')

    assert.equal(canvasNodes.length, 12, 'all-tab should render 12 theme canvases')
    assert.equal(observerInstances.length, 1, 'paintFallbackCovers must register an IntersectionObserver')
    assert.equal(observerInstances[0].opts.rootMargin, '200px')
    assert.equal(observerInstances[0].observed.size, 12, 'all 12 canvases must be observed')
    assert.equal(canvasNodes.filter(c => c._fillRects > 0).length, 0, 'no canvas should be painted before intersection')
    assert.equal(loadBundleCalls, 0, 'theme-art bundle must not load before first visible canvas intersection')

    // Intersect first 2 canvases
    observerInstances[0].trigger([canvasNodes[0], canvasNodes[1]])
    assert.equal(canvasNodes.filter(c => c._fillRects > 0).length, 2, 'only intersecting canvases should be painted')
    assert.equal(observerInstances[0].observed.size, 10, 'painted canvases must be unobserved')
    assert.equal(loadBundleCalls, 0, 'theme-art load must be deferred until after requestAnimationFrame')
    assert.equal(rafQueue.length, 1, 'first visible intersection should schedule requestAnimationFrame')
    rafQueue.shift()()
    assert.equal(timeoutQueue.length, 1)
    timeoutQueue.shift()()
    assert.equal(loadBundleCalls, 1, 'theme-art bundle should load after first paint frame')

    // Re-render library (tab switch) must disconnect previous observer
    const firstObserver = observerInstances[0]
    libCtx.renderLibrary()
    assert.equal(firstObserver.disconnected, true, 'renderLibrary must disconnect previous IntersectionObserver')

    // 7b. theme-art.js lazy fillCovers + direct inline SVG without media/*.png error probes
    const artObservers = []
    class ArtIntersectionObserver {
      constructor(cb, opts) {
        this.cb = cb
        this.opts = opts
        this.observed = new Set()
        this.disconnected = false
        artObservers.push(this)
      }
      observe(el) { this.observed.add(el) }
      unobserve(el) { this.observed.delete(el) }
      disconnect() {
        this.disconnected = true
        this.observed.clear()
      }
      trigger(targets) {
        this.cb(targets.map(target => ({ target, isIntersecting: true })))
      }
    }

    const imgSrcs = []
    let onerrorAssigned = 0
    class ProbingImage {
      constructor() {
        this.naturalWidth = 360
        this.naturalHeight = 420
        this.width = 360
        this.height = 420
        this.complete = false
      }
      set onerror(fn) {
        if (fn) onerrorAssigned++
        this._onerror = fn
      }
      get onerror() { return this._onerror }
      set src(val) {
        imgSrcs.push(val)
        this._src = val
        this.complete = true
        if (this.onload) this.onload()
      }
      get src() { return this._src }
    }

    function makeArtCanvas(theme, title) {
      const c = makeEl('canvas')
      c.width = 405
      c.height = 540
      c.dataset = { theme, scene: '0', title, sub: '平行世界' }
      c._draws = 0
      c.getContext = () => ({
        canvas: c,
        save() {}, restore() {}, scale() {}, translate() {}, rotate() {},
        beginPath() {}, arc() {}, ellipse() {}, moveTo() {}, lineTo() {},
        fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, clip() {},
        fillText() {}, clearRect() {},
        drawImage() { c._draws++ },
      })
      return c
    }

    const artCanvases = [
      makeArtCanvas('space', '星际远航'),
      makeArtCanvas('wuxia', '江湖夜行'),
    ]
    const artCtx = vm.createContext({
      window: {},
      petThemes: [
        { id: 'space', tag: '幻想', name: '星际远航', mark: 'ORBIT', skin: 'space', art: 'moon', routes: [{ place: '月背' }] },
        { id: 'wuxia', tag: '东方', name: '江湖夜行', mark: 'WUXIA', skin: 'ink', art: 'moon', routes: [{ place: '听雨客栈' }] },
      ],
      portrait: () => '<svg viewBox="0 0 360 420"></svg>',
      Image: ProbingImage,
      Path2D: class { constructor(d) { this.d = d } },
      IntersectionObserver: ArtIntersectionObserver,
      document: {
        querySelectorAll: () => artCanvases,
        createElement: () => makeArtCanvas('', ''),
      },
      Map, Set, Array, Object, Number, String, Math, encodeURIComponent, console,
    })
    vm.runInContext(themeArtSrc, artCtx)

    artCtx.fillCovers()
    assert.equal(artObservers.length, 1, 'fillCovers must create an IntersectionObserver')
    assert.equal(artObservers[0].opts.rootMargin, '200px')
    assert.equal(artCanvases[0]._draws, 0, 'off-screen canvas must not paint before intersection')
    assert.equal(artCanvases[1]._draws, 0, 'off-screen canvas must not paint before intersection')
    assert.equal(imgSrcs.length, 0, 'no image should load before canvas intersects viewport')

    // Intersect only first canvas
    artObservers[0].trigger([artCanvases[0]])
    assert.equal(artCanvases[0]._draws, 1, 'intersecting canvas must be painted')
    assert.equal(artCanvases[1]._draws, 0, 'non-intersecting canvas must remain unpainted')
    assert.equal(imgSrcs.length, 1)
    assert.ok(imgSrcs[0].startsWith('data:image/svg+xml;charset=utf-8,'), 'must use inline SVG directly when !window.petArt')
    assert.equal(onerrorAssigned, 0, 'must skip wasted PNG error probe when !window.petArt')

    // Calling fillCovers() again disconnects prior observer
    const firstArtObserver = artObservers[0]
    artCtx.fillCovers()
    assert.equal(firstArtObserver.disconnected, true, 'full fillCovers() pass must disconnect prior IntersectionObserver')
  }

  console.log('All pets showcase regression tests passed (caching, 72-card hall search, storage warnings, Blob album save, catalog parity, loader & budget, deferred scripts & lazy covers)')
})().catch(err => {
  console.error(err)
  process.exit(1)
})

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
    const syncScripts = [...html.matchAll(/<script\s+([^>]*)>/gi)]
      .map(m => m[1])
      .filter(attrs => /\bsrc=/.test(attrs) && !/\b(?:defer|async)\b/i.test(attrs))
      .map(attrs => attrs.match(/\bsrc=["']([^"']+)["']/i)[1])

    const blockingAssets = [...cssLinks, ...syncScripts]
    assert.ok(blockingAssets.length <= 7, `index.html must load <= 7 blocking CSS/JS assets, got ${blockingAssets.length}: ${blockingAssets.join(', ')}`)
    for (const core of ['studio.css', 'art.js', 'loader.js', 'catalog.js', 'demo.js', 'album.js', 'library.js']) {
      assert.ok(blockingAssets.includes(core), `core asset ${core} must be loaded in index.html`)
    }
    for (const lazy of ['a.css', 'a.js', 'b.css', 'b.js', 'c.css', 'c.js', 'd.css', 'd.js', 'personality.js', 'samples.js', 'bonus.js', 'print.js', 'theme-art.js']) {
      assert.ok(!blockingAssets.includes(lazy), `lazy asset ${lazy} must not be blocking in index.html`)
    }
    const blockingBytes = blockingAssets.reduce((sum, file) => sum + fs.statSync(path.join(dir, file)).size, 0)
    assert.ok(blockingBytes < 55 * 1024, `blocking assets must total < 55 KB, got ${blockingBytes} B`)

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

  console.log('All pets showcase regression tests passed (caching, 72-card hall search, storage warnings, Blob album save, catalog parity, loader & budget)')
})().catch(err => {
  console.error(err)
  process.exit(1)
})

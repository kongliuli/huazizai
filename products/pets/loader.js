// Classic route and dialog asset loader compatible with both HTTP and file:// previews.
;(() => {
 const cssCache = new Map()
 const jsCache = new Map()
 const bundleCache = new Map()
 const loadedBundles = new Set()

 const BUNDLES = {
  'theme-art': { styles: [], scripts: ['theme-art.js'] },
  a: { styles: ['a.css'], scripts: ['a.js'] },
  b: { styles: ['b.css'], scripts: ['b.js'] },
  c: {
   styles: ['c.css'],
   scripts: ['theme-art.js', 'themes-east.js', 'themes-life.js', 'themes-dream.js', 'c.js'],
   beforeScript(src) {
    if (src === 'themes-east.js' && window.petThemes && window.petThemes._isHomeStub) {
     window.petThemes = []
    }
   }
  },
  personality: {
   deps: ['c'],
   styles: ['personality.css'],
   scripts: ['personality-data.js', 'personality-card.js', 'personality-scenes.js', 'personality.js']
  },
  d: { styles: ['d.css'], scripts: ['scenery.js', 'books.js', 'd.js'] },
  print: { styles: [], scripts: ['print.js', 'crop.js'] },
  sample: {
   styles: ['samples.css', 'sample-a.css', 'sample-b.css', 'sample-c.css'],
   scripts: ['samples.js', 'sample-a.js', 'sample-b.js', 'sample-c.js']
  },
  trial: { deps: ['print'], styles: [], scripts: ['bonus.js', 'bonus-a.js', 'bonus-b.js', 'bonus-c.js'] }
 }

 function hasExistingLink(href) {
  const links = document.querySelectorAll ? document.querySelectorAll('link[rel="stylesheet"]') : []
  for (const el of links) {
   if (el.getAttribute && el.getAttribute('href') === href) return true
  }
  return false
 }

 function hasExistingScript(src) {
  const scripts = document.querySelectorAll ? document.querySelectorAll('script[src]') : []
  for (const el of scripts) {
   if (el.getAttribute && el.getAttribute('src') === src) return true
  }
  return false
 }

 function loadStyle(href) {
  if (cssCache.has(href)) return cssCache.get(href)
  if (hasExistingLink(href)) {
   const done = Promise.resolve()
   cssCache.set(href, done)
   return done
  }
  const promise = new Promise((resolve, reject) => {
   const link = document.createElement('link')
   link.rel = 'stylesheet'
   link.href = href
   link.setAttribute('data-pet-asset', href)
   link.onload = () => resolve()
   link.onerror = () => {
    cssCache.delete(href)
    if (link.remove) link.remove()
    reject(new Error('Failed to load stylesheet: ' + href))
   }
   document.head.appendChild(link)
  })
  cssCache.set(href, promise)
  return promise
 }

 function loadScript(src) {
  if (jsCache.has(src)) return jsCache.get(src)
  if (hasExistingScript(src)) {
   const done = Promise.resolve()
   jsCache.set(src, done)
   return done
  }
  const promise = new Promise((resolve, reject) => {
   const script = document.createElement('script')
   script.src = src
   script.async = false
   script.setAttribute('data-pet-asset', src)
   script.onload = () => resolve()
   script.onerror = () => {
    jsCache.delete(src)
    if (script.remove) script.remove()
    reject(new Error('Failed to load script: ' + src))
   }
   document.head.appendChild(script)
  })
  jsCache.set(src, promise)
  return promise
 }

 function loadBundle(name) {
  if (loadedBundles.has(name)) return Promise.resolve()
  if (bundleCache.has(name)) return bundleCache.get(name)
  const spec = BUNDLES[name]
  if (!spec) return Promise.reject(new Error('Unknown pet bundle: ' + name))

  const promise = (async () => {
   if (spec.deps) {
    for (const dep of spec.deps) await loadBundle(dep)
   }
   const stylesPromise = Promise.all((spec.styles || []).map(loadStyle))
   const scriptsPromise = (async () => {
    for (const src of spec.scripts || []) {
     if (spec.beforeScript) spec.beforeScript(src)
     await loadScript(src)
    }
   })()
   await Promise.all([stylesPromise, scriptsPromise])
   loadedBundles.add(name)
  })().catch(err => {
   bundleCache.delete(name)
   throw err
  })

  bundleCache.set(name, promise)
  return promise
 }

 window.petLoader = {
  bundles: BUNDLES,
  loadStyle,
  loadScript,
  loadBundle,
  isLoaded: name => loadedBundles.has(name)
 }
})()

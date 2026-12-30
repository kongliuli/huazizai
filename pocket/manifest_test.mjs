import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';

const collectionPath = new URL('./collection.js', import.meta.url);
const root = new URL('../', import.meta.url);
const sandbox = {self: {}};
const textFile = /\.(?:html?|css|js|mjs|json|svg|webmanifest|txt)$/i;
const readCanonical = fileUrl => {
  const bytes = fs.readFileSync(fileUrl);
  return textFile.test(fileUrl.pathname)
    ? Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n'), 'utf8')
    : bytes;
};
vm.runInNewContext(fs.readFileSync(collectionPath, 'utf8'), sandbox, {filename: collectionPath.pathname});
const packs = sandbox.self.HZZ_PACKS;

assert.equal(packs.length, 20, 'Pocket must contain exactly 20 packs');
assert.ok(packs.find(pack => pack.id === 'fan')?.files.includes('return.js'), 'fan pack must include return.js');
const fanIndex = fs.readFileSync(new URL('../apps/fan/index.html', import.meta.url), 'utf8');
assert.match(fanIndex, /(?:src|\+\+).*return\.js|\['support','selection','return'\]/, 'fan must load return.js');
assert.ok(packs.find(pack => pack.id === 'outfit-microscope')?.files.includes('return.js'), 'outfit-microscope pack must include return.js');
const outfitIndex = fs.readFileSync(new URL('../apps/outfit-microscope/index.html', import.meta.url), 'utf8');
assert.match(outfitIndex, /src=.*return\.js/, 'outfit-microscope must load return.js');
assert.ok(packs.find(pack => pack.id === 'squishy')?.files.includes('return.js'), 'squishy pack must include return.js');
const squishyIndex = fs.readFileSync(new URL('../apps/squishy/index.html', import.meta.url), 'utf8');
assert.match(squishyIndex, /src=.*return\.js/, 'squishy must load return.js');

const appsDirUrl = new URL('../apps/', import.meta.url);
const appSlugs = fs.readdirSync(appsDirUrl, {withFileTypes: true})
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
  .sort();
const bundledIn = {pair: 'tongpin', quiz: 'tongpin'};

for (const slug of appSlugs) {
  const packId = bundledIn[slug] || slug;
  const pack = packs.find(item => item.id === packId);
  assert.ok(pack, `apps/${slug}: missing Pocket pack "${packId}" in pocket/collection.js`);
  assert.ok(pack.files.includes(`apps/${slug}/index.html`), `apps/${slug}: pack "${packId}" must include apps/${slug}/index.html`);
  assert.ok(pack.files.includes('return.js'), `apps/${slug}: pack "${packId}" must include return.js`);
  assert.ok(pack.files.includes('support.js'), `apps/${slug}: pack "${packId}" must include support.js`);

  const appIndex = fs.readFileSync(new URL(`../apps/${slug}/index.html`, import.meta.url), 'utf8');
  assert.match(appIndex, /support\.js|\['support'/, `apps/${slug}/index.html must load support.js`);
  assert.match(appIndex, /return\.js|'return'/, `apps/${slug}/index.html must load return.js`);

  const strippedIndex = appIndex.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  // Without an icon declaration browsers request /favicon.ico outside the Pages project.
  const icon = [...strippedIndex.matchAll(/<link\b[^>]*>/gi)]
    .map(m => m[0]).find(tag => /\brel\s*=\s*["']?icon\b/i.test(tag));
  const iconHref = icon?.match(/\bhref\s*=\s*["']?([^"'\s>]+)/i)?.[1];
  assert.ok(iconHref, `apps/${slug}: declare a page icon`);
  if (!iconHref.startsWith('data:')) {
    const base = new URL('https://local.invalid/huazizai/');
    const page = new URL(`apps/${slug}/index.html`, base);
    assert.equal(new URL(iconHref, page).href, new URL('icon.svg', base).href,
      `apps/${slug}: resolve the shared icon under the Pages subpath`);
  }
  for (const match of strippedIndex.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\brel\s*=\s*(?:["'])?stylesheet\b/i.test(tag)) continue;
    const hrefMatch = tag.match(/\bhref\s*=\s*(?:["']([^"']+)["']|([^\s>]+))/i);
    if (!hrefMatch) continue;
    const href = hrefMatch[1] || hrefMatch[2];
    if (/^(?:data:|https?:|\/\/)/i.test(href)) continue;
    const resolved = new URL(href, `https://local.invalid/apps/${slug}/index.html`).pathname.slice(1);
    assert.ok(pack.files.includes(resolved), `apps/${slug}: pack "${packId}" must include static stylesheet ${resolved}`);
  }
}

const productsDirUrl = new URL('../products/', import.meta.url);
const productSlugs = fs.readdirSync(productsDirUrl, {withFileTypes: true})
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
  .sort();
const packIds = new Set(packs.map(pack => pack.id));

for (const slug of productSlugs) {
  const productIndexUrl = new URL(`../products/${slug}/index.html`, import.meta.url);
  if (!fs.existsSync(productIndexUrl)) continue;
  const productIndex = fs.readFileSync(productIndexUrl, 'utf8')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const pocketHrefs = [...productIndex.matchAll(/<a\b[^>]*>/gi)]
    .map(match => match[0].match(/\bhref\s*=\s*(?:["']([^"']+)["']|([^\s>]+))/i))
    .map(hrefMatch => hrefMatch?.[1] || hrefMatch?.[2])
    .filter(href => href && /(?:^|\/)pocket\//.test(href));
  if (pocketHrefs.length === 0) continue;
  const expectedPackId = bundledIn[slug] || slug;
  assert.ok(packIds.has(expectedPackId),
    `products/${slug}/index.html: Pocket pack "${expectedPackId}" must exist in pocket/collection.js`);
  for (const href of pocketHrefs) {
    assert.equal(href, `../../pocket/?choose=${expectedPackId}`,
      `products/${slug}/index.html: Pocket link must preselect ?choose=${expectedPackId}`);
  }
}

assert.ok(packs.find(pack => pack.id === 'shijing')?.files.includes('shared/contrast-tokens.css'), 'shijing pack must include shared/contrast-tokens.css');
assert.ok(packs.find(pack => pack.id === 'wardrobe')?.files.includes('shared/contrast-tokens.css'), 'wardrobe pack must include shared/contrast-tokens.css');

// The shelf and its offline shell use pack.thumb. A valid exhibit fallback
// can hide a lost compact thumbnail mapping after a manifest merge.
const compactIds = [
  'fan', 'film', 'shijing', 'tongpin', 'itabag', 'photocard', 'wardrobe',
  'starwhisper', 'stars', 'kline', 'food', 'year', 'pet', 'book', 'outfit-microscope',
];
for (const id of compactIds) {
  const asset = id === 'outfit-microscope' ? 'wardrobe' : id;
  assert.equal(packs.find(pack => pack.id === id)?.thumb, `pocket/thumbs/${asset}.webp`,
    `${id}: Pocket shelf must use its compact thumbnail`);
}

// Verify every pack thumbnail exists on disk (avoiding broken exhibit/<id>-small.webp fallback)
for (const pack of packs) {
  const thumbPath = pack.thumb || `exhibit/${pack.id}-small.webp`;
  assert.ok(fs.existsSync(new URL(thumbPath, root)), `${pack.id}: missing thumbnail ${thumbPath}`);
}

// Verify homepage #random selector covers every public /apps/* work (excluding pair/quiz bundled in tongpin)
const siteJs = fs.readFileSync(new URL('../site.js', import.meta.url), 'utf8');
const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(siteJs, /#keepsakes \.ks-card/, 'site.js #random must include #keepsakes .ks-card');
assert.match(siteJs, /#mini-games \.quick-list a/, 'site.js #random must include #mini-games .quick-list a');
assert.match(siteJs, /#new-works \.quick-list a/, 'site.js #random must include #new-works .quick-list a');

const itemsMatch = siteJs.match(/const items=(\[[\s\S]*?\n\]);/);
assert.ok(itemsMatch, 'site.js must declare items');
const classicIds = new Set(vm.runInNewContext(`(${itemsMatch[1]})`).map(row => row[0]));
const extractSectionLinks = sectionId => {
  const re = new RegExp(`<section id="${sectionId}"[\\s\\S]*?<\\/section>`);
  const section = indexHtml.match(re)?.[0] || '';
  return Array.from(section.matchAll(/href="\.\/apps\/([a-z0-9-]+)\/"/g), m => m[1]);
};
const randomReachable = new Set([
  ...classicIds,
  ...extractSectionLinks('keepsakes'),
  ...extractSectionLinks('mini-games'),
  ...extractSectionLinks('new-works'),
]);
for (const slug of appSlugs) {
  if (bundledIn[slug]) continue;
  assert.ok(randomReachable.has(slug), `apps/${slug}: must be reachable from homepage #random selectors`);
}

const FORBIDDEN_PACK_PREFIXES = ['pocket/', 'products/'];
const SHELL_OPTIONAL_ASSETS = new Set(['icon.svg']);

// Runtime-constructed asset paths that cannot be resolved statically from HTML/CSS/JS literals.
// Keep these patterns tightly scoped so unreferenced files cannot slip into pack.files.
const DYNAMIC_ASSET_ALLOWLIST = {
  shijing: [
    // Loaded dynamically via apps/shijing/data/figures/index.json (culture + eraGroup)
    /^apps\/shijing\/data\/figures\/shards\/[a-z0-9-]+\.json$/,
    // Loaded dynamically per figure id / apps/shijing/portraits/credits.json
    /^apps\/shijing\/portraits\/[a-z0-9-]+\.jpg$/,
  ],
  starwhisper: [
    // Constructed at runtime via `./assets/cards/${e}.webp` in apps/starwhisper/app.js
    /^apps\/starwhisper\/assets\/cards\/[a-z0-9-]+\.webp$/,
  ],
  stars: [
    // Card and backdrop media files in apps/stars/media/
    /^apps\/stars\/media\/[a-f0-9]+\.(?:webp|jpg)$/,
    // Media attribution metadata bundled alongside apps/stars/media/
    /^apps\/stars\/credits\.json$/,
  ],
  'chat-stories': [
    // Constructed at runtime via STORY_CATALOG in apps/chat-stories/app.js
    /^games\/chat-stories\/(?:office-rectify\/)?stories\/[a-z0-9-]+\.json$/,
  ],
};

const ASSET_LITERAL_RE = /['"`]([^'"`\s<>]+\.(?:css|json|webp|jpg|jpeg|png|svg|mp3|wav|ogg))['"`]/gi;
const ESM_SPECIFIER_RE = /(?:^|[;\s{}()])(?:import|export)\s+(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

const resolveLocalAsset = (rawRef, fromPath) => {
  if (!rawRef) return null;
  const trimmed = rawRef.trim();
  if (!trimmed || /^(?:data:|blob:|https?:|\/\/|mailto:|tel:|#|javascript:)/i.test(trimmed)) return null;
  if (trimmed.includes('${') || trimmed.includes('`')) return null;
  const clean = trimmed.split(/[?#]/)[0];
  if (!clean || clean.endsWith('/')) return null;
  try {
    const resolved = new URL(clean, `https://local.invalid/${fromPath}`);
    if (resolved.origin !== 'https://local.invalid') return null;
    return decodeURIComponent(resolved.pathname.slice(1));
  } catch {
    return null;
  }
};

const existsOnDisk = relativePath => fs.existsSync(new URL(relativePath, root));

const stripJsComments = source => source
  .replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g,
    match => (match.startsWith('/*') ? ' ' : match))
  .replace(/^[ \t]*\/\/[^\n]*/gm, '');

const extractCssReferences = (cssText, cssPath) => {
  const refs = [];
  const noComments = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of noComments.matchAll(/@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s);]+))\s*\)?/gi)) {
    const resolved = resolveLocalAsset(match[1] || match[2] || match[3], cssPath);
    if (resolved) refs.push(resolved);
  }
  for (const match of noComments.matchAll(/url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s]+))\s*\)/gi)) {
    const resolved = resolveLocalAsset(match[1] || match[2] || match[3], cssPath);
    if (resolved) refs.push(resolved);
  }
  return refs;
};

const extractHtmlReferences = (htmlText, htmlPath) => {
  const scripts = [];
  const styles = [];
  const assets = [];
  const icons = [];

  const noComments = htmlText.replace(/<!--[\s\S]*?-->/g, '');
  const withoutScripts = noComments.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_, attrs, body) => {
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    if (srcMatch) {
      const resolved = resolveLocalAsset(srcMatch[1] || srcMatch[2] || srcMatch[3], htmlPath);
      if (resolved) scripts.push(resolved);
    } else if (body) {
      if (/\['support','selection','return'\]/.test(body)) {
        scripts.push('support.js', 'selection.js', 'return.js');
      }
      for (const match of body.matchAll(ASSET_LITERAL_RE)) {
        const resolved = resolveLocalAsset(match[1], htmlPath);
        if (resolved && existsOnDisk(resolved)) {
          if (resolved.endsWith('.css')) styles.push(resolved);
          else assets.push(resolved);
        }
      }
    }
    return '';
  });

  const withoutStyles = withoutScripts.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, cssBody) => {
    for (const ref of extractCssReferences(cssBody, htmlPath)) {
      if (ref.endsWith('.css')) styles.push(ref);
      else assets.push(ref);
    }
    return '';
  });

  for (const match of withoutStyles.matchAll(/<link\b([^>]*)>/gi)) {
    const attrs = match[1];
    const relMatch = attrs.match(/\brel\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    if (!hrefMatch) continue;
    const rel = (relMatch?.[1] || relMatch?.[2] || relMatch?.[3] || '').toLowerCase();
    const resolved = resolveLocalAsset(hrefMatch[1] || hrefMatch[2] || hrefMatch[3], htmlPath);
    if (!resolved) continue;
    if (rel.split(/\s+/).includes('stylesheet')) styles.push(resolved);
    else if (rel.split(/\s+/).includes('icon')) icons.push(resolved);
  }

  for (const match of withoutStyles.matchAll(/<(?:img|source|audio|video)\b([^>]*)>/gi)) {
    const attrs = match[1];
    for (const attr of ['src', 'data-full-src']) {
      const attrMatch = attrs.match(new RegExp(`\\b${attr}\\s*=\\s*(?:"([^"]+)"|'([^']+)'|([^\\s>]+))`, 'i'));
      if (!attrMatch) continue;
      const resolved = resolveLocalAsset(attrMatch[1] || attrMatch[2] || attrMatch[3], htmlPath);
      if (resolved) assets.push(resolved);
    }
    const srcsetMatch = attrs.match(/\bsrcset\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
    if (srcsetMatch) {
      for (const candidate of (srcsetMatch[1] || srcsetMatch[2]).split(',')) {
        const urlPart = candidate.trim().split(/\s+/)[0];
        const resolved = resolveLocalAsset(urlPart, htmlPath);
        if (resolved) assets.push(resolved);
      }
    }
  }

  return {scripts, styles, assets, icons};
};

const extractJsReferences = (jsText, jsPath, appHtmlPath) => {
  const imports = [];
  const assets = [];
  const cleaned = stripJsComments(jsText);

  for (const match of cleaned.matchAll(ESM_SPECIFIER_RE)) {
    const resolved = resolveLocalAsset(match[1], jsPath);
    if (resolved && /\.(?:js|mjs)$/i.test(resolved)) imports.push(resolved);
  }
  for (const match of cleaned.matchAll(DYNAMIC_IMPORT_RE)) {
    const resolved = resolveLocalAsset(match[1], jsPath);
    if (resolved && /\.(?:js|mjs)$/i.test(resolved)) imports.push(resolved);
  }
  for (const match of cleaned.matchAll(ASSET_LITERAL_RE)) {
    const candidate = resolveLocalAsset(match[1], jsPath);
    if (candidate && existsOnDisk(candidate)) {
      assets.push(candidate);
      continue;
    }
    if (appHtmlPath) {
      const fromDoc = resolveLocalAsset(match[1], appHtmlPath);
      if (fromDoc && existsOnDisk(fromDoc)) assets.push(fromDoc);
    }
  }

  return {imports, assets};
};

const slugsByPack = new Map();
for (const slug of appSlugs) {
  const packId = bundledIn[slug] || slug;
  if (!slugsByPack.has(packId)) slugsByPack.set(packId, []);
  slugsByPack.get(packId).push(slug);
}

for (const pack of packs) {
  // 1. Assert unique paths (shelf.js throws Error('partial') if deduplicated cache keys != pack.files.length)
  const seenFiles = new Set();
  const duplicates = [];
  for (const relativePath of pack.files) {
    if (seenFiles.has(relativePath)) duplicates.push(relativePath);
    seenFiles.add(relativePath);
  }
  assert.equal(duplicates.length, 0,
    `${pack.id}: duplicate entries in pack.files would fail offline install: ${duplicates.join(', ')}`);

  // 2. Enforce worker.js pack-cache routing rules (pocket/* and products/* are served only from hzz-pouch-shell-1)
  for (const relativePath of pack.files) {
    assert.ok(!FORBIDDEN_PACK_PREFIXES.some(prefix => relativePath.startsWith(prefix)),
      `${pack.id}: disallowed shell-only path "${relativePath}" in pack.files (worker.js serves pocket/* and products/* from hzz-pouch-shell-1)`);
  }

  // 3. Traverse static HTML, CSS, script, ES module, and local asset graphs
  const packSlugs = slugsByPack.get(pack.id) || [];
  assert.ok(packSlugs.length > 0, `${pack.id}: no apps/<slug> entrypoint mapped to pack`);

  const requiredFiles = new Set();
  const referencedFiles = new Set();
  const jsQueue = [];
  const cssQueue = [];
  const visitedJs = new Set();
  const visitedCss = new Set();

  for (const slug of packSlugs) {
    const htmlPath = `apps/${slug}/index.html`;
    requiredFiles.add(htmlPath);
    referencedFiles.add(htmlPath);
    const htmlText = fs.readFileSync(new URL(htmlPath, root), 'utf8');
    const {scripts, styles, assets, icons} = extractHtmlReferences(htmlText, htmlPath);
    for (const scriptPath of scripts) {
      requiredFiles.add(scriptPath);
      referencedFiles.add(scriptPath);
      jsQueue.push({path: scriptPath, appHtmlPath: htmlPath});
    }
    for (const stylePath of styles) {
      requiredFiles.add(stylePath);
      referencedFiles.add(stylePath);
      cssQueue.push(stylePath);
    }
    for (const assetPath of assets) {
      requiredFiles.add(assetPath);
      referencedFiles.add(assetPath);
    }
    for (const iconPath of icons) {
      referencedFiles.add(iconPath);
      if (!SHELL_OPTIONAL_ASSETS.has(iconPath)) requiredFiles.add(iconPath);
    }
  }

  while (cssQueue.length > 0) {
    const cssPath = cssQueue.shift();
    if (visitedCss.has(cssPath) || !existsOnDisk(cssPath)) continue;
    visitedCss.add(cssPath);
    const cssText = fs.readFileSync(new URL(cssPath, root), 'utf8');
    for (const refPath of extractCssReferences(cssText, cssPath)) {
      requiredFiles.add(refPath);
      referencedFiles.add(refPath);
      if (refPath.endsWith('.css')) cssQueue.push(refPath);
    }
  }

  while (jsQueue.length > 0) {
    const {path: jsPath, appHtmlPath} = jsQueue.shift();
    if (visitedJs.has(jsPath) || !existsOnDisk(jsPath)) continue;
    visitedJs.add(jsPath);
    const jsText = fs.readFileSync(new URL(jsPath, root), 'utf8');
    const {imports, assets} = extractJsReferences(jsText, jsPath, appHtmlPath);
    for (const importPath of imports) {
      requiredFiles.add(importPath);
      referencedFiles.add(importPath);
      jsQueue.push({path: importPath, appHtmlPath});
    }
    for (const assetPath of assets) {
      requiredFiles.add(assetPath);
      referencedFiles.add(assetPath);
      if (assetPath.endsWith('.css')) cssQueue.push(assetPath);
    }
  }

  for (const requiredPath of requiredFiles) {
    assert.ok(seenFiles.has(requiredPath),
      `${pack.id}: missing statically referenced file "${requiredPath}" in pack.files`);
  }

  const allowPatterns = DYNAMIC_ASSET_ALLOWLIST[pack.id] || [];
  for (const relativePath of pack.files) {
    if (referencedFiles.has(relativePath)) continue;
    const allowed = allowPatterns.some(pattern => pattern.test(relativePath));
    assert.ok(allowed,
      `${pack.id}: unreferenced file "${relativePath}" in pack.files (prune it or document a dynamic allowlist pattern)`);
  }

  // 4. Verify every listed file exists and matches canonical LF byte total + 12-char SHA-256 version
  let total = 0;
  const hash = crypto.createHash('sha256');
  for (const relativePath of pack.files) {
    const fileUrl = new URL(relativePath, root);
    assert.ok(fs.existsSync(fileUrl), `${pack.id}: missing ${relativePath}`);
    const bytes = readCanonical(fileUrl);
    total += bytes.byteLength;
    hash.update(bytes);
  }
  assert.equal(pack.total, total, `${pack.id}: stale byte total`);
  assert.equal(pack.version, hash.digest('hex').slice(0, 12), `${pack.id}: stale version hash`);
  console.log(`PASS ${pack.id.padEnd(18)} files=${String(pack.files.length).padStart(3)} total=${String(total).padStart(8)} version=${pack.version}`);
}

console.log('ALL 20 POCKET PACKS & PARITY CHECKS VERIFIED');

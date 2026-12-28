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

for (const pack of packs) {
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

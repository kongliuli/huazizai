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

assert.equal(packs.length, 16, 'Pocket must contain exactly 16 packs');
assert.ok(packs.find(pack => pack.id === 'fan')?.files.includes('return.js'), 'fan pack must include return.js');
const fanIndex = fs.readFileSync(new URL('../apps/fan/index.html', import.meta.url), 'utf8');
assert.match(fanIndex, /(?:src|\+\+).*return\.js|\['support','selection','return'\]/, 'fan must load return.js');
assert.ok(packs.find(pack => pack.id === 'outfit-microscope')?.files.includes('return.js'), 'outfit-microscope pack must include return.js');
const outfitIndex = fs.readFileSync(new URL('../apps/outfit-microscope/index.html', import.meta.url), 'utf8');
assert.match(outfitIndex, /src=.*return\.js/, 'outfit-microscope must load return.js');
assert.ok(packs.find(pack => pack.id === 'squishy')?.files.includes('return.js'), 'squishy pack must include return.js');
const squishyIndex = fs.readFileSync(new URL('../apps/squishy/index.html', import.meta.url), 'utf8');
assert.match(squishyIndex, /src=.*return\.js/, 'squishy must load return.js');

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
  console.log(`PASS ${pack.id.padEnd(12)} files=${String(pack.files.length).padStart(3)} total=${String(total).padStart(8)} version=${pack.version}`);
}

console.log('ALL 16 POCKET PACKS VERIFIED');

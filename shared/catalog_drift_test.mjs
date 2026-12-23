import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const TEXT_EXTENSIONS = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.ts', '.md']);
const IGNORED_DIRS = new Set(['.git', 'node_modules']);
const SELF_REL_PATH = 'shared/catalog_drift_test.mjs';

function walkTextFiles(dir, results = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        walkTextFiles(fullPath, results);
      }
      continue;
    }
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!TEXT_EXTENSIONS.has(ext)) continue;
    const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
    if (relPath === SELF_REL_PATH) continue;
    results.push({ fullPath, relPath });
  }
  return results;
}

test('keepsakes/README.md mentions every foodBooks name from keepsakes/collections.ts', () => {
  const collectionsSrc = readFileSync(path.join(rootDir, 'keepsakes', 'collections.ts'), 'utf8');
  const readmeSrc = readFileSync(path.join(rootDir, 'keepsakes', 'README.md'), 'utf8');

  const blockMatch = collectionsSrc.match(/const\s+foodBooks\s*=\s*\[([\s\S]*?)\n\]/);
  assert.ok(blockMatch, 'Could not locate `const foodBooks = [...]` in keepsakes/collections.ts');

  const bookNames = [...blockMatch[1].matchAll(/name\s*:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  assert.ok(bookNames.length > 0, 'Expected at least one foodBook name in keepsakes/collections.ts');

  const missing = bookNames.filter((name) => !readmeSrc.includes(name));
  assert.deepEqual(
    missing,
    [],
    `keepsakes/README.md is missing foodBooks entries from keepsakes/collections.ts: ${missing.join(', ')}`
  );
});

test('keepsakes/README.md mentions every keepsakes/test*.py script', () => {
  const readmeSrc = readFileSync(path.join(rootDir, 'keepsakes', 'README.md'), 'utf8');
  const testScripts = readdirSync(path.join(rootDir, 'keepsakes'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^test.*\.py$/.test(entry.name))
    .map((entry) => `keepsakes/${entry.name}`)
    .sort();

  assert.ok(testScripts.length > 0, 'Expected at least one keepsakes/test*.py script');

  const missing = testScripts.filter((scriptPath) => !readmeSrc.includes(scriptPath));
  assert.deepEqual(
    missing,
    [],
    `keepsakes/README.md is missing keepsakes/test*.py script(s): ${missing.join(', ')}`
  );
});

test('every image in images/ is referenced by at least one HTML, CSS, JS, TS, or MD file', () => {
  const imagesDir = path.join(rootDir, 'images');
  const imageFiles = readdirSync(imagesDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();

  assert.ok(imageFiles.length > 0, 'Expected at least one image file in images/');

  const textFiles = walkTextFiles(rootDir);
  const unreferenced = new Set(imageFiles);

  for (const { fullPath } of textFiles) {
    if (unreferenced.size === 0) break;
    const content = readFileSync(fullPath, 'utf8');
    for (const imageName of [...unreferenced]) {
      if (content.includes(imageName)) {
        unreferenced.delete(imageName);
      }
    }
  }

  const offending = [...unreferenced].sort().map((name) => `images/${name}`);
  assert.deepEqual(
    offending,
    [],
    `Unreferenced image file(s) found in images/: ${offending.join(', ')}`
  );
});

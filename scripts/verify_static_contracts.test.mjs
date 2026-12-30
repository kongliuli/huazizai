import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyStaticContracts } from './verify_static_contracts.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const verifierScript = path.join(scriptsDir, 'verify_static_contracts.mjs');

function withTempSite(files, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'static-contracts-'));
  try {
    for (const [relPath, content] of Object.entries(files)) {
      const full = path.join(dir, relPath);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, 'utf8');
    }
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const VALID_ICON = '<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E">';

test('passes on a clean static site with valid relative links, outbound <a>, CSS url(), and ESM imports', () => {
  withTempSite(
    {
      '.nojekyll': '',
      'icon.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n',
      'index.html': `<!doctype html><html><head><link rel="icon" href="./icon.svg"><link rel="stylesheet" href="./style.css"></head><body><a href="./sub/">Sub</a><a href="https://example.com/">External</a><script type="module" src="./main.js"></script></body></html>\n`,
      'style.css': 'body { background-image: url("./bg.svg"); }\n',
      'bg.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n',
      'main.js': "import { hi } from './util.mjs';\nexport { hi } from './util.mjs';\n",
      'util.mjs': 'export const hi = 1;\n',
      'sub/index.html': `<!doctype html><html><head>${VALID_ICON}</head><body><a href="../">Home</a></body></html>\n`,
    },
    dir => {
      const result = verifyStaticContracts(dir, { useGit: false });
      assert.deepEqual(result.violations, []);
      assert.equal(result.htmlCount, 2);
      assert.equal(result.cssCount, 1);
      assert.equal(result.jsCount, 2);
    },
  );
});

test('fails when <link rel="icon"> is missing', () => {
  withTempSite(
    {
      '.nojekyll': '',
      'index.html': '<!doctype html><html><head><title>No Icon</title></head><body></body></html>\n',
    },
    dir => {
      const result = verifyStaticContracts(dir, { useGit: false });
      assert.equal(result.violations.length, 1);
      assert.equal(result.violations[0].rule, 'missing-icon');
      assert.equal(result.violations[0].file, 'index.html');
    },
  );
});

test('fails on broken relative links in HTML, CSS url(), and JS static import/export', () => {
  withTempSite(
    {
      '.nojekyll': '',
      'index.html': `<!doctype html><html><head>${VALID_ICON}<link rel="stylesheet" href="./missing.css"></head><body><script type="module" src="./app.js"></script></body></html>\n`,
      'style.css': 'body { background: url("./nope.png"); }\n',
      'app.js': "import './ghost.mjs';\nexport * from './phantom.mjs';\n",
    },
    dir => {
      const result = verifyStaticContracts(dir, { useGit: false });
      const rules = result.violations.map(v => `${v.file}:${v.rule}:${v.target}`);
      assert.deepEqual(rules, [
        'app.js:broken-link:./ghost.mjs',
        'app.js:broken-link:./phantom.mjs',
        'index.html:broken-link:./missing.css',
        'style.css:broken-link:./nope.png',
      ]);
    },
  );
});

test('fails on escaping relative paths, root-absolute paths, and external CDN assets', () => {
  withTempSite(
    {
      '.nojekyll': '',
      'index.html': `<!doctype html><html><head>${VALID_ICON}</head><body></body></html>\n`,
      'sub/page.html': [
        '<!doctype html><html><head>',
        VALID_ICON,
        '<script src="../../escape.js"></script>',
        '<link rel="stylesheet" href="/root.css">',
        '<script src="https://cdn.example.com/lib.js"></script>',
        '</head><body></body></html>',
      ].join('\n'),
    },
    dir => {
      const result = verifyStaticContracts(dir, { useGit: false });
      const summary = result.violations.map(v => `${v.file}:${v.line}:${v.rule}:${v.target}`);
      assert.deepEqual(summary, [
        'sub/page.html:3:subpath-escape:../../escape.js',
        'sub/page.html:4:root-absolute:/root.css',
        'sub/page.html:5:external-cdn:https://cdn.example.com/lib.js',
      ]);
    },
  );
});

test('fails on case-mismatched asset filenames (Windows-to-Linux protection)', () => {
  withTempSite(
    {
      '.nojekyll': '',
      'Icon.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n',
      'index.html': '<!doctype html><html><head><link rel="icon" href="./icon.svg"></head><body></body></html>\n',
    },
    dir => {
      const result = verifyStaticContracts(dir, { useGit: false });
      assert.equal(result.violations.length, 1);
      assert.equal(result.violations[0].rule, 'case-mismatch');
      assert.match(result.violations[0].message, /Icon\.svg/);
    },
  );
});

test('fails when .nojekyll is missing or .github/workflows exists', () => {
  withTempSite(
    {
      'index.html': `<!doctype html><html><head>${VALID_ICON}</head><body></body></html>\n`,
      '.github/workflows/ci.yml': 'name: ci\n',
    },
    dir => {
      const result = verifyStaticContracts(dir, { useGit: false });
      const rules = result.violations.map(v => v.rule).sort();
      assert.deepEqual(rules, ['forbidden-workflows', 'missing-nojekyll']);
    },
  );
});

test('CLI exits non-zero with clear diagnostics on violations', () => {
  withTempSite(
    {
      '.nojekyll': '',
      'index.html': '<!doctype html><html><head><title>Bad</title></head><body><img src="/abs.png"></body></html>\n',
    },
    dir => {
      assert.throws(
        () => execFileSync(process.execPath, [verifierScript, dir], { encoding: 'utf8', stdio: 'pipe' }),
        err => {
          assert.equal(err.status, 1);
          assert.match(err.stderr, /missing-icon/);
          assert.match(err.stderr, /root-absolute/);
          assert.match(err.stderr, /\/abs\.png/);
          return true;
        },
      );
    },
  );
});

test('passes on the real repository root', () => {
  const result = verifyStaticContracts(repoRoot);
  assert.deepEqual(result.violations, []);
});

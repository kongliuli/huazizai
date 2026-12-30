import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const pythonBin = process.platform === 'win32' ? 'python' : 'python3';

function discoverCjsTests(targetDir) {
  const pyCode = [
    'import importlib.util, json, pathlib, sys',
    'spec = importlib.util.spec_from_file_location("verify_local", sys.argv[1])',
    'mod = importlib.util.module_from_spec(spec)',
    'spec.loader.exec_module(mod)',
    'print(json.dumps(mod.discover_cjs_tests(pathlib.Path(sys.argv[2]))))',
  ].join('; ');
  const out = execFileSync(
    pythonBin,
    ['-B', '-X', 'utf8', '-c', pyCode, path.join(scriptsDir, 'verify_local.py'), targetDir],
    { encoding: 'utf8' },
  );
  return JSON.parse(out.trim());
}

test('verify_local.py discovers pets CommonJS tests and excludes helper scripts', () => {
  const discovered = discoverCjsTests(repoRoot);
  assert.ok(
    discovered.includes('products/pets/test-personality.cjs'),
    `expected products/pets/test-personality.cjs in ${JSON.stringify(discovered)}`,
  );
  assert.ok(
    discovered.includes('products/pets/test-pets-showcase.cjs'),
    `expected products/pets/test-pets-showcase.cjs in ${JSON.stringify(discovered)}`,
  );
  assert.ok(
    !discovered.includes('products/pets/pack-personality.cjs'),
    `helper script products/pets/pack-personality.cjs must be excluded, got ${JSON.stringify(discovered)}`,
  );
  assert.deepEqual(discovered, [...discovered].sort());
});

test('discover_cjs_tests matches test-*.cjs, *.test.cjs, and *_test.cjs only', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-local-cjs-'));
  try {
    const files = [
      'a/test-alpha.cjs',
      'a/beta.test.cjs',
      'b/gamma_test.cjs',
      'b/pack-personality.cjs',
      'b/helper.cjs',
      'b/not-a-test.js',
    ];
    for (const rel of files) {
      const full = path.join(tmpDir, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, '// fixture\n', 'utf8');
    }
    const discovered = discoverCjsTests(tmpDir);
    assert.deepEqual(discovered, [
      'a/beta.test.cjs',
      'a/test-alpha.cjs',
      'b/gamma_test.cjs',
    ]);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('verify_local.py does not hardcode products/pets/test-personality.cjs', () => {
  const src = fs.readFileSync(path.join(scriptsDir, 'verify_local.py'), 'utf8');
  assert.ok(
    !src.includes('products/pets/test-personality.cjs'),
    'verify_local.py should auto-discover .cjs tests instead of hardcoding test-personality.cjs',
  );
});

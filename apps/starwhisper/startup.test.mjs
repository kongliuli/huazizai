import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const indexHtml = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const stylesCss = fs.readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const appJs = fs.readFileSync(new URL('./app.js', import.meta.url), 'utf8');

test('all StarWhisper scripts use defer in exact document order', () => {
  const scriptTags = [...indexHtml.matchAll(/<script\b([^>]*)><\/script>/gi)].map(match => {
    const attrs = match[1];
    const srcMatch = attrs.match(/\bsrc="([^"]+)"/i);
    return {
      src: srcMatch ? srcMatch[1] : null,
      hasDefer: /\bdefer\b/i.test(attrs),
      raw: match[0],
    };
  });

  const expectedOrder = [
    '../../support.js',
    '../../return.js',
    '../../selection.js',
    './topics.js',
    './inquiry.js',
    './app.js',
    './letters.js',
  ];

  assert.deepEqual(
    scriptTags.map(tag => tag.src),
    expectedOrder,
    'StarWhisper scripts must preserve exact document execution order',
  );

  for (const tag of scriptTags) {
    assert.equal(tag.hasDefer, true, `Expected defer attribute on ${tag.raw}`);
  }
});

test('StarWhisper stylesheets remain render-blocking to avoid FOUC on step-question', () => {
  const links = [...indexHtml.matchAll(/<link\b([^>]*)>/gi)]
    .map(match => match[1])
    .filter(attrs => /\brel="stylesheet"/i.test(attrs));

  const hrefs = links.map(attrs => attrs.match(/\bhref="([^"]+)"/i)?.[1]);
  assert.deepEqual(hrefs, ['../../shared/contrast-tokens.css', './styles.css', './letters.css', './inquiry.css']);
  for (const attrs of links) {
    assert.doesNotMatch(attrs, /\bmedia="print"/i);
    assert.doesNotMatch(attrs, /\brel="preload"/i);
  }
});

test('styles.css uses html.no-flex-gap instead of html:not(.supports-flex-gap)', () => {
  assert.doesNotMatch(
    stylesCss,
    /html:not\(\.supports-flex-gap\)/,
    'styles.css must not contain html:not(.supports-flex-gap)',
  );
  assert.doesNotMatch(
    stylesCss,
    /supports-flex-gap/,
    'styles.css must not reference supports-flex-gap',
  );
  assert.match(
    stylesCss,
    /html\.no-flex-gap\b/,
    'styles.css must define html.no-flex-gap fallback selectors',
  );
});

test('ir() does not invoke er() synchronously and er() toggles no-flex-gap only when unsupported', () => {
  const irMatch = appJs.match(/function ir\(\)\{([^}]*)\}/);
  assert.ok(irMatch, 'Expected function ir() in apps/starwhisper/app.js');
  const irBody = irMatch[1];

  assert.doesNotMatch(
    irBody,
    /(?:^|[,;{])\s*er\(\)/,
    'ir() must not invoke er() synchronously',
  );
  assert.match(
    irBody,
    /requestAnimationFrame/,
    'ir() should schedule er() via requestAnimationFrame',
  );
  assert.match(
    irBody,
    /setTimeout/,
    'ir() should include setTimeout fallback for scheduling er()',
  );

  const erMatch = appJs.match(/function er\(\)\{([\s\S]*?)\n?\}var f=/);
  assert.ok(erMatch, 'Expected function er() in apps/starwhisper/app.js');
  const erBody = erMatch[1];
  assert.doesNotMatch(erBody, /supports-flex-gap/, 'er() must not add supports-flex-gap');
  assert.match(
    erBody,
    /n\|\|document\.documentElement\.classList\.add\("no-flex-gap"\)/,
    'er() must add no-flex-gap only when t.scrollHeight !== 1',
  );
});

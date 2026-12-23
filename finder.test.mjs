import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('./', import.meta.url);
const siteSource = fs.readFileSync(new URL('./site.js', root), 'utf8');
const catalogSource = fs.readFileSync(new URL('./tools/catalog.js', root), 'utf8');
const finderSource = fs.readFileSync(new URL('./finder.js', root), 'utf8');

function extractSiteItems() {
  const match = siteSource.match(/const items=(\[[\s\S]*?\n\]);/);
  assert.ok(match, 'site.js must declare const items=[...]');
  return structuredClone(vm.runInNewContext(`(${match[1]})`));
}

function extractFinderMoreAndAliases() {
  const moreMatch = finderSource.match(/const more=(\[[\s\S]*?\n \])/);
  assert.ok(moreMatch, 'finder.js must declare const more=[...]');
  const aliasesMatch = finderSource.match(/aliases:\((\{[\s\S]*?\})\)\[id\]\|\|''/);
  assert.ok(aliasesMatch, 'finder.js must declare aliases map');
  const more = structuredClone(vm.runInNewContext(`(${moreMatch[1]})`));
  const aliases = structuredClone(vm.runInNewContext(`(${aliasesMatch[1]})`));
  return { more, aliases };
}

function makeEl(tag = 'div', ns = null) {
  const el = {
    tag,
    ns,
    className: '',
    textContent: '',
    value: '',
    href: '',
    type: '',
    scrollTop: 0,
    children: [],
    attrs: new Map(),
    onclick: null,
    oninput: null,
    onkeydown: null,
    setAttribute(k, v) { this.attrs.set(k, String(v)); },
    getAttribute(k) { return this.attrs.get(k) ?? null; },
    append(...kids) { this.children.push(...kids); },
    replaceChildren(...kids) { this.children = [...kids]; },
    after() {},
    focus() {},
    select() {},
    showModal() {},
    close() {},
    click() { if (this.onclick) this.onclick(); },
    get firstChild() { return this.children[0] || null; },
  };
  return el;
}

function loadFinder({ protocol = 'https:' } = {}) {
  const items = extractSiteItems();
  const catalogCtx = vm.createContext({});
  vm.runInContext(catalogSource + '\nglobalThis.__toolCatalog = toolCatalog;', catalogCtx, { filename: 'tools/catalog.js' });
  const toolCatalog = structuredClone(catalogCtx.__toolCatalog);

  const field = makeEl('input');
  const list = makeEl('div');
  const statusP = makeEl('p');
  const closeBtn = makeEl('button');
  const findOpen = makeEl('button');
  const findFilters = makeEl('div');
  const tabs = [makeEl('button'), makeEl('button'), makeEl('button')];

  const modal = makeEl('dialog');
  modal.querySelector = (sel) => {
    if (sel === 'input') return field;
    if (sel === '.find-list') return list;
    if (sel === '.find-filters') return findFilters;
    if (sel === 'p') return statusP;
    if (sel === '.find-head button') return closeBtn;
    return null;
  };
  modal.querySelectorAll = (sel) => (sel === '.find-filters button' ? tabs : []);

  const document = {
    querySelector(sel) {
      if (sel === '#finder') return modal;
      if (sel === '#find-open') return findOpen;
      return null;
    },
    createElement(tag) { return makeEl(tag); },
    createElementNS(ns, tag) { return makeEl(tag, ns); },
  };

  class MockImage {
    constructor() {
      this.alt = '';
      this.src = '';
      this.loading = '';
    }
  }

  const sandbox = {
    document,
    location: { protocol },
    Image: MockImage,
    items,
    toolCatalog,
    console,
  };
  vm.runInNewContext(finderSource, sandbox, { filename: 'finder.js' });

  function search(query) {
    field.value = query;
    field.oninput();
    return list.children.map((link) => {
      const span = link.children.find((c) => c.tag === 'span');
      const strong = span?.children.find((c) => c.tag === 'strong');
      const small = span?.children.find((c) => c.tag === 'small');
      return {
        href: link.href,
        title: strong?.textContent || '',
        description: small?.textContent || '',
      };
    });
  }

  return { search, findOpen, statusP, tabs };
}

test('every work across site.js items and finder.js more has a non-empty aliases entry', () => {
  const items = extractSiteItems();
  const { more, aliases } = extractFinderMoreAndAliases();
  const allWorks = [...items, ...more];
  assert.ok(allWorks.length >= 22, `expected at least 22 works, got ${allWorks.length}`);

  for (const [id, title] of allWorks) {
    assert.equal(typeof aliases[id], 'string', `${id} (${title}) must have an aliases string`);
    assert.ok(aliases[id].trim().length > 0, `${id} (${title}) aliases must be non-empty`);
  }
});

test('finder.js matches newly aliased works for key Chinese and English queries', () => {
  const { search } = loadFinder();

  const expectations = [
    ['爪印', ['./apps/pet/']],
    ['猫咪', ['./apps/pet/']],
    ['小狗', ['./apps/pet/']],
    ['占卜', ['./apps/starwhisper/']],
    ['抽牌', ['./apps/starwhisper/']],
    ['双人', ['./apps/tongpin/', './apps/quiz/', './apps/pair/']],
    ['异地', ['./apps/tongpin/', './apps/pair/']],
    ['情侣', ['./apps/tongpin/', './apps/quiz/', './apps/pair/']],
    ['tarot', ['./apps/starwhisper/']],
    ['pet', ['./apps/pet/']],
    ['tongpin', ['./apps/tongpin/']],
    ['quiz', ['./apps/quiz/']],
    ['pair', ['./apps/pair/']],
  ];

  for (const [query, expectedHrefs] of expectations) {
    const results = search(query);
    const hrefs = results.map((r) => r.href);
    for (const expected of expectedHrefs) {
      assert.ok(
        hrefs.includes(expected),
        `query "${query}" should include ${expected}, got: ${JSON.stringify(hrefs)}`
      );
    }
  }
});

test('finder.js preserves destinations exact-match routing for http and file protocols', () => {
  const httpFinder = loadFinder({ protocol: 'https:' });
  const httpRes = httpFinder.search('人物小传');
  const httpBook = httpRes.find((r) => r.href.startsWith('./apps/book/'));
  assert.ok(httpBook, 'expected book work for 人物小传');
  assert.equal(httpBook.href, './apps/book/#go-bio');
  assert.equal(httpBook.description, '直达 · 人物小传');

  const fileFinder = loadFinder({ protocol: 'file:' });
  const fileRes = fileFinder.search('人物小传');
  const fileBook = fileRes.find((r) => r.href.startsWith('./apps/book/'));
  assert.ok(fileBook, 'expected book work for 人物小传 under file:');
  assert.equal(fileBook.href, './apps/book/index.html#go-bio');
  assert.equal(fileBook.description, '直达 · 人物小传');
});

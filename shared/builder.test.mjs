import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {bundle, assemble} from './pack.mjs';

const ALL_PRODUCTS = [
  'tools', 'photocard', 'itabag', 'film',
  'year', 'food', 'book', 'pet',
  'tongpin', 'pair', 'quiz', 'kline',
  'starwhisper', 'stars', 'shijing', 'wardrobe'
];

const KEEPSAKES = ['year', 'food', 'book', 'pet'];

function extractScripts(html) {
  const scripts = [];
  for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    scripts.push({attrs: match[1], code: match[2]});
  }
  return scripts;
}

test('全部 16 款产品均可生成独立单文件，具备 CSP、无外部脚本且内联脚本语法有效', () => {
  assert.equal(ALL_PRODUCTS.length, 16);
  for (const id of ALL_PRODUCTS) {
    const html = bundle(id, {});
    assert.ok(html.length > 0, `${id} 应产出非空 HTML`);

    // Valid CSP meta header
    const cspMatch = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    assert.ok(cspMatch, `${id} 缺少 Content-Security-Policy meta 头`);
    assert.match(cspMatch[1], /default-src 'none'/);
    assert.match(cspMatch[1], /base-uri 'none'/);
    assert.match(cspMatch[1], /form-action 'none'/);

    // Zero unbundled external script or stylesheet tags outside inline script bodies
    const stripped = html.replace(/<script(?: [^>]*)?>[\s\S]*?<\/script>/gi, '');
    assert.doesNotMatch(stripped, /<script[^>]+src=/i, `${id} 存在未内联的外部脚本`);
    assert.doesNotMatch(stripped, /<link[^>]+stylesheet/i, `${id} 存在未内联的外部样式表`);

    // Valid inline script syntax
    const scripts = extractScripts(html);
    assert.ok(scripts.length > 0, `${id} 应至少包含一个内联脚本`);
    for (const [index, {attrs, code}] of scripts.entries()) {
      assert.doesNotMatch(attrs, /\bsrc=/i, `${id} 第 ${index + 1} 个脚本不应含 src 属性`);
      if (/type=["']application\/json["']/i.test(attrs)) {
        assert.doesNotThrow(() => JSON.parse(code), `${id} JSON 脚本解析失败`);
      } else if (!/type=["']module["']/i.test(attrs)) {
        assert.doesNotThrow(() => new vm.Script(code, {filename: `${id}-script-${index}.js`}),
          `${id} 第 ${index + 1} 个内联脚本存在语法错误`);
      }
    }
  }
});

test('四款纪念册保留独立存储、重启恢复、archive 前置与 direct.ts 作用域隔离', () => {
  for (const id of KEEPSAKES) {
    const html = bundle(id, {});
    const scripts = extractScripts(html);
    const appScript = scripts.at(-1)?.code ?? '';

    const storageMarker = `const localStorage=HZZ.storage('${id}.records');`;
    const mountMarker = 'function mount(){';
    const restartMarker = 'function restart(){';

    assert.ok(appScript.includes(storageMarker), `${id} 应使用隔离工作区存储`);
    assert.ok(appScript.includes(restartMarker), `${id} 应包含 restart() 入口`);
    assert.ok(appScript.includes(mountMarker), `${id} 应包含 mount() 入口`);
    assert.ok(appScript.includes('mountBackup()'), `${id} 应保留 mountBackup()`);
    assert.ok(!appScript.includes('location.reload()'), `${id} 不应残留 location.reload()`);
    assert.ok(html.includes('保存在当前工作区'), `${id} 应替换本机保存文案`);

    if (id === 'year' || id === 'book') {
      const archiveAt = appScript.indexOf('window.HZZArchive=');
      const storageAt = appScript.indexOf(storageMarker);
      const mountAt = appScript.indexOf(mountMarker);
      assert.ok(archiveAt >= 0, `${id} 应保留 window.HZZArchive`);
      assert.ok(archiveAt < storageAt && storageAt < mountAt, `${id} 的 HZZArchive 应位于 mount() 之前`);
    }

    if (id !== 'pet') {
      const mountAt = appScript.indexOf(mountMarker);
      const directAt = appScript.indexOf('function openRequestedFeature()');
      const endMountAt = appScript.lastIndexOf('\n}\nmount();})();');
      assert.ok(directAt > mountAt && directAt < endMountAt, `${id} 的 direct.ts 应保持在 mount() 作用域内`);
      assert.ok(appScript.includes("window.removeEventListener('hashchange',onHashChange)"),
        `${id} 应在 restart() / mount() 中避免重复注册 hashchange 监听器`);
    }
  }
});

test('assemble() 可将四款纪念册打包为带品牌的独立交付包', () => {
  const files = assemble({
    brand: '测试品牌',
    accent: '#256252',
    namespace: 'keepsakes-test',
    products: KEEPSAKES.map(id => ({id, storage: {[`${id}.records`]: 'auto'}}))
  });
  assert.deepEqual([...files.keys()], ['index.html', 'year.html', 'food.html', 'book.html', 'pet.html']);
  for (const id of KEEPSAKES) {
    const html = files.get(`${id}.html`);
    assert.ok(html.includes('测试品牌'), `${id}.html 应包含品牌名称`);
    assert.ok(html.includes('"namespace":"keepsakes-test"'), `${id}.html 应注入独立命名空间`);
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {bundle, assemble} from './pack.mjs';
import {builder} from './builder.mjs';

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

    // Zero unbundled external script, stylesheet, or non-data/blob image tags outside inline script bodies
    const stripped = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1></script>');
    assert.match(stripped, /<link\b[^>]*\brel=["']?icon\b[^>]*\bhref=["']?data:/i,
      `${id} 独立版应内嵌图标，避免依赖站点路径`);
    assert.doesNotMatch(stripped, /<script\b[^>]*\bsrc\s*=/i, `${id} 存在未内联的外部脚本`);
    assert.doesNotMatch(stripped, /<link[^>]+stylesheet/i, `${id} 存在未内联的外部样式表`);
    assert.doesNotMatch(stripped, /@import\s+(?:url\(|["'])/i, `${id} 独立版不应从外部加载 CSS`);
    assert.doesNotMatch(
      stripped,
      /<img\b[^>]*\ssrc\s*=\s*(?:(["'])(?!data:|blob:)[^"']*\1|(?!["']|data:|blob:)[^\s>]+)/i,
      `${id} 存在未内联的 <img> src 资源`
    );
    assert.doesNotMatch(
      stripped,
      /<[^>]*\sdata-full-src\s*=\s*(?:(["'])(?!data:|blob:)[^"']*\1|(?!["']|data:|blob:)[^\s>]+)/i,
      `${id} 存在未内联的 data-full-src 资源`
    );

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

test('工具箱网页按需加载分块，离线单文件与单工具 assemble() 均在 boot() 前内联所需分块', () => {
  const sourceHtml = readFileSync(new URL('../tools/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(sourceHtml, /<script[^>]+src=["'](?:a|b|c)\.js["']/i, 'tools/index.html 不应静态引入 a/b/c.js');
  assert.match(sourceHtml, /<script src="app\.js"><\/script><script>boot\(\)<\/script>/);

  const fullHtml = bundle('tools', {});
  const bootAt = fullHtml.lastIndexOf('<script>boot()</script>');
  assert.ok(bootAt > 0, '独立工具箱应保留 boot() 调用');
  const fullEntries = [...fullHtml.slice(0, bootAt).matchAll(/^  (?:register|tool|records)\((\d+),/gm)].map(m => Number(m[1]));
  assert.equal(fullEntries.length, 30, '独立工具箱应在 boot() 前内联全部 30 款工具');
  assert.deepEqual(fullEntries, Array.from({length: 30}, (_, i) => i + 1));

  for (const toolId of [4, 7, 26]) {
    const files = assemble({
      brand: '测试工具',
      accent: '#113d39',
      namespace: `tool-${toolId}`,
      products: [{id: 'tools', toolIds: [toolId]}]
    });
    assert.deepEqual([...files.keys()], ['index.html', 'tools.html']);
    const html = files.get('tools.html');
    const stripped = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1></script>');
    assert.doesNotMatch(stripped, /<script\b[^>]*\bsrc\s*=/i, `单工具 ${toolId} 不应含外部脚本`);
    const singleBootAt = html.lastIndexOf('<script>boot()</script>');
    assert.ok(singleBootAt > 0, `单工具 ${toolId} 应保留 boot() 调用`);
    const entries = [...html.slice(0, singleBootAt).matchAll(/^  (?:register|tool|records)\((\d+),/gm)].map(m => Number(m[1]));
    assert.deepEqual(entries, [toolId], `单工具 ${toolId} 仅应在 boot() 前内联自身注册入口`);
    for (const [index, {code}] of extractScripts(html).entries()) {
      assert.doesNotThrow(() => new vm.Script(code, {filename: `tools-${toolId}-${index}.js`}));
    }
  }
});

test('film 与 profile 注入产品均会转义内联 JSON 中的 </script> 标签且脚本语法有效', () => {
  const payload = 'test</script><script>alert(1)</script>';
  const cases = [
    {label: 'film namespace', html: bundle('film', 'local', payload), expectedStorage: 'local', expectedNamespace: payload},
    {label: 'film storage', html: bundle('film', {'film.negatives': payload}, 'safe-ns'), expectedStorage: {'film.negatives': payload}, expectedNamespace: 'safe-ns'},
    {label: 'year namespace (control)', html: bundle('year', {}, payload), expectedStorage: {}, expectedNamespace: payload}
  ];

  for (const {label, html, expectedStorage, expectedNamespace} of cases) {
    assert.ok(html.includes('\\u003c/script>'), `${label} 输出应将 < 转义为 \\u003c/script>`);

    const scripts = extractScripts(html);
    assert.ok(scripts.length > 0, `${label} 应包含内联脚本`);

    const profileScript = scripts.find(({code}) => code.includes('globalThis.HZZ_PROFILE='));
    assert.ok(profileScript, `${label} 应包含 HZZ_PROFILE 注入脚本`);
    assert.ok(profileScript.code.includes('\\u003c/script>'), `${label} 的 HZZ_PROFILE 脚本应包含转义后的 \\u003c/script>`);
    assert.doesNotMatch(profileScript.code, /<\/script>/i, `${label} 的 HZZ_PROFILE 脚本不应包含未转义的 </script>`);

    const profileLine = profileScript.code.split('\n').find(line => line.startsWith('globalThis.HZZ_PROFILE='));
    assert.ok(profileLine, `${label} 应包含完整的 HZZ_PROFILE 赋值语句`);
    const sandbox = {};
    vm.runInNewContext(profileLine, sandbox);
    assert.deepEqual(structuredClone(sandbox.HZZ_PROFILE), {storage: expectedStorage, namespace: expectedNamespace},
      `${label} 的 HZZ_PROFILE 在运行时应准确还原原始配置`);

    for (const [index, {attrs, code}] of scripts.entries()) {
      if (/type=["']application\/json["']/i.test(attrs)) {
        assert.doesNotThrow(() => JSON.parse(code), `${label} JSON 脚本解析失败`);
      } else if (!/type=["']module["']/i.test(attrs)) {
        assert.doesNotThrow(() => new vm.Script(code, {filename: `${label}-script-${index}.js`}),
          `${label} 第 ${index + 1} 个内联脚本存在语法错误`);
      }
    }
  }
});

test('photocard 与 itabag 均内联 4 张 WebP 场景图（含 photocard 全尺寸 data-full-src）且保留 CSP', () => {
  const root = new URL('../', import.meta.url);
  const expectedThumbs = new Set([0, 1, 2, 3].map(i =>
    'data:image/webp;base64,' + readFileSync(new URL(`images/scene-${i}-400.webp`, root)).toString('base64')
  ));
  const expectedFulls = new Set([0, 1, 2, 3].map(i =>
    'data:image/webp;base64,' + readFileSync(new URL(`images/scene-${i}.webp`, root)).toString('base64')
  ));

  for (const id of ['photocard', 'itabag']) {
    const html = bundle(id, {});
    const cspMatch = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    assert.ok(cspMatch, `${id} 缺少 CSP`);
    assert.match(cspMatch[1], /img-src data: blob:/, `${id} 应保留 img-src data: blob:`);

    const stripped = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1></script>');
    const artTags = [...stripped.matchAll(/<img\b[^>]*class="[^"]*\bart-source\b[^"]*"[^>]*>/gi)].map(m => m[0]);
    assert.equal(artTags.length, 4, `${id} 应包含 4 张 art-source 场景图`);

    const foundThumbs = new Set();
    const foundFulls = new Set();
    for (const tag of artTags) {
      const srcMatch = tag.match(/\ssrc="(data:image\/webp;base64,[^"]+)"/);
      assert.ok(srcMatch, `${id} 的 art-source 应内联 data:image/webp;base64 src`);
      foundThumbs.add(srcMatch[1]);

      if (id === 'photocard') {
        const fullMatch = tag.match(/\sdata-full-src="(data:image\/webp;base64,[^"]+)"/);
        assert.ok(fullMatch, 'photocard 的 art-source 应内联 data:image/webp;base64 data-full-src');
        assert.notEqual(fullMatch[1], srcMatch[1], 'photocard 的 data-full-src 应为全尺寸原图而非 400px 缩略图');
        foundFulls.add(fullMatch[1]);
      }
    }

    assert.deepEqual(foundThumbs, expectedThumbs, `${id} 内联的 4 张缩略图应与 images/scene-*-400.webp 一致`);
    if (id === 'photocard') {
      assert.deepEqual(foundFulls, expectedFulls, 'photocard 内联的 4 张全尺寸图应与 images/scene-*.webp 一致');
    }
  }
});

test('builder() 构建期守卫会拦截正文内未内联的相对图片路径，且不误报 <script> 内字符串', () => {
  const root = new URL('../', import.meta.url);
  const baseRead = url => /\.(webp|jpg|png)$/.test(url.pathname)
    ? readFileSync(url).toString('base64')
    : readFileSync(url, 'utf8').replaceAll('\r\n', '\n');

  const withUnbundledSrc = builder(root, url => {
    const content = baseRead(url);
    if (url.pathname.endsWith('/apps/itabag/index.html')) {
      return content.replace('</body>', '<img src="../../images/extra.webp" alt=""></body>');
    }
    return content;
  });
  assert.throws(() => withUnbundledSrc.bundle('itabag', {}), /单文件资源不完整/, '未内联的 <img src> 应在构建期报错');

  const withUnbundledFullSrc = builder(root, url => {
    const content = baseRead(url);
    if (url.pathname.endsWith('/apps/photocard/index.html')) {
      return content.replace('</body>', '<img src="data:image/webp;base64,AA==" data-full-src="../../images/extra.webp" alt=""></body>');
    }
    return content;
  });
  assert.throws(() => withUnbundledFullSrc.bundle('photocard', {}), /单文件资源不完整/, '未内联的 data-full-src 应在构建期报错');

  const withScriptLiteral = builder(root, url => {
    const content = baseRead(url);
    if (url.pathname.endsWith('/apps/itabag/index.html')) {
      return content.replace('</body>', '<script>const sample = \'<img src="../../images/extra.webp" data-full-src="../../images/extra-full.webp">\';</script></body>');
    }
    return content;
  });
  assert.doesNotThrow(() => withScriptLiteral.bundle('itabag', {}), '<script> 内的图片路径字符串不应触发误报');

  const unbundledScriptCases = [
    ["<script src='local-test.js'></script>", '首属性单引号 <script src>'],
    ['<script src = "local-test.js"></script>', '等号两侧含空白的 <script src>'],
    ['<script src=local-test.js></script>', '无引号值的 <script src>'],
    ['<script defer src="local-test.js"></script>', '带 defer 的 <script src>'],
    ['<script type="module" src="local-test.js"></script>', '带 type="module" 的 <script src>']
  ];
  for (const [tag, label] of unbundledScriptCases) {
    const withUnbundledScript = builder(root, url => {
      const content = baseRead(url);
      if (url.pathname.endsWith('/apps/itabag/index.html')) {
        return content.replace('</body>', `${tag}</body>`);
      }
      return content;
    });
    assert.throws(() => withUnbundledScript.bundle('itabag', {}), /单文件资源不完整/, `${label} 应在构建期报错`);
  }
});

test('shijing 与 wardrobe 单文件按需内联 legacy-webview.css，保留 CSP 且全部 16 款无外部 legacy-webview.css 链接', () => {
  const root = new URL('../', import.meta.url);

  for (const id of ALL_PRODUCTS) {
    const html = bundle(id, {});
    assert.doesNotMatch(html, /legacy-webview\.css/i, `${id} 单文件不应残留未内联的 ./legacy-webview.css 引用`);
  }

  for (const id of ['shijing', 'wardrobe']) {
    const html = bundle(id, {});
    const expectedCss = readFileSync(new URL(`apps/${id}/legacy-webview.css`, root), 'utf8').replaceAll('\r\n', '\n');

    const cspMatch = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    assert.ok(cspMatch, `${id} 缺少 CSP`);
    assert.match(cspMatch[1], /default-src 'none'/);
    assert.match(cspMatch[1], /style-src 'unsafe-inline'/);

    assert.ok(html.includes('--aa-ink-amber-paper'), `${id} 单文件应内联 shared/contrast-tokens.css`);

    const scripts = extractScripts(html);
    const legacyScript = scripts.find(({code}) => code.includes("CSS.supports('selector(:has(*))')"));
    assert.ok(legacyScript, `${id} 应保留条件 legacy-webview.css 注入脚本`);
    assert.doesNotMatch(legacyScript.code, /createElement\(\s*['"]link['"]\s*\)/, `${id} 不应动态创建 <link>`);
    assert.match(legacyScript.code, /createElement\(\s*['"]style['"]\s*\)/, `${id} 应动态创建 <style>`);

    const runWithSupports = (cssApi) => {
      const appended = [];
      const doc = {
        createElement(tag) {
          return {tagName: tag.toLowerCase(), textContent: ''};
        },
        head: {
          appendChild(node) {
            appended.push(node);
            return node;
          }
        }
      };
      const win = cssApi === undefined ? {} : {CSS: cssApi};
      const sandbox = {window: win, document: doc};
      if (cssApi !== undefined) sandbox.CSS = cssApi;
      vm.runInNewContext(legacyScript.code, sandbox, {filename: `${id}-legacy-loader.js`});
      return appended;
    };

    // Modern browser: CSS.supports('selector(:has(*))') === true -> must NOT inject legacy CSS
    const modernNodes = runWithSupports({supports: (q) => q === 'selector(:has(*))'});
    assert.equal(modernNodes.length, 0, `${id} 在支持 :has(*) 的现代浏览器中不应注入 legacy-webview.css`);

    // Legacy browser: CSS.supports('selector(:has(*))') === false -> must inject <style> with exact CSS
    const legacyNodes = runWithSupports({supports: () => false});
    assert.equal(legacyNodes.length, 1, `${id} 在不支持 :has(*) 的旧版 WebView 中应注入一个 <style>`);
    assert.equal(legacyNodes[0].tagName, 'style', `${id} 注入节点应为 <style>`);
    assert.equal(legacyNodes[0].textContent, expectedCss, `${id} 注入的 <style> 内容应与 legacy-webview.css 一致`);

    // Very old browser without window.CSS -> must also inject <style>
    const noCssApiNodes = runWithSupports(undefined);
    assert.equal(noCssApiNodes.length, 1, `${id} 在缺少 window.CSS 的环境中也应注入 <style>`);
    assert.equal(noCssApiNodes[0].tagName, 'style');
    assert.equal(noCssApiNodes[0].textContent, expectedCss);
  }
});

test('builder() 支持连字符样式表 <link> 内联并在旧版样式脚本结构变更时报错', () => {
  const root = new URL('../', import.meta.url);
  const baseRead = url => /\.(webp|jpg|png)$/.test(url.pathname)
    ? readFileSync(url).toString('base64')
    : readFileSync(url, 'utf8').replaceAll('\r\n', '\n');

  const withHyphenCss = builder(root, url => {
    if (url.pathname.endsWith('/apps/shijing/extra-theme-2.css')) {
      return '.extra-hyphen-marker{color:#123456}';
    }
    const content = baseRead(url);
    if (url.pathname.endsWith('/apps/shijing/index.html')) {
      return content.replace('</head>', '<link rel="stylesheet" href="./extra-theme-2.css"></head>');
    }
    return content;
  });
  const bundled = withHyphenCss.bundle('shijing', {});
  assert.ok(bundled.includes('<style>.extra-hyphen-marker{color:#123456}</style>'), '连字符样式表链接应被正确内联');

  const withBrokenLegacyLoader = builder(root, url => {
    const content = baseRead(url);
    if (url.pathname.endsWith('/apps/wardrobe/index.html')) {
      return content.replace("l.href='./legacy-webview.css'", "l.href = './legacy-webview.css'; /* changed */");
    }
    return content;
  });
  assert.throws(() => withBrokenLegacyLoader.bundle('wardrobe', {}), /旧版样式兼容脚本未内联/, '未匹配的 legacy-webview.css 加载脚本应在构建期报错');
});

test('kline、shijing、stars 独立包将 Object.keys(localStorage) 改写为 deliveryStore.keys() 且支持备份键枚举', () => {
  function webStorage() {
    const data = new Map();
    return {
      get length() { return data.size; },
      key(i) { return Array.from(data.keys())[i] ?? null; },
      getItem: k => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, String(v)),
      removeItem: k => { data.delete(k); }
    };
  }

  const targets = [
    {id: 'kline', ownedKey: 'chronobazi_records_v1', prefix: 'chronobazi_'},
    {id: 'shijing', ownedKey: 'history_mirror_records_v1', prefix: 'history_mirror_'},
    {id: 'stars', ownedKey: 'astral_tarot_records_v1', prefix: 'astral_tarot_'}
  ];

  for (const {id, ownedKey, prefix} of targets) {
    const cases = [
      {label: 'local', storage: {}, namespace: undefined},
      {label: 'namespaced-local', storage: {}, namespace: `ns-${id}`},
      {label: 'memory', storage: {[`${id}.records`]: 'memory'}, namespace: undefined}
    ];

    for (const {label, storage, namespace} of cases) {
      const html = bundle(id, storage, namespace);

      // 1. Rewritten to deliveryStore.keys() and zero Object.keys(deliveryStore)
      assert.ok(html.includes('deliveryStore.keys()'), `${id} (${label}) 应包含 deliveryStore.keys()`);
      assert.doesNotMatch(
        html,
        /\bObject\.keys\(\s*(?:window\.)?deliveryStore\s*\)/,
        `${id} (${label}) 不应包含 Object.keys(deliveryStore)`
      );
      assert.ok(
        html.includes("deliveryStore.mode==='memory'"),
        `${id} (${label}) 应保留 memory 模式恢复保护`
      );

      // 2. Extract runtime script and the rewritten sishi-backup reader snippet and execute in vm
      const scripts = extractScripts(html);
      const runtimeScript = scripts.find(({code}) => code.includes('globalThis.HZZ = Object.freeze'));
      assert.ok(runtimeScript, `${id} (${label}) 应包含内联 runtime.js`);

      const backupScript = scripts.find(({code}) => code.includes('deliveryStore.keys().filter(e.owns)'));
      assert.ok(backupScript, `${id} (${label}) 应包含改写后的 deliveryStore.keys().filter(e.owns)`);
      const fnMatch = backupScript.code.match(/function ([A-Za-z_$][\w$]*)\(e\)\{let t=deliveryStore\.keys\(\)\.filter\(e\.owns\)\.sort\(\);return Object\.fromEntries\(t\.map\(e=>\[e,deliveryStore\.getItem\(e\)\]\)\)\}/);
      assert.ok(fnMatch, `${id} (${label}) 应能匹配完整的备份键读取函数`);

      const rawLocal = webStorage();
      rawLocal.setItem(`${prefix}other_site_key`, '"from-other-origin"');
      rawLocal.setItem(`hzz-delivery:other-brand:${ownedKey}`, '"from-other-brand"');

      const sandbox = label === 'memory' ? {} : {localStorage: rawLocal};
      vm.runInNewContext(runtimeScript.code, sandbox, {filename: `${id}-${label}-runtime.js`});
      vm.runInNewContext(
        `${fnMatch[0]}; globalThis.__readBackup = ${fnMatch[1]}; globalThis.__store = deliveryStore;`,
        sandbox,
        {filename: `${id}-${label}-backup.js`}
      );

      sandbox.__store.setItem(ownedKey, '{"saved":true}');
      sandbox.__store.setItem('unrelated_key', 'ignored');

      const snapshot = JSON.parse(JSON.stringify(
        sandbox.__readBackup({owns: k => k.startsWith(prefix)})
      ));

      if (label === 'namespaced-local') {
        assert.deepEqual(snapshot, {[ownedKey]: '{"saved":true}'}, `${id} (${label}) 仅应枚举本命名空间内归属键`);
      } else if (label === 'local') {
        assert.deepEqual(
          snapshot,
          {[ownedKey]: '{"saved":true}', [`${prefix}other_site_key`]: '"from-other-origin"'},
          `${id} (${label}) 应枚举本机归属键并兼容旧键`
        );
      } else {
        assert.equal(sandbox.__store.mode, 'memory');
        assert.deepEqual(snapshot, {[ownedKey]: '{"saved":true}'}, `${id} (${label}) 应在 memory 模式下枚举已写入归属键`);
      }
    }
  }
});

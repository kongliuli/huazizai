(() => {
  'use strict';
  if (window.__SHIJING_CATALOG__) return;
  const base = (document.currentScript && document.currentScript.src) || location.href;
  const cache = new Map();

  function loadJson(path, packageKey) {
    const pkg =
      typeof window !== 'undefined' &&
      window.__MIRROR_PACKAGE__ &&
      window.__MIRROR_PACKAGE__.table &&
      window.__MIRROR_PACKAGE__.table[packageKey];
    if (pkg) return Promise.resolve(pkg);

    let pending = cache.get(path);
    if (pending) return pending;

    pending = fetch(new URL(path, base))
      .then((res) => {
        if (!res.ok) throw Error('Failed to load ' + path + ': ' + res.status);
        return res.json();
      })
      .catch((err) => {
        cache.delete(path);
        throw err;
      });
    cache.set(path, pending);
    return pending;
  }

  window.__SHIJING_CATALOG__ = {
    getFiguresIndex: () => loadJson('data/figures/index.json', '/data/figures/index.json'),
    getPortraitCredits: () => loadJson('portraits/credits.json', '/portraits/credits.json'),
  };
})();

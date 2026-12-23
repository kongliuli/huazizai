import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const editionsSource = fs.readFileSync(path.join(__dirname, 'editions.js'), 'utf8');

function createMockImg({ dataSrc = '', src = '', mount = false, themesContainer = null } = {}) {
 const attrs = new Map();
 const dataset = {};
 if (dataSrc) {
  attrs.set('data-src', dataSrc);
  dataset.src = dataSrc;
 }
 return {
  src,
  alt: '',
  dataset,
  classList: { toggle() {}, contains() { return false; }, remove() {} },
  setAttribute(name, value) {
   attrs.set(name, String(value));
   if (name === 'data-src') dataset.src = String(value);
  },
  getAttribute(name) {
   return attrs.has(name) ? attrs.get(name) : null;
  },
  hasAttribute(name) {
   return attrs.has(name);
  },
  removeAttribute(name) {
   attrs.delete(name);
   if (name === 'data-src') delete dataset.src;
  },
  closest(selector) {
   if (selector === '.mount') return mount ? {} : null;
   if (selector === '#themes') return themesContainer;
   return null;
  }
 };
}

function runEditions({ images, withObserver = true }) {
 const lightboxImg = createMockImg();
 const lightbox = {
  scrollTop: 0,
  scrollLeft: 0,
  querySelector(selector) {
   return selector === 'img' ? lightboxImg : null;
  },
  showModal() {},
  close() {}
 };
 const dismiss = {};
 const video = {
  poster: 'poster.webp',
  readyState: 0,
  networkState: 0,
  currentTime: 0,
  pause() {},
  load() {},
  addEventListener() {}
 };

 const document = {
  hidden: false,
  querySelector(selector) {
   if (selector === '#lightbox') return lightbox;
   if (selector === 'video') return video;
   if (selector === '#dismiss') return dismiss;
   return null;
  },
  querySelectorAll(selector) {
   if (selector === 'img[data-src]') {
    return images.filter(im => im.hasAttribute('data-src'));
   }
   return [];
  },
  createElement() {
   return { className: '', textContent: '', setAttribute() {}, remove() {} };
  },
  addEventListener() {}
 };

 let observerCallback = null;
 let observerOptions = null;
 const observed = [];
 const unobserved = [];

 const windowObj = {
  addEventListener() {}
 };

 if (withObserver) {
  windowObj.IntersectionObserver = class MockIntersectionObserver {
   constructor(cb, options) {
    observerCallback = cb;
    observerOptions = options;
   }
   observe(el) {
    observed.push(el);
   }
   unobserve(el) {
    unobserved.push(el);
   }
  };
 }

 const context = vm.createContext({
  window: windowObj,
  document,
  IntersectionObserver: windowObj.IntersectionObserver
 });
 vm.runInContext(editionsSource, context);

 return {
  window: windowObj,
  observed,
  unobserved,
  observerOptions,
  triggerIntersection(entries) {
   assert.ok(observerCallback, 'IntersectionObserver callback should be registered');
   observerCallback(entries);
  }
 };
}

test('hydrates img[data-src] on intersection with 40px rootMargin and skips .mount images', () => {
 const heroImg = createMockImg({ dataSrc: '../../exhibit/film.webp', mount: true });
 const volumeImg = createMockImg({ dataSrc: '../../exhibit/volumes/film.webp' });
 const panelImg = createMockImg({ dataSrc: '../../exhibit/film-1.webp' });

 const env = runEditions({
  images: [heroImg, volumeImg, panelImg],
  withObserver: true
 });

 assert.equal(env.observerOptions.rootMargin, '40px 0px');
 assert.deepEqual(env.observed, [volumeImg, panelImg]);
 assert.equal(volumeImg.src, '');
 assert.equal(panelImg.src, '');
 assert.equal(heroImg.src, '');

 // Non-intersecting entry should not hydrate
 env.triggerIntersection([{ isIntersecting: false, target: volumeImg }]);
 assert.equal(volumeImg.src, '');
 assert.equal(volumeImg.hasAttribute('data-src'), true);
 assert.deepEqual(env.unobserved, []);

 // Intersecting entry hydrates src, removes data-src, and unobserves target
 env.triggerIntersection([{ isIntersecting: true, target: volumeImg }]);
 assert.equal(volumeImg.src, '../../exhibit/volumes/film.webp');
 assert.equal(volumeImg.hasAttribute('data-src'), false);
 assert.equal(volumeImg.dataset.src, undefined);
 assert.deepEqual(env.unobserved, [volumeImg]);
 assert.equal(panelImg.src, '');
});

test('hydrates sibling #themes images when a #themes image intersects', () => {
 const themeImgs = [];
 const themesContainer = {
  querySelectorAll(selector) {
   if (selector === 'img[data-src]') {
    return themeImgs.filter(im => im.hasAttribute('data-src'));
   }
   return [];
  }
 };
 themeImgs.push(
  createMockImg({ dataSrc: './themes/1.webp', themesContainer }),
  createMockImg({ dataSrc: './themes/2.webp', themesContainer })
 );
 const volumeImg = createMockImg({ dataSrc: '../../exhibit/volumes/photocard.webp' });

 const env = runEditions({
  images: [...themeImgs, volumeImg],
  withObserver: true
 });

 env.triggerIntersection([{ isIntersecting: true, target: themeImgs[0] }]);

 assert.equal(themeImgs[0].src, './themes/1.webp');
 assert.equal(themeImgs[1].src, './themes/2.webp');
 assert.equal(themeImgs[0].hasAttribute('data-src'), false);
 assert.equal(themeImgs[1].hasAttribute('data-src'), false);
 assert.equal(volumeImg.src, '');
 assert.deepEqual(env.unobserved, [themeImgs[0], themeImgs[1]]);
});

test('falls back immediately when IntersectionObserver is unavailable', () => {
 const volumeImg = createMockImg({ dataSrc: '../../exhibit/volumes/itabag.webp' });
 const themeImg = createMockImg({ dataSrc: './themes/1.webp' });
 const heroImg = createMockImg({ dataSrc: '../../exhibit/itabag.webp', mount: true });

 runEditions({
  images: [heroImg, themeImg, volumeImg],
  withObserver: false
 });

 assert.equal(themeImg.src, './themes/1.webp');
 assert.equal(themeImg.hasAttribute('data-src'), false);
 assert.equal(volumeImg.src, '../../exhibit/volumes/itabag.webp');
 assert.equal(volumeImg.hasAttribute('data-src'), false);
 assert.equal(heroImg.src, '');
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script=readFileSync(new URL('../return.js',import.meta.url),'utf8');

function runReturn({
  locationHref='https://kongliuli.github.io/huazizai/apps/food/',
  scriptSrc='https://kongliuli.github.io/huazizai/return.js',
  useCurrentScript=true,
  dataRoot=undefined,
  onLine=true,
  innerHeight=800,
  isMobile=false,
  holderTop=120,
}={}){
  const listeners=new Map();
  const listenerOpts=new Map();
  const docListeners=new Map();
  const classes=new Set();
  const timers=new Map();
  let nextTimerId=1;
  const span={textContent:'全部作品'};
  const anchor={
    href:'',
    style:{},
    classList:{
      add:c=>classes.add(c),
      remove:c=>classes.delete(c),
      contains:c=>classes.has(c),
    },
    querySelector:sel=>sel==='span'?span:null,
    setPointerCapture(){},
  };
  let shadowHtml='';
  const shadowRoot={
    get innerHTML(){return shadowHtml},
    set innerHTML(v){
      shadowHtml=String(v);
      const m=shadowHtml.match(/<a\s+href="([^"]*)"/);
      if(m)anchor.href=m[1];
    },
    querySelector:sel=>sel==='a'?anchor:null,
  };
  let appended=null;
  const holder={
    style:{},
    attachShadow(){return shadowRoot},
    getBoundingClientRect(){return {top:holderTop}},
  };
  const scriptEl=scriptSrc===null&&dataRoot===undefined?null:{
    src:scriptSrc??'',
    dataset:dataRoot===undefined?{}:{root:dataRoot},
  };
  const navigator={onLine};
  const document={
    currentScript:useCurrentScript?scriptEl:null,
    querySelector(sel){
      if(sel==='script[src*="return.js"]')return scriptEl;
      return null;
    },
    createElement(tag){
      assert.equal(tag,'div');
      return holder;
    },
    body:{
      appendChild(node){appended=node;return node},
    },
    addEventListener(type,fn){
      docListeners.set(type,fn);
    },
  };
  const context={
    URL,
    location:{href:locationHref},
    navigator,
    document,
    innerHeight,
    matchMedia:query=>({matches:isMobile&&query==='(max-width:700px)'}),
    addEventListener(type,fn,opts){
      listeners.set(type,fn);
      listenerOpts.set(type,opts);
    },
    setTimeout(fn,ms){
      const id=nextTimerId++;
      timers.set(id,{fn,ms});
      return id;
    },
    clearTimeout(id){
      timers.delete(id);
    },
  };
  runInNewContext(script,context);
  return {
    anchor,
    span,
    holder,
    appended,
    shadowHtml,
    listenerOpts,
    timers,
    setOnline(next){
      navigator.onLine=next;
      const fn=listeners.get(next?'online':'offline');
      if(fn)fn();
    },
    setInnerHeight(next){
      context.innerHeight=next;
    },
    setMobile(next){
      isMobile=next;
    },
    dispatchResize(){
      const fn=listeners.get('resize');
      if(fn)fn();
    },
    dispatchScroll(){
      const fn=listeners.get('scroll');
      if(fn)fn();
    },
    flushTimers(maxMs=Infinity){
      for(const [id,t] of [...timers.entries()]){
        if(t.ms<=maxMs){
          timers.delete(id);
          t.fn();
        }
      }
    },
    dispatchDocPointerDown(target){
      const fn=docListeners.get('pointerdown');
      if(fn)fn({target});
    },
  };
}

test('depth-1 subpath (/huazizai/keepsakes/) resolves root from ../return.js',()=>{
  const env=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/keepsakes/',
    scriptSrc:'https://kongliuli.github.io/huazizai/return.js',
  });
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/#works');
  assert.equal(env.span.textContent,'全部作品');
  assert.match(env.shadowHtml,/href="https:\/\/kongliuli\.github\.io\/huazizai\/#works"/);
  env.setOnline(false);
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/pocket/');
  assert.equal(env.span.textContent,'离线作品夹');
  env.setOnline(true);
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/#works');
  assert.equal(env.span.textContent,'全部作品');
});

test('depth-2 subpath (/huazizai/apps/food/) resolves root from ../../return.js',()=>{
  const env=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/apps/food/',
    scriptSrc:'https://kongliuli.github.io/huazizai/return.js',
  });
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/#works');
  env.setOnline(false);
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/pocket/');
});

test('depth-3 subpath (/huazizai/products/pets/personality/) resolves root from ../../../return.js',()=>{
  const env=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/products/pets/personality/',
    scriptSrc:'https://kongliuli.github.io/huazizai/return.js',
  });
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/#works');
  env.setOnline(false);
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/pocket/');
});

test('root hosting resolves /#works and /pocket/ at any depth',()=>{
  const d1=runReturn({
    locationHref:'https://huazizai.example/keepsakes/',
    scriptSrc:'https://huazizai.example/return.js',
  });
  assert.equal(d1.anchor.href,'https://huazizai.example/#works');
  d1.setOnline(false);
  assert.equal(d1.anchor.href,'https://huazizai.example/pocket/');

  const d2=runReturn({
    locationHref:'https://huazizai.example/apps/food/',
    scriptSrc:'https://huazizai.example/return.js',
  });
  assert.equal(d2.anchor.href,'https://huazizai.example/#works');
  d2.setOnline(false);
  assert.equal(d2.anchor.href,'https://huazizai.example/pocket/');
});

test('file:// URLs resolve relative to return.js directory',()=>{
  const d1=runReturn({
    locationHref:'file:///C:/repo/huazizai/keepsakes/index.html',
    scriptSrc:'file:///C:/repo/huazizai/return.js',
  });
  assert.equal(d1.anchor.href,'file:///C:/repo/huazizai/#works');
  d1.setOnline(false);
  assert.equal(d1.anchor.href,'file:///C:/repo/huazizai/pocket/');

  const d2=runReturn({
    locationHref:'file:///C:/repo/huazizai/apps/food/index.html',
    scriptSrc:'file:///C:/repo/huazizai/return.js',
  });
  assert.equal(d2.anchor.href,'file:///C:/repo/huazizai/#works');
  d2.setOnline(false);
  assert.equal(d2.anchor.href,'file:///C:/repo/huazizai/pocket/');
});

test('data-root override takes precedence over scriptEl.src',()=>{
  const withSlash=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/apps/food/',
    scriptSrc:'https://kongliuli.github.io/other/return.js',
    dataRoot:'/custom-root/',
  });
  assert.equal(withSlash.anchor.href,'https://kongliuli.github.io/custom-root/#works');
  withSlash.setOnline(false);
  assert.equal(withSlash.anchor.href,'https://kongliuli.github.io/custom-root/pocket/');

  const withoutSlash=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/keepsakes/',
    scriptSrc:'https://kongliuli.github.io/other/return.js',
    dataRoot:'/custom-root',
  });
  assert.equal(withoutSlash.anchor.href,'https://kongliuli.github.io/custom-root/#works');
  withoutSlash.setOnline(false);
  assert.equal(withoutSlash.anchor.href,'https://kongliuli.github.io/custom-root/pocket/');

  const relativeRoot=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/a/b/c/index.html',
    scriptSrc:'https://kongliuli.github.io/other/return.js',
    dataRoot:'../../../',
  });
  assert.equal(relativeRoot.anchor.href,'https://kongliuli.github.io/huazizai/#works');
});

test('falls back to querySelector when document.currentScript is null',()=>{
  const env=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/keepsakes/',
    scriptSrc:'https://kongliuli.github.io/huazizai/return.js',
    useCurrentScript:false,
  });
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/#works');
  env.setOnline(false);
  assert.equal(env.anchor.href,'https://kongliuli.github.io/huazizai/pocket/');
});

test('falls back to ../../ when script element is unavailable and handles malformed URLs safely',()=>{
  const noScript=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/apps/food/',
    scriptSrc:null,
  });
  assert.equal(noScript.anchor.href,'https://kongliuli.github.io/huazizai/#works');
  noScript.setOnline(false);
  assert.equal(noScript.anchor.href,'https://kongliuli.github.io/huazizai/pocket/');

  const badRoot=runReturn({
    locationHref:'https://kongliuli.github.io/huazizai/keepsakes/',
    scriptSrc:'https://kongliuli.github.io/huazizai/return.js',
    dataRoot:'http://[::1',
  });
  assert.equal(badRoot.anchor.href,'https://kongliuli.github.io/huazizai/#works');

  const badSrcAndLocation=runReturn({
    locationHref:'not a valid url',
    scriptSrc:'http://[::1',
    dataRoot:'http://[::1',
    onLine:false,
  });
  assert.equal(badSrcAndLocation.anchor.href,'../../pocket/');
  assert.equal(badSrcAndLocation.span.textContent,'离线作品夹');
});

test('mobile CSS renders slim 12px edge-peeking handle with 8px scroll recede and >=46x44px expanded pill while preserving desktop placement',()=>{
  const env=runReturn();
  assert.match(env.shadowHtml,/:host\{[^}]*z-index:9999;right:0;top:max\(96px,27vh\)/);
  assert.match(env.shadowHtml,/a\{[^}]*min-width:32px;min-height:36px/);
  assert.match(env.shadowHtml,/@media\(max-width:700px\)\{:host\{top:auto;bottom:calc\(92px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.match(env.shadowHtml,/@media\(max-width:700px\)\{[^}]*\}a\{[^}]*width:24px;[^}]*height:44px;margin-right:-12px;padding:0 12px 0 0/);
  assert.match(env.shadowHtml,/a::before\{[^}]*width:3px;height:18px/);
  assert.match(env.shadowHtml,/a\.receding:not\(\.open\):not\(:focus-visible\)\{margin-right:-16px;padding:0 16px 0 0;opacity:\.45\}/);
  assert.match(env.shadowHtml,/a:focus-visible,a\.open\{width:auto;min-width:46px;height:44px;margin-right:0;padding:0 12px;[^}]*background:#fffdf5f2/);
  assert.match(env.shadowHtml,/a:focus-visible\{outline:2px solid #9e4b1f;outline-offset:2px\}/);
});

test('mobile scroll listener is passive, folds open pill, toggles receding state, and restores after idle debounce',()=>{
  const env=runReturn({innerHeight:844,isMobile:true,holderTop:708});
  assert.equal(env.listenerOpts.get('scroll')?.passive,true);

  let prevented=false;
  env.anchor.onclick({detail:1,preventDefault(){prevented=true}});
  assert.equal(prevented,true);
  assert.equal(env.anchor.classList.contains('open'),true);

  env.dispatchScroll();
  assert.equal(env.anchor.classList.contains('open'),false);
  assert.equal(env.anchor.classList.contains('receding'),true);

  env.flushTimers(250);
  assert.equal(env.anchor.classList.contains('receding'),false);

  env.dispatchScroll();
  assert.equal(env.anchor.classList.contains('receding'),true);
  let secondPrevented=false;
  env.anchor.onclick({detail:1,preventDefault(){secondPrevented=true}});
  assert.equal(secondPrevented,true);
  assert.equal(env.anchor.classList.contains('open'),true);
  assert.equal(env.anchor.classList.contains('receding'),false);

  let navPrevented=false;
  env.anchor.onclick({detail:1,preventDefault(){navPrevented=true}});
  assert.equal(navPrevented,false);

  const desktop=runReturn({innerHeight:800,isMobile:false});
  desktop.dispatchScroll();
  assert.equal(desktop.anchor.classList.contains('receding'),false);
});

test('mobile tap-to-expand, outside-tap collapse, vertical drag, and viewport resize clamping work as expected',()=>{
  const env=runReturn({innerHeight:844,isMobile:true,holderTop:708});

  let prevented=false;
  env.anchor.onclick({detail:1,preventDefault(){prevented=true}});
  assert.equal(prevented,true);
  assert.equal(env.anchor.classList.contains('open'),true);

  env.dispatchDocPointerDown({});
  assert.equal(env.anchor.classList.contains('open'),false);

  env.dispatchResize();
  assert.equal(env.holder.style.top,undefined);

  env.anchor.onpointerdown({button:0,clientY:720,pointerId:1});
  env.anchor.onpointermove({clientY:760});
  assert.equal(env.holder.style.bottom,'auto');
  assert.equal(env.holder.style.top,'748px');
  env.anchor.onlostpointercapture();

  env.setInnerHeight(600);
  env.dispatchResize();
  assert.equal(env.holder.style.top,'550px');

  env.holder.style.top='-20px';
  env.dispatchResize();
  assert.equal(env.holder.style.top,'8px');
});

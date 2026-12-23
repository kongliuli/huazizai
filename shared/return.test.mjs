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
  const docListeners=new Map();
  const classes=new Set();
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
    addEventListener(type,fn){
      listeners.set(type,fn);
    },
    setTimeout,
    clearTimeout,
  };
  runInNewContext(script,context);
  return {
    anchor,
    span,
    holder,
    appended,
    shadowHtml,
    setOnline(next){
      navigator.onLine=next;
      const fn=listeners.get(next?'online':'offline');
      if(fn)fn();
    },
    setInnerHeight(next){
      context.innerHeight=next;
    },
    dispatchResize(){
      const fn=listeners.get('resize');
      if(fn)fn();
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

test('mobile CSS lifts return tab above fixed bottom bars while preserving desktop placement and touch target',()=>{
  const env=runReturn();
  assert.match(env.shadowHtml,/:host\{[^}]*z-index:9999;right:0;top:max\(96px,27vh\)/);
  assert.match(env.shadowHtml,/@media\(max-width:700px\)\{:host\{top:auto;bottom:calc\(92px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.match(env.shadowHtml,/@media\(max-width:700px\)\{[^}]*\}a\{[^}]*min-width:30px;width:30px;[^}]*height:44px/);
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

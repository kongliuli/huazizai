import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {bundle} from './pack.mjs';

const script=readFileSync(new URL('./runtime.js',import.meta.url),'utf8');
function load(storage={},context={}){
  context.HZZ_PROFILE={...context.HZZ_PROFILE,storage};
  runInNewContext(script,context);
  return context.HZZ;
}
function store(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>{data.delete(k)}};
}
test('每项独立选择。临时数据不触碰同名本机记录',()=>{
  const localStorage=store(),bridge=store();
  const api=load({'tools.pins':'host','tools.recent':'memory'},{localStorage,HZZ_HOST:{storage:()=>bridge}});
  localStorage.setItem('hzz:recent','[7]');
  api.storage('tools.recent').setItem('hzz:recent','[4]');
  api.storage('tools.pins').setItem('hzz:pins','[8]');
  api.storage('tools.2').setItem('hzz:quotes-v1','[]');
  assert.equal(api.storage('tools.recent').getItem('hzz:recent'),'[4]');
  assert.equal(localStorage.getItem('hzz:recent'),'[7]');
  assert.equal(bridge.getItem('hzz:pins'),'[8]');
  assert.equal(localStorage.getItem('hzz:quotes-v1'),'[]');
});
test('禁用本地存储时隔离会话，配额耗尽时报告写入失败',()=>{
  const context={get localStorage(){throw Error('blocked')}};
  const api=load({},context);
  assert.equal(api.storage('tools.pins').mode,'memory');
  const localStorage=store();
  localStorage.setItem('key','original');
  localStorage.setItem=()=>{throw Error('quota')};
  const db=load({},{localStorage}).storage('tools.2');
  assert.throws(()=>db.setItem('key','new'),/quota/);
  assert.equal(db.getItem('key'),'original');
});
test('宿主禁止写入时不把内容切换至本机',()=>{
  const localStorage=store(),driver=store();
  driver.setItem=()=>false;
  const api=load({a:'host'},{localStorage,HZZ_HOST:{storage:()=>driver}});
  assert.throws(()=>api.storage('a').setItem('key','secret'));
  assert.equal(localStorage.getItem('key'),null);
});
test('离开时资源只回收一次，入口不能重复注册',()=>{
  const reg=load().registry();
  let calls=0;
  reg.register(1,()=>()=>calls++);
  assert.throws(()=>reg.register(1,()=>{}));
  reg.open(1,{});reg.leave();reg.leave();
  assert.equal(calls,1);
});
test('两类单文件不依赖外部脚本，标准工具箱与源码一致',()=>{
  for(const id of ['tools','photocard','itabag']){
    const html=bundle(id);
    assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+stylesheet/i);
    if(id==='tools')assert.equal(html,readFileSync(new URL('../tools/化自在工具箱.html',import.meta.url),'utf8').replaceAll('\r\n','\n'));
  }
});
test('取景框在旋转后按显示方向计算偏移，留白不受缩放影响',()=>{
  const calls=[];
  const ctx=new Proxy({}, {get:(_,name)=>(...args)=>calls.push([name,...args])});
  const image={width:600,height:200};
  load().drawImageFrame(ctx,image,0,0,200,200,{rotation:90,y:100});
  assert.equal(calls.filter(x=>x[0]==='translate')[1][2],-200);
  assert.equal(calls.at(-1)[0],'restore');
  load().drawImageFrame(ctx,image,0,0,300,300,{fit:'pad',zoom:250});
  assert.deepEqual(calls.at(-2).slice(-4),[-150,-50,300,100]);
});
test('工程文件检查归属、版本、容量和内容摘要',async()=>{
  const {webcrypto}=await import('node:crypto');
  const api=load({},{crypto:webcrypto,TextEncoder,Blob});
  const codec=api.projectFile('photocard',1,v=>typeof v?.name==='string',1024);
  const file=await codec.encode({name:'雪'});
  assert.equal((await codec.decode(file)).name,'雪');
  const original=JSON.parse(await file.text());
  for(const change of [{product:'fan'},{version:2},{payload:{name:'雨'}}]){
    await assert.rejects(codec.decode(new Blob([JSON.stringify({...original,...change})])));
  }
  await assert.rejects(codec.decode(new Blob(['{'])));
  await assert.rejects(codec.encode({name:'x'.repeat(1024)}));
});
test('小卡与痛包共享同一套插画，作品夹内每个包都能独立取用',()=>{
  const source=readFileSync(new URL('./editions.js',import.meta.url),'utf8');
  const window={};
  runInNewContext(source,{window});
  const {prints}=window.HZZEditions;
  assert.equal(new Set(prints.map(item=>item.name)).size,prints.length);
  assert.ok(prints.length>=8);
  for(const item of prints){
    for(const key of ['titles','sub','layout'])assert.equal(item[key].length,4);
    assert.equal(item.ink.length,5);
  }
  const self={};
  runInNewContext(readFileSync(new URL('../pocket/collection.js',import.meta.url),'utf8'),{self});
  for(const id of ['photocard','itabag']){
    const pack=self.HZZ_PACKS.find(entry=>entry.id===id);
    assert.ok(pack.files.includes('shared/editions.js'));
    assert.ok(bundle(id).includes('window.HZZEditions='));
  }
});
test('撤销容量、重做分支及清空',()=>{
  const h=load().history(2);
  h.record('A');h.record('B');h.record('C');
  assert.equal(h.undo('D'),'C');
  assert.equal(h.undo('C'),'B');
  assert.equal(h.canUndo,false);
  assert.equal(h.redo('B'),'C');
  h.record('C');
  assert.equal(h.canRedo,false);
  h.clear();
  assert.equal(h.canUndo,false);
});
test('移动图层或页面只改变顺序，保留原快照与对象',()=>{
 const {reorder}=load();
 const rows=[{}, {}, {}, {}];
 const moved=reorder(rows,0,3);
 assert.equal(moved[3],rows[0]);
 assert.equal(moved[1],rows[2]);
 assert.deepEqual(reorder(moved,3,0),rows);
 for(const bad of [-1,4,1.5,NaN])assert.throws(()=>reorder(rows,1,bad));
});
test('作品集保留旧键，拦截过期覆盖、损坏记录和重复编号',()=>{
 const localStorage=store(),api=load({},{localStorage});
 const legacy={id:'old',time:1,name:'旧作品'};
 localStorage.setItem('book',JSON.stringify([legacy]));
 const book=api.recordStore(api.storage('test'),'book',2,v=>typeof v.name==='string');
 const previous=book.read()[0];
 book.save({name:'新版本'},previous);
 assert.throws(()=>book.save({name:'过期'},previous));
 assert.throws(()=>book.remove(previous));
 assert.throws(()=>book.append([legacy],JSON.stringify(book.read())));
 assert.equal(book.read()[0].name,'新版本');
 book.save({name:'第二份'});
 assert.throws(()=>book.save({name:'第三份'}));
 localStorage.setItem('book','{');
 assert.throws(()=>book.save({name:'损坏'}));
 assert.equal(localStorage.getItem('book'),'{');
});
test('调色保持透明度，支持旧作品，拒绝未知参数',()=>{
 const api=load();
 const original=new Uint8ClampedArray([255,0,0,171]);
 const data=original.slice();
 api.tonePixels(data,undefined);
 api.tonePixels(data,{preset:'warm',amount:0});
 assert.deepEqual(data,original);
 api.tonePixels(data,{preset:'ink',amount:100});
 assert.deepEqual([...data],[54,54,54,171]);
 for(const t of [null,{preset:'sepia',amount:0},{preset:'ink',amount:-1},{preset:'cool',amount:101}]){
  assert.throws(()=>api.tonePixels(data,t));
 }
 for(const preset of ['warm','cool','soft']){
  const pixels=new Uint8ClampedArray([128,128,128,10]);
  api.tonePixels(pixels,{preset,amount:50});
  assert.equal(pixels[3],10);
  assert.notEqual(pixels[0],pixels[2]);
 }
});
import {compile,verify} from './delivery.mjs';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('交付策略不接受未知、跨产品或重复配置',()=>{
 const cfg=JSON.parse(readFileSync(new URL('./example-tools.json',import.meta.url),'utf8'));
 assert.deepEqual([...compile(cfg).keys()],['index.html','tools.html','manifest.json']);
 for(const change of [{products:[]},{products:[{id:'tools'},{id:'tools'}]},{products:[{id:'other'}]},
  {products:[{id:'tools',storage:{'photocard.sets':'memory'}}]},{brand:'<x>'},{namespace:'../test'},{accent:'red'}])
  assert.throws(()=>compile({...cfg,...change}));
});
test('供应商存储前缀隔离并保留原站点旧键',()=>{
 const localStorage=store();
 const get=namespace=>load({},{localStorage,HZZ_PROFILE:{namespace}}).storage('tools.pins');
 localStorage.setItem('pins','existing');
 get('a').setItem('pins','A');
 get('b').setItem('pins','B');
 get('b').removeItem('pins');
 assert.equal(get('a').getItem('pins'),'A');
 assert.equal(localStorage.getItem('pins'),'existing');
});
test('只产出所选文件，篡改和多余文件均不能通过复核',()=>{
 const cfg=JSON.parse(readFileSync(new URL('./example-studio.json',import.meta.url),'utf8'));
 const dir=mkdtempSync(join(tmpdir(),'hzz-delivery-')),files=compile(cfg);
 assert.deepEqual([...files.keys()],['index.html','photocard.html','itabag.html','manifest.json']);
 for(const [name,content] of files)writeFileSync(join(dir,name),content);
 verify(dir,cfg);
 writeFileSync(join(dir,'index.html'),'changed');
 assert.throws(()=>verify(dir,cfg));
 writeFileSync(join(dir,'index.html'),files.get('index.html'));
 writeFileSync(join(dir,'extra.txt'),'extra');
 assert.throws(()=>verify(dir,cfg));
});
import {catalog} from './pack.mjs';
test('单款交付保留稳定编号，排除其他注册入口、模板及记录键',()=>{
 assert.equal(catalog.length,30);
 for(const t of catalog){
  const html=bundle('tools',{},'test',[t.id]);
  const entries=[...html.matchAll(/^  (?:register|tool|records)\((\d+),/gm)].map(m=>Number(m[1]));
  assert.deepEqual(entries,[t.id]);
  const included=JSON.parse(html.match(/const toolCatalog=(\[.*\]);/)[1]);
  assert.deepEqual(included,[t]);
  for(const [id,phrase] of [[21,'搜索箱号'],[23,'备足两周'],[24,'全部食材'],[18,'两天轻装出差']])
   assert.equal(html.includes(phrase),id===t.id);
  if(t.id!==2)assert.ok(!html.includes('quotes-v1'));
 }
});
test('多工具交付拒绝错误编号、未选存储和单款收藏配置',()=>{
 const cfg=JSON.parse(readFileSync(new URL('./example-study.json',import.meta.url),'utf8'));
 const run=(toolIds,storage={})=>compile({...cfg,products:[{id:'tools',toolIds,storage}]});
 for(const ids of [[],[1,1],[31],['1'],[null]])assert.throws(()=>run(ids));
 assert.throws(()=>run([5,14],{'tools.25':'memory'}));
 assert.throws(()=>run([26],{'tools.pins':'memory'}));
 const html=compile(cfg).get('tools.html');
 assert.deepEqual([...html.matchAll(/^  (?:register|tool|records)\((\d+),/gm)].map(m=>Number(m[1])),[5,14,25]);
});
test('互动交付仅连接所选分支，78 幅牌画随包加载',()=>{
  const cfg=JSON.parse(readFileSync(new URL('./example-interactive.json',import.meta.url),'utf8'));
  const files=compile(cfg),home=files.get('tongpin.html');
  for(const id of ['quiz','pair']){
    assert.ok(home.includes('href="'+id+'.html"'));
    assert.ok(!bundle('tongpin').includes('href="'+id+'.html"'));
  }
  assert.equal((files.get('starwhisper.html').match(/"[^"]+":"data:image\/webp;base64,/g)||[]).length,78);
  assert.ok(!files.get('pair.html').includes('window.deliveryStore'));
});
test('探索包裁剪天气查询并保留人物分片、图源和本地恢复保护',()=>{
 const cfg=JSON.parse(readFileSync(new URL('./example-explore.json',import.meta.url),'utf8'));
 const files=compile(cfg);
 for(const id of ['stars','shijing','wardrobe']){
  const page=files.get(id+'.html');
  assert.ok(page.includes('临时模式不支持重载恢复'));
  assert.ok(!page.includes('api.open-meteo.com'));
 }
 assert.ok(files.get('shijing.html').includes('window.__MIRROR_PACKAGE__='));
 assert.ok(files.get('stars.html').includes('id="art-credits"'));
});

test('四张小卡 ZIP 的文件名、目录偏移、CRC 和二进制内容一致',async()=>{
 const window={};
 runInNewContext(readFileSync(new URL('./archive.js',import.meta.url),'utf8'),{window,TextEncoder,Uint8Array,Blob});
 const files=new Map(Array.from({length:4},(_,i)=>['card-0'+(i+1)+'.png',Buffer.from('123456789'.slice(i))]));
 const bytes=Buffer.from(await window.HZZArchive.zip(files).arrayBuffer());
 const end=bytes.length-22;
 assert.equal(bytes.readUInt32LE(end),0x06054b50);
 assert.equal(bytes.readUInt16LE(end+10),4);
 let pos=bytes.readUInt32LE(end+16);
 for(const [name,data] of files){
  assert.equal(bytes.readUInt32LE(pos),0x02014b50);
  const start=bytes.readUInt32LE(pos+42);
  assert.equal(bytes.readUInt32LE(start),0x04034b50);
  assert.equal(bytes.readUInt32LE(start+14),bytes.readUInt32LE(pos+16));
  if(data.length===9)assert.equal(bytes.readUInt32LE(pos+16),0xcbf43926);
  assert.equal(bytes.subarray(pos+46,pos+46+name.length).toString(),name);
  const body=start+30+name.length;
  assert.deepEqual(bytes.subarray(body,body+bytes.readUInt32LE(pos+20)),data);
  pos+=46+name.length;
 }
 assert.equal(pos,end);
 assert.throws(()=>window.HZZArchive.zip(new Map([['../bad',new Uint8Array()]])));
});

test('痛包自动排版覆盖一至六枚，金属边不相交且所有构图可区分',()=>{
 const source=readFileSync(new URL('../apps/itabag/app.js',import.meta.url),'utf8');
 const layout=runInNewContext(source.slice(source.indexOf('function badgeLayout('),source.indexOf('function applyArrangement('))+';badgeLayout',{L:{win:{x:204,y:500,w:672,h:570}},MIN_R:62,MAX_R:142});
 for(let n=1;n<=6;n++){
  const variants=new Set();
  for(let mode=0;mode<(n===1?1:3);mode++){
   const points=layout(n,mode);
   assert.equal(points.length,n);
   variants.add(JSON.stringify(points));
   for(const a of points){
    assert.ok(a.r>=62&&a.r<=142);
    assert.ok(Math.min(a.x-204,876-a.x,a.y-500,1070-a.y)>a.r*1.04);
    for(const b of points)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>(a.r+b.r)*1.04);
   }
  }
  assert.equal(variants.size,n===1?1:3);
 }
});

test('sha256Hex 在无 crypto.subtle 时与 NIST 向量及 node:crypto 完全一致',async()=>{
  const {createHash,webcrypto}=await import('node:crypto');
  const fallbackNoCrypto=load({},{TextEncoder});
  const fallbackNoSubtle=load({},{crypto:{},TextEncoder});
  const withWebCrypto=load({},{crypto:webcrypto,TextEncoder});
  assert.equal(await fallbackNoCrypto.sha256Hex(''),'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(await fallbackNoCrypto.sha256Hex('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(
    await fallbackNoCrypto.sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );
  const samples=[
    '',
    'abc',
    '化自在·离线校验✨'.repeat(20),
    'a'.repeat(55),
    'a'.repeat(56),
    'a'.repeat(63),
    'a'.repeat(64),
    'a'.repeat(65),
    new Uint8Array(Array.from({length:257},(_,i)=>i&0xff)),
    new Uint8Array([0,1,2,3,4,5,6,7,8,9]).subarray(2,8),
    new Uint8Array([0xff,0x00,0x80,0x7f,0x12,0x34,0x56,0x78]).buffer
  ];
  for(const input of samples){
    const raw=typeof input==='string'?Buffer.from(input,'utf8'):ArrayBuffer.isView(input)?Buffer.from(input.buffer,input.byteOffset,input.byteLength):Buffer.from(input);
    const expected=createHash('sha256').update(raw).digest('hex');
    assert.equal(await fallbackNoCrypto.sha256Hex(input),expected);
    assert.equal(await fallbackNoSubtle.sha256Hex(input),expected);
    assert.equal(await withWebCrypto.sha256Hex(input),expected);
  }
});

test('projectFile 在有/无 crypto.subtle 环境间可互相编解码并拦截篡改',async()=>{
  const {webcrypto}=await import('node:crypto');
  const fallbackApi=load({},{crypto:{},TextEncoder,Blob});
  const webCryptoApi=load({},{crypto:webcrypto,TextEncoder,Blob});
  const validate=v=>typeof v?.name==='string'&&Array.isArray(v?.items);
  const fallbackCodec=fallbackApi.projectFile('photocard',1,validate,4096);
  const webCryptoCodec=webCryptoApi.projectFile('photocard',1,validate,4096);
  const payload={name:'初雪·离线工程',items:[1,2,3,'✨']};

  const fromFallback=await fallbackCodec.encode(payload);
  const fromWebCrypto=await webCryptoCodec.encode(payload);
  assert.equal(await fromFallback.text(),await fromWebCrypto.text());
  assert.equal(JSON.stringify(await fallbackCodec.decode(fromFallback)),JSON.stringify(payload));
  assert.equal(JSON.stringify(await webCryptoCodec.decode(fromFallback)),JSON.stringify(payload));
  assert.equal(JSON.stringify(await fallbackCodec.decode(fromWebCrypto)),JSON.stringify(payload));

  const parsed=JSON.parse(await fromFallback.text());
  await assert.rejects(
    fallbackCodec.decode(new Blob([JSON.stringify({...parsed,payload:{...payload,name:'被修改'}})]))
  );
});

test('storage.keys() 支持 local、命名空间隔离、memory 与 host（含旧版三方法宿主）',()=>{
  function webStorage(){
    const data=new Map();
    return {
      get length(){return data.size;},
      key(i){return Array.from(data.keys())[i]??null;},
      getItem:k=>data.get(k)??null,
      setItem:(k,v)=>data.set(k,String(v)),
      removeItem:k=>{data.delete(k);}
    };
  }

  // 1. local mode (standard length + key(i))
  const local=webStorage();
  local.setItem('chronobazi_legacy','1');
  const localStore=load({},{localStorage:local}).storage('kline.records');
  assert.equal(Object.isFrozen(localStore),true);
  assert.equal(typeof localStore.keys,'function');
  localStore.setItem('chronobazi_main','2');
  const localKeys=localStore.keys();
  assert.deepEqual([...localKeys].sort(),['chronobazi_legacy','chronobazi_main']);
  localKeys.push('mutated');
  assert.equal(localStore.keys().includes('mutated'),false);
  localStore.removeItem('chronobazi_legacy');
  assert.deepEqual([...localStore.keys()],['chronobazi_main']);

  // 2. local mode fallback when minimal mock omits key()
  const minimalLocal={
    existing_key:'yes',
    getItem(k){return Object.hasOwn(this,k)?this[k]:null;},
    setItem(k,v){this[k]=String(v);},
    removeItem(k){delete this[k];}
  };
  const minimalStore=load({},{localStorage:minimalLocal}).storage('stars.records');
  minimalStore.setItem('astral_tarot_1','ok');
  assert.ok(minimalStore.keys().includes('existing_key'));
  assert.ok(minimalStore.keys().includes('astral_tarot_1'));

  // 3. namespaced local mode enforces hzz-delivery:<space>: isolation and strips prefix
  const sharedLocal=webStorage();
  sharedLocal.setItem('chronobazi_site','site');
  const alpha=load({},{localStorage:sharedLocal,HZZ_PROFILE:{namespace:'alpha'}}).storage('kline.records');
  const beta=load({},{localStorage:sharedLocal,HZZ_PROFILE:{namespace:'beta'}}).storage('kline.records');
  alpha.setItem('chronobazi_a1','A1');
  alpha.setItem('chronobazi_a2','A2');
  beta.setItem('chronobazi_b1','B1');
  assert.deepEqual([...alpha.keys()].sort(),['chronobazi_a1','chronobazi_a2']);
  assert.deepEqual([...beta.keys()],['chronobazi_b1']);
  alpha.removeItem('chronobazi_a1');
  assert.deepEqual([...alpha.keys()],['chronobazi_a2']);
  const unnamespaced=load({},{localStorage:sharedLocal}).storage('kline.records');
  assert.ok(unnamespaced.keys().includes('chronobazi_site'));
  assert.ok(unnamespaced.keys().includes('hzz-delivery:alpha:chronobazi_a2'));

  // 4. memory mode (unnamespaced and namespaced)
  const memStore=load({'kline.records':'memory'},{}).storage('kline.records');
  assert.equal(memStore.mode,'memory');
  assert.deepEqual([...memStore.keys()],[]);
  memStore.setItem('chronobazi_m1','M1');
  memStore.setItem('chronobazi_m2','M2');
  assert.deepEqual([...memStore.keys()].sort(),['chronobazi_m1','chronobazi_m2']);
  memStore.removeItem('chronobazi_m1');
  assert.deepEqual([...memStore.keys()],['chronobazi_m2']);

  const memNs=load({'kline.records':'memory'},{HZZ_PROFILE:{namespace:'brand-x'}}).storage('kline.records');
  memNs.setItem('chronobazi_x','X');
  assert.deepEqual([...memNs.keys()],['chronobazi_x']);

  // 5. host mode: driver.keys() valid array of strings + namespace filtering
  const hostData=new Map([
    ['raw_other','0'],
    ['hzz-delivery:partner:history_mirror_1','1'],
    ['hzz-delivery:other:history_mirror_2','2']
  ]);
  const hostWithKeys={
    getItem:k=>hostData.get(k)??null,
    setItem:(k,v)=>hostData.set(k,v),
    removeItem:k=>hostData.delete(k),
    keys:()=>Array.from(hostData.keys())
  };
  const hostNsStore=load({'shijing.records':'host'},{
    HZZ_PROFILE:{namespace:'partner'},
    HZZ_HOST:{storage:()=>hostWithKeys}
  }).storage('shijing.records');
  assert.deepEqual([...hostNsStore.keys()],['history_mirror_1']);
  hostNsStore.setItem('history_mirror_3','3');
  assert.deepEqual([...hostNsStore.keys()].sort(),['history_mirror_1','history_mirror_3']);

  // 6. host mode: driver.keys() rejects async / false / non-string-array returns
  for(const badReturn of [false, Promise.resolve(['a']), 'not-array', ['ok', 123], null]){
    const badHost={...store(),keys:()=>badReturn};
    const badStore=load({'a':'host'},{HZZ_HOST:{storage:()=>badHost}}).storage('a');
    assert.throws(()=>badStore.keys());
  }

  // 7. host mode: driver.length + driver.key(i) fallback
  const hostIndexed=webStorage();
  hostIndexed.setItem('hzz-delivery:host-idx:k1','v1');
  hostIndexed.setItem('unrelated','v2');
  const hostIdxStore=load({'a':'host'},{
    HZZ_PROFILE:{namespace:'host-idx'},
    HZZ_HOST:{storage:()=>hostIndexed}
  }).storage('a');
  assert.deepEqual([...hostIdxStore.keys()],['k1']);

  // 8. host mode: legacy 3-method host driver returns [] safely
  const legacyHost=store();
  legacyHost.setItem('k','v');
  const legacyHostStore=load({'a':'host'},{HZZ_HOST:{storage:()=>legacyHost}}).storage('a');
  assert.deepEqual([...legacyHostStore.keys()],[]);
});


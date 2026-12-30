import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash, randomUUID} from 'node:crypto';

const archiveSource=readFileSync(new URL('../pocket/archive.js',import.meta.url),'utf8');
const worksSourceCode=readFileSync(new URL('../pocket/works.js',import.meta.url),'utf8');
const storageSourceCode=readFileSync(new URL('../pocket/storage.js',import.meta.url),'utf8');

const VALID_PNG='data:image/png;base64,iVBORw0KGgo=';
const VALID_JPEG='data:image/jpeg;base64,/9j/4AAQSkZJRg==';
const BAD_PNG='data:image/png;base64,not valid base64!@#';
const BAD_JPEG='data:image/jpeg;base64,not valid base64!@#';

function sha256(value){
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function makeArchive(items){
  const body={format:'huazizai-works-v1',items};
  return JSON.stringify({body,sha256:sha256(body)});
}

function makeItabag(overrides={}){
  return {
    type:'itabag',
    work:{
      name:'春游痛包',
      time:1700000000000,
      bow:2,
      charm:4,
      bagIdx:0,
      clothIdx:1,
      design:3,
      badges:[{x:200,y:300,r:80,rot:5,tone:{preset:'warm',amount:40},png:VALID_PNG}],
      ...overrides
    }
  };
}

function makePhotocard(overrides={}){
  const frame=(i,extra={})=>({
    title:'题字'+i,
    sub:'副题'+i,
    seal:'印',
    layout:i%4,
    zoom:120,
    x:10,
    y:-10,
    mirror:false,
    tone:{preset:'soft',amount:25},
    picture:i===0?VALID_JPEG:null,
    ...extra
  });
  return {
    type:'photocard',
    work:{
      name:'山风小卡',
      time:1700000001000,
      paper:'warm',
      cover:VALID_JPEG,
      frames:[frame(0),frame(1),frame(2),frame(3)],
      ...overrides
    }
  };
}

function makeFilm(overrides={}){
  const tile={data:VALID_JPEG,x:0,y:0,scale:1};
  return {
    type:'film',
    work:{
      name:'夜市底片',
      time:1700000002000,
      layout:0,
      count:4,
      tone:1,
      inDemo:false,
      story:0,
      heading:'夜市',
      ending:1,
      values:['2025','a','b','c','d','e','f'],
      preview:VALID_JPEG,
      tiles:[{...tile},{...tile},{...tile},{...tile}],
      ...overrides
    }
  };
}

function makeElement(tag='div'){
  const el={
    tagName:tag.toUpperCase(),
    children:[],
    textContent:'',
    hidden:false,
    disabled:false,
    checked:false,
    value:'',
    files:[],
    open:true,
    append(...nodes){this.children.push(...nodes)},
    replaceChildren(...nodes){this.children=[...nodes]},
    querySelectorAll(sel){
      if(sel==='button')return this._buttons||[];
      return [];
    },
    click(){}
  };
  return el;
}

function createHarness(options={}){
  const localMap=new Map(Object.entries(options.initialLocal||{}));
  const filmMap=new Map((options.initialFilm||[]).map(row=>[row.id,row]));
  const imageDims=new Map(Object.entries(options.imageDims||{}));

  const localStorage={
    getItem(k){return localMap.has(k)?localMap.get(k):null},
    setItem(k,v){
      if(options.onLocalSetItem)options.onLocalSetItem(k,v,localMap);
      localMap.set(k,String(v));
    },
    removeItem(k){localMap.delete(k)}
  };

  const indexedDB={
    open(){
      const req={};
      queueMicrotask(()=>{
        if(options.idbOpenError!==undefined){
          req.error=options.idbOpenError;
          req.onerror?.();
          return;
        }
        req.result={
          createObjectStore(){},
          close(){},
          transaction(_storeName,_mode){
            const tx={error:null,oncomplete:null,onabort:null};
            const pendingOps=[];
            let aborted=false;
            queueMicrotask(()=>{
              if(aborted)return;
              if(options.onFilmTx&&options.onFilmTx(pendingOps,tx,filmMap)===false){
                tx.onabort?.();
                return;
              }
              for(let i=0;i<pendingOps.length;i++){
                const op=pendingOps[i];
                if(op.kind==='add'){
                  if(filmMap.has(op.row.id)){
                    tx.error=Object.assign(new Error('ConstraintError'),{name:'ConstraintError'});
                    tx.onabort?.();
                    return;
                  }
                  filmMap.set(op.row.id,op.row);
                }else if(op.kind==='get'){
                  op.req.result=filmMap.get(op.id);
                  op.req.onsuccess?.();
                }else if(op.kind==='delete'){
                  filmMap.delete(op.id);
                }
              }
              tx.oncomplete?.();
            });
            return {
              set oncomplete(fn){tx.oncomplete=fn},
              set onabort(fn){tx.onabort=fn},
              get error(){return tx.error},
              objectStore(){
                return {
                  add(row){pendingOps.push({kind:'add',row})},
                  get(id){
                    const req={result:undefined,onsuccess:null,onerror:null};
                    pendingOps.push({kind:'get',id,req});
                    return req;
                  },
                  delete(id){pendingOps.push({kind:'delete',id})}
                };
              }
            };
          }
        };
        req.onsuccess?.();
      });
      return req;
    }
  };

  class MockImage{
    constructor(){this._src='';this.naturalWidth=0;this.naturalHeight=0}
    set src(v){this._src=v}
    get src(){return this._src}
    async decode(){
      const custom=imageDims.get(this._src);
      if(custom){
        this.naturalWidth=custom[0];
        this.naturalHeight=custom[1];
        return;
      }
      if(this._src.startsWith('data:image/png;base64,')){
        this.naturalWidth=192;this.naturalHeight=192;
      }else if(this._src.startsWith('data:image/jpeg;base64,')){
        this.naturalWidth=400;this.naturalHeight=300;
      }else{
        throw new Error('decode failed');
      }
    }
  }

  class MockFileReader{
    readAsDataURL(blob){
      queueMicrotask(()=>{
        const b64=Buffer.from(blob._parts[0]).toString('base64');
        this.result='data:'+blob.type+';base64,'+b64;
        this.onload?.();
      });
    }
  }

  class MockBlob{
    constructor(parts,opts={}){
      this._parts=parts;
      this.type=opts.type||'';
      this.size=parts.reduce((n,p)=>n+(p?.byteLength??p?.length??0),0);
    }
  }

  const els={
    archives:makeElement('details'),
    'archive-status':makeElement('p'),
    'archive-plan':makeElement('div'),
    'archive-rows':makeElement('div'),
    'archive-input':makeElement('input'),
    'pick-works':makeElement('button'),
    'open-archive':makeElement('button'),
    'apply-archive':makeElement('button'),
    'cancel-archive':makeElement('button')
  };
  els['archive-plan'].hidden=true;
  els.archives._buttons=[els['pick-works'],els['open-archive'],els['apply-archive'],els['cancel-archive']];

  const document={
    getElementById:id=>els[id],
    createElement:tag=>makeElement(tag)
  };

  let loadCalls=0;
  const worksSource={
    names:{photocard:'小卡',itabag:'痛包',film:'胶卷底片'},
    library(key){
      const rows=JSON.parse(localStorage.getItem(key)??'[]');
      if(!Array.isArray(rows)||rows.length>6)throw Error('invalid');
      return rows;
    },
    async film(){
      return [...filmMap.values()];
    },
    async load(){loadCalls++}
  };

  const cryptoObj={
    randomUUID:options.randomUUID||(()=>randomUUID())
  };
  const downloads=[];

  const context={
    window:{worksSource},
    document,
    localStorage,
    indexedDB,
    Image:MockImage,
    FileReader:MockFileReader,
    Blob:MockBlob,
    URL:{createObjectURL:blob=>{downloads.push(blob);return 'blob:mock'},revokeObjectURL(){}},
    TextEncoder,
    Uint8Array,
    Uint32Array,
    Int32Array,
    DataView,
    atob:s=>Buffer.from(s,'base64').toString('binary'),
    crypto:cryptoObj,
    setTimeout:(fn,ms)=>{const t=setTimeout(fn,ms);t.unref?.();return t},
    clearTimeout
  };
  context.globalThis=context;
  runInNewContext(archiveSource,context);

  async function importJson(jsonText){
    els['archive-input'].files=[{size:Buffer.byteLength(jsonText),text:async()=>jsonText}];
    await els['archive-input'].onchange();
  }
  async function applySelected(){
    await els['apply-archive'].onclick();
  }
  async function pickWorks(){
    await els['pick-works'].onclick();
  }

  return {
    els,
    localMap,
    filmMap,
    downloads,
    get loadCalls(){return loadCalls},
    importJson,
    applySelected,
    pickWorks
  };
}

test('rejects invalid itabag bow, charm, base64, non-square, and oversized PNG before writing',async()=>{
  const oversizedPng='data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
  const nonSquarePng='data:image/png;base64,iVBORw0KGgoAAAANSUhEUh==';
  const cases=[
    ['bow=99',makeItabag({bow:99})],
    ['bow=-1',makeItabag({bow:-1})],
    ['bow=1.5',makeItabag({bow:1.5})],
    ['charm="bad"',makeItabag({charm:'bad'})],
    ['charm=7',makeItabag({charm:7})],
    ['bad PNG base64',makeItabag({badges:[{x:200,y:300,r:80,rot:0,png:BAD_PNG}]})],
    ['oversized PNG > 640',makeItabag({badges:[{x:200,y:300,r:80,rot:0,png:oversizedPng}]})],
    ['non-square PNG',makeItabag({badges:[{x:200,y:300,r:80,rot:0,png:nonSquarePng}]})]
  ];
  for(const [label,item] of cases){
    const h=createHarness({
      imageDims:{
        [oversizedPng]:[641,641],
        [nonSquarePng]:[200,100]
      }
    });
    // Include a valid photocard first to confirm whole-archive validation fails before any write.
    await h.importJson(makeArchive([makePhotocard(),item]));
    assert.match(h.els['archive-status'].textContent,/未完成。备份内容不完整或格式不支持。/,label);
    assert.equal(h.els['archive-plan'].hidden,true,label);
    assert.equal(h.localMap.size,0,label);
    assert.equal(h.filmMap.size,0,label);
  }
});

test('rejects invalid photocard base64 and > 850px JPEG before writing',async()=>{
  const tallJpeg='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
  const wideJpeg='data:image/jpeg;base64,/9j/4AAQSkZJRgABAg==';
  const base=makePhotocard();
  const cases=[
    ['bad cover base64',makePhotocard({cover:BAD_JPEG})],
    ['bad frame picture base64',makePhotocard({frames:[{...base.work.frames[0],picture:BAD_JPEG},...base.work.frames.slice(1)]})],
    ['cover > 850px',makePhotocard({cover:wideJpeg})],
    ['frame picture > 850px',makePhotocard({frames:[{...base.work.frames[0],picture:tallJpeg},...base.work.frames.slice(1)]})]
  ];
  for(const [label,item] of cases){
    const h=createHarness({
      imageDims:{
        [wideJpeg]:[851,400],
        [tallJpeg]:[400,851]
      }
    });
    await h.importJson(makeArchive([item]));
    assert.match(h.els['archive-status'].textContent,/未完成。备份内容不完整或格式不支持。/,label);
    assert.equal(h.els['archive-plan'].hidden,true,label);
    assert.equal(h.localMap.size,0,label);
  }
});

test('strips unexpected properties via per-type allowlists and preserves duplicate detection',async()=>{
  const bag=makeItabag({extraTop:'drop-me',badges:[{x:200,y:300,r:80,rot:0,tone:{preset:'warm',amount:10,evil:1},png:VALID_PNG,extraBadge:true}]});
  const card=makePhotocard({extraCard:123});
  card.work.frames[0].extraFrame='nope';
  const film=makeFilm({extraFilm:'strip-me'});
  film.work.tiles[0].extraTile='strip-tile';

  const archiveJson=makeArchive([bag,card,film]);
  const h=createHarness();
  await h.importJson(archiveJson);
  assert.match(h.els['archive-status'].textContent,/可新增 3 件，重复 0 件/);
  await h.applySelected();
  assert.match(h.els['archive-status'].textContent,/痛包新增 1 件/);
  assert.match(h.els['archive-status'].textContent,/小卡新增 1 件/);
  assert.match(h.els['archive-status'].textContent,/胶卷底片新增 1 件/);

  const savedBag=JSON.parse(h.localMap.get('huazizai:bag:designs:v1'))[0];
  assert.equal('extraTop' in savedBag,false);
  assert.equal('extraBadge' in savedBag.badges[0],false);
  assert.equal('evil' in savedBag.badges[0].tone,false);
  assert.equal(savedBag.bow,2);
  assert.equal(savedBag.charm,4);

  const savedCard=JSON.parse(h.localMap.get('huazizai:photocard:sets:v1'))[0];
  assert.equal('extraCard' in savedCard,false);
  assert.equal('extraFrame' in savedCard.frames[0],false);

  const savedFilm=[...h.filmMap.values()][0];
  assert.equal('extraFilm' in savedFilm,false);
  assert.equal('extraTile' in savedFilm.tiles[0],false);
  assert.equal(savedFilm.heading,'夜市');
  assert.equal(savedFilm.story,0);

  // Re-importing the exact same archive must detect all 3 as duplicates.
  await h.importJson(archiveJson);
  assert.match(h.els['archive-status'].textContent,/可新增 0 件，重复 3 件/);
});

test('QuotaExceededError rolls back earlier localStorage and IndexedDB writes in the same batch',async()=>{
  const existingFilm={
    id:'existing-film-1',
    version:'v1',
    name:'旧底片',
    time:1699999999000,
    layout:0,
    count:4,
    tone:0,
    values:['2024','a','b','c','d','e','f'],
    preview:new Uint8Array([1,2,3]).buffer,
    tiles:[0,1,2,3].map(()=>({data:new Uint8Array([4,5,6]).buffer,x:0,y:0,scale:1}))
  };
  const priorCard=JSON.stringify([{...makePhotocard({name:'旧小卡'}).work,id:'old-card-1'}]);
  const h=createHarness({
    initialLocal:{'huazizai:photocard:sets:v1':priorCard},
    initialFilm:[existingFilm],
    onLocalSetItem(k){
      if(k==='huazizai:bag:designs:v1'){
        const err=new Error('QuotaExceededError');
        err.name='QuotaExceededError';
        throw err;
      }
    }
  });

  await h.importJson(makeArchive([makeFilm(),makePhotocard(),makeItabag()]));
  assert.match(h.els['archive-status'].textContent,/可新增 3 件/);
  await h.applySelected();

  assert.match(h.els['archive-status'].textContent,/写入失败（痛包：QuotaExceededError），已回滚本次写入。/);
  assert.equal(h.localMap.get('huazizai:photocard:sets:v1'),priorCard);
  assert.equal(h.localMap.has('huazizai:bag:designs:v1'),false);
  assert.deepEqual([...h.filmMap.keys()],['existing-film-1']);
  assert.equal(h.els['archive-plan'].hidden,true);
  assert.ok(h.els.archives._buttons.every(b=>!b.disabled));
});

test('IndexedDB onabort with tx.error === null rolls back localStorage and reports readable error without TypeError',async()=>{
  const h=createHarness({
    onFilmTx(_ops,tx){
      tx.error=null;
      return false;
    }
  });

  await h.importJson(makeArchive([makePhotocard(),makeFilm()]));
  assert.match(h.els['archive-status'].textContent,/可新增 2 件/);
  await h.applySelected();

  assert.match(h.els['archive-status'].textContent,/写入失败（胶卷底片：胶卷底片写入已中止。），已回滚本次写入。/);
  assert.equal(h.localMap.has('huazizai:photocard:sets:v1'),false);
  assert.equal(h.filmMap.size,0);
  assert.equal(h.els['archive-plan'].hidden,true);
  assert.ok(h.els.archives._buttons.every(b=>!b.disabled));
  assert.equal(h.loadCalls,1);
});

test('keeps per-product 6-item capacity skip intact without rolling back other products',async()=>{
  const existingCards=Array.from({length:6},(_,i)=>({...makePhotocard({name:'已有'+i}).work,id:'old-'+i}));
  const h=createHarness({
    initialLocal:{'huazizai:photocard:sets:v1':JSON.stringify(existingCards)}
  });

  await h.importJson(makeArchive([makePhotocard({name:'新小卡'}),makeItabag({name:'新痛包'})]));
  assert.match(h.els['archive-status'].textContent,/可新增 2 件/);
  await h.applySelected();

  assert.match(h.els['archive-status'].textContent,/小卡失败：超过 6 件容量，未写入/);
  assert.match(h.els['archive-status'].textContent,/痛包新增 1 件/);
  assert.equal(JSON.parse(h.localMap.get('huazizai:photocard:sets:v1')).length,6);
  assert.equal(JSON.parse(h.localMap.get('huazizai:bag:designs:v1')).length,1);
});

test('handles ID conflicts safely without overwriting existing records',async()=>{
  const existingBag={...makeItabag({name:'已有痛包'}).work,id:'fixed-id'};
  const h=createHarness({
    initialLocal:{'huazizai:bag:designs:v1':JSON.stringify([existingBag])},
    randomUUID:()=>'fixed-id'
  });

  await h.importJson(makeArchive([makeItabag({name:'冲突痛包'})]));
  assert.match(h.els['archive-status'].textContent,/可新增 1 件/);
  await h.applySelected();

  assert.match(h.els['archive-status'].textContent,/痛包失败：作品编号冲突，请重试/);
  const rows=JSON.parse(h.localMap.get('huazizai:bag:designs:v1'));
  assert.equal(rows.length,1);
  assert.equal(rows[0].name,'已有痛包');
});

test('detects concurrent localStorage changes without overwriting concurrent writes',async()=>{
  const initialBag={...makeItabag({name:'初始痛包'}).work,id:'init-1'};
  const concurrentBag={...makeItabag({name:'并发痛包'}).work,id:'concurrent-1'};
  let reads=0;
  const h=createHarness({
    initialLocal:{'huazizai:bag:designs:v1':JSON.stringify([initialBag])}
  });
  await h.importJson(makeArchive([makeItabag({name:'导入痛包'})]));
  assert.match(h.els['archive-status'].textContent,/可新增 1 件/);

  // Simulate another tab writing to localStorage right after apply-archive reads existing.
  const origGet=h.localMap.get.bind(h.localMap);
  h.localMap.get=k=>{
    if(k==='huazizai:bag:designs:v1'){
      reads++;
      if(reads===2)return JSON.stringify([concurrentBag,initialBag]);
    }
    return origGet(k);
  };
  await h.applySelected();
  assert.match(h.els['archive-status'].textContent,/痛包失败：作品已变化，请重试/);
  const rows=JSON.parse(origGet('huazizai:bag:designs:v1'));
  assert.equal(rows.length,1);
  assert.equal(rows[0].id,'init-1');
});

test('concurrent localStorage append from empty + QuotaExceededError preserves other-window record and reports incomplete rollback',async()=>{
  const otherWindowCard={...makePhotocard({name:'另一标签页'}).work,id:'other-window'};
  const h=createHarness({
    onLocalSetItem(k,_v,localMap){
      if(k==='huazizai:bag:designs:v1'){
        const cur=JSON.parse(localMap.get('huazizai:photocard:sets:v1')||'[]');
        localMap.set('huazizai:photocard:sets:v1',JSON.stringify([otherWindowCard,...cur]));
        const err=new Error('QuotaExceededError');
        err.name='QuotaExceededError';
        throw err;
      }
    }
  });

  await h.importJson(makeArchive([makePhotocard(),makeItabag()]));
  assert.match(h.els['archive-status'].textContent,/可新增 2 件/);
  await h.applySelected();

  assert.match(h.els['archive-status'].textContent,/写入失败（痛包：QuotaExceededError），回滚未完全成功，请检查本机作品。/);
  assert.equal(h.localMap.has('huazizai:photocard:sets:v1'),true);
  const cards=JSON.parse(h.localMap.get('huazizai:photocard:sets:v1'));
  assert.ok(cards.some(c=>c.id==='other-window'),'must preserve concurrent other-window photocard');
  assert.equal(h.localMap.has('huazizai:bag:designs:v1'),false);
});

test('concurrent localStorage modification with pre-existing data + QuotaExceededError preserves concurrent changes and reports incomplete rollback',async()=>{
  const priorCard={...makePhotocard({name:'原有小卡'}).work,id:'prior-card-1'};
  const concurrentCard={...makePhotocard({name:'并发小卡'}).work,id:'concurrent-card-2'};
  const h=createHarness({
    initialLocal:{'huazizai:photocard:sets:v1':JSON.stringify([priorCard])},
    onLocalSetItem(k,_v,localMap){
      if(k==='huazizai:bag:designs:v1'){
        const cur=JSON.parse(localMap.get('huazizai:photocard:sets:v1')||'[]');
        localMap.set('huazizai:photocard:sets:v1',JSON.stringify([concurrentCard,...cur]));
        const err=new Error('QuotaExceededError');
        err.name='QuotaExceededError';
        throw err;
      }
    }
  });

  await h.importJson(makeArchive([makePhotocard({name:'导入小卡'}),makeItabag()]));
  assert.match(h.els['archive-status'].textContent,/可新增 2 件/);
  await h.applySelected();

  assert.match(h.els['archive-status'].textContent,/写入失败（痛包：QuotaExceededError），回滚未完全成功，请检查本机作品。/);
  const cards=JSON.parse(h.localMap.get('huazizai:photocard:sets:v1'));
  assert.ok(cards.some(c=>c.id==='concurrent-card-2'),'must preserve concurrently added photocard');
  assert.ok(cards.some(c=>c.id==='prior-card-1'),'must preserve pre-existing photocard');
  assert.equal(h.localMap.has('huazizai:bag:designs:v1'),false);
});

test('concurrent modification of a film row with the same ID in IndexedDB is not deleted on rollback and reports incomplete rollback',async()=>{
  const h=createHarness({
    onLocalSetItem(k){
      if(k==='huazizai:bag:designs:v1'){
        // Simulate another tab updating the newly written film row with a new version/name.
        for(const [id,row] of h.filmMap.entries()){
          h.filmMap.set(id,{...row,version:'concurrent-version-2',name:'另一标签页修改后的底片'});
        }
        const err=new Error('QuotaExceededError');
        err.name='QuotaExceededError';
        throw err;
      }
    }
  });

  await h.importJson(makeArchive([makeFilm(),makeItabag()]));
  assert.match(h.els['archive-status'].textContent,/可新增 2 件/);
  await h.applySelected();

  assert.match(h.els['archive-status'].textContent,/写入失败（痛包：QuotaExceededError），回滚未完全成功，请检查本机作品。/);
  assert.equal(h.filmMap.size,1,'concurrently modified film row must not be deleted');
  const [savedFilm]=[...h.filmMap.values()];
  assert.equal(savedFilm.version,'concurrent-version-2');
  assert.equal(savedFilm.name,'另一标签页修改后的底片');
  assert.equal(h.localMap.has('huazizai:bag:designs:v1'),false);
});

function makeStoredFilm(overrides={}){
  const jpegBytes=Uint8Array.from(Buffer.from(VALID_JPEG.split(',')[1],'base64')).buffer;
  return {
    id:'film-valid-1',
    version:'v1',
    name:'夜市底片',
    time:1700000002000,
    layout:0,
    count:4,
    tone:1,
    inDemo:false,
    story:0,
    heading:'夜市',
    ending:1,
    values:['2025','a','b','c','d','e','f'],
    preview:jpegBytes,
    tiles:[0,1,2,3].map(()=>({data:jpegBytes,x:0,y:0,scale:1})),
    ...overrides
  };
}

function createStorageHarness(filmRecords){
  const records=[...filmRecords];
  const localMap=new Map();
  const localStorage={
    getItem:k=>localMap.has(k)?localMap.get(k):null,
    setItem:(k,v)=>localMap.set(k,String(v)),
    removeItem:k=>localMap.delete(k)
  };
  const indexedDB={
    open(){
      const req={};
      queueMicrotask(()=>{
        req.result={
          objectStoreNames:{contains:name=>name==='negatives'},
          close(){},
          transaction(){
            const tx={error:null,oncomplete:null,onabort:null,onerror:null};
            const store={
              openCursor(){
                const cursorReq={result:null,onsuccess:null,onerror:null};
                let idx=0;
                const step=()=>{
                  queueMicrotask(()=>{
                    if(idx>=records.length){
                      cursorReq.result=null;
                      cursorReq.onsuccess?.();
                      tx.oncomplete?.();
                      return;
                    }
                    const value=records[idx++];
                    cursorReq.result={value,continue:step};
                    try{
                      cursorReq.onsuccess?.();
                    }catch(err){
                      tx.error=err;
                      tx.onabort?.();
                    }
                  });
                };
                step();
                return cursorReq;
              }
            };
            return {
              set oncomplete(fn){tx.oncomplete=fn},
              set onabort(fn){tx.onabort=fn},
              set onerror(fn){tx.onerror=fn},
              get error(){return tx.error},
              objectStore(){return store}
            };
          }
        };
        req.onsuccess?.();
      });
      return req;
    }
  };
  const worksPanel=makeElement('details');
  worksPanel._controls=[makeElement('input'),makeElement('select'),makeElement('select'),makeElement('button')];
  worksPanel.querySelectorAll=()=>worksPanel._controls;
  const els={
    works:worksPanel,
    'work-list':makeElement('div'),
    'work-count':makeElement('p'),
    volumes:makeElement('details'),
    'volume-list':makeElement('div'),
    'volume-message':makeElement('p'),
    usage:makeElement('details'),
    'usage-rows':makeElement('div'),
    'site-meter':makeElement('meter'),
    'site-usage':makeElement('p'),
    'usage-refresh':makeElement('button'),
    'usage-clean':makeElement('button')
  };
  const document={
    getElementById:id=>els[id],
    createElement:tag=>makeElement(tag)
  };
  const windowObj={HZZ_PACKS:[]};
  const context={
    window:windowObj,
    document,
    localStorage,
    indexedDB,
    caches:{keys:async()=>[],open:async()=>{throw Error('none')}},
    navigator:{storage:{estimate:async()=>({usage:1024,quota:1048576})}},
    location:{href:'http://127.0.0.1/pocket/'},
    URL,
    Blob,
    TextEncoder,
    addEventListener(){},
    setTimeout,
    clearTimeout
  };
  context.globalThis=context;
  runInNewContext(worksSourceCode,context);
  runInNewContext(storageSourceCode,context);
  return {els,records,worksSource:windowObj.worksSource};
}

test('restores valid photocard backup when one local photocard record is malformed while preserving deduplication and malformed row',async()=>{
  const validExisting={...makePhotocard({name:'已有小卡'}).work,id:'card-ok-1'};
  const malformedExisting={id:'card-bad-1',name:'坏掉小卡',time:1700000000500,paper:'warm',cover:VALID_JPEG,frames:null};
  const h=createHarness({
    initialLocal:{'huazizai:photocard:sets:v1':JSON.stringify([validExisting,malformedExisting])}
  });

  await h.importJson(makeArchive([makePhotocard({name:'已有小卡'}),makePhotocard({name:'新小卡'})]));
  assert.match(h.els['archive-status'].textContent,/可新增 1 件，重复 1 件/);
  assert.match(h.els['archive-status'].textContent,/小卡有 1 条异常记录/);
  assert.equal(h.els['archive-plan'].hidden,false);

  await h.applySelected();
  assert.match(h.els['archive-status'].textContent,/小卡新增 1 件/);
  assert.match(h.els['archive-status'].textContent,/已跳过 1 条异常原记录并原样保留/);
  const stored=JSON.parse(h.localMap.get('huazizai:photocard:sets:v1'));
  assert.equal(stored.length,3);
  assert.deepEqual(stored[2],malformedExisting);
  assert.equal(stored[1].id,'card-ok-1');
  assert.equal(stored[0].name,'新小卡');
});

test('restores valid itabag backup when malformed local itabag records exist while preserving deduplication and malformed rows',async()=>{
  const validExisting={...makeItabag({name:'已有痛包'}).work,id:'bag-ok-1'};
  const malformedExisting={id:'bag-bad-1',name:'坏掉痛包',time:1700000000500,bagIdx:0,clothIdx:0,design:0,badges:null};
  const h=createHarness({
    initialLocal:{'huazizai:bag:designs:v1':JSON.stringify([validExisting,malformedExisting,null])}
  });

  await h.importJson(makeArchive([makeItabag({name:'已有痛包'}),makeItabag({name:'新痛包'})]));
  assert.match(h.els['archive-status'].textContent,/可新增 1 件，重复 1 件/);
  assert.match(h.els['archive-status'].textContent,/痛包有 2 条异常记录/);

  await h.applySelected();
  assert.match(h.els['archive-status'].textContent,/痛包新增 1 件/);
  assert.match(h.els['archive-status'].textContent,/已跳过 2 条异常原记录并原样保留/);
  const stored=JSON.parse(h.localMap.get('huazizai:bag:designs:v1'));
  assert.equal(stored.length,4);
  assert.deepEqual(stored[2],malformedExisting);
  assert.equal(stored[3],null);
});

test('restores valid film backup when malformed local film records exist while preserving deduplication and malformed rows',async()=>{
  const validExisting=makeStoredFilm({id:'film-ok-1',name:'夜市底片'});
  const missingTiles={id:'film-bad-1',version:'v-bad',name:'缺失分格',time:1700000002500,layout:0,count:4,tone:1,values:['2025','a','b','c','d','e','f']};
  const badTileData=makeStoredFilm({id:'film-bad-2',version:'v-bad-2',name:'坏图底片',tiles:[{data:null,x:0,y:0,scale:1}]});
  const h=createHarness({
    initialFilm:[validExisting,missingTiles,badTileData]
  });

  await h.importJson(makeArchive([makeFilm({name:'夜市底片'}),makeFilm({name:'新底片'})]));
  assert.match(h.els['archive-status'].textContent,/可新增 1 件，重复 1 件/);
  assert.match(h.els['archive-status'].textContent,/胶卷底片有 2 条异常记录/);

  await h.applySelected();
  assert.match(h.els['archive-status'].textContent,/胶卷底片新增 1 件/);
  assert.match(h.els['archive-status'].textContent,/已跳过 2 条异常原记录并原样保留/);
  assert.equal(h.filmMap.size,4);
  assert.deepEqual(h.filmMap.get('film-bad-1'),missingTiles);
  assert.deepEqual(h.filmMap.get('film-bad-2'),badTileData);
});

test('6-item localStorage capacity check counts malformed existing rows and preserves them untouched',async()=>{
  const existingValid=Array.from({length:5},(_,i)=>({...makePhotocard({name:'已有'+i}).work,id:'old-'+i}));
  const malformed={id:'bad-card',name:'坏小卡',time:1700000000100,frames:'not-an-array'};
  const initialRaw=JSON.stringify([...existingValid,malformed]);
  const h=createHarness({
    initialLocal:{'huazizai:photocard:sets:v1':initialRaw}
  });

  await h.importJson(makeArchive([makePhotocard({name:'超限小卡'}),makeItabag({name:'正常痛包'})]));
  assert.match(h.els['archive-status'].textContent,/可新增 2 件/);
  assert.match(h.els['archive-status'].textContent,/小卡有 1 条异常记录/);

  await h.applySelected();
  assert.match(h.els['archive-status'].textContent,/小卡失败：超过 6 件容量，未写入/);
  assert.match(h.els['archive-status'].textContent,/痛包新增 1 件/);
  assert.equal(h.localMap.get('huazizai:photocard:sets:v1'),initialRaw);
  assert.equal(JSON.parse(h.localMap.get('huazizai:bag:designs:v1')).length,1);
});

test('rollback preserves malformed existing localStorage records untouched after write failure',async()=>{
  const malformed={id:'bad-card',name:'坏小卡',time:1700000000100,frames:null};
  const initialRaw=JSON.stringify([malformed]);
  const h=createHarness({
    initialLocal:{'huazizai:photocard:sets:v1':initialRaw},
    onLocalSetItem(k){
      if(k==='huazizai:bag:designs:v1'){
        const err=new Error('QuotaExceededError');
        err.name='QuotaExceededError';
        throw err;
      }
    }
  });

  await h.importJson(makeArchive([makePhotocard({name:'新小卡'}),makeItabag({name:'新痛包'})]));
  await h.applySelected();
  assert.match(h.els['archive-status'].textContent,/写入失败（痛包：QuotaExceededError），已回滚本次写入。/);
  assert.equal(h.localMap.get('huazizai:photocard:sets:v1'),initialRaw);
  assert.equal(h.localMap.has('huazizai:bag:designs:v1'),false);
});

test('pick-works and export isolate malformed local rows with non-blocking warnings while exporting valid works',async()=>{
  const validCard={...makePhotocard({name:'正常小卡'}).work,id:'card-1'};
  const badCard={id:'card-bad',name:'坏小卡',time:1700000001000,frames:null};
  const validBag={...makeItabag({name:'正常痛包'}).work,id:'bag-1'};
  const badStructBag=null;
  const badValidateBag={...makeItabag({name:'参数超限痛包',bow:99}).work,id:'bag-bad-val'};
  const validFilm=makeStoredFilm({id:'film-1',name:'正常底片'});
  const badFilm={id:'film-bad',version:'v-bad',name:'坏底片',time:1700000002000,count:4,values:['2025','a','b','c','d','e','f']};

  const initialCards=JSON.stringify([validCard,badCard]);
  const initialBags=JSON.stringify([validBag,badStructBag,badValidateBag]);
  const h=createHarness({
    initialLocal:{
      'huazizai:photocard:sets:v1':initialCards,
      'huazizai:bag:designs:v1':initialBags
    },
    initialFilm:[validFilm,badFilm]
  });

  await h.pickWorks();
  // badCard, badStructBag, badFilm are filtered out in pick-works; badValidateBag passes fast structural check and is caught on export.
  assert.equal(h.els['archive-rows'].children.length,4);
  assert.match(h.els['archive-status'].textContent,/可选择 4 件。/);
  assert.match(h.els['archive-status'].textContent,/小卡跳过 1 条异常记录/);
  assert.match(h.els['archive-status'].textContent,/痛包跳过 1 条异常记录/);
  assert.match(h.els['archive-status'].textContent,/胶卷底片跳过 1 条异常记录/);

  await h.applySelected();
  assert.equal(h.downloads.length,1);
  assert.match(h.els['archive-status'].textContent,/已请求下载 3 件作品，请检查文件。/);
  assert.match(h.els['archive-status'].textContent,/痛包跳过 1 条异常记录/);

  const exported=JSON.parse(Buffer.from(h.downloads[0]._parts[0]).toString('utf8'));
  assert.equal(exported.body.format,'huazizai-works-v1');
  assert.equal(exported.sha256,sha256(exported.body));
  assert.deepEqual(exported.body.items.map(i=>i.work.name),['正常小卡','正常痛包','正常底片']);

  // Malformed rows must remain untouched in storage.
  assert.equal(h.localMap.get('huazizai:photocard:sets:v1'),initialCards);
  assert.equal(h.localMap.get('huazizai:bag:designs:v1'),initialBags);
  assert.deepEqual(h.filmMap.get('film-bad'),badFilm);
});

test('film(false, true) and pocket/storage.js measure isolate malformed IndexedDB records and show partial warning instead of 无法读取',async()=>{
  const validFilm=makeStoredFilm({id:'film-ok',name:'正常底片'});
  const missingTiles={id:'film-no-tiles',name:'缺分格',time:1700000003000,preview:new Uint8Array([1,2,3,4]).buffer};
  const badTileEntry={id:'film-bad-tile',name:'坏分格',time:1700000004000,tiles:[{data:new Uint8Array([1,2,3]).buffer},{data:null},null]};
  const nullRecord=null;

  const h=createStorageHarness([validFilm,missingTiles,badTileEntry,nullRecord]);
  const measured=await h.worksSource.film(false,true);
  assert.equal(measured.length,4);
  assert.equal(measured[0].malformed,false);
  assert.ok(measured[0].bytes>0);
  assert.equal(measured[1].malformed,true);
  assert.ok(Number.isFinite(measured[1].bytes)&&measured[1].bytes>0);
  assert.equal(measured[2].malformed,true);
  assert.ok(Number.isFinite(measured[2].bytes)&&measured[2].bytes>=3);
  assert.equal(measured[3].bytes,0);
  assert.equal(measured[3].malformed,true);

  await h.els['usage-refresh'].onclick();
  const rows=h.els['usage-rows'].children.map(div=>div.children.map(c=>c.textContent));
  const filmRow=rows.find(([label])=>label.startsWith('胶卷底片'));
  assert.ok(filmRow,'expected film storage row');
  assert.equal(filmRow[0],'胶卷底片 · 4 份（含 3 份异常记录）');
  assert.notEqual(filmRow[1],'无法读取');
  assert.match(filmRow[1],/(?:B|KiB|MiB)$/);
  // All original IndexedDB records remain untouched.
  assert.equal(h.records.length,4);
  assert.equal(h.records[1],missingTiles);
  assert.equal(h.records[3],null);
});

test('pocket/storage.js renders clean film storage label without warning when all film records are valid',async()=>{
  const h=createStorageHarness([makeStoredFilm({id:'film-ok',name:'正常底片'})]);
  await h.els['usage-refresh'].onclick();
  const rows=h.els['usage-rows'].children.map(div=>div.children.map(c=>c.textContent));
  const filmRow=rows.find(([label])=>label.startsWith('胶卷底片'));
  assert.ok(filmRow,'expected film storage row');
  assert.equal(filmRow[0],'胶卷底片 · 1 份');
  assert.notEqual(filmRow[1],'无法读取');
});

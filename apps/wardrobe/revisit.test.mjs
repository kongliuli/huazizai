import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const revisitSource=readFileSync(new URL('./revisit.js',import.meta.url),'utf8');

function extractShelf(){
 const start=revisitSource.indexOf('function shelf(');
 const end=revisitSource.indexOf('function onRoot(');
 assert.ok(start!==-1&&end>start,'expected shelf() helper in apps/wardrobe/revisit.js');
 return revisitSource.slice(start,end);
}

const validPalette=item=>!!item&&Array.isArray(item.colors)&&item.colors.length===3&&item.colors.every(s=>/^#[\da-f]{6}$/i.test(s))&&Number.isInteger(item.rank)&&item.rank>=0&&item.rank<3;

function createShelf(localStorage,max=20){
 const ctx={localStorage};
 const shelfFn=runInNewContext(`${extractShelf()};shelf;`,ctx);
 return shelfFn('hz_wardrobe_repeat_v1',validPalette,max);
}

function createMemoryStorage(initial={}){
 const map=new Map(Object.entries(initial));
 return {
  getItem:k=>map.get(k)??null,
  setItem:(k,v)=>map.set(k,String(v)),
  removeItem:k=>map.delete(k)
 };
}

test('persisted shelf.put succeeds and returns structured persisted result',()=>{
 const storage=createMemoryStorage();
 const palettes=createShelf(storage);
 const item={colors:['#2C3F56','#8B8E93','#D8E2E9'],rank:0};

 assert.deepEqual(structuredClone(palettes.read()),[]);
 assert.equal(palettes.temporary(),false);

 const res=palettes.put([item]);
 assert.deepEqual(structuredClone(res),{ok:true,persisted:true,message:''});
 assert.equal(palettes.temporary(),false);
 assert.deepEqual(structuredClone(palettes.read()),[item]);
 assert.deepEqual(JSON.parse(storage.getItem('hz_wardrobe_repeat_v1')),[item]);
});

test('persisted shelf.put failure on setItem does not mutate fallback and keeps existing item visible',()=>{
 const item={colors:['#2C3F56','#8B8E93','#D8E2E9'],rank:1};
 const storage=createMemoryStorage({
  hz_wardrobe_repeat_v1:JSON.stringify([item])
 });
 storage.setItem=()=>{throw new Error('QuotaExceededError')};

 const palettes=createShelf(storage);
 assert.deepEqual(structuredClone(palettes.read()),[item]);
 assert.equal(palettes.temporary(),false);

 const res=palettes.put([]);
 assert.equal(res.ok,false);
 assert.equal(res.persisted,false);
 assert.ok(res.message.length>0);
 assert.equal(palettes.temporary(),false);
 assert.deepEqual(structuredClone(palettes.read()),[item]);
});

test('session-only fallback mode (blocked storage on boot) supports add, delete, and undo consistently',()=>{
 const blockedStorage={
  getItem(){throw new Error('SecurityError')},
  setItem(){throw new Error('SecurityError')}
 };
 const palettes=createShelf(blockedStorage);
 const item={colors:['#486350','#DCCCB4','#A8452C'],rank:2};

 assert.deepEqual(structuredClone(palettes.read()),[]);
 assert.equal(palettes.temporary(),true);

 const addRes=palettes.put([item]);
 assert.equal(addRes.ok,true);
 assert.equal(addRes.persisted,false);
 assert.match(addRes.message,/当前页面有效/);
 assert.deepEqual(structuredClone(palettes.read()),[item]);

 const delRes=palettes.put([]);
 assert.equal(delRes.ok,true);
 assert.equal(delRes.persisted,false);
 assert.deepEqual(structuredClone(palettes.read()),[]);

 const undoRes=palettes.put([item]);
 assert.equal(undoRes.ok,true);
 assert.equal(undoRes.persisted,false);
 assert.deepEqual(structuredClone(palettes.read()),[item]);
});

test('max record cap rejects writes without mutating storage or fallback',()=>{
 const storage=createMemoryStorage();
 const palettes=createShelf(storage,2);
 const a={colors:['#111111','#222222','#333333'],rank:0};
 const b={colors:['#444444','#555555','#666666'],rank:1};
 const c={colors:['#777777','#888888','#999999'],rank:2};

 assert.deepEqual(structuredClone(palettes.put([a,b])),{ok:true,persisted:true,message:''});
 const capRes=palettes.put([a,b,c]);
 assert.equal(capRes.ok,false);
 assert.equal(capRes.persisted,false);
 assert.match(capRes.message,/已到 2 条/);
 assert.deepEqual(structuredClone(palettes.read()),[a,b]);
 assert.equal(palettes.temporary(),false);
});

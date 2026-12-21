import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const runtimeSource=readFileSync(new URL('../../shared/runtime.js',import.meta.url),'utf8');
const collectionSource=readFileSync(new URL('./collection.js',import.meta.url),'utf8');

function createStore(){
 const data=new Map();
 return {
  getItem:k=>data.get(k)??null,
  setItem:(k,v)=>data.set(k,String(v)),
  removeItem:k=>{data.delete(k)},
  get length(){return data.size}
 };
}

function loadWardrobeHelpers(localStorage=createStore()){
 const ctx={localStorage};
 runInNewContext(runtimeSource,ctx);
 const looksStart=collectionSource.indexOf('const looks=[');
 const piecesEnd=collectionSource.indexOf('const pieces=row=>');
 const helperChunk=collectionSource.slice(looksStart,piecesEnd);
 const validWeekMatch=collectionSource.match(/const validWeek=([^;]+);/);
 const validLookMatch=collectionSource.match(/const validLook=([^;]+);/);
 assert.ok(validWeekMatch,'expected validWeek validator in apps/wardrobe/collection.js');
 assert.ok(validLookMatch,'expected validLook validator in apps/wardrobe/collection.js');
 const exports=runInNewContext(
  `${helperChunk}
   const validWeek=${validWeekMatch[1]};
   const validLook=${validLookMatch[1]};
   ({looks,extras,normalizeParts,validParts,readValidRecords,validWeek,validLook});`,
  ctx
 );
 return {HZZ:ctx.HZZ,localStorage,...exports};
}

test('我的搭配收藏校验器调用 validParts，拦截非数组和越界 parts 并兼容 3/5 位旧格式',()=>{
 const {HZZ,localStorage,validLook}=loadWardrobeHelpers();
 const driver=HZZ.storage('wardrobe.records');
 const library=HZZ.recordStore(driver,'hzz:wardrobe:looks:v1',24,validLook);

 assert.equal(validLook({name:'旧三件',parts:[0,1,2]}),true);
 assert.equal(validLook({name:'新五件',parts:[0,1,2,1,4]}),true);

 for(const badParts of [null,undefined,'0,1,2',123,{},[],[0,1],[0,1,2,0],[-1,0,0],[99,0,0],[0,0,0,99,0],[1.5,0,0]]){
  assert.equal(validLook({name:'异常记录',parts:badParts}),false,`expected invalid parts: ${JSON.stringify(badParts)}`);
  assert.throws(()=>library.save({name:'异常记录',parts:badParts}),/当前内容无效/);
 }

 const legacy={id:'legacy-1',time:1700000000000,name:'旧版三件',parts:[0,1,2]};
 const modern={id:'modern-1',time:1700000000001,name:'新版五件',parts:[2,3,4,1,2]};
 localStorage.setItem('hzz:wardrobe:looks:v1',JSON.stringify([legacy,modern]));
 assert.deepEqual(structuredClone(library.read()),[legacy,modern]);
});

test('存在损坏收藏记录时仍可安全读取有效搭配，不崩溃且不覆写 localStorage',()=>{
 const {HZZ,localStorage,validLook,readValidRecords}=loadWardrobeHelpers();
 const driver=HZZ.storage('wardrobe.records');
 const library=HZZ.recordStore(driver,'hzz:wardrobe:looks:v1',24,validLook);

 const corrupted={id:'bad-1',time:1700000000000,name:'损坏记录',parts:'not-an-array'};
 const validLegacy={id:'good-1',time:1700000000001,name:'有效旧搭配',parts:[0,1,2]};
 const validModern={id:'good-2',time:1700000000002,name:'有效新搭配',parts:[3,4,5,2,1]};
 const raw=JSON.stringify([corrupted,validLegacy,validModern]);
 localStorage.setItem('hzz:wardrobe:looks:v1',raw);

 assert.throws(()=>library.read(),/收藏记录异常/);

 const result=readValidRecords(driver,library,'hzz:wardrobe:looks:v1',24,validLook);
 assert.equal(result.partial,true);
 assert.deepEqual(structuredClone(result.rows),[validLegacy,validModern]);
 assert.equal(localStorage.getItem('hzz:wardrobe:looks:v1'),raw);

 localStorage.setItem('hzz:wardrobe:looks:v1',JSON.stringify([corrupted]));
 assert.throws(()=>readValidRecords(driver,library,'hzz:wardrobe:looks:v1',24,validLook),/收藏记录异常/);
});

test('七日计划校验器调用 validParts，拦截损坏天次并保留有效周计划读取',()=>{
 const {HZZ,localStorage,validWeek,readValidRecords}=loadWardrobeHelpers();
 const driver=HZZ.storage('wardrobe.records');
 const store=HZZ.recordStore(driver,'hzz:wardrobe:week:v1',1,validWeek);

 const goodDays=[
  [0,0,0],
  [1,1,1,0,0],
  [2,0,1,1,2],
  [0,1,0],
  [1,0,0,2,3],
  [2,1,1,4,4],
  [0,0,1]
 ];
 const badDays=[...goodDays.slice(0,6),'not-an-array'];

 assert.equal(validWeek({days:goodDays}),true);
 assert.equal(validWeek({days:badDays}),false);
 assert.throws(()=>store.save({days:badDays}),/当前内容无效/);

 const corrupted={id:'week-bad',time:1700000000000,days:badDays};
 const validPlan={id:'week-good',time:1700000000001,days:goodDays};
 const raw=JSON.stringify([corrupted,validPlan]);
 localStorage.setItem('hzz:wardrobe:week:v1',raw);

 assert.throws(()=>store.read(),/收藏记录异常/);
 const recovered=readValidRecords(driver,store,'hzz:wardrobe:week:v1',1,validWeek);
 assert.equal(recovered.partial,true);
 assert.deepEqual(structuredClone(recovered.rows),[validPlan]);
 assert.equal(localStorage.getItem('hzz:wardrobe:week:v1'),raw);
});

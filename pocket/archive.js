(()=>{
  'use strict';
  const {film,library,names,load}=window.worksSource;
  const keys={photocard:'huazizai:photocard:sets:v1',itabag:'huazizai:bag:designs:v1'};
  const $=id=>document.getElementById(id),status=$('archive-status'),plan=$('archive-plan');
  const limit=64*1024*1024;
  const valid=(ok)=>{if(!ok)throw Error('备份内容不完整或格式不支持。')};
  const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
  const index=(v,max)=>Number.isInteger(v)&&number(v,0,max);
  const text=(v,n)=>typeof v==='string'&&v.length<=n;
  const tone=t=>t===undefined||t&&['ink','warm','cool','soft','original'].includes(t.preset)&&index(t.amount,100);
  const id=()=>{
    if(typeof globalThis.crypto?.randomUUID==='function')return globalThis.crypto.randomUUID();
    const buf=new Uint8Array(16);
    if(typeof globalThis.crypto?.getRandomValues==='function')globalThis.crypto.getRandomValues(buf);
    else for(let i=0;i<16;i++)buf[i]=Math.floor(Math.random()*256);
    buf[6]=(buf[6]&0x0f)|0x40;buf[8]=(buf[8]&0x3f)|0x80;
    const hex=Array.from(buf,b=>b.toString(16).padStart(2,'0')).join('');
    return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
  };
  const bytes=value=>new TextEncoder().encode(JSON.stringify(value));
  const SHA256_K=new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);
  function sha256HexPure(data){
    const len=data.length,total=(len+9+63)&~63,buf=new Uint8Array(total);
    buf.set(data);buf[len]=0x80;
    const view=new DataView(buf.buffer);
    view.setUint32(total-8,Math.floor(len/0x20000000),false);
    view.setUint32(total-4,(len<<3)>>>0,false);
    let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
    const w=new Int32Array(64);
    for(let off=0;off<total;off+=64){
      for(let i=0;i<16;i++)w[i]=view.getInt32(off+i*4,false);
      for(let i=16;i<64;i++){
        const x=w[i-15],y=w[i-2];
        const s0=((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3);
        const s1=((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10);
        w[i]=(w[i-16]+s0+w[i-7]+s1)|0;
      }
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for(let i=0;i<64;i++){
        const S1=((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7));
        const ch=(e&f)^(~e&g);
        const t1=(h+S1+ch+SHA256_K[i]+w[i])|0;
        const S0=((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10));
        const maj=(a&b)^(a&c)^(b&c);
        const t2=(S0+maj)|0;
        h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;
      h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;
    }
    return [h0,h1,h2,h3,h4,h5,h6,h7].map(v=>(v>>>0).toString(16).padStart(8,'0')).join('');
  }
  async function sha256Hex(data){
    if(typeof globalThis.HZZ?.sha256Hex==='function')return globalThis.HZZ.sha256Hex(data);
    const raw=ArrayBuffer.isView(data)?new Uint8Array(data.buffer,data.byteOffset,data.byteLength):new Uint8Array(data);
    const subtle=globalThis.crypto?.subtle;
    if(typeof subtle?.digest==='function'){
      try{
        return Array.from(new Uint8Array(await subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');
      }catch{}
    }
    return sha256HexPure(raw);
  }
  async function hash(value){
    return sha256Hex(bytes(value));
  }
  function dataURL(value){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(new Blob([value],{type:'image/jpeg'}));
    });
  }
  function binary(url){
    return Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0)).buffer;
  }
  const imagePattern={
    png:/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/,
    jpeg:/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/
  };
  const errorText=e=>(e&&typeof e.message==='string'&&e.message)?e.message:'发生未知错误';
  async function image(url,format='jpeg',maxDim=0,square=false){
    valid(typeof url==='string'&&imagePattern[format]?.test(url));
    const img=new Image();img.src=url;await img.decode();
    const w=img.naturalWidth,h=img.naturalHeight;
    valid(w>0&&h>0&&w*h<=40000000);
    if(square)valid(w===h);
    if(maxDim)valid(w<=maxDim&&h<=maxDim);
  }
  async function mapPool(list,max,fn){
    if(!list.length)return [];
    const out=new Array(list.length);
    let pos=0,failed=false;
    const workers=Array.from({length:Math.min(max,list.length)},async()=>{
      while(!failed&&pos<list.length){
        const i=pos++;
        try{
          out[i]=await fn(list[i],i);
        }catch(e){
          failed=true;
          throw e;
        }
      }
    });
    await Promise.all(workers);
    return out;
  }
  async function validate(item){
    valid(item&&typeof item==='object');
    const {type,work:w}=item;
    valid(w&&typeof w==='object'&&text(w.name,128)&&Number.isSafeInteger(w.time)&&number(w.time,0,8640000000000000));
    const images=[];
    if(type==='photocard'){
      valid(w.name.length<=12&&['night','red','warm'].includes(w.paper)&&Array.isArray(w.frames)&&w.frames.length===4);
      images.push([w.cover,'jpeg',850,false]);
      for(const q of w.frames){
        valid(q&&index(q.layout,3)&&text(q.title,12)&&text(q.sub,20)&&text(q.seal,2)&&tone(q.tone)&&
          number(q.zoom,100,220)&&number(q.x,-100,100)&&number(q.y,-100,100)&&typeof q.mirror==='boolean');
        if(q.picture!==null)images.push([q.picture,'jpeg',850,false]);
      }
    }else if(type==='itabag'){
      valid(w.name.length<=24&&(w.bow===undefined||index(w.bow,6))&&(w.charm===undefined||index(w.charm,6))&&
        index(w.bagIdx,2)&&index(w.clothIdx,2)&&(w.design===-1||index(w.design,7))&&
        Array.isArray(w.badges)&&number(w.badges.length,1,6));
      for(const b of w.badges){
        valid(b&&number(b.x,0,1080)&&number(b.y,0,1440)&&number(b.r,62,142)&&number(b.rot,-14,14)&&tone(b.tone));
        images.push([b.png,'png',640,true]);
      }
    }else{
      valid(type==='film'&&[4,6,9].includes(w.count)&&index(w.layout,3)&&index(w.tone,3)&&
        Array.isArray(w.values)&&w.values.length===7&&w.values.every(x=>text(x,10000))&&
        Array.isArray(w.tiles)&&w.tiles.length===w.count);
      images.push([w.preview,'jpeg',0,false]);
      for(const tile of w.tiles){
        valid(tile&&[tile.x,tile.y,tile.scale].every(Number.isFinite)&&tile.scale>0);
        images.push([tile.data,'jpeg',0,false]);
      }
    }
    await mapPool(images,4,([u,fmt,maxDim,square])=>image(u,fmt,maxDim,square));
  }
  const isBinary=v=>v!=null&&typeof v==='object'&&(typeof v.byteLength==='number'||typeof v.size==='number');
  async function portable(type,row,includePreview=true){
    if(!row||typeof row!=='object')throw Error('invalid');
    const {id,version,...work}=row;
    if(type==='film'){
      if(includePreview&&!isBinary(row.preview))throw Error('invalid');
      if(!Array.isArray(row.tiles))throw Error('invalid');
      const [preview,tiles]=await Promise.all([
        includePreview?dataURL(row.preview):Promise.resolve(undefined),
        Promise.all(row.tiles.map(async tile=>{
          if(!tile||typeof tile!=='object'||!isBinary(tile.data))throw Error('invalid');
          return {...tile,data:await dataURL(tile.data)};
        }))
      ]);
      if(includePreview)work.preview=preview;
      work.tiles=tiles;
    }
    return {type,work};
  }
  function pickTone(t){
    return t===undefined?undefined:{preset:t.preset,amount:t.amount};
  }
  function pickFrame(q){
    const out={title:q.title,sub:q.sub,seal:q.seal,layout:q.layout,zoom:q.zoom,x:q.x,y:q.y,mirror:q.mirror,picture:q.picture};
    if(q.tone!==undefined)out.tone=pickTone(q.tone);
    return out;
  }
  function pickBadge(b){
    const out={x:b.x,y:b.y,r:b.r,rot:b.rot,png:b.png};
    if(b.tone!==undefined)out.tone=pickTone(b.tone);
    return out;
  }
  function pickContent(type,work){
    if(!work||typeof work!=='object')throw Error('invalid');
    if(type==='photocard'){
      if(!Array.isArray(work.frames))throw Error('invalid');
      return {name:work.name,paper:work.paper,frames:work.frames.map(pickFrame)};
    }
    if(type==='itabag'){
      if(!Array.isArray(work.badges))throw Error('invalid');
      const out={name:work.name};
      if(work.bow!==undefined)out.bow=work.bow;
      if(work.charm!==undefined)out.charm=work.charm;
      out.bagIdx=work.bagIdx;out.clothIdx=work.clothIdx;out.design=work.design;
      out.badges=work.badges.map(pickBadge);
      return out;
    }
    if(!Array.isArray(work.values)||!Array.isArray(work.tiles))throw Error('invalid');
    const out={name:work.name,layout:work.layout,count:work.count,tone:work.tone};
    if(typeof work.inDemo==='boolean')out.inDemo=work.inDemo;
    if(Number.isInteger(work.story))out.story=work.story;
    if(typeof work.heading==='string')out.heading=work.heading;
    if(Number.isInteger(work.ending))out.ending=work.ending;
    out.values=work.values.slice();
    out.tiles=work.tiles.map(t=>({data:t.data,x:t.x,y:t.y,scale:t.scale}));
    return out;
  }
  function uniqueId(used){
    for(let i=0;i<8;i++){
      const next=id();
      if(!used||!used.has(next)){if(used)used.add(next);return next}
    }
    throw Error('作品编号冲突，请重试');
  }
  function restore({type,work},used){
    const row=pickContent(type,work);
    row.id=uniqueId(used);
    row.time=work.time;
    if(type==='photocard'){
      row.cover=work.cover;
    }else if(type==='film'){
      row.version=id();row.preview=binary(work.preview);
      row.tiles=work.tiles.map(t=>({data:binary(t.data),x:t.x,y:t.y,scale:t.scale}));
    }
    return row;
  }
  function appendFilm(rows){
    return new Promise((resolve,reject)=>{
      if(typeof indexedDB==='undefined'||!indexedDB)return reject(Error('胶卷底片存储不可用。'));
      let settled=false,request;
      const fail=err=>{if(settled)return;settled=true;reject(err||Error('胶卷底片存储打开失败。'))};
      const finish=()=>{if(settled)return;settled=true;resolve()};
      try{request=indexedDB.open('huazizai-film-shelf',1)}catch(e){return fail(e)}
      request.onupgradeneeded=()=>{
        const db=request.result;
        if(!db.objectStoreNames||!db.objectStoreNames.contains('negatives'))db.createObjectStore('negatives',{keyPath:'id'});
      };
      request.onblocked=()=>fail(Error('胶卷底片存储正被其他标签页占用。'));
      request.onerror=()=>fail(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        if(settled){try{db.close()}catch{}return}
        db.onversionchange=()=>{try{db.close()}catch{}};
        let tx;
        try{
          if(db.objectStoreNames&&!db.objectStoreNames.contains('negatives'))return fail(Error('胶卷底片存储不可用。'));
          tx=db.transaction('negatives','readwrite');
          tx.oncomplete=finish;
          tx.onabort=tx.onerror=()=>fail(tx.error||Error('胶卷底片写入已中止。'));
          const store=tx.objectStore('negatives');
          for(const row of rows)store.add(row);
        }catch(e){
          fail(e);
          if(tx)try{tx.abort()}catch{}
        }finally{try{db.close()}catch{}}
      };
    });
  }
  function removeFilm(entries){
    if(!entries.length)return Promise.resolve(true);
    return new Promise((resolve,reject)=>{
      if(typeof indexedDB==='undefined'||!indexedDB)return reject(Error('胶卷底片存储不可用。'));
      let settled=false,request;
      const fail=err=>{if(settled)return;settled=true;reject(err||Error('胶卷底片存储打开失败。'))};
      const finish=val=>{if(settled)return;settled=true;resolve(val)};
      try{request=indexedDB.open('huazizai-film-shelf',1)}catch(e){return fail(e)}
      request.onupgradeneeded=()=>{
        const db=request.result;
        if(!db.objectStoreNames||!db.objectStoreNames.contains('negatives'))db.createObjectStore('negatives',{keyPath:'id'});
      };
      request.onblocked=()=>fail(Error('胶卷底片回滚被其他标签页占用。'));
      request.onerror=()=>fail(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        if(settled){try{db.close()}catch{}return}
        db.onversionchange=()=>{try{db.close()}catch{}};
        let allMatched=true,tx;
        try{
          if(db.objectStoreNames&&!db.objectStoreNames.contains('negatives'))return fail(Error('胶卷底片存储不可用。'));
          tx=db.transaction('negatives','readwrite');
          tx.oncomplete=()=>finish(allMatched);
          tx.onabort=tx.onerror=()=>fail(tx.error||Error('胶卷底片回滚已中止。'));
          const store=tx.objectStore('negatives');
          for(const entry of entries){
            const getReq=store.get(entry.id);
            getReq.onsuccess=()=>{
              if(settled)return;
              try{
                const cur=getReq.result;
                if(cur&&cur.id===entry.id&&cur.version===entry.version&&cur.time===entry.time&&cur.name===entry.name){
                  store.delete(entry.id);
                }else{
                  allMatched=false;
                }
              }catch(e){
                fail(e);
                try{tx.abort()}catch{}
              }
            };
            getReq.onerror=()=>{allMatched=false};
          }
        }catch(e){
          fail(e);
          if(tx)try{tx.abort()}catch{}
        }finally{try{db.close()}catch{}}
      };
    });
  }
  async function rollbackWrites(committedLocal,addedFilms){
    let ok=true;
    for(const [k,{before,written}] of committedLocal){
      try{
        if(localStorage.getItem(k)!==written){ok=false;continue}
        if(before===null)localStorage.removeItem(k);
        else localStorage.setItem(k,before);
      }catch{ok=false}
    }
    if(addedFilms.length){
      try{if(!await removeFilm(addedFilms))ok=false}catch{ok=false}
    }
    return ok;
  }
  function current(type){return type==='film'?film(true):library(keys[type])}
  async function signature({type,work}){
    return hash({type,content:pickContent(type,work)});
  }
  const sigCache=new Map();
  async function existingSignature(type,row){
    if(!row||typeof row!=='object')throw Error('invalid');
    const canCache=row.id!=null&&row.version!=null;
    const cacheKey=canCache?type+':'+row.id+':'+row.version:null;
    if(cacheKey&&sigCache.has(cacheKey))return sigCache.get(cacheKey);
    const sig=await signature(await portable(type,row,false));
    if(cacheKey)sigCache.set(cacheKey,sig);
    return sig;
  }
  async function unique(type,items,existing){
    let skipped=0;
    const [existingSigs,itemSigs]=await Promise.all([
      mapPool(existing,4,async row=>{
        try{return await existingSignature(type,row)}
        catch{skipped++;return null}
      }),
      mapPool(items,4,item=>signature(item))
    ]);
    const seen=new Set(existingSigs.filter(sig=>sig!==null)),added=[];
    for(let i=0;i<items.length;i++){
      const key=itemSigs[i];
      if(!seen.has(key)){seen.add(key);added.push(items[i])}
    }
    return {added,skipped};
  }
  function isExportableRow(type,row){
    if(!row||typeof row!=='object'||!text(row.name,128)||!Number.isSafeInteger(row.time)||!number(row.time,0,8640000000000000))return false;
    if(type==='photocard'){
      return typeof row.cover==='string'&&Array.isArray(row.frames)&&row.frames.length===4&&row.frames.every(q=>q&&typeof q==='object');
    }
    if(type==='itabag'){
      return Array.isArray(row.badges)&&row.badges.length>=1&&row.badges.every(b=>b&&typeof b==='object');
    }
    if(type==='film'){
      return Array.isArray(row.values)&&row.values.length===7&&Array.isArray(row.tiles)&&row.tiles.length===row.count&&isBinary(row.preview)&&row.tiles.every(t=>t&&typeof t==='object'&&isBinary(t.data));
    }
    return false;
  }
  let busy=false,choices=[],importing=false;
  function reset(){
    sigCache.clear();
    choices=[];plan.hidden=true;$('archive-rows').replaceChildren();$('archive-input').value='';
  }
  async function run(task){
    if(busy)return;
    busy=true;
    const buttons=$('archives').querySelectorAll('button');
    buttons.forEach(b=>b.disabled=true);
    status.textContent='正在处理…';
    try{await task()}catch(e){status.textContent='未完成。'+errorText(e)}
    finally{busy=false;buttons.forEach(b=>b.disabled=false)}
  }
  function show(items,restoreMode,note){
    importing=restoreMode;
    for(const item of items){
      const label=document.createElement('label'),box=document.createElement('input'),small=document.createElement('small');
      box.type='checkbox';box.checked=true;
      small.textContent=names[item.type];
      label.append(box,item.work.name,small);$('archive-rows').append(label);
      choices.push({item,box});
    }
    plan.hidden=!items.length;
    $('apply-archive').textContent=restoreMode?'确认新增所选作品':'下载所选作品';
    status.textContent=note;
  }
  $('pick-works').onclick=()=>run(async()=>{
    reset();const items=[],warnings=[];
    for(const type of Object.keys(names)){
      try{
        let skipped=0;
        for(const row of await current(type)){
          try{
            if(!isExportableRow(type,row)){skipped++;continue}
            items.push({type,work:row});
          }catch{skipped++}
        }
        if(skipped)warnings.push(names[type]+'跳过 '+skipped+' 条异常记录');
      }catch{warnings.push(names[type]+'读取失败')}
    }
    show(items,false,['可选择 '+items.length+' 件。',...warnings].join(' '));
  });
  $('open-archive').onclick=()=>{reset();$('archive-input').click()};
  $('archive-input').onchange=()=>run(async()=>{
    const file=$('archive-input').files[0];
    if(!file||file.size>limit)throw Error('请选择不超过 64 MB 的备份。');
    const parsed=JSON.parse(await file.text());
    valid(parsed&&typeof parsed==='object');
    const {body,sha256}=parsed;
    valid(body?.format==='huazizai-works-v1'&&Array.isArray(body.items)&&body.items.length);
    if(await hash(body)!==sha256)throw Error('文件已损坏或被修改。');
    for(const item of body.items)await validate(item);
    const items=[];
    const unavailable=[];
    let duplicates=0;
    for(const type of new Set(body.items.map(w=>w.type))){
      const candidates=body.items.filter(w=>w.type===type);
      try{
        const {added,skipped}=await unique(type,candidates,await current(type));
        duplicates+=candidates.length-added.length;
        items.push(...added);
        if(skipped)unavailable.push(names[type]+'有 '+skipped+' 条异常记录未参与去重，已原样保留');
      }catch{unavailable.push(names[type]+'原记录无法读取，已跳过')}
    }
    show(items,true,'可新增 '+items.length+' 件，重复 '+duplicates+' 件。按产品分别写入，原作品保留。'+unavailable.join('。'));
  });
  $('apply-archive').onclick=()=>run(async()=>{
    const selected=choices.filter(c=>c.box.checked).map(c=>c.item);
    if(!selected.length)throw Error('请至少选择一件作品。');
    if(!importing){
      const body={format:'huazizai-works-v1',items:[]};
      const skippedByType=new Map();
      let size=0;
      for(const {type,work} of selected){
        let item;
        try{
          item=await portable(type,work);
          await validate(item);
        }catch{
          skippedByType.set(type,(skippedByType.get(type)||0)+1);
          continue;
        }
        size+=bytes(item).length;
        if(size>limit)throw Error('请分批备份。');
        body.items.push(item);
      }
      if(!body.items.length)throw Error('所选作品均无法导出。');
      const blob=new Blob([bytes({body,sha256:await hash(body)})],{type:'application/json'});
      if(blob.size>limit)throw Error('请分批备份。');
      const link=document.createElement('a');
      link.download='化自在作品-'+Date.now()+'.json';link.href=URL.createObjectURL(blob);link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      const skippedNotes=[...skippedByType.entries()].map(([type,n])=>names[type]+'跳过 '+n+' 条异常记录');
      status.textContent='已请求下载 '+body.items.length+' 件作品，请检查文件。'+(skippedNotes.length?' '+skippedNotes.join('；')+'。':'');reset();return;
    }
    const reports=[];
    const committedLocal=new Map();
    const addedFilms=[];
    let rolledBackNote=null;
    for(const type of new Set(selected.map(w=>w.type))){
      let existing,rows,skipped=0;
      try{
        existing=await current(type);
        const used=new Set(existing.map(r=>r&&r.id).filter(x=>x!=null));
        const res=await unique(type,selected.filter(w=>w.type===type),existing);
        skipped=res.skipped;
        rows=res.added.map(item=>restore(item,used));
        if(rows.length&&type!=='film'){
          if(existing.length+rows.length>6)throw Error('超过 6 件容量，未写入');
          if(JSON.stringify(library(keys[type]))!==JSON.stringify(existing))throw Error('作品已变化，请重试');
        }
      }catch(e){
        reports.push(names[type]+'失败：'+errorText(e));
        continue;
      }
      if(rows.length){
        try{
          if(type==='film'){
            await appendFilm(rows);
            addedFilms.push(...rows.map(r=>({id:r.id,version:r.version,time:r.time,name:r.name})));
          }else{
            const key=keys[type],before=localStorage.getItem(key),written=JSON.stringify([...rows,...existing]);
            localStorage.setItem(key,written);
            const prev=committedLocal.get(key);
            committedLocal.set(key,{before:prev?prev.before:before,written});
          }
        }catch(e){
          const ok=await rollbackWrites(committedLocal,addedFilms);
          rolledBackNote='写入失败（'+names[type]+'：'+errorText(e)+'），'+(ok?'已回滚本次写入。':'回滚未完全成功，请检查本机作品。');
          break;
        }
      }
      reports.push(names[type]+'新增 '+rows.length+' 件'+(skipped?'（已跳过 '+skipped+' 条异常原记录并原样保留）':''));
    }
    reset();status.textContent=rolledBackNote??reports.join('；');await load();
  });
  $('cancel-archive').onclick=()=>{reset();status.textContent='已取消。'};
  $('archives').ontoggle=()=>{if(!$('archives').open&&!busy)reset()};
})();

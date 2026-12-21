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
  const id=()=>crypto.randomUUID();
  const bytes=value=>new TextEncoder().encode(JSON.stringify(value));
  async function hash(value){
    const buf=await crypto.subtle.digest('SHA-256',bytes(value));
    return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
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
  async function image(url,format='jpeg'){
    valid(typeof url==='string'&&url.startsWith('data:image/'+format+';base64,'));
    const img=new Image();img.src=url;await img.decode();
    valid(img.naturalWidth>0&&img.naturalHeight>0&&img.naturalWidth*img.naturalHeight<=40000000);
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
  async function validate({type,work:w}){
    valid(w&&text(w.name,128)&&Number.isSafeInteger(w.time)&&number(w.time,0,8640000000000000));
    const images=[];
    if(type==='photocard'){
      valid(w.name.length<=12&&['night','red','warm'].includes(w.paper)&&Array.isArray(w.frames)&&w.frames.length===4);
      images.push([w.cover,'jpeg']);
      for(const q of w.frames){
        valid(q&&index(q.layout,3)&&text(q.title,12)&&text(q.sub,20)&&text(q.seal,2)&&tone(q.tone)&&
          number(q.zoom,100,220)&&number(q.x,-100,100)&&number(q.y,-100,100)&&typeof q.mirror==='boolean');
        if(q.picture!==null)images.push([q.picture,'jpeg']);
      }
    }else if(type==='itabag'){
      valid(w.name.length<=24&&index(w.bagIdx,2)&&index(w.clothIdx,2)&&(w.design===-1||index(w.design,7))&&
        Array.isArray(w.badges)&&number(w.badges.length,1,6));
      for(const b of w.badges){
        valid(b&&number(b.x,0,1080)&&number(b.y,0,1440)&&number(b.r,62,142)&&number(b.rot,-14,14)&&tone(b.tone));
        images.push([b.png,'png']);
      }
    }else{
      valid(type==='film'&&[4,6,9].includes(w.count)&&index(w.layout,3)&&index(w.tone,3)&&
        Array.isArray(w.values)&&w.values.length===7&&w.values.every(x=>text(x,10000))&&
        Array.isArray(w.tiles)&&w.tiles.length===w.count);
      images.push([w.preview,'jpeg']);
      for(const tile of w.tiles){
        valid(tile&&[tile.x,tile.y,tile.scale].every(Number.isFinite)&&tile.scale>0);
        images.push([tile.data,'jpeg']);
      }
    }
    await mapPool(images,4,([u,fmt])=>image(u,fmt));
  }
  async function portable(type,row,includePreview=true){
    const {id,version,...work}=row;
    if(type==='film'){
      const [preview,tiles]=await Promise.all([
        includePreview?dataURL(row.preview):Promise.resolve(undefined),
        Promise.all(row.tiles.map(async tile=>({...tile,data:await dataURL(tile.data)})))
      ]);
      if(includePreview)work.preview=preview;
      work.tiles=tiles;
    }
    return {type,work};
  }
  function restore({type,work}){
    const row={...work,id:id()};
    if(type==='film'){
      row.version=id();row.preview=binary(work.preview);
      row.tiles=work.tiles.map(t=>({...t,data:binary(t.data)}));
    }
    return row;
  }
  function appendFilm(rows){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('huazizai-film-shelf',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('negatives',{keyPath:'id'});
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        try{
          const tx=db.transaction('negatives','readwrite');
          tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
          for(const row of rows)tx.objectStore('negatives').add(row);
        }catch(e){reject(e)}finally{db.close()}
      };
    });
  }
  function current(type){return type==='film'?film(true):library(keys[type])}
  async function signature({type,work}){
    const {time,preview,cover,...content}=work;
    return hash({type,content});
  }
  const sigCache=new Map();
  async function existingSignature(type,row){
    const canCache=row&&row.id!=null&&row.version!=null;
    const cacheKey=canCache?type+':'+row.id+':'+row.version:null;
    if(cacheKey&&sigCache.has(cacheKey))return sigCache.get(cacheKey);
    const sig=await signature(await portable(type,row,false));
    if(cacheKey)sigCache.set(cacheKey,sig);
    return sig;
  }
  async function unique(type,items,existing){
    const [existingSigs,itemSigs]=await Promise.all([
      mapPool(existing,4,row=>existingSignature(type,row)),
      mapPool(items,4,item=>signature(item))
    ]);
    const seen=new Set(existingSigs),added=[];
    for(let i=0;i<items.length;i++){
      const key=itemSigs[i];
      if(!seen.has(key)){seen.add(key);added.push(items[i])}
    }
    return added;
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
    try{await task()}catch(e){status.textContent='未完成。'+e.message}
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
        for(const row of await current(type))items.push({type,work:row});
      }catch{warnings.push(names[type]+'读取失败')}
    }
    show(items,false,['可选择 '+items.length+' 件。',...warnings].join(' '));
  });
  $('open-archive').onclick=()=>{reset();$('archive-input').click()};
  $('archive-input').onchange=()=>run(async()=>{
    const file=$('archive-input').files[0];
    if(!file||file.size>limit)throw Error('请选择不超过 64 MB 的备份。');
    const {body,sha256}=JSON.parse(await file.text());
    valid(body?.format==='huazizai-works-v1'&&Array.isArray(body.items)&&body.items.length);
    if(await hash(body)!==sha256)throw Error('文件已损坏或被修改。');
    for(const item of body.items)await validate(item);
    const items=[];
    const unavailable=[];
    let duplicates=0;
    for(const type of new Set(body.items.map(w=>w.type))){
      const candidates=body.items.filter(w=>w.type===type);
      try{
        const fresh=await unique(type,candidates,await current(type));
        duplicates+=candidates.length-fresh.length;
        items.push(...fresh);
      }catch{unavailable.push(names[type]+'原记录无法读取，已跳过')}
    }
    show(items,true,'可新增 '+items.length+' 件，重复 '+duplicates+' 件。按产品分别写入，原作品保留。'+unavailable.join('。'));
  });
  $('apply-archive').onclick=()=>run(async()=>{
    const selected=choices.filter(c=>c.box.checked).map(c=>c.item);
    if(!selected.length)throw Error('请至少选择一件作品。');
    if(!importing){
      const body={format:'huazizai-works-v1',items:[]};
      let size=0;
      for(const {type,work} of selected){
        const item=await portable(type,work);
        await validate(item);size+=bytes(item).length;
        if(size>limit)throw Error('请分批备份。');
        body.items.push(item);
      }
      const blob=new Blob([bytes({body,sha256:await hash(body)})],{type:'application/json'});
      if(blob.size>limit)throw Error('请分批备份。');
      const link=document.createElement('a');
      link.download='化自在作品-'+Date.now()+'.json';link.href=URL.createObjectURL(blob);link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      status.textContent='已请求下载 '+selected.length+' 件作品，请检查文件。';reset();return;
    }
    const reports=[];
    for(const type of new Set(selected.map(w=>w.type))){
      try{
        const existing=await current(type);
        const rows=(await unique(type,selected.filter(w=>w.type===type),existing)).map(restore);
        if(rows.length){
          if(type==='film')await appendFilm(rows);
          else{
            if(existing.length+rows.length>6)throw Error('超过 6 件容量，未写入');
            if(JSON.stringify(library(keys[type]))!==JSON.stringify(existing))throw Error('作品已变化，请重试');
            localStorage.setItem(keys[type],JSON.stringify([...rows,...existing]));
          }
        }
        reports.push(names[type]+'新增 '+rows.length+' 件');
      }catch(e){reports.push(names[type]+'失败：'+e.message)}
    }
    reset();status.textContent=reports.join('；');await load();
  });
  $('cancel-archive').onclick=()=>{reset();status.textContent='已取消。'};
  $('archives').ontoggle=()=>{if(!$('archives').open&&!busy)reset()};
})();

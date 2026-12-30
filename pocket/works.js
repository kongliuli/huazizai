(() => {
  'use strict';
  const panel=document.getElementById('works');
  const list=document.getElementById('work-list'),status=document.getElementById('work-count');
  const [query,kind,sort,refresh]=panel.querySelectorAll('input,select,button');
  const names={photocard:'小卡',itabag:'痛包',film:'胶卷底片'};
  let works=[],warnings=[],urls=[],revision=0;
  function library(key){
    const rows=JSON.parse(localStorage.getItem(key)??'[]');
    if(!Array.isArray(rows)||rows.length>6)throw Error();
    return rows;
  }
  function film(full=false,measure=false){
    return new Promise((resolve,reject)=>{
      if(typeof indexedDB==='undefined'||!indexedDB)return reject(Error('storage'));
      let empty=false,settled=false,request;
      const fail=err=>{if(settled)return;settled=true;reject(err||Error('storage'))};
      const finish=val=>{if(settled)return;settled=true;resolve(val)};
      try{request=indexedDB.open('huazizai-film-shelf')}catch(e){return fail(e)}
      request.onupgradeneeded=()=>{empty=true;try{request.transaction.abort()}catch{}};
      request.onerror=()=>empty?finish([]):fail(request.error);
      request.onblocked=()=>fail(Error('blocked'));
      request.onsuccess=()=>{
        const db=request.result;
        if(settled){try{db.close()}catch{}return}
        db.onversionchange=()=>{try{db.close()}catch{}};
        try{
          if(db.objectStoreNames&&!db.objectStoreNames.contains('negatives'))return finish([]);
          const tx=db.transaction('negatives','readonly'),rows=[];
          const cursor=tx.objectStore('negatives').openCursor();
          cursor.onsuccess=()=>{
            if(settled)return;
            const c=cursor.result;
            if(!c)return;
            try{
              const val=c.value;
              if(measure){
                if(!val||typeof val!=='object'){
                  rows.push({bytes:0,malformed:true});
                }else{
                  const {tiles,preview,...meta}=val;
                  const size=data=>Number.isFinite(data?.size)?data.size:Number.isFinite(data?.byteLength)?data.byteLength:0;
                  let malformed=false,tileBytes=0;
                  if(Array.isArray(tiles)){
                    for(const t of tiles){
                      if(!t||typeof t!=='object'||(!Number.isFinite(t?.data?.size)&&!Number.isFinite(t?.data?.byteLength))){
                        malformed=true;
                        continue;
                      }
                      tileBytes+=size(t.data);
                    }
                  }else{
                    malformed=true;
                  }
                  let metaBytes=0;
                  try{
                    metaBytes=new TextEncoder().encode(JSON.stringify(meta)).length;
                  }catch{
                    malformed=true;
                  }
                  rows.push({bytes:tileBytes+size(preview)+metaBytes,malformed});
                }
              }else if(full){
                rows.push(val);
              }else{
                rows.push(val&&typeof val==='object'?{id:val.id,name:val.name,time:val.time,preview:val.preview}:null);
              }
            }catch{
              if(measure)rows.push({bytes:0,malformed:true});
              else if(!full)rows.push(null);
            }
            try{c.continue()}catch(e){fail(e)}
          };
          cursor.onerror=()=>fail(cursor.error||tx.error);
          tx.oncomplete=()=>finish(rows);
          tx.onabort=tx.onerror=()=>fail(tx.error);
        }catch(e){fail(e)}
        finally{try{db.close()}catch{}}
      };
    });
  }
  function draw(){
    const term=query.value.trim().toLowerCase();
    const found=works.filter(w=>(!kind.value||w.type===kind.value)&&w.name.toLowerCase().includes(term));
    found.sort((a,b)=>sort.value==='name'?a.name.localeCompare(b.name,'zh'):b.time-a.time);
    list.replaceChildren();
    status.textContent=[...warnings,works.length?('显示 '+found.length+' / '+works.length+' 件'):'暂无可显示的作品'].join(' · ');
    for(const row of found){
      const link=document.createElement('a'),img=new Image(),title=document.createElement('b'),meta=document.createElement('small');
      link.href='../apps/'+row.type+'/#work='+encodeURIComponent(row.id);
      title.textContent=row.name;meta.textContent=names[row.type]+' · '+new Date(row.time).toLocaleDateString('zh-CN');
      img.alt='';img.loading='lazy';
      if(row.url)img.src=row.url;
      link.append(img,title,meta);list.append(link);
    }
  }
  function clear(){
    revision++;works=[];warnings=[];list.replaceChildren();
    urls.forEach(url=>URL.revokeObjectURL(url));urls=[];status.textContent='';
  }
  async function load(){
    clear();if(!panel.open)return;
    const current=revision;
    status.textContent='正在读取本机作品…';
    for(const type of Object.keys(names)){
      try{
        const rows=type==='film'?await film():library(type==='photocard'?'huazizai:photocard:sets:v1':'huazizai:bag:designs:v1');
        if(current!==revision)return;
        for(const row of rows){
          if(!row||typeof row.name!=='string'||typeof row.id!=='string'||!Number.isFinite(row.time)){
            warnings.push(names[type]+'有无效记录');continue;
          }
          let url=type==='photocard'?row.cover:row.badges?.at(-1)?.png;
          if(typeof url!=='string'||!/^data:image\/(jpeg|png);base64,/.test(url))url=null;
          if(type==='film'&&row.preview){
            url=URL.createObjectURL(new Blob([row.preview],{type:'image/jpeg'}));urls.push(url);
          }
          works.push({type,id:row.id,name:row.name,time:row.time,url});
        }
      }catch{
        if(current!==revision)return;
        warnings.push(names[type]+'暂时无法读取');
      }
    }
    draw();
  }
  query.oninput=kind.onchange=sort.onchange=draw;
  window.worksSource={film,library,names,load};
  panel.ontoggle=refresh.onclick=load;
  addEventListener('pagehide',clear);
  addEventListener('pageshow',e=>{if(e.persisted)load()});
})();

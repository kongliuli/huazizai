(()=>{
  'use strict';
  const albums={year:'年度总结',food:'吃货图鉴',book:'家庭回忆录',pet:'毛孩子成就'};
  const $=id=>document.getElementById(id);
  const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
  const size=n=>n>=1048576?(n/1048576).toFixed(2)+' MiB':n>=1024?(n/1024).toFixed(1)+' KiB':n+' B';
  const bytes=text=>new TextEncoder().encode(text).byteLength;
  function volume(kind){
    const raw=localStorage.getItem(kind+'-v1');
    if(raw===null)return null;
    const s=JSON.parse(raw);
    if(!s||typeof s!=='object')throw Error();
    let details,data;
    if(kind==='year'){
      const {year,years}=s,letters=s.letters??{};
      const answered=Object.values(years).map(row=>row.filter(x=>x.trim()).length);
      if(!years[year]||typeof letters!=='object'||Array.isArray(letters))throw Error();
      details=answered.filter(Boolean).length+' 个年份 · 已答 '+answered.reduce((a,b)=>a+b,0)+' 题';
      data={year,years,letters};
    }else if(kind==='food'){
      const {items}=s,collection=s.collection??[],meals=s.meals??[];
      if(!Array.isArray(items)||!Array.isArray(collection)||!Array.isArray(meals))throw Error();
      details=items.length+' 道美食 · '+collection.length+' 项收藏';
      data={items,collection,...(meals.length?{meals}:{})};
    }else if(kind==='pet'){
      const {activePet,pets}=s;
      if(!Array.isArray(pets)||!pets[activePet])throw Error();
      details=pets.length+' 份档案 · '+pets.reduce((n,v)=>n+(v.milestones||[]).length,0)+' 条里程碑';
      data={activePet,pets};
    }else{
      const {items,name,notes}=s,storyPhotos=s.storyPhotos??[],profiles=s.profiles??[],projects=s.projects??[];
      if(![items,notes,storyPhotos,profiles,projects].every(Array.isArray)||typeof name!=='string')throw Error();
      const storyDates=Array.isArray(s.storyDates)&&s.storyDates.length===notes.length&&s.storyDates.every(v=>typeof v==='string'&&(!v||/^(?:1[89]|20)\d(?:\d年|0年代)$/.test(v)))?s.storyDates:notes.map(()=>'');
      details=notes.length+' 则故事 · '+storyPhotos.length+' 张照片';
      data={items,name,notes,storyPhotos,storyDates,profiles,projects};
    }
    return {details,json:JSON.stringify({format:'huazizai-1',kind,data})};
  }
  function renderAlbums(){
    const list=$('volume-list'),message=$('volume-message');
    list.replaceChildren();message.textContent='';
    if(!$('volumes').open)return;
    for(const [kind,title] of Object.entries(albums)){
      const card=node('article',''),actions=node('nav',''),backup=node('button','下载备份');
      const open=node('a','打开'),restore=node('a','恢复记录');
      open.href='../apps/'+kind+'/';restore.href=open.href+'#backup';
      let details;
      try{
        const entry=volume(kind);
        details=entry?.details??'尚无本机记录';
        backup.disabled=!entry;
      }catch{backup.disabled=true;details='记录无法读取，未作更改'}
      backup.onclick=()=>{
        try{
          const {json}=volume(kind);
          const a=node('a','');
          a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
          a.download=title+'-备份-'+new Date().toISOString().slice(0,10)+'.json';
          a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
          message.textContent='已请求下载《'+title+'》备份，请检查文件。';
        }catch{message.textContent='无法读取最新记录，请重新打开纪念册核对。'}
      };
      actions.append(open,backup,restore);
      card.append(node('b',title),node('small',details),actions);list.append(card);
    }
  }
  let seq=0;
  async function measure(){
    const token=++seq,list=$('usage-rows'),meter=$('site-meter'),status=$('site-usage');
    list.replaceChildren();meter.hidden=true;
    if(!$('usage').open)return;
    status.textContent='正在统计…';
    function line(label,value){
      if(seq!==token)return;
      const row=node('div','');row.append(node('span',label),node('b',value));list.append(row);
    }
    const areas={小卡收藏:['huazizai:photocard:sets:v1'],痛包设计:['huazizai:bag:designs:v1'],采购清单:['huazizai:bag:shopping:v1']};
    for(const [k,label] of Object.entries(albums))areas[label]=[k+'-v1',k+'-v1-before-restore'];
    for(const [label,keys] of Object.entries(areas)){
      try{line(label,size(keys.reduce((n,k)=>n+bytes(localStorage.getItem(k)||''),0)))}
      catch{line(label,'无法读取')}
    }
    try{
      const rows=await window.worksSource.film(false,true);
      line('胶卷底片 · '+rows.length+' 份',size(rows.reduce((sum,row)=>sum+row.bytes,0)));
    }catch{line('胶卷底片','无法读取')}
    try{
      const names=new Set(await caches.keys());
      const meta=names.has('hzz-pouch-shell-1')?await caches.open('hzz-pouch-shell-1'):null;
      const matched=meta?await Promise.all(window.HZZ_PACKS.map(async pack=>{
        const resp=await meta.match(new URL('ready-'+pack.id,location.href));
        const key=resp?await resp.text():'';
        return key&&names.has(key)?pack:null;
      })):[];
      if(seq!==token)return;
      const packs=matched.filter(Boolean);
      line('离线应用 · '+packs.length+' 款（按当前版本估算）',size(packs.reduce((sum,p)=>sum+p.total,0)));
    }catch{line('离线应用','无法读取')}
    if(seq!==token)return;
    try{
      const {usage,quota}=await navigator.storage.estimate();
      if(token!==seq)return;
      if(!Number.isFinite(usage)||!(quota>0))throw Error();
      meter.value=usage/quota;meter.hidden=false;
      status.textContent='浏览器估算本来源使用 '+size(usage)+' / '+size(quota)+(usage/quota>=.8?'。空间紧张，请先备份重要记录。':'。');
    }catch{status.textContent='当前浏览器未提供存储配额。'}
  }
  $('usage').ontoggle=$('usage-refresh').onclick=measure;
  $('volumes').ontoggle=renderAlbums;
  addEventListener('pageshow',e=>{if(e.persisted){renderAlbums();measure()}});
  addEventListener('storage',()=>{if($('volumes').open)renderAlbums()});
})();

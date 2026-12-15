// Local, opt-in copies of the rendered PNG. Never store the original input.
;(()=>{
 let connection,filter=-1,token=0
 const urls=new Set()
 const release=()=>{for(const url of urls)URL.revokeObjectURL(url);urls.clear()}
 const open=()=>new Promise((resolve,reject)=>{
  if(connection)return resolve(connection)
  const req=indexedDB.open('huazizai-pet-prints',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('prints',{keyPath:'key'})
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   connection=req.result
   connection.onversionchange=()=>{connection.close();connection=null}
   resolve(connection)
  }
 })
 async function transact(mode,fn){
  const db=await open()
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('prints',mode)
   const req=fn(tx.objectStore('prints'))
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error)
  })
 }
 window.savePetPrint=async(src,filename,slot)=>{
  const entry={filename,slot,when:Date.now()}
   const data=atob(src.split(',')[1])
   const bytes=Uint8Array.from(data,c=>c.charCodeAt(0))
   entry.image=new Blob([bytes],{type:'image/png'})
   const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
   entry.key=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')
   await transact('readwrite',store=>store.put(entry))
 }
 const keep=document.getElementById('keep')
 if(keep)keep.onclick=async()=>{
  if(!field('save').hasAttribute('href'))return
  const version=revision,src=field('save').href,filename=field('save').download

  keep.disabled=true
  try{
   await savePetPrint(src,filename,slot)
   if(version===revision&&src===field('save').href)field('status').innerHTML='成品已留在这台设备。 <a href="#album" onclick="document.querySelector(\'#print\').close()">查看作品夹 →</a>'
  }catch{
   if(version===revision)field('status').textContent='浏览器未能保存，请直接下载 PNG。'
  }finally{keep.disabled=false}
 }
 window.exitAlbum=()=>{token++;release()}
 window.renderAlbum=async(reset=false)=>{
  if(reset)filter=-1
  const id=++token
  release()
  const section=$('section')
  section.innerHTML='<div class="album"><h1>我的作品夹</h1><p>成品只保存在当前浏览器。清理网站数据会移除这些作品，重要作品请下载备份。</p><div class="tabs"></div><div class="prints" aria-live="polite">正在打开…</div></div>'
  const list=$('.prints')
  let entries
  try{entries=await transact('readonly',s=>s.getAll())}catch{list.textContent='无法打开本地存储，仍可从制作页下载。';return}
  if(id!==token)return
  list.replaceChildren()
  const tab=$('.tabs')
  ;['全部','荣誉卡','来信','平行世界','绘本'].forEach((x,i)=>{
   const button=document.createElement('button')
   button.textContent=x+' '+entries.filter(v=>!i||v.slot===i-1).length
   button.classList.toggle('on',filter===i-1)
   button.onclick=()=>{filter=i-1;renderAlbum()}
   tab.append(button)
  })
  for(const e of entries.sort((a,b)=>b.when-a.when)){
   if(filter!==-1&&e.slot!==filter)continue
   const card=document.createElement('article')
   const url=URL.createObjectURL(e.image)
   urls.add(url)
   card.innerHTML='<button class="zoom"><img loading="lazy"></button><b></b><small></small><div><a>下载 PNG</a><button class="remove">移除</button></div>'
   const get=s=>card.querySelector(s)
   get('img').src=url
   get('img').alt=e.filename
   get('b').textContent=e.filename.replace(/\.png$/,'')
   get('small').textContent=new Date(e.when).toLocaleString('zh-CN')
   get('a').download=e.filename;get('a').href=url
   get('.zoom').onclick=()=>{
    const modal=$('#artwork')
    modal.querySelector('img').src=url
    modal.querySelector('img').alt=e.filename
    modal.showModal()
   }
   get('.remove').onclick=async()=>{
    if(!confirm('从本机作品夹移除「'+e.filename+'」？已下载的文件会保留。'))return
    try{
     await transact('readwrite',s=>s.delete(e.key))
     if(id===token)renderAlbum()
    }catch{get('small').textContent='移除失败，作品仍然保留。'}
   }
   list.append(card)
  }
  if(!list.children.length)list.innerHTML='<div class="empty"><h2>这里还没有作品</h2><p>在制作页点「加入作品夹」，就能在这里重看。</p><a href="#home">去挑一个主题 →</a></div>'
 }
})()

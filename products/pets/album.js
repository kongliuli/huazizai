// Local, opt-in copies of the rendered PNG. Never store the original input.
;(()=>{
 let connection,opening,filter=-1,token=0
 const urls=new Set()
 const release=()=>{for(const url of urls)URL.revokeObjectURL(url);urls.clear()}
 const open=()=>{
  if(connection)return Promise.resolve(connection)
  if(opening)return opening
  opening=new Promise((resolve,reject)=>{
   if(typeof indexedDB==='undefined'||!indexedDB)return reject(Error('storage'))
   let settled=false,req
   const fail=err=>{if(settled)return;settled=true;reject(err||Error('storage'))}
   try{req=indexedDB.open('huazizai-pet-prints',1)}catch(err){return fail(err)}
   req.onupgradeneeded=()=>{
    const db=req.result
    if(!db.objectStoreNames||!db.objectStoreNames.contains('prints'))db.createObjectStore('prints',{keyPath:'key'})
   }
   req.onblocked=()=>fail(Error('blocked'))
   req.onerror=()=>fail(req.error)
   req.onsuccess=()=>{
    const db=req.result
    if(settled){try{db.close()}catch{}return}
    settled=true
    connection=db
    const drop=()=>{if(connection===db)connection=null}
    db.onversionchange=()=>{drop();try{db.close()}catch{}}
    db.onclose=drop
    resolve(db)
   }
  }).finally(()=>{opening=null})
  return opening
 }
 async function transact(mode,fn,retry=true){
  const db=await open()
  let tx
  try{
   if(db.objectStoreNames&&!db.objectStoreNames.contains('prints'))throw Error('storage')
   tx=db.transaction('prints',mode)
  }catch(err){
   if(connection===db)connection=null
   try{db.close()}catch{}
   if(retry&&err?.name==='InvalidStateError')return transact(mode,fn,false)
   throw err
  }
  return new Promise((resolve,reject)=>{
   let done=false,req
   const fail=err=>{if(done)return;done=true;reject(err||Error('storage'))}
   tx.oncomplete=()=>{if(done)return;done=true;resolve(req.result)}
   tx.onabort=tx.onerror=()=>fail(tx.error)
   try{req=fn(tx.objectStore('prints'))}
   catch(err){try{tx.abort()}catch{};fail(err)}
  })
 }
 const SHA256_K=new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
 ])
 function sha256HexPure(bytes){
  const len=bytes.length,total=(len+9+63)&~63,buf=new Uint8Array(total)
  buf.set(bytes);buf[len]=0x80
  const view=new DataView(buf.buffer)
  view.setUint32(total-8,Math.floor(len/0x20000000),false)
  view.setUint32(total-4,(len<<3)>>>0,false)
  let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19
  const w=new Int32Array(64)
  for(let off=0;off<total;off+=64){
   for(let i=0;i<16;i++)w[i]=view.getInt32(off+i*4,false)
   for(let i=16;i<64;i++){
    const x=w[i-15],y=w[i-2]
    const s0=((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3)
    const s1=((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10)
    w[i]=(w[i-16]+s0+w[i-7]+s1)|0
   }
   let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7
   for(let i=0;i<64;i++){
    const S1=((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7))
    const ch=(e&f)^(~e&g)
    const t1=(h+S1+ch+SHA256_K[i]+w[i])|0
    const S0=((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10))
    const maj=(a&b)^(a&c)^(b&c)
    const t2=(S0+maj)|0
    h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0
   }
   h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0
   h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0
  }
  return [h0,h1,h2,h3,h4,h5,h6,h7].map(v=>(v>>>0).toString(16).padStart(8,'0')).join('')
 }
 async function sha256Hex(data){
  if(typeof globalThis.HZZ?.sha256Hex==='function')return globalThis.HZZ.sha256Hex(data)
  const raw=ArrayBuffer.isView(data)?new Uint8Array(data.buffer,data.byteOffset,data.byteLength):new Uint8Array(data)
  const subtle=globalThis.crypto?.subtle
  if(typeof subtle?.digest==='function'){
   try{
    return Array.from(new Uint8Array(await subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('')
   }catch{}
  }
  return sha256HexPure(raw)
 }
 window.savePetPrint=async(src,filename,slot)=>{
  const entry={filename,slot,when:Date.now()}
  let bytes
  if(src instanceof Blob){
   bytes=new Uint8Array(await src.arrayBuffer())
   entry.image=src.type==='image/png'?src:new Blob([bytes],{type:'image/png'})
  }else{
   const data=atob(src.split(',')[1])
   bytes=Uint8Array.from(data,c=>c.charCodeAt(0))
   entry.image=new Blob([bytes],{type:'image/png'})
  }
  entry.key=await sha256Hex(bytes)
  await transact('readwrite',store=>store.put(entry))
 }
 const keep=document.getElementById('keep')
 if(keep)keep.onclick=()=>{
  if(typeof window.exportPrintCard==='function')return window.exportPrintCard()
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

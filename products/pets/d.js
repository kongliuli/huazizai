const chapterNums=['壹','贰','叁','肆','伍','陆']
const storyStart=[
 ['借住一晚的猫','那天雨很大。门口蹲着一团湿漉漉的黑影，胸前别着一小块白，像一封还没拆的信。','book',0],
 ['一条蓝毛巾','我拿毛巾裹住它，说好只住一晚。它打了个喷嚏，伸出一只爪子，轻轻按住我的手。','sleep',1]
]
const endings=[[
 ['空房招租','我把快递箱翻了个身，剪出一扇圆门。炭团搬进去，过了一会儿，又从门里推出来一只旧袜子。','curl',1],
 ['半夜的装修声','凌晨两点，纸箱里传来细碎的响声。早上我才看见，它给自己开了一扇窗，正对着我的床。','awake',2],
 ['租金','每天早上，圆门外都有一件小东西。有时是一枚瓶盖，有时是昨天找不到的发圈。今天，是一只搭上我拖鞋的爪子。','gaze',0],
 ['第七百个早晨','搬家那天，我在最后一个纸箱上写下「易碎」。炭团从圆门里探出头。我划掉那两个字，改成了「先搬我」。','home',2]
],[
 ['朝南的小窗','我把蓝毛巾铺上窗台。天刚亮，炭团就坐了起来，和对面屋檐上的麻雀开了一场很长的会。','awake',2],
 ['两张车票','窗外的公交车每隔十分钟经过一次。炭团每次都抬头。我搬来一把椅子，陪它坐到了终点站。','gaze',0],
 ['晚班车','后来我加班，最后一班车把我送回巷口。抬头，三楼那扇小窗里，有两颗圆圆的灯，一眨，又一眨。','curl',1],
 ['第七百个早晨','蓝毛巾晒得快要发白。今天我给窗台添了一只软垫。炭团往旁边挪了一点，给我也留了个朝南的位置。','home',2]
]]
let route=0,toc=false,bookmark=null,volume=-1
const reading=()=>bookshelf[volume]
const marker=(i)=>i?'petBookV6.'+i:'petBookV4'
const corruptBookKeys=new Map()
let bookStorageRestricted=false
let bookQuotaExceeded=false
function isBookQuotaError(err){
 if(!err)return false
 const name=String(err.name||'')
 const msg=String(err.message||'')
 return name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||err.code===22||err.code===1014||/quota/i.test(msg)
}
function isBookSecurityError(err){
 if(!err)return false
 const name=String(err.name||'')
 const msg=String(err.message||'')
 return name==='SecurityError'||err.code===18||(!isBookQuotaError(err)&&/security|storage|denied|disabled|access/i.test(msg))
}
function getBookStorage(){
 try{return localStorage}catch{bookStorageRestricted=true;return null}
}
function buildBookExportText(key,raw){
 return [
  '《毛孩子故事馆》损坏存档原始数据备份',
  '导出时间: '+new Date().toISOString(),
  '存储键名: '+key,
  '----------------------------------------',
  String(raw??''),
  ''
 ].join('\n')
}
function mountDStorageGuard(){
 if(typeof document==='undefined')return
 const existing=document.getElementById('pets-d-storage-guard')
 if(!corruptBookKeys.size&&!bookStorageRestricted&&!bookQuotaExceeded){
  if(existing)existing.remove()
  return
 }
 if(!document.body){
  document.addEventListener('DOMContentLoaded',mountDStorageGuard,{once:true})
  return
 }
 if(!document.getElementById('pets-d-storage-guard-style')){
  const st=document.createElement('style')
  st.id='pets-d-storage-guard-style'
  st.textContent='#pets-d-storage-guard{box-sizing:border-box;width:100%;max-width:100%;margin:12px 0 16px;padding:14px 16px;border-radius:14px;border:1.5px solid #b43c24;background:#fff6f2;color:#3d1810;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 6px 20px rgba(180,60,36,.08)}#pets-d-storage-guard *{box-sizing:border-box}#pets-d-storage-guard .guard-block+.guard-block{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(180,60,36,.28)}#pets-d-storage-guard h2{margin:0 0 6px;font:700 15.5px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#8f2511}#pets-d-storage-guard p{margin:0;font-size:13.5px;line-height:1.65;color:#4a2016;overflow-wrap:anywhere}#pets-d-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}#pets-d-storage-guard button{cursor:pointer;font:inherit;font-size:13px;min-height:38px;padding:6px 12px;border-radius:8px;border:1px solid rgba(180,60,36,.4);background:#fff;color:#6c1f10}#pets-d-storage-guard button:hover{background:#fdebe4}#pets-d-storage-guard .guard-danger{background:#b43c24;border-color:#b43c24;color:#fff}#pets-d-storage-guard .guard-danger:hover{background:#932e1a;border-color:#932e1a;color:#fff}#pets-d-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(180,60,36,.35);background:#fff}#pets-d-storage-guard .guard-confirm[hidden]{display:none}#pets-d-storage-guard details{margin-top:10px}#pets-d-storage-guard summary{cursor:pointer;font-size:13px;font-weight:600;color:#8f2511;min-height:34px;display:inline-flex;align-items:center}#pets-d-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(61,24,16,.06);font-size:12.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}'
  document.head.append(st)
 }
 if(existing)existing.remove()
 const banner=document.createElement('div')
 banner.id='pets-d-storage-guard'
 banner.setAttribute('role','alert')
 banner.setAttribute('aria-live','assertive')
 banner.setAttribute('aria-label','故事馆本机数据提醒')
 if(bookStorageRestricted){
  const block=document.createElement('div')
  block.className='guard-block'
  block.setAttribute('role','status')
  block.setAttribute('aria-live','polite')
  const h=document.createElement('h2')
  h.textContent='本地存储受限，阅读进度与书签仅本次会话有效'
  const p=document.createElement('p')
  p.textContent='当前浏览器禁用了本地存储（隐私模式或存储权限受限），阅读进度或书签仅在本次会话中生效，可打印或导出留存。'
  block.append(h,p)
  banner.append(block)
 }
 let idx=0
 for(const [corruptKey,rawVal] of corruptBookKeys.entries()){
  const suffix=idx===0?'':'-'+idx
  idx++
  const block=document.createElement('div')
  block.className='guard-block'
  block.dataset.corruptKey=corruptKey
  const h=document.createElement('h2')
  h.textContent='本机保存的故事书签/进度似乎已损坏，已暂停该键自动保存'
  const p=document.createElement('p')
  p.textContent='为避免覆盖原始记录（键名：'+corruptKey+'），此项阅读进度或书签暂不会自动写入对应本机存储，其余健康故事卷不受影响。你可以先导出或查看原始数据，再决定是否仅重置此键以恢复保存。'
  const actions=document.createElement('div')
  actions.className='guard-actions'
  const exportBtn=document.createElement('button')
  exportBtn.type='button';exportBtn.id='pets-d-storage-export-raw'+suffix;exportBtn.textContent='导出原始数据'
  exportBtn.onclick=()=>{
   const dump=buildBookExportText(corruptKey,rawVal)
   const url=URL.createObjectURL(new Blob([dump],{type:'text/plain;charset=utf-8'}))
   const a=document.createElement('a');a.href=url;a.download='毛孩子故事馆-'+corruptKey+'-损坏原始数据-'+new Date().toISOString().slice(0,10)+'.txt';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  const resetTrigger=document.createElement('button')
  resetTrigger.type='button';resetTrigger.id='pets-d-storage-reset-trigger'+suffix;resetTrigger.textContent='重置此键并恢复保存'
  actions.append(exportBtn,resetTrigger)
  const confirmBox=document.createElement('div')
  confirmBox.id='pets-d-storage-reset-confirm'+suffix;confirmBox.className='guard-confirm';confirmBox.hidden=true
  const confirmText=document.createElement('p')
  confirmText.textContent='确认仅清除损坏的本机记录（'+corruptKey+'）并恢复自动保存吗？此操作无法撤销，其他故事卷与存档不受影响，建议先导出原始数据。'
  const confirmActions=document.createElement('div')
  confirmActions.className='guard-actions'
  const confirmBtn=document.createElement('button')
  confirmBtn.type='button';confirmBtn.id='pets-d-storage-reset-confirm-btn'+suffix;confirmBtn.className='guard-danger';confirmBtn.textContent='确认重置'
  const cancelBtn=document.createElement('button')
  cancelBtn.type='button';cancelBtn.id='pets-d-storage-reset-cancel-btn'+suffix;cancelBtn.textContent='取消'
  resetTrigger.onclick=()=>{confirmBox.hidden=false;confirmBtn.focus()}
  cancelBtn.onclick=()=>{confirmBox.hidden=true;resetTrigger.focus()}
  confirmBtn.onclick=()=>{
   corruptBookKeys.delete(corruptKey)
   const st=getBookStorage()
   if(st){try{st.removeItem(corruptKey)}catch{}}
   mountDStorageGuard()
   if(typeof render==='function')render()
  }
  confirmActions.append(confirmBtn,cancelBtn)
  confirmBox.append(confirmText,confirmActions)
  const details=document.createElement('details')
  details.id='pets-d-storage-raw-details'+suffix
  const summary=document.createElement('summary')
  summary.textContent='查看原始数据（'+corruptKey+'）'
  const pre=document.createElement('pre')
  pre.id='pets-d-storage-raw-content'+suffix
  pre.textContent=rawVal
  details.append(summary,pre)
  block.append(h,p,actions,confirmBox,details)
  banner.append(block)
 }
 if(bookQuotaExceeded){
  const block=document.createElement('div')
  block.id='pets-d-storage-warning'
  block.className='guard-block'
  block.setAttribute('role','status')
  block.setAttribute('aria-live','polite')
  const h=document.createElement('h2')
  h.textContent='本地存储空间已满'
  const p=document.createElement('p')
  p.textContent='浏览器本地存储空间已满，刚才的阅读进度或书签未能保存到本机（已有记录未受影响，请清理空间或打印备份）。'
  block.append(h,p)
  banner.append(block)
 }
 const anchor=document.getElementById('pets-b-storage-guard')||document.getElementById('pets-c-storage-guard')||document.getElementById('pets-storage-guard')||document.querySelector('main > header')
 if(anchor)anchor.after(banner)
 else document.body.prepend(banner)
}
function writeBookStorage(key,value){
 if(!corruptBookKeys.has(key))readPoint(key)
 if(corruptBookKeys.has(key)){
  mountDStorageGuard()
  return false
 }
 const st=getBookStorage()
 if(!st){
  bookStorageRestricted=true
  mountDStorageGuard()
  return false
 }
 try{
  st.setItem(key,JSON.stringify(value))
  if(bookQuotaExceeded){
   bookQuotaExceeded=false
   mountDStorageGuard()
  }
  return true
 }catch(err){
  if(isBookSecurityError(err)){
   bookStorageRestricted=true
  }else{
   bookQuotaExceeded=true
  }
  mountDStorageGuard()
  return false
 }
}
function readPoint(key){
 const st=getBookStorage()
 if(!st){
  mountDStorageGuard()
  return
 }
 let raw=null
 try{
  raw=st.getItem(key)
 }catch(err){
  if(isBookSecurityError(err)||!isBookQuotaError(err)){
   bookStorageRestricted=true
  }else{
   bookQuotaExceeded=true
  }
  mountDStorageGuard()
  return
 }
 if(raw===null||raw==='')return
 try{
  const m=JSON.parse(raw)
  if(m&&typeof m==='object'&&!Array.isArray(m)&&[0,1].includes(m.route)&&Number.isInteger(m.page)&&chapterNums[m.page])return m
  throw Error('invalid')
 }catch{
  if(!corruptBookKeys.has(key)){
   corruptBookKeys.set(key,String(raw))
   mountDStorageGuard()
  }
 }
}
readPoint('petBookV4')
window.__petsDStorageGuard={
 isBlocked:key=>corruptBookKeys.has(key),
 getCorruptKeys:()=>[...corruptBookKeys.keys()],
 isRestricted:()=>bookStorageRestricted,
 isQuotaExceeded:()=>bookQuotaExceeded,
 mountGuard:mountDStorageGuard
}
window.petCatalog.d=()=>bookshelf.map(({title,note,art},i)=>({id:String(i),title,note,art,progress:((readPoint(marker(i)+'.auto')?.page??-1)+1)+'/6'}))
const bookNames=new Map()
function bookPet(){return bookNames.get(volume)||reading().pet}
function personalize(text,name=bookPet()){return text.replaceAll(reading().pet,()=>name)}
function bookEscape(text){
 const node=document.createElement('span')
 node.textContent=text
 return node.innerHTML
}
function nameBook(){
 const dlg=document.querySelector('#dedicate')
 const input=dlg.querySelector('input')
 input.value=bookPet()
 dlg.showModal()
 input.select()
}
function signBook(event){
 event.preventDefault()
 const dlg=document.querySelector('#dedicate')
 bookNames.set(volume,dlg.querySelector('input').value.trim()||reading().pet)
 dlg.close();render()
}
function bookPage(n=page){
 if(volume>0){
  const {pages,art}=reading()
  const [title,body]=n<2?pages[n]:pages[2+route][n-2]
  const key=volume===1?art:['orange','paw','shy','love','paw','orange'][n]
  return {title,body,key,scene:n%3,full:false}
 }
 const [title,body,key,scene]=n<2?storyStart[n]:endings[route][n-2]
 return {title,body,key,scene,full:['home','book'].includes(key)}
}
function bookPicture(n=page){
 const {key,scene,title}=bookPage(n)
 const drawing=portrait(3,scene)
 return `<div class="leafArt art${volume} ${key} leaf${n}" role="img" aria-label="${title}">${key?`<img alt="" src="media/${key}.png" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${drawing}</span>` :drawing}${bookScenery(volume,n,route)}</div>`
}
function turnBook(n,r=route){
 page=n;route=r;toc=false
 writeBookStorage(marker(volume)+'.auto',{page,route})
 render()
 if(matchMedia('(max-width:850px)').matches)scrollTo(0,0)
}
function saveMark(){
 bookmark={page,route}
 writeBookStorage(marker(volume),bookmark)
 render()
}
function printBook(deluxe=false){
 const pages=document.createElement('aside')
 pages.id='paperBook'
 pages.innerHTML=chapterNums.map((t,n)=>`<article>${bookPicture(n)}<small>${bookEscape(personalize(reading().title))}　 · 　${t}</small><h2>${bookPage(n).title}</h2><p>${bookEscape(personalize(bookPage(n).body))}</p></article>`).join('')
 if(deluxe){
  const set=samples.d()
  const leaf=i=>'<article class="extraPage">'+set[i].html+'</article>'
  pages.insertAdjacentHTML('afterbegin',leaf(0)+leaf(1))
  pages.insertAdjacentHTML('beforeend',leaf(route+2))
 }
 document.body.append(pages)
 Promise.allSettled([...pages.querySelectorAll('img')].map(x=>x.decode())).then(()=>{
  window.addEventListener('afterprint',()=>pages.remove(),{once:true})
  window.print()
 })
}
window.petViews.d=()=>{
 const num=Number(location.hash.split('/')[1]||0)
 const index=Number.isInteger(num)&&bookshelf[num]?num:0
 if(index!==volume){
  volume=index;toc=false
  bookmark=readPoint(marker(index))
  const point=readPoint(marker(index)+'.auto')||bookmark
  page=point?.page??0;route=point?.route??0
 }
 document.body.dataset.book=volume
 const book=reading()
 const {title,body}=bookPage()
 const marked=bookmark&&page===bookmark.page&&route===bookmark.route
 const link=(n,label,r=route)=>btn(label,'turnBook('+n+','+r+')')
 const next=page===1?link(2,book.options[0],0)+link(2,book.options[1],1):page===5?link(1,'换个结局'):link(page+1,'下一页　→')
 return `<div class="volumes">${bookshelf.map((v,j)=>`<a class="${j===volume?"selected":""}" href="#d/${j}">${v.title}</a>`).join("")}</div><div class="shelf"><b>毛孩子故事馆　/　${bookEscape(personalize(book.title))}</b><div>${btn(toc?'收起目录':'目录','toc=!toc;render()')}${bookmark&&!marked?link(bookmark.page,'回书签 '+(bookmark.page+1),bookmark.route):btn(marked?'已夹书签':'夹书签','saveMark()')}${btn("主角改名","nameBook()")}</div></div>
 ${toc?`<div class="contents">${chapterNums.map((t,n)=>link(n,t+'　'+bookPage(n).title)).join('')}</div>`:''}
 <div class="spread">${bookPicture()}<div class="leafText"><small>第 ${chapterNums[page]} 章　 /　 ${book.parts[page<2?0:route+1]}</small>
 <h1>${title}</h1><p>${bookEscape(personalize(body))}</p>
 ${page===1?'<b>'+book.question+'</b>':''}
 <div class="turns">${page?link(page-1,'← 上一页'):''}${next}</div>
 <div class="pageLine">0${page+1}<progress value="${page+1}" max="6"></progress>06</div></div></div>
 <div class="bookTools">${btn('收藏这一页','makePrint(3)')}${btn('打印六页 · 存为 PDF','printBook()')}${btn('典藏版预览 ↗','offer(3)')}${!marked&&bookmark?btn('书签移到本页','saveMark()'):''}</div>`
}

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
function getBookStorage(){
 try{return localStorage}catch{return null}
}
function mountBookSaveWarning(err){
 if(!document.body){document.addEventListener('DOMContentLoaded',()=>mountBookSaveWarning(err),{once:true});return}
 if(!document.getElementById('pets-save-warning-style')){
  const st=document.createElement('style')
  st.id='pets-save-warning-style'
  st.textContent='.pets-save-warning{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;width:100%;max-width:100%;margin:10px 0 14px;padding:12px 16px;border-radius:12px;border:1.5px solid #b45309;background:#fffbeb;color:#451a03;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 4px 14px rgba(180,83,9,.08)}.pets-save-warning p{margin:0;flex:1 1 240px;font-size:13.5px;overflow-wrap:anywhere}.pets-save-warning button{cursor:pointer;font:inherit;font-size:13px;min-height:36px;padding:4px 12px;border-radius:8px;border:1px solid rgba(180,83,9,.45);background:#fff;color:#78350f}.pets-save-warning button:hover{background:#fef3c7}'
  document.head.append(st)
 }
 const restricted=!err||String(err.name||'')==='SecurityError'||/security|storage|denied|disabled|access/i.test(String(err.message||''))
 let box=document.getElementById('pets-d-storage-warning')
 if(!box){
  box=document.createElement('div')
  box.id='pets-d-storage-warning'
  box.className='pets-save-warning'
  box.setAttribute('role','status')
  box.setAttribute('aria-live','polite')
  const p=document.createElement('p')
  const close=document.createElement('button')
  close.type='button';close.textContent='知道了';close.onclick=()=>box.remove()
  box.append(p,close)
  const anchor=document.getElementById('pets-c-storage-guard')||document.getElementById('pets-storage-guard')||document.querySelector('main > header')
  if(anchor)anchor.after(box)
  else document.body.prepend(box)
 }
 box.querySelector('p').textContent=restricted?'本地存储受限，刚才的阅读进度或书签未能保存到本机（当前页面进度仍保留，可打印或导出留存）。':'本地存储空间已满，刚才的阅读进度或书签未能保存到本机（当前页面进度仍保留，请清理空间或打印备份）。'
}
function clearBookSaveWarning(){
 const box=document.getElementById('pets-d-storage-warning')
 if(box)box.remove()
}
function writeBookStorage(key,value){
 const st=getBookStorage()
 if(!st){mountBookSaveWarning(null);return false}
 try{
  st.setItem(key,JSON.stringify(value))
  clearBookSaveWarning()
  return true
 }catch(err){
  mountBookSaveWarning(err)
  return false
 }
}
function readPoint(key){
 const st=getBookStorage()
 if(!st)return
 try{
  const m=JSON.parse(st.getItem(key))
  if(m&&[0,1].includes(m.route)&&Number.isInteger(m.page)&&chapterNums[m.page])return m
 }catch{}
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

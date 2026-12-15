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
let route=0, toc=false, bookmark=null
try{
 const mark=JSON.parse(localStorage.getItem('petBookV4'))
 if(mark&&[0,1].includes(mark.route)&&chapterNums[mark.page]&&Number.isInteger(mark.page))bookmark=mark
}catch{}
function bookPage(n=page){
 const [title,body,key,scene]=n<2?storyStart[n]:endings[route][n-2]
 return {title,body,key,scene,full:['home','book'].includes(key)}
}
function bookPicture(n=page){
 const {key,scene,title}=bookPage(n)
 const drawing=portrait(3,scene)
 return `<div class="leafArt ${key} leaf${n}" role="img" aria-label="${title}">${key?`<img alt="" src="media/${key}.png" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${drawing}</span>` :drawing}</div>`
}
function turnBook(n,r=route){
 page=n;route=r;toc=false;render()
 if(matchMedia('(max-width:850px)').matches)scrollTo(0,0)
}
function saveMark(){
 bookmark={page,route}
 try{localStorage.setItem('petBookV4',JSON.stringify(bookmark))}catch{}
 render()
}
function printBook(){
 const pages=document.createElement('aside')
 pages.id='paperBook'
 pages.innerHTML=chapterNums.map((t,n)=>`<article>${bookPicture(n)}<small>炭团住下来　 · 　${t}</small><h2>${bookPage(n).title}</h2><p>${bookPage(n).body}</p></article>`).join('')
 document.body.append(pages)
 Promise.allSettled([...pages.querySelectorAll('img')].map(x=>x.decode())).then(()=>{
  window.addEventListener('afterprint',()=>pages.remove(),{once:true})
  window.print()
 })
}
window.petViews.d=()=>{
 const {title,body}=bookPage()
 const marked=bookmark&&page===bookmark.page&&route===bookmark.route
 const link=(n,label,r=route)=>btn(label,'turnBook('+n+','+r+')')
 const next=page===1?link(2,'留一个纸箱',0)+link(2,'铺好窗台',1):page===5?link(1,'换个结局'):link(page+1,'下一页　→')
 return `<div class="shelf"><b>毛孩子故事馆　/　炭团住下来</b><div>${btn(toc?'收起目录':'目录','toc=!toc;render()')}${bookmark&&!marked?link(bookmark.page,'回书签 '+(bookmark.page+1),bookmark.route):btn(marked?'已夹书签':'夹书签','saveMark()')}</div></div>
 ${toc?`<div class="contents">${chapterNums.map((t,n)=>link(n,t+'　'+bookPage(n).title)).join('')}</div>`:''}
 <div class="spread">${bookPicture()}<div class="leafText"><small>第 ${chapterNums[page]} 章　 /　 ${page<2?'初遇':route?'窗台篇':'纸箱篇'}</small>
 <h1>${title}</h1><p>${body}</p>
 ${page===1?'<b>那晚，你想让它睡在哪儿？</b>':''}
 <div class="turns">${page?link(page-1,'← 上一页'):''}${next}</div>
 <div class="pageLine">0${page+1}<progress value="${page+1}" max="6"></progress>06</div></div></div>
 <div class="bookTools">${btn('收藏这一页','makePrint(3)')}${btn('打印六页 · 存为 PDF','printBook()')}${btn('典藏版预览 ↗','offer(3)')}${!marked&&bookmark?btn('书签移到本页','saveMark()'):''}</div>`
}

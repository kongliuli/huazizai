window.petViews={}
window.petCatalog={}
const names=['毛孩子成就局','它有多爱你','毛孩子平行世界','毛孩子故事馆']
const styles=['赛场球星卡 · 收集勋章','蜜桃信笺 · 默契问答','主题馆 · 收集身份','午后绘本 · 翻页试读']
const ids=['a','b','c','d'], $=s=>document.querySelector(s)
let pick=-1, earned=new Set(), answers=[], world=0,page=0
try{pick=ids.indexOf(localStorage.getItem('petGalleryChoice'))}catch{}
function btn(label,call,on=false){return `<button class="${on?'on':''}" onclick="${call}">${label}</button>`}
function choose(i){
 pick=pick===i?-1:i
 try{localStorage.setItem('petGalleryChoice',ids[pick]||'')}catch{}
 render()
}
const offers=[
 ['¥6　典藏勋章包','三款珐琅徽章与一张颁奖海报。'],
 ['¥12　大橘的长信','按相处片段创作的信件和一张纪念卡。'],
 ['¥18　主题海报套装','同一主题下三处场景的个性化肖像。'],
 ['¥19.9　完整电子绘本','两条故事线和可打印的六页 PDF。']]
function offer(i){
 $('dialog h2').textContent=offers[i][0]
 $('dialog p').textContent=offers[i][1]+' 这是商品预览，不会扣款或生成订单。'
 $('dialog figure').innerHTML=i===2?$('.collection canvas').outerHTML:i<2?document.querySelector(".stage .poster").outerHTML:bookPicture()
 if(i===2)fillCovers()
 $('dialog').showModal()
}
const slogans=['ROOKIE  /  07','Dear you,','ORBIT  01','炭团住下来']
function poster(i,cover=false){
 const k=ids[i],n=cover?0:[Math.min(3,earned.size),Math.min(3,answers.length),world,page%3][i]
 const src=[['corgi'],['orange','paw','shy','love'],['moon','nebula','ocean'],['book','sleep','home']][i][i===0?0:n]
 const label=[['07','★','★★','★★★'][n],['♡','♡','♡','♥'][n],['LUNA','IRIS','TIDE'][n],['壹','贰','叁'][n]][i]
 return `<div class="poster ${k} scene${n}"><i></i><strong>${label}</strong><img src="media/${src}.png" alt="${['柯基芝士','大橘','暹罗猫夜泊','黑白猫炭团'][i]}" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${portrait(i,n)}</span><em>${cover?slogans[i]:[['CHEESE   /   07','MOST VALUABLE PUP','DOUBLE STAR','ALL STAR'][n],'from Orange',['01  /  MOON','02  /  NEBULA','03  /  OCEAN'][n],'炭团住下来'][i]}</em></div>`
}
function render(){
 const i=ids.indexOf(location.hash.slice(1).split("/")[0])
 document.body.className=ids[i]||'gallery'
 document.title=(names[i]||'毛孩子产品')+' · 化自在'
 $('nav').innerHTML=ids.map((k,j)=>`<a href="#${k}" aria-label="${names[j]}" class="${i===j?'on':''}">${k.toUpperCase()}</a>`).join('')
 $('footer').innerHTML=`<small>本地设计样稿　/　无真实交易</small>`+(i<0?(pick<0?'选一款喜欢的画风': '你的首选　'+names[pick]):'<a href="#home">← 返回主题大厅</a>')
 document.querySelector('nav').insertAdjacentHTML('beforeend','<a class="album-link" href="#album">作品夹</a>')
 exitAlbum()
 if(location.hash==='#album'){
  document.title='我的作品夹 · 化自在'
  document.querySelector('footer').innerHTML='<a href="#home">← 返回主题大厅</a>'
  renderAlbum(true);return
 }
 if(i<0){renderLibrary();return}
 $("section").innerHTML=window.petViews[ids[i]]()
 if(i===2)fillCovers()
 rememberVisit()
}
onhashchange=()=>{render();scrollTo(0,0)}

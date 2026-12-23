window.petViews=window.petViews||{}
window.petCatalog=window.petCatalog||{}
const names=['毛孩子成就局','它有多爱你','毛孩子平行世界','毛孩子故事馆']
const styles=['赛场球星卡 · 收集勋章','蜜桃信笺 · 默契问答','主题馆 · 收集身份','午后绘本 · 翻页试读']
const ids=['a','b','c','d'], $=s=>document.querySelector(s)
let pick=-1, earned=new Set(), answers=[], world=0,page=0, routeToken=0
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
 ['¥19.9　典藏绘本','两条故事线和可打印的六页 PDF。']]
const slogans=['ROOKIE  /  07','Dear you,','ORBIT  01','炭团住下来']
function poster(i,cover=false){
 const k=ids[i],n=cover?0:[Math.min(3,earned.size),Math.min(3,answers.length),world,page%3][i]
 const src=[['corgi'],['orange','paw','shy','love'],['moon','nebula','ocean'],['book','sleep','home']][i][i===0?0:n]
 const label=[['07','★','★★','★★★'][n],['♡','♡','♡','♥'][n],['LUNA','IRIS','TIDE'][n],['壹','贰','叁'][n]][i]
 return `<div class="poster ${k} scene${n}"><i></i><strong>${label}</strong><img src="media/${src}.png" alt="${['柯基芝士','大橘','暹罗猫夜泊','黑白猫炭团'][i]}" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${portrait(i,n)}</span><em>${cover?slogans[i]:[['CHEESE   /   07','MOST VALUABLE PUP','DOUBLE STAR','ALL STAR'][n],'from Orange',['01  /  MOON','02  /  NEBULA','03  /  OCEAN'][n],'炭团住下来'][i]}</em></div>`
}
function clearLoaderNotice(){
 const box=document.getElementById('pet-loader-status')
 if(box)box.remove()
}
function showLoaderNotice(label,retryFn,targetId){
 if(targetId){
  const target=document.getElementById(targetId)
  if(target){
   target.textContent=''
   const span=document.createElement('span')
   span.textContent='未能加载'+label+'，请检查网络后重试。 '
   const retryBtn=document.createElement('button')
   retryBtn.type='button';retryBtn.className='pet-retry-btn';retryBtn.textContent='重试'
   retryBtn.onclick=()=>{target.textContent='';retryFn()}
   target.append(span,retryBtn)
   return
  }
 }
 clearLoaderNotice()
 const box=document.createElement('div')
 box.id='pet-loader-status'
 box.setAttribute('role','alert')
 box.style.cssText='box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:12px 0;padding:12px 16px;border-radius:12px;border:1.5px solid #b43c24;background:#fff6f2;color:#3d1810;font-size:14px'
 const p=document.createElement('p')
 p.style.margin='0'
 p.textContent='未能加载'+label+'，当前可能处于离线状态。'
 const actions=document.createElement('div')
 actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap'
 const retry=document.createElement('button')
 retry.type='button';retry.id='pet-retry-dialog';retry.textContent='重试'
 retry.onclick=()=>{clearLoaderNotice();retryFn()}
 const close=document.createElement('button')
 close.type='button';close.textContent='关闭'
 close.onclick=clearLoaderNotice
 actions.append(retry,close)
 box.append(p,actions)
 const header=document.querySelector('main > header')
 if(header)header.after(box)
 else document.body.prepend(box)
}
async function makePrintProxy(i){
 clearLoaderNotice()
 try{
  await window.petLoader.loadBundle('print')
  if(typeof window.makePrint==='function'&&window.makePrint!==makePrintProxy){
   return window.makePrint(i)
  }
 }catch{
  window.makePrint=makePrintProxy
  showLoaderNotice('纪念卡制作工具',()=>window.makePrint(i))
 }
}
async function offerProxy(i){
 clearLoaderNotice()
 try{
  await window.petLoader.loadBundle('sample')
  if(typeof window.offer==='function'&&window.offer!==offerProxy){
   return window.offer(i)
  }
 }catch{
  window.offer=offerProxy
  showLoaderNotice('样品试阅',()=>window.offer(i))
 }
}
async function openTrialProxy(){
 clearLoaderNotice()
 try{
  await window.petLoader.loadBundle('trial')
  if(typeof window.openTrial==='function'&&window.openTrial!==openTrialProxy){
   return window.openTrial()
  }
 }catch{
  window.openTrial=openTrialProxy
  showLoaderNotice('额外赠品演示',()=>window.openTrial(),'packStatus')
 }
}
window.makePrint=makePrintProxy
window.offer=offerProxy
window.openTrial=openTrialProxy
function hasCorruptMedals(){
 const checks=[['pet.medals.v1',Array.isArray],['pet.medals.card.v1',v=>v===null||Array.isArray(v)]]
 for(const [key,isValid] of checks){
  let raw=null
  try{raw=localStorage.getItem(key)}catch{return false}
  if(raw===null||raw==='')continue
  try{
   if(!isValid(JSON.parse(raw)))return true
  }catch{return true}
 }
 return false
}
function mountRoute(i){
 $("section").innerHTML=window.petViews[ids[i]]()
 if(i===2&&typeof fillCovers==='function')fillCovers()
 if(location.hash==="#c/personality"&&typeof mountPersonality==='function')mountPersonality()
 rememberVisit()
}
function showRouteError(i){
 $("section").innerHTML=`<div class="route-status route-error" role="alert" style="max-width:520px;margin:48px auto;padding:20px 24px;border-radius:14px;border:1.5px solid currentColor;text-align:center"><h2 style="margin:0 0 8px;font-size:20px">未能加载「${names[i]}」</h2><p style="margin:0 0 16px;opacity:.85">当前网络不可用或资源暂时无法读取，请检查连接后重试。</p><div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><button type="button" id="pet-retry-load" onclick="render()">重新加载</button><a href="#home" style="display:inline-flex;align-items:center;padding:9px 18px;border-radius:30px;border:1px solid currentColor">返回主题大厅</a></div></div>`
}
function render(){
 const token=++routeToken
 clearLoaderNotice()
 const hash=location.hash
 const i=ids.indexOf(hash.slice(1).split("/")[0])
 document.body.className=ids[i]||'gallery'
 document.title=(names[i]||'毛孩子产品')+' · 化自在'
 const navLabels=['成就','来信','世界','故事']
 $('nav').innerHTML=ids.map((k,j)=>`<a href="#${k}" aria-label="${navLabels[j]} · ${names[j]}" class="${i===j?'on':''}">${navLabels[j]}</a>`).join('')
 $('footer').innerHTML=`<small>本地设计样稿　/　无真实交易</small>`+(i<0?(pick<0?'选一款喜欢的画风': '你的首选　'+names[pick]):'<a href="#home">← 返回主题大厅</a>')
 document.querySelector('nav').insertAdjacentHTML('beforeend',`<a class="album-link${hash==='#album'?' on':''}" href="#album">作品夹</a>`)
 exitAlbum()
 if(hash==='#album'){
  document.title='我的作品夹 · 化自在'
  document.querySelector('footer').innerHTML='<a href="#home">← 返回主题大厅</a>'
  renderAlbum(true);return
 }
 if(i<0){renderLibrary();return}
 const isPersonality=hash==='#c/personality'||hash.startsWith('#c/personality/')
 const bundle=isPersonality?'personality':ids[i]
 const ready=window.petLoader?.isLoaded(bundle)&&typeof window.petViews[ids[i]]==='function'&&(!isPersonality||typeof mountPersonality==='function')
 if(ready){mountRoute(i);return}
 $("section").innerHTML=`<div class="route-status" role="status" aria-live="polite" style="padding:48px 16px;text-align:center;opacity:.85">正在加载「${names[i]}」…</div>`
 const preGuard=bundle!=='a'&&hasCorruptMedals()?window.petLoader.loadScript('a.js').catch(()=>{}):Promise.resolve()
 preGuard.then(()=>window.petLoader.loadBundle(bundle)).then(()=>{
  if(token!==routeToken)return
  mountRoute(i)
 },()=>{
  if(token!==routeToken)return
  showRouteError(i)
 })
}
onhashchange=()=>{render();scrollTo(0,0)}

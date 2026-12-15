window.samples={}
const viewer=document.querySelector('#sample')
const samplePart=selector=>viewer.querySelector(selector)
let pieces=[],slide=0
function offer(i){
 const [title,standard,extra]=[
  ['¥6 · 典藏勋章包','自选勋章，导出一张荣誉卡','三枚主题珐琅勋章和一张颁奖海报'],
  ['¥12 · 大橘的长信','一张问答信笺，可写附言','双页长信和一张留念卡'],
  ['¥18 · 主题海报套装','随当前场景制作一张海报','三张带旅程票根的场景海报'],
  ['¥19.9 · 典藏绘本','每条路线六页，均可打印','封面、扉页和两条路线各自的后记']
 ][i]
 pieces=samples[ids[i]]()
 viewer.dataset.area=ids[i]
 samplePart('h2').textContent=title
 samplePart('.base').textContent=standard
 samplePart('.plus').textContent=extra
 samplePart('.printDeluxe').textContent=i===3?'试印当前路线 · 9 页':'试印整套 · '+pieces.length+' 页'
 samplePart('#dedication').hidden=i!==3
 samplePart('.tryBonus').textContent='体验领取 · '+['冠军门票','时光明信片','探索护照','私人书票'][i]
 samplePart('#packStatus').textContent=''
 if(i===3)samplePart('#dedication input').value=inscriptions.get(volume)||''
 samplePart('.dots').innerHTML=pieces.map((item,j)=>`<button aria-label="查看第 ${j+1} 件" onclick="showSlide(${j})">${j+1}</button>`).join('')
 viewer.showModal()
 showSlide(0)
 viewer.scrollTop=0
}
function showSlide(n){
 slide=(n+pieces.length)%pieces.length
 const item=pieces[slide]
 samplePart('.canvasBox').innerHTML=item.html
 samplePart('.caption').textContent=item.title
 samplePart('.blurb').textContent=item.description
 viewer.querySelectorAll('.dots button').forEach((b,i)=>b.setAttribute('aria-pressed',i===slide))
 if(viewer.dataset.area==='c')fillCovers()
}
viewer.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();showSlide(slide+(e.key==='ArrowLeft'?-1:1))
 }
}
viewer.onclose=()=>{pieces=[];samplePart('.canvasBox').replaceChildren()}
let swipeStart
samplePart('.canvasBox').onpointerdown=e=>{swipeStart=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}
samplePart('.canvasBox').onpointerup=e=>{
 if(!swipeStart)return
 const dx=e.clientX-swipeStart[0],dy=e.clientY-swipeStart[1]
 swipeStart=null
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))showSlide(slide+(dx<0?1:-1))
}
window.addEventListener('hashchange',()=>{if(viewer.open)viewer.close()})
samples.d=()=>{
 const book=reading(),pet=bookEscape(bookPet()),title=bookEscape(personalize(book.title))
 const lines=[
  ['给每一扇在雨里打开的门。','后来，每次收到包裹，我都会把空箱子留到第二天。万一有位小房客，想在新房间里看一夜月亮呢？','从前我以为，窗台是朝外看的地方。现在才知道，窗户里有一盏灯的时候，它也是从外面认出家的地方。'],
  ['给愿意等我爬完最后一级台阶的伙伴。','回城后我留着那张车票。停电的时候，总爱把它拿出来看看。票上没有亮光，可身边有一双亮晶晶的眼睛。','好多年过去，那张蓝色明信片已经褪成了浅灰。每次凑近它，还是能闻到海盐的味道。'],
  ['给每一个有点担心明天的夜晚。','后来我也学会烤月亮。每逢朋友遇到难题，我就装一小袋送去。袋口写着：慢慢吃，不着急。','厨房里多了一只小碗，安安静静地等着下一个深夜。偶尔我也会给自己盛一碗，听听风，再听听身旁的呼噜。']
 ][volume]
 const wrap=(kind,body)=>`<div class="keepsake vol${volume} ${kind}">${body}</div>`
 return [
  {title:'藏书封面',description:'沿用你给主角起的名字，封面和内文同步更新。',html:wrap('cover',`<small>毛孩子故事馆　 /　 0${volume+1}</small><strong>${title}</strong>${bookPicture(0)}<em>私 藏 版</em>`)},
  {title:'扉页 · 献给你',description:'故事开始前，留一页给一起生活的日子。',html:wrap('dedication',`<small>献给　${pet}</small><strong>${bookEscape(inscriptions.get(volume)||lines[0])}</strong><i>❦</i><em>${title}</em>`)},
  ...[0,1].map(r=>({title:book.parts[r+1]+' · 后记',description:'打印时会按照阅读路线收录对应后记。',html:wrap('afterword',`<small>${book.parts[r+1]}　 /　 后记</small>${bookScenery(volume,5,r)}<strong>${lines[r+1]}</strong><em>与${pet}一起　 · 　完</em>`)}))
 ]
}
const inscriptions=new Map()
function editInscription(value){
 inscriptions.set(volume,value.trim())
 pieces=samples.d()
 showSlide(1)
}
async function printSelection(){
 const area=viewer.dataset.area
 if(area==='d'){
  viewer.close()
  printBook(true)
  return
 }
 const button=samplePart('.printDeluxe')
 const message=samplePart('#packStatus')
 if(button.disabled)return
 button.disabled=true
 const pack=document.createElement('div')
 pack.className='samplePages'
 const cleanup=()=>{
  pack.remove()
  button.disabled=false
  window.removeEventListener('afterprint',cleanup)
 }
 message.textContent='正在准备印刷页…'
 try{
  const heading=samplePart('h2').textContent.split('·').pop().trim()
  pieces.forEach(({title,html},i)=>{
   const article=document.createElement('article')
   article.innerHTML='<div class="printArt">'+html+'</div><div class="folio"><span></span><b></b></div>'
   article.querySelector('.folio span').textContent=heading+'　/　'+title
   article.querySelector('.folio b').textContent=(i+1)+' / '+pieces.length
   pack.append(article)
  })
  viewer.append(pack)
  const pending=[...pack.querySelectorAll('img')].map(el=>el.decode())
  for(const el of pack.querySelectorAll('canvas[data-theme]')){
   const t=petThemes.find(v=>v.id===el.dataset.theme),n=Number(el.dataset.scene)
   el.width=1080;el.height=1440
   const img=new Image()
   const key=themeImage(t,n)
   img.src=window.petArt?.[key]||'media/'+key+'.png'
   pending.push(img.decode().catch(()=>{
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(portrait(2,n).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="720" height="840" '))
    return img.decode()
   }).then(()=>paintTheme(el.getContext('2d'),t,n,img,el.dataset.title,el.dataset.sub)))
  }
  await Promise.all([...pending,document.fonts.ready])
  if(!viewer.open||viewer.dataset.area!==area){cleanup();return}
  message.textContent=''
  viewer.close()
  window.addEventListener('afterprint',cleanup,{once:true})
  window.print()
 }catch{
  cleanup()
  message.textContent='图片未能载入，请重新打开样品后再试。'
 }
}

function mountMedals(){
 const panel=document.createElement('details')
 panel.id='medals'
 panel.innerHTML=`<summary>风味勋章馆　<span id="medal-count"></span></summary>
 <p style="font-size:14px">称号取决于口味偏好。分类勋章每类吃满 10 道点亮，取消勾选后同步调整。海报只展示点亮的勋章。</p>
 <div id="medal-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(125px,100%),1fr));gap:8px"></div>
 <button id="medal-save" class="primary" style="margin-top:14px">预览勋章海报</button>`
 el('feature').append(panel)
 const colors=['#a13f26','#1a6170','#934224','#386349','#98435d','#5b427e','#145b50','#984016','#303465','#994820','#9f252a']
 const words=['街','面','家','宴','甜','童','城','早','夜','全','百']
 const titles=['街头寻味家','嗦粉面霸','家乡菜行家','饭局召集人','甜品鉴赏家','童年收藏家','街巷百晓生','晨光寻味家','月下食客','五味全能王','百味大满贯']
 function seal(g:CanvasRenderingContext2D,id:number,x:number,y:number,r:number,active:boolean){
  g.save();g.translate(x,y);g.scale(r/100,r/100)
  const color=active?colors[id]:'#77736d',gold=active?'#ffdc88':'#ddd8cf'
  g.fillStyle=color
  g.beginPath()
  for(let j=0;j<48;j++){
   const t=j*Math.PI/24,rad=j%2?92:100
   g.lineTo(rad*Math.cos(t),rad*Math.sin(t))
  }
  g.closePath();g.fill()
  for(const radius of [83,70]){
   g.strokeStyle=gold;g.lineWidth=radius===83?3:1.5
   g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.stroke()
  }
  g.fillStyle=gold
  for(let j=0;j<24;j++){
   g.rotate(Math.PI/12)
   g.beginPath();g.arc(76,0,j%3?1.6:3,0,Math.PI*2);g.fill()
  }
  g.textAlign='center';g.textBaseline='middle'
  g.font='bold 86px SimSun,serif';g.fillText(words[id],0,5)
  g.restore()
 }
 let dirty=true
 function compute(){
  const counts=groups.map(group=>group.slice(1).filter(dish=>state.items.includes(dish)).length)
  const amounts=[...counts,...foodBooks.map(book=>book.dishes.filter(dish=>shelfState.collection?.includes(dish)).length),Math.min(...counts),state.items.length]
  const targets=[10,10,10,10,10,24,24,24,24,5,100]
  const labels=[...groups.map(g=>g[0]),...foodBooks.map(book=>book.name),'每类至少','经典百味']
  const ids:number[]=[]
  titles.forEach((_,i)=>{if(amounts[i]>=targets[i])ids.push(i)})
  return {amounts,targets,labels,ids}
 }
 function updateSummary(ids:number[]){
  el('medal-count').textContent=ids.length+' / '+titles.length
  el('medal-save').disabled=!ids.length
 }
 function renderGrid(){
  dirty=false
  const {amounts,targets,labels,ids}=compute()
  updateSummary(ids)
  const grid=el('medal-grid')
  grid.replaceChildren()
  titles.forEach((title,i)=>{
   const earned=amounts[i]>=targets[i]
   const item=document.createElement('div')
   item.style.cssText='text-align:center;border:1px solid #38231320;padding:12px 4px;border-radius:10px;background:'+(earned?'#fff2da':'#f7f5ef')
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=200
   canvas.style.cssText='display:block;width:84px;max-width:100%;margin:0 auto 6px;opacity:'+(earned?1:.48)
   const ctx=canvas.getContext('2d')
   if(ctx)seal(ctx,i,100,100,98,earned)
   const name=document.createElement('b'),caption=document.createElement('div')
   name.textContent=title;name.style.fontSize='14px'
   caption.style.cssText='font-size:12px;margin-top:4px;color:#665647'
   caption.textContent=labels[i]+' '+Math.min(amounts[i],targets[i])+'/'+targets[i]+(earned?' ✓':'')
   item.append(canvas,name,caption);grid.append(item)
  })
 }
 const save=el('medal-save')
 save.onclick=()=>{
  const {ids}=compute()
  if(!ids.length)return
  const cv=document.createElement('canvas')
  cv.width=1080;cv.height=1440
  const g=cv.getContext('2d')
  if(!g)return
  g.fillStyle='#183b36';g.fillRect(0,0,1080,1440)
  g.fillStyle='#fff3d9';g.fillRect(36,36,1008,1368)
  g.strokeStyle='#ae853e';g.lineWidth=3;g.strokeRect(56,56,968,1328)
  g.textAlign='center';g.fillStyle='#91441e'
  g.font='bold 27px Microsoft Yahei';g.fillText('风 味 收 集 社    /    收 藏 证 书',540,142)
  g.fillStyle='#183b36';g.font='bold 84px SimSun';g.fillText('我的风味勋章',540,260)
  g.font='32px Microsoft Yahei';g.fillText('已点亮 '+ids.length+' 枚',540,332)
  const cols=ids.length===1?1:ids.length<=4?2:3,rows=Math.ceil(ids.length/cols)
  const r=cols===1?238:cols===2?151:rows===4?82:108
  ids.forEach((id,i)=>{
   const row=Math.floor(i/cols),num=Math.min(cols,ids.length-row*cols)
   const x=540+(i%cols-(num-1)/2)*920/cols,y=788+(row-(rows-1)/2)*920/rows
   seal(g,id,x,y,r,true)
   g.font='bold '+(cols===3?34:44)+'px Microsoft Yahei'
   g.fillText(titles[id],x,y+r+49)
  })
  g.font='26px Microsoft Yahei';g.fillText('化 自 在    ·    食 味 纪 念',540,1333)
  const url=cv.toDataURL()
  lastTrigger=save;el('story').replaceChildren();el('dlg-status').textContent=''
  $('dialog img').src=url
  el('save').onclick=()=>download(url,'我的风味勋章.png')
  dlg.showModal();dlg.scrollTop=0
 }
 function markDirty(){
  dirty=true
  if(panel.open)renderGrid()
  else updateSummary(compute().ids)
 }
 panel.addEventListener('toggle',()=>{if(panel.open&&dirty)renderGrid()})
 onSync(markDirty)
 markDirty()
}
mountMedals()

type MealEntry={dish:string,date:string,place:string,note:string,photo:string}
const mealState=state as typeof state & {meals?:MealEntry[]}
const menuNames=[...new Set([...all,...foodBooks.flatMap(book=>book.dishes)])]
function validMeals(entries:any){
 return Array.isArray(entries)&&entries.length<=100&&entries.every(m=>m&&
  menuNames.includes(m.dish)&&typeof m.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(m.date)&&
  Number.isFinite(Date.parse(m.date))&&new Date(m.date).toISOString().slice(0,10)===m.date&&
  typeof m.place==='string'&&m.place.length<=32&&typeof m.note==='string'&&m.note.length<=100&&
  typeof m.photo==='string'&&m.photo.length<=95000&&(!m.photo||/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(m.photo)))
}
function mountMeals(){
 const panel=document.createElement('details')
 panel.id='meals'
 panel.innerHTML=`<summary>美食手账 · <span id="meal-count"></span></summary>
 <style>
 #meals [hidden]{display:none!important}
 #meals .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(165px,100%),1fr));gap:10px}
 #meals :is(select,input,textarea){width:100%;min-width:0;box-sizing:border-box;padding:10px;border:1px solid #d8c4b3;background:#fffdfa;border-radius:10px;font:16px system-ui;color:#40281a}
 #meals label{display:block;min-width:0;font-size:14px;line-height:2}
 #meals article{border-top:1px dashed #cbaf97;margin-top:14px;padding-top:14px;overflow-wrap:anywhere}
 #meals img{width:84px;height:84px;object-fit:cover;border-radius:14px;float:left;margin:0 12px 10px 0}
 #meals .row{clear:both;flex-wrap:wrap;margin-top:10px}
 #meals small{color:#775443}
 </style>
 <p>同一道菜可以记多次。手账独立保存，不改变百道菜单，不进入菜单分享码和口味海报。制作单餐卡时，可自行选择展示内容。明文备份会包含照片、地点和评价。</p>
 <div class="fields"><label>吃了什么<select id="meal-dish"></select></label><label>哪一天<input type="date" id="meal-date"></label></div>
 <label>店名或地点 · 可选<input id="meal-place" maxlength="32" placeholder="放学路上的小店"></label>
 <label>记一句 · 可选<textarea rows="2" maxlength="100" id="meal-note" placeholder="老板记得我爱吃焦一点的锅贴。"></textarea></label>
 <div class="row"><label class="upload">选一张照片<input id="meal-file" hidden type="file" accept="image/*"></label><button id="meal-remove" hidden>移除照片</button></div>
 <img id="meal-photo" alt="本次配图" hidden>
 <div class="row"><button class="primary" id="meal-add">记下这一餐</button><button id="meal-cancel" hidden>取消修改</button></div>
 <p role="status" id="meal-msg"></p><div id="meal-list"></div>`
 el('feature').append(panel)
 const dish=el('meal-dish'),date=el('meal-date'),place=el('meal-place'),note=el('meal-note'),msg=el('meal-msg'),add=el('meal-add')
 const meals=mealState.meals??[]
 let editing=-1,photo='',ticket=0
 function choices(){
  const picked=new Set([...state.items,...(shelfState.collection||[])])
  const old=dish.value
  dish.replaceChildren()
  for(const name of [...picked,...menuNames.filter(x=>!picked.has(x))])dish.add(new Option((picked.has(name)?'✓ ':'')+name,name))
  if(old) dish.value=old
 }
 panel.ontoggle=()=>{if(panel.open)choices()}
 function picture(url:string){
  ticket++;photo=url;add.disabled=false
  el('meal-remove').hidden=el('meal-photo').hidden=!url
  if(url)el('meal-photo').src=url
  else el('meal-photo').removeAttribute('src')
 }
 function reset(){
  editing=-1;picture('');place.value=note.value=''
  const now=new Date()
  date.value=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  add.textContent='记下这一餐';el('meal-cancel').hidden=true
 }
 el('meal-remove').onclick=()=>picture('')
 el('meal-cancel').onclick=()=>{reset();msg.textContent='已取消修改。'}
 el('meal-file').onchange=async()=>{
  const input=el('meal-file'),file=input.files[0];input.value=''
  if(!file)return
  const token=++ticket
  add.disabled=true;msg.textContent='正在本机压缩照片…'
  try{
   if(!file.type.startsWith('image/')||file.size>16000000)throw Error()
   const bitmap=await createImageBitmap(file)
   try{
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,480/Math.max(bitmap.width,bitmap.height))
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    const g=canvas.getContext('2d')!
    g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(bitmap,0,0,canvas.width,canvas.height)
    for(const quality of [.78,.58,.38]){
     const data=canvas.toDataURL('image/jpeg',quality)
     if(data.length<=95000){
      if(ticket===token){picture(data);msg.textContent='照片已压缩，保存时只记录缩略图。'}
      return
     }
    }
    throw Error()
   }finally{bitmap.close()}
  }catch{if(ticket===token){add.disabled=false;msg.textContent='无法处理这张照片，原内容已保留。请换一张 16 MB 以内的图片。'}}
 }
 function commit(next:MealEntry[]){
  try{
   const key=kind+'-v1',data=JSON.stringify({...state,meals:next})
   localStorage.setItem(key,data)
   if(localStorage.getItem(key)!==data)throw Error()
  }catch{msg.textContent='保存失败，原记录已保留。请检查可用空间或移除照片。';return false}
  meals.splice(0,meals.length,...next);mealState.meals=meals
  render();return true
 }
 add.onclick=()=>{
  const entry={dish:dish.value,date:date.value,place:place.value.trim(),note:note.value.trim(),photo}
  if(!validMeals([entry])){msg.textContent='请选择菜品和有效日期。';return}
  const next=meals.slice()
  if(editing>=0)next[editing]=entry
  else if(next.length>=100){msg.textContent='手账已满 100 条，请先备份并整理。';return}
  else next.unshift(entry)
  if(commit(next)){reset();msg.textContent='已记下，按用餐日期排列。'}
 }
 function render(){
  el('meal-count').textContent=meals.length+' 餐'
  const list=el('meal-list');list.replaceChildren()
  meals.map((m,i)=>({m,i})).sort((a,b)=>b.m.date.localeCompare(a.m.date)).forEach(({m,i})=>{
   const card=document.createElement('article')
   if(m.photo){const img=new Image();img.alt=m.dish;img.src=m.photo;img.loading='lazy';card.append(img)}
   const name=document.createElement('strong'),info=document.createElement('small'),text=document.createElement('p')
   name.textContent=m.dish;info.textContent=[m.date,m.place].filter(Boolean).join(' · ');text.textContent=m.note
   const actions=document.createElement('div');actions.className='row'
   actions.append(btn('修改',()=>{
    editing=i;dish.value=m.dish;date.value=m.date;place.value=m.place;note.value=m.note;picture(m.photo)
    add.textContent='保存修改';el('meal-cancel').hidden=false;msg.textContent='';dish.focus()
   }),btn('删除',()=>{
    if(!confirm('删除 '+m.date+' 的「'+m.dish+'」手账及配图？'))return
    if(commit(meals.filter((_,j)=>i!==j))){
     if(editing===i)reset();else if(editing>i)editing--
     msg.textContent='已删除这条手账。'
    }
   }))
   actions.append(btn('制作单餐卡',()=>showMealCard(m),true))
   card.append(name,document.createElement('br'),info,text,actions);list.append(card)
  })
 }
 reset();render()
}
mountMeals()

function showMealCard(m:MealEntry){
 const box=document.createElement('dialog')
 box.id='meal-card'
 box.setAttribute('aria-label','单餐纪念卡')
 box.innerHTML=`<div class="dlg-body">
 <style>
 #meal-card{width:min(94vw,480px);max-height:94dvh;overflow:auto}
 #meal-card canvas{width:min(100%,41dvh);height:auto;align-self:center;box-shadow:0 5px 16px #421e1226}
 #meal-card fieldset{border:0;margin:0;padding:0;display:flex;gap:6px;flex-wrap:wrap}
 #meal-card legend{font-size:14px;margin-bottom:6px}
 #meal-card label{display:flex;gap:4px;align-items:center;font-size:14px;min-height:38px}
 #meal-card input{width:18px;height:18px;accent-color:#a13f26;margin:0}
 #meal-card label:has(:disabled){opacity:.45}
 </style>
 <canvas width="1080" height="1440" aria-label="单餐卡预览"></canvas>
 <fieldset><legend>勾选想放进图片的内容</legend></fieldset>
 <div class="row"><button class="primary" id="meal-png">保存 PNG</button><button id="meal-close">返回手账</button></div>
 <small role="status"></small></div>`
 document.body.append(box)
 const fields=box.querySelector('fieldset')!,canvas=box.querySelector('canvas')!,g=canvas.getContext('2d')!
 const save=el('meal-png'),status=box.querySelector('small')!
 const chosen=new Set<string>()
 let revision=0
 for(const [key,title] of Object.entries({photo:'照片',date:'日期',place:'地点',note:'评价'})){
  const label=document.createElement('label'),input=document.createElement('input')
  input.type='checkbox';input.value=key;input.disabled=!m[key as keyof MealEntry]
  input.onchange=()=>{if(input.checked)chosen.add(key);else chosen.delete(key);paint()}
  label.append(input,title);fields.append(label)
 }
 async function paint(){
  const turn=++revision
  save.disabled=true
  status.textContent=''
  const paper='#fff5df',red='#a6381e',ink='#4b2119'
  const rect=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const circle=(x:number,y:number,r:number,c:string)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  function text(t:string,x:number,y:number,size:number,color=ink,width=900){
   g.fillStyle=color;g.textAlign='center';g.font='bold '+size+'px "STSong","SimSun",serif';g.fillText(t,x,y,width)
  }
  rect(0,0,1080,1440,paper)
  for(let x=0;x<1080;x+=60){rect(x,0,30,30,red);rect(x+30,30,30,30,red);rect(x,1380,30,30,red);rect(x+30,1410,30,30,red)}
  text('一 餐 一 记',204,142,44,red)
  text(chosen.has('date')?m.date.replaceAll('-',' . '):'食 味 收 藏',845,140,34,red)
  rect(72,175,936,3,red)
  circle(540,515,303,'#ebcda2');circle(540,503,303,'#fffdf4');circle(540,503,281,red);circle(540,503,274,paper)
  if(chosen.has('photo')){
   const photo=new Image();photo.src=m.photo
   try{await photo.decode()}catch{
    if(turn===revision)status.textContent='照片读取失败，请取消照片后重试。'
    return
   }
   if(turn!==revision||!box.open)return
   const side=Math.min(photo.width,photo.height)
   g.save();g.beginPath();g.arc(540,503,264,0,Math.PI*2);g.clip()
   g.drawImage(photo,(photo.width-side)/2,(photo.height-side)/2,side,side,276,239,528,528);g.restore()
  }else{
   circle(540,503,245,'#306758');circle(540,503,224,'#f7b846')
   for(let i=0;i<10;i++){
    g.save();g.translate(540,503);g.rotate(Math.PI*i/5)
    circle(0,-188,13,red);circle(0,-157,7,paper);g.restore()
   }
   text('食',540,585,230,ink)
  }
  for(const x of [131,948]){
   circle(x,496,14,red);rect(x-2,318,4,142,red);rect(x-2,532,4,142,red)
  }
  text(m.dish,540,922,84)
  const place=chosen.has('place')?m.place:''
  if(place)text(place,540,995,36,red)
  const note=chosen.has('note')?m.note.trim().replace(/\s+/g,' '):''
  if(note){
   const chars=Array.from(note),size=chars.length>80?32:chars.length>46?36:42
   let line='',lines:string[]=[]
   g.font='bold '+size+'px "STSong","SimSun",serif'
   for(const ch of chars){if(g.measureText(line+ch).width>860){lines.push(line);line=''}line+=ch}
   lines.push(line)
   lines.forEach((str,i)=>text(str,540,(place?1138:1100)+(i-(lines.length-1)/2)*51,size))
  }else text('一口好味，值得记住。',540,place?1140:1095,43,red)
  rect(72,1285,936,3,red);text('化 自 在　·　吃 货 图 鉴',540,1345,30,red)
  save.disabled=false
 }
 save.onclick=()=>download(canvas.toDataURL(),'一餐一记-'+m.dish+'.png')
 el('meal-close').onclick=()=>box.close()
 box.onclose=()=>{revision++;box.remove()}
 box.showModal();paint()
}

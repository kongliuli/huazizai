type MealEntry={favorite?:boolean,dish:string,date:string,place:string,note:string,photo:string}
const mealState=state as typeof state & {meals?:MealEntry[]}
const menuNames=[...new Set([...all,...foodBooks.flatMap(book=>book.dishes)])]
function validMeals(entries:any){
 return Array.isArray(entries)&&entries.length<=100&&entries.every(m=>m&&
  (m.favorite===undefined||typeof m.favorite==="boolean")&&menuNames.includes(m.dish)&&typeof m.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(m.date)&&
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
 <small id="meal-guide" role="status"></small>
 <button id="meal-month"  class="primary" hidden>我的美食月报</button>
 <p>同一道菜可以记多次。手账独立保存，不改变百道菜单，不进入菜单分享码和口味海报。制作单餐卡时，可自行选择展示内容。明文备份会包含照片、地点和评价。</p>
 <div class="fields"><label>吃了什么<select id="meal-dish"></select></label><label>哪一天<input type="date" id="meal-date"></label></div>
 <label>店名或地点 · 可选<input id="meal-place" maxlength="32" placeholder="放学路上的小店"></label>
 <label>记一句 · 可选<textarea rows="2" maxlength="100" id="meal-note" placeholder="老板记得我爱吃焦一点的锅贴。"></textarea></label>
 <div class="row"><label class="upload">选一张照片<input id="meal-file" hidden type="file" accept="image/*"></label><button id="meal-remove" hidden>移除照片</button></div>
 <img id="meal-photo" alt="本次配图" hidden>
 <div class="row"><button class="primary" id="meal-add">记下这一餐</button><button id="meal-cancel" hidden>取消修改</button></div>
 <p role="status" id="meal-msg"></p><div id="meal-filters" hidden>
 <style>
 #meal-filters{padding:12px;background:#fbecd6;border-radius:14px;margin:16px 0}
 #meal-filters .row{gap:6px}
 #meal-filters button{flex:auto;font-size:14px;padding:10px 5px}
 #meal-filters [aria-pressed=true]{background:#17483d;color:#fff}
 #meal-list .again{display:block;margin:10px 0 4px auto;clear:both;padding:9px 15px;font-size:14px;color:#854423;border:1px solid #cba781;background:#fff8ed}
 #meal-list .again[aria-pressed=true]{color:#fff;background:#a53e21;border-color:#a53e21}
 </style>
 <input type="search" id="meal-search" placeholder="搜索菜名、店名或地点" aria-label="搜索菜名、店名或地点">
 <div class="row"><button id="meal-every">全部</button><button id="meal-stars">想再吃</button></div>
 <small id="meal-results" role="status"></small>
 </div><div id="meal-list"></div>`
 el('feature').append(panel)
 const dish=el('meal-dish'),date=el('meal-date'),place=el('meal-place'),note=el('meal-note'),msg=el('meal-msg'),add=el('meal-add')
 const meals=mealState.meals??[]
 const nav=document.createElement('nav')
 nav.id='food-shortcuts';nav.setAttribute('aria-label','吃货图鉴快捷入口')
 nav.innerHTML=`<style>
 #food-shortcuts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:14px 0 0}
 #food-shortcuts button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 0;min-width:0;border:1px solid #e6dac4;background:#fcf2de;border-radius:12px;color:#753621;font:bold 13px/1.3 system-ui;letter-spacing:0}
 #food-shortcuts button:first-of-type{background:#17483d;color:#fff4d7;border-color:#17483d}
 #food-shortcuts svg{width:23px;height:23px}
 #food-shortcuts button:hover{box-shadow:inset 0 0 0 2px #ae8553}
 #meal-home{margin:12px 0 0}
 #food-shortcuts button:focus-visible{outline:3px solid #c25c23}
 </style>`
 el('extra').before(nav)
 const search=el('meal-search')
 const jump=(node:HTMLElement)=>{
  node.style.scrollMarginTop='14px'
  node.setAttribute('tabindex','-1')
  node.focus({preventScroll:true})
  node.scrollIntoView({block:'start'})
 }
 function shortcut(id:string,title:string,path:string,run:()=>void){
  const b=document.createElement('button');b.id='quick-'+id;b.type='button'
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="'+path+'"/></svg>'
  b.append(title);b.onclick=run;nav.append(b)
 }
 shortcut('meal','记一餐','M4 12h16a8 8 0 0 1-16 0ZM9 21h6M7 9l12-6M10 10l11-3',()=>{
  panel.open=true;el('meal-guide').textContent=editing>=0?'正在修改一条手账，取消修改后可新增。':'';choices();jump(panel.querySelector('summary')!)
 })
 shortcut('again','想再吃','M12 21 3.7 13a5.9 5.9 0 0 1 8.3-8.4A5.9 5.9 0 0 1 20.3 13Z',()=>{
  panel.open=true;search.value='';onlyStars=true;render()
  if(meals.length)jump(el('meal-filters'))
  else{el('meal-guide').textContent='先记下一餐，再点「想再吃」收藏。';jump(panel.querySelector('summary')!)}
 })
 shortcut('month','月报','M4 5h16v16H4ZM4 10h16M8 3v4M16 3v4M8 17v-2M12 17v-4M16 17v-1',()=>{
  if(meals.length)showMonth(meals)
  else{panel.open=true;el('meal-guide').textContent='记下第一餐后，就能生成美食月报。';jump(panel.querySelector('summary')!)}
 })
 shortcut('book','收藏册','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',()=>{
  const books=el('food-books');books.open=true;jump(books.querySelector('summary'))
 })
 const home=btn('↑ 回到菜单',()=>jump(nav))
 home.id='meal-home';panel.append(home)
 let onlyStars=false
 search.oninput=()=>render()
 el('meal-stars').onclick=()=>{onlyStars=true;render()}
 el('meal-every').onclick=()=>{onlyStars=false;render()}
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
  editing=-1;el('meal-guide').textContent='';picture('');place.value=note.value=''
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
   flushSave()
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
  if(editing>=0)next[editing]={...entry,favorite:!!meals[editing].favorite}
  else if(next.length>=100){msg.textContent='手账已满 100 条，请先备份并整理。';return}
  else next.unshift(entry)
  if(commit(next)){search.value='';onlyStars=false;render();reset();msg.textContent='已记下，按用餐日期排列。'}
 }
 function render(){
  if(meals.length)el('meal-guide').textContent=''
  el('meal-count').textContent=meals.length+' 餐'
  el('meal-month').hidden=!meals.length
  el('meal-month').onclick=()=>showMonth(meals)
  const list=el('meal-list');list.replaceChildren()
  if(!meals.length){search.value='';onlyStars=false}
  el('meal-filters').hidden=!meals.length
  el('meal-every').setAttribute('aria-pressed',String(!onlyStars))
  el('meal-stars').setAttribute('aria-pressed',String(onlyStars))
  el('meal-every').textContent='全部 · '+meals.length
  el('meal-stars').textContent='★ 想再吃 · '+meals.filter(m=>m.favorite).length
  const q=search.value.trim().toLowerCase()
  const hits=meals.map((m,i)=>({m,i})).filter(({m})=>
   (!onlyStars||m.favorite)&&[m.dish,m.place].some(value=>value.toLowerCase().includes(q)))
  el('meal-results').textContent=hits.length?'显示 '+hits.length+' 餐 · 按用餐日期排列':
   q?'没有匹配的记录，试试其他菜名或店名。':'在喜欢的那一餐点「想再吃」，下次就能在这里找到。'
  hits.sort((a,b)=>b.m.date.localeCompare(a.m.date)).forEach(({m,i})=>{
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
   const star=btn(m.favorite?'★ 已收藏':'☆ 想再吃',()=>{
    const next=meals.slice()
    next[i]={...m,favorite:!m.favorite}
    if(commit(next)){
     msg.textContent=m.favorite?'已从想再吃中移除。':'已加入想再吃。'
     const replacement=list.querySelector<HTMLButtonElement>('[data-meal="'+i+'"]')
     ;(replacement||el('meal-stars')).focus({preventScroll:true})
    }
   })
   star.className='again';star.dataset.meal=String(i)
   star.setAttribute('aria-pressed',String(!!m.favorite))
   star.setAttribute('aria-label','想再吃 · '+m.dish+' · '+m.date)
   card.append(name,document.createElement('br'),info,text,actions,star);list.append(card)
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

function showMonth(entries:MealEntry[]){
 const box=document.createElement('dialog')
 box.id='meal-report'
 box.setAttribute('aria-label','我的美食月报')
 box.innerHTML=`<div class="dlg-body">
 <style>
 #meal-report{width:min(94vw,510px);max-height:94dvh;overflow:auto}
 #meal-report canvas{width:min(100%,40dvh);align-self:center;box-shadow:0 5px 18px #421e1233}
 #meal-report select{padding:8px;background:#fff9e9;border:1px solid #bdad96;border-radius:8px;color:#35241a;font-size:16px}
 #report-pics{display:flex;gap:6px;overflow:auto;max-width:100%;padding:4px}
 #report-pics:empty{display:none}
 #report-pics button{padding:2px;flex:0 0 64px;border:2px solid transparent;border-radius:10px}
 #report-pics img{height:56px;object-fit:cover;box-shadow:none}
 #report-pics [aria-pressed=true]{border-color:#9c3417;background:#f4ca86}
 </style>
 <div class="row"><strong>美食月报</strong><select id="report-month" aria-label="选择月份"></select></div>
 <canvas width="1080" height="1440" aria-label="月报预览"></canvas>
 <small id="report-count" role="status"></small>
 <label><input type="checkbox" id="report-days" style="width:18px;height:18px;vertical-align:middle"> 在月历上标出用餐日</label>
 <div id="report-pics"></div>
 <style>
 #report-pics button{position:relative}
 #report-pics [data-order]::after{content:attr(data-order);position:absolute;top:1px;right:1px;background:#16443d;color:white;border-radius:50%;width:20px;line-height:20px}
 #report-edit{border:0;background:#f6efdf;padding:8px;border-radius:10px;margin:0;min-width:0}
 #report-edit select{min-width:0;max-width:100%;width:100%}
 #report-edit button{padding:7px 9px;min-height:36px;font-size:13px;flex:auto}
 #report-edit label{display:flex;align-items:center;gap:10px;font-size:13px;margin-top:6px}
 #report-edit input{width:0;flex:1;accent-color:#16443d}
 </style>
 <fieldset id="report-edit" hidden>
 <select id="report-active" aria-label="调整哪一张"></select>
 <div class="row" style="margin-top:6px"><button id="report-earlier">前移</button><button id="report-later">后移</button><button id="report-reset">居中</button></div>
 <label>左右取景<input id="report-x" type="range" min="0" max="100"></label>
 <label>上下取景<input id="report-y" type="range" min="0" max="100"></label>
 </fieldset>
 <small>仅统计手账记录。照片默认不选，最多选六张。地点和评价不会出现在图片中。</small>
 <div class="row"><button class="primary" id="report-save">保存月报</button><button id="report-close">返回手账</button></div></div>`
 document.body.append(box)
 const month=el('report-month'),pics=el('report-pics'),status=el('report-count'),save=el('report-save')
 const canvas=box.querySelector('canvas')!,g=canvas.getContext('2d')!
 const selected=new Set<MealEntry>()
 const ordered=entries.slice().sort((a,b)=>b.date.localeCompare(a.date))
 for(const key of new Set(ordered.map(m=>m.date.slice(0,7))))month.add(new Option(key.replace('-',' 年 ')+' 月',key))
 let generation=0
 function refresh(){
  selected.clear();pics.replaceChildren()
  const dates=el('report-days')
  dates.checked=false;dates.onchange=render
  const rows=ordered.filter(m=>m.date.startsWith(month.value+'-'))
  const editor=el('report-edit'),active=el('report-active')
  const offsets=new Map<MealEntry,number[]>(),buttons=new Map<MealEntry,HTMLButtonElement>()
  const cache=new Map<MealEntry,HTMLImageElement>()
  let current:MealEntry|undefined
  function placement(i:number,n:number){
   const first=n<=2?n:n===3?1:n===4?2:3
   const bottom=i>=first,cols=bottom?n-first:first
   const w=(912-(cols-1)*16)/cols,h=n<=2?486:235
   return {x:84+(bottom?i-first:i)*(w+16),y:bottom?673:422,w,h}
  }
  function controls(){
   const order=[...selected]
   editor.hidden=!order.length
   active.replaceChildren()
   buttons.forEach((button,m)=>{
    const idx=order.indexOf(m)
    if(idx<0)delete button.dataset.order
    else button.dataset.order=String(idx+1)
   })
   if(!current||!selected.has(current))current=order[0]
   if(!current)return
   order.forEach((m,i)=>active.add(new Option((i+1)+' · '+m.dish+' · '+m.date.slice(5),String(i))))
   const i=order.indexOf(current),img=cache.get(current)
   active.selectedIndex=i
   el('report-earlier').disabled=i===0;el('report-later').disabled=i===order.length-1
   const {w,h}=placement(i,order.length),ratio=img?img.naturalWidth/img.naturalHeight:0
   const pos=offsets.get(current)!
   for(const [axis,k] of [['x',0],['y',1]] as const){
    const slider=el('report-'+axis)
    slider.value=String(pos[k])
    slider.disabled=axis==='x'?ratio<=w/h:ratio>=w/h
   }
  }
  function shift(delta:number){
   if(!current)return
   const order=[...selected],i=order.indexOf(current)
   order.splice(i,1);order.splice(i+delta,0,current)
   selected.clear();order.forEach(m=>selected.add(m));render()
  }
  active.onchange=()=>{current=[...selected][active.selectedIndex];controls()}
  el('report-earlier').onclick=()=>shift(-1)
  el('report-later').onclick=()=>shift(1)
  el('report-reset').onclick=()=>{if(current){offsets.set(current,[50,50]);render()}}
  for(const [i,axis] of ['x','y'].entries()){
   const slider=el('report-'+axis)
   slider.oninput=()=>{if(current){offsets.get(current)![i]=Number(slider.value);render()}}
  }
  controls()
  const counts=new Map<string,number>()
  for(const m of rows){
   counts.set(m.dish,(counts.get(m.dish)||0)+1)
   if(!m.photo)continue
   const b=document.createElement('button'),img=new Image()
   img.alt=m.date+' '+m.dish;img.src=m.photo;img.loading='lazy'
   b.append(img);b.setAttribute('aria-pressed','false')
   b.onclick=()=>{
    if(selected.has(m)){selected.delete(m);cache.delete(m)}
    else if(selected.size<6){
     selected.add(m);current=m;offsets.set(m,[50,50])
     const photo=new Image();photo.src=m.photo;cache.set(m,photo)
    }
    else{status.textContent='已选满六张，请先取消一张。';return}
    b.setAttribute('aria-pressed',String(selected.has(m)))
    render()
   }
   buttons.set(m,b);pics.append(b)
  }
  const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,3)
  const days=new Set(rows.map(m=>m.date)).size
  async function render(){
   if(selected.size)dates.checked=false
   dates.disabled=!!selected.size
   if(!selected.size)g.clearRect(0,0,1080,1440)
   const token=++generation
   save.disabled=true
   status.textContent=rows.length+' 餐 · '+counts.size+' 种菜 · '+days+' 天 · 已选 '+selected.size+' 张照片'
   const order=[...selected],images=order.map(m=>cache.get(m)!)
   controls()
   try{if(images.some(img=>!img.naturalWidth))await Promise.all(images.map(img=>img.decode()))}
   catch{if(token===generation)status.textContent='照片读取失败，请取消选择后再试。';return}
   if(token!==generation||!box.open)return
   controls()
   const paper='#fff2d6',ink='#15443d',gold='#ffca66',red='#b63f22'
   function rect(x:number,y:number,w:number,h:number,color:string){
    g.fillStyle=color;g.fillRect(x,y,w,h)
   }
   function word(t:string,x:number,y:number,size:number,color:string,width=820){
    g.fillStyle=color;g.font='bold '+size+'px "STSong","SimSun",serif';g.textAlign='center';g.fillText(t,x,y,width)
   }
   rect(0,0,1080,1440,paper);rect(38,38,1004,320,ink)
   for(let i=0;i<20;i++){g.beginPath();g.arc(63+i*50,358,13,0,Math.PI*2);g.fillStyle=ink;g.fill()}
   word(month.value.replace('-','  /  ')+'    ·    风 味 月 报',540,121,38,gold)
   word('这个月，吃得有滋味',540,229,80,paper)
   word(rows.length+' 餐     ·     '+counts.size+' 种菜     ·     '+days+' 天有记录',540,310,36,paper)
   if(images.length){
    images.forEach((img,i)=>{
     const {x,y,w,h}=placement(i,images.length)
     const [rx,ry]=offsets.get(order[i])!
     const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale
     g.save();g.beginPath();g.roundRect(x,y,w,h,24);g.clip()
     g.drawImage(img,(img.width-sw)*rx/100,(img.height-sh)*ry/100,sw,sh,x,y,w,h);g.restore()
    })
   }else{
    const [year,mo]=month.value.split('-').map(Number)
    const offset=(new Date(year,mo-1,1).getDay()+6)%7
    const total=new Date(year,mo,0).getDate()
    const marked=new Set(dates.checked?rows.map(m=>Number(m.date.slice(-2))):[])
    for(let i=0;i<7;i++)word('一二三四五六日'[i],150+130*i,451,30,red)
    for(let d=1;d<=total;d++){
     const pos=offset+d-1,x=150+130*(pos%7),y=509+Math.floor(pos/7)*73
     if(marked.has(d)){g.fillStyle=red;g.beginPath();g.arc(x,y,32,0,Math.PI*2);g.fill()}
     word(String(d),x,y+12,34,marked.has(d)?paper:ink)
    }
   }
   rect(84,950,912,3,ink)
   word('本 月 餐 桌   /   记 录 次 数',540,1020,32,red)
   top.forEach(([name,n],i)=>{
    const y=1096+i*86
    word(name,284,y,39,ink,380);rect(502,y-23,320,15,'#ecd9b4')
    rect(502,y-23,320*n/top[0][1],15,red);word(n+' 次',921,y,35,ink,130)
   })
   word('化 自 在   ·   吃 货 图 鉴',540,1372,29,ink)
   save.disabled=false
  }
  render()
 }
 month.onchange=refresh
 save.onclick=()=>download(canvas.toDataURL(),'风味月报-'+month.value+'.png')
 el('report-close').onclick=()=>box.close()
 box.onclose=()=>{generation++;box.remove()}
 box.showModal();refresh()
}

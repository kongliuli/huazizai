function mountBackup(){
 const key=kind+'-v1'
 const area=document.createElement('details')
 area.id='backup'
 area.className='card'
 area.innerHTML=`<summary>备份与恢复</summary>
 <p>备份包含本页全部已保存记录，文件为明文，请妥善保管。临时照片、未提交的草稿和朋友的菜单不会导出。</p>
 <div class="row"><button id="backup-save">下载备份</button><label class="upload">选择备份文件<input hidden type="file" accept=".json" id="backup-load"></label></div>
 <p id="backup-info" role="status"></p>
 <div id="backup-actions" hidden><p>恢复将替换本页记录并重新载入，临时照片和未提交的草稿会清空。系统会在本机保留恢复前的最后一份记录。</p>
 <div class="row"><button id="backup-apply">确认替换</button><button id="backup-cancel">取消</button></div></div>
 <button hidden id="backup-undo">查看恢复前的记录</button>`
 if(B)area.querySelector('p')!.textContent='完整备份含家庭故事、压缩照片和题注，文件为明文。家人接力文件不含照片或题注。'
 el('more-card').after(area)
 if(location.hash==='#backup'){
  area.open=true
  requestAnimationFrame(()=>area.scrollIntoView({block:'center'}))
 }
 const info=el('backup-info'),actions=el('backup-actions')
 const previous=key+'-before-restore'
 function current(){
  if(Y)return {year:state.year,years:state.years,letters:(state as any).letters||{}}
  if(P)return {activePet:state.activePet,pets:state.pets}
  if(B)return {items:state.items,name:state.name,notes:state.notes,storyPhotos:state.storyPhotos,storyDates:storyDates(),profiles:(state as any).profiles||[],projects:(state as any).projects||[]}
  return {items:state.items,collection:shelfState.collection||[],...(mealState.meals?.length?{meals:mealState.meals}:{})}
 }
 function pack(){
  return JSON.stringify({format:'huazizai-1',kind,data:current()})
 }
 function validate(raw:string){
  const obj=JSON.parse(raw)
  if(obj?.format!=='huazizai-1'||obj.kind!==kind)throw Error()
  const data=obj.data
  const string=(value:any,n:number)=>typeof value==='string'&&value.length<=n
  const validItems=(items:any)=>Array.isArray(items)&&items.every(x=>all.includes(x))&&new Set(items).size===items.length
  if(Y){
   const {year,years}=data
   const maxYear=Math.max(2026,new Date().getFullYear())+1
   const validYearKey=(y:string)=>/^\d{4}$/.test(y)&&Number(y)>=2023&&Number(y)<=maxYear
   if(!Number.isInteger(year)||!years||typeof years!=='object'||Array.isArray(years)||!Object.hasOwn(years,year))throw Error()
   for(const [y,answers] of Object.entries(years)){
    if(!validYearKey(y)||!Array.isArray(answers)||answers.length!==8||!answers.every(x=>string(x,60)))throw Error()
   }
   const letters=data.letters===undefined?{}:data.letters
   if(!letters||typeof letters!=='object'||Array.isArray(letters))throw Error()
   for(const [y,v] of Object.entries(letters) as [string,any][]){
    if(!Object.hasOwn(years,y)||!v||!string(v.text,180)||!v.text.trim()||!string(v.name,16)||
       !['paper','night'].includes(v.style)||Object.keys(v).some(k=>!['text','name','style'].includes(k)))throw Error()
   }
   return {year,years,answers:years[year],letters}
  }
  if(P){
   const {activePet,pets}=data
   if(!Number.isInteger(activePet)||!Array.isArray(pets)||!pets[activePet])throw Error()
   const safe=pets.map(({name,date,items,custom,milestones=[]})=>{
    if(!string(name,12)||!string(date,10)||(date&&new Date(date).toISOString().slice(0,10)!==date)||!validItems(items)||!Array.isArray(custom)||custom.length>8||!Array.isArray(milestones)||!milestones.every((x:any)=>x&&string(x.date,10)&&new Date(x.date).toISOString().slice(0,10)===x.date&&string(x.text,28)&&x.text.trim())||!custom.every(x=>string(x,24)&&x.trim()&&!all.includes(x))||new Set(custom).size!==custom.length)throw Error()
    const ordered=milestones.map(({date,text})=>({date,text})).sort((a,b)=>a.date.localeCompare(b.date))
    return {name,date,items,custom,milestones:ordered}
   })
   return {pets:safe,activePet,...safe[activePet]}
  }
  const {items,name,notes}=data
  if(!validItems(items))throw Error()
  if(F){
   const collection=data.collection===undefined?[]:data.collection
   if(!validCollection(collection))throw Error()
   const meals=data.meals===undefined?[]:data.meals
   if(!validMeals(meals))throw Error()
   return {items,collection,meals:meals.map(({dish,date,place,note,photo,favorite}:MealEntry)=>({dish,date,place,note,photo,...(favorite?{favorite}: {})}))}
  }
  if(!string(name,12)||!Array.isArray(notes)||!notes.every(x=>string(x,535)))throw Error()
  const {storyPhotos=[]}=data
  if(!Array.isArray(storyPhotos)||storyPhotos.length>notes.length)throw Error()
  const seen=new Set()
  const pictures=storyPhotos.map(({note,src,caption})=>{
   if(!notes.includes(note)||seen.has(note)||!string(caption,60)||typeof src!=='string'||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(src))throw Error()
   seen.add(note)
   return {note,src,caption}
  })
  if(!validStoryDates(data.storyDates,notes))throw Error()
  return {items,name,notes,storyPhotos:pictures,profiles:validateProfiles(data.profiles),projects:validateProjects(data.projects,notes),storyDates:data.storyDates??notes.map(()=> '')}
 }
 function summary(d:any){
  if(Y)return Object.keys(d.years).map(y=>y+' 年 '+d.years[y].filter((x:string)=>x.trim()).length+' 题'+(d.letters?.[y]?' · 含私人信笺':'')).join('、')
  if(P)return d.pets.length+' 份档案，当前为 '+(d.pets[d.activePet].name||'未命名')
  if(B)return (d.name||'我们家')+'，'+d.notes.length+' 则故事，'+(d.profiles?.length||0)+' 份人物档案，'+d.storyPhotos.length+' 张照片，'+d.items.length+' 段记忆'
  return d.items.length+' 道美食，主题收藏 '+d.collection.length+' 款，手账 '+(d.meals?.length||0)+' 餐'
 }
 let pending='',snapshot='',stored:string|null=null,generation=0
 function clear(message=''){
  generation++;pending='';actions.hidden=true;info.textContent=message
 }
 async function preview(raw:string){
  const token=generation
  let d:any
  try{
   d=validate(raw)
   if(B)for(const photo of d.storyPhotos){
    const image=new Image()
    image.src=photo.src
    await image.decode()
    if(token!==generation)return
    if(Math.max(image.naturalWidth,image.naturalHeight)>1280)throw Error()
   }
   if(F)for(const meal of d.meals){
    if(!meal.photo)continue
    const image=new Image()
    image.src=meal.photo
    await image.decode()
    if(token!==generation)return
    if(Math.max(image.naturalWidth,image.naturalHeight)>480)throw Error()
   }
  }catch{if(token===generation)clear('无法读取，请选择「'+title+'」导出的完整备份文件。');return}
  if(token!==generation)return
  flushSave()
  snapshot=pack()
  try{
   stored=localStorage.getItem(key)
  }catch{
   if(token===generation)clear('当前浏览器禁用了本地存储，无法完成恢复，请检查隐私设置后重试。')
   return
  }
  pending=JSON.stringify(d)
  info.textContent='当前为 '+summary(current())+'。恢复后为 '+summary(d)+'。'
  actions.hidden=false
 }
 el('backup-save').onclick=()=>{
  flushSave()
  let url=''
  try{
   url=URL.createObjectURL(new Blob([pack()],{type:'application/json'}))
   download(url,title+'-备份-'+new Date().toISOString().slice(0,10)+'.json')
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch{
   if(url)try{URL.revokeObjectURL(url)}catch{}
   clear('导出备份失败，请重试或检查浏览器下载权限与可用内存。')
  }
 }
 el('backup-load').onchange=async(e:any)=>{
  const f=e.target.files[0];e.target.value=''
  clear()
  const token=generation
  if(!f)return
  if(f.size>32*1024*1024)return clear('文件超过 32 MB，请检查文件。')
  try{const raw=await f.text();if(token===generation)preview(raw)}catch{if(token===generation)clear('读取文件失败。')}
 }
 el('backup-cancel').onclick=()=>clear('已取消，记录未变。')
 el('backup-apply').onclick=()=>{
  if(!pending)return
  flushSave()
  if(snapshot!==pack())return clear('记录已有变化，请重新选择文件再确认。')
  let withoutUndo=false
  try{
   if(stored!==localStorage.getItem(key))return clear('其他页面已更改记录，请先刷新本页。')
   const old=localStorage.getItem(previous)
   try{
    localStorage.setItem(previous,snapshot)
    localStorage.setItem(key,pending)
   }catch{
    try{localStorage.removeItem(previous)}catch{}
    try{
     localStorage.setItem(key,pending)
     withoutUndo=true
    }catch(error){
     try{
      if(old===null)localStorage.removeItem(previous)
      else localStorage.setItem(previous,old)
     }catch{}
     throw error
    }
   }
  }catch{return clear('本机存储不足或不可用，未替换当前记录。')}
  if(withoutUndo){
   try{sessionStorage.setItem(key+'-restore-notice','1')}catch{}
  }
  location.reload()
 }
 try{
  if(sessionStorage.getItem(key+'-restore-notice')){
   sessionStorage.removeItem(key+'-restore-notice')
   const notice='已恢复记录。因本机存储空间紧张，未保留恢复前的本地撤销副本。'
   info.textContent=notice
   notify(notice)
  }
 }catch{}
 try{el('backup-undo').hidden=!localStorage.getItem(previous)}catch{}
 el('backup-undo').onclick=()=>{
  clear()
  try{preview(localStorage.getItem(previous)||'')}catch{clear('无法读取本机记录。')}
 }
}
mountBackup()

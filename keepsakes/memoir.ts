// A static edition contains only the explicitly selected stories and cover.
function mountMemoir(){
 const launcher=btn('编排家庭纪念册',openEdition,true)
 launcher.id='edition'
 el('notes').after(launcher)
 const modal=document.createElement('dialog')
 modal.id='edition-modal'
 modal.setAttribute('aria-label','家庭纪念册')
 modal.style.cssText='width:min(94vw,880px);max-width:94vw;max-height:92vh;padding:18px;overflow:auto'
 modal.innerHTML=`<div class="row"><strong>家庭纪念册</strong><button id="edition-close">返回编辑</button></div>
 <p style="font-size:14px">每则故事可配一张照片。图片和题注自动保存在本机，备份包含压缩图。取消勾选后，本次纪念册会略过整则故事及配图。</p>
 <details id="ed-project"><summary>我的编排工程 · 保存与继续</summary>
 <style>
 #ed-project{padding:12px;background:#e6efe8;border-radius:12px;color:#21493e}
 #ed-project summary{cursor:pointer;font-weight:bold}
 #ed-project input{width:100%;box-sizing:border-box;padding:10px;font:16px system-ui;border-radius:8px;border:1px solid #79978c}
 #ed-project .row{flex-wrap:wrap;gap:6px;margin-top:8px}
 #ed-project article{padding:10px 0;border-top:1px solid #b8cec0;overflow-wrap:anywhere}
 #ed-project small{display:block;margin:8px 0}
 </style>
 <small>工程引用当前故事与配图。改写会同步，删除后不再收录。完整备份含工程，接力文件不含工程。打开会替换当前编排。</small>
 <input id="project-name" aria-label="工程名称" placeholder="工程名称，如：外婆的夏天" maxlength="32">
 <div class="row"><button id="project-save" class="primary">另存为新工程</button></div>
 <small role="status" id="project-status"></small><div id="project-list"></div>
 </details>
 <label style="display:block;margin:10px 0">编排方式
 <select id="edition-order" style="font:16px system-ui;max-width:100%;padding:8px;border-radius:8px">
 <option value="original">按收录顺序</option><option value="speaker">按讲述人分章 · 含目录</option><option value="time">按时间编排 · 含年表</option><option value="bio">人物小传 · 按讲述人</option></select></label>
 <div id="bio-fields" hidden>
 <style>
 #bio-fields{background:#f6eddd;border-left:4px solid #225349;padding:12px}
 #bio-fields label{display:block;margin:6px 0}
 #bio-fields :is(input,select,textarea){box-sizing:border-box;display:block;width:100%;padding:8px;margin:4px 0;font:16px/1.5 system-ui;border:1px solid #bfaf95;border-radius:8px}
 </style>
 <label>讲述人<select id="bio-person"></select></label>
 <label>人物简介（可选）<textarea rows="3" maxlength="180" id="bio-intro" placeholder="写下这个人的经历、习惯或你记得的一个细节"></textarea></label>
 <label>家人寄语（可选）<input id="bio-message" maxlength="60"></label>
 <small id="bio-count" role="status"></small>
 <div class="row" style="margin:10px 0;flex-wrap:wrap"><button class="primary" id="bio-store">保存人物档案</button><button id="bio-revert">撤回修改</button><button id="bio-drop">删除档案</button></div>
 <small id="bio-state" role="status" style="display:block;color:#813d20"></small>
 <small>按讲述人称呼保存，同名共用一份。完整备份含明文档案，接力文件不含档案。导出前请核对简介和寄语。</small>
 </div>
 <details id="binding"><summary>封面装帧 · 书名、编者与寄语</summary>
 <style>
 #binding{padding:10px 12px;margin:8px 0 14px;background:#f2e9d8;border-radius:12px}
 #binding summary{cursor:pointer;font-weight:bold}
 #binding label[hidden]{display:none}#binding label{display:block;font-size:14px;line-height:1.8;margin-top:6px;min-width:0}
 #binding input,#binding select{display:block;width:100%;box-sizing:border-box;font:16px system-ui;border:1px solid #c5b79b;border-radius:8px;background:#fffdf7;padding:8px}
 #binding .meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:8px}
 </style>
 <div class="meta"><label>封面风格<select id="binding-style"><option value="letter">东方家书</option><option value="album">复古相册</option><option value="report">现代纪实</option></select></label>
 <label>书名<input maxlength="24" id="binding-title" placeholder="默认使用家庭名称"></label>
 <label>编者<input maxlength="16" id="binding-editor" placeholder="可选"></label></div>
 <label>封面寄语<input maxlength="60" id="binding-line" placeholder="写给一起生活过的人"></label>
 <small>封面文字将出现在导出文件中，可随编排工程保存。默认使用内置封面图。</small></details>
 <details id="family-wall"><summary>家庭照片墙 · 选封面</summary>
 <p id="wall-tip" role="status"></p>
 <div id="wall-picks"></div>
 <label><input type="checkbox" id="wall-add"> 在封面后加入照片墙，点击照片可读故事</label>
 <style>
 #family-wall{padding:10px 12px;margin-bottom:12px;border:1px solid #d4c5ad;border-radius:12px}
 #family-wall summary{cursor:pointer;color:#20473f;font-weight:bold}
 #wall-picks{display:flex;gap:8px;overflow:auto;padding:5px 0 12px}
 #wall-picks button{display:flex;flex-direction:column;align-items:center;flex:none;width:94px;padding:5px;border-radius:8px;font:14px system-ui;background:#fffaf1;border:2px solid transparent}
 #wall-picks img{width:80px;height:74px;object-fit:cover;box-shadow:none;margin-bottom:4px}
 #wall-picks [aria-pressed=true]{border-color:#245348;background:#e6eee6;color:#173b30}
 #wall-tip{font:14px/1.5 system-ui;margin:9px 0}
 </style></details>
 <div id="edition-list" style="max-height:32vh;overflow:auto"></div>
 <div class="row" style="margin:12px 0"><button id="edition-save" class="primary">保存离线纪念册</button><button id="edition-print">打印 / 存为 PDF</button></div>
 <iframe title="家庭纪念册预览" style="width:100%;height:35vh;border:1px solid #c4bca8"></iframe>`
 document.body.append(modal)
 const frame=modal.querySelector('iframe')!
 const busy=new Set<string>()
 const blobCache=new Map<string,string>()
 function dataUrlToBlobUrl(src:string){
  if(!src.startsWith('data:'))return src
  const cached=blobCache.get(src)
  if(cached)return cached
  const comma=src.indexOf(',')
  const mime=/^data:([^;]+)/.exec(src)?.[1]||'image/jpeg'
  const bin=atob(src.slice(comma+1))
  const bytes=new Uint8Array(bin.length)
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
  const url=URL.createObjectURL(new Blob([bytes],{type:mime}))
  blobCache.set(src,url)
  return url
 }
 function syncBlobCache(){
  const active=new Set(state.storyPhotos.map(p=>p.src))
  for(const [src,url] of blobCache){
   if(!active.has(src)){URL.revokeObjectURL(url);blobCache.delete(src)}
  }
 }
 function clearBlobCache(){
  for(const url of blobCache.values())URL.revokeObjectURL(url)
  blobCache.clear()
 }
 const persistedCaptions=new Map<string,string>()
 const dirtyCaptions=new Map<string,{input:HTMLInputElement,status:HTMLElement}>()
 let captionTimer:number|null=null
 function syncPersistedCaptions(){
  persistedCaptions.clear()
  for(const photo of state.storyPhotos)persistedCaptions.set(photo.note,photo.caption)
 }
 function flushCaptions(){
  if(captionTimer!==null){clearTimeout(captionTimer);captionTimer=null}
  if(!dirtyCaptions.size)return true
  const pendingEntries=Array.from(dirtyCaptions.entries())
  dirtyCaptions.clear()
  const ok=savePictures(state.storyPhotos)
  if(ok){
   for(const [note,{status}] of pendingEntries){
    const photo=state.storyPhotos.find(p=>p.note===note)
    if(photo)persistedCaptions.set(note,photo.caption)
    status.textContent='已保存到本机'
   }
   return true
  }
  state.storyPhotos=state.storyPhotos.map(photo=>{
   if(!pendingEntries.some(([note])=>note===photo.note))return photo
   return {...photo,caption:persistedCaptions.get(photo.note)??''}
  })
  for(const [note,{input,status}] of pendingEntries){
   input.value=persistedCaptions.get(note)??''
   status.textContent='未保存，原记录已保留。请检查浏览器存储空间。'
  }
  patchPreviewText()
  return false
 }
 window.addEventListener('pagehide',flushCaptions)
 function savePictures(next:typeof state.storyPhotos){
  try{
   const projects=projectData.projects?.map(p=>{
    if(p.cover<0)return p
    const note=state.notes[p.cover]
    const src=state.storyPhotos.find(item=>item.note===note)?.src
    return src&&next.some(item=>item.note===note&&item.src===src)?p:{...p,cover:-1}
   })
   flushSave()
   const raw=JSON.stringify({...state,storyPhotos:next,projects})
   localStorage.setItem(kind+'-v1',raw)
   state.storyPhotos=next
   if(projects){projectData.projects=projects;renderProjects()}
   return true
  }catch{return false}
 }
 let sequence=0,lastWallKey=''
 function updateLauncher(){
  launcher.disabled=!state.notes.length
  launcher.textContent=state.notes.length?'编排家庭纪念册 · '+state.notes.length+' 则':'写入故事后可编排纪念册'
 }
 new MutationObserver(updateLauncher).observe(el('notes'),{childList:true})
 updateLauncher()
 const person=el('bio-person'),intro=el('bio-intro'),greeting=el('bio-message')
 const data=state as typeof state & {profiles?:FamilyProfile[]}
 const drafts=new Map<string,[string,string]>()
 const manage=btn('管理已保存的人物档案',()=>{
  const panel=document.createElement('dialog')
  panel.id='profile-manager'
  panel.setAttribute('aria-label','人物档案')
  panel.style.cssText='width:min(94vw,560px);padding:18px;max-height:90dvh;overflow:auto'
  panel.innerHTML='<div class="row"><strong>人物档案</strong><button id="profiles-close">返回</button></div><p>改名只调整档案对应的称呼，不会改动原故事。可填写已有讲述人的称呼。</p><div id="profiles-list"></div><p id="profiles-result" role="status"></p>'
  document.body.append(panel)
  const list=el('profiles-list'),status=el('profiles-result')
  function drawProfiles(){
   list.replaceChildren()
   for(const profile of data.profiles||[]){
    const row=document.createElement('details')
    row.style.cssText='border-top:1px solid #cdb89b;padding:12px 0;overflow-wrap:anywhere'
    const title=document.createElement('summary'),description=document.createElement('p')
    const total=state.notes.filter(n=>storyParts(n).speaker===profile.name).length
    title.textContent=profile.name+' · '+(total?total+' 则故事':'暂无对应故事')
    description.textContent=[profile.intro,profile.message].filter(Boolean).join(' ／ ')
    const input=document.createElement('input')
    input.maxLength=12;input.value=profile.name;input.setAttribute('aria-label','档案称呼')
    input.style.cssText='width:100%;font-size:16px;padding:9px;box-sizing:border-box'
    function change(drop:boolean){
     const name=input.value.trim()
     if(!drop&&(!name||data.profiles!.some(p=>p.name===name)||drafts.has(name))){
      status.textContent='请使用尚未保存档案或草稿的新称呼。';return
     }
     if(!confirm(drop?'删除此档案？原故事会保留。':'将「'+profile.name+'」的档案转到「'+name+'」？'))return
     const next=drop?data.profiles!.filter(p=>p!==profile):data.profiles!.map(p=>p===profile?{...p,name}:p)
     if(!saveProfiles(next,status))return
     drafts.delete(profile.name)
     drawProfiles();updateManage()
     status.textContent=drop?'已删除档案。':'已更新称呼。'
    }
    const actions=document.createElement('div');actions.className='row'
    actions.append(btn('更新称呼',()=>change(false)),btn('删除档案',()=>change(true)))
    row.append(title,description,input,actions);list.append(row)
   }
  }
  el('profiles-close').onclick=()=>panel.close()
  panel.onclose=()=>panel.remove()
  drawProfiles();panel.showModal()
 })
 manage.id='manage-profiles';launcher.after(manage)
 function updateManage(){manage.style.display=data.profiles?.length?'':'none'}
 updateManage()
 function saveProfiles(profiles:FamilyProfile[],info:HTMLElement){
  try{
   if(!flushSave())throw Error()
   const key=kind+'-v1'
   if(localStorage.getItem(key)!==JSON.stringify(state)){info.textContent='记录已变化，请先复制输入内容，刷新后再试。';return false}
   const raw=JSON.stringify({...state,profiles})
   localStorage.setItem(key,raw)
   if(localStorage.getItem(key)!==raw)throw Error()
   data.profiles=profiles;updateManage();return true
  }catch{info.textContent='无法保存，请检查可用空间。本次输入仍保留。';return false}
 }
 const saved=()=>data.profiles?.find(p=>p.name===who())
 function statusProfile(){
  const old=saved()
  const changed=(old?.intro||'')!==intro.value||(old?.message||'')!==greeting.value
  el('bio-revert').disabled=!changed
  el('bio-drop').hidden=!old
  el('bio-store').disabled=!who()||!changed||!(intro.value.trim()||greeting.value.trim())
  el('bio-state').textContent=!who()?'请先给故事填写讲述人，再保存档案。':changed?'修改尚未保存，刷新后会丢失。':old?'已载入保存的档案。':'尚未保存人物档案。'
 }
 function persistProfile(remove=false){
  const name=who()
  const profiles=(data.profiles||[]).filter(p=>p.name!==name)
  if(!remove)profiles.push({name,intro:intro.value,message:greeting.value})
  const info=el('bio-state')
  if(!saveProfiles(profiles,info))return
  drafts.delete(name)
  switchProfile(false)
  info.textContent=remove?'档案已删除，原故事和照片仍保留。':(localStorage as any).mode==='memory'?'本页暂存，刷新前请完整备份。':'已保存「'+name+'」的人物档案。'
 }
 el('bio-store').onclick=()=>persistProfile()
 el('bio-revert').onclick=()=>{drafts.delete(who());switchProfile(false)}
 el('bio-drop').onclick=()=>{if(confirm('删除「'+who()+'」的简介和寄语？原故事及照片将保留。'))persistProfile(true)}
 let names:string[]=[]
 const isBio=()=>el('edition-order').value==='bio'
 const who=()=>names[person.selectedIndex]
 function switchProfile(reset=true){
  const [text,message]=drafts.get(who())||[saved()?.intro||'',saved()?.message||'']
  intro.value=text;greeting.value=message
  statusProfile()
  if(reset){selectedCover=undefined;wall.checked=false}
  preview()
 }
 person.onchange=()=>switchProfile()
 intro.oninput=greeting.oninput=()=>{drafts.set(who(),[intro.value,greeting.value]);statusProfile();patchPreviewText()}
 const projectData=state as typeof state & {projects?:BookProject[]}
 const projectMsg=el('project-status'),projectName=el('project-name')
 function persistProjects(next:BookProject[]){
  try{
   if(!flushSave())throw Error()
   const key=kind+'-v1'
   if(localStorage.getItem(key)!==JSON.stringify(state)){projectMsg.textContent='本机记录有变化，请刷新后重试。';return}
   const raw=JSON.stringify({...state,projects:next})
   localStorage.setItem(key,raw)
   if(localStorage.getItem(key)!==raw)throw Error()
   projectData.projects=next
   renderProjects()
   projectMsg.textContent=(localStorage as any).mode==='memory'?'仅本页保存，请及时完整备份。':'工程列表已保存。'
  }catch{projectMsg.textContent='保存失败，请检查可用空间。原工程保留。'}
 }
 function storeProject(old?:BookProject){
  flushCaptions()
  const name=old?.name||projectName.value.trim(),list=projectData.projects||[]
  const selected=getSelectedNotes()
  if(busy.size||!selected.length){projectMsg.textContent='请选中故事并等待配图处理完成。';return}
  if(!name||list.some(p=>p!==old&&p.name===name)){projectMsg.textContent='请填写不重复的工程名称。';return}
  const ids=Array.from(el('edition-list').children as HTMLCollectionOf<HTMLElement>).flatMap((row,i)=>!row.hidden&&row.querySelector<HTMLInputElement>('input[type=checkbox]')?.checked?[i]:[])
  const bio=isBio()
  const item:BookProject={name,ids,mode:el('edition-order').value,style:el('binding-style').value,
   speaker:bio?who():'',intro:bio?intro.value:'',message:bio?greeting.value:'',
   title:bio?'':el('binding-title').value,editor:bio?'':el('binding-editor').value,line:bio?'':el('binding-line').value,
   wall:wall.checked,cover:selectedCover?state.notes.indexOf(selectedCover.note):-1}
  if(old&&!confirm('用当前选篇和装帧覆盖「'+old.name+'」？'))return
  persistProjects(old?list.map(p=>p===old?item:p):[item,...list])
 }
 el('project-save').onclick=()=>storeProject()
 function loadProject(p:BookProject,confirmed=false){
  flushCaptions()
  if(busy.size){projectMsg.textContent='请等待照片处理完成。';return}
  if(!confirmed&&!confirm('打开「'+p.name+'」并替换当前编排？未保存的版式和选篇会丢失。'))return false
  projectName.value=p.name
  el('edition-order').value=p.mode;el('binding-style').value=p.style
  if(p.mode==='bio'){
   person.selectedIndex=names.indexOf(p.speaker)
   intro.value=p.intro;greeting.value=p.message
   drafts.set(p.speaker,[p.intro,p.message]);statusProfile()
  }else{
   el('binding-title').value=p.title;el('binding-editor').value=p.editor;el('binding-line').value=p.line
  }
  Array.from(el('edition-list').querySelectorAll('input[type=checkbox]')).forEach((check:any,i)=>check.checked=p.ids.includes(i))
  wall.checked=p.wall
  selectedCover=state.storyPhotos.find(photo=>photo.note===state.notes[p.cover])
  preview()
  projectMsg.textContent='已打开「'+p.name+'」。请核对当前故事、配图和封面。'
  return true
 }
 const hub=document.createElement('section')
 hub.id='family-home'
 hub.setAttribute('aria-label','家庭记忆概览')
 hub.innerHTML=`<style>
 #family-home{margin-top:14px}
 #family-home nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
 #family-home nav button{display:flex;flex-direction:column;align-items:center;gap:6px;margin:0;min-width:0;padding:11px 0;border:1px solid #ddcfb5;border-radius:12px;background:#f7edd9;color:#594127;font:600 14px/1.3 system-ui}
 #family-home nav button:first-child{color:#fff5da;background:#17483d;border-color:#17483d}
 #family-home svg{width:23px;height:23px}
 #family-home small{display:block;color:#685035;font:14px/1.6 system-ui;margin:10px 0 0}
 #family-resume{display:flex;align-items:center;gap:8px;border-top:1px dashed #cdb395;padding-top:11px;margin-top:10px}
 #family-resume[hidden]{display:none}
 #family-resume select{width:0;flex:1;min-width:0;font:15px system-ui;color:#19453e;background:#fffefa;border:1px solid #bfae96;border-radius:9px;padding:10px 4px;min-height:44px}
 #family-resume button{min-height:44px}
 </style><nav aria-label="家庭回忆录快捷入口"></nav>
 <small id="family-tally" aria-live="polite"></small>
 <div id="family-resume" hidden><select id="resume-pick" aria-label="选择已保存的工程"></select><button class="primary" id="resume-go">继续编排</button></div>`
 el('extra').after(hub)
 function action(id:string,title:string,path:string,run:()=>void){
  const b=btn('',run);b.id='family-'+id
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
  b.append(title);hub.querySelector('nav')!.append(b)
 }
 function jumpToStory(){
  el('more').scrollIntoView({block:'start'})
  el('note').focus({preventScroll:true})
 }
 action('talk','访谈','M3 4h18v13H10l-6 4v-4H3ZM7 9h10M7 13h6',()=>el('interview').click())
 action('write','写故事','M13 4H4v17h16v-9M9 15l1-4 9-9 3 3-9 9Z',jumpToStory)
 action('people','人物','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 7 0 0 1 16 0',()=>{
  if(!state.notes.length){if(data.profiles?.length)manage.click();else{jumpToStory();notify('填写讲述人并写进家书后，就能按人找故事。')}return}
  el('family-cards').click()
 })
 action('make','成册','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',()=>{
  if(!state.notes.length){jumpToStory();notify('先写进一段家书，就可以选照片、编排纪念册。');return}
  openEdition()
 })
 const pickProject=el('resume-pick')
 function available(p:BookProject){
  return p.ids.filter(i=>state.notes[i]&&(p.mode!=='bio'||storyParts(state.notes[i]).speaker===p.speaker)).length
 }
 function updateHome(){
  const count=state.notes.length
  const speakers=new Set(state.notes.map(n=>storyParts(n).speaker).filter(Boolean))
  const dates=storyDates().filter(Boolean).sort((a,b)=>dateOrder(a)-dateOrder(b))
  const range=dates.length?' · '+dates[0]+(dates[0]===dates.at(-1)?'':' 至 '+dates.at(-1)):''
  el('family-tally').textContent=count?count+' 则故事 · '+speakers.size+' 位署名讲述人 · '+state.storyPhotos.length+' 张照片'+range:
    '从一次访谈开始，写下第一段家书。'
  const previous=pickProject.value
  pickProject.replaceChildren()
  for(const p of projectData.projects||[]){
   const n=available(p)
   if(n)pickProject.add(new Option(p.name+' · '+n+' 则',p.name))
  }
  if([...pickProject.options].some(o=>o.value===previous))pickProject.value=previous
  el('family-resume').hidden=!pickProject.options.length
 }
 el('resume-go').onclick=()=>{
  const p=projectData.projects?.find(p=>p.name===pickProject.value)
  if(!p||!available(p))return
  if(!confirm('继续编排「'+p.name+'」？将替换未保存的版式和选篇。'))return
  openEdition()
  if(!loadProject(p,true)){modal.close();return}
  el('ed-project').open=true
  modal.scrollTop=0
 }
 new MutationObserver(updateHome).observe(el('notes'),{childList:true})
 modal.addEventListener('close',updateHome)
 updateHome()
 function renderProjects(){
  const box=el('project-list');box.replaceChildren()
  for(const p of projectData.projects||[]){
   const row=document.createElement('article'),title=document.createElement('strong'),actions=document.createElement('div')
   const count=available(p)
   title.textContent=p.name+' · '+count+' 则 · '+({bio:'人物小传',time:'时间轴',speaker:'按讲述人',original:'收录顺序'} as Record<string,string>)[p.mode]
   actions.className='row'
   const open=btn('打开',()=>loadProject(p));open.disabled=!count
   actions.append(open,btn('覆盖',()=>storeProject(p)),btn('删除',()=>{
    if(confirm('只删除「'+p.name+'」工程？原故事与照片会保留。'))persistProjects(projectData.projects!.filter(x=>x!==p))
   }))
   row.append(title,actions);box.append(row)
  }
 }
 function openEdition(){
  syncPersistedCaptions()
  lastWallKey=''
  projectMsg.textContent=projectName.value='';renderProjects()
  const previous=who()
  names=[...new Set(state.notes.map(note=>storyParts(note).speaker))]
  person.replaceChildren()
  names.forEach((name,i)=>person.add(new Option(name||'未署名',String(i))))
  person.selectedIndex=Math.max(0,names.indexOf(previous))
  const draft=drafts.get(who())||[saved()?.intro,saved()?.message]
  intro.value=draft?.[0]||'';greeting.value=draft?.[1]||''
  statusProfile()
  const box=el('edition-list')
  box.replaceChildren()
  state.notes.forEach((note,i)=>{
   const label=document.createElement('label'),check=document.createElement('input')
   check.type='checkbox';check.checked=true;check.onchange=preview
   label.style.cssText='display:block;padding:6px;overflow-wrap:anywhere;cursor:pointer'
   check.style.cssText='width:18px;height:18px;vertical-align:middle'
   label.append(check,'　'+(i+1)+'　'+note.slice(0,50)+(note.length>50?'…':''))
   const row=document.createElement('div')
   row.style.cssText='padding:8px 0;border-bottom:1px solid #ddd5be'
   const tools=document.createElement('div')
   tools.className='row'
   const thumb=document.createElement('img')
   thumb.alt='第 '+(i+1)+' 则故事配图'
   thumb.style.cssText='width:62px;height:62px;object-fit:contain;background:#efe9d8'
   const pick=document.createElement('input')
   pick.type='file';pick.hidden=true;pick.accept='image/jpeg,image/png,image/webp'
   const upload=btn('添加照片',()=>pick.click())
   const caption=document.createElement('input')
   caption.type='text';caption.maxLength=60;caption.placeholder='照片题注（选填，最多 60 字）'
   caption.setAttribute('aria-label','第 '+(i+1)+' 则照片题注')
   caption.style.cssText='width:100%;margin-top:8px'
   const status=document.createElement('div')
   status.setAttribute('role','status')
   status.style.cssText='color:#75432c;font-size:13px'
   const get=()=>state.storyPhotos.find(photo=>photo.note===note)
   const others=()=>state.storyPhotos.filter(photo=>photo.note!==note)
   function persist(next:typeof state.storyPhotos){
    const ok=savePictures(next)
    status.textContent=ok?'已保存到本机':'未保存，原记录已保留。请检查浏览器存储空间。'
    return ok
   }
   const remove=btn('移除配图',()=>{
    flushCaptions()
    if(persist(others())){syncPersistedCaptions();syncBlobCache();refresh();preview()}
   })
   function refresh(){
    const photo=get()
    thumb.hidden=caption.hidden=remove.hidden=!photo
    for(const control of [thumb,caption,remove])control.style.display=photo?'':'none'
    if(photo)thumb.src=photo.src
    else thumb.removeAttribute('src')
    caption.value=photo?.caption||''
    upload.textContent=photo?'替换照片':'添加照片'
   }
   caption.oninput=()=>{
    const photo=get()
    if(!photo)return
    state.storyPhotos=state.storyPhotos.map(x=>x===photo?{...photo,caption:caption.value}:x)
    dirtyCaptions.set(note,{input:caption,status})
    patchPreviewText(note)
    if(captionTimer!==null)clearTimeout(captionTimer)
    captionTimer=window.setTimeout(flushCaptions,300)
   }
   caption.onblur=()=>flushCaptions()
   pick.onchange=async()=>{
    flushCaptions()
    const file=pick.files?.[0];pick.value=''
    if(!file||busy.has(note))return
    busy.add(note);upload.disabled=remove.disabled=caption.disabled=true
    status.textContent='正在处理照片…';preview()
    try{
     if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
     const image=await loadDownsampled(file)
     if(!modal.open||!row.isConnected||!state.notes.includes(note))return
     const canvas=document.createElement('canvas')
     const ratio=Math.min(1,1280/Math.max(image.naturalWidth,image.naturalHeight))
     canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio))
     canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio))
     const g=canvas.getContext('2d')
     if(!g)throw Error()
     g.fillStyle='white';g.fillRect(0,0,canvas.width,canvas.height)
     g.drawImage(image,0,0,canvas.width,canvas.height)
     const src=canvas.toDataURL('image/jpeg',.82)
     if(!src.startsWith('data:image/jpeg;base64,'))throw Error()
     if(persist([...others(),{note,src,caption:get()?.caption||''}])){syncPersistedCaptions();syncBlobCache();refresh()}
    }catch{status.textContent='无法读取，请选择有效的 JPG、PNG 或 WebP 图片。'}
    finally{
     if(row.isConnected){busy.delete(note);upload.disabled=remove.disabled=caption.disabled=false;preview()}
    }
   }
   tools.append(thumb,upload,pick,remove)
   row.append(label,tools,caption,status)
   box.append(row)
   refresh()
  })
  modal.showModal()
  modal.scrollTop=0
  preview()
 }
 el('edition-order').onchange=()=>switchProfile()
 el('binding-style').oninput=preview
 for(const field of ['binding-title','binding-editor','binding-line'])el(field).oninput=()=>patchPreviewText()
 let selectedCover:typeof state.storyPhotos[number]|undefined
 const wall=el('wall-add')
 wall.onchange=preview
 function getSelectedNotes(){
  const bio=isBio()
  const rows=el('edition-list').children
  return state.notes.filter((note,i)=>{
   const hidden=bio&&storyParts(note).speaker!==who()
   if(rows[i])rows[i].hidden=hidden
   return !hidden&&rows[i]?.querySelector('input[type=checkbox]')?.checked
  })
 }
 function refreshWall(selected:string[]){
  const options=state.storyPhotos.filter(p=>selected.includes(p.note))
  if(selectedCover&&!options.includes(selectedCover)){
   selectedCover=options.find(p=>p.note===selectedCover?.note&&p.src===selectedCover?.src)
  }
  wall.disabled=!options.length
  if(!options.length)wall.checked=false
  const picks=el('wall-picks')
  const wallKey=options.map(p=>p.note+'\0'+p.src).join('\x01')+'\x02'+(selectedCover?selectedCover.note+'\0'+selectedCover.src:'')
  if(wallKey===lastWallKey&&picks.children.length===options.length+1){
   options.forEach((item,idx)=>{
    const img=picks.children[idx+1]?.querySelector('img')
    if(img)img.alt=item.caption||''
   })
  }else{
   lastWallKey=wallKey
   const scroll=picks.scrollLeft
   picks.replaceChildren()
   for(const [i,item] of [undefined,...options].entries()){
    const button=document.createElement('button'),img=new Image()
    img.src=item?.src||preCover.src
    img.alt=item?.caption||''
    button.setAttribute('aria-pressed',String(item===selectedCover))
    button.append(img,i?'照片 '+i:'内置封面')
    button.onclick=()=>{selectedCover=item;preview();picks.children[i]?.focus({preventScroll:true})}
    picks.append(button)
   }
   picks.scrollLeft=scroll
  }
  el('wall-tip').textContent=options.length?'已收录 '+options.length+' 张 · '+(selectedCover?'已选照片 '+(options.indexOf(selectedCover)+1):'内置封面')+'。取消收录或换图后恢复默认封面。':'请在下方为勾选的故事添加照片。'
 }
 function patchPreviewText(changedNote?:string){
  const selected=getSelectedNotes()
  const options=state.storyPhotos.filter(p=>selected.includes(p.note))
  const picks=el('wall-picks')
  if(picks.children.length===options.length+1){
   options.forEach((item,idx)=>{
    if(changedNote!==undefined&&item.note!==changedNote)return
    const img=picks.children[idx+1]?.querySelector('img')
    if(img)img.alt=item.caption||''
   })
  }
  const doc=frame.contentDocument
  if(!doc||!doc.body||!doc.documentElement.dataset.edition)return
  const bio=isBio(),speakerName=who()||'未署名'
  const title=bio?speakerName+'小传':el('binding-title').value.trim()||state.name.trim()||'我们家的故事'
  const editor=bio?'':el('binding-editor').value.trim()
  const dedication=bio?greeting.value.trim():el('binding-line').value.trim()
  doc.title=title+' · 家庭纪念册'
  const titleEl=doc.querySelector('[data-slot="cover-title"]')
  if(titleEl)titleEl.textContent=title
  const coverEl=doc.querySelector('section.cover')
  if(coverEl){
   let lineEl=coverEl.querySelector<HTMLElement>('[data-slot="cover-line"]')
   if(dedication){
    if(!lineEl){
     lineEl=doc.createElement('p')
     lineEl.className='message'
     lineEl.dataset.slot='cover-line'
     coverEl.insertBefore(lineEl,coverEl.querySelector('footer'))
    }
    lineEl.textContent=dedication
   }else if(lineEl)lineEl.remove()
   const colophon=coverEl.querySelector('footer')
   if(colophon){
    let editorEl=colophon.querySelector<HTMLElement>('[data-slot="cover-editor"]')
    if(editor){
     if(!editorEl){
      editorEl=doc.createElement('span')
      editorEl.dataset.slot='cover-editor'
      colophon.prepend(editorEl)
     }
     editorEl.textContent='编者 · '+editor
    }else if(editorEl)editorEl.remove()
   }
  }
  if(bio){
   const bioPage=doc.querySelector('#life')
   if(bioPage){
    const introText=intro.value.trim()
    let introEl=bioPage.querySelector<HTMLElement>('[data-slot="bio-intro"]')
    if(introText){
     if(!introEl){
      introEl=doc.createElement('p')
      introEl.dataset.slot='bio-intro'
      bioPage.querySelector('h2')?.after(introEl)
     }
     introEl.textContent=introText
    }else if(introEl)introEl.remove()
   }
  }
  const indices=changedNote!==undefined?[state.notes.indexOf(changedNote)]:state.notes.map((_,i)=>i)
  for(const idx of indices){
   if(idx<0)continue
   const note=state.notes[idx]
   const photo=state.storyPhotos.find(p=>p.note===note)
   const fig=doc.querySelector<HTMLElement>('figure[data-story-index="'+idx+'"]')
   if(fig&&photo){
    let cap=fig.querySelector<HTMLElement>('[data-slot="caption"]')
    if(photo.caption){
     if(!cap){cap=doc.createElement('figcaption');cap.dataset.slot='caption';fig.append(cap)}
     cap.textContent=photo.caption
    }else if(cap)cap.remove()
   }
   const gal=doc.querySelector<HTMLElement>('[data-gallery-note="'+idx+'"]')
   if(gal&&photo){
    const num=gal.dataset.galleryNum||''
    gal.textContent=num+' · '+(photo.caption||storyParts(note).speaker||'家书')
   }
  }
 }
 modal.addEventListener('close',()=>{selectedCover=undefined;wall.checked=false;lastWallKey='';el('wall-picks').replaceChildren()})
 function preview(){
  const bio=isBio()
  el('bio-fields').hidden=!bio
  el('binding').querySelector('summary').textContent=bio?'小传装帧 · 选择封面风格':'封面装帧 · 书名、编者与寄语'
  for(const id of ['binding-title','binding-line','binding-editor'])el(id).parentElement.hidden=bio
  const selected=getSelectedNotes()
  el('bio-count').textContent='已选 '+selected.length+' 则 · 按故事时间排列，未注明时间的放在最后。'
  el('edition-save').textContent=bio?'保存人物小传':'保存离线纪念册'
  refreshWall(selected)
  const version=++sequence
  if(busy.size){
   el('edition-save').disabled=el('edition-print').disabled=true
   return
  }
  el('edition-print').disabled=true
  el('edition-save').disabled=!selected.length
  const html=selected.length?makeEdition(selected,true):''
  frame.onload=()=>{
   if(version===sequence&&html&&frame.contentDocument?.documentElement.dataset.edition===String(version)){
    el('edition-print').disabled=false
    patchPreviewText()
   }
  }
  frame.srcdoc=html?html.replace('<html lang=','<html data-edition="'+version+'" lang='):'<p>请至少选一则故事。</p>'
 }
 function makeEdition(notes:string[],previewMode=false){
  const photoSrc=(src:string)=>previewMode?dataUrlToBlobUrl(src):src
  const doc=document.implementation.createHTMLDocument('家庭纪念册')
  doc.documentElement.lang='zh-CN'
  doc.head.insertAdjacentHTML('afterbegin','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">')
  const style=doc.createElement('style')
  style.textContent=`
   *{box-sizing:border-box}body{margin:0;background:#edeadf;color:#203f35;font-family:"Songti SC",SimSun,serif}
   main{max-width:740px;margin:auto}section,article{background:#fffdf6;padding:7%;margin:12px 0;overflow-wrap:anywhere}
   img{width:100%;height:clamp(180px,45vw,360px);object-fit:cover}
   h1{font-size:clamp(29px,6vw,56px);margin:24px 0 10px}
   h2{font-size:22px;line-height:1.6;margin:10px 0 20px}
   small{display:block;color:#865333;font:14px sans-serif;letter-spacing:2px;border-bottom:1px solid #cfc5ad;padding-bottom:12px;margin-top:20px}
   p{white-space:pre-wrap;font-size:18px;line-height:2;orphans:3;widows:3}
   figure{margin:18px 0;break-inside:avoid;border:1px solid #d5c7a9;padding:10px;background:#fffef9}
   figure img{display:block;width:100%;height:auto;max-height:420px;object-fit:contain}
   figcaption{font:15px/1.7 SimSun,serif;text-align:center;color:#65462e;margin-top:9px;overflow-wrap:anywhere}
   @media print{figure img{max-height:95mm}}
   @page{size:A4;margin:22mm 22mm 24mm}
   @media print{body,section,article{background:white}main{max-width:none}section,article{padding:0;margin:0;break-after:page}
   article:last-child{break-after:auto}img{height:135mm}h1{font-size:32pt}p{font-size:13pt;line-height:1.85}h2,small{break-after:avoid}}
  `
  const timeline=el('edition-order').value==='time'
  const dateFor=(note:string)=>storyDates()[state.notes.indexOf(note)]||'时间待考'
  const bio=isBio(),speakerName=who()||'未署名'
  if(timeline||bio)notes=notes.slice().sort((a,b)=>dateOrder(dateFor(a))-dateOrder(dateFor(b)))
  const groupFor=(note:string)=>timeline?dateFor(note):storyParts(note).speaker
  const grouped=timeline||el('edition-order').value==='speaker'
  if(grouped)style.textContent+=`
   .cover{border-top:10px solid #21483e}
   .contents a,.return{color:#225349;text-decoration:none}
   .contents a{display:flex;align-items:baseline;gap:12px;padding:14px 0;border-bottom:1px solid #d0c5aa;break-inside:avoid}
   .contents span{flex:1;font-size:20px;font-weight:bold}
   .contents b,.return{font:14px system-ui;color:#8b4627}
   .contents a:hover span,.return:hover{text-decoration:underline}
   .section-title{min-height:420px;background:#193f36;color:#fff2cf;display:flex;flex-direction:column;justify-content:center;border:12px double #cfa467}
   .section-title small{color:#ffdc97;border-color:#ae955c}
   .section-title h2{font-size:clamp(30px,6vw,58px);margin:20px 0}
   .section-title .return{color:#f9dc9c}
   .section-title p{margin:0 0 12px}
   .section-title svg{width:100%;display:block;color:#e6bd7f;margin:14px auto 26px}
   @media print{.section-title svg{color:#74573a;margin-top:18mm}}
   @page{@bottom-center{content:counter(page);font:11pt Georgia;color:#604634}}
   @media print{
    .return{display:none}
    .section-title{display:block;min-height:0;height:226mm;padding:52mm 10mm 0;border:4pt double #98754d;background:white;color:#193f36;break-inside:avoid}
    .section-title small{color:#775123}
    .section-title h2{font-size:27pt}
    .cover{border:0}
   }
  `
  doc.head.append(style)
  const main=doc.createElement('main')
  doc.body.append(main)
  function line(parent:HTMLElement,tag:string,value:string){
   const node=doc.createElement(tag);node.textContent=value;parent.append(node)
   return node
  }
  const cover=doc.createElement('section'),photo=doc.createElement('img')
  photo.alt='家庭纪念册封面';photo.src=selectedCover?photoSrc(selectedCover.src):preCover.src
  const title=bio?speakerName+'小传':el('binding-title').value.trim()||state.name.trim()||'我们家的故事'
  const editor=bio?'':el('binding-editor').value.trim(),dedication=bio?greeting.value.trim():el('binding-line').value.trim()
  const design=el('binding-style').value
  doc.title=title+' · 家庭纪念册'
  cover.className='cover '+design
  style.textContent+=`
   section.cover{padding:7%;margin:12px 0;display:flex;flex-direction:column;gap:22px;border:0}
   .cover h1,.cover p,.cover small{margin:0}
   .cover h1{font-size:clamp(30px,6vw,55px);line-height:1.28;text-wrap:balance}
   .cover p{font-size:16px;line-height:1.7}
   .cover .message{font-size:19px;line-height:1.75;text-wrap:balance}
   .cover footer{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 18px;justify-content:space-between;font-size:15px;line-height:1.5}
   .cover footer span:last-child{white-space:nowrap}
   .letter footer{justify-content:center}
   .cover small{display:flex;justify-content:space-between;align-items:center;gap:10px}
   .cover img{display:block;height:auto;aspect-ratio:1.85;object-fit:cover}
   section.letter{border:12px double #bd995e;background:#fff9e7;text-align:center}
   .letter h1{letter-spacing:.08em}
   .letter small::after{content:'家 書';padding:6px;color:#9e3b27;border:2px solid;border-radius:4px;font:16px SimSun;flex:none}
   .letter img{border-radius:50% 50% 0 0/35% 35% 0 0}
   .letter .message{color:#86442a}
   section.album{background:#e9d6b5;color:#52311f;padding:9%}
   .album img{transform:rotate(-2deg);border:12px solid #fffaf0;box-shadow:0 5px 13px #3b271a42;filter:sepia(.62)}
   .album small{border-bottom:1px dashed #896943}
   .album h1{font-family:KaiTi,STKaiti,serif}
   section.report{font-family:system-ui,sans-serif;color:#172e34;background:#fff;border-top:12px solid #172e34}
   .report small{font-weight:bold;color:#9b3619;letter-spacing:1px}
   .report h1{font-weight:900}
   .report img{aspect-ratio:2.15;filter:grayscale(1)}
   .report .message{border-left:4px solid #b34a28;padding-left:16px}
   @media print{
    section.cover{display:block;margin:0;padding:14mm 10mm;min-height:235mm;break-after:page;position:relative}
    .cover>*{margin:0 0 6mm!important;break-inside:avoid}
    .cover h1{font-size:28pt}
    .cover p,.cover .message{font-size:13pt;line-height:1.6}
    .cover img{height:83mm}
    .cover footer{margin:8mm 0 0!important;font-size:12pt;border-top:1px solid #a78c61;padding-top:5mm}
    .album img{border:6pt solid #fffaf0}
    section.letter{border:4pt double #bd995e}
   }
  `
  if(design==='album')cover.append(photo)
  line(cover,'small',bio?'人 物 小 传　／　口 述 实 录':design==='report'?'家庭口述档案   /   FAMILY RECORDS':design==='album'?'岁月留影　／　家庭相册':'一家人的时光　／　口述故事集')
  const h1=line(cover,'h1',title)
  if(previewMode)h1.dataset.slot='cover-title'
  if(design!=='album')cover.append(photo)
  if(dedication){
   const quote=doc.createElement('p');quote.className='message';quote.textContent=dedication
   if(previewMode)quote.dataset.slot='cover-line'
   cover.append(quote)
  }
  const colophon=doc.createElement('footer')
  if(editor){
   const ed=line(colophon,'span','编者 · '+editor)
   if(previewMode)ed.dataset.slot='cover-editor'
  }
  line(colophon,'span',(bio?'个人口述 · 共 ':'家庭纪念册 · 共 ')+notes.length+' 则')
  cover.append(colophon)
  main.append(cover)
  if(bio){
   style.textContent+=`
    .bio{border-top:8px solid #1e483e}
    .bio h2{font-size:clamp(26px,5vw,40px);margin:20px 0}
    .bio p{white-space:pre-wrap}
    .bio a{display:grid;grid-template-columns:6em 1fr;gap:10px;padding:16px 0;border-top:1px solid #c6b391;text-decoration:none;color:#163c34;break-inside:avoid;line-height:1.6}
    .bio a b{color:#914723}
    .bio a:hover span{text-decoration:underline}
    .return{color:#285741;text-decoration:none}
    @media print{.return{display:none}.bio a{padding:3mm 0}.bio{border:0}}
   `
   const page=doc.createElement('section');page.id='life';page.className='bio'
   line(page,'small','人物记　／　'+notes.length+' 段往事')
   line(page,'h2',speakerName)
   if(intro.value.trim()){
    const introP=line(page,'p',intro.value.trim())
    if(previewMode)introP.dataset.slot='bio-intro'
   }
   line(page,'h3','故事年表')
   notes.forEach((note,i)=>{
    const a=doc.createElement('a');a.setAttribute('href','#story-'+(i+1))
    line(a,'b',dateFor(note))
    const chars=Array.from(storyParts(note).text)
    line(a,'span',chars.slice(0,32).join('')+(chars.length>32?'…':''))
    page.append(a)
   })
   main.append(page)
  }
  const chapters=new Map<string,string[]>()
  function link(parent:HTMLElement,href:string,label:string){
   const a=doc.createElement('a');a.setAttribute('href',href);a.textContent=label;a.className='return';parent.append(a)
  }
  if(grouped){
   for(const note of notes){
    const key=groupFor(note)
    if(!chapters.has(key))chapters.set(key,[])
    chapters.get(key)!.push(note)
   }
   const contents=doc.createElement('section')
   contents.className='contents';contents.id='contents'
   line(contents,'small','目 录　／　共 '+chapters.size+' 章')
   line(contents,'h2',timeline?'一家人的时间轴':'听家里人慢慢说')
   let number=0
   for(const [speaker,stories] of chapters){
    const anchor=doc.createElement('a')
    anchor.setAttribute('href','#speaker-'+(++number))
    line(anchor,'b',String(number).padStart(2,'0'))
    line(anchor,'span',speaker||'未署名')
    line(anchor,'b',stories.length+' 则')
    contents.append(anchor)
   }
   main.append(contents)
   notes=Array.from(chapters.values()).flat()
  }
  if(selectedCover)style.textContent+='.cover img{object-fit:contain;background:#e7dfce;border-radius:0}'
  if(wall.checked){
   style.textContent+=`
    .gallery{background:#f6edda;padding:6%}
    .mosaic{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px;margin-top:22px}
    .mosaic a{background:#fffdf8;padding:9px;color:#28463c;text-decoration:none;box-shadow:0 4px 8px #42291618;break-inside:avoid}
    .mosaic img{height:clamp(120px,24vw,230px);width:100%;object-fit:contain;background:#e5dece}
    .mosaic span{display:block;margin-top:8px;font-size:15px;line-height:1.5;overflow-wrap:anywhere}
    .mosaic a:last-child:nth-child(odd){grid-column:1/-1}
    .mosaic a:last-child:nth-child(odd) img{height:clamp(195px,34vw,326px)}
    .mosaic a:hover span{text-decoration:underline}
    @media print{.gallery{padding:0;background:white}.mosaic img,.mosaic a:last-child:nth-child(odd) img{height:59mm}.mosaic a{box-shadow:none;border:1px solid #ddd;padding:2mm}.mosaic span{font-size:10pt}}
   `
   const gallery=doc.createElement('section'),grid=doc.createElement('div')
   gallery.id='family-photos';gallery.className='gallery';grid.className='mosaic'
   line(gallery,'small','家庭影集　／　照片里的故事')
   notes.forEach((note,i)=>{
    const picture=state.storyPhotos.find(p=>p.note===note)
    if(!picture)return
    const anchor=doc.createElement('a'),image=doc.createElement('img')
    anchor.setAttribute('href','#story-'+(i+1));image.src=photoSrc(picture.src);image.alt='家书配图'
    anchor.append(image)
    const num=String(i+1).padStart(2,'0')
    const galSpan=line(anchor,'span',num+' · '+(picture.caption||storyParts(note).speaker||'家书'))
    if(previewMode){
     galSpan.dataset.galleryNote=String(state.notes.indexOf(note))
     galSpan.dataset.galleryNum=num
    }
    grid.append(anchor)
   })
   gallery.append(grid);cover.after(gallery)
  }
  let chapter=0
  notes.forEach((note,i)=>{
   if(grouped){
    const speaker=groupFor(note)
    const stories=chapters.get(speaker)!
    if(stories[0]===note){
     const title=doc.createElement('section')
     title.className='section-title';title.id='speaker-'+(++chapter)
     line(title,'small','第 '+String(chapter).padStart(2,'0')+' 章　／　口述往事')
     line(title,'h2',speaker||'未署名')
     line(title,'p','共 '+stories.length+' 则故事')
     title.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 600 126" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
      <circle cx="452" cy="32" r="23"/>
      <path d="M1 110Q60 70 130 93M476 85Q530 63 599 110M0 111H600M92 111V78L163 40L234 78V111M80 83L163 33L232 73M369 111V76L441 51L513 76V111M365 70L441 44L524 75M206 66L300 10L394 66H206ZM222 68V111M378 68V111M280 111V72H320V111M300 72V111M247 79H262V96H247ZM339 79H354V96H339ZM134 111V78H173V111M415 111V85H458V111M46 49Q59 47 67 56Q76 43 89 45M89 24Q100 21 107 31Q113 20 125 19"/>
     </svg>`)
     link(title,'#contents','↑ 返回目录')
     main.append(title)
    }
   }
   const page=doc.createElement('article')
   if(bio)page.id='story-'+(i+1)
   line(page,'small','家书　／　'+String(i+1).padStart(2,'0')+(timeline||bio?'　·　'+dateFor(note):''))
   const split=note.indexOf('说：')
   if(split>0&&split<=33){
    line(page,'h2',note.slice(0,split)+'说')
    line(page,'p',note.slice(split+2))
   }else line(page,'p',note)
   const picture=state.storyPhotos.find(photo=>photo.note===note)
   if(picture){
    if(wall.checked){
     page.id='story-'+(i+1)
     link(page,'#family-photos','↑ 返回影集　')
    }
    const figure=doc.createElement('figure'),img=doc.createElement('img')
    if(previewMode)figure.dataset.storyIndex=String(state.notes.indexOf(note))
    img.src=photoSrc(picture.src);img.alt='家书配图'
    figure.append(img)
    if(picture.caption){
     const cap=line(figure,'figcaption',picture.caption)
     if(previewMode)cap.dataset.slot='caption'
    }
    page.insertBefore(figure,page.querySelector('p'))
   }
   if(bio)link(page,'#life','↑ 返回故事年表')
   if(grouped)link(page,'#contents','↑ 返回目录')
   main.append(page)
  })
  return '<!doctype html>'+doc.documentElement.outerHTML
 }
 el('edition-print').onclick=()=>{flushCaptions();frame.contentWindow?.print()}
 el('edition-save').onclick=()=>{
  flushCaptions()
  const selected=getSelectedNotes()
  if(busy.size||!selected.length)return
  const html=makeEdition(selected,false)
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  download(url,isBio()?'家庭人物小传.html':'家庭纪念册.html')
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 el('edition-close').onclick=()=>modal.close()
 modal.onclose=()=>{flushCaptions();busy.clear();sequence++;lastWallKey='';clearBlobCache();frame.srcdoc='';el('edition-list').replaceChildren()}
}
mountMemoir()

function mountInterview(){
 const topics=[
  ['老屋','小时候推开家门，第一眼能看见什么？','家里哪把椅子总有人坐？他坐在那里做什么？','如果能从老屋带走一件小东西，你会选什么？'],
  ['饭桌','家里开饭时，谁负责喊大家回来？','有道菜你一闻就知道是谁做的吗？怎么做的？','饭桌上有句常听见的话，你还记得吗？'],
  ['上学','上学那条路，你最熟悉的是哪一段？','同桌借过你什么，或给你起过什么外号？','有没有一位老师说过一句话，你到现在还记得？'],
  ['工作','第一天去上班，你是怎么找到地方的？','那时谁手把手教过你一件事？','第一次拿到工钱，最先想买什么？'],
  ['过年','家里开始做哪件事，你就知道快过年了？','哪一年过年，家里多了一个人或一道菜？','你最想把哪一项过年的习惯留给孩子们？'],
  ['老照片','这张照片是谁提议拍的？那天为什么聚在一起？','按下快门之前，有人说了什么逗大家笑？','照片里没拍到的地方，还有谁在场？'],
  ['远行','第一次一个人去远处，行李里放了什么？','到了陌生地方，有谁帮过你一次？','回家的时候，最先认出来的是哪处风景？'],
  ['留句话','小时候最想快点学会的一件事是什么？','哪一次，你觉得自己做了个好决定？','有什么小窍门，想亲自教给下一代？']
 ]
 const start=btn('大字访谈 · 陪家人聊聊',open,true)
 start.id='interview'
 el('feature').prepend(start)
 const home=el('note').parentElement!,fields=home.querySelector('.story-meta')!,note=el('note')
 const panel=document.createElement('dialog')
 panel.id='interview-panel'
 panel.setAttribute('aria-label','家庭访谈')
 panel.innerHTML=`<style>
 #interview-panel{width:min(95vw,760px);max-height:94dvh;overflow:auto;padding:clamp(12px,3vw,26px);background:#fff8e9;color:#3d3028}
 #interview-panel .row{flex-wrap:wrap;gap:8px}
 #interview-panel button,#interview-topic{font:600 16px system-ui;padding:10px 12px;min-height:44px;border-radius:10px}
 #interview-topic{background:#fffaf0;color:#593627;border:1px solid #be9970}
 #ask{background:#24463d;color:#fff6df;padding:18px;border-radius:16px;margin:14px 0}
 #ask small{color:#f6ce8e;letter-spacing:2px}
 #ask h2{font:700 clamp(24px,4vw,34px)/1.5 var(--serif);margin:10px 0 0;color:inherit}
 #interview-fields{display:grid;gap:8px;margin:12px 0}
 #interview-fields input,#interview-fields textarea{font:17px/1.55 system-ui;min-width:0;width:100%;box-sizing:border-box}
 #interview-fields textarea{min-height:118px}
 #interview-panel p{margin:8px 0;font:15px/1.55 system-ui}
 #interview-info{color:#894522}
 </style>
 <div class="row"><select id="interview-topic" aria-label="访谈话题"></select><button id="interview-close">返回家书</button></div>
 <div id="ask" aria-live="polite"><small id="ask-index"></small><h2 id="ask-text"></h2></div>
 <div class="row"><button id="ask-prev">上一问</button><button id="ask-next">换一问</button></div>
 <p>听家人慢慢说，不想答可以跳过。只收录写下的文字，换题和返回会保留本页草稿。</p>
 <div id="interview-fields"></div>
 <div class="row"><button class="primary" id="ask-save">写进家书</button><span id="ask-size"></span></div>
 <p role="status" id="interview-info"></p>`
 document.body.append(panel)
 let index=0
 const topic=el('interview-topic'),status=el('interview-info')
 topics.forEach(([name],i)=>topic.add(new Option(name,String(i))))
 function paint(){
  const row=Math.floor(index/3)
  topic.selectedIndex=row
  el('ask-index').textContent=topics[row][0]+'　·　'+(index%3+1)+' / 3'
  el('ask-text').textContent=topics[row][1+index%3]
 }
 function count(){
  el('ask-size').textContent=note.value.length+' / 500'
  el('ask-save').disabled=!note.value.trim()
 }
 function open(){
  el('interview-fields').append(fields,el('story-when').parentElement,note)
  status.textContent='';paint();count()
  panel.showModal();panel.scrollTop=0
 }
 topic.onchange=()=>{index=topic.selectedIndex*3;paint()}
 el('ask-prev').onclick=()=>{index=(index+topics.length*3-1)%(topics.length*3);paint()}
 el('ask-next').onclick=()=>{index=(index+1)%(topics.length*3);paint()}
 note.addEventListener('input',()=>{count();status.textContent=''})
 el('ask-save').onclick=()=>{
  const before=state.notes.length
  el('put').click()
  count()
  status.textContent=state.notes.length>before?'已写进家书。可以接着聊，或换一问。':(el('toast').textContent?.includes('本地存储')?'当前本地存储不可用或已满，请先释放空间后重试。':'家书里已有这段话。')
 }
 el('interview-close').onclick=()=>panel.close()
 panel.onclose=()=>{home.prepend(fields,el('story-when').parentElement,note);start.focus({preventScroll:true})}
}
mountInterview()

function storyParts(note:string){
 const m=/^(?:\[([^\n]{1,18})\] )?([^\n]{1,12}?)说：([\s\S]+)$/.exec(note)
 return m?{place:m[1]||'',speaker:m[2],text:m[3]}:{place:'',speaker:'',text:note}
}
function mountStoryCards(){
 const launch=btn('按讲述人找故事 · 制作故事卡',openCards)
 launch.id='family-cards'
 el('notes').before(launch)
 function openCards(){
  if(!state.notes.length){notify('请先写进一段家书。');el('note').focus();return}
  const box=document.createElement('dialog')
  box.id='story-cards';box.setAttribute('aria-label','家庭故事卡')
  box.innerHTML=`<style>
  #story-cards{width:min(950px,96vw);padding:16px;max-height:94dvh;overflow:auto;background:#fff8e9}
  #story-cards .book-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}
  #story-cards select{width:100%;padding:10px;font-size:16px;border:1px solid #c3ad93;background:#fff;border-radius:10px}
  #story-cards canvas{width:100%;display:block}
  #story-cards .sheet{max-height:65dvh;overflow:auto;border:1px solid #dac9ab}
  #speaker-stories{max-height:30dvh;overflow:auto;margin:12px 0}
  #speaker-stories button{display:block;width:100%;text-align:left;font-size:15px;overflow-wrap:anywhere;margin:4px 0}
  #speaker-stories [aria-pressed=true]{background:#204b43;color:#fff4db}
  #story-cards .options{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}
  #story-cards label{display:flex;align-items:center;gap:5px}
  #story-cards input{width:18px;height:18px;accent-color:#204b43}
  #story-cards small{display:block;line-height:1.6}
  @media(max-width:640px){#story-cards .book-grid{grid-template-columns:minmax(0,1fr)}#speaker-stories{max-height:18dvh}#story-cards .sheet{max-height:44dvh}}
  </style>
  <div class="row"><strong>家书 · 一人一忆</strong><button id="stories-back">返回</button></div>
  <div class="book-grid"><div>
  <select id="speaker-filter" aria-label="按讲述人筛选"></select>
  <div id="speaker-stories"></div>
  <div class="options"></div>
  <small>加入时保存当前画面。更改选项后请点「更新本张」。切换讲述人会清空已选卡片。正文和照片可能含私人信息，请先核对。</small></div>
  <div><div class="sheet"><canvas width="1080" height="1440" aria-label="故事卡预览"></canvas></div>
  <div class="row"><button class="primary" id="story-download">保存本张 PNG</button><button id="story-add">加入套卡</button></div><small role="status"></small>
  <section id="story-set" hidden>
  <style>
  #story-set{margin-top:10px;border-top:1px solid #bda884;padding-top:8px}
  #story-set ol{list-style:none;padding:0;margin:6px 0;max-height:165px;overflow:auto}
  #story-set li{display:flex;gap:8px;align-items:center;margin:6px 0;font-size:14px}
  #story-set li span{flex:1;overflow-wrap:anywhere}
  #story-set li button{padding:6px;font-size:14px;flex:none;min-height:38px}
  #story-set img{width:42px;height:56px;object-fit:cover;object-position:top;border-radius:3px}
  #story-pack{width:100%}
  </style>
  <strong>已选套卡 · 按加入顺序</strong><ol></ol>
  <button class="primary" id="story-pack">打包下载</button>
  <small id="pack-state" role="status"></small></section></div></div>`
  document.body.append(box)
  const filter=el('speaker-filter'),list=el('speaker-stories'),save=el('story-download')
  const canvas=box.querySelector('canvas')!,g=canvas.getContext('2d')!
  const entries=state.notes.map(note=>({...storyParts(note),photo:state.storyPhotos.find(p=>p.note===note)?.src}))
  const speakers=[...new Set(entries.map(e=>e.speaker))]
  filter.add(new Option('全部讲述人 · '+entries.length+' 篇',''))
  speakers.forEach((s,i)=>filter.add(new Option((s||'未署名')+' · '+entries.filter(e=>e.speaker===s).length+' 篇',String(i))))
  const flags=['讲述人','地点','照片'].map(title=>{
   const label=document.createElement('label'),input=document.createElement('input')
   input.type='checkbox';label.append(input,title);box.querySelector('.options')!.append(label)
   input.onchange=paint;return input
  })
  let selected=0,revision=0
  const cards=new Map<number,{url:string,options:boolean[],blob:Blob}>()
  const add=el('story-add'),pack=el('story-pack'),set=el('story-set'),progress=el('pack-state')
  function clearCards(){
   cards.forEach(c=>URL.revokeObjectURL(c.url));cards.clear();updateSet()
  }
  function updateSet(){
   const ol=set.querySelector('ol')
   ol.replaceChildren();set.hidden=!cards.size;progress.textContent=''
   add.textContent=cards.has(selected)?'更新本张':'加入套卡'
   pack.textContent='打包下载 '+cards.size+' 张 PNG · ZIP'
   cards.forEach((card,id)=>{
    const row=document.createElement('li'),thumb=new Image(),name=document.createElement('span')
    thumb.src=card.url;thumb.alt=''
    const labels=['署名','地点','照片'].filter((_,i)=>card.options[i])
    name.textContent=Array.from(entries[id].text).slice(0,12).join('')+'…'
    const detail=document.createElement('small')
    detail.textContent=labels.join(' · ')||'仅正文'
    name.append(detail)
    const view=btn('查看',()=>{
     pick(id,card.options)
     box.querySelector('.sheet')!.scrollIntoView({block:'nearest'})
    })
    const drop=btn('移出',()=>{URL.revokeObjectURL(card.url);cards.delete(id);updateSet()})
    row.append(thumb,name,view,drop);ol.append(row)
   })
  }
  add.onclick=()=>{
   const id=selected,token=revision,options=flags.map(f=>f.checked)
   add.disabled=true
   pack.disabled=true
   canvas.toBlob(blob=>{
    if(!box.open||token!==revision)return
    pack.disabled=false;add.disabled=false
    if(!blob){box.querySelector('[role=status]')!.textContent='生成失败，请重试。';return}
    const old=cards.get(id)
    if(old)URL.revokeObjectURL(old.url)
    cards.set(id,{url:URL.createObjectURL(blob),options,blob})
    updateSet()
    box.querySelector('[role=status]')!.textContent=old?'已更新这张卡。':'已加入套卡，可继续选故事。'
   })
  }
  pack.onclick=async()=>{
   const existing=cards.get(selected)
   if(existing&&flags.some((f,i)=>f.checked!==existing.options[i])){
    progress.textContent='本张设置与套卡不同。请先更新本张，或点「查看」恢复原选择。'
    return
   }
   const files=new Map<string,Uint8Array>(),snapshot=[...cards.values()]
   const controls=Array.from(box.querySelectorAll<HTMLButtonElement>('button:not(:disabled),select:not(:disabled),input:not(:disabled)'))
   controls.forEach(el=>el.disabled=true)
   try{
    for(const [i,card] of snapshot.entries()){
     progress.textContent='正在打包 '+(i+1)+' / '+snapshot.length
     files.set('story-'+String(i+1).padStart(2,'0')+'.png',new Uint8Array(await card.blob.arrayBuffer()))
     if(!box.open)return
    }
    const url=URL.createObjectURL((window as any).HZZArchive.zip(files))
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    download(url,'家庭故事卡-'+snapshot.length+'张.zip')
    progress.textContent='已请求下载，请解压查看。'
   }catch{progress.textContent='打包失败，可减少张数或逐张保存。'}
   finally{controls.forEach(el=>el.disabled=false)}
  }
  function pick(index:number,options:boolean[]=[]){
   selected=index
   add.textContent=cards.has(index)?'更新本张':'加入套卡'
   const item=entries[index]
   flags.forEach((input,i)=>{input.checked=!!options[i];input.disabled=![item.speaker,item.place,item.photo][i]})
   for(const button of list.children)button.setAttribute('aria-pressed',String(button.dataset.index===String(index)))
   paint()
  }
  function show(){
   list.replaceChildren()
   entries.forEach((item,i)=>{
    if(filter.value!==''&&item.speaker!==speakers[Number(filter.value)])return
    const b=btn((item.speaker||'未署名')+' · '+Array.from(item.text).slice(0,24).join('')+(item.text.length>24?'…':''),()=>pick(i))
    b.dataset.index=String(i);list.append(b)
   })
   pick(Number(list.firstElementChild.dataset.index))
  }
  async function paint(){
   const token=++revision,item=entries[selected],message=box.querySelector('[role=status]')!
   save.disabled=add.disabled=true;pack.disabled=true;message.textContent='';canvas.width=1080
   const img=new Image()
   if(flags[2].checked&&item.photo){
    img.src=item.photo
    try{await img.decode()}catch{if(token===revision)message.textContent='照片读取失败，请取消配图。';return}
    if(token!==revision||!box.open)return
   }
   const lines:string[]=[]
   for(const part of item.text.split(/\r?\n/)){
    const chars=Array.from(part.trim())
    if(!chars.length)continue
    while(chars.length){
     let n=Math.ceil(chars.length/Math.ceil(chars.length/21))
     while(n<chars.length&&/[，。！？、；：”）]/.test(chars[n]))n++
     lines.push(chars.splice(0,n).join(''))
    }
   }
   if(lines.length>50){
    const compact=Array.from(item.text.replace(/\s+/g,' '))
    lines.length=0
    while(compact.length)lines.push(compact.splice(0,21).join(''))
    message.textContent='段落较多，已合并换行。'
   }
   const illustrated=!flags[2].checked&&lines.length<=6
   const top=flags[2].checked||illustrated?912:472
   canvas.height=Math.max(1440,top+lines.length*67+186)
   const h=canvas.height,ink='#20473f',paper='#fff3d7',gold='#dbb87c'
   function rect(x:number,y:number,w:number,height:number,color:string){g.fillStyle=color;g.fillRect(x,y,w,height)}
   function text(str:string,x:number,y:number,size:number,color:string,width:number){
    g.fillStyle=color;g.font=size+'px STSong,SimSun,serif';g.fillText(str,x,y,width)
   }
   rect(0,0,1080,h,paper);rect(0,0,1080,311,ink)
   g.textAlign='left';text('家 书     /     口 述 往 事',94,104,33,gold,750)
   text(flags[0].checked?item.speaker+'说':'记忆里的那一天',90,229,75,paper,743)
   g.strokeStyle=gold;g.lineWidth=5;g.strokeRect(880,86,107,138)
   text('家',905,149,53,gold,60);text('忆',905,207,53,gold,60)
   if(flags[2].checked){
    const scale=Math.min(900/img.width,460/img.height)
    rect(90,349,900,460,'#e5d5b8')
    g.drawImage(img,540-img.width*scale/2,579-img.height*scale/2,img.width*scale,img.height*scale)
   }
   if(illustrated){
    g.save();g.beginPath();g.rect(90,349,900,460);g.clip()
    const sky=g.createLinearGradient(0,349,0,809)
    sky.addColorStop(0,'#eaa476');sky.addColorStop(1,'#fae7ae')
    g.fillStyle=sky;g.fillRect(90,349,900,460)
    g.fillStyle=paper;g.beginPath();g.arc(740,480,82,0,Math.PI*2);g.fill()
    for(let j=0;j<3;j++){
     g.fillStyle=['#c48764','#797c60','#465d50'][j]
     g.beginPath();g.moveTo(90,810)
     for(let x=90;x<=990;x+=5)g.lineTo(x,580+j*75+46*Math.sin(x/115+j*2))
     g.lineTo(990,810);g.fill()
    }
    for(const [x,y,w] of [[130,693,264],[612,726,195],[362,634,275]]){
     rect(x,y,w,200,paper)
     g.fillStyle=ink;g.beginPath();g.moveTo(x-30,y);g.lineTo(x+w/2,y-100);g.lineTo(x+w+30,y);g.fill()
     rect(x+w*.39,y+46,w*.22,145,'#90452e')
     for(const left of [x+25,x+w-62]){
      rect(left,y+30,37,50,ink);rect(left+5,y+5+30,27,40,gold);rect(left+17,y+30,3,45,ink)
     }
    }
    g.strokeStyle=ink;g.lineWidth=5
    for(const x of [274,356,425]){
     g.beginPath();g.moveTo(x,436+x%60);g.quadraticCurveTo(x+22,435+x%60,x+30,449+x%60);g.quadraticCurveTo(x+39,430+x%60,x+61,432+x%60);g.stroke()
    }
    g.restore()
   }
   text(flags[1].checked?item.place:'旧时光 · 家庭回忆录',95,top-40,32,'#984529',886)
   lines.forEach((line,i)=>{
    text(line,95,top+49+i*67,41,'#392f25',888)
    rect(95,top+65+i*67,890,1,'#dcc9a6')
   })
   const y=h-96
   rect(0,y+29,1080,68,ink)
   for(let i=0;i<9;i++){
    const x=120*i,roof=i%3===1?108:66
    g.fillStyle=i%2?ink:'#57796a';g.beginPath();g.moveTo(x,y+32);g.lineTo(x,y);g.lineTo(x+60,y-roof);g.lineTo(x+120,y);g.lineTo(x+120,y+32);g.fill()
    rect(x+44,y-14,30,33,gold)
   }
   pack.disabled=false;save.disabled=add.disabled=false;box.querySelector('.sheet')!.scrollTop=0
   message.textContent+='1080 × '+h+' PNG'
  }
  let previous=filter.value
  filter.onchange=()=>{
   if(cards.size&&!confirm('切换讲述人会清空已选套卡，是否继续？')){filter.value=previous;return}
   previous=filter.value;clearCards();show()
  }
  save.onclick=()=>download(canvas.toDataURL(),'家书-故事卡.png')
  const leave=()=>!cards.size||confirm('返回后会清空临时套卡，原故事仍保留。确认返回？')
  el('stories-back').onclick=()=>{if(leave())box.close()}
  box.oncancel=e=>{if(!leave())e.preventDefault()}
  box.onclose=()=>{revision++;clearCards();box.remove()}
  box.showModal();show()
 }
}
mountStoryCards()

function editFamilyStory(index:number,refresh:()=>void){
 const original=state.notes[index],parts=storyParts(original)
 const photo=state.storyPhotos.find(p=>p.note===original)
 const box=document.createElement('dialog')
 box.id='story-edit';box.setAttribute('aria-label','编辑家庭故事')
 box.innerHTML=`<style>
 #story-edit{padding:20px;background:#fff9eb;color:#24483d;width:min(95vw,600px);max-height:94dvh;overflow:auto}
 #story-edit header{display:flex;gap:12px;align-items:center;margin-bottom:14px}
 #story-edit h2{margin:0;font:700 24px/1.5 var(--serif)}
 #story-edit img{width:74px;height:74px;object-fit:cover}
 #story-edit label{display:block;font-size:15px;line-height:2;margin-bottom:8px}
 #story-edit input,#story-edit textarea{width:100%;border:1px solid #c5b59e;border-radius:10px;box-sizing:border-box;font:17px/1.6 system-ui;background:#fffdfa;padding:9px}
 #story-edit textarea{height:clamp(145px,28vh,310px)}
 #story-edit .row{flex-wrap:wrap}
 #story-edit small{display:block;color:#78513b;line-height:1.6}
 </style>
 <header><div><h2>编辑这段往事</h2><small id="story-bound"></small></div></header>
 <label>讲述人<input maxlength="12" id="rev-name"></label>
 <label>地点<input maxlength="18" id="rev-place"></label>
 <label>正文<textarea id="rev-text"></textarea></label>
 <small id="rev-info" role="status"></small>
 <div class="row"><button id="rev-save" class="primary">保存修改</button><button id="rev-cancel">取消</button></div>`
 document.body.append(box)
 const name=el('rev-name'),place=el('rev-place'),text=el('rev-text'),info=el('rev-info'),save=el('rev-save')
 if(photo){
  const img=new Image();img.src=photo.src;img.alt='当前配图'
  box.querySelector('header')!.prepend(img)
 }
 el('story-bound').textContent=photo?'修改后保留原照片和题注。':'保留原来的收录顺序。'
 name.value=parts.speaker;place.value=parts.place;text.value=parts.text
 text.maxLength=Math.max(500,parts.text.length)
 text.parentElement.before(storyDateField('rev-when'))
 const when=el('rev-when'),dates=storyDates()
 when.value=dates[index]||''
 const snapshot=()=>JSON.stringify([name.value,place.value,text.value,when.value])
 const initial=snapshot()
 function check(){
  const who=name.value.trim(),where=place.value.trim(),body=text.value.trim()
  const next=(where?'['+where+'] ':'')+(who||where?(who||'家人')+'说：':'')+body
  const parsed=storyParts(next)
  const error=!body?'请保留一段正文。':next.length>535?'正文和署名合计过长，请缩短。':
   (parsed.text!==body||parsed.speaker!==(who||(where?'家人':''))||parsed.place!==where)?'请检查讲述人和地点中的分隔符，或补填讲述人。':
   state.notes.some((s,i)=>i!==index&&s===next)?'这段故事已存在，请保留两篇的区别。':''
  info.textContent=error||text.value.length+' / '+text.maxLength+' 字'
  save.disabled=!!error||snapshot()===initial||(next===original&&when.value===dates[index])
  return next
 }
 when.onchange=name.oninput=place.oninput=text.oninput=check
 const leave=()=>snapshot()===initial||confirm('放弃这次修改？原故事会保留。')
 el('rev-cancel').onclick=()=>{if(leave())box.close()}
 box.oncancel=e=>{if(!leave())e.preventDefault()}
 box.onclose=()=>box.remove()
 save.onclick=()=>{
  const next=check()
  if(save.disabled)return
  const notes=state.notes.slice();notes[index]=next
  const storyPhotos=state.storyPhotos.map(p=>p.note===original?{...p,note:next}:p)
  try{
   if(storageBlocked){
    info.textContent='本机数据异常，已暂停保存，请先处理顶部提醒或导出备份。';return
   }
   if(!flushSave())throw Error()
   const key=kind+'-v1',stored=JSON.parse(localStorage.getItem(key)||'null')
   if(!stored||JSON.stringify(stored)!==JSON.stringify(state)){
    info.textContent='记录已变更，请复制当前文字并刷新后重试。';return
   }
   const changed=dates.slice();changed[index]=when.value
   const raw=JSON.stringify({...state,notes,storyPhotos,storyDates:changed})
   localStorage.setItem(key,raw)
   if(localStorage.getItem(key)!==raw)throw Error()
  }catch{info.textContent='未能保存：当前本地存储不可用或已满，请先释放空间后重试。原故事和本次输入已保留。';return}
  dates[index]=when.value;state.notes=notes;state.storyPhotos=storyPhotos
  box.close();refresh();notify('已更新这段家庭故事。')
 }
 check();box.showModal()
}

function validStoryDates(value:any,notes:string[]){
 return value===undefined||Array.isArray(value)&&value.length===notes.length&&value.every(v=>typeof v==='string'&&(!v||/^(?:1[89]|20)\d(?:\d年|0年代)$/.test(v)))
}
function storyDates():string[]{
 const data=state as typeof state & {storyDates?:string[]}
 if(!data.storyDates||!validStoryDates(data.storyDates,state.notes))data.storyDates=state.notes.map(()=>'')
 return data.storyDates
}
function dateOrder(value:string){
 const year=parseInt(value,10)
 return year?year*2+(value.endsWith('年代')?0:1):99999
}
function storyDateField(id:string){
 const label=document.createElement('label'),select=document.createElement('select')
 label.textContent='故事发生时间（可选）'
 select.id=id
 select.style.cssText='display:block;width:100%;max-width:100%;font:16px system-ui;padding:10px;border:1px solid #bca88f;border-radius:10px;background:#fffdf5;color:#234438'
 select.add(new Option('记不清，先留空',''))
 for(const approx of [true,false]){
  const group=document.createElement('optgroup')
  group.label=approx?'大致年代':'具体年份'
  const now=new Date().getFullYear()
  for(let y=approx?Math.floor(now/10)*10:now;y>=1800;y-=approx?10:1){
   const value=y+(approx?'年代':'年')
   group.append(new Option(value,value))
  }
  select.append(group)
 }
 label.append(select)
 return label
}

type FamilyProfile={name:string,intro:string,message:string}
function validateProfiles(value:any):FamilyProfile[]{
 if(value===undefined)return []
 if(!Array.isArray(value))throw Error()
 const names=new Set<string>()
 return value.map(row=>{
  const {name,intro,message}=row
  if(typeof name!=='string'||!name.trim()||name.length>12||names.has(name)||
   typeof intro!=='string'||intro.length>180||typeof message!=='string'||message.length>60||
   !(intro.trim()||message.trim()))throw Error()
  names.add(name)
  return {name,intro,message}
 })
}

type BookProject={name:string,mode:string,style:string,ids:number[],speaker:string,intro:string,message:string,title:string,editor:string,line:string,wall:boolean,cover:number}
function validateProjects(value:any,notes:string[]){
 if(value===undefined)return []
 if(!Array.isArray(value))throw Error()
 const seen=new Set<string>()
 return value.map((p:BookProject)=>{
  for(const [k,n] of Object.entries({name:32,speaker:12,intro:180,message:60,title:24,editor:16,line:60})){
   const v=p[k as keyof BookProject]
   if(typeof v!=='string'||v.length>n)throw Error()
  }
  if(!p.name.trim()||seen.has(p.name)||!['original','speaker','time','bio'].includes(p.mode)||
   !['letter','album','report'].includes(p.style)||typeof p.wall!=='boolean'||!Array.isArray(p.ids)||
   p.ids.some(i=>!Number.isInteger(i)||i<0||i>=notes.length)||new Set(p.ids).size!==p.ids.length||
   (p.cover!==-1&&!p.ids.includes(p.cover))||Object.keys(p).length!==12)throw Error()
  seen.add(p.name);return p
 })
}
function detachStory(index:number){
 const projects:BookProject[]=(state as any).projects||[]
 const previous=projects.map(p=>({p,selected:p.ids.includes(index),cover:p.cover===index}))
 for(const p of projects){
  p.ids=p.ids.filter(i=>i!==index).map(i=>i>index?i-1:i)
  p.cover=p.cover===index?-1:p.cover>index?p.cover-1:p.cover
 }
 return ()=>{
  for(const p of ((state as any).projects||[]) as BookProject[]){
   const old=previous.find(v=>v.p===p)
   p.ids=p.ids.map(i=>i>=index?i+1:i)
   if(old?.selected)p.ids.push(index)
   if(p.cover>=index)p.cover++
   if(old?.cover)p.cover=index
  }
 }
}

const [title,kind,palette,brand,desc,data]=CONFIG
const $=(s:string):any=>document.querySelector(s), el=(s:string)=>$('#'+s)
const [bg,paper,ink,a]=palette.split(' '), Y=kind==='year',F=kind==='food',P=kind==='pet',B=kind==='book'
document.body.className=kind
Object.entries({bg,paper,ink,a}).forEach(([k,v])=>document.body.style.setProperty('--'+k,v))
el('brand').textContent=brand
el('intro').textContent=desc


const MIN_YEAR=2023,currentYear=()=>Math.max(2026,new Date().getFullYear())
const storageKey=kind+'-v1'
let storageBlocked=false,corruptRaw=''
let photoRevision=0
let state={storyPhotos:[] as {note:string,src:string,caption:string}[],pets:[] as {name:string,date:string,items:string[],custom:string[],milestones:{date:string,text:string}[]}[],activePet:0,milestones:[] as {date:string,text:string}[],date:'',years:{} as Record<string,string[]>,name:'',items:[] as string[],custom:[] as string[],answers:Array(8).fill(''),notes:[] as string[],year:currentYear()}
{
 let rawSaved:string|null=null
 try{rawSaved=localStorage.getItem(storageKey)}catch{}
 if(rawSaved){
  try{
   const parsed=JSON.parse(rawSaved)
   if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error()
   Object.assign(state,parsed)
  }catch{
   storageBlocked=true
   corruptRaw=rawSaved
  }
 }
}
if(P){
 state.milestones=Array.isArray(state.milestones)?state.milestones:[]
 state.pets=Array.isArray(state.pets)?state.pets.map((pet:any)=>({...pet,milestones:Array.isArray(pet.milestones)?pet.milestones:[]})):[]
 if(!state.pets.length)state.pets=[{name:state.name||'',date:state.date||'',items:state.items||[],custom:state.custom||[],milestones:state.milestones}]
 const active=state.pets[state.activePet]||state.pets[0]
 state.activePet=state.pets.indexOf(active)
 state.name=active.name;state.date=active.date;state.items=[...active.items];state.custom=[...active.custom];state.milestones=[...active.milestones]
}
if(Y&&state.years[state.year])state.answers=state.years[state.year]
let tab=0,query='',photos:HTMLImageElement[]=[],step=0,lastTrigger:HTMLElement|null=null
let coverImg:HTMLImageElement|null=null,pendingMerge:any=null,lastRemovedNote:{idx:number,text:string}|null=null

const groups=data.split('\n').map(s=>s.split(' ')),qs=data.split('|'),all=groups.flatMap(g=>g.slice(1))
const chapterNames=['关键词','最想重温','给你力量','第一次','最难一关','小小快乐','感谢自己','留给明年']
const hints=['如果今年是一部电影，你会给它取什么名字？','想想那天的天气、地点，或一个声音。','可以是一位朋友，也可以是过去的自己。','第一次独自去的地方，或第一次学会的菜。','可以只写一件小插曲，或写「留给自己」。','哪件事让你在回家的路上笑了？','哪怕只是学会按时吃饭，也值得写下来。','给明年的自己留一个能在周末实现的小约定。']
const prompts=[
 ['听收音机时，一家人围坐在哪儿？谁最爱调台？','买粮时谁保管粮票？还记得粮店门口的气味吗？','看露天电影时，谁帮你搬凳子占座？'],
 ['放学后通常和谁一起玩？在哪条街？','那时回家前最期待的一件小事是什么？','你还记得那条路上有什么店或味道？'],
 ['家里添第一件新物件，是谁挑的？','它到家那天，家里发生了什么？','后来它陪你们度过了哪段日子？'],
 ['有没有一次等电话或等信的经历？','那次消息最后是谁带回来的？','现在回想起来，你最想告诉当时的谁？'],
 ['当时最想拍给谁看的画面是什么？','照片里没有拍到的那个人是谁？','如果现在重拍一次，你会站在哪里？']
]
let cueIndex=0
const SAVE_DELAY=280
let saveTimer:number|null=null,saveDirty=false,saveFailed=false
const narrowViewport=window.matchMedia('(max-width: 920px)')
let posterRaf:number|null=null,posterDirty=true
const onSyncCallbacks:(()=>void)[]=[]

function onSync(fn:()=>void){
 onSyncCallbacks.push(fn)
}
function writeState(){
 saveDirty=false
 if(saveTimer!==null){clearTimeout(saveTimer);saveTimer=null}
 if(storageBlocked)return false
 try{
  localStorage.setItem(storageKey,JSON.stringify(state))
  saveFailed=false
  return true
 }catch{
  saveFailed=true
  const meta=$('.meta-note')
  if(meta)meta.textContent='当前浏览器无法保存进度'
  return false
 }
}
function scheduleSave(){
 if(storageBlocked)return
 saveDirty=true
 if(saveTimer!==null)clearTimeout(saveTimer)
 saveTimer=window.setTimeout(writeState,SAVE_DELAY)
}
function flushSave(){
 if(storageBlocked)return false
 if(!saveDirty)return !saveFailed
 return writeState()
}
type StorageCommitStatus='ok'|'blocked'|'conflict'|'error'
const STORAGE_BLOCKED_MSG='本机数据异常，已暂停保存，请先处理顶部提醒或导出备份。'
function commitStorage(raw:string,checkCurrent?:(stored:string|null)=>boolean):StorageCommitStatus{
 if(storageBlocked)return 'blocked'
 if(!flushSave())return 'error'
 try{
  if(checkCurrent&&!checkCurrent(localStorage.getItem(storageKey)))return 'conflict'
  localStorage.setItem(storageKey,raw)
  if(localStorage.getItem(storageKey)!==raw)throw Error()
  saveDirty=false;saveFailed=false
  if(saveTimer!==null){clearTimeout(saveTimer);saveTimer=null}
  return 'ok'
 }catch{
  return 'error'
 }
}
function mountStorageGuard(){
 if(!storageBlocked||el('storage-guard'))return
 const meta=$('.meta-note')
 if(meta)meta.textContent='本机数据异常 · 已暂停自动保存'
 if(!el('storage-guard-style')){
  const style=document.createElement('style')
  style.id='storage-guard-style'
  style.textContent='#storage-guard{margin:0 0 18px;padding:16px 18px;border-radius:14px;border:1.5px solid #b43c24;background:#fff6f2;color:#3d1810;box-shadow:0 6px 20px rgba(180,60,36,.08)}#storage-guard h2{margin:0 0 6px;font:700 16px/1.4 var(--sans);color:#8f2511}#storage-guard p{margin:0;font-size:13.5px;line-height:1.65;color:#4a2016}#storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px}#storage-guard .guard-danger{background:#b43c24;border-color:#b43c24;color:#fff}#storage-guard .guard-danger:hover{background:#932e1a;border-color:#932e1a;color:#fff}#storage-guard .guard-confirm{margin-top:12px;padding:12px 14px;border-radius:10px;border:1px solid rgba(180,60,36,.35);background:#fff}#storage-guard .guard-confirm[hidden]{display:none}#storage-guard details{margin-top:10px}#storage-guard summary{cursor:pointer;font-size:13.5px;font-weight:600;color:#8f2511;min-height:36px;display:inline-flex;align-items:center}#storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(61,24,16,.06);font-size:12.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}'
  document.head.append(style)
 }
 const banner=document.createElement('section')
 banner.id='storage-guard'
 banner.setAttribute('role','alert')
 banner.setAttribute('aria-live','assertive')
 banner.setAttribute('aria-label','本机数据异常提醒')
 const heading=document.createElement('h2')
 heading.textContent='本机保存的数据似乎已损坏，已暂停自动保存'
 const body=document.createElement('p')
 body.textContent='为避免覆盖原始记录（键名：'+storageKey+'），当前编辑暂不会自动写入本机存储。你可以先导出或查看原始数据、前往下方「备份与恢复」导入备份，或在确认无需保留后重置本机记录。'
 const actions=document.createElement('div')
 actions.className='guard-actions'
 const exportBtn=btn('导出原始数据',()=>{
  const url=URL.createObjectURL(new Blob([corruptRaw],{type:'text/plain;charset=utf-8'}))
  download(url,title+'-损坏原始数据-'+new Date().toISOString().slice(0,10)+'.txt')
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  notify('已导出原始损坏数据，可用于排查或手动恢复。')
 })
 exportBtn.id='storage-export-raw'
 const backupBtn=btn('前往备份恢复',()=>{
  const backupEl=el('backup')
  if(!backupEl)return
  backupEl.open=true
  backupEl.scrollIntoView({behavior:'smooth',block:'center'})
  const summaryEl=backupEl.querySelector('summary')
  if(summaryEl)summaryEl.focus()
 })
 backupBtn.id='storage-open-backup'
 const resetTrigger=btn('重置并恢复自动保存',()=>{
  confirmBox.hidden=false
  confirmBtn.focus()
 })
 resetTrigger.id='storage-reset-trigger'
 actions.append(exportBtn,backupBtn,resetTrigger)
 const confirmBox=document.createElement('div')
 confirmBox.id='storage-reset-confirm'
 confirmBox.className='guard-confirm'
 confirmBox.hidden=true
 const confirmText=document.createElement('p')
 confirmText.textContent='确认清除损坏的本机记录（'+storageKey+'）并恢复自动保存吗？此操作无法撤销，建议先导出原始数据。'
 const confirmActions=document.createElement('div')
 confirmActions.className='guard-actions'
 const confirmBtn=btn('确认重置',()=>{
  storageBlocked=false
  corruptRaw=''
  try{localStorage.removeItem(storageKey)}catch{}
  if(meta)meta.textContent='离线可用 · 仅保存在本机'
  writeState()
  banner.remove()
  notify('已重置损坏的本机记录，并恢复自动保存。')
 })
 confirmBtn.id='storage-reset-confirm-btn'
 confirmBtn.className='guard-danger'
 const cancelBtn=btn('取消',()=>{
  confirmBox.hidden=true
  resetTrigger.focus()
 })
 cancelBtn.id='storage-reset-cancel-btn'
 confirmActions.append(confirmBtn,cancelBtn)
 confirmBox.append(confirmText,confirmActions)
 const details=document.createElement('details')
 details.id='storage-raw-details'
 const summary=document.createElement('summary')
 summary.textContent='查看原始数据'
 const pre=document.createElement('pre')
 pre.id='storage-raw-content'
 pre.textContent=corruptRaw
 details.append(summary,pre)
 banner.append(heading,body,actions,confirmBox,details)
 const topbar=$('header.topbar')
 if(topbar)topbar.after(banner)
 else document.body.prepend(banner)
}
function isPosterVisible(){
 return !narrowViewport.matches
}
function schedulePoster(){
 posterDirty=true
 if(!isPosterVisible())return
 if(posterRaf!==null)return
 posterRaf=requestAnimationFrame(()=>{
  posterRaf=null
  if(!posterDirty||!isPosterVisible())return
  posterDirty=false
  renderPoster(el('preview-canvas'))
 })
}
window.addEventListener('pagehide',flushSave)
window.addEventListener('beforeunload',flushSave)
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushSave()})
narrowViewport.addEventListener('change',()=>{if(isPosterVisible()&&posterDirty)schedulePoster()})

const btn=(label:string,fn:(e:Event)=>void,active=false)=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;
 if(active)b.className='on';return b
}
const add=(id:string,html:string)=>el(id).insertAdjacentHTML('beforeend',html)

function notify(msg:string,actionLabel?:string,actionFn?:()=>void){
 const t=el('toast');t.replaceChildren()
 if(!msg)return
 const span=document.createElement('span');span.textContent=msg;t.append(span)
 const close=btn('关闭',()=>t.replaceChildren())
 close.setAttribute('aria-label','关闭提示')
 t.append(close)
 if(!actionFn)setTimeout(()=>{if(t.contains(span))t.replaceChildren()},4000)
 if(actionLabel&&actionFn){
  const b=btn(actionLabel,()=>{actionFn();t.replaceChildren()})
  t.append(b)
 }
}

// 异步加载实景封面图用于实时海报装裱（离线或未加载时优雅降级）
const preCover=new Image()
preCover.onload=()=>{coverImg=preCover;schedulePoster()}
preCover.alt=''
$('.intro-head').append(preCover)
preCover.src=COVER_DATA

async function loadDownsampled(file:File):Promise<HTMLImageElement>{
 const url=URL.createObjectURL(file)
 const im=new Image()
 im.src=url
 try{
  await im.decode()
  const maxDim=1600
  if(Math.max(im.naturalWidth,im.naturalHeight)<=maxDim)return im
  const scale=maxDim/Math.max(im.naturalWidth,im.naturalHeight)
  const cv=document.createElement('canvas')
  cv.width=Math.round(im.naturalWidth*scale);cv.height=Math.round(im.naturalHeight*scale)
  cv.getContext('2d')!.drawImage(im,0,0,cv.width,cv.height)
  const out=new Image();out.src=cv.toDataURL('image/jpeg',.88);await out.decode();return out
 }finally{URL.revokeObjectURL(url)}
}

function yearOptions(){
 const max=currentYear(),set=new Set<number>()
 for(let y=max;y>=MIN_YEAR;y--)set.add(y)
 const addYear=(v:unknown)=>{
  const s=String(v)
  if(/^\d{4}$/.test(s)){
   const n=Number(s)
   if(n>=MIN_YEAR)set.add(n)
  }
 }
 addYear(state.year)
 if(state.years&&typeof state.years==='object'&&!Array.isArray(state.years)){
  for(const k of Object.keys(state.years))addYear(k)
 }
 return [...set].sort((a,b)=>b-a)
}

if(Y){
 const opts=yearOptions()
 const cur=Number(state.year)
 state.year=opts.includes(cur)?cur:opts[0]
 if(state.years[state.year])state.answers=state.years[state.year]
 add('extra','<label class="row">年份 <select id="yr" aria-label="选择年份">'+opts.map(y=>'<option>'+y+'</option>').join('')+'</select></label>')
 el('yr').value=String(state.year)
 el('yr').onchange=(e:any)=>{
  state.years[state.year]=state.answers
  state.year=+e.target.value
  state.answers=state.years[state.year]||Array(8).fill('')
  step=Math.max(0,state.answers.findIndex(x=>!x.trim()))
  photoRevision++
  const had=photos.length>0;photos=[];showPics();draw();sync()
  if(had)notify('已切换至 '+state.year+' 年，临时照片已清空。')
 }
 el('make').textContent='生成年度海报'
}else if(!F){
 add('extra','<input type="text" id="nick" maxlength="12" aria-label="'+(P?'毛孩子名字':'家庭名称')+'" placeholder="'+(P?'毛孩子的名字（如：橘子）':'家庭名（如：外婆家）')+'">')
 el('nick').value=state.name
 el('nick').oninput=(e:any)=>{state.name=e.target.value;sync()}
}else{
 add('extra','<input type="search" id="find" aria-label="搜索美食" placeholder="搜索风味（如：火锅、烤鸭）">')
 el('find').oninput=(e:any)=>{query=e.target.value.trim();draw()}
}

if(Y||P){
 add('extra','<label class="upload">＋ 添加照片（最多 '+(P?1:3)+' 张）<input hidden type="file" accept="image/*" id="photo" '+(P?'':'multiple')+'></label>')
 el('photo').onchange=async(e:any)=>{
  const files=Array.from(e.target.files||[]) as File[];e.target.value=''
  if(!files.length)return
  const revision=++photoRevision
  for(const f of files.slice(0,P?1:3-photos.length)){
   try{
    const im=await loadDownsampled(f)
    if(revision!==photoRevision)return
    if(P)photos=[];photos.push(im)
   }catch{notify('无法读取这张照片，请换一张 JPG 或 PNG。')}
  }
  showPics();schedulePoster()
 }
}

function showPics(){
 el('pics').replaceChildren()
 photos.forEach((im,i)=>{
  const thumb=im.cloneNode() as HTMLImageElement;thumb.alt='已添加照片 '+(i+1)
  const b=btn('移除',()=>{photos.splice(i,1);showPics();schedulePoster()})
  b.setAttribute('aria-label','移除这张照片');b.prepend(thumb);el('pics').append(b)
 })
}

function rank(){
 if(Y)return state.year+' 年 · 已写 '+state.answers.filter(x=>x.trim()).length+' / 8'
 if(!F)return (state.name.trim()||(P?'我家毛孩子':'我们家'))+' · '+(state.items.length+(P?state.custom.length:0))+(P?' 枚爪印':' 段记忆')
 if(!state.items.length)return '尚未落箸'
 const nums=groups.map(g=>g.slice(1).filter(x=>state.items.includes(x)).length)
 return state.items.length===100?'百味大满贯':Math.min(...nums)>=5?'五味全能王':['街头寻味家','嗦粉面霸','家乡菜行家','饭局召集人','甜品鉴赏家'][nums.indexOf(Math.max(...nums))]
}

const feature=el('feature')
if(F){
 feature.innerHTML='<div id="profile"></div><details class="fold"><summary>和朋友比口味码</summary><p style="margin:6px 0 0;font-size:13.5px;color:var(--muted)">五组数字分别对应五个风味分类的已吃数量，复制发给朋友即可互比。</p><div class="taste-row"><p id="mine"></p><button type="button" id="copy-taste">复制口味码</button></div><input type="text" id="peer" aria-label="朋友的口味码" placeholder="输入朋友的口味码，如 12-8-3-9-6" maxlength="20" style="width:100%"><p id="match" aria-live="polite"></p></details>'
 el('peer').oninput=compare
 el('copy-taste').onclick=async()=>{
  const code=groups.map(g=>g.slice(1).filter(x=>state.items.includes(x)).length).join('-')
  try{await navigator.clipboard.writeText(code);notify('已复制口味码：'+code)}
  catch{
   const ta=document.createElement('textarea');ta.value=code;document.body.append(ta);ta.select();
   try{document.execCommand('copy');notify('已复制口味码：'+code)}catch{notify('口味码为 '+code+'，可手动复制。')}
   ta.remove()
  }
 }
}

function compare(){
 const scores=groups.map(g=>g.slice(1).filter(x=>state.items.includes(x)).length)
 el('profile').replaceChildren()
 scores.forEach((n,i)=>{
  const bar=document.createElement('span')
  bar.innerHTML=groups[i][0]+' <b>'+n+'</b>'
  const line=document.createElement('i');line.style.setProperty('--score',(n*5)+'%')
  bar.append(line);el('profile').append(bar)
 })
 el('mine').textContent='我的口味码：'+scores.join('-')
 const v=el('peer').value.trim(),other=v.split('-').map(Number)
 el('match').textContent=!v?'':!/^([0-9]{1,2}-){4}[0-9]{1,2}$/.test(v)||other.some(n=>n>20)?'请输入五个 0 到 20 的整数，用短横线分隔。':scores.map((n,i)=>groups[i][0]+' '+(n===other[i]?'一样多':(n>other[i]?'多':'少')+Math.abs(n-other[i])+' 道')).join(' · ')
}

function petSnapshot(){
 return {name:state.name,date:state.date,items:[...state.items],custom:[...state.custom],milestones:[...state.milestones]}
}
function savePet(){
 state.pets[state.activePet]=petSnapshot()
 const select=el('pet-select')
 state.pets.forEach((entry,i)=>{
  const name=(i+1)+' · '+(entry.name.trim()||'未命名')+'（'+(entry.items.length+entry.custom.length)+' 枚）'
  if(!select.options[i])select.add(new Option(name,String(i)))
  else if(select.options[i].text!==name)select.options[i].text=name
 })
 select.value=String(state.activePet)
}
function switchPet(index:number){
 const pet=state.pets[index]
 if(!pet)return
 photoRevision++
 photos=[];showPics()
 state.activePet=index
 state.items=[...pet.items];state.custom=[...pet.custom];state.milestones=[...pet.milestones]
 el('mile-text').value='';el('mile-date').value=''
 el('nick').value=state.name=pet.name
 el('date').value=state.date=pet.date
 el('custom-pet').value=''
 tab=0;draw();sync()
 notify('已切换至 '+(pet.name||'新档案')+'，照片仅在当前档案打开期间使用。')
}
if(P){
 feature.innerHTML='<div class="pet-bar"><div class="custom-achievement"><label for="custom-pet">专属爪印 · 最多 8 件，每件 24 字</label><div class="row"><input id="custom-pet" maxlength="24" placeholder="例如：一起看过流星"><button type="button" id="add-pet">加入图鉴</button></div><div id="custom-list" aria-live="polite"></div></div><label>相遇纪念日 <input type="date" id="date"></label><p id="days" aria-live="polite"></p></div>'
 add('extra','<div class="row" style="width:100%"><select id="pet-select" aria-label="宠物档案" style="max-width:100%;min-width:0;flex:1"></select><button id="new-pet" type="button">＋ 新建档案</button></div><small>每只毛孩子独立保存。切换时清空临时照片和未加入的文字。</small>')
 el('pet-select').onchange=()=>switchPet(Number(el('pet-select').value))
 el('new-pet').onclick=()=>{
  const empty=state.pets.findIndex(pet=>!pet.name.trim()&&!pet.date&&!pet.items.length&&!pet.custom.length&&!pet.milestones.length)
  if(empty===state.activePet){el('nick').focus();notify('当前是空白档案，直接填写名字即可。');return}
  if(empty<0)state.pets.push({name:'',date:'',items:[],custom:[],milestones:[]})
  switchPet(empty<0?state.pets.length-1:empty)
  el('nick').focus()
 }
 const today=new Date(),end=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())
 el('date').max=new Date(end).toISOString().slice(0,10);el('date').value=state.date
 el('date').oninput=()=>{state.date=el('date').validity.valid?el('date').value:'';sync()}
 add('feature','<div class="milestone"><h3>成长时间线</h3><p>写下值得记住的一天，按日期排列。时间线仅保存在档案和备份中，不印在成就海报上。</p><div class="row"><input type="date" id="mile-date" aria-label="里程日期"><input id="mile-text" maxlength="28" aria-label="里程事件" placeholder="第一次去海边"><button type="button" id="add-mile">记下这一天</button></div><div id="mile-list" aria-live="polite"></div></div>')
 el('mile-date').min='0001-01-01'
 el('mile-date').max=el('date').max
 el('add-mile').onclick=()=>{
  const date=el('mile-date').value,text=el('mile-text').value.trim()
  if(!date||!el('mile-date').validity.valid)return notify('先选择里程日期。')
  if(!text)return notify('写下这一天发生的事。')
  if(state.milestones.some(x=>x.date===date&&x.text===text))return notify('这条里程已经记录过了。')
  state.milestones.push({date,text});state.milestones.sort((a,b)=>a.date.localeCompare(b.date));el('mile-date').value='';el('mile-text').value='';sync()
 }
 el('add-pet').onclick=()=>{
  const input=el('custom-pet'),value=input.value.trim()
  if(!value)return notify('先写下一个想留住的瞬间。')
  if(value.length>24)return notify('这段成就请控制在 24 个字以内。')
  if(all.includes(value))return notify('这件事在固定清单里，直接勾选即可。')
  if(state.custom.length>=8)return notify('这张海报已有 8 件专属爪印，可以先移除一件再添加。')
  if(state.custom.includes(value))return notify('这件事已经在图鉴里了。')
  state.custom.push(value);input.value='';sync()
 }
}
if(Y)feature.innerHTML='<nav id="steps" aria-label="年度章节"></nav><div class="year-tip">各年份独立保存在本机，填满八段即可生成完整年度报告。</div><details id="year-history" class="fold"><summary>回看过往年度</summary><div id="year-cards"></div></details>'
if(B)feature.innerHTML='<div class="cue-box"><p id="cue"></p><button type="button" id="next-cue" class="ghost-btn">换个问法</button></div>'

function refreshCue(){
 const questions=prompts[tab]
 const topics=groups[tab].slice(1).filter(x=>state.items.includes(x))
 const topic=topics[Math.floor(cueIndex/3)%Math.max(1,topics.length)]
 el('cue').textContent=groups[tab][0]+' · '+(topic?['说起「'+topic+'」，你最先想到谁？','那天你们在哪里？周围有什么声音？','如果能回到那一刻，你想再说一句什么？']:questions)[cueIndex%3]
}
if(B)el('next-cue').onclick=()=>{cueIndex++;refreshCue()}
function calcPetDays(){
 if(!state.date)return ''
 const d=Math.round((Date.parse(el('date').max)-Date.parse(state.date))/86400000)
 return '相伴第 '+Math.max(1,1+d)+' 天'
}

function renderYearHistory(){
 if(!Y||!el('year-cards'))return
 const box=el('year-cards');box.replaceChildren()
 const years=Object.entries(state.years).filter(([,answers])=>answers.some(x=>x.trim())).sort(([a],[b])=>Number(b)-Number(a))
 if(!years.length){box.textContent='完成一年的回答后，这里会留下回看入口。';return}
 if(years.length>1){
  const compare=btn('跨年对照 · 同一题',()=>compareYears(years),true)
  compare.id='compare-years';box.append(compare)
 }else box.append('再写一个年份，就能对照两年的同一题。')
 years.forEach(([year,answers])=>{
  const card=document.createElement('div');card.className='year-card'
  const title=document.createElement('b');title.textContent=year+' 年'
  const count=document.createElement('span');count.textContent='已写 '+answers.filter(x=>x.trim()).length+' / 8'
  const key=document.createElement('p');key.textContent=answers[0]?.trim()?('“'+answers[0].trim()+'”'):'还没有年度关键词'
  const open=btn('打开这一年',()=>{
   if(String(state.year)===year)return
   el('yr').value=year
   el('yr').dispatchEvent(new Event('change'))
  })
  open.disabled=String(state.year)===year
  card.append(title,count,key,open);box.append(card)
 })
}
function renderMilestones(){
 if(!P||!el('mile-list'))return
 const box=el('mile-list');box.replaceChildren()
 state.milestones.forEach((item,i)=>{
  const row=document.createElement('div');row.className='mile-row'
  const text=document.createElement('span');text.textContent=item.date+' · '+item.text
  const rm=btn('移除',()=>{
   const owner=state.activePet
   state.milestones.splice(i,1);sync()
   notify('已移除这段记录。','撤销',()=>{
    if(owner!==state.activePet||state.milestones.some(x=>x.date===item.date&&x.text===item.text))return
    state.milestones.push(item);state.milestones.sort((a,b)=>a.date.localeCompare(b.date));sync()
   })
  })
  row.append(text,rm);box.append(row)
 })
}
function renderCustomPet(){
 if(!P||!el('custom-list'))return
 const box=el('custom-list');box.replaceChildren()
 state.custom.forEach((item,i)=>{
  const row=document.createElement('div');row.className='custom-pet-row'
  const text=document.createElement('span');text.textContent='✦ '+item
  const remove=btn('移除',()=>{
   const owner=state.activePet
   state.custom.splice(i,1);sync()
   notify('已移除这枚爪印。','撤销',()=>{
    if(owner===state.activePet&&state.custom.length<8&&!state.custom.includes(item)){state.custom.splice(i,0,item);sync()}
   })
  })
  row.append(text,remove);box.append(row)
 })
}
function updateYearSteps(){
 if(!Y)return
 const wrap=el('steps')
 if(wrap.children.length!==qs.length){
  wrap.replaceChildren()
  qs.forEach((q,i)=>{
   const b=btn(chapterNames[i],()=>{step=i;draw()},!!state.answers[i].trim())
   b.title=q;b.setAttribute('aria-current',String(i===step));wrap.append(b)
  })
 }else{
  Array.from(wrap.children).forEach((b:any,i)=>{
   b.className=state.answers[i].trim()?'on':''
   b.setAttribute('aria-current',String(i===step))
  })
 }
}
function sync(persist=true){
 if(F)compare()
 if(P){savePet();el('days').textContent=calcPetDays();renderCustomPet();renderMilestones()}
 if(B)refreshCue()
 if(Y){
  state.years[state.year]=state.answers
  renderYearHistory()
  updateYearSteps()
 }
 if(persist)scheduleSave()
 el('tag').textContent=B?'年代清单 · '+state.items.length+' 项':rank()
 const n=state.items.length+(P?state.custom.length:0),j=state.answers.filter(x=>x.trim()).length
 el('count').textContent=B?'清单 '+n+' 项 · 故事 '+state.notes.length+' 则':F?'已尝 '+n+' / 100 道':Y?'已写 '+j+' / 8 章':rank()
 if(B)el('make').textContent='清单海报'
 el('make').disabled=Y?j<8:!n
 onSyncCallbacks.forEach(fn=>fn())
 schedulePoster()
}

function draw(){
 const box=el('editor');box.replaceChildren()

 if(Y){
  box.innerHTML='<div class="year-box"><h2 class="year-prompt" id="year-prompt">'+qs[step]+'</h2><p class="year-hint">'+hints[step]+'</p><textarea rows="3" maxlength="60" aria-labelledby="year-prompt" placeholder="写下真实的一句话就好，最多 60 字"></textarea><div class="year-foot"><span class="char-count" id="char-count">0 / 60</span><div class="row" id="y-nav"></div></div><progress max="8"></progress></div>'
  yearWritingCue(step)
  const t=$('textarea')
  const updateCount=()=>{el('char-count').textContent=t.value.length+' / 60';$('progress').value=state.answers.filter(x=>x.trim()).length}
  t.value=state.answers[step];updateCount()
  t.oninput=()=>{state.answers[step]=t.value;updateCount();sync()}
  const prev=btn('上一章',()=>{step--;draw()});prev.disabled=!step
  const next=btn(step===7?'完成并预览':'下一章',()=>{
   if(step<7){step++;draw();$('textarea').focus()}
   else{
    const idx=state.answers.findIndex(x=>!x.trim())
    if(idx>=0){step=idx;draw();$('textarea').focus();notify('还有一章留白，写完即可生成年度海报。')}
    else openDialog(el('make'))
   }
  },true)
  next.classList.add('primary')
  el('y-nav').append(prev,next)
  updateYearSteps()
 }else{
  box.innerHTML='<nav class="tabs" aria-label="分类切换"></nav><div class="tools-bar" id="tools"></div><section class="item-grid"></section>'
  const nav=$('.tabs'),grid=$('.item-grid'),tools=el('tools')
  const items=query?all.filter(x=>x.includes(query)):groups[tab].slice(1)
  groups.forEach((g,i)=>nav.append(btn(g[0],()=>{tab=i;query='';cueIndex=0;if(F)el('find').value='';draw();if(B)refreshCue()},!query&&i===tab)))
  const updateAllBtn=()=>{
   const b=tools.querySelector('button')
   if(!b)return
   const full=items.length>0&&items.every(x=>state.items.includes(x))
   b.textContent=full?'取消本组全选':'全选本组（'+items.length+' 项）'
  }
  if(!items.length){
   tools.innerHTML='<small>没有找到匹配的风味，换个关键词试试。</small>'
  }else{
   const label=document.createElement('small')
   label.textContent=query?'搜索结果共 '+items.length+' 项':'可多选，生成后预览'
   const toggleAll=btn('',()=>{
    const full=items.every(x=>state.items.includes(x))
    state.items=full?state.items.filter(x=>!items.includes(x)):[...new Set([...state.items,...items])]
    Array.from(grid.children).forEach((elBtn:any,idx)=>{
     const on=state.items.includes(items[idx])
     elBtn.classList.toggle('on',on);elBtn.setAttribute('aria-pressed',String(on))
    })
    updateAllBtn();sync()
   })
   tools.append(label,toggleAll);updateAllBtn()
  }
  for(const x of items){
   const on=state.items.includes(x)
   const b=btn(x,()=>{
    const nowOn=!state.items.includes(x)
    state.items=nowOn?[...state.items,x]:state.items.filter(v=>v!==x)
    b.classList.toggle('on',nowOn);b.setAttribute('aria-pressed',String(nowOn))
    updateAllBtn();sync()
   },on)
   b.setAttribute('aria-pressed',String(on))
   grid.append(b)
  }
 }
}

function download(url:string,name:string){
 const link=document.createElement('a');link.download=name;link.href=url;link.style.display='none'
 document.body.append(link);link.click();link.remove()
}
function file(name:string,text:string){download('data:text/plain;charset=utf-8,'+encodeURIComponent(text),name)}

if(B){
 el('more-card').hidden=false
 add('more','<h2>一家人接着写</h2><p class="desc">写下一段口述往事留在书页里；点击「编排家庭纪念册」给每则故事配图。接力文件只传文字，完整备份包含照片。</p><div class="story-inputs"><div class="story-meta"><input type="text" id="author" maxlength="12" aria-label="讲述人" placeholder="讲述人（如：外婆、爸爸）"><input type="text" id="place" maxlength="18" aria-label="地点" placeholder="地点（如：老家堂屋）"></div><textarea id="note" rows="3" maxlength="500" aria-label="家庭故事" placeholder="那时候，家里第一台黑白电视摆在堂屋……"></textarea><div class="row"><button type="button" id="put" class="primary">写进家书</button></div></div><div id="notes"></div><details class="fold"><summary>家人接力（导出 / 合并文件）</summary><p style="margin:6px 0 10px;font-size:13px;color:var(--muted)">导出 JSON 发给家人，对方导入补写后再发回即可自动去重合并。文件为明文，请仅私下传递。</p><div class="relay-tools"><button type="button" id="send" class="ghost-btn">导出接力文件</button><label class="upload">合并家人文件<input hidden type="file" id="read" accept=".json"></label></div></details>')
 el('note').before(storyDateField('story-when'))
 const sort=btn('按时间回看',()=>{chronological=!chronological;renderNotes()})
 sort.id='chronological';el('notes').before(sort)
 let chronological=false
 const dates=storyDates()
 function renderNotes(persist=true){
  el('notes').replaceChildren()
  sort.hidden=!state.notes.length
  sort.textContent=chronological?'返回收录顺序':'按时间回看'
  sort.setAttribute('aria-pressed',String(chronological))
  const ordered=state.notes.map((x,i)=>({x,i}))
  if(chronological)ordered.sort((a,b)=>dateOrder(dates[a.i])-dateOrder(dates[b.i]))
  ordered.forEach(({x,i})=>{
   const p=document.createElement('p')
   const span=document.createElement('span');span.textContent=x
   if(chronological||dates[i]){
    const stamp=document.createElement('strong')
    stamp.textContent=dates[i]||'时间待考'
    stamp.style.cssText='display:block;color:#80521f;border-left:3px solid #bc965b;padding-left:8px;margin:3px 0 8px'
    span.prepend(stamp)
   }
   const rm=btn('移除',()=>{
    const photo=state.storyPhotos.find(entry=>entry.note===x)
    state.storyPhotos=state.storyPhotos.filter(entry=>entry.note!==x)
    const restoreProjects=detachStory(i)
    const removedDate=dates.splice(i,1)[0]||''
    lastRemovedNote={idx:i,text:x};state.notes.splice(i,1);renderNotes()
    notify('已移除这段故事。','撤销',()=>{
     if(lastRemovedNote&&!state.notes.includes(x)){if(photo)state.storyPhotos.push(photo);restoreProjects();dates.splice(lastRemovedNote.idx,0,removedDate);state.notes.splice(lastRemovedNote.idx,0,lastRemovedNote.text);lastRemovedNote=null;renderNotes()}
    })
   })
   const edit=btn('编辑',()=>editFamilyStory(i,renderNotes))
   const actions=document.createElement('span')
   actions.style.cssText='display:flex;flex-direction:column;gap:6px;flex:none'
   actions.append(edit,rm)
   p.append(span,actions);el('notes').append(p)
  })
  sync(persist)
 }
 el('put').onclick=()=>{
  const txt=el('note').value.trim()
  if(!txt){notify('请先写一段故事再添加。');el('note').focus();return}
  const speaker=el('author').value.trim()||'家人',place=el('place').value.trim()
  const entry=(place?'['+place+'] ':'')+speaker+'说：'+txt
  if(state.notes.includes(entry)){notify('已收录相同故事，可在原故事中编辑时间。');return}
  const nextWhen=el('story-when').value
  const nextNotes=[...state.notes,entry],nextDates=[...dates,nextWhen]
  const raw=JSON.stringify({...state,notes:nextNotes,storyDates:nextDates})
  const result=commitStorage(raw)
  if(result==='error'){
   const meta=$('.meta-note')
   if(meta)meta.textContent='当前浏览器无法保存进度'
   notify('当前本地存储不可用或已满，请先释放空间后重试。')
   return
  }
  dates.push(nextWhen);state.notes.push(entry)
  el('story-when').value=''
  el('note').value='';el('place').value='';renderNotes(false)
  notify(result==='blocked'?STORAGE_BLOCKED_MSG:'已记入家庭故事。')
 }
 el('send').onclick=()=>{
  file('家庭接力.json',JSON.stringify({format:'family1',name:state.name,items:state.items,notes:state.notes,...(dates.some(Boolean)?{storyDates:dates}:{})}))
  notify('已导出「家庭接力.json」，可私发给家人补写。')
 }
 const applyMerge=(obj:any)=>{
  state.name ||= obj.name.slice(0,12);el('nick').value=state.name
  state.items=[...new Set([...state.items,...obj.items])]
  obj.notes.forEach((note:string,i:number)=>{
   if(!state.notes.includes(note)){state.notes.push(note);dates.push(obj.storyDates?.[i]||'')}
  })
  renderNotes();draw();notify('合并完成，已自动去除重复项。')
 }
 el('read').onchange=async(e:any)=>{
  const f=e.target.files?.[0];e.target.value=''
  if(!f)return
  try{
   const obj=JSON.parse(await f.text())
   if(obj.format!=='family1'||typeof obj.name!=='string'||!Array.isArray(obj.items)||!Array.isArray(obj.notes)||!obj.items.every((x:any)=>all.includes(x))||!obj.notes.every((x:any)=>typeof x==='string'&&x.length<=535))throw Error()
   if(!validStoryDates(obj.storyDates,obj.notes))throw Error()
   if(state.name&&obj.name&&state.name!==obj.name){
    pendingMerge=obj
    notify('文件中的家庭名为「'+obj.name+'」，与当前不同，仍要合并吗？','确认合并',()=>{if(pendingMerge){applyMerge(pendingMerge);pendingMerge=null}})
    return
   }
   applyMerge(obj)
  }catch{notify('无法识别这个接力文件，请确认是从本页导出的 JSON。')}
 }
 renderNotes(false)
}

function wrapText(g:CanvasRenderingContext2D,text:string,maxW:number,maxLines:number){
 const clean=text.replace(/\s+/g,' ').trim()
 if(!clean)return ['']
 const lines:string[]=[];let cur=''
 for(const ch of clean){
  if(g.measureText(cur+ch).width>maxW&&cur){
   lines.push(cur);cur=ch
   if(lines.length===maxLines-1){
    let rest=clean.slice(lines.join('').length)
    while(rest.length>1&&g.measureText(rest+'…').width>maxW)rest=rest.slice(0,-1)
    lines.push(rest+(rest.length<clean.slice(lines.join('').length).length?'…':''))
    return lines
   }
  }else cur+=ch
 }
 if(cur)lines.push(cur)
 return lines
}

function drawCoverSlice(g:CanvasRenderingContext2D,im:HTMLImageElement,x:number,y:number,w:number,h:number){
 const ratio=Math.max(w/im.naturalWidth,h/im.naturalHeight)
 const sw=w/ratio,sh=h/ratio
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
 g.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,x,y,w,h)
 g.restore()
}

function renderPoster(out:HTMLCanvasElement){
 const g=out.getContext('2d')!
 const W=1080,H=1440
 // 背景宣纸与装帧双框
 g.fillStyle=Y?'#18233d':bg;g.fillRect(0,0,W,H)
 g.fillStyle=Y?'#1f2d4d':'#fffdf8';g.fillRect(42,42,W-84,H-84)
 g.strokeStyle=Y?'rgba(240,224,195,.32)':'rgba(40,34,26,.16)';g.lineWidth=2
 g.strokeRect(58,58,W-116,H-116)
 g.strokeStyle=Y?'rgba(240,224,195,.14)':'rgba(40,34,26,.08)';g.lineWidth=1
 g.strokeRect(68,68,W-136,H-136)

 const fg=Y?'#f6f0e3':ink
 const sub=Y?'rgba(246,240,227,.82)':'rgba(43,33,27,.74)'
 const hi=Y?'#f2b578':a

 // 顶部实景装裱图与标题区
 if(coverImg){
  drawCoverSlice(g,coverImg,92,98,320,410)
  g.strokeStyle=Y?'rgba(242,181,120,.45)':'rgba(40,34,26,.18)';g.lineWidth=2
  g.strokeRect(92,98,320,410)
 }else{
  g.fillStyle=Y?'#293b63':'#eee7d8';g.fillRect(92,98,320,410)
 }

 const tx=456
 g.fillStyle=hi;g.font='600 26px "Microsoft YaHei UI",sans-serif'
 g.fillText(brand,tx,146,520)

 g.fillStyle=fg;g.font='700 66px "Songti SC",SimSun,serif'
 g.fillText(Y?state.year+' 年度总结':title,tx,236,520)

 // 分隔细线
 g.fillStyle=hi;g.fillRect(tx,268,68,4)

 g.fillStyle=fg;g.font='600 34px "Microsoft YaHei UI",sans-serif'
 g.fillText(rank(),tx,334,520)

 g.fillStyle=sub;g.font='500 29px "Microsoft YaHei UI",sans-serif'
 if(F){
  const code=groups.map(gr=>gr.slice(1).filter(x=>state.items.includes(x)).length).join('-')
  g.fillText('风味口味码  '+code,tx,394,520)
  g.fillText('已品尝 '+state.items.length+' / 100 道风味',tx,442,520)
 }else if(P){
  g.fillText(calcPetDays()||'记下与毛孩子相伴的闪光瞬间',tx,394,520)
  const total=state.items.length+state.custom.length
  const award=state.custom.length?'独家故事主角':total?'快乐收藏家':''
  g.fillText(award?award+' · '+total+' 枚爪印':'一起留下第一枚爪印',tx,442,520)
 }else if(B){
  g.fillText('已勾起 '+state.items.length+' 段年代记忆',tx,394,520)
  g.fillText(state.notes.length?'已收录 '+state.notes.length+' 则家庭口述':'一家人的时光档案',tx,442,520)
 }else{
  g.fillText('岁末八问 · 寄给明年的信',tx,394,520)
  g.fillText('已完成 '+state.answers.filter(x=>x.trim()).length+' / 8 章',tx,442,520)
 }

 // 右下角印章
 g.save();g.strokeStyle=hi;g.lineWidth=3
 g.strokeRect(890,420,84,84)
 g.fillStyle=hi;g.font='700 28px "Songti SC",SimSun,serif'
 g.textAlign='center';g.fillText(F?'味':Y?'岁':P?'爪':'家',932,472)
 g.restore()

 // 中段横隔线
 g.strokeStyle=Y?'rgba(246,240,227,.18)':'rgba(40,34,26,.14)';g.lineWidth=1.5
 g.beginPath();g.moveTo(92,548);g.lineTo(W-92,548);g.stroke()

 let pos=594
 if(photos.length){
  const gap=16,pw=(W-184-gap*(photos.length-1))/photos.length,ph=260
  photos.forEach((im,i)=>{
   const px=92+i*(pw+gap)
   drawCoverSlice(g,im,px,pos-18,pw,ph)
   g.strokeStyle=Y?'rgba(246,240,227,.28)':'rgba(40,34,26,.15)';g.lineWidth=2
   g.strokeRect(px,pos-18,pw,ph)
  })
  pos+=ph+24
 }

 if(Y){
  const r=state.answers.map(x=>x.trim())
  const picks=[0,1,5,7]
  const labels=['年度关键词','最想重温的瞬间','小小的快乐','留给明年的话']
  const stepH=photos.length?118:172
  picks.forEach((idx,k)=>{
   g.fillStyle=hi;g.font='600 25px "Microsoft YaHei UI",sans-serif'
   g.fillText('0'+(k+1)+'  '+labels[k],96,pos)
   g.fillStyle=r[idx]?fg:sub;g.font='600 34px "Songti SC",SimSun,serif'
   const ls=wrapText(g,r[idx]||'（待落笔）',W-192,2)
   ls.forEach((line,li)=>g.fillText(line,96,pos+46+li*44))
   pos+=stepH
  })
 }else{
  const picked=(P?[...all.filter(x=>state.items.includes(x)),...state.custom]:all.filter(x=>state.items.includes(x)))
  if(!picked.length){
   g.fillStyle=sub;g.font='400 30px "Songti SC",SimSun,serif'
   g.fillText('在右侧点选条目，这里会实时为你排版落印。',96,pos+40)
  }else if(P){
   const cols=state.items.length>12?3:2
   const rows=state.custom.length+Math.ceil(state.items.length/cols)
   const pitch=Math.min(80,(1320-pos)/rows)
   const size=Math.min(30,Math.floor(pitch*.78))
   const left=92, width=W-184
   function stamp(text:string,row:number,col:number,columns:number){
    const x=left+col*(width+12)/columns,y=pos-12+row*pitch
    const w=(width+12)/columns-12,h=pitch-4
    g.fillStyle=columns===1?'rgba(181,88,52,.14)':'rgba(181,88,52,.06)'
    g.fillRect(x,y,w,h)
    g.fillStyle=hi;g.beginPath();g.arc(x+16,y+h/2,4,0,Math.PI*2);g.fill()
    g.fillStyle=fg;g.font='600 '+size+'px "Microsoft YaHei UI",sans-serif'
    g.fillText(text,x+30,y+h/2+size*.34,w-40)
   }
   state.custom.forEach((x,i)=>stamp(x,i,0,1))
   picked.slice(0,state.items.length).forEach((x,i)=>stamp(x,state.custom.length+Math.floor(i/cols),i%cols,cols))
  }else{
   const cols=F?(picked.length>48?4:3):3,colW=(W-184)/cols,rows=Math.ceil(picked.length/cols)
   const topY=pos+14
   const gapY=Math.min(F?(picked.length<=24?66:56):64,(1306-topY)/Math.max(1,rows))
   const fSize=F?(picked.length<=24?32:picked.length<=48?28:24):31
   picked.forEach((x,i)=>{
    const cx=96+(i%cols)*colW,cy=topY+Math.floor(i/cols)*gapY
    g.fillStyle=hi;g.beginPath();g.arc(cx+7,cy-10,5,0,Math.PI*2);g.fill()
    g.fillStyle=fg
    g.font='600 '+fSize+'px "Microsoft YaHei UI",sans-serif'
    g.fillText(x,cx+24,cy,colW-34)
   })
  }
 }

 // 底部页脚
 g.fillStyle=sub;g.font='500 26px "Microsoft YaHei UI",sans-serif'
 g.fillText('化自在 · 生活纪念册',92,H-94)
 g.textAlign='right';g.fillText(new Date().toISOString().slice(0,10),W-92,H-94)
 g.textAlign='left'
}

function openDialog(trigger:HTMLElement|null){
 lastTrigger=trigger
 const out=el('preview-canvas')
 if(posterRaf!==null){cancelAnimationFrame(posterRaf);posterRaf=null}
 posterDirty=false
 renderPoster(out)
 const story=el('story');story.replaceChildren()
 el('dlg-status').textContent=''
 if(Y){
  const r=state.answers.map(x=>x.trim())
  const body=state.year+'，我用「'+r[0]+'」记住这一年。\n\n最想重温的瞬间，是「'+r[1]+'」。说到这一年给我力量的人，我写下了「'+r[2]+'」。\n\n我的第一次尝试是「'+r[3]+'」。回望最难熬的那一关，我记得「'+r[4]+'」。那些小小的快乐也值得留下，比如「'+r[5]+'」。\n\n我想谢谢自己，'+r[6]+'。\n\n留给明年的话\n'+r[7]
  story.textContent=body+'\n'
  story.append(btn('保存文字报告',()=>{file(state.year+'年度总结.txt',body);el('dlg-status').textContent='已请求保存文字报告。'}))
 }else if(B&&state.notes.length){
  story.textContent=state.notes.join('\n\n')+'\n'
  story.append(btn('保存家庭故事',()=>{file('家庭故事.txt',rank()+'\n'+state.items.join('、')+'\n\n'+state.notes.join('\n\n'));el('dlg-status').textContent='已请求保存家庭故事文本。'}))
 }
 const url=out.toDataURL('image/png')
 $('dialog img').src=url
 el('save').onclick=()=>{
  download(url,(Y?state.year+'-':'')+title+'.png')
  el('dlg-status').textContent='已请求保存 PNG；若未自动下载，请长按上方预览图保存。'
 }
 const d=$('dialog');d.showModal();d.scrollTop=0
}

const dlg=$('dialog')
dlg.addEventListener('click',(e:any)=>{if(e.target===dlg)dlg.close()})
dlg.addEventListener('close',()=>{if(lastTrigger&&lastTrigger.isConnected)lastTrigger.focus()})
el('make').onclick=()=>openDialog(el('make'))
const openPreviewCanvas=()=>{if(!el('make').disabled)openDialog(el('preview-canvas'));else notify('先勾选或填写内容，即可放大保存海报。')}
el('preview-canvas').onclick=openPreviewCanvas
el('preview-canvas').addEventListener('keydown',(e:KeyboardEvent)=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();openPreviewCanvas()}
})
el('back').onclick=()=>dlg.close()

mountStorageGuard()
draw()
sync(false)

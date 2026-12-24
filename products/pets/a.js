(() => {
 const groups = [
  ['运动场','奔跑、起跳、接飞盘，记录它最快的一刻。','corgi','PAW LEAGUE'],
  ['小饭堂','从准点开饭到一粒不剩，给小吃货颁奖。','orange','BISTRO'],
  ['陪伴组','把它靠过来的每一刻，收藏成一枚小心意。','love','WITH YOU'],
  ['探险队','跟着鼻尖和脚印，发现家门口的秘密。','gaze','OUTDOORS'],
  ['梦工坊','晒太阳、说梦话，今天也要睡个好觉。','curl','MOON CLUB'],
  ['剧场秀','纸箱是舞台，家里的小演员该谢幕了。','awake','SHOWTIME']
 ]
 const events = [
  ['听见开罐就冲刺','开罐短跑冠军','门一响，四只脚都踩上了起跑线。'],
  ['半夜在走廊飞奔','夜间拉力车手','凌晨两点，客厅弯道又刷新了圈速。'],
  ['接住空中飞盘','飞盘捕手','跃起、咬住、落地，观众全体起立！'],
  ['精准挑出碗里的菜','蔬菜鉴定师','一颗豌豆也没能逃过它的检查。'],
  ['准点守在饭碗旁','报时小队长','钟可以慢，晚饭可得准点。'],
  ['偷偷舔空酸奶盖','光盘行动家','最后一滴也有了好归宿。'],
  ['蹲在门口等我回家','最佳接站员','钥匙还没插进锁，欢迎仪式已经开场。'],
  ['睡觉时紧贴着我','贴贴暖炉','一团毛茸茸，把冬天挤到了床外。'],
  ['在我难过时伸出爪','安慰专家','它什么都没说，手心却暖了起来。'],
  ['找到沙发下的玩具','寻宝向导','失踪好几周的小球，终于从沙发底下重见天日。'],
  ['在窗边追踪飞鸟','观鸟哨兵','从早上八点到八点零三分，三只麻雀先后入境。'],
  ['检查每一个新纸箱','开箱侦探','没人知道包裹里装的什么，它先替全家闻过一遍。'],
  ['跟着阳光挪窝','追光睡神','午后，地板上的光斑带着一团绒毛绕了半个家。'],
  ['睡着了还在蹬腿','梦境飞行员','小爪子轻轻一划，梦里的云海又退后了几公里。'],
  ['把脸埋进被窝','棉花潜水员','被子里传来咕噜声，深度刚好到耳朵尖。'],
  ['一拍照就歪头','封面模特','快门一响，连背景里的玩具都成了配角。'],
  ['对着镜子打招呼','最佳分身奖','镜子里的搭档一句台词都没抢，动作却分毫不差。'],
  ['听到音乐就摇摆','节奏领舞','尾巴抢先打了四拍，客厅里的观众全都跟上了。']
 ]
 window.medalTitles = events.map(e => e[1])
 const storage = 'pet.medals.v1'
 const selectionKey='pet.medals.card.v1'
 const corruptKeys = new Map()
 function readStorageJson(key, isValid){
  let raw=null
  try{raw=localStorage.getItem(key)}catch{return {ok:false,unavailable:true,value:null}}
  if(raw===null||raw==='')return {ok:true,value:null}
  try{
   const parsed=JSON.parse(raw)
   if(!isValid(parsed))throw Error('invalid')
   return {ok:true,value:parsed}
  }catch{
   corruptKeys.set(key,raw)
   return {ok:false,corrupt:true,value:null}
  }
 }
 const earned = new Set()
 let team=0, current, confirming=false
 {
  const savedRes=readStorageJson(storage,Array.isArray)
  if(savedRes.ok&&Array.isArray(savedRes.value))savedRes.value.forEach(i=>{if(Number.isInteger(i)&&events[i])earned.add(i)})
 }
 let manual=null
 {
  const selRes=readStorageJson(selectionKey,v=>v===null||Array.isArray(v))
  if(selRes.ok&&earned.size&&Array.isArray(selRes.value))manual=[...new Set(selRes.value)].filter(i=>earned.has(i)).slice(0,3)
 }
 function formatCorruptDump(){
  const entries=[...corruptKeys.entries()]
  if(entries.length===1)return entries[0][1]
  return entries.map(([k,v])=>'['+k+']\n'+v).join('\n\n')
 }
 function mountStorageGuard(){
  if(!corruptKeys.size)return
  if(!document.body){document.addEventListener('DOMContentLoaded',mountStorageGuard,{once:true});return}
  if(!document.getElementById('pets-storage-guard-style')){
   const st=document.createElement('style')
   st.id='pets-storage-guard-style'
   st.textContent='#pets-storage-guard{box-sizing:border-box;width:100%;max-width:100%;margin:12px 0 16px;padding:14px 16px;border-radius:14px;border:1.5px solid #b43c24;background:#fff6f2;color:#3d1810;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 6px 20px rgba(180,60,36,.08)}#pets-storage-guard *{box-sizing:border-box}#pets-storage-guard h2{margin:0 0 6px;font:700 15.5px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#8f2511}#pets-storage-guard p{margin:0;font-size:13.5px;line-height:1.65;color:#4a2016;overflow-wrap:anywhere}#pets-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}#pets-storage-guard button{cursor:pointer;font:inherit;font-size:13px;min-height:38px;padding:6px 12px;border-radius:8px;border:1px solid rgba(180,60,36,.4);background:#fff;color:#6c1f10}#pets-storage-guard button:hover{background:#fdebe4}#pets-storage-guard .guard-danger{background:#b43c24;border-color:#b43c24;color:#fff}#pets-storage-guard .guard-danger:hover{background:#932e1a;border-color:#932e1a;color:#fff}#pets-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(180,60,36,.35);background:#fff}#pets-storage-guard .guard-confirm[hidden]{display:none}#pets-storage-guard details{margin-top:10px}#pets-storage-guard summary{cursor:pointer;font-size:13px;font-weight:600;color:#8f2511;min-height:34px;display:inline-flex;align-items:center}#pets-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(61,24,16,.06);font-size:12.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}'
   document.head.append(st)
  }
  const existing=document.getElementById('pets-storage-guard')
  if(existing)existing.remove()
  const keysList=[...corruptKeys.keys()].join('、')
  const dump=formatCorruptDump()
  const banner=document.createElement('div')
  banner.id='pets-storage-guard'
  banner.setAttribute('role','alert')
  banner.setAttribute('aria-live','assertive')
  banner.setAttribute('aria-label','本机数据异常提醒')
  const h=document.createElement('h2')
  h.textContent='本机保存的勋章数据似乎已损坏，已暂停自动保存'
  const p=document.createElement('p')
  p.textContent='为避免覆盖原始记录（键名：'+keysList+'），当前勋章改动暂不会自动写入对应本机存储。你可以先导出或查看原始数据，或在确认无需保留后重置损坏记录以恢复保存。'
  const actions=document.createElement('div')
  actions.className='guard-actions'
  const exportBtn=document.createElement('button')
  exportBtn.type='button';exportBtn.id='pets-storage-export-raw';exportBtn.textContent='导出原始数据'
  exportBtn.onclick=()=>{
   const url=URL.createObjectURL(new Blob([dump],{type:'text/plain;charset=utf-8'}))
   const a=document.createElement('a');a.href=url;a.download='毛孩子成就局-损坏原始数据-'+new Date().toISOString().slice(0,10)+'.txt';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  const resetTrigger=document.createElement('button')
  resetTrigger.type='button';resetTrigger.id='pets-storage-reset-trigger';resetTrigger.textContent='重置并恢复自动保存'
  actions.append(exportBtn,resetTrigger)
  const confirmBox=document.createElement('div')
  confirmBox.id='pets-storage-reset-confirm';confirmBox.className='guard-confirm';confirmBox.hidden=true
  const confirmText=document.createElement('p')
  confirmText.textContent='确认清除损坏的本机记录（'+keysList+'）并恢复自动保存吗？此操作无法撤销，建议先导出原始数据。'
  const confirmActions=document.createElement('div')
  confirmActions.className='guard-actions'
  const confirmBtn=document.createElement('button')
  confirmBtn.type='button';confirmBtn.id='pets-storage-reset-confirm-btn';confirmBtn.className='guard-danger';confirmBtn.textContent='确认重置'
  const cancelBtn=document.createElement('button')
  cancelBtn.type='button';cancelBtn.id='pets-storage-reset-cancel-btn';cancelBtn.textContent='取消'
  let pendingResetEntries=null
  resetTrigger.onclick=()=>{pendingResetEntries=new Map(corruptKeys);confirmBox.hidden=false;confirmBtn.focus()}
  cancelBtn.onclick=()=>{pendingResetEntries=null;confirmBox.hidden=true;resetTrigger.focus()}
  confirmBtn.onclick=()=>{
   const snapshot=pendingResetEntries||new Map(corruptKeys)
   pendingResetEntries=null
   let anyChanged=false,anyFailed=false,lastErr=null
   for(const [k,expectedRaw] of snapshot.entries()){
    let currentRaw=null
    try{currentRaw=localStorage.getItem(k)}catch(err){anyFailed=true;lastErr=err;continue}
    if(currentRaw!==expectedRaw){
     anyChanged=true
     const res=readStorageJson(k,k===storage?Array.isArray:v=>v===null||Array.isArray(v))
     if(res.ok)corruptKeys.delete(k)
     continue
    }
    try{localStorage.removeItem(k);corruptKeys.delete(k)}catch(err){anyFailed=true;lastErr=err}
   }
   if(anyFailed){
    mountSaveWarning(lastErr)
    mountStorageGuard()
   }else if(anyChanged){
    if(corruptKeys.size)mountStorageGuard()
    else banner.remove()
   }else{
    if(earned.size){
     const ok1=writeStorage(storage,[...earned])
     const ok2=writeStorage(selectionKey,manual)
     if(ok1&&ok2)clearSaveWarning()
    }
    banner.remove()
   }
   if(typeof render==='function')render()
  }
  confirmActions.append(confirmBtn,cancelBtn)
  confirmBox.append(confirmText,confirmActions)
  const details=document.createElement('details')
  details.id='pets-storage-raw-details'
  const summary=document.createElement('summary')
  summary.textContent='查看原始数据'
  const pre=document.createElement('pre')
  pre.id='pets-storage-raw-content'
  pre.textContent=dump
  details.append(summary,pre)
  banner.append(h,p,actions,confirmBox,details)
  const header=document.querySelector('main > header')
  if(header)header.after(banner)
  else document.body.prepend(banner)
 }
 function isQuotaError(err){
  if(!err)return false
  const name=String(err.name||'')
  const msg=String(err.message||'')
  return name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||err.code===22||err.code===1014||/quota/i.test(msg)
 }
 function isSecurityError(err){
  if(!err||isQuotaError(err))return false
  const name=String(err.name||'')
  const msg=String(err.message||'')
  return name==='SecurityError'||/security|storage|denied|disabled|access|insecure/i.test(msg)
 }
 function mountSaveWarning(err){
  if(!document.body){document.addEventListener('DOMContentLoaded',()=>mountSaveWarning(err),{once:true});return}
  if(!document.getElementById('pets-save-warning-style')){
   const st=document.createElement('style')
   st.id='pets-save-warning-style'
   st.textContent='.pets-save-warning{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;width:100%;max-width:100%;margin:10px 0 14px;padding:12px 16px;border-radius:12px;border:1.5px solid #b45309;background:#fffbeb;color:#451a03;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 4px 14px rgba(180,83,9,.08)}.pets-save-warning p{margin:0;flex:1 1 240px;font-size:13.5px;overflow-wrap:anywhere}.pets-save-warning button{cursor:pointer;font:inherit;font-size:13px;min-height:36px;padding:4px 12px;border-radius:8px;border:1px solid rgba(180,83,9,.45);background:#fff;color:#78350f}.pets-save-warning button:hover{background:#fef3c7}'
   document.head.append(st)
  }
  const quota=isQuotaError(err)
  const restricted=!quota&&isSecurityError(err)
  let box=document.getElementById('pets-a-storage-warning')
  if(!box){
   box=document.createElement('div')
   box.id='pets-a-storage-warning'
   box.className='pets-save-warning'
   box.setAttribute('role','status')
   box.setAttribute('aria-live','polite')
   const p=document.createElement('p')
   const close=document.createElement('button')
   close.type='button';close.textContent='知道了';close.onclick=()=>box.remove()
   box.append(p,close)
   const anchor=document.getElementById('pets-storage-guard')||document.querySelector('main > header')
   if(anchor)anchor.after(box)
   else document.body.prepend(box)
  }
  box.querySelector('p').textContent=restricted?'本地存储受限，刚才的勋章改动未能保存到本机（当前页面进度仍保留，可导出或制作卡片留存）。':'本地存储空间已满，刚才的勋章改动未能保存到本机（当前页面进度仍保留，请清理空间或导出卡片备份）。'
 }
 function clearSaveWarning(){
  const box=document.getElementById('pets-a-storage-warning')
  if(box)box.remove()
 }
 function writeStorage(key,value){
  if(corruptKeys.has(key))return true
  try{
   localStorage.setItem(key,JSON.stringify(value))
   return true
  }catch(err){
   mountSaveWarning(err)
   return false
  }
 }
 mountStorageGuard()
 window.cardMedals=()=>manual===null?[...earned].slice(-3):manual.slice()
 current=[...earned].pop()
 if(current!==undefined) team=Math.floor(current/3)
 const count=t=>[0,1,2].filter(j=>earned.has(3*t+j)).length
 window.petCatalog.a=()=>groups.map(([title,note,art],i)=>({id:String(i),title,note,art,progress:count(i)+'/3'}))
 const nextTeam=()=>groups.map((_,k)=>(team+k+1)%groups.length).find(t=>count(t)<3)
 const drawQuestion=previous=>{
  const candidates=events.map((_,i)=>i).filter(i=>!earned.has(i)&&i!==previous)
  return candidates[Math.floor(Math.random()*candidates.length)]
 }
 let question=drawQuestion()
 const refresh=selector=>{
  render()
  document.querySelector(selector)?.focus()
 }
 const redraw=selector=>{
  const ok1=writeStorage(storage,[...earned])
  const ok2=writeStorage(selectionKey,manual)
  if(ok1&&ok2)clearSaveWarning()
  refresh(selector)
 }
 const changeTeam=t=>{
  history.replaceState(history.state,'','#a/'+t)
  team=t
  confirming=false
 }
 window.medalDesk={
  tab(t){changeTeam(t);refresh('.a-tabs [aria-pressed=true]')},
  keys(e){
   const keys={ArrowRight:team+1,ArrowLeft:team-1,ArrowDown:team+3,ArrowUp:team-3,Home:0,End:groups.length-1}
   if(e.altKey||e.metaKey||e.ctrlKey||!Object.hasOwn(keys,e.key))return
   e.preventDefault()
   this.tab((keys[e.key]+groups.length)%groups.length)
  },
  shuffle(){
   question=drawQuestion(question)??question
   confirming=false
   refresh('.a-shuffle')
  },
  locate(){
   changeTeam(Math.floor(question/3))
   refresh('#a-badge-'+question)
  },
  award(){
   const i=question
   changeTeam(Math.floor(i/3))
   this.mark(i)
  },
  mark(i){
   confirming=false
   if(earned.has(i)){
    earned.delete(i)
    if(manual!==null)manual=earned.size?manual.filter(id=>id!==i):null
   }
   else earned.add(i)
   current=[...earned].pop()
   if(question===undefined||earned.has(question))question=drawQuestion()
   redraw(earned.size===events.length?'.a-finale button:enabled':'#a-badge-'+i)
  },
  pin(i){
   if(!earned.has(i))return
   if(manual===null)manual=[]
   if(manual.includes(i))manual=manual.filter(id=>id!==i)
   else if(manual.length<3)manual.push(i)
   confirming=false
   redraw('#a-pin-'+i)
  },
  mode(auto){
   manual=auto?null:[]
   confirming=false
   redraw(auto?'.a-auto':'.a-shelf button')
  },
  reset(yes){
   if(yes){earned.clear();manual=null;current=undefined;question=drawQuestion();confirming=false;redraw('.a-award')}
   else{confirming=!confirming;refresh(confirming?'.a-cancel':'.a-clear')}
  }
 }
 const icon = [
  'M14 1L3 14h7l-1 9 12-14h-8z',
  'M9 3a10 10 0 1 0 12 12A9 9 0 0 1 9 3z',
  'M12 1l3 7 8 1-6 6 1 8-6-4-7 4 2-8-6-6 8-1z',
  'M1 20C3 4 11 6 22 1c0 15-5 23-18 21l12-13z',
  'M3 6a11 11 0 1 0 18 0L12 15V4z',
  'M1 10h22c-1 7-4 11-11 11S2 17 1 10M9 7l2-6h3l-2 6z',
  'M1 12L12 1l11 11h-3v10h-6v-7h-4v7H4V12z',
  'M12 22C-12 4 8-2 12 8 17-2 36 4 12 22z',
  'M12 0l4 8 8 4-8 4-4 8-4-8-8-4 8-4z',
  'M1 8h22v4H1zM3 13h7v3h4v-3h7v8H3zM4 6l3-4h10l3 4z',
  'M2 5l9 6 6-8 6 6h-5q-3 13-16 11l5-6z',
  'M2 5l10-4 10 4-10 5zM2 7l9 5v11l-9-5zM22 7l-9 5v11l9-5z',
  'M12 1l3 4h5v5l4 3-5 3v5h-5l-3 3-3-4H3v-5l-3-3 4-3V4h5z',
  'M1 11L23 2l-7 21-5-8 6-8-9 7z',
  'M6 20a5 5 0 1 1 0-10 7 7 0 0 1 14-1 6 6 0 0 1-1 11z',
  'M2 6h5l2-3h6l2 3h5v14H2zM12 8a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
  'M11 2L1 6v12l10 4zM13 2l10 4v12l-10 4z',
  'M8 3l13-2v16a4 4 0 1 1-3-4V7L10 9v10a4 4 0 1 1-3-4z'
 ]
 function badge(i){
  const done=earned.has(i)
  return `<button class="a-medal" id="a-badge-${i}" aria-pressed="${done}" onclick="medalDesk.mark(${i})">
    <span class="a-coin"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${icon[i]}"/></svg></span>
    <span><b>${done?events[i][1]:events[i][0]}</b><small>${done?'已颁发 · 点击撤回':'第 '+String(i+1).padStart(2,'0')+' 号勋章'}</small></span><strong>${done?'✓':'＋'}</strong>
  </button>`
 }
 function challenge(){
  if(question===undefined)return `<div class="a-challenge a-finale">
    <b id="a-question">★　六组全满 · 18 枚珍藏</b>
    <span>点选最喜欢的三枚，做一张冠军卡。</span>
    <button aria-describedby="a-question" onclick="makePrint(0)" ${cardMedals().length?'':'disabled'}>制作冠军卡</button>
    <button onclick="document.querySelector('.a-shelf button:enabled').focus()">挑选称号 ↓</button>
   </div>`
  const target=Math.floor(question/3)
  return `<div class="a-challenge">
    <small>${earned.size===events.length-1?'最后一题':'随机日常挑战'}</small>
    <b id="a-question">它会${events[question][0]}吗？</b>
    <button class="a-award" aria-describedby="a-question" onclick="medalDesk.award()">会，颁奖！</button>
    ${earned.size<events.length-1?'<button class="a-shuffle" aria-describedby="a-question" onclick="medalDesk.shuffle()">换一题</button>':''}
    <button class="a-locate" aria-describedby="a-question" onclick="medalDesk.locate()">去${groups[target][0]} →</button>
   </div>`
 }
 function shelf(){
  const picked=cardMedals(), auto=manual===null
  const message=auto?'自动展示最近获得的三枚。点任意称号，从这一枚开始自选。':
   picked.length===3?'已选满三枚。先点已选称号移除，再选新称号。':
   picked.length?'按点选顺序排列，再点一次可移除。':'请先选一枚称号，或切回自动模式。'
  return `<div class="a-picker">
   <div class="a-mode"><b>卡面称号　${picked.length} / 3</b>
    <button class="a-auto" aria-pressed="${auto}" onclick="medalDesk.mode(true)">自动最近</button>
    <button class="a-custom" aria-pressed="${!auto}" onclick="medalDesk.mode(false)" ${auto?'':'disabled'}>自选</button>
   </div>
   <ol class="a-slots" aria-label="卡面展示顺序">${[0,1,2].map(j=>`<li><i>${j+1}</i>${events[picked[j]]?.[1]||'空位'}</li>`).join('')}</ol>
   <small id="a-pick-help" role="status">${message}</small>
   <div class="a-shelf" role="group" aria-label="已获称号" aria-describedby="a-pick-help">${[...earned].map(i=>{
    const index=picked.indexOf(i), locked=!auto&&picked.length===3&&index<0
    return `<button id="a-pin-${i}" aria-pressed="${index>=0}" ${locked?'disabled':''} onclick="medalDesk.pin(${i})">${index>=0?index+1+' · ':''}${events[i][1]}</button>`
   }).join('')}</div>
  </div>`
 }
 window.petViews.a=()=>{
  const match=location.hash.match(/^#a\/([0-5])$/)
  if(match&&team!==+match[1]){team=+match[1];confirming=false}
  const [title,note,art,mark]=groups[team]
  const n=earned.size
  const rank=['新秀报到','闪耀新星','全明星','传奇选手','金牌领队','王牌队长','名人堂'][Math.floor(n/3)]
  const next=nextTeam()
  const card=poster(0).replace('media/corgi.png','media/'+art+'.png').replace('柯基芝士',title+'吉祥物')
   .replace(/<strong>.*?<\/strong>/,'<strong>'+('★'.repeat(count(team))||'0'+(team+1))+'</strong>')
   .replace(/scene\d/,'scene'+count(team)).replace(/<em>.*?<\/em>/,'<em>'+mark+'</em>')
  return `<div class="stage a-arena a-team-${team}">
   <div class="a-athlete">${card}<div class="a-score"><span>${title}　/　${rank}</span><b>${String(n).padStart(2,'0')} <small>/ 18</small></b></div>
    <div class="a-dots" aria-hidden="true">${events.map((_,i)=>`<i class="${earned.has(i)?'lit':''}"></i>`).join('')}</div>
   </div>
   <div class="a-board">
    <small class="a-league">★　${mark}　 /　 VOL. 0${team+1}</small>
    <h1>毛孩子成就局</h1>
    <p role="status">${n===events.length?'十八枚集齐，欢迎登上全明星名人堂！':Math.floor(current/3)===team?events[current][2]:note}</p>
    ${challenge()}
    <div class="a-tabs" role="group" aria-label="选择勋章组，可使用方向键" onkeydown="medalDesk.keys(event)">${groups.map(([g],t)=>`<button aria-pressed="${team===t}" tabindex="${team===t?0:-1}" onclick="medalDesk.tab(${t})">${g} <small>${count(t)}/3</small></button>`).join('')}</div>
    <div class="a-list">${[0,1,2].map(j=>badge(team*3+j)).join('')}</div>
    ${count(team)===3&&next!==undefined?`<button class="a-next" onclick="medalDesk.tab(${next})">本组集齐！去${groups[next][0]} →</button>`:''}
    ${n?shelf():''}
    <div class="gifts">${n?`<button class="on" onclick="makePrint(0)" ${cardMedals().length?'':'disabled'}>制作荣誉卡</button>`:''}<button class="offer" onclick="offer(0)">预览　${offers[0][0]}　↗</button>
    ${n?confirming?'<button onclick="medalDesk.reset(true)">确认清空</button><button class="a-cancel" onclick="medalDesk.reset(false)">取消</button>':'<button class="a-clear" onclick="medalDesk.reset(false)">重新颁奖</button>':''}</div>
   </div>
  </div>`
 }
})()

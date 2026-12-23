// 三个生活片段，两种口吻。第二个片段从第一幕接着讲。
;(() => {
 const arrival = [
  ['守在玄关，绕着我走','你一进门，我就蹭掉你裤脚上的风。','鞋带检查完毕，今天也准你回家！'],
  ['在沙发上，耳朵动了动','我认得你上楼的脚步，耳朵比我先打了招呼。','别看我没起身，两只耳朵都去接你了。'],
  ['先跑到饭碗边等我','厨房里响起你的声音，家里就暖起来了。','今晚的菜单，我想和你一起研究。']
 ]
 const together = [
  ['换好鞋，它往哪儿去？',[
   ['一路跟到房间','你走几步，我就跟几步，不急。','从玄关到卧室，护送任务完成。'],
   ['躺在脚边，露出肚皮','最柔软的地方，我只肯让你看。','地毯上那块小肚皮，今天限摸三秒。'],
   ['叼着玩具回来','我把最喜欢的那只小鱼留给你了。','小鱼已就位，陪玩的人请出列。']
  ]],
  ['你在沙发上坐下以后呢？',[
   ['它挪过来，枕住我的手','枕着你的手，我听见了安心的声音。','借你的手当枕头，租金是一声呼噜。'],
   ['它给我腾出一点地方','沙发有一半，永远替你留着。','沙发分你一半，靠垫还得归我。'],
   ['它跳上窗台看晚霞','那片橘色的云，我们一起看了好久。','窗外那块大橘子，又被天吃掉了。']
  ]],
  ['等你把晚饭放好，它会怎么做？',[
   ['先抬头看看我','我想等你也坐下，才算一起吃饭。','先看你一眼，确认主厨也准时吃饭。'],
   ['吃两口，又蹭蹭我的脚','每一次蹭你的脚，都是一声谢谢。','给主厨的五星好评，已经蹭在袜子上了。'],
   ['埋头吃得呼噜响','你在身边，我连吃饭都能哼起歌。','今晚只顾埋头干饭，忘了给你留一粒。']
  ]]
 ]
 const night = [
  ['钻进被窝挤着睡','夜里冷的话，我再往你身边靠一点。','暖被窝的活归我，你只管睡。'],
  ['在床尾团成一圈','床尾的月光，今晚也请留给我。','床尾那块月亮，已经被我预订啦。'],
  ['睡在门外的小窝里','隔着半扇门，我也听得见你的晚安。','我去门外值夜班，顺便打个盹。']
 ]
 const birthday=[
  [
   ['用鼻尖碰醒我','你还没睁眼，我就把第一句祝福放在你鼻尖。','今天的闹钟是我，按一下会响两声。'],
   ['抢占最好的阳光','我替你存了一上午的太阳。','生日专座已晒热，请寿星入座！'],
   ['趴在礼物盒旁','我在礼物边等了很久，想先看见你笑。','礼物归你，包装盒记得留给我。']
  ],[
   ['等我吹完蜡烛','烛光熄灭那一秒，我也许了一个愿。','许愿时我闭上眼，假装没偷听。'],
   ['跟着我一起唱','我唱得很轻，只有你听得见。','跑调的那一句，算是我加的和声。'],
   ['守在合照的边缘','你把我抱进镜头，我才知道这也是我的节日。','合照里那条模糊的尾巴，证明我到过。']
  ],[
   ['多些无事可做的午后','愿你新一岁，有好多午后可以慢慢过。','明年多休几天假，陪我练习睡懒觉。'],
   ['一起去更多地方','愿你去想去的地方，回来讲故事给我听。','想去远方的话，行李箱请给我留一格。'],
   ['每天都能安稳入睡','愿你每晚睡得安心，我就在你身边。','今后每晚的哄睡工作，继续由我承包。']
  ]
 ]
 const reunion=[
  [
   ['贴在门后听动静','我听过许多次电梯响，今天这次最像你。','今天的第八趟电梯，终于把你送对了楼层。'],
   ['守着我留下的衣服','你不在的日子，我把你的旧衬衫睡得很暖。','衣服替你值完班，终于能去洗衣机报到了。'],
   ['坐在窗前看人来人往','我坐在窗边，把你的影子从人群里认了出来。','窗边侦察结束，目标已进入楼道。']
  ],[
   ['快步跑到我面前','门一开，那些等过的日子就只剩几步路。','这段冲刺打破了我自己的客厅纪录。'],
   ['绕着行李箱闻一圈','行李上有陌生的风，你的手心还是熟悉的。','箱子检查完毕，外面的味道有点多。'],
   ['站在远处慢慢眨眼','我慢慢眨了两次眼，一次说想你，一次说欢迎回来。','我忍住没跑，耳朵却先泄露了消息。']
  ],[
   ['关掉手机陪它坐一会儿','再坐一会儿吧，让我把今天记久一点。','手机也请休假，接下来是我的专属时间。'],
   ['陪它玩最喜欢的游戏','熟悉的游戏一开始，家就回到从前的样子。','玩具都排好了队，今天得加赛三场。'],
   ['一起靠着睡着','今晚我终于可以听着你的呼吸睡觉了。','今晚你负责打呼，我负责挤枕头。']
  ]
 ]
 const golden=[
  [
   ['陪着读晨报','你翻一页报纸，我就在膝头换个姿势。','今早我替你压住报纸，头条归你，副刊归我。'],
   ['在阳台一起浇花','你念着花名，我记住了你笑起来的样子。','你浇花，我数叶子，新芽比昨天多了两片！'],
   ['一起听老歌','你哼起年轻时的歌，我把呼噜声放得很轻。','你一开嗓，我这把老嗓子也得跟着唱。']
  ],[
   ['给它梳顺耳后的毛','你替我梳毛时，银发也落到我耳边。','你给我梳好耳朵，我替你理理那绺银发。'],
   ['给它讲小时候的事','你说起小时候爬过的树，眼睛亮得像个孩子。','爬树这件事，你小时候竟然比我还在行！'],
   ['一人一猫各睡半张躺椅','躺椅轻轻摇着，你的手还搭在我背上。','躺椅一人一半，谁先打呼谁就认输。']
  ],[
   ['再拍一张同款合影','等明年合影，我们再比比谁的白胡子多。','明年合照说好了，我坐正，你不许眨眼。'],
   ['春天一起等花开','明年第一朵花开时，我们还坐在这儿看。','明春看花的头等座，我用爪印订好啦。'],
   ['每天多晒十分钟太阳','往后每天，我们都留一小会儿，一起晒太阳。','明天起，晒太阳这门课，咱俩都不许迟到。']
  ]
 ]
 const papers=[
  {title:'日常小情书',art:'orange',tag:'橘子邮局',note:'选出最像它的三个瞬间，收一封大橘的信。',stops:['归家','相伴','晚安'],greeting:['亲爱的你，','报告，亲爱的室友！'],titles:['一路同行','沙发同桌','晚饭搭子'],questions:first=>['开门那一刻，它在哪里？',together[first][0],'关了灯，它睡在哪里？'],lines:first=>[arrival,together[first][1],night]},
  {title:'生日快乐呀',art:'paw',tag:'一年一封',note:'过生日的这天，它会替你许下什么愿望？',stops:['清晨','庆祝','许愿'],greeting:['生日快乐，我最牵挂的人。','寿星请注意！'],titles:['鼻尖上的祝福','一小盒阳光','礼物旁的我'],questions:()=>['生日的早晨，它会怎样叫你？','到了吹蜡烛的时候，它会做什么？','这一年，你最希望什么成真？'],lines:()=>birthday},
  {title:'好久不见',art:'love',tag:'归途电报',note:'把一次久别重逢，写成一封抵达家门的信。',stops:['等候','见面','团圆'],greeting:['你终于回来了。','欢迎回到本星球！'],titles:['等一声门响','有你气味的家','从窗口到怀里'],questions:()=>['你出门的这些天，它最常在哪里？','门打开的那一刻，它怎么迎接你？','放下行李，你最想做什么？'],lines:()=>reunion},
  {title:'慢慢变老',art:'orange',tag:'暖阳家书',note:'替大橘写给家里的长辈，记下老搭档的好日子。',stops:['晨光','午后','约定'],greeting:['亲爱的老朋友，','老搭档，听我说！'],titles:['膝上的晨报','阳台有新芽','我们的老唱片'],questions:()=>['家里的长辈和它，早上爱做什么？','午后闲下来，最常见的是哪一幕？','这对老搭档，想约好哪件小事？'],lines:()=>golden}
 ]
 const storageKey=i=>'petLetterV6.'+i
 const hints=['明天也要一起晒太阳。','新的一岁，记得多给自己放假。','回到你身边，我就到家了。','明年春天，还去看那棵树吧。']
 const limitNote=value=>typeof value==='string'?Array.from(value.replace(/[\r\n]/g,'')).slice(0,20).join(''):''
 const attribute=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const corruptKeys=new Map()
 let storageRestricted=false
 let quotaExceeded=false
 let writable=true
 function isQuotaError(err){
  if(!err)return false
  const name=String(err.name||'')
  const msg=String(err.message||'')
  return name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||err.code===22||err.code===1014||/quota/i.test(msg)
 }
 function isSecurityError(err){
  if(!err)return false
  const name=String(err.name||'')
  const msg=String(err.message||'')
  return name==='SecurityError'||err.code===18||(!isQuotaError(err)&&/security|storage|denied|disabled|access/i.test(msg))
 }
 function getStorage(){
  try{return localStorage}catch{storageRestricted=true;writable=false;return null}
 }
 function buildExportText(key,raw){
  return [
   '《毛孩子来信》损坏存档原始数据备份',
   '导出时间: '+new Date().toISOString(),
   '存储键名: '+key,
   '----------------------------------------',
   String(raw??''),
   ''
  ].join('\n')
 }
 function mountBStorageGuard(){
  if(typeof document==='undefined')return
  const existing=document.getElementById('pets-b-storage-guard')
  if(!corruptKeys.size&&!storageRestricted&&!quotaExceeded){
   if(existing)existing.remove()
   return
  }
  if(!document.body){
   document.addEventListener('DOMContentLoaded',mountBStorageGuard,{once:true})
   return
  }
  if(!document.getElementById('pets-b-storage-guard-style')){
   const st=document.createElement('style')
   st.id='pets-b-storage-guard-style'
   st.textContent='#pets-b-storage-guard{box-sizing:border-box;width:100%;max-width:100%;margin:12px 0 16px;padding:14px 16px;border-radius:14px;border:1.5px solid #b43c24;background:#fff6f2;color:#3d1810;font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 6px 20px rgba(180,60,36,.08)}#pets-b-storage-guard *{box-sizing:border-box}#pets-b-storage-guard .guard-block+.guard-block{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(180,60,36,.28)}#pets-b-storage-guard h2{margin:0 0 6px;font:700 15.5px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;color:#8f2511}#pets-b-storage-guard p{margin:0;font-size:13.5px;line-height:1.65;color:#4a2016;overflow-wrap:anywhere}#pets-b-storage-guard .guard-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}#pets-b-storage-guard button{cursor:pointer;font:inherit;font-size:13px;min-height:38px;padding:6px 12px;border-radius:8px;border:1px solid rgba(180,60,36,.4);background:#fff;color:#6c1f10}#pets-b-storage-guard button:hover{background:#fdebe4}#pets-b-storage-guard .guard-danger{background:#b43c24;border-color:#b43c24;color:#fff}#pets-b-storage-guard .guard-danger:hover{background:#932e1a;border-color:#932e1a;color:#fff}#pets-b-storage-guard .guard-confirm{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(180,60,36,.35);background:#fff}#pets-b-storage-guard .guard-confirm[hidden]{display:none}#pets-b-storage-guard details{margin-top:10px}#pets-b-storage-guard summary{cursor:pointer;font-size:13px;font-weight:600;color:#8f2511;min-height:34px;display:inline-flex;align-items:center}#pets-b-storage-guard pre{margin:8px 0 0;padding:10px 12px;border-radius:8px;background:rgba(61,24,16,.06);font-size:12.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}'
   document.head.append(st)
  }
  if(existing)existing.remove()
  const banner=document.createElement('div')
  banner.id='pets-b-storage-guard'
  banner.setAttribute('role','alert')
  banner.setAttribute('aria-live','assertive')
  banner.setAttribute('aria-label','信笺本机数据提醒')
  if(storageRestricted){
   const block=document.createElement('div')
   block.className='guard-block'
   block.setAttribute('role','status')
   block.setAttribute('aria-live','polite')
   const h=document.createElement('h2')
   h.textContent='本地存储受限，信笺仅本次会话有效'
   const p=document.createElement('p')
   p.textContent='当前浏览器禁用了本地存储（隐私模式或存储权限受限），信笺记录仅在本次会话中生效，刷新后不会保留。'
   block.append(h,p)
   banner.append(block)
  }
  let idx=0
  for(const [corruptKey,rawVal] of corruptKeys.entries()){
   const suffix=idx===0?'':'-'+idx
   idx++
   const block=document.createElement('div')
   block.className='guard-block'
   block.dataset.corruptKey=corruptKey
   const h=document.createElement('h2')
   h.textContent='本机保存的信笺草稿似乎已损坏，已暂停该键自动保存'
   const p=document.createElement('p')
   p.textContent='为避免覆盖原始记录（键名：'+corruptKey+'），此封信的改动暂不会自动写入对应本机存储，其余健康信笺不受影响。你可以先导出或查看原始数据，再决定是否仅重置此键以恢复保存。'
   const actions=document.createElement('div')
   actions.className='guard-actions'
   const exportBtn=document.createElement('button')
   exportBtn.type='button';exportBtn.id='pets-b-storage-export-raw'+suffix;exportBtn.textContent='导出原始数据'
   exportBtn.onclick=()=>{
    const dump=buildExportText(corruptKey,rawVal)
    const url=URL.createObjectURL(new Blob([dump],{type:'text/plain;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='毛孩子来信-'+corruptKey+'-损坏原始数据-'+new Date().toISOString().slice(0,10)+'.txt';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
   }
   const resetTrigger=document.createElement('button')
   resetTrigger.type='button';resetTrigger.id='pets-b-storage-reset-trigger'+suffix;resetTrigger.textContent='重置此键并恢复保存'
   actions.append(exportBtn,resetTrigger)
   const confirmBox=document.createElement('div')
   confirmBox.id='pets-b-storage-reset-confirm'+suffix;confirmBox.className='guard-confirm';confirmBox.hidden=true
   const confirmText=document.createElement('p')
   confirmText.textContent='确认仅清除损坏的本机记录（'+corruptKey+'）并恢复自动保存吗？此操作无法撤销，其他信笺与存档不受影响，建议先导出原始数据。'
   const confirmActions=document.createElement('div')
   confirmActions.className='guard-actions'
   const confirmBtn=document.createElement('button')
   confirmBtn.type='button';confirmBtn.id='pets-b-storage-reset-confirm-btn'+suffix;confirmBtn.className='guard-danger';confirmBtn.textContent='确认重置'
   const cancelBtn=document.createElement('button')
   cancelBtn.type='button';cancelBtn.id='pets-b-storage-reset-cancel-btn'+suffix;cancelBtn.textContent='取消'
   resetTrigger.onclick=()=>{confirmBox.hidden=false;confirmBtn.focus()}
   cancelBtn.onclick=()=>{confirmBox.hidden=true;resetTrigger.focus()}
   confirmBtn.onclick=()=>{
    corruptKeys.delete(corruptKey)
    const st=getStorage()
    if(st){try{st.removeItem(corruptKey)}catch{}}
    mountBStorageGuard()
    if(typeof render==='function')render()
   }
   confirmActions.append(confirmBtn,cancelBtn)
   confirmBox.append(confirmText,confirmActions)
   const details=document.createElement('details')
   details.id='pets-b-storage-raw-details'+suffix
   const summary=document.createElement('summary')
   summary.textContent='查看原始数据（'+corruptKey+'）'
   const pre=document.createElement('pre')
   pre.id='pets-b-storage-raw-content'+suffix
   pre.textContent=rawVal
   details.append(summary,pre)
   block.append(h,p,actions,confirmBox,details)
   banner.append(block)
  }
  if(quotaExceeded){
   const block=document.createElement('div')
   block.className='guard-block'
   block.setAttribute('role','status')
   block.setAttribute('aria-live','polite')
   const h=document.createElement('h2')
   h.textContent='本地存储空间已满'
   const p=document.createElement('p')
   p.textContent='浏览器本地存储空间已满，本次信笺更改未能保存（已有记录未受影响）。建议导出备份并清理旧记录后重试。'
   block.append(h,p)
   banner.append(block)
  }
  const anchor=document.getElementById('pets-c-storage-guard')||document.getElementById('pets-storage-guard')||document.querySelector('main > header')
  if(anchor)anchor.after(banner)
  else document.body.prepend(banner)
 }
 const drafts=papers.map((_,i)=>{
  const key=storageKey(i)
  const st=getStorage()
  if(!st)return {answers:[],playful:false,note:''}
  let raw=null
  try{raw=st.getItem(key)}catch{storageRestricted=true;writable=false;return {answers:[],playful:false,note:''}}
  if(raw===null||raw==='')return {answers:[],playful:false,note:''}
  try{
   const data=JSON.parse(raw)
   if(data&&typeof data==='object'&&!Array.isArray(data)&&Array.isArray(data.answers)&&data.answers.length<=3&&data.answers.every(v=>[0,1,2].includes(v))){
    return {answers:data.answers,playful:data.playful===true,note:limitNote(data.note)}
   }
   throw Error('invalid')
  }catch{
   corruptKeys.set(key,String(raw))
   return {answers:[],playful:false,note:''}
  }
 })
 mountBStorageGuard()
 window.__petsBStorageGuard={
  isBlocked:key=>corruptKeys.has(key),
  getCorruptKeys:()=>[...corruptKeys.keys()],
  isRestricted:()=>storageRestricted,
  isQuotaExceeded:()=>quotaExceeded,
  mountGuard:mountBStorageGuard
 }
 let selected=0,playful=false
 const lines=()=>papers[selected].lines(answers[0]??0)
 window.petCatalog.b=()=>papers.map(({title,note,art},i)=>({id:String(i),title,note,art,progress:drafts[i].answers.length+'/3'}))
 window.letterText=()=>papers[selected].greeting[+playful]+
  answers.map((choice,i)=>lines()[i][choice][playful?2:1]).join('')
 function update(){
  render()
  document.querySelector('.mail h2')?.focus({preventScroll:true})
 }
 window.mailPostscript=()=>drafts[selected].note
 function persist(){
  const key=storageKey(selected)
  const draft=drafts[selected]
  draft.playful=playful
  if(corruptKeys.has(key)){
   mountBStorageGuard()
   return false
  }
  const st=getStorage()
  if(!st){
   storageRestricted=true
   writable=false
   mountBStorageGuard()
   return false
  }
  try{
   if(!answers.length&&!draft.note)st.removeItem(key)
   else st.setItem(key,JSON.stringify(draft))
   writable=true
   if(quotaExceeded){
    quotaExceeded=false
    mountBStorageGuard()
   }
   return true
  }catch(err){
   if(isSecurityError(err)){
    storageRestricted=true
    writable=false
   }else{
    quotaExceeded=true
   }
   mountBStorageGuard()
   return false
  }
 }
 const storageMessage=()=>{
  if(corruptKeys.has(storageKey(selected)))return '当前信笺本机存档异常，已暂停自动保存，请先在上方查看或重置。'
  if(storageRestricted||!writable)return '当前浏览器无法存储，刷新后进度可能丢失。'
  if(quotaExceeded)return '本地存储空间已满，本次更改未能保存。'
  return answers.length||window.mailPostscript()?'此信已在本机保存，可随时续写。':'每封信的选择都会单独保存在本机。'
 }
 window.saveMailNote=field=>{
  const note=limitNote(field.value)
  if(field.value!==note)field.value=note
  drafts[selected].note=note
  field.parentElement.querySelector('output').textContent=Array.from(note).length+'/20'
  persist()
  document.querySelector('.mail-status').textContent=storageMessage()
 }
 window.mailStep=(choice)=>{
  if(choice==='tone')playful=!playful
  else if(choice==='back')answers.pop()
  else if(choice==='reset'){answers.length=0;playful=false;drafts[selected].note=''}
  else if(answers.length<3)answers.push(choice)
  persist()
  update()
 }
 window.petViews.b=()=>{
  selected=Number(location.hash.match(/^#b\/([0123])$/)?.[1]??0)
  const paper=papers[selected]
  answers=drafts[selected].answers
  playful=drafts[selected].playful
  const n=answers.length,done=n===3
  const title=done?paper.titles[answers[0]]:paper.questions(answers[0]??0)[n]
  const phase=paper.stops[n]||'来信'
  const stops=paper.stops.map((label,i)=>`<span class="${i<n?'past':i===n?'now':''}">${i<n?'✓':'0'+(i+1)} ${label}</span>`).join('')
  const tabs=window.petCatalog.b().map(({title,id,progress})=>`<a href="#b/${id}" ${selected===+id?'aria-current="page"':''}>${title}<small>${progress}</small></a>`).join('')
  const note=window.mailPostscript()
  const body=done?`
    <div class="letter"><p>${window.letterText()}</p><p>—— 大橘</p></div>
    <div class="mail-note"><label for="mail-note-text">附言 · 选填</label><output for="mail-note-text">${Array.from(note).length}/20</output>
      <input id="mail-note-text" type="text" autocomplete="off" placeholder="${hints[selected]}" value="${attribute(note)}" oninput="if(!event.isComposing)saveMailNote(this)" oncompositionend="saveMailNote(this)">
    </div>
    <div class="gifts">${btn('收藏这封信','makePrint(1)',true)}${btn(playful?'换成温柔口吻':'换成俏皮口吻',"mailStep('tone')")}</div>
    <button class="offer" onclick="offer(1)">预览　${offers[1][0]}　↗</button>
   `:`
    <div class="actions">${lines()[n].map(([label],i)=>btn(label,'mailStep('+i+')')).join('')}</div>
   `
  const cover=poster(1).replace('media/love.png','media/'+paper.art+'.png').replace('from Orange',['from Orange','Happy Birthday','Home again','Old friends'][selected])
  return `<div class="mail-tabs" role="group" aria-label="切换信笺">${tabs}</div><div class="stage mail paper${selected}">
    <div class="mail-head"><small>${paper.tag}　 /　 ${done?'已送达':'第 0'+(n+1)+' 站'}</small>
     <h1>${selected?paper.title:'它有多爱你'}</h1><p>${done?'用你选的三个片段，写一封想象中的来信。':paper.note}</p></div>
    <aside>${cover}<div class="postmark" aria-hidden="true">大橘邮戳<b>✦ ${phase} ✦</b>私 人 信 件</div></aside>
    <div class="mail-body"><div class="stops">${stops}</div>
     <h2 tabindex="-1">${title}</h2>${body}
     <div class="mail-edit">${n?btn('← 上一幕',"mailStep('back')"):''}${n||note?btn('清空此信',"mailStep('reset')"):''}</div>
     <small class="mail-status" role="status" aria-live="polite">${storageMessage()}</small>
    </div></div>`
 }
})()

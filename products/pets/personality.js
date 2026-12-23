;(()=>{
 const axes=['休息距离','遇到新物','活动方式','互动开场']
 const labels=[['同屋','贴身'],['先看','先探'],['定点','跑动'],['响应','发起']]
 let species='cat',nickname='',started=false,history=[],result,model,art=null,source=null,seq=0,exportBusy=false,currentFilename=''
 const el=id=>document.getElementById('pq-'+id)
 const themeName=id=>petThemes.find(t=>t.id===id)?.name||'日常'
 const neutral={name:'日常场景卡',role:'日常观察手记',theme:'',place:'',scene:'',line:'今天的我，也有不同的一面。'}
 const getRole=()=>result.compatible.length===1?result.compatible[0]:neutral
 function promptParts(){
  const preset=petScenes[species][result.code]
  const [place,object,motion,mark]=model.details
  const position=motion||place||object?(preset?.position.split('，')[0]||'正中'):(preset?.position||'画面正中')
  const action=motion||((place||object)?'自然放松，面向镜头':preset?.action||'自然休息')
  const prop=[place,object||(!place?preset?.prop:''),mark,model.fur==='自然毛色'?'':model.fur].filter(Boolean).join('，')
  const scene=[position,action,prop].filter(Boolean).join('。')+'。'
  const prompt=preset?preset.prompt.replace(preset.scene,()=>scene):
   '横版3:2手绘水彩插画，单只'+(species==='cat'?'猫咪':'狗狗')+'的日常一刻。'+scene+'四足体态自然，全身留足边距，背景简洁，无其他角色、文字、水印或边框。'
  return {position,action,prop,prompt}
 }
 let sample='', reference=null, pending=0, editAvailable=false
 const trials=new Map(),previous=new Map()
 let lastResult
 function rememberTrial(){
  if(sample&&model)trials.set(species+sample,{model,art,reference})
 }
 function visit(code,kind=species){
  rememberTrial()
  seq++;pending++
  sample=code;species=kind;started=true
  const draft=trials.get(species+sample)
  model=draft?.model||null;art=draft?.art||null;reference=draft?.reference||null
  if(model)model.name=nickname||'毛孩子'
  render()
  document.querySelector('.rolePager').scrollIntoView({block:'start'})
 }
 function pager(){
  if(!sample)return ''
  return `<div class="rolePager"><button id="pq-prev" aria-label="上一个身份">←</button>
   <select id="pq-roles" aria-label="切换试阅身份">${petQuiz.roles.map((r,i)=>`<option value="${r.code}" ${sample===r.code?'selected':''}>${i+1} / 16　${r.role}</option>`).join('')}</select>
   <button id="pq-next" aria-label="下一个身份">→</button><button id="pq-switch">换成${species==='cat'?'狗狗':'猫咪'}</button></div>
   <small>试阅草稿按物种和身份分开，刷新后清除。<button id="pq-forget">清除试阅草稿</button></small>`
 }
 function startPage(){
  return `<h1>它在异时空，是什么身份？</h1><p>回想最近一个月，选出它平时的样子。先答 12 题，遇到拿不准的维度再补问，最多 20 题。仅作趣味创作。</p>
  <div class="pets">${['cat','dog'].map((s,i)=>`<button data-species="${s}" aria-pressed="${s===species}"><img alt="">${i?'狗狗':'猫咪'}</button>`).join('')}</div>
  <div class="startRow"><label>昵称 · 可选<input id="pq-name" type="text" maxlength="8" placeholder="它的小名"></label><button class="primary" id="pq-start">开始测评 →</button></div>
   <details class="look"><summary>先看 16 个身份与提示词</summary><p>选好猫或狗，再挑一个身份。可以在同一身份下切换猫狗，对照站位和动作。试阅不计入测评。</p><div class="roles">${petQuiz.roles.map(r=>`<button data-try="${r.code}"><small>${themeName(r.theme)} · ${r.place}</small><b>${r.role}</b><span>${r.name}</span></button>`).join('')}</div></details>`
 }
 function question(q){
  const count=history.length
  const sides=[[1,q.one],[0,q.zero]]
  if(count%2)sides.reverse()
  return `<small>${count<12?'第 '+(count+1)+' / 12 题':'补问 '+(count-11)+' · 最多 8 题'}　 ·　${species==='cat'?'猫咪':'狗狗'}</small>
   <progress max="${count<12?12:20}" value="${count+1}"></progress><h2>${q.text}</h2>
   <div class="answers">${[...sides,['same','两种差不多'],['skip','没见过 / 不适用']].map(([value,text])=>`<button data-answer="${value}">${text}</button>`).join('')}</div>
   <div class="quizActions"><button id="pq-back">← 上一步</button><label><input type="checkbox" id="pq-star"> 太像了，优先写进卡片</label></div>`
 }
 function buildModel(){
  const role=getRole()
  return {species,name:nickname||'毛孩子',job:role.name,role:role.role,theme:role.theme,place:role.place,scene:themeName(role.theme),line:petScenes[species][result.code]?.intro||role.line,evidence:result.evidence,details:['','','',''],fur:'自然毛色',ai:false}
 }
 function finish(){
  const role=getRole()
  if(!model)model=buildModel()
  const uncertain=result.compatible.length>1
  const outcome=uncertain?(result.compatible.length===2?'还可能是'+result.compatible.map(r=>r.name).join('或')+'。':'多个维度还拿不准，先留一张日常卡。'):`${role.name}　·　${themeName(role.theme)} / ${role.place}`
  return `${pager()}<div class="quizResult"><div><canvas id="pq-card" width="1080" height="1440" aria-label="人格图预览"></canvas><div class="quizActions"><a id="pq-download" download>下载 PNG</a><button id="pq-keep">加入作品夹</button></div><p role="status" id="pq-saved"></p></div>
   <div><small>${sample?'身份试阅':'单宠十六型'}　·　${species==='cat'?'猫咪':'狗狗'}　·　${result.code}</small><h2>${role.role}</h2><p>${outcome}</p>
   <details ${sample?"hidden":""}><summary>看看四个维度</summary>${result.axes.map(({one,zero},i)=>`<p>${axes[i]}　${labels[i][result.code[i]]||'待观察'} · ${labels[i][1]} ${one} 票 / ${labels[i][0]} ${zero} 票 ${one+zero===5&&Math.abs(one-zero)===1?'有时也会换一面':''}</p>`).join('')}</details>
   <details open><summary>补充画面细节 · 可跳过</summary><div class="details">${petQuiz.details[species].map(({text,options},i)=>`<label>${text}<select id="pq-detail${i}"><option value="">跳过</option>${options.map(x=>'<option>'+x+'</option>').join('')}<option value="custom">自己写</option></select><input type="text" maxlength="16" id="pq-custom${i}" aria-label="自填细节" hidden></label>`).join('')}</div>
   <label>基础毛色<select id="pq-fur">${['自然毛色','橘色','黑白','奶油色','灰色','棕色'].map(x=>'<option>'+x+'</option>').join('')}</select></label></details>
   <label>它的台词<input id="pq-line" type="text" maxlength="42"></label>
   <label><input id="pq-hide" type="checkbox"> 隐藏答题依据</label>
   <div class="studioBox"><small>异时空肖像　 /　 参考图可选</small>
   <p id="pq-pose"></p>
   <div class="quizActions"><label class="picker">选宠物照片<input type="file" id="pq-ref" accept="image/jpeg,image/png,image/webp"></label><button id="pq-clear" hidden>移除照片</button></div>
   <p id="pq-note" role="status">选图仅在本机预览。可复制提示词到图生图工具，再导入成图。</p>
   <details id="pq-editor" open><summary>查看与编辑生图提示词</summary>
   <textarea id="pq-prompt" aria-label="生图提示词" rows="7" maxlength="1600"></textarea>
   <div class="quizActions"><button id="pq-copy">复制提示词</button><button id="pq-restore">按答案重写</button></div><p id="pq-msg" role="status"></p></details>
   <div class="quizActions"><label class="picker">导入已生成的图<input type="file" id="pq-import" accept="image/jpeg,image/png,image/webp"></label><button id="pq-revert" hidden>返回原图</button></div></div>
   <button id="pq-ai" class="primary" disabled>生成一张 AI 人格图</button>
   <p class="feedback" id="pq-status" role="status"></p>
   <div class="quizActions"><button id="pq-back" ${sample?"hidden":""}>改上一题</button><button id="pq-reset">${sample?"返回选择":"重新测评"}</button></div></div></div>`
 }
 window.personalityView=()=>{
  result=sample?{compatible:petQuiz.roles.filter(r=>r.code===sample),code:sample,evidence:[],axes:[]}:petQuiz.score(species,history)
  return '<div class="persona"><a href="#c">← 平行世界主题馆</a><div class="quizPanel">'+(!started?startPage():result.next?question(result.next):finish())+'</div></div>'
 }
 function refresh(){
  seq++;pending++;model=null;art=null;reference=null
  render();scrollTo(0,0)
 }
 function paint(){
  const card=el('card')
  drawPersonality(card,{...model,caption:model.ai?'AI 插画':art?'导入成图':reference?'照片预览':sample?'身份试阅':'本地预览'},art||reference)
  currentFilename=model.name+'-'+model.role+(model.ai?'-AI':art?'-导入成图':reference?'-照片':'-本地预览')+'.png'
  el('download').download=currentFilename
  el('download').setAttribute('href','#export-png')
  el('saved').textContent=''
 }
 function exportCardBlob(card){
  return new Promise((resolve,reject)=>card.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG export failed')),'image/png'))
 }
 function syncBrief(){
  const parts=promptParts()
  el('pose').textContent='站位 · '+parts.position+'。动作 · '+parts.action+'。布景与外观 · '+(parts.prop||'简洁背景')+'。'
  const prompt=(reference?'编辑参考图，保留原宠物脸型、毛色、体型和斑纹。':'')+parts.prompt
  if(!model.manual)model.brief=prompt
  el('prompt').value=model.brief
  el('msg').textContent=model.manual?'保留了手动编辑。若要套用最新选项，请按答案重写。':''
 }
 function wireEditor(update){
  syncBrief()
  el('prompt').oninput=e=>{model.manual=true;model.brief=e.target.value;seq++;feedback()}
  el('restore').onclick=()=>{model.manual=false;update()}
  el('copy').onclick=async()=>{
   const box=el('prompt')
   try{await navigator.clipboard.writeText(box.value);el('msg').textContent='提示词已复制。'}
   catch{box.select();el('msg').textContent=document.execCommand('copy')?'提示词已复制。':'请按 Ctrl+C 复制选中文字。'}
  }
  el('clear').onclick=()=>{pending++;reference=null;update()}
  el('revert').onclick=()=>{pending++;art=null;model.ai=false;seq++;paint();feedback()}
  for(const key of ['ref','import'])el(key).onchange=async e=>{
   const file=e.target.files[0];e.target.value=''
   if(!file)return
   const stamp=++pending
   const url=URL.createObjectURL(file)
   try{
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>16*1024*1024)throw Error()
    const img=new Image();img.src=url;await img.decode()
    if(stamp!==pending)return
    if(img.naturalWidth*img.naturalHeight>48000000)throw Error()
    const scale=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    if(key==='ref'){reference=canvas;update()}
    else{seq++;art=canvas;model.ai=false;model.artPrompt=model.brief;paint();feedback()}
    el('card').scrollIntoView({block:'center'})
   }catch{if(stamp===pending)el('note').textContent='无法读取，请选用 16 MB、4800 万像素以内的 JPG、PNG 或 WebP。已保留上次预览。'}
   finally{URL.revokeObjectURL(url)}
  }
 }
 function feedback(){
  el('clear').hidden=!reference
  el('revert').hidden=!art
  el('note').textContent=(art?(model.ai?'已显示 AI 成图。':'已显示导入成图。'):reference?'当前显示本机照片，尚未生成。':'选图只在本机预览。')+'可复制提示词到外部工具，完成后导入成图。'
  const enabled=reference?editAvailable:source
  if(art&&model.artPrompt!==model.brief)el('note').textContent='提示词已修改，当前图片仍是修改前的版本。请重新生成或导入成图。'
  el('ai').hidden=!enabled;el('ai').textContent=reference?'发送参考图并生成':'用提示词生成插画'
  el('ai').disabled=!enabled||!model.brief.trim()
  el('status').textContent=enabled?(reference?'点击生成将发送缩放后的照片和提示词给已配置的图生图服务。':'点击生成将仅发送提示词给已配置的图像服务。'):'未连接'+(reference?'图生图':'文生图')+'服务。可下载当前预览。'
 }
 async function generate(){
  pending++;const token=++seq
  el('ai').disabled=true;el('status').textContent='生成中，原画面仍可下载…'
  const prompt=model.brief
  try{
   const body=new FormData()
   body.append('prompt',prompt)
   if(reference){
    const image=await new Promise(resolve=>reference.toBlob(resolve,'image/png'))
    if(seq!==token)return
    if(!image)throw Error()
    body.append('image',image,'pet.png')
   }
   const response=await fetch(reference?'api/personality/edit':'api/personality',{method:'POST',...(reference?{body}:{headers:{'Content-Type':'application/json'},body:JSON.stringify({species,prompt})}),signal:AbortSignal.timeout(160000)})
   if(!response.ok||response.headers.get('Content-Type')!=='image/png')throw Error()
   const url=URL.createObjectURL(await response.blob())
   try{
    const img=new Image();img.src=url;await img.decode()
    if(seq!==token||!el('card'))return
    art=img;model.ai=true;model.artPrompt=prompt;paint();feedback()
    el('card').scrollIntoView({block:'center'})
   }finally{URL.revokeObjectURL(url)}
  }catch{
   if(seq===token&&el('status')){
    feedback();el('status').textContent='生成未成功，已保留当前画面。请稍后重试。'
   }
  }
 }

 window.mountPersonality=()=>{
  if(!started){
   el('name').value=nickname
   for(const b of document.querySelectorAll('[data-species]')){
    const pet=b.dataset.species, img=b.querySelector('img')
    const fallback=()=>{
     const frame=document.createElement('canvas'),thumb=document.createElement('canvas')
     drawPersonality(frame,{...buildModel(),species:pet,theme:pet==='cat'?'clockwork':'railtrip'})
     thumb.width=420;thumb.height=345
     thumb.getContext('2d').drawImage(frame,42,228,996,817,0,0,420,345)
     img.onerror=null;img.src=thumb.toDataURL();img.classList.add('is-fallback')
    }
    if(window.petStandalone)fallback()
    else{img.onerror=fallback;img.src='media/'+(pet==='cat'?'orange':'corgi')+'.png'}
   }
   document.querySelectorAll('[data-species]').forEach(b=>b.onclick=()=>{
    species=b.dataset.species
    document.querySelectorAll('[data-species]').forEach(v=>v.setAttribute('aria-pressed',v===b))
   })
   document.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>{nickname=el('name').value.trim();visit(b.dataset.try)})
   el('start').onclick=()=>{nickname=el('name').value.trim();started=true;previous.clear();lastResult=null;refresh()}
   return
  }
  el('back').onclick=()=>{
   if(!result.next&&!sample)lastResult={code:result.code,model,art,reference}
   if(history.length){
    const prior=history.pop()
    previous.set(prior.id,prior)
   }else started=false
   refresh()
  }
  if(result.next){
   const old=previous.get(result.next.id)
   el('star').checked=!!old?.star
   document.querySelectorAll('[data-answer]').forEach(b=>{
    b.setAttribute('aria-pressed',String(old?.value)===b.dataset.answer)
    b.onclick=()=>{
    const value=b.dataset.answer
    history.push({id:result.next.id,value:['0','1'].includes(value)?Number(value):value,star:el('star').checked})
    const recalculated=petQuiz.score(species,history)
    if(!recalculated.next&&lastResult){
     const old=lastResult
     if(old.code===recalculated.code){
      model=old.model;art=old.art;reference=old.reference
      if(!model.hide)model.evidence=recalculated.evidence
      render();scrollTo(0,0);return
     }
     const keep=old.model
     model=null;reference=old.reference;art=null
     result=recalculated
     model=buildModel()
     model.details=keep.details.slice();model.fur=keep.fur
     render();scrollTo(0,0);return
    }
    refresh()
   }})
   return
  }
  if(sample){
   const roles=petQuiz.roles,i=roles.findIndex(r=>r.code===sample)
   el('prev').onclick=()=>visit(roles[(i+roles.length-1)%roles.length].code)
   el('next').onclick=()=>visit(roles[(i+1)%roles.length].code)
   el('roles').onchange=e=>visit(e.target.value)
   el('switch').onclick=()=>visit(sample,species==='cat'?'dog':'cat')
   el('forget').onclick=()=>{
    if(!confirm('清除猫狗试阅中的所有临时照片、成图和文字？已收藏的作品不会受影响。'))return
    trials.clear();nickname='';sample='';started=false;refresh()
   }
  }
  el('reset').onclick=()=>{rememberTrial();started=false;if(!sample)nickname='';sample='';history=[];previous.clear();lastResult=null;refresh()}
  el('line').value=model.line
  el('line').oninput=e=>{seq++;model.line=e.target.value;paint()}
  el('hide').parentElement.hidden=!result.evidence.length
  el('hide').checked=!model.evidence.length
  el('hide').onchange=e=>{seq++;model.hide=e.target.checked;model.evidence=model.hide?[]:result.evidence;paint()}
  const update=()=>{seq++;pending++;model.ai=false;art=null;syncBrief();paint();feedback()}
  el('fur').value=model.fur
  el('fur').onchange=e=>{model.fur=e.target.value;update()}
  model.details.forEach((value,i)=>{
   const menu=el('detail'+i),custom=el('custom'+i)
   menu.value=value
   if(value&&menu.selectedIndex<0){menu.value='custom';custom.value=value;custom.hidden=false}
   custom.oninput=()=>{model.details[i]=custom.value.trim();update()}
   menu.onchange=()=>{custom.hidden=menu.value!=='custom';model.details[i]=custom.hidden?menu.value:custom.value.trim();update()}
  })
  paint()
  el('download').onclick=async e=>{
   e.preventDefault()
   const card=el('card')
   if(exportBusy||!card)return
   const token=seq,filename=currentFilename
   exportBusy=true
   el('keep').disabled=true
   el('download').setAttribute('aria-busy','true')
   try{
    const blob=await exportCardBlob(card)
    if(token!==seq||!el('card'))return
    const url=URL.createObjectURL(blob)
    const link=document.createElement('a')
    link.href=url;link.download=filename;link.style.display='none'
    document.body.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
   }catch{
    if(token===seq&&el('saved'))el('saved').textContent='导出 PNG 失败，请重试。'
   }finally{
    exportBusy=false
    if(el('download'))el('download').removeAttribute('aria-busy')
    if(el('keep'))el('keep').disabled=false
   }
  }
  el('keep').onclick=async()=>{
   const card=el('card'),msg=el('saved')
   if(exportBusy||!card)return
   const token=seq,filename=currentFilename
   exportBusy=true
   el('keep').disabled=true
   try{
    const blob=await exportCardBlob(card)
    if(token!==seq||!el('card'))return
    await savePetPrint(blob,filename,2)
    if(token===seq&&el('saved'))msg.innerHTML='已保存。<a href="#album">查看作品夹 →</a>'
   }catch{
    if(token===seq&&el('saved'))msg.textContent='未能保存，请下载 PNG。'
   }finally{
    exportBusy=false
    if(el('keep'))el('keep').disabled=false
   }
  }
  el('ai').onclick=generate
  wireEditor(update)
  feedback()
  if(!window.petStandalone&&location.hostname==='127.0.0.1')fetch('api/personality').then(r=>r.json()).then(x=>{source=x.configured===true;editAvailable=x.edit===true;if(el('status'))feedback()}).catch(()=>{})
 }
 window.addEventListener('hashchange',()=>{seq++;pending++})
})()

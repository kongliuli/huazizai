function mountAnnual(){
 const launch=btn('编排电子年刊',openAnnual,true)
 launch.id='annual'
 el('feature').append(launch)
 const panel=document.createElement('dialog')
 panel.id='annual-panel'
 panel.setAttribute('aria-label','编排电子年刊')
 panel.style.cssText='width:min(94vw,900px);padding:18px;overflow:auto'
 panel.innerHTML=`<div class="row"><strong>我的年刊</strong><select id="annual-style" aria-label="年刊版式"><option value="paper">暖白手记</option><option value="night">午夜画报</option></select><button id="annual-close">返回</button></div>
 <p style="font-size:14px">勾选要公开的回答与照片。只收录本次选中的内容，至少选一段回答。</p>
 <div id="annual-list" style="max-height:23vh;overflow:auto"></div>
 <div class="row" style="margin:10px 0"><button class="primary" id="annual-save">保存离线年刊</button><button id="annual-postcard">制作回忆卡</button><button id="annual-print">打印 / 存为 PDF</button></div>
 <iframe sandbox="allow-same-origin allow-modals" title="年刊预览" style="width:100%;height:43vh;border:1px solid #c8bfaa"></iframe>`
 document.body.append(panel)
 const frame=panel.querySelector('iframe')!
 const list=el('annual-list')
 let html='',revision=0
 function openAnnual(){
  if(!state.answers.some(x=>x.trim()))return notify('先写一段回答，就能编排年刊。')
  list.replaceChildren()
  function option(kind:string,i:number,text:string){
   const label=document.createElement('label'),input=document.createElement('input')
   input.type='checkbox';input.value=String(i);input.name=kind;input.onchange=render
   input.style.cssText='width:18px;height:18px;vertical-align:middle;margin-right:9px'
   label.style.cssText='display:block;padding:7px;cursor:pointer;overflow-wrap:anywhere'
   label.append(input)
   if(kind==='picture'){
    const thumb=document.createElement('img')
    thumb.src=photoData(photos[i],96)
    thumb.alt=''
    thumb.style.cssText='display:inline-block;width:48px;height:38px;object-fit:cover;vertical-align:middle;margin-right:8px'
    label.append(thumb)
   }
   label.append(text)
   list.append(label)
  }
  state.answers.forEach((text,i)=>{if(text.trim())option('answer',i,qs[i]+'　'+text)})
  photos.forEach((_,i)=>option('picture',i,'照片 '+(i+1)))
  panel.showModal()
  panel.scrollTop=list.scrollTop=0
  render()
 }
 function photoData(image:HTMLImageElement,size:number){
  const cv=document.createElement('canvas')
  const scale=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight))
  cv.width=Math.max(1,Math.round(image.naturalWidth*scale))
  cv.height=Math.max(1,Math.round(image.naturalHeight*scale))
  const g=cv.getContext('2d')!
  g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height)
  g.drawImage(image,0,0,cv.width,cv.height)
  return cv.toDataURL('image/jpeg',.9)
 }
 function render(){
  const chosen=(name:string)=>Array.from(list.querySelectorAll('input[name="'+name+'"]:checked'),(node:any)=>Number(node.value))
  const ids=chosen('answer'),pictures=chosen('picture')
  const rev=++revision
  html=''
  el('annual-save').disabled=el('annual-postcard').disabled=!ids.length
  el('annual-postcard').onclick=()=>{if(ids.length)openCard(ids,pictures)}
  el('annual-print').disabled=true
  if(!ids.length){frame.srcdoc='<p>先选一段想留下的文字。</p>';return}
  const night=el('annual-style').value==='night'
  const doc=document.implementation.createHTMLDocument(state.year+' · 我的年刊')
  doc.documentElement.lang='zh-CN'
  doc.head.insertAdjacentHTML('afterbegin','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">')
  const style=doc.createElement('style')
  style.textContent=`
  *{box-sizing:border-box}
  body{margin:0;background:${night?'#111c39':'#fbf5e9'};color:${night?'#fff6df':'#372b22'};font-family:${night?'"Microsoft Yahei",sans-serif':'SimSun,serif'};print-color-adjust:exact;-webkit-print-color-adjust:exact}
  main{max-width:760px;margin:auto;padding:6%}
  header{display:flex;flex-direction:${night?'column-reverse':'column'};gap:20px}
  h1{margin:0;font:700 clamp(58px,15vw,126px)/1 Georgia,serif;letter-spacing:-.055em}
  img{display:block;width:100%;height:clamp(210px,58vw,400px);object-fit:cover}
  article{padding:28px 0;border-top:1px solid;break-inside:avoid}
  h2{font-size:16px;color:${night?'#ffcb80':'#984520'};margin:0 0 14px}
  p{white-space:pre-wrap;overflow-wrap:anywhere;font-size:clamp(20px,3vw,26px);line-height:1.75;margin:0}
  small{display:block;margin:12px 0;letter-spacing:3px}
  section{display:grid;gap:18px;margin-top:18px}
  section img{height:auto;max-height:520px;object-fit:contain}
  @page{size:A4;margin:18mm}
  @media print{main{padding:0}header{break-after:page}header img{height:135mm}section img{max-height:180mm}article{padding:7mm 0}p{font-size:15pt}}
  `
  doc.head.append(style)
  const root=doc.createElement('main')
  doc.body.append(root)
  const cover=doc.createElement('header')
  cover.innerHTML='<div><h1>'+state.year+'</h1><small>岁末手记　／　'+ids.length+' 段回忆</small></div>'
  function image(parent:HTMLElement,src:string){
   const img=doc.createElement('img');img.src=src;img.alt='年刊照片';parent.append(img)
  }
  image(cover,pictures.length?photoData(photos[pictures[0]],1600):preCover.src)
  root.append(cover)
  ids.forEach((id,i)=>{
   const article=doc.createElement('article'),heading=doc.createElement('h2'),text=doc.createElement('p')
   heading.textContent=String(i+1).padStart(2,'0')+'　'+qs[id]
   text.textContent=state.answers[id]
   article.append(heading,text);root.append(article)
  })
  if(pictures.length>1){
   const gallery=doc.createElement('section')
   pictures.slice(1).forEach(i=>image(gallery,photoData(photos[i],1600)))
   root.append(gallery)
  }
  html='<!doctype html>'+doc.documentElement.outerHTML
  frame.onload=()=>{if(rev===revision&&html&&frame.contentDocument?.documentElement.dataset.rev===String(rev))el('annual-print').disabled=false}
  frame.srcdoc=html.replace('<html lang=', '<html data-rev="'+rev+'" lang=')
 }
 function openCard(ids:number[],pictures:number[]){
  const card=document.createElement('dialog')
  card.id='chapter-card'
  card.setAttribute('aria-label','年度回忆卡')
  card.innerHTML=`<div class="dlg-body">
  <style>
  #chapter-card{width:min(95vw,490px);overflow:auto;max-height:95dvh}
  #chapter-card canvas{width:min(100%,41dvh);align-self:center;box-shadow:0 6px 15px #31221830}
  #chapter-card select{width:100%;min-width:0;padding:9px;background:#fffdf6;color:#302c25;border:1px solid #c4b59f;border-radius:9px;font-size:15px}
  #chapter-card .pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  </style>
  <strong>年度回忆卡</strong>
  <select id="chapter-id" aria-label="选择已勾选章节"></select>
  <div class="pair"><select id="chapter-pic" aria-label="选择已勾选照片"><option value="">不放照片</option></select>
  <select id="chapter-theme" aria-label="卡片风格"><option value="paper">暖白手记</option><option value="night">午夜画报</option></select></div>
  <canvas width="1080" height="1440" aria-label="单章回忆卡预览"></canvas>
  <small>每章可单独选图，整套使用同一风格。配图仅保留到返回年刊。</small>
  <div class="row"><button class="primary" id="chapter-save">保存本张</button><button id="chapter-back">返回年刊</button></div>
  <button id="chapter-pack">打包所选章节</button><small id="pack-info" role="status"></small></div>`
  document.body.append(card)
  const chapter=el('chapter-id'),pic=el('chapter-pic'),theme=el('chapter-theme')
  ids.forEach(id=>chapter.add(new Option(qs[id],String(id))))
  pictures.forEach(id=>pic.add(new Option('照片 '+(id+1),String(id))))
  pic.disabled=!pictures.length
  theme.value=el('annual-style').value
  const canvas=card.querySelector('canvas')!,g=canvas.getContext('2d',{willReadFrequently:true})!
  const images=new Map<number,string>()
  const pack=el('chapter-pack'),info=el('pack-info')
  if(ids.length<2)pack.style.display='none'
  function updateCard(){
   const id=Number(chapter.value)
   pic.value=images.get(id)||''
   pack.textContent='打包 '+ids.length+' 张回忆卡 · ZIP'
   info.textContent=ids.length>1?'所选章节 '+ids.map(i=>i+1).join('、')+' · 已配图 '+images.size+' 张':''
   paint(id,g)
  }
  function paint(id:number,g:CanvasRenderingContext2D){
   const night=theme.value==='night'
   const ink=night?'#fff2cf':'#3c2a22',accent=night?'#f9cd79':'#913d25',paper=night?'#111d37':'#fff7e6'
   g.fillStyle=paper;g.fillRect(0,0,1080,1440)
   g.strokeStyle=accent;g.lineWidth=2;g.strokeRect(42,42,996,1356)
   function text(t:string,x:number,y:number,size:number,color=ink,max=870){
    g.fillStyle=color;g.font='bold '+size+'px STSong,SimSun,serif';g.textAlign='center';g.fillText(t,x,y,max)
   }
   text(String(state.year),220,167,86,ink,245)
   text('年 度 手 记',850,149,34,accent,260)
   g.fillStyle=accent;g.fillRect(90,202,900,2)
   g.save();g.beginPath();g.rect(90,247,900,495);g.clip()
   if(images.has(id)){
    const image=photos[Number(images.get(id))]
    const scale=Math.max(900/image.naturalWidth,495/image.naturalHeight)
    const w=900/scale,h=495/scale
    g.drawImage(image,(image.naturalWidth-w)/2,(image.naturalHeight-h)/2,w,h,90,247,900,495)
   }else{
    chapterLandscape(g,id,night)
   }
   g.restore()
   text(qs[id],540,850,47,accent)
   const chars=Array.from(state.answers[id].trim().replace(/\s+/g,' '))
   const lines:string[]=[]
   let line=''
   g.font='bold 46px STSong,SimSun,serif'
   const width=g.measureText(chars.join('')).width
   const limit=Math.min(855,Math.ceil(width/Math.max(1,Math.ceil(width/855)))+23)
   for(const ch of chars){
    if(g.measureText(line+ch).width>limit&&!/[，。！？、；：”）]/.test(ch)){lines.push(line);line=''}
    line+=ch
   }
   lines.push(line)
   lines.forEach((str,i)=>text(str,540,1080+(i-(lines.length-1)/2)*70,46))
   g.fillStyle=accent;g.fillRect(90,1282,900,2)
   text('化 自 在   ·   一 年 一 页',540,1350,28,accent)
  }
  chapter.onchange=theme.onchange=updateCard
  pic.onchange=()=>{
   if(pic.value)images.set(Number(chapter.value),pic.value)
   else images.delete(Number(chapter.value))
   updateCard()
  }
  pack.onclick=async()=>{
   const controls=card.querySelectorAll<HTMLButtonElement|HTMLSelectElement>('button,select')
   const prevent=(event:Event)=>event.preventDefault()
   card.addEventListener('cancel',prevent)
   controls.forEach(b=>b.disabled=true)
   const sheet=document.createElement('canvas')
   sheet.width=1080;sheet.height=1440
   try{
    const files=new Map<string,Uint8Array>()
    for(const id of ids){
     info.textContent='正在生成第 '+(files.size+1)+' / '+ids.length+' 张'
     paint(id,sheet.getContext('2d',{willReadFrequently:true})!)
     const blob=await new Promise<Blob|null>(resolve=>sheet.toBlob(resolve,'image/png'))
     if(!blob)throw Error()
     files.set('chapter-'+String(id+1).padStart(2,'0')+'.png',new Uint8Array(await blob.arrayBuffer()))
    }
    const url=URL.createObjectURL((window as any).HZZArchive.zip(files))
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    download(url,state.year+'-年度手记-'+ids.length+'张.zip')
    info.textContent='已请求下载 '+files.size+' 张，按原章节编号排列。'
   }catch{info.textContent='打包失败，请重试或逐张保存。'}
   finally{
    sheet.width=0
    controls.forEach(b=>b.disabled=false)
    pic.disabled=!pictures.length
    card.removeEventListener('cancel',prevent)
   }
  }
  el('chapter-save').onclick=()=>download(canvas.toDataURL(),state.year+'-年度手记-'+(Number(chapter.value)+1)+'.png')
  el('chapter-back').onclick=()=>card.close()
  card.onclose=()=>card.remove()
  card.showModal();updateCard()
 }
 el('annual-style').onchange=render
 el('annual-print').onclick=()=>frame.contentWindow?.print()
 el('annual-save').onclick=()=>{
  if(!html)return
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  download(url,state.year+'-我的年刊.html')
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 el('annual-close').onclick=()=>panel.close()
 panel.onclose=()=>{revision++;html='';list.replaceChildren();frame.srcdoc=''}
}
mountAnnual()

function yearWritingCue(index:number){
 const alternatives=[
  ['翻翻一月和十二月的相册，哪一个词能把它们连起来？','如果今年是一册书，你会在书脊上写哪几个字？'],
  ['想一想那天的光线、天气，或身边人的一句话。','如果时间能暂停十秒，你想停在哪个画面？'],
  ['谁在你最忙的时候替你分担了一件小事？','有哪首歌、哪本书，或者哪条小路陪你走过一段日子？'],
  ['第一次按下发送、推开门或独自出发时，你在想什么？','有什么事，年初还不会，现在已经很顺手了？'],
  ['最难的那天，你先做了哪一件小事？','那段日子里，什么帮你撑到了第二天？'],
  ['最近一次忍不住笑出声，是因为什么？','回家路上，有什么味道让你觉得今天还不错？'],
  ['有什么努力没人看见，你自己却一直记得？','哪一次，你终于愿意为自己留一点时间？'],
  ['想约明年的自己，在什么地方做一件什么事？','如果明年也有不顺利的日子，想提醒自己什么？']
 ]
 const hint=document.querySelector<HTMLElement>('.year-hint')!
 const options=[hint.textContent!,...alternatives[index]]
 let cursor=0
 const label=document.createElement('span')
 label.textContent=options[0];label.setAttribute('aria-live','polite')
 const more=btn('换个角度',()=>{cursor=(cursor+1)%options.length;label.textContent=options[cursor]})
 more.id='year-angle';more.style.cssText='font-size:13px;margin:5px 0 5px 8px;padding:6px 10px;min-height:34px'
 hint.replaceChildren(label,more)
}

function chapterLandscape(g:CanvasRenderingContext2D,id:number,night:boolean){
 g.save();g.translate(90,247)
 const ink=night?'#101d38':'#254946',mid=night?'#374573':'#52766a',light=night?'#9a92bd':'#d48a60'
 const glow=night?'#fff1bd':'#fff5cd',red=night?'#e69778':'#bd482d'
 const sky=g.createLinearGradient(0,0,0,495)
 sky.addColorStop(0,night?'#19284f':'#f3bd87');sky.addColorStop(1,night?'#b08caa':'#fff1c3')
 function block(x:number,y:number,w:number,h:number,c:string){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function dot(x:number,y:number,r:number,c:string){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function shape(d:string,c:string){g.fillStyle=c;g.fill(new Path2D(d))}
 function stroke(d:string,c:string,w=4){g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(d))}
 block(0,0,900,495,'#ffeed2');g.fillStyle=sky;g.fillRect(0,0,900,495)
 if(night)for(let i=1;i<72;i++)dot((i*193)%900,(i*i*17)%320,i%3+0.5,glow)
 const sunX=[635,225,670,264,622,689,232,644][id]
 dot(sunX,142,71,night?glow:red)
 if(id===0||id===4||id===7){
  for(let j=0;j<4;j++){
   g.fillStyle=[light,mid,ink,mid][j];g.beginPath();g.moveTo(0,495)
   for(let x=0;x<=900;x+=5)g.lineTo(x,237+j*70+Math.sin(x/135+j*2)*51+Math.sin(x/47+j)*13)
   g.lineTo(900,495);g.fill()
  }
  if(id===0){
   shape('M368 495 Q668 386 425 350 Q370 331 488 307 Q422 336 493 344 Q775 388 547 495Z',glow)
   for(const x of [122,170,761,801])shape('M'+x+' 420l40 -146 40 146Z',ink)
  }else if(id===4){
   shape('M0 495V318L164 181 311 375 383 495ZM343 495L528 305 720 221 900 369V495Z',ink)
   stroke('M177 205Q357 322 532 306',glow,7)
   stroke('M177 136Q357 253 532 236M177 136V231M532 236V329',ink,6)
   for(let j=0;j<=12;j++){
    const t=j/12
    block(177+360*t-5*t*t,136+234*t-134*t*t,3,68,ink)
   }
   block(161,81,6,113,ink);shape('M167 81l72 21 -72 19Z',red)
  }else{
   shape('M245 495V83H655V495H612V126H288V495Z',ink)
   shape('M288 126L501 44V495H288Z',red);dot(463,302,9,glow)
   shape('M501 495L612 395 612 495Z',glow)
   stroke('M696 77q18 -6 36 13q17 -22 37 -22M760 112q14 -5 22 8q10 -13 25 -12',ink)
  }
 }else if(id===1||id===2){
  block(0,248,900,247,mid)
  for(let i=1;i<95;i++)block((123*i)%898,251+(37*i)%244,i%5*10+12,3,i%3===0?light:ink)
  for(let j=0;j<15;j++)block(sunX-56+Math.sin(j)*19,251+j*12,103-j*5,5,glow)
  if(id===1){
   shape('M402 354H694L651 393H445Z',ink)
   shape('M537 73L537 337H411Q498 212 537 73',glow)
   shape('M552 122L666 335H552Z',red);block(542,69,6,288,ink)
   stroke('M685 98q23 -14 42 8q21 -22 43 -15M740 140q11 -7 26 4q15 -14 29 -8',ink,5)
  }else{
   shape('M0 495V363Q252 296 418 362L556 495Z',ink)
   shape('M280 107L239 355H382L342 107Z',glow)
   shape('M265 201H357L366 254H256Z',red)
   block(261,76,101,61,ink);block(277,87,70,34,glow)
   shape('M248 76L312 30 375 76Z',red);block(229,133,166,10,ink)
   shape('M347 89L900 31V216L347 119Z','#fff3bd55')
  }
 }else if(id===3){
  shape('M0 388Q225 210 530 398Q753 286 900 318V495H0Z',mid)
  shape('M0 404Q240 514 900 332V495H0Z',ink)
  stroke('M592 238Q345 255 223 491',ink,3)
  shape('M591 236L506 142 590 50 655 146Z',glow)
  shape('M506 142L590 50 591 236Z',red);shape('M590 50L655 146 574 148Z',light)
  stroke('M591 236Q707 295 815 197',red,5)
  for(const x of [654,710,766])shape('M'+x+' 253l-13 -14v28l28 -28v28Z',glow)
 }else if(id===5){
  block(0,325,900,170,mid)
  for(let i=0;i<10;i++)block(i*96,325,3,170,ink)
  stroke('M466 247 C596 207 590 368 467 341',glow,23)
  block(213,221,274,108,glow);shape('M213 329Q349 479 487 329Z',glow)
  block(213,242,274,24,red)
  stroke('M303 190C238 136 329 120 295 68M376 192Q330 161 379 111',glow,10)
  dot(669,376,69,red);dot(713,347,56,light);shape('M685 307Q638 213 584 272Q603 308 685 307Z',ink)
 }else{
  block(0,381,900,114,ink)
  shape('M321 205L446 422H596L743 205Z',glow)
  for(let i=0;i<7;i++){
   const x=315+i*68,y=90+(i%3)*62
   stroke('M525 350L'+x+' '+y,mid,6)
   for(let j=0;j<6;j++)dot(x+32*Math.cos(j*Math.PI/3),y+32*Math.sin(j*Math.PI/3),23,i%2?red:glow)
   dot(x,y,20,light)
  }
  shape('M321 205L446 422H596Z',light);shape('M743 205L596 422H446Z',glow)
  shape('M523 363L446 333V391L599 333V391Z',red)
 }
 g.restore()
}

function compareYears(years:[string,string[]][]){
 const modal=document.createElement('dialog')
 modal.id='year-pair'
 modal.setAttribute('aria-label','跨年对照')
 modal.innerHTML=`<div class="dlg-body">
 <style>
 #year-pair{width:min(94vw,820px);overflow:auto;max-height:94dvh}
 #year-pair select{width:100%;min-width:0;font:16px system-ui;padding:9px;background:#fff9ee;color:#3d3124;border:1px solid #bfac96;border-radius:9px}
 #year-pair .year-fields,#pair-text{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 #pair-text article{border-radius:10px;padding:12px;color:#4e2d1e;background:#ffe8c5;overflow-wrap:anywhere}
 #pair-text article+article{background:#202e47;color:#fff4db}
 #pair-text p{margin:8px 0 0;white-space:pre-wrap;font:16px/1.6 var(--serif)}
 #year-pair canvas{width:min(100%,33dvh);align-self:center}
 #year-pair [hidden]{display:none}
 @media(max-width:520px){#pair-text{grid-template-columns:1fr}}
 </style>
 <div class="row"><strong>同一题，两年的我</strong><button id="pair-close">返回</button></div>
 <div class="year-fields"><select id="pair-a" aria-label="第一个年份"></select><select id="pair-b" aria-label="第二个年份"></select></div>
 <select id="pair-question" aria-label="对照问题"></select>
 <small id="pair-info" role="status"></small><div id="pair-text"></div>
 <canvas width="1080" height="1440" aria-label="跨年对照卡预览" hidden></canvas>
 <button class="primary" id="pair-save">预览对照卡</button></div>`
 document.body.append(modal)
 const a=el('pair-a'),b=el('pair-b'),question=el('pair-question'),save=el('pair-save')
 const canvas=modal.querySelector('canvas')!,g=canvas.getContext('2d')!
 const answers=new Map(years)
 for(const [year] of years)for(const input of [a,b])input.add(new Option(year+' 年',year))
 a.value=years[1][0];b.value=years[0][0]
 function pick(){
  for(const input of [a,b])for(const opt of input.options)opt.disabled=opt.value===(input===a?b:a).value
  const previous=question.selectedIndex
  question.replaceChildren()
  let count=0,first=-1
  qs.forEach((q,i)=>{
   const both=[a,b].every(input=>answers.get(input.value)![i]?.trim())
   if(both){count++;if(first<0)first=i}
   question.add(new Option((both?'✓ ':'')+q,String(i)))
  })
  question.selectedIndex=previous>=0&&question.options[previous].text.startsWith('✓')?previous:Math.max(0,first)
  el('pair-info').textContent=count?'两年都写过 '+count+' 题 · 只导出当前题的两段回答。':'还没有共同回答的题目，可逐题回看。'
  display()
 }
 function display(){
  const i=question.selectedIndex
  const pair=[a.value,b.value].sort().map(year=>({year,text:answers.get(year)![i]?.trim()||''}))
  const list=el('pair-text');list.replaceChildren()
  for(const item of pair){
   const block=document.createElement('article'),label=document.createElement('strong'),text=document.createElement('p')
   label.textContent=item.year+' 年';text.textContent=item.text||'这一年还没写'
   block.append(label,text);list.append(block)
  }
  canvas.hidden=true;g.clearRect(0,0,1080,1440)
  save.disabled=pair.some(item=>!item.text)
  save.textContent=save.disabled?'两年都有回答后可出图':'预览对照卡'
  save.onclick=()=>{
   if(!canvas.hidden){
    download(canvas.toDataURL(),pair[0].year+'-'+pair[1].year+'-'+chapterNames[i]+'.png')
    return
   }
   for(const [j,item] of pair.entries()){
    g.save()
    if(j===1)g.translate(0,720)
    const ink=j?'#fff1d3':'#39271d'
    g.fillStyle=j?'#111d37':'#fff4dc';g.fillRect(0,0,1080,720)
    g.save();g.beginPath();g.rect(74,62,540,297);g.clip()
    g.translate(74,62);g.scale(.6,.6);g.translate(-90,-247);chapterLandscape(g,i,!!j);g.restore()
    g.fillStyle=ink;g.font='bold 106px Georgia';g.textAlign='center';g.fillText(item.year,812,218)
    g.font='bold 38px STSong,SimSun,serif'
    g.fillText(chapterNames[i],812,299,340)
    g.fillRect(76,394,928,2);g.font='32px STSong,SimSun,serif';g.fillText(qs[i],540,461,915)
    g.textAlign='center';g.font='bold 42px STSong,SimSun,serif'
    const chars=Array.from(item.text.replace(/\s+/g,' '))
    const lines=Math.ceil(chars.length/20)
    for(let row=0;row<lines;row++){
     let take=Math.ceil(chars.length/(lines-row))
     while(take<chars.length&&/[，。！？、；：”）]/.test(chars[take]))take++
     g.fillText(chars.splice(0,take).join(''),540,590+(row-(lines-1)/2)*60,910)
    }
    g.restore()
   }
   canvas.hidden=false;save.textContent='保存对照卡 PNG'
   save.scrollIntoView({block:'nearest'})
  }
 }
 question.onchange=display;a.onchange=b.onchange=pick
 el('pair-close').onclick=()=>modal.close()
 modal.onclose=()=>modal.remove()
 modal.showModal();pick()
}

type YearLetter={text:string,name:string,style:'paper'|'night'}
function mountLetter(){
 const record=state as typeof state & {letters?:Record<string,YearLetter>}
 const start=btn('写给明年的自己',openLetter)
 start.id='future-letter'
 el('annual').after(start)
 function openLetter(){
  const year=state.year,next=Number(year)+1
  const saved=record.letters?.[year]
  const modal=document.createElement('dialog')
  modal.id='letter-editor'
  modal.setAttribute('aria-label','写给明年的自己')
  modal.innerHTML=`<style>
  #letter-editor{width:min(94vw,890px);max-height:94dvh;overflow:auto;padding:16px}
  #letter-editor .layout{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:center}
  #letter-editor canvas{width:100%;max-height:70vh;object-fit:contain}
  #letter-editor textarea,#letter-editor input,#letter-editor select{display:block;font:16px/1.6 system-ui;width:100%;padding:8px;border:1px solid #b3ae9e;border-radius:9px;margin:5px 0 10px;box-sizing:border-box}
  #letter-editor label,#letter-editor small{display:block;margin:8px 0;font-size:14px;line-height:1.6}
  #letter-editor .row{flex-wrap:wrap;margin:8px 0}
  @media(max-width:630px){#letter-editor .layout{grid-template-columns:minmax(0,1fr)}#letter-editor canvas{max-height:48vh}}
  </style>
  <div class="row"><strong>给 ${next} 年的自己</strong><button id="letter-close">返回</button></div>
  <div class="layout"><div>
  <small>每年一封。仅保留在当前存储环境，完整备份包含明文信件。不会自动寄送，也不会进入电子年刊。</small>
  <label>正文 · <span id="letter-count"></span><textarea id="letter-body" rows="5" maxlength="180" placeholder="明年的今天，希望你还记得……"></textarea></label>
  <button id="letter-use">带入第八章「留给明年」</button>
  <label>落款（可选）<input id="letter-sign" maxlength="16" placeholder="此刻的我"></label>
  <label>信纸<select id="letter-style"><option value="paper">晨光信笺</option><option value="night">星夜来信</option></select></label>
  <div class="row"><button id="letter-store" class="primary">保存这封信</button><button id="letter-delete">删除此信</button></div>
  <small id="letter-status" role="status"></small></div>
  <div><canvas width="1080" height="1440" aria-label="信笺预览"></canvas>
  <button class="primary" style="width:100%" id="letter-png">下载信笺 PNG</button></div></div>`
  document.body.append(modal)
  const body=el('letter-body'),sign=el('letter-sign'),theme=el('letter-style'),status=el('letter-status')
  const canvas=modal.querySelector('canvas')!,g=canvas.getContext('2d')!
  body.value=saved?.text||'';sign.value=saved?.name||'';theme.value=saved?.style||'paper'
  const draft=()=>({text:body.value,name:sign.value,style:theme.value})
  let last=JSON.stringify(draft())
  function paint(){
   status.textContent=last===JSON.stringify(draft())?'':'尚未保存'
   el('letter-count').textContent=body.value.length+' / 180'
   el('letter-store').disabled=el('letter-png').disabled=!body.value.trim()
   el('letter-delete').disabled=!record.letters?.[year]
   el('letter-use').disabled=!state.answers[7]?.trim()||!!body.value.trim()
   const night=theme.value==='night',ink=night?'#fff0ce':'#42251c',trim=night?'#f0bf74':'#9d4127'
   g.fillStyle=night?'#111d37':'#fff4db';g.fillRect(0,0,1080,1440)
   g.strokeStyle=trim;g.lineWidth=2;g.strokeRect(40,40,1000,1360)
   g.save();g.translate(82,82);g.beginPath();g.rect(0,0,440,242);g.clip()
   g.scale(440/900,440/900);g.translate(-90,-247);chapterLandscape(g,7,night);g.restore()
   g.fillStyle=trim;g.textAlign='center';g.font='bold 40px Georgia';g.fillText('FROM  '+year,766,154)
   g.font='bold 102px Georgia';g.fillText(String(next),766,274)
   g.textAlign='left';g.fillStyle=ink;g.font='bold 55px STSong,SimSun,serif';g.fillText('亲爱的明年的我，',90,438)
   const lines:string[]=[]
   for(const paragraph of body.value.trim().split(/\n/)){
    const chars=Array.from<string>(paragraph.trim())
    do{
     let n=20
     while(n<chars.length&&/[，。！？、；：”）]/.test(chars[n]))n++
     lines.push(chars.splice(0,n).join(''))
    }while(chars.length)
   }
   const count=Math.min(14,Math.max(9,lines.length))
   const gap=700/count
   if(lines.length>14){
    status.textContent='信纸最多容纳 14 行。请减少换行后再下载，正文仍可保存。'
    el('letter-png').disabled=true
   }
   g.font=Math.min(40,Math.floor(gap*.7))+'px STSong,SimSun,serif'
   for(let i=0;i<count;i++){
    const y=478+(i+1)*gap
    g.fillStyle=night?'#354363':'#ddc7a5';g.fillRect(90,y,900,2)
    g.fillStyle=ink;g.fillText(lines[i]||'',93,y-12,894)
   }
   g.textAlign='right';g.font='bold 43px STSong,SimSun,serif'
   g.fillText(sign.value.trim()||'此刻的我',975,1286,810)
   g.fillStyle=trim;g.font='30px STSong,SimSun,serif';g.fillText(year+' 年 · 岁末手记',975,1347)
  }
  function persist(remove=false){
   const letters={...record.letters}
   if(remove)delete letters[year];else letters[year]=draft()
   try{
    flushSave()
    const key='year-v1',old=JSON.parse(localStorage.getItem(key)||'{}')
    if(JSON.stringify(old.letters?.[year])!==JSON.stringify(record.letters?.[year]))throw Error()
    const raw=JSON.stringify({...state,letters})
    localStorage.setItem(key,raw)
    if(localStorage.getItem(key)!==raw)throw Error()
   }catch{status.textContent='未能保存，请检查其他页面及存储空间。可先下载信笺。';return}
   record.letters=letters
   if(remove){body.value=sign.value='';theme.value='paper'}
   last=JSON.stringify(draft());paint()
   status.textContent=remove?'已删除此信。':'已保存到 '+year+' 年。'+(el('letter-png').disabled?'请减少换行后再下载。':'建议另存备份。')
  }
  body.oninput=sign.oninput=theme.onchange=paint
  el('letter-store').onclick=()=>persist()
  el('letter-delete').onclick=()=>{if(confirm('删除这一年的信件和当前修改？'))persist(true)}
  el('letter-use').onclick=()=>{body.value=state.answers[7];paint()}
  el('letter-png').onclick=()=>download(canvas.toDataURL(),'给'+next+'年的自己.png')
  const leave=()=>JSON.stringify(draft())===last||confirm('放弃还未保存的修改？')
  el('letter-close').onclick=()=>{if(leave())modal.close()}
  modal.oncancel=e=>{if(!leave())e.preventDefault()}
  modal.onclose=()=>modal.remove()
  modal.showModal();paint()
 }
}
mountLetter()

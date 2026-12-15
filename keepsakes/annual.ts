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
 <div class="row" style="margin:10px 0"><button class="primary" id="annual-save">保存离线年刊</button><button id="annual-postcard">单章回忆卡</button><button id="annual-print">打印 / 存为 PDF</button></div>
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
  card.setAttribute('aria-label','单章回忆卡')
  card.innerHTML=`<div class="dlg-body">
  <style>
  #chapter-card{width:min(95vw,490px);overflow:auto;max-height:95dvh}
  #chapter-card canvas{width:min(100%,41dvh);align-self:center;box-shadow:0 6px 15px #31221830}
  #chapter-card select{width:100%;min-width:0;padding:9px;background:#fffdf6;color:#302c25;border:1px solid #c4b59f;border-radius:9px;font-size:15px}
  #chapter-card .pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  </style>
  <strong>单章回忆卡</strong>
  <select id="chapter-id" aria-label="选择已勾选章节"></select>
  <div class="pair"><select id="chapter-pic" aria-label="选择已勾选照片"><option value="">不放照片</option></select>
  <select id="chapter-theme" aria-label="卡片风格"><option value="paper">暖白手记</option><option value="night">午夜画报</option></select></div>
  <canvas width="1080" height="1440" aria-label="单章回忆卡预览"></canvas>
  <small>只导出预览中的这一章。可选照片来自年刊里已勾选的图片。</small>
  <div class="row"><button class="primary" id="chapter-save">保存 PNG</button><button id="chapter-back">返回年刊</button></div></div>`
  document.body.append(card)
  const chapter=el('chapter-id'),pic=el('chapter-pic'),theme=el('chapter-theme')
  ids.forEach(id=>chapter.add(new Option(qs[id],String(id))))
  pictures.forEach(id=>pic.add(new Option('照片 '+(id+1),String(id))))
  pic.disabled=!pictures.length
  theme.value=el('annual-style').value
  const canvas=card.querySelector('canvas')!,g=canvas.getContext('2d')!
  function paint(){
   const id=Number(chapter.value),night=theme.value==='night'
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
   if(pic.value){
    const image=photos[Number(pic.value)]
    const scale=Math.max(900/image.naturalWidth,495/image.naturalHeight)
    const w=900/scale,h=495/scale
    g.drawImage(image,(image.naturalWidth-w)/2,(image.naturalHeight-h)/2,w,h,90,247,900,495)
   }else{
    const sky=g.createLinearGradient(0,247,0,742)
    sky.addColorStop(0,night?'#1c3157':'#efc28f');sky.addColorStop(1,night?'#c89a9a':'#fff1c3')
    g.fillStyle=sky;g.fillRect(90,247,900,495)
    if(night)for(let i=1;i<62;i++){g.fillStyle='#fff2ce';g.fillRect(90+(i*193)%900,249+(i*i*17)%290,3,3)}
    g.fillStyle=night?'#fff5cb':'#c04f2f';g.beginPath();g.arc(695,424,86,0,2*Math.PI);g.fill()
    for(let j=0;j<4;j++){
     g.fillStyle=(night?['#575574','#3b4268','#212e50','#111e36']:['#ce875e','#aa634b','#625650','#324c46'])[j]
     g.beginPath();g.moveTo(90,750)
     for(let x=90;x<=995;x+=5)g.lineTo(x,505+j*61+Math.sin(x/135+j*2)*51+Math.sin(x/47+j)*13)
     g.lineTo(995,750);g.fill()
    }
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
  chapter.onchange=pic.onchange=theme.onchange=paint
  el('chapter-save').onclick=()=>download(canvas.toDataURL(),state.year+'-年度手记-'+(Number(chapter.value)+1)+'.png')
  el('chapter-back').onclick=()=>card.close()
  card.onclose=()=>card.remove()
  card.showModal();paint()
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

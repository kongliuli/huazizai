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
 <div class="row" style="margin:10px 0"><button class="primary" id="annual-save">保存离线年刊</button><button id="annual-print">打印 / 存为 PDF</button></div>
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
  el('annual-save').disabled=!ids.length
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

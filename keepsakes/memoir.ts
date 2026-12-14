// A static edition contains only the explicitly selected stories and cover.
function mountMemoir(){
 const launcher=btn('编排家庭纪念册',openEdition,true)
 launcher.id='edition'
 el('notes').after(launcher)
 const modal=document.createElement('dialog')
 modal.id='edition-modal'
 modal.style.cssText='width:min(94vw,880px);max-width:94vw;max-height:92vh;padding:18px;overflow:auto'
 modal.innerHTML=`<div class="row"><strong>家庭纪念册</strong><button id="edition-close">返回编辑</button></div>
 <p style="font-size:14px">选择要收入的故事。预览和文件会保留所选故事的署名与地点，请确认后再分享。</p>
 <div id="edition-list" style="max-height:18vh;overflow:auto"></div>
 <div class="row" style="margin:12px 0"><button id="edition-save" class="primary">保存离线纪念册</button><button id="edition-print">打印 / 存为 PDF</button></div>
 <iframe title="家庭纪念册预览" style="width:100%;height:48vh;border:1px solid #c4bca8"></iframe>`
 document.body.append(modal)
 const frame=modal.querySelector('iframe')!
 let edition='',sequence=0
 function updateLauncher(){
  launcher.disabled=!state.notes.length
  launcher.textContent=state.notes.length?'编排家庭纪念册 · '+state.notes.length+' 则':'写入故事后可编排纪念册'
 }
 new MutationObserver(updateLauncher).observe(el('notes'),{childList:true})
 updateLauncher()
 function openEdition(){
  const box=el('edition-list')
  box.replaceChildren()
  state.notes.forEach((note,i)=>{
   const label=document.createElement('label'),check=document.createElement('input')
   check.type='checkbox';check.checked=true;check.onchange=preview
   label.style.cssText='display:block;padding:6px;overflow-wrap:anywhere;cursor:pointer'
   check.style.cssText='width:18px;height:18px;vertical-align:middle'
   label.append(check,'　'+(i+1)+'　'+note.slice(0,50)+(note.length>50?'…':''))
   box.append(label)
  })
  modal.showModal()
  modal.scrollTop=0
  preview()
 }
 function preview(){
  const selected=state.notes.filter((_,i)=>el('edition-list').querySelectorAll('input')[i].checked)
  const version=++sequence
  el('edition-print').disabled=true
  el('edition-save').disabled=!selected.length
  edition=selected.length?makeEdition(selected):''
  frame.onload=()=>{
   if(version===sequence&&edition&&frame.contentDocument?.documentElement.dataset.edition===String(version))el('edition-print').disabled=false
  }
  frame.srcdoc=edition?edition.replace('<html lang=', '<html data-edition="'+version+'" lang='):'<p>请至少选一则故事。</p>'
 }
 function makeEdition(notes:string[]){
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
   @page{size:A4;margin:22mm 22mm 24mm}
   @media print{body,section,article{background:white}main{max-width:none}section,article{padding:0;margin:0;break-after:page}
   article:last-child{break-after:auto}img{height:135mm}h1{font-size:32pt}p{font-size:13pt;line-height:1.85}h2,small{break-after:avoid}}
  `
  doc.head.append(style)
  const main=doc.createElement('main')
  doc.body.append(main)
  function line(parent:HTMLElement,tag:string,value:string){
   const node=doc.createElement(tag);node.textContent=value;parent.append(node)
  }
  const cover=doc.createElement('section'),photo=doc.createElement('img')
  photo.alt='家庭纪念册封面';photo.src=preCover.src
  cover.append(photo)
  line(cover,'small','一家人的时光　／　口述故事集')
  line(cover,'h1',state.name.trim()||'我们家的故事')
  line(cover,'p','家庭纪念册 · 共 '+notes.length+' 则')
  main.append(cover)
  notes.forEach((note,i)=>{
   const page=doc.createElement('article')
   line(page,'small','家书　／　'+String(i+1).padStart(2,'0'))
   const split=note.indexOf('说：')
   if(split>0&&split<=33){
    line(page,'h2',note.slice(0,split)+'说')
    line(page,'p',note.slice(split+2))
   }else line(page,'p',note)
   main.append(page)
  })
  return '<!doctype html>'+doc.documentElement.outerHTML
 }
 el('edition-print').onclick=()=>frame.contentWindow?.print()
 el('edition-save').onclick=()=>{
  if(!edition)return
  const url=URL.createObjectURL(new Blob([edition],{type:'text/html;charset=utf-8'}))
  download(url,'家庭纪念册.html')
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 el('edition-close').onclick=()=>modal.close()
 modal.onclose=()=>{sequence++;edition='';frame.srcdoc='';el('edition-list').replaceChildren()}
}
mountMemoir()

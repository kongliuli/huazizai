// A static edition contains only the explicitly selected stories and cover.
function mountMemoir(){
 const launcher=btn('编排家庭纪念册',openEdition,true)
 launcher.id='edition'
 el('notes').after(launcher)
 const modal=document.createElement('dialog')
 modal.id='edition-modal'
 modal.style.cssText='width:min(94vw,880px);max-width:94vw;max-height:92vh;padding:18px;overflow:auto'
 modal.innerHTML=`<div class="row"><strong>家庭纪念册</strong><button id="edition-close">返回编辑</button></div>
 <p style="font-size:14px">每则故事可配一张照片。图片和题注自动保存在本机，备份包含压缩图。取消勾选后，本次纪念册会略过整则故事及配图。</p>
 <div id="edition-list" style="max-height:32vh;overflow:auto"></div>
 <div class="row" style="margin:12px 0"><button id="edition-save" class="primary">保存离线纪念册</button><button id="edition-print">打印 / 存为 PDF</button></div>
 <iframe title="家庭纪念册预览" style="width:100%;height:35vh;border:1px solid #c4bca8"></iframe>`
 document.body.append(modal)
 const frame=modal.querySelector('iframe')!
 const busy=new Set<string>()
 function savePictures(next:typeof state.storyPhotos){
  try{
   const raw=JSON.stringify({...state,storyPhotos:next})
   localStorage.setItem(kind+'-v1',raw)
   state.storyPhotos=next
   return true
  }catch{return false}
 }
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
    if(persist(others())){refresh();preview()}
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
    if(persist(state.storyPhotos.map(x=>x===photo?{...photo,caption:caption.value}:x)))preview()
    else caption.value=photo.caption
   }
   pick.onchange=async()=>{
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
     if(persist([...others(),{note,src,caption:get()?.caption||''}]))refresh()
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
 function preview(){
  const selected=state.notes.filter((_,i)=>el('edition-list').querySelectorAll('input[type=checkbox]')[i].checked)
  const version=++sequence
  if(busy.size){
   edition='';el('edition-save').disabled=el('edition-print').disabled=true
   return
  }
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
   figure{margin:18px 0;break-inside:avoid;border:1px solid #d5c7a9;padding:10px;background:#fffef9}
   figure img{display:block;width:100%;height:auto;max-height:420px;object-fit:contain}
   figcaption{font:15px/1.7 SimSun,serif;text-align:center;color:#65462e;margin-top:9px;overflow-wrap:anywhere}
   @media print{figure img{max-height:95mm}}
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
   const picture=state.storyPhotos.find(photo=>photo.note===note)
   if(picture){
    const figure=doc.createElement('figure'),img=doc.createElement('img')
    img.src=picture.src;img.alt='家书配图'
    figure.append(img)
    if(picture.caption)line(figure,'figcaption',picture.caption)
    page.insertBefore(figure,page.querySelector('p'))
   }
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
 modal.onclose=()=>{busy.clear();sequence++;edition='';frame.srcdoc='';el('edition-list').replaceChildren()}
}
mountMemoir()

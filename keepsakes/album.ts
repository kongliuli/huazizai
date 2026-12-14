function mountPetAlbum(){
 const launch=btn('编排成长纪念册',openAlbum,true)
 launch.id='album'
 el('feature').append(launch)
 const modal=document.createElement('dialog')
 modal.id='album-panel'
 modal.setAttribute('aria-label','成长纪念册')
 modal.style.cssText='width:min(94vw,860px);max-width:94vw;overflow:auto;padding:16px'
 modal.innerHTML=`<div class="row"><strong>成长纪念册</strong><button id="album-close">返回编辑</button></div>
 <p>选择要收录的内容。只使用当前档案，未选的名字、日期、照片和经历不会写进文件。</p>
 <div id="album-list" style="max-height:24vh;overflow:auto"></div>
 <div class="row" style="margin:10px 0"><button class="primary" id="album-save">保存离线纪念册</button><button id="album-print">打印 / 存为 PDF</button></div>
 <iframe title="成长纪念册预览" sandbox="allow-same-origin allow-modals" style="width:100%;height:42vh;border:1px solid #dfcdb6"></iframe>`
 document.body.append(modal)
 const list=el('album-list'),frame=modal.querySelector('iframe')!
 let edition='',version=0,portrait=''
 function openAlbum(){
  list.replaceChildren()
  const choices:{type:string,value:string,detail:string,check:HTMLInputElement}[]=[]
  function option(type:string,value:string,detail=''){
   const label=document.createElement('label'),check=document.createElement('input')
   label.style.cssText='display:flex;align-items:center;gap:8px;padding:7px;overflow-wrap:anywhere;cursor:pointer'
   check.type='checkbox';check.name=type;check.style.cssText='width:18px;height:18px;flex:none'
   label.append(check,[value,detail].join(' '))
   list.append(label)
   choices.push({type,value,detail,check})
  }
  if(state.name.trim())option('name',state.name.trim())
  if(state.date)option('date',state.date,calcPetDays())
  if(photos.length)option('photo','使用当前照片作封面')
  for(const {date,text} of state.milestones)option('event',date,text)
  for(const item of [...state.items,...state.custom])option('badge',item)
  if(!choices.length)return notify('先写下名字、添加照片或记下一段经历。')
  function update(){
   const token=++version
   const selected=choices.filter(x=>x.check.checked)
   edition=''
   el('album-save').disabled=!selected.length
   el('album-print').disabled=true
   if(!selected.length){frame.srcdoc='<p>勾选上方内容，预览你的纪念册。</p>';return}
   const doc=document.implementation.createHTMLDocument('成长纪念册')
   doc.documentElement.lang='zh-CN'
   doc.head.insertAdjacentHTML('afterbegin','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">')
   const style=doc.createElement('style')
   style.textContent=`
    *{box-sizing:border-box}body{margin:0;background:#f5ecdb;color:#38291d;font:17px/1.65 "Microsoft Yahei",sans-serif}
    main{max-width:720px;margin:auto;background:#fffaf0;padding:7%;overflow-wrap:anywhere}
    small,time{letter-spacing:2px;color:#914220;font-size:14px}
    h1,h2{font-family:SimSun,serif;line-height:1.25}
    h1{font-size:clamp(30px,8vw,56px);margin:20px 0}
    img{width:100%;max-height:490px;object-fit:contain;background:#efe3d0;border-radius:120px 120px 6px 6px}
    h2{margin-top:36px;border-top:1px solid #c89569;padding-top:24px;break-after:avoid}
    article{padding:0 0 18px 18px;border-left:2px solid #dec2a0;break-inside:avoid}
    time{display:block}span{display:inline-block;max-width:100%;border:1px solid #c89569;border-radius:22px;padding:4px 14px;margin:4px;break-inside:avoid}
    @page{size:A4;margin:18mm}
    @media print{main,body{padding:0;background:white}header{break-inside:avoid}header:not(:last-child){break-after:page}img{max-height:173mm}article{padding-bottom:9mm}time{font-size:13pt}span{margin:6px;padding:7px 14px}}
   `
   doc.head.append(style)
   const root=doc.createElement('main')
   doc.body.append(root)
   function node(parent:HTMLElement,tag:string,value:string){
    const n=doc.createElement(tag);n.textContent=value;parent.append(n);return n
   }
   const head=node(root,'header','')
   node(head,'small','爪印俱乐部　／　成长纪念册')
   node(head,'h1',selected.find(x=>x.type==='name')?.value||'我们一起长大')
   const date=selected.find(x=>x.type==='date')
   if(date)node(head,'p',date.value+' 相遇 · '+date.detail)
   const img=doc.createElement('img')
   if(selected.some(x=>x.type==='photo')){
    if(!portrait){
     const image=photos[0],cv=document.createElement('canvas')
     cv.width=image.naturalWidth;cv.height=image.naturalHeight
     const ctx=cv.getContext('2d')!
     ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(image,0,0)
     portrait=cv.toDataURL('image/jpeg',.9)
    }
    img.src=portrait
   }else img.src=preCover.src
   img.alt='成长纪念册封面';head.append(img)
   const events=selected.filter(x=>x.type==='event'),badges=selected.filter(x=>x.type==='badge')
   if(events.length)node(root,'h2','那些值得记住的日子')
   events.forEach(x=>{
    const row=node(root,'article','')
    node(row,'time',x.value);row.append(x.detail)
   })
   if(badges.length)node(root,'h2','快乐爪印 · '+badges.length)
   badges.forEach(x=>node(root,'span',x.value))
   edition='<!doctype html>'+doc.documentElement.outerHTML
   frame.onload=()=>{if(token===version&&frame.contentDocument?.documentElement.dataset.version===String(token))el('album-print').disabled=false}
   frame.srcdoc=edition.replace('<html lang=', '<html data-version="'+token+'" lang=')
  }
  list.onchange=update
  modal.showModal();modal.scrollTop=list.scrollTop=0;update()
 }
 el('album-save').onclick=()=>{
  if(!edition)return
  const url=URL.createObjectURL(new Blob([edition],{type:'text/html;charset=utf-8'}))
  download(url,'成长纪念册.html')
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 el('album-print').onclick=()=>frame.contentWindow?.print()
 el('album-close').onclick=()=>modal.close()
 modal.onclose=()=>{version++;edition=portrait='';list.onchange=null;list.replaceChildren();frame.srcdoc=''}
}
mountPetAlbum()

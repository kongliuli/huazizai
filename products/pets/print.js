// All photo decoding and compositing happens in this dialog.
const sheet=document.querySelector('#print')
const canvas=sheet.querySelector('canvas'), ctx=canvas.getContext('2d')
const field=id=>sheet.querySelector('#'+id)
function petName(i){
 if(i===3)return bookPet()
 if(i===1)return '大橘'
 const key=i===2?themeImage(currentTheme(),world):(document.querySelector('.a-athlete img')?.getAttribute('src')?.split('/').pop().split('.')[0]||petCatalog.a?.()[printVariant()]?.art||'')
 if(key==='corgi')return '芝士'
 if(['orange','paw','love','shy'].includes(key))return '大橘'
 if(['gaze','awake','curl','book','sleep','home'].includes(key))return '炭团'
 return '夜泊'
}
let slot,photo,original,prop,revision=0,printReady=false,exportBusy=false,currentFilename=''
function setPrintReady(ready){
 printReady=ready
 const saveEl=field('save')
 if(ready)saveEl.setAttribute('href','#export-png')
 else saveEl.removeAttribute('href')
 field('keep').disabled=!ready||exportBusy
}
function canvasToPngBlob(target){
 return new Promise((resolve,reject)=>target.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG export failed')),'image/png'))
}
function triggerBlobDownload(blob,filename){
 const url=URL.createObjectURL(blob)
 const link=document.createElement('a')
 link.href=url;link.download=filename;link.style.display='none'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function rect(color,x=0,y=0,w=1080,h=1440){
 ctx.fillStyle=color
 ctx.fillRect(x,y,w,h)
}
function words(value,x,y,size,color,font='bold @px "Microsoft YaHei"',align='center',width=950){
 ctx.font=font.replace('@',size)
 ctx.fillStyle=color
 ctx.textAlign=align
 ctx.fillText(value,x,y,width)
}
function paragraph(str,x,y,len,size,ink,leading){
 for(let line of str.match(new RegExp('.{1,'+len+'}','gu'))||[]){
  words(line,x,y,size,ink,'@px KaiTi, serif','left')
  y+=leading
 }
}
function picture(x,y,w,h,cover=false){
 const image=photo||original
 const scale=(cover||photo?Math.max:Math.min)(w/image.width,h/image.height)
 const a=image.width*scale,b=image.height*scale
 ctx.save()
 ctx.beginPath()
 ctx.rect(x,y,w,h)
 ctx.clip()
 ctx.drawImage(image,x+(w-a)/2,y+(h-b)/2,a,b)
 ctx.restore()
}
function printVariant(){
 const node=document.querySelector('.a-arena,.mail')
 return Number(node?.className.match(/(?:a-team-|paper)(\d)/)?.[1]||0)
}
function drawCard(){
 const variant=printVariant()
 if(!original)return
 ctx.setTransform(1,0,0,1,0,0)
 ctx.clearRect(0,0,canvas.width,canvas.height)
 const name=field('nickname').value.trim()||petName(slot)
 const ink='#181e38',paper='#fff7df',red='#b33227'
 const serif='@px Georgia, serif',mono='bold @px monospace'
 if(slot===0){
  rect(ink);rect(['#ffcf32','#ffe9ba','#ffc6b0','#c3db9c','#c3c3ff','#ffd16c'][variant],24,24,1032,1392)
  ctx.save();ctx.rotate(-.24);rect(['#2544ad','#97321a','#943256','#225d48','#433566','#9b203a'][variant],-400,605,1800,640);ctx.restore()
  words(document.querySelector('.a-athlete em').textContent,540,224,202,ink,'italic 1000 @px Arial')
  picture(90,250,900,775)
  rect(ink,45,988,990,380)
  words(name,540,1120,100,'#ffce28')
  const medals=window.medalTitles
  const list=window.cardMedals().map(i=>medals[i])
  words(list.join('   /   '),540,1230,48,paper,undefined,'center',890)
  words('★ '.repeat(list.length)+'   MVP    /    0'+list.length,540,1320,50,'#ffce28',mono)
  rect('#f03c20',80,935,325,84)
  words('NO.  0'+(variant+1),241,995,54,'white',mono)
 }else if(slot===1){
  rect(['#e3a598','#e0a335','#316469','#779579'][variant]);rect(['#fff7e7','#fff3d3','#f2eddc','#eff1db'][variant],32,32,1016,1376)
  words(['Dear you,','Birthday!','Home again','Always'][variant],95,212,113,red,'italic '+serif,'left',450)
  words(petCatalog.b()[variant].title,103,300,37,red,undefined,'left')
  ctx.save();ctx.translate(795,310);ctx.rotate(.095)
  rect('#f8d0b7',-195,-195,390,390);picture(-195,-195,390,390);ctx.restore()
  for(let j=0;j<6;j++)rect('#eacac0',92,635+j*101,895,2)
  const msg=window.letterText().replace(/\s+/g,'')
  const columns=Math.max(16,Math.ceil([...msg].length/6))
  paragraph(msg,108,610,columns,Math.min(53,Math.floor(860/columns)),'#623633',101)
  const note=window.mailPostscript()
  if(note)words('附言　'+note,108,1208,36,red,'@px KaiTi,serif','left',850)
  words('—— '+name,973,1300,56,red,'@px KaiTi,serif','right',820)
  words('♥',135,1310,72,red)
 }else if(slot===2){
  paintTheme(ctx,currentTheme(),world,photo||original,orbitTitle(),currentTheme().name+'   /   主演 '+name,!!photo)
 }else{
  rect('#fff4d9')
  picture(0,0,1080,766,bookPage().full)
  if(prop&&!photo)ctx.drawImage(prop,0,0,1080,766)
  rect('#36564b',66,703,112,130)
  words(chapterNums[page],122,791,60,paper)
  words(bookPage().title,80,945,74,'#383428','bold @px KaiTi,serif','left')
  const body=personalize(bookPage().body,name)
  const cols=Math.max(19,Math.ceil([...body].length/4))
  paragraph(body,85,1050,cols,Math.floor(893/cols),'#47382e',78)
  rect('#966b47',82,1318,912,2)
  words('《'+personalize(reading().title,name)+'》',80,1390,36,'#36564b',undefined,'left',760)
  words('0'+(page+1),990,1390,38,'#36564b',mono,'right')
 }
 if(drag)return
 currentFilename=name+'-'+(slot===2?window.orbitTitle():slot===3?bookPage().title:slot===1?petCatalog.b()[variant].title:petCatalog.a()[variant].title)+'.png'
 field('save').download=currentFilename
 setPrintReady(true)
 field('status').textContent='加入作品夹会在此浏览器保留成品，含图中照片。'
}
async function makePrint(i){
 slot=i
 const request=++revision
 exportBusy=false
 currentFilename=''
 field('nickname').value=petName(i)
 setPrintReady(false)
 field('status').textContent='正在排版…'
 ctx.clearRect(0,0,1080,1440)
 sheet.querySelector('h2').textContent=['我的荣誉卡','我的来信','我的电影海报','我的绘本单页'][i]
 sheet.showModal()
 const img=new Image()
 const art=document.createElement('div')
 art.innerHTML=i===3?bookPicture():i<2?document.querySelector('.stage .poster').outerHTML:poster(i)
 const key=i===1?petCatalog.b()[printVariant()].art:i===2?themeImage(currentTheme(),world):(art.querySelector('img')?.getAttribute('src')?.split('/').pop().split('.')[0]||petCatalog.a?.()[printVariant()]?.art||'')
 const svg=art.querySelector('svg').cloneNode(true)
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg')
 svg.setAttribute('width',720);svg.setAttribute('height',840)
 img.src=window.petArt?.[key]||'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML)
 try{
  let propImage
  if(i===3){
   propImage=new Image()
   propImage.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(bookScenery(volume,page,route))
   await propImage.decode()
  }
  await img.decode()
  if(request!==revision)return
  prop=propImage
  original=img
  drawCard()
  field('status').textContent='仅主动加入作品夹才会保留成品，含图中照片。'
 }catch{field('status').textContent='插画加载失败，请关闭后重试。'}
}
field('save').onclick=async e=>{
 e.preventDefault()
 if(!printReady||exportBusy||!original||drag)return
 const version=revision,filename=currentFilename
 exportBusy=true
 field('keep').disabled=true
 field('save').setAttribute('aria-busy','true')
 try{
  const blob=await canvasToPngBlob(canvas)
  if(version!==revision||!sheet.open)return
  triggerBlobDownload(blob,filename)
 }catch{
  if(version===revision)field('status').textContent='导出 PNG 失败，请重试。'
 }finally{
  exportBusy=false
  field('save').removeAttribute('aria-busy')
  if(version===revision&&printReady&&!drag&&original)field('keep').disabled=false
 }
}
window.exportPrintCard=async()=>{
 if(!printReady||exportBusy||!original||drag)return
 const version=revision,filename=currentFilename
 exportBusy=true
 field('keep').disabled=true
 try{
  const blob=await canvasToPngBlob(canvas)
  if(version!==revision||!sheet.open)return
  await savePetPrint(blob,filename,slot)
  if(version===revision&&sheet.open)field('status').innerHTML='成品已留在这台设备。 <a href="#album" onclick="document.querySelector(\'#print\').close()">查看作品夹 →</a>'
 }catch{
  if(version===revision)field('status').textContent='浏览器未能保存，请直接下载 PNG。'
 }finally{
  exportBusy=false
  if(version===revision&&printReady&&!drag&&original)field('keep').disabled=false
 }
}
field('nickname').oninput=drawCard
field('exit').onclick=()=>sheet.close()
sheet.onclose=()=>{
 revision++;original=photo=null;exportBusy=false;currentFilename=''
 setPrintReady(false)
 field('nickname').value=''
 ctx.clearRect(0,0,1080,1440)
}

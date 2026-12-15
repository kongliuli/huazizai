// The frame is the same resolution as its final position in the PNG.
let sourcePhoto,drag,photoRequest=0,cropFrame=0
const frames=[[900,775],[390,390],[660,660],[1080,766]]
const ranges=['scale','horizontal','vertical']
function forgetPhoto(){
 photoRequest++;sourcePhoto=photo=drag=null
 cancelAnimationFrame(cropFrame)
 canvas.classList.remove('movable')
 field('framing').hidden=true
}
function centerPhoto(){
 ranges.forEach((key,i)=>field(key).value=i?50:100)
 paintCrop()
}
function paintCrop(){
 if(!sourcePhoto)return
 const [w,h]=frames[slot],im=sourcePhoto
 const zoom=Math.max(w/im.width,h/im.height)*field('scale').value/100
 const sw=w/zoom,sh=h/zoom
 const dx=(im.width-sw)*field('horizontal').value/100
 const dy=(im.height-sh)*field('vertical').value/100
 if(!photo){
  photo=document.createElement('canvas')
  photo.width=w;photo.height=h
 }
 const g=photo.getContext('2d')
 g.clearRect(0,0,w,h)
 g.drawImage(im,dx,dy,sw,sh,0,0,w,h)
 field('ratio').textContent=field('scale').value+'%'
 drawCard()
}
function moveFrame(){
 cancelAnimationFrame(cropFrame)
 cropFrame=requestAnimationFrame(paintCrop)
}
for(const key of ranges)field(key).oninput=moveFrame
field('recenter').onclick=centerPhoto
canvas.onpointerdown=e=>{
 if(!sourcePhoto||drag||e.button!==0)return
 const {width,height}=canvas.getBoundingClientRect()
 const [w,h]=frames[slot]
 const z=Math.max(w/sourcePhoto.width,h/sourcePhoto.height)*field('scale').value/100
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:+field('horizontal').value,top:+field('vertical').value,
  dx:(sourcePhoto.width*z-w)*width/1080,dy:(sourcePhoto.height*z-h)*height/1440}
 field('save').removeAttribute('href')
 field('keep').disabled=true
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 const angle=slot===1?0.095:0
 if(drag.dx>.01)field('horizontal').value=drag.left-100*(dx*Math.cos(angle)+dy*Math.sin(angle))/drag.dx
 if(drag.dy>.01)field('vertical').value=drag.top-100*(dy*Math.cos(angle)-dx*Math.sin(angle))/drag.dy
 moveFrame()
}
canvas.onlostpointercapture=()=>{if(drag){drag=null;cancelAnimationFrame(cropFrame);paintCrop()}}
field('photo').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 const ticket=++photoRequest
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=url
  await img.decode()
  if(ticket!==photoRequest)return
  sourcePhoto=img
  field('framing').hidden=false
  canvas.classList.add('movable')
  centerPhoto()
  field('status').textContent='已居中裁切。可拖动照片，加入作品夹会保留含照片的成品。'
 }catch{
  if(ticket===photoRequest)field('status').textContent='照片无法读取，已保留原图。请尝试 JPG、PNG 或 WebP。'
 }finally{URL.revokeObjectURL(url)}
}
field('restore').onclick=()=>{forgetPhoto();drawCard();field('status').textContent='已恢复示例插画。'}
sheet.addEventListener('close',forgetPhoto)

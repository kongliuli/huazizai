// All photo decoding and compositing happens in this dialog.
const sheet=document.querySelector('#print')
const canvas=sheet.querySelector('canvas'), ctx=canvas.getContext('2d')
const field=id=>sheet.querySelector('#'+id)
const defaults=['芝士','大橘','夜泊','炭团']
let slot,photo,original,revision=0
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
function drawCard(){
 if(!original)return
 const name=field('nickname').value.trim()||defaults[slot]
 const ink='#181e38',paper='#fff7df',red='#b33227'
 const serif='@px Georgia, serif',mono='bold @px monospace'
 if(slot===0){
  rect(ink);rect('#ffcf32',24,24,1032,1392)
  ctx.save();ctx.rotate(-.24);rect('#2544ad',-400,605,1800,640);ctx.restore()
  words('ALL  STAR',540,224,202,paper,'italic 1000 @px Arial')
  picture(90,250,900,775)
  rect(ink,45,988,990,380)
  words(name,540,1120,100,'#ffce28')
  const medals=window.medalTitles
  const list=[...earned].slice(-3).map(i=>medals[i])
  words(list.join('   /   '),540,1230,48,paper,undefined,'center',890)
  words('★ '.repeat(list.length)+'   MVP    /    0'+list.length,540,1320,50,'#ffce28',mono)
  rect('#f03c20',80,935,325,84)
  words('NO.  07',241,995,54,'white',mono)
 }else if(slot===1){
  rect('#e3a598');rect('#fff7e7',32,32,1016,1376)
  words('Dear you,',95,212,113,red,'italic '+serif,'left',450)
  words('一封来自毛孩子的信',103,300,37,red,undefined,'left')
  ctx.save();ctx.translate(795,310);ctx.rotate(.095)
  rect('#f8d0b7',-195,-195,390,390);picture(-195,-195,390,390);ctx.restore()
  for(let j=0;j<6;j++)rect('#eacac0',92,635+j*101,895,2)
  const msg=window.letterText().replace(/\s+/g,'')
  const columns=Math.max(16,Math.ceil([...msg].length/6))
  paragraph(msg,108,610,columns,Math.min(53,Math.floor(860/columns)),'#623633',101)
  words('—— '+name,973,1280,56,red,'@px KaiTi,serif','right',820)
  words('♥',135,1310,72,red)
 }else if(slot===2){
  const glow=['#8edaff','#f1a4e6','#65ffdd'][world]
  const gradient=ctx.createRadialGradient(540,650,20,540,650,755)
  gradient.addColorStop(0,glow);gradient.addColorStop(.63,['#133678','#5f235b','#03585e'][world]);gradient.addColorStop(1,'#050b1c')
  rect(gradient)
  for(let j=0;j<430;j++)rect('#ffffffaa',(j*829)%1080,(j*j*97)%1440,j%4,j%4)
  words(['LUNA','IRIS','TIDE'][world],540,250,256,glow,serif)

  ctx.strokeStyle=glow;ctx.lineWidth=4
  for(let j=0;j<=world+1;j++){
   ctx.beginPath();ctx.ellipse(540,680,398+j*124,398-j*85,[-.52,.66,-.15][world],0,2*Math.PI);ctx.stroke()
  }
  ctx.save();ctx.beginPath();ctx.arc(540,680,395,0,2*Math.PI);ctx.clip()
  picture(145,285,790,790);ctx.restore()
  words(window.orbitTitle(),540,1210,78,'white')
  words('主演  /  '+name,540,1324,38,glow)
 }else{
  rect('#fff4d9')
  picture(0,0,1080,766,bookPage().full)
  rect('#36564b',66,703,112,130)
  words(chapterNums[page],122,791,60,paper)
  words(bookPage().title,80,945,74,'#383428','bold @px KaiTi,serif','left')
  paragraph(bookPage().body,85,1050,19,47,'#47382e',78)
  rect('#966b47',82,1318,912,2)
  words('《'+name+'住下来》',80,1390,36,'#36564b',undefined,'left',760)
  words('0'+(page+1),990,1390,38,'#36564b',mono,'right')
 }
 field('save').download=name+'-'+(slot===2?window.orbitTitle():slot===3?bookPage().title:names[slot])+'.png'
 field('save').href=canvas.toDataURL('image/png')
}
async function makePrint(i){
 slot=i
 const request=++revision
 field('nickname').value=defaults[i]
 field('save').removeAttribute('href')
 field('status').textContent='正在排版…'
 ctx.clearRect(0,0,1080,1440)
 sheet.querySelector('h2').textContent=['我的荣誉卡','我的来信','我的电影海报','我的绘本单页'][i]
 sheet.showModal()
 const img=new Image()
 const art=document.createElement('div')
 art.innerHTML=i===3?bookPicture():poster(i)
 const key=art.querySelector('img')?.getAttribute('src').split('/').pop().split('.')[0]
 const svg=art.querySelector('svg').cloneNode(true)
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg')
 svg.setAttribute('width',720);svg.setAttribute('height',840)
 img.src=window.petArt?.[key]||'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML)
 try{
  await img.decode()
  if(request!==revision)return
  original=img
  drawCard()
  field('status').textContent='照片仅在本页处理，关闭后清除。'
 }catch{field('status').textContent='插画加载失败，请关闭后重试。'}
}
field('nickname').oninput=drawCard
field('photo').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 const request=revision
 const url=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=url
  await img.decode()
  if(request!==revision)return
  photo=img;drawCard()
  field('status').textContent='照片已居中裁切，仅在本页处理。'
 }catch{field('status').textContent='无法读取照片，请尝试 JPG、PNG 或 WebP。'}
 finally{URL.revokeObjectURL(url)}
}
field('restore').onclick=()=>{photo=null;drawCard();field('status').textContent='已恢复示例插画。'}
field('exit').onclick=()=>sheet.close()
sheet.onclose=()=>{
 revision++;original=photo=null
 field('save').removeAttribute('href')
 field('nickname').value=''
 ctx.clearRect(0,0,1080,1440)
}

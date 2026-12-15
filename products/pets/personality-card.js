// One self-contained canvas. All imagery is either supplied by the caller or drawn here.
window.drawPersonality=(canvas,model,photo)=>{
  canvas.width=1080
  canvas.height=1440
  const g=canvas.getContext('2d')
  const schemes={
    space:['#14254c','#587bbe','#ffce77'],spell:['#432354','#9163aa','#ffe9a7'],
    clue:['#332435','#88604f','#fcd588'],canal:['#15434a','#619c97','#ffcf85'],
    garageband:['#312249','#cb495d','#ffdf76'],railtrip:['#0f415a','#4d8d99','#fdb15f'],
    campus:['#153e39','#509374','#f6cb76'],bakery:['#6c3729','#d7895d','#fff0af'],
    court:['#782b37','#cb5941','#ffd477'],wuxia:['#243a41','#73978d','#efc499'],
    wilds:['#293951','#389090','#ffe6a5'],clockwork:['#403238','#8d6445','#f6c275']
  }
  const [base,tone,gold]=schemes[model.theme]||schemes.space
  const cream='#fff6df', ink='#212037', white='#fff9eb', dog=model.species==='dog'
  const [location,prop,action,mark]=model.details||[]
  const join=(...args)=>args.filter(Boolean).join(' · ')
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  function ellipse(x,y,a,b,c,angle=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,angle,0,2*Math.PI);g.fill()
  }
  const path=(d,fill,stroke,w=5)=>{
    const p=new Path2D(d)
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
  }
  function text(value,x,y,size,color,width=944,align='left',family='"Microsoft YaHei",sans-serif',weight=700){
    if(!value)return
    const s=String(value).trim().replace(/\s+/g,' ')
    g.textBaseline='middle';g.textAlign=align;g.fillStyle=color
    g.font=weight+' '+size+'px '+family
    const fit=Math.max(.65,Math.min(1,width/g.measureText(s).width))
    g.font=weight+' '+Math.floor(size*fit)+'px '+family
    g.fillText(s,x,y,width)
  }
  function landscape(){
    const night=g.createLinearGradient(0,230,0,1010)
    night.addColorStop(0,base);night.addColorStop(.75,tone);night.addColorStop(1,gold)
    rect(0,225,1080,820,night)
    for(let j=0;j<70;j++){
      const x=53+(j*487+j*j*11)%967,y=250+(j*233+j*j*31)%480,r=j%5+1
      ellipse(x,y,r,r,white)
      if(j%6===0){rect(x-r*3,y-1,6*r,2,gold);rect(x-1,y-r*3,2,r*6,gold)}
    }
    ellipse(542,644,334,334,gold)
    if(['space','spell','wilds'].includes(model.theme)){
      g.beginPath();g.ellipse(540,649,542,130,-.46,0,2*Math.PI)
      g.strokeStyle=white;g.lineWidth=5;g.stroke()
      ellipse(895,354,59,59,tone);ellipse(908,337,39,40,gold)
      ellipse(155,623,39,39,gold)
    }else if(['wuxia','court','canal'].includes(model.theme)){
      path('M0 510L240 710L354 540L745 813L964 487L1080 616V1040H0Z',tone)
      for(const x of [134,931]){
        rect(x,227,6,211,base);ellipse(x,471,49,70,'#e76647')
        ellipse(x,471,26,70,gold);rect(x-35,400,70,11,base)
        rect(x-35,531,70,11,base);rect(x-6,542,12,46,'#e76647')
      }
    }else{
      for(let i=0;i<10;i++){
        const x=15+i*108,y=635+(i*227)%196
        rect(x,y,102,410,base)
        for(let k=0;k<6;k++)rect(x+15+k%2*45,y+15+Math.floor(k/2)*41,22,22,k%3?gold:tone)
      }
      path('M0 260Q540 550 1080 260',null,ink,6)
      for(let k=0;k<11;k++)ellipse(60+k*96,306+110*Math.sin(k*Math.PI/10),11,17,gold)
    }
    path('M0 887Q226 836 534 897T1080 864V1040H0Z',base)
    for(let i=0;i<10;i++)ellipse(75+i*104,949+(i*63)%59,41,4,tone)
  }
  function portrait(){
    const f=model.fur||''
    const fur=/黑|墨/.test(f)?'#383342':/灰|蓝|银/.test(f)?'#969bab':/白|雪/.test(f)?'#f8e5c7':/棕|巧克力/.test(f)?'#ab6d4a':'#e6984d'
    const shade=/黑|墨/.test(f)?'#665566':/灰|蓝|银/.test(f)?'#55596e':'#a45233'
    const low=/趴|下巴/.test(action)
    g.save();g.translate(540,low?728:649)
    const tail='M135 237C360 269 282 101 396 66'
    path(tail,null,fur,67)
    if(mark==='尾尖白')path('M354 91Q369 74 396 66',null,white,67)
    if(mark==='尾巴有圈')path('M297 162L334 197M323 114L364 147',null,shade,26)
    ellipse(0,231,193,167,fur)
    ellipse(0,238,113,151,white)
    if(!low){
      path('M-175 151L84 285L158 145Z',tone,base)
      ellipse(0,207,32,32,gold);ellipse(0,208,15,15,base)
    }
    g.save()
    if(/歪头/.test(action))g.rotate(-.16)
    for(const side of [-1,1]){
      g.save();g.scale(side,1)
      if(dog){
        path('M116 -150Q193 -217 273 -85C338 44 268 148 219 126Q184 102 157 13Z',shade)
        if(side===1&&mark==='一只耳朵折着')path('M125 -160Q276 -222 263 -56L174 -71Z',fur)
      }else{
        path('M65 -121Q196 -284 214 -222L222 -19Z',fur)
        path('M120 -117L196 -198L199 -68Z','#ec9789')
      }
      g.restore()
    }
    ellipse(0,0,226,dog?195:180,fur)
    if(!dog){
      for(const x of [-53,0,53])ellipse(x,-140,15,36,shade,x*.003)
    }
    ellipse(0,94,128,80,white)
    for(const side of [-1,1]){
      g.save();g.scale(side,1)
      if(dog)ellipse(97,-36,68,82,shade,-.27)
      if(mark==='眉毛两点')ellipse(105,-94,25,13,white,.2)
      ellipse(94,-15,42,49,dog?white:'#ffdd80')
      ellipse(90,-16,dog?36:26,43,ink)
      ellipse(79,-35,10,12,white)
      ellipse(153,50,29,11,'#ec8879')
      path('M0 62Q16 100 47 77',null,ink,7)
      if(!dog)path('M172 45L263 23M170 64L268 76',null,ink,5)
      g.restore()
    }
    path('M-34 36Q0 20 34 36Q31 58 0 67Q-33 54 -34 36Z',dog?ink:'#ae5752')
    if(mark==='鼻尖小点')ellipse(11,42,7,7,ink)
    if(dog)path('M-24 88Q0 106 24 88Q25 145 0 143Q-25 141 -24 88Z','#e88077')
    g.restore()
    for(const side of [-1,1])ellipse(side*137,low?195:277,71,45,mark==='白袜子'?white:fur)
    g.restore()
    if(/球/.test(prop)){
      ellipse(226,919,65,65,'#c9de58')
      path('M171 888Q237 857 214 970M252 864Q230 923 278 950',null,white,8)
    }else if(/纸箱/.test(prop)){
      path('M256 864H830L805 1037H274Z','#c58650')
      path('M256 864L205 904H518L540 864L567 904H870L830 864Z','#edbe7c')
    }else if(/抱枕|布偶/.test(prop)){
      ellipse(229,917,83,55,gold,.18)
      path('M172 919L120 871L113 940Z',gold);ellipse(264,904,7,7,ink)
    }
  }
  g.lineJoin='round';g.lineCap='round'
  rect(0,0,1080,1440,cream)
  text(model.name,56,63,43,base,591)
  text(model.caption||(model.ai?'AI 插画':'本地预览'),1022,64,30,base,267,'right')
  text(model.job,53,154,83,base,591)
  text(model.role,1022,155,51,base,367,'right','KaiTi,serif')
  g.save()
  g.beginPath();g.roundRect(42,228,996,817,42);g.clip()
  landscape()
  const width=photo?.naturalWidth||photo?.width,height=photo?.naturalHeight||photo?.height
  if(width&&height){
    const scale=Math.min(996/width,817/height)
    g.drawImage(photo,540-width*scale/2,636.5-height*scale/2,width*scale,height*scale)
  }else portrait()
  g.restore()
  text(join(model.place,model.scene),540,1090,37,base,966,'center')
  if(model.line)text('“'+model.line+'”',540,1172,53,ink,971,'center','KaiTi,serif')
  const clues=(model.evidence||[]).filter(Boolean).slice(0,2)
  const details=join(location,prop,action,mark)
  if(clues.length||details)rect(60,1225,960,2,tone)
  clues.forEach((s,i)=>text(s,62,1267+48*i,30,base,954,'left','"Microsoft YaHei",sans-serif',500))
  text(details,62,1384,31,base)
}

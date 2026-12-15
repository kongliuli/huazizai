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
    const fit=Math.max(.79,Math.min(1,width/g.measureText(s).width))
    g.font=weight+' '+Math.floor(size*fit)+'px '+family
    let line=s
    if(g.measureText(line).width>width){
      const chars=Array.from(s)
      while(chars.length&&g.measureText(chars.join('')+'…').width>width)chars.pop()
      line=chars.join('')+'…'
    }
    g.fillText(line,x,y)
  }
  const site=model.place
  function at(x,y,fn,angle=0,scale=1){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);fn();g.restore()
  }
  function star(x,y,r,c){
    at(x,y,()=>path('M0 -45L12 -14L47 -12L21 9L28 43L0 25L-28 43L-21 9L-47 -12L-12 -14Z',c),.14,r/45)
  }
  function gear(x,y,s){
    at(x,y,()=>{
      for(let j=0;j<12;j++){
        g.rotate(Math.PI/6);rect(-14,-104,28,42,gold)
      }
      ellipse(0,0,83,83,gold);ellipse(0,0,63,63,base)
      for(let j=0;j<6;j++){
        g.rotate(Math.PI/3);rect(-8,-70,16,80,gold)
      }
      ellipse(0,0,23,23,gold);ellipse(0,0,10,10,tone)
    },.2,s)
  }
  function bookshelf(){
    for(let y=290;y<970;y+=146){
      for(let x=45;x<1040;x+=52){
        const h=88+(x+y*3)%44
        rect(x,y+133-h,47,h,[gold,tone,base,'#b35144','#53776a'][(x+y)%5])
        rect(x+3,y+154-h,40,5,cream)
      }
      rect(0,y+128,1080,21,ink)
    }
    ellipse(540,603,337,336,gold)
  }
  function stageBack(){
    switch(site){
      case '风塔':
        for(let k=0;k<3;k++)at(61,437+k*78,()=>path('M0 0 Q60 26 126 -46 C186 -108 111 -150 113 -98',null,white,8),-.18)
        path('M825 841L872 490H986L1017 841Z',cream)
        path('M839 510L928 279L1023 510Z',tone,gold,8)
        rect(914,549,36,74,base);star(929,285,32,gold)
        break
      case '书阁':case '临河书铺':
        bookshelf()
        if(site==='书阁'){
          for(let j=0;j<5;j++)star(113+215*j,341+(j%2)*72,j%2?32:48,white)
        }else{
          rect(88,261,236,460,base);rect(105,279,201,421,tone)
          ellipse(204,392,76,76,gold);rect(196,277,16,435,base);rect(97,435,221,14,base)
        }
        break
      case '剧场':
        for(const flip of [-1,1]){
          g.save();g.translate(540,0);g.scale(flip,1)
          path('M0 217Q153 486 360 679Q295 786 248 1050H538V200Z','#98223b')
          for(let k=0;k<4;k++)at(0,0,()=>path('M'+(110+k*110)+' 218Q270 498 394 679Q352 832 335 1050',null,'#ca4255',24))
          path('M335 649L519 631L500 682L348 696Z',gold);ellipse(366,687,35,35,gold)
          g.restore()
        }
        break
      case '归墟湾':
        for(let y=717;y<=1000;y+=92){
          at(0,y,()=>path('M0 41Q100 -35 140 -64Q235 -93 228 -19Q180 -47 195 -8Q256 80 449 0Q740 -70 938 0L1080 -51V360H0Z',y===809?tone:base,white,6))
        }
        for(let j=0;j<5;j++)star(106+j*210,388+(j%2)*53,42,gold)
        break
      case '听雨客栈':
        for(let j=0;j<51;j++){
          const x=34+(j*283)%1001,y=288+(j*159)%584
          path('M'+x+' '+y+'l-23 52',null,'#c7e4dc',5)
        }
        path('M0 305Q490 382 1080 298V210H0Z',ink)
        for(let j=0;j<12;j++)ellipse(54+j*92,297+39*Math.sin(j*.28),46,27,base)
        break
      case '始发站':case '车站':
        path('M46 299H1034M46 316H1034M130 876V409L240 304M929 876V409L832 304',null,ink,16)
        ellipse(896,383,96,96,base);ellipse(896,383,80,80,white)
        path('M895 330V383L934 398',null,ink,10)
        if(site==='车站'){
          gear(132,581,.86)
          for(let i=0;i<4;i++)ellipse(793+i*34,527+i*39,55-i*6,41-i*3,'#ffeaca')
          path('M830 658H994L968 725V836H862V725Z',base,gold,8)
        }
        else{
          rect(64,429,179,100,gold)
          path('M95 479H204L175 454M204 479L175 503',null,base,13)
        }
        break
      case '工坊':
        gear(941,535,1.34);gear(140,616,1.17);gear(295,400,.86)
        star(776,420,48,gold);star(137,400,30,gold)
        break
      case '操场':
        rect(0,736,1080,310,'#a64638')
        for(let i=0;i<6;i++)path('M540 687L'+(500+i*610-1475)+' 1050',null,cream,9)
        for(const x of [102,931]){
          rect(x,355,11,398,white)
          path('M'+x+' 355l117 55l-117 55Z','#e05438')
        }
        break
      case '橱窗':case '面包店':
        for(let j=0;j<11;j++){
          const c=j%2?cream:'#c54135'
          rect(j*100,217,100,113,c)
          ellipse(j*100+50,329,50,43,c)
        }
        for(const x of [156,917]){
          rect(x-9,372,18,467,base)
          rect(x-104,511,208,14,base)
        }
        break
      case '屋顶舞台':
        for(const x of [169,911]){
          rect(x-97,604,194,318,ink)
          for(const y of [683,831]){
            ellipse(x,y,67,67,tone);ellipse(x,y,47,47,base);ellipse(x,y,24,24,gold)
          }
          at(x,490,()=>path('M-28 31V-61L57 -77V12Q35 47 15 25Q1 3 38 -3V-46L-9 -37V36Q-25 75 -51 48Q-68 29 -28 31Z',gold),x<540?-.3:.25)
        }
        break
    }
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
    stageBack()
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
    else if(!action)g.rotate((['风塔','面包店','车站','屋顶舞台','操场'].includes(site)?1:-1)*.075)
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
    if(site==='月背'){
      g.beginPath();g.arc(0,-29,294,0,Math.PI*2)
      g.strokeStyle=white;g.lineWidth=13;g.stroke()
      path('M-249 -127Q-221 -214 -140 -257',null,white,18)
      for(const x of [-292,292]){
        ellipse(x,-17,38,66,'#fa7553')
        ellipse(x,-17,23,45,cream)
      }
    }else if(site==='风塔'){
      path('M-143 -145L-40 -327L80 -280L50 -245L105 -158Z',base)
      ellipse(-14,-149,188,27,base);star(-22,-222,38,gold)
    }else if(site==='屋顶舞台'){
      path('M-223 11C-292 -289 286 -289 224 1',null,ink,29)
      for(const x of [-234,234]){
        ellipse(x,1,43,86,ink)
        ellipse(x,2,32,70,gold)
      }
    }else if(site==='橱窗'){
      ellipse(-9,-208,92,56,white);ellipse(-71,-189,54,47,white);ellipse(49,-185,48,51,white)
      rect(-97,-185,167,58,white);rect(-97,-146,167,16,'#c3513c')
    }else if(['车站','始发站'].includes(site)){
      path('M-103 -153L-142 -206Q0 -280 142 -206L103 -153Z',base,gold,6)
      ellipse(0,-150,125,22,ink);star(0,-190,28,gold)
    }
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
    switch(site){
      case '书阁':case '临河书铺':
        path('M257 884Q407 844 540 907Q663 844 813 884V1038Q666 990 540 1043Q406 986 257 1038Z',cream,ink,7)
        path('M540 907V1040M302 920L473 933M302 960L473 973M602 925L749 914M602 968L749 946',null,tone,6)
        if(site==='书阁')star(777,788,58,gold)
        break
      case '面包店':
        path('M297 862L414 1012',null,'#773e2a',41)
        ellipse(216,768,112,112,gold);ellipse(216,768,99,99,cream)
        path('M150 766L194 707L275 733L246 826L174 812Z','#d48447')
        star(266,711,42,'#ffc040')
        break
      case '橱窗':
        rect(0,973,1080,80,'#915337')
        ellipse(823,948,99,27,ink);ellipse(823,886,14,28,base)
        path('M737 938C740 806 910 806 909 938Z',gold,base,5)
        path('M751 858L712 825M825 807V766M897 851L931 814',null,white,8)
        break
      case '乌篷船':
        path('M103 858Q548 1015 1060 868L897 1045H239Z','#803e30',gold,9)
        path('M916 655L686 1042',null,'#aa7145',29)
        break
      case '长明殿':
        for(const x of [174,894]){
          rect(x-8,813,16,132,gold);ellipse(x,942,64,16,gold)
          path('M'+(x-64)+' 795q64 139 128 0Z',gold,base,5)
          at(x,783,()=>path('M0 -113C-4 -71 -62 -26 -8 7Q56 18 0 -113Z',white))
        }
        break
      case '操场':
        ellipse(814,923,99,99,white)
        path('M794 882L848 898L844 951L788 969L755 921Z',ink)
        path('M794 882L779 831M848 898L901 883M844 951L879 996M788 969L774 1011M755 921L720 928',null,ink,7)
        break
      case '工坊':
        path('M694 979C969 897 707 880 838 832C1007 791 741 740 871 699',null,white,12)
        star(873,660,89,gold)
        break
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
  const width=photo?.naturalWidth||photo?.width,height=photo?.naturalHeight||photo?.height
  if(width&&height){
    // Keep all four image corners clear of the rounded outer frame.
    rect(42,228,996,817,base)
    const scale=Math.min(962/width,783/height)
    g.drawImage(photo,540-width*scale/2,636.5-height*scale/2,width*scale,height*scale)
  }else{landscape();portrait()}
  g.restore()
  text(join(model.place,model.scene),540,1090,37,base,966,'center')
  if(model.line)text('“'+model.line+'”',540,1172,53,ink,971,'center','KaiTi,serif')
  const clues=(model.evidence||[]).filter(Boolean).slice(0,2)
  const details=join(location,prop,action,mark)
  if(clues.length||details)rect(60,1225,960,2,tone)
  clues.forEach((s,i)=>text(s,62,1267+48*i,30,base,954,'left','"Microsoft YaHei",sans-serif',500))
  text(details,62,1384,31,base)
}

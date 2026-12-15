window.bonuses.c=(g,theme)=>{
  const {log}=window.tripRecord(theme)
  const total=theme.routes.reduce((n,r)=>n+r.choices.length,0)
  const [base,foil]=palettes[theme.skin]
  const paper='#fff5dc',ink='#242d3b',faded='#73695b',green='#186659',red='#993827'
  const serial=String(petThemes.indexOf(theme)+1).padStart(2,'0')
  const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const label=(str,x,y,size,color,max=930,align='left',face='"Microsoft YaHei",sans-serif')=>{
    g.fillStyle=color
    g.textAlign=align
    g.font='bold '+size+'px '+face
    g.fillText(str,x,y,max)
  }
  const ring=(x,y,r,color,width=2)=>{
    g.strokeStyle=color;g.lineWidth=width
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.stroke()
  }
  g.save()
  g.textBaseline='middle'
  fill(base,0,0,1080,1440)
  g.strokeStyle=foil;g.lineWidth=3;g.strokeRect(26,26,1028,1388)
  g.save()
  g.globalAlpha=.10
  for(let j=0;j<16;j++)ring(795+j*6,209,106+j*14,foil)
  g.restore()
  label('探索护照',84,99,46,foil)
  label('PASSPORT    /    VOL. '+serial,990,99,30,foil,480,'right','monospace')
  label(theme.name,80,224,101,foil,680)
  label(theme.mark+'  ·  '+theme.tag,87,331,36,foil,540)
  for(let j=0;j<total;j++){
    const x=872+98*Math.cos(j*Math.PI/3),y=235+98*Math.sin(j*Math.PI/3)
    ring(x,y,13,foil,3)
    if(log.has(j)){g.fillStyle=foil;g.fill()}
  }
  ring(872,235,72,foil,4)
  label(log.size+'/'+total,872,237,46,foil,126,'center','Georgia')
  fill(paper,56,407,968,833)
  label('旅程签注',98,474,37,ink)
  label('路线 A',534,474,32,faded,220,'center')
  label('路线 B',842,474,32,faded,220,'center')
  theme.routes.forEach((route,n)=>{
    const y=640+n*232
    g.strokeStyle='#af9877';g.lineWidth=2;g.setLineDash([12,8])
    g.beginPath();g.moveTo(96,y-111);g.lineTo(984,y-111);g.stroke();g.setLineDash([])
    label('0'+(n+1)+' / '+route.mark,97,y-48,27,faded,253,'left','monospace')
    label(route.place,96,y+21,50,ink,252)
    route.choices.forEach((choice,j)=>{
      const earned=log.has(n*2+j),color=earned?(j?green:red):faded
      g.save()
      g.translate(534+308*j,y)
      g.rotate(earned?(j ? .063 : -.064):0)
      if(!earned)g.setLineDash([9,9])
      g.strokeStyle=color;g.lineWidth=earned?5:2
      g.strokeRect(-137,-75,274,150)
      if(earned)g.strokeRect(-128,-66,256,132)
      label(earned?'已签注':'待探索',0,-32,25,color,180,'center')
      label(earned?choice[1]:'·  ·  ·',0,20,35,color,234,'center')
      g.restore()
    })
  })
  const visited=theme.routes.filter((_,i)=>log.has(2*i)||log.has(2*i+1)).length
  label(log.size===total?'全线抵达，六种身份已集齐':'已到访 '+visited+' 站，收藏 '+log.size+' 种身份',80,1326,39,foil,690)
  label('PW–'+serial+'–0'+log.size,995,1326,32,foil,234,'right','monospace')
  g.restore()
}

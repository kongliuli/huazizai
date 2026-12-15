(() => {
 const clubs=[
  ['#102557','#2751ae','#ffd343','LEAGUE','决赛日','把今天最快的那一步，留给欢呼声。'],
  ['#5b2116','#ab3421','#ffcf72','BISTRO','庆功宴','主厨留了头一排，开饭铃一响就入席。'],
  ['#561434','#9b315f','#ffbda7','TOGETHER','拥抱日','这个位置，刚好坐得下你和它。'],
  ['#113930','#20634e','#d3ec87','TRAIL','探险季','下一站，沿着爪印去找地图外的风景。'],
  ['#242047','#51489b','#c9c0ff','MOON','好梦夜','月亮把第一排留给了做梦的选手。'],
  ['#471323','#931e47','#ffcb7d','SHOWTIME','首演夜','灯光亮起，小演员今天压轴登场。']
 ]
 window.bonuses.a=(g,theme)=>{
  const id=Number(theme.id), no=String(id+1).padStart(2,'0')
  const [ink,hue,accent,label,event,caption]=clubs[id]
  const paper='#fff3d6'
  const line=(x,y,a,b,width,color)=>{
   g.beginPath();g.moveTo(x,y);g.lineTo(a,b)
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  const text=(str,x,y,size,color,face='bold @px "Microsoft YaHei"',limit=770)=>{
   g.font=face.replace('@',size);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
   g.fillText(str,x,y,limit)
  }
  const disc=(x,y,r,color)=>{
   g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  const star=(x,y,r,color)=>{
   g.beginPath()
   for(let i=0;i<10;i++){
    const t=i*Math.PI/5, d=i%2?r*.47:r
    g.lineTo(x+Math.sin(t)*d,y-Math.cos(t)*d)
   }
   g.closePath();g.fillStyle=color;g.fill()
  }
  const ticket=()=>{
   g.beginPath()
   g.moveTo(142,73);g.lineTo(938,73);g.arcTo(982,73,982,117,44)
   g.lineTo(982,998);g.arc(982,1040,42,-Math.PI/2,Math.PI/2,true)
   g.lineTo(982,1323);g.arcTo(982,1367,938,1367,44)
   g.lineTo(142,1367);g.arcTo(98,1367,98,1323,44)
   g.lineTo(98,1082);g.arc(98,1040,42,Math.PI/2,Math.PI*1.5,true)
   g.lineTo(98,117);g.arcTo(98,73,142,73,44);g.closePath()
  }
  g.save()
  g.fillStyle=ink;g.fillRect(0,0,1080,1440)
  for(let j=-1440;j<1100;j+=42)line(j,0,j+1440,1440,5,hue)
  g.save();g.shadowBlur=42;g.shadowColor='#0009';g.shadowOffsetY=22
  ticket();g.fillStyle=paper;g.fill();g.restore()
  ticket();g.clip()
  g.fillStyle=accent;g.fillRect(98,73,884,122)
  text('PAW   CLUB    /    '+label+'    •    0'+(id+1),540,135,36,ink,'bold @px monospace')
  for(const x of [160,920])star(x,134,23,ink)
  line(98,195,982,195,7,ink)
  text('冠军门票',540,302,138,ink)
  text(theme.title+'　/　'+event,540,416,43,hue)
  g.save()
  g.beginPath();g.rect(98,467,884,381);g.clip()
  g.fillStyle=hue;g.fillRect(98,467,884,381)
  for(let k=0;k<38;k++){
   g.save();g.translate(540,658);g.rotate(k*2*Math.PI/38)
   g.fillStyle=ink;g.beginPath();g.moveTo(0,0);g.lineTo(-27,520);g.lineTo(27,520);g.fill();g.restore()
  }
  for(const side of [-1,1]){
   star(540+side*300,658,62,accent)
   star(540+side*375,592,21,paper)
   star(540+side*236,740,23,paper)
  }
  disc(540,658,175,accent);disc(540,658,162,ink);disc(540,658,148,paper)
  g.save();g.translate(540,656);g.rotate(-.16)
  for(const [x,y,angle] of [[-86,-25,-.45],[-33,-74,-.2],[33,-74,.2],[86,-25,.45]]){
   g.fillStyle=hue;g.beginPath();g.ellipse(x,y,23,33,angle,0,2*Math.PI);g.fill()
  }
  g.beginPath();g.moveTo(0,-20);g.bezierCurveTo(48,-20,124,100,32,84)
  g.quadraticCurveTo(0,76,-32,84);g.bezierCurveTo(-124,100,-48,-20,0,-20);g.fill()
  star(0,36,31,accent);g.restore();g.restore()
  text(caption,540,919,37,ink)
  const titles=window.medalTitles.slice(id*3,id*3+3)
  titles.forEach((name,i)=>{
   text(name,275+i*265,982,32,hue,undefined,236)
   if(i<2)disc(407+265*i,982,5,hue)
  })
  g.setLineDash([14,13]);line(143,1040,937,1040,4,ink);g.setLineDash([])
  text('入场区',260,1111,30,ink)
  text(no,260,1201,109,hue,'italic 900 @px Arial')
  line(405,1090,405,1252,3,ink)
  for(let x=458,k=0;x<902;k++){
   const w=((k*13+id*5+k*k)%9)+2
   g.fillStyle=ink;g.fillRect(x,1097,w,103)
   x+=w+3+(k*3)%5
  }
  text('PAW-'+no+'-STAR-003',680,1235,30,ink,'bold @px monospace')
  g.fillStyle=accent;g.fillRect(98,1288,884,80)
  text('毛孩子成就局　·　收藏纪念票　·　非入场凭证',540,1327,27,ink)
  g.restore()
 }
})()

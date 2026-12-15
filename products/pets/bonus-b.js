// 只用画布路径绘制，每个信笺主题有自己的窗外风景。
window.bonuses.b=(g,theme)=>{
 const id=[0,1,2,3].includes(+theme.id)?+theme.id:0
 const [paper,ink,sky,horizon,accent,sun,caption,verse]=[
  ['#fff6e4','#702d2b','#f3a793','#fbd9ad','#bd4133','#fff5b8','橘子邮局','回家最后的几步，留给我来接你。'],
  ['#fff1ce','#682744','#ef8099','#ffdaa4','#b93754','#fff4bb','一年一封','愿你新的一岁，常有惊喜敲门。'],
  ['#f2f2df','#123e50','#275479','#89bbca','#225b64','#ffe7a3','归途电报','灯光下的影子，终于又凑成了一对。'],
  ['#fff6d6','#36462c','#a6bf88','#ffe29e','#687941','#fff7c8','暖阳家书','我们慢慢走，把每朵花都看一遍。']
 ][id]
 const oval=(x,y,a,b,c,rot=0)=>{
  g.beginPath();g.ellipse(x,y,a,b,rot,0,Math.PI*2);g.fillStyle=c;g.fill()
 }
 const shape=(path,c)=>{g.fillStyle=c;g.fill(new Path2D(path))}
 const line=(path,c,w=4)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(path))}
 const type=(str,x,y,font,color=ink,align='center',width=910)=>{
  g.fillStyle=color;g.font=font;g.textAlign=align;g.fillText(str,x,y,width)
 }
 const star=(x,y,r,c)=>{
  g.save();g.translate(x,y);g.scale(r,r)
  shape('M0 -1 Q0 0 1 0 Q0 0 0 1 Q0 0 -1 0 Q0 0 0 -1',c)
  g.restore()
 }
 g.save()
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1
 g.textBaseline='alphabetic';g.lineCap='round';g.lineJoin='round'
 g.fillStyle=paper;g.fillRect(0,0,1080,1440)
 g.lineWidth=3;g.strokeStyle=ink;g.strokeRect(37,37,1006,1366)
 for(let x=66;x<1030;x+=32)oval(x,67,5,5,x%64===2?ink:accent)
 type(caption,95,149,'bold 40px KaiTi,serif',ink,'left')
 type('TIME  POSTCARD   /   0'+(id+1),986,144,'bold 26px monospace',accent,'right')
 g.save()
 g.beginPath();g.roundRect(88,193,904,655,id===3?[310,310,12,12]:id===1?58:8);g.clip()
 const light=g.createLinearGradient(0,193,0,848)
 light.addColorStop(0,sky);light.addColorStop(1,horizon)
 g.fillStyle=light;g.fillRect(88,193,904,655)
 oval(657,436,181,181,sun)
 if(id===2){
  oval(705,387,155,155,'#37688a')
  for(let i=0;i<35;i++)star(120+i*173%820,226+i*71%309,5+i%4*3,sun)
  for(let i=0;i<10;i++){
   const x=82+i*94,y=500+i*113%154
   g.fillStyle=i%2?'#2c5964':'#447782';g.fillRect(x,y,96,340)
   for(let j=0;j<3;j++){g.fillStyle=j%2?sky:sun;g.fillRect(x+17+j*23,y+24,11,19)}
  }
 }else if(id===1){
  line('M72 188Q510 448 1012 195',ink)
  for(let i=0;i<11;i++){
   const x=133+i*81,y=222+94*Math.sin(i*Math.PI/10)
   shape(`M${x-28} ${y} l56 0 -28 61Z`,[accent,sun,'#5b8980'][i%3])
  }
  for(let i=0;i<30;i++)star(127+i*137%840,385+i*63%308,9+i%3*6,paper)
 }else{
  for(const [x,y] of [[264,382],[789,497],[520,288]]){
   oval(x,y,114,16,paper);oval(x-18,y-17,51,27,paper);oval(x+32,y-6,40,18,paper)
  }
  shape('M60 570 Q290 419 520 605 T1020 539 V850 H60Z',id===3?'#93aa70':'#d98368')
  shape('M60 632 Q345 714 627 562 T1020 610 V860 H60Z',id===3?'#657e52':'#b8564f')
  if(id===0){
   shape('M702 550 H941 V790 H702Z',paper)
   shape('M667 555 L823 418 L976 555Z',ink)
   g.fillStyle=accent;g.fillRect(778,620,92,160)
   oval(824,580,17,17,sky)
  }else{
   for(let i=0;i<22;i++){
    const x=129+i*89%824,y=580+i*51%167
    for(let a=0;a<6;a++)oval(x+14*Math.cos(a*1.047),y+14*Math.sin(a*1.047),10,10,paper)
    oval(x,y,9,9,'#e5983a')
   }
  }
 }
 // 窗台上的橘猫
 g.fillStyle=ink;g.fillRect(80,771,940,96)
 line('M125 794H946',accent,6)
 line('M583 703 C711 653 811 779 868 668', '#f0a351',60)
 line('M797 719 Q845 714 868 668', '#ffebc8',60)
 oval(491,701,213,82,'#ec9740')
 for(let i=0;i<3;i++)oval(502+49*i,653+i*4,15,34,'#b75222',-.34)
 shape('M183 619 Q150 553 171 418 L282 474 Q332 455 390 476 L478 407 Q500 537 474 611 C519 796 132 800 183 619Z','#ffb552')
 shape('M192 460L252 494L196 533ZM455 454L412 496L462 522Z','#ed845c')
 for(let i=-1;i<=1;i++)oval(328+39*i,490+Math.abs(i)*7,11,33-Math.abs(i)*5,'#c65e29')
 oval(327,675,92,69,'#fff1d4')
 for(const x of [254,400]){
  line(`M${x-25} 595 q25 29 50 0`,'#552918',10)
  oval(x,633,27,12,'#ed8752')
  oval(x+14,753,48,30,'#fff0cf')
 }
 shape('M310 644 Q327 636 345 644 Q326 673 310 644','#8e4128')
 line('M326 658 Q315 680 295 665 M326 658 Q341 680 360 665','#753721',5)
 line('M220 650L138 640 M223 665L143 683 M430 650L504 637 M429 665L509 681','#773824',4)
 g.restore()
 type(theme.title,96,982,'bold 86px KaiTi,serif',ink,'left',675)
 // 圆形邮戳和爪印
 g.save();g.translate(873,925);g.rotate(-.23)
 oval(0,0,100,100,accent);oval(0,0,94,94,paper);oval(0,0,88,88,accent);oval(0,0,85,85,paper)
 oval(0,-6,33,22,accent)
 for(let i=0;i<4;i++)oval(i*26-39,Math.abs(i-1.5)*13-57,9,14,accent,(i-1.5)*.39)
 type('大橘亲寄',0,53,'bold 23px KaiTi,serif',accent)
 g.restore()
 line('M98 1066H982 M98 1150H982 M98 1234H982',accent,1.5)
 const note=Array.from(window.mailPostscript().trim()||verse).slice(0,20)
 const comma=note.findIndex((char,i)=>i>=4&&i<14&&'，。！、；'.includes(char))
 const split=note.length>14?(comma>=0?comma+1:Math.ceil(note.length/2)):note.length
 type(note.slice(0,split).join(''),105,1132,'52px KaiTi,serif',ink,'left',861)
 type(note.slice(split).join(''),105,1216,'52px KaiTi,serif',ink,'left',861)
 type('时 光 明 信 片',97,1344,'bold 31px "Microsoft YaHei",sans-serif',accent,'left')
 type('From Orange, with love',978,1345,'italic 42px Georgia,serif',ink,'right')
 g.restore()
}

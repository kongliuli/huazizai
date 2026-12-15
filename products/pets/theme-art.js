const palettes={
 space:['#10183f','#a3dcff','#335ccb'],ink:['#e7e2d1','#1b3838','#aaa994'],
 palace:['#982e24','#ffd998','#531e24'],myth:['#20344a','#f4d595','#197678'],
 river:['#d0e6d9','#194d50','#6ca6a0'],cafe:['#ffebcd','#763728','#e59878'],
 travel:['#0b6e92','#fff0ba','#fab55d'],school:['#15493d','#fef5d5','#317862'],
 rock:['#f35330','#100e1a','#e5ff57'],magic:['#31154f','#ffdb82','#873977'],
 noir:['#171819','#ffe6af','#985031'],gear:['#45372e','#ffdb92','#976737']
}
function paintTheme(g,t,scene,img,title,signature,custom=false){
 const [bg,fg,accent]=palettes[t.skin],r=t.routes[scene]
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const disk=(x,y,s,c)=>{g.beginPath();g.arc(x,y,s,0,Math.PI*2);g.fillStyle=c;g.fill()}
 const circle=(x,y,s,c,w)=>{g.beginPath();g.arc(x,y,s,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 const type=(str,y,size,font='Georgia',color=fg,w=925)=>{g.textAlign='center';g.fillStyle=color;g.font='bold '+size+'px '+font;g.fillText(str,540,y,w)}
 g.save();g.scale(g.canvas.width/1080,g.canvas.height/1440)
 box(0,0,1080,1440,bg)
 const cx=540,cy=675
 g.save();g.translate(cx,cy);g.rotate(scene*.14)
 switch(t.skin){
 case 'ink':case 'river':
  disk(t.skin==='ink'?285:-245,-250,145,t.skin==='ink'?'#bc5138':'#faf3cb')
  for(let n=0;n<4;n++){
   g.fillStyle=n%2?fg:accent;g.globalAlpha=.3+n*.14;g.beginPath();g.moveTo(-900,600)
   for(let j=-900;j<=900;j+=12)g.lineTo(j,90+n*105+Math.sin(j/152+n*6)*135+Math.cos(j/50)*17)
   g.lineTo(900,600);g.fill()
  }
  if(t.skin==='river')for(let j=0;j<48;j++)box(j*97%1200-600,240+j*61%250,130,5,bg)
  break
 case 'palace':
  for(let j=-5;j<=5;j++){box(j*124,-700,6,1400,accent);for(let n=-5;n<6;n++)circle(j*124,n*124,59,accent,6)}
  disk(0,0,423,accent);circle(0,0,433,fg,6);circle(0,0,405,fg,3);break
 case 'myth':
  disk(0,-70,353,fg)
  for(let j=-2;j<3;j++)for(let n=0;n<7;n++)circle(j*318,340,175-n*19,accent,10)
  break
 case 'cafe':
  for(let j=-8;j<8;j++)for(let n=-8;n<8;n++)if((j+n)%2===0)box(j*95,n*95,95,95,accent)
  for(let j=0;j<24;j++)disk(Math.cos(j*Math.PI/12)*369,Math.sin(j*Math.PI/12)*369,81,bg)
  disk(0,0,390,bg);circle(0,0,389,fg,4);break
 case 'school':
  for(let j=-10;j<11;j++){box(-800,j*80,1600,2,accent);box(j*80,-800,2,1600,accent)}
  g.strokeStyle=fg;g.lineWidth=8;g.strokeRect(-390,-382,780,764);break
 case 'travel':
  disk(60,-90,375,accent)
  for(let j=0;j<12;j++)box(-800,80+j*27,1600,4+j,bg)
  for(let j=-8;j<=8;j++)disk(j*75,420,14,fg)
  break
 case 'rock':
  for(let j=0;j<20;j++){g.rotate(Math.PI/10);g.fillStyle=j%2?accent:fg;g.beginPath();g.moveTo(0,0);g.lineTo(15,-930);g.lineTo(185,-930);g.fill()}
  disk(0,0,372,bg);break
 case 'noir':
  g.rotate(-.38);for(let j=-5;j<=5;j++)box(-810,j*105,1620,68,accent)
  circle(0,0,375,fg,25);box(-22,372,44,250,fg);break
 case 'gear':
  for(let j=0;j<32;j++){g.rotate(Math.PI/16);box(-24,-480,48,140,accent)}
  circle(0,0,383,accent,92);circle(0,0,390,fg,4);circle(0,0,340,fg,6);break
 case 'magic':
  for(let j=0;j<8;j++){g.rotate(Math.PI/4);g.strokeStyle=accent;g.lineWidth=6;g.strokeRect(-335,-335,670,670);disk(0,-451,15,fg)}
  circle(0,0,450,fg,3);circle(0,0,390,fg,5);break
 default:
  disk(0,0,396,accent)
  for(let j=0;j<128;j++)disk(j*137%1150-575,j*j*173%1200-600,j%5,fg)
  for(let j=0;j<3;j++){g.rotate(.55);g.beginPath();g.ellipse(0,0,610,241,0,0,Math.PI*2);g.strokeStyle=fg;g.lineWidth=3;g.stroke()}
 }
 g.restore()
 const size=custom?660:754
 if(img){
  g.save();g.beginPath();g.arc(540,675,custom?330:380,0,Math.PI*2);g.clip()
  const scale=(custom?Math.max:Math.min)(size/img.width,size/img.height)
  g.drawImage(img,540-img.width*scale/2,675-img.height*scale/2,img.width*scale,img.height*scale)
  g.restore()
 }
 box(0,0,1080,229,bg);box(0,1110,1080,330,bg)
 const oriental=t.tag==='东方'
 type(t.mark,167,155,oriental?'Georgia':'Arial')
 type(title,1255,110,oriental?'KaiTi':'Microsoft YaHei')
 type(signature||r.place,1364,46,'Microsoft YaHei')
 g.restore()
}
function themeImage(t,n){return t.skin==='space'?['moon','nebula','ocean'][n]:t.art}
function fillCovers(){
 document.querySelectorAll('canvas[data-theme]').forEach(el=>{
  const t=petThemes.find(x=>x.id===el.dataset.theme),n=Number(el.dataset.scene)
  const image=new Image()
  function paint(){paintTheme(el.getContext('2d'),t,n,image,el.dataset.title,el.dataset.sub)}
  image.onload=paint
  image.onerror=()=>{image.onerror=null;image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(portrait(2,n).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="360" height="420" '))}
  image.src=window.petArt?.[themeImage(t,n)]||'media/'+themeImage(t,n)+'.png'
 })
}

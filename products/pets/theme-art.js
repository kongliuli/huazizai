const palettes={
 space:['#10183f','#a3dcff','#335ccb'],ink:['#e7e2d1','#1b3838','#aaa994'],
 palace:['#982e24','#ffd998','#531e24'],myth:['#20344a','#f4d595','#197678'],
 river:['#d0e6d9','#194d50','#6ca6a0'],cafe:['#ffebcd','#763728','#e59878'],
 travel:['#0b6e92','#fff0ba','#fab55d'],school:['#15493d','#fef5d5','#317862'],
 rock:['#f35330','#100e1a','#e5ff57'],magic:['#31154f','#ffdb82','#873977'],
 noir:['#171819','#ffe6af','#985031'],gear:['#45372e','#ffdb92','#976737']
}
// 每个场景一枚道具。路径以 100 × 100 为画板，三层分别为主体、彩色细节、手绘线。
const sceneProps={
 space:[
  ['M12 31H88V83H12Z','M28 43A14 14 0 1 0 28 71A14 14 0 1 0 28 43M54 45H79V54H54Z','M27 30L74 9M56 67H64M75 67H78'],
  ['M20 72Q35 45 72 7L85 19Q54 63 32 79Z','M36 72Q34 96 5 89C21 77 7 63 26 61Z','M32 52L46 64M66 55L79 68M79 55L66 68'],
  ['M10 53Q23 34 45 45Q69 56 73 32Q49 25 61 12Q80 14 80 25Q85 14 95 14Q98 31 84 33Q83 84 41 84Q11 83 10 53Z','M11 63Q32 76 62 61Q43 85 23 79Z','M26 54H27M20 31Q13 23 20 18M33 28Q33 16 44 17']
 ],
 ink:[
  ['M8 49Q47 -8 92 49Q70 39 51 51Q29 41 8 49Z','M26 45Q33 32 51 20Q64 31 73 45Z','M50 12V83Q47 96 37 83M13 12L9 22M84 9L80 19'],
  ['M6 53Q46 69 94 53L74 77H24Z','M27 57V39Q43 14 64 39V58Z','M36 56V40H55V58M77 25L44 90M15 88H31M70 88H87'],
  ['M52 7L23 37H35L13 59H30L8 78H90L71 59H87L66 37H77Z','M43 78H57V92H43Z','M51 34V76M51 54L39 45M51 65L66 54']
 ],
 palace:[
  ['M50 32C27 -14 2 35 32 43C-10 59 26 88 44 63C42 102 84 82 66 59C104 72 95 21 67 37C87 10 53 3 50 32Z','M49 36A12 12 0 1 0 50 60A12 12 0 1 0 49 36','M48 47L42 42M50 48L56 44M49 48V53'],
  ['M18 14H65V84H18Z','M13 10H70V24H13ZM13 76H70V90H13Z','M22 37L61 29M22 50L61 41M22 62L61 55Q88 71 86 39M86 39V10'],
  ['M28 19H72Q99 43 72 68H28Q1 43 28 19Z','M26 12H74V22H26ZM26 65H74V75H26Z','M40 25Q28 43 40 63M60 25Q72 43 60 63M42 75L39 90M50 75V94M58 75L61 90']
 ],
 myth:[
  ['M50 23A28 28 0 1 0 51 79A28 28 0 1 0 50 23','M15 58Q20 38 42 56Q53 33 68 60H92Q94 81 65 78H15Z','M50 7V14M12 24L19 30M87 25L80 30M6 45L14 46'],
  ['M13 12L39 27Q54 22 65 28L89 10L84 63L50 90L16 64Z','M21 29L37 39L23 45ZM79 29L64 39L77 45Z','M27 56L39 62M73 56L61 62M46 73H54'],
  ['M48 7L60 35L92 40L69 60L74 91L48 75L20 90L26 60L5 39L38 35Z','M48 7L49 55L61 35ZM49 55L74 91L69 60Z','M48 55L20 90M48 55L5 39']
 ],
 river:[
  ['M12 29H88V80H12Z','M12 29L50 59L88 29Z','M12 80L41 53M88 80L59 53M17 12H62M32 20H78'],
  ['M5 57Q46 69 94 55L77 77H25Z','M20 59Q24 17 55 25Q73 26 72 60Z','M31 60Q33 25 56 26M46 60Q47 36 63 30M7 89H31M48 89H89'],
  ['M9 21Q39 18 50 31Q68 18 91 21V80Q71 74 50 86Q31 75 9 80Z','M62 26H75V57L68 51L62 57Z','M50 31V85M20 36L36 40M20 49L36 53M20 62L36 66']
 ],
 cafe:[
  ['M8 61H92Q79 93 50 91Q15 90 8 61Z','M21 61Q2 37 32 40Q43 14 60 40Q80 28 82 61Z','M15 72H84M60 50L82 9M68 50L90 12'],
  ['M11 48L62 19L89 48V81H11Z','M11 48H89V62Q77 76 66 62Q53 79 42 62Q27 75 11 62Z','M50 30Q38 8 61 10Q75 28 50 30ZM57 11L64 4'],
  ['M16 39H84V86H16Z','M10 33H90V48H10ZM43 34H57V86H43Z','M50 33C4 42 10 -10 50 33C91 -8 92 42 50 33Z']
 ],
 travel:[
  ['M7 25H93V41Q75 50 93 59V76H7V59Q22 50 7 41Z','M34 32L39 43L51 44L42 53L44 64L34 59L22 64L25 53L16 44L29 43Z','M63 27V35M63 44V54M63 64V73M76 35V61'],
  ['M12 17H87V86H12Z','M10 48L27 29L41 42L57 20L87 50H10Z','M25 62H74M25 73H54M20 22H22'],
  ['M17 46L51 17L85 48V86H17Z','M8 46L51 8L93 46L84 54L51 25L15 53Z','M40 86V59H59V86M70 68H74M23 68H28']
 ],
 school:[
  ['M12 88L18 66L72 10L90 28L35 80Z','M19 66L35 80L12 88ZM65 17L73 9L91 27L83 35Z','M27 72L74 26M45 90H96'],
  ['M50 10A40 40 0 1 0 51 90A40 40 0 1 0 50 10','M50 32L69 45L62 66H38L31 45Z','M50 32V11M69 45L87 38M62 66L73 81M38 66L27 81M31 45L13 38'],
  ['M22 43V70Q51 91 75 70V43Z','M5 38L49 16L94 39L51 61Z','M51 38L86 54V76M86 75L80 87M86 75L92 87']
 ],
 rock:[
  ['M31 13L71 7V65C73 87 41 96 41 75Q43 62 60 63V31L32 37V75C31 92 5 98 5 83Q7 69 21 72V15Z','M27 18L66 12V23L27 30Z','M82 36H98M90 27V45'],
  ['M50 9A41 41 0 1 0 51 91A41 41 0 1 0 50 9','M50 31A19 19 0 1 0 51 69A19 19 0 1 0 50 31','M49 49H51M19 51Q20 27 39 21M59 79Q79 74 81 53'],
  ['M34 44L55 62L20 90L11 81Z','M70 8A25 25 0 1 0 71 58A25 25 0 1 0 70 8','M54 15L88 49M12 82Q4 70 12 60M67 81L90 69']
 ],
 magic:[
  ['M22 55L42 75L34 94L5 69Z','M22 55L41 42L57 58L42 75Z','M48 49L89 8M14 74L25 67M23 82L34 73M16 13V35M5 24H27'],
  ['M38 14H62V39L85 72Q91 90 70 90H29Q10 89 16 72L38 39Z','M14 75L26 56Q42 68 69 53L85 75Q90 90 70 90H29Q10 89 14 75ZM31 10H69V23H31Z','M40 76H42M56 66H58M79 23H95M87 15V31'],
  ['M18 12H80V87H18Z','M22 14H35V85H22ZM58 28L63 40L74 46L63 52L58 65L53 52L42 46L53 40Z','M18 77H80M47 19H69']
 ],
 noir:[
  ['M11 85Q-3 48 33 25Q50 13 67 25Q103 47 89 85L66 56Q50 44 34 56Z','M29 22Q50 8 71 22L60 55H40Z','M14 41L27 64M84 41L72 64'],
  ['M9 24Q50 35 91 24Q84 89 50 88Q14 85 9 24Z','M23 43Q34 33 43 52Q30 58 23 43ZM77 43Q65 33 57 52Q70 58 77 43Z','M35 68Q49 83 66 68'],
  ['M28 34H72L64 66H36Z','M19 33L51 10L81 33ZM28 66H72V73H28Z','M50 72V93M36 93H64M7 42H17M83 42H94']
 ],
 gear:[
  ['M50 9A41 41 0 1 0 51 91A41 41 0 1 0 50 9','M50 44A6 6 0 1 0 51 56A6 6 0 1 0 50 44','M50 48V27M50 49L70 59M50 12V17M12 50H17M82 50H87M50 82V87'],
  ['M10 68V43H48V18H87V68Z','M20 43L16 19H32L30 43ZM58 26H75V44H58ZM25 61A12 12 0 1 0 26 85A12 12 0 1 0 25 61M70 61A12 12 0 1 0 71 85A12 12 0 1 0 70 61','M25 73H70M8 90H95'],
  ['M18 22H73V67Q46 100 18 67Z','M16 18H74V29H16ZM32 42H57V64H32Z','M73 30Q105 40 73 61M30 90H70M10 90H90']
 ]
}
function paintProp(g,skin,n,bg,fg){
 const paths=sceneProps[skin]?.[n]
 if(!paths)return
 g.save()
 g.translate(886,914);g.rotate(-.22+n*.19)
 const stroke=(d,fill,w=4)=>{
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  g.strokeStyle=fg;g.lineWidth=w;g.stroke(p)
 }
 g.scale(2.53,2.53)
 g.lineJoin='round';g.lineCap='round'
 const stamp='M-66 0Q-67 -63 -3 -67Q65 -66 66 1Q63 65 0 67Q-67 66 -66 0Z'
 stroke(stamp,bg,2)
 g.scale(.92,.92);stroke(stamp,null,1)
 g.translate(-50,-50)
 const light=['ink','river','cafe','rock'].includes(skin)
 stroke(paths[0],light?'#fff9dc':'#40314b')
 stroke(paths[1],light?'#ff9c58':'#bb514d',3)
 stroke(paths[2],null,4)
 g.restore()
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
 paintProp(g,t.skin,scene,bg,fg)
 box(0,0,1080,229,bg);box(0,1110,1080,330,bg)
 const oriental=t.tag==='东方'
 type(t.mark,167,155,oriental?'Georgia':'Arial')
 type(title,1255,110,oriental?'KaiTi':'Microsoft YaHei')
 type(signature||r.place,1364,46,'Microsoft YaHei')
 g.restore()
}
function themeImage(t,n){return t.skin==='space'?['moon','nebula','ocean'][n]:t.art}
const sourceImageCache=new Map()
const coverBitmapCache=new Map()
const COVER_CACHE_MAX=128
function loadThemeImage(t,n,cb){
 const name=themeImage(t,n)
 const artSrc=window.petArt?.[name]
 const useInlineSvg=!window.petArt&&!artSrc
 const key=artSrc?'art:'+name:(useInlineSvg?'svg:'+n:'media:'+name+':'+n)
 let entry=sourceImageCache.get(key)
 if(entry){
  if(entry.ready){cb(entry.img);return}
  entry.cbs.push(cb)
  return
 }
 const img=new Image()
 entry={img,ready:false,cbs:[cb]}
 sourceImageCache.set(key,entry)
 const done=()=>{
  if(entry.ready)return
  entry.ready=true
  const cbs=entry.cbs.splice(0)
  for(const fn of cbs)fn(img)
 }
 const inlineSvg=()=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(portrait(2,n).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="360" height="420" '))
 img.onload=done
 if(useInlineSvg){
  img.src=inlineSvg()
 }else{
  img.onerror=()=>{
   img.onerror=null
   img.src=inlineSvg()
  }
  img.src=artSrc||'media/'+name+'.png'
 }
 if(img.complete&&img.naturalWidth>0)done()
}
function getCachedCover(key){
 const cached=coverBitmapCache.get(key)
 if(!cached)return null
 coverBitmapCache.delete(key)
 coverBitmapCache.set(key,cached)
 return cached
}
function setCachedCover(key,bmp){
 if(coverBitmapCache.has(key))coverBitmapCache.delete(key)
 else if(coverBitmapCache.size>=COVER_CACHE_MAX){
  const oldest=coverBitmapCache.keys().next().value
  if(oldest!==undefined)coverBitmapCache.delete(oldest)
 }
 coverBitmapCache.set(key,bmp)
}
function blitCover(el,bmp){
 const g=el.getContext('2d')
 if(!g)return
 g.clearRect(0,0,el.width,el.height)
 g.drawImage(bmp,0,0)
}
let coverObserver=null
function paintCoverNode(el){
 const themeId=el.dataset.theme,t=petThemes.find(x=>x.id===themeId),n=Number(el.dataset.scene)
 if(!t)return
 const title=el.dataset.title||'',sub=el.dataset.sub||'',w=el.width,h=el.height
 const cacheKey=themeId+'\0'+n+'\0'+title+'\0'+sub+'\0'+w+'x'+h
 const hit=getCachedCover(cacheKey)
 if(hit){blitCover(el,hit);el.dataset.coverPainted='theme';return}
 loadThemeImage(t,n,image=>{
  if(el.dataset.theme!==themeId||Number(el.dataset.scene)!==n||(el.dataset.title||'')!==title||(el.dataset.sub||'')!==sub||el.width!==w||el.height!==h)return
  let bmp=getCachedCover(cacheKey)
  if(!bmp){
   const off=document.createElement('canvas')
   off.width=w;off.height=h
   paintTheme(off.getContext('2d'),t,n,image,title,sub)
   setCachedCover(cacheKey,off)
   bmp=off
  }
  blitCover(el,bmp)
  el.dataset.coverPainted='theme'
 })
}
function fillCovers(root=document){
 const target=root||document
 if(target===document&&coverObserver){
  coverObserver.disconnect()
  coverObserver=null
 }
 const nodes=target.matches&&target.matches('canvas[data-theme]')?[target]:[...target.querySelectorAll('canvas[data-theme]')]
 if(!nodes.length)return
 if(typeof IntersectionObserver!=='function'){
  nodes.forEach(paintCoverNode)
  return
 }
 if(!coverObserver){
  coverObserver=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue
    const el=entry.target
    coverObserver?.unobserve(el)
    paintCoverNode(el)
   }
  },{rootMargin:'200px'})
 }
 nodes.forEach(el=>coverObserver.observe(el))
}

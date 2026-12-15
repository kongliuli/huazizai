// Shared original canvas illustrations. Keep the first six indices stable for saved designs.
(()=>{
'use strict';
const prints=[
 {name:'晚风航线',en:'THE LIGHTHOUSE',paper:'night',bag:1,cloth:2,ink:['#132d46','#336c8a','#efb456','#eff0d9','#d75d43'],titles:['黎明航标','泊在湾里','潮水来信','下弦月'],sub:['沿着亮处走','让船靠岸','潮汐替我回信','等夜风经过'],mark:'晚风航线',layout:[0,1,2,3],saying:'航标、帆船、鱼与弯月，沿着夜色散开。'},
 {name:'山野菌集',en:'WOODLAND NOTES',paper:'warm',bag:2,cloth:1,ink:['#163e36','#609071','#d85037','#f8e8b8','#d4a034'],titles:['林间小伞','雨后初逢','蕨叶生长','红果点灯'],sub:['松针下藏着一把伞','湿润的木头香','回到森林的呼吸','留一串秋天'],mark:'山林拾趣',layout:[3,0,3,0],saying:'红伞、蘑菇、蕨叶与野果，像一本小小植物志。'},
 {name:'橘子汽水',en:'SODA CLUB',paper:'red',bag:0,cloth:1,ink:['#155b54','#f5b948','#e76627','#fff1cc','#89b78d'],titles:['一片阳光','冰块叮当','剥个橘子','午后三点'],sub:['留一片给夏天','汽泡向上跑','指尖的柑橘香','和朋友分一杯'],mark:'夏日有橘',layout:[2,2,0,2],saying:'鲜切橘子、汽水杯和小冰棍，像夏天的汽水摊。'},
 {name:'蓝瓷花信',en:'BLUE BOTANICA',paper:'night',bag:2,cloth:0,ink:['#163d67','#4d82ae','#aac9c6','#f5eed7','#b76c4d'],titles:['折枝一朵','青瓷瓶','花开四时','玉兰照影'],sub:['枝头初绽','小瓶插春','花砖上的风','檐下听雨'],mark:'花信如约',layout:[3,3,3,3],saying:'蓝花、瓶器和玉兰成对排列，用冷蓝与留白呼应。'},
 {name:'行星剧场',en:'ORBIT THEATRE',paper:'night',bag:1,cloth:0,ink:['#151a3e','#614b82','#d98774','#f5da9c','#8badd2'],titles:['环星','月食','北方星','沿轨道走'],sub:['在星环上散步','月亮藏了一半','先找那颗亮星','和重力玩一会'],mark:'银河散步',layout:[1,1,0,1],saying:'星体与轨道围成六角星阵，中心留给最爱的一枚。'},
 {name:'窗边电台',en:'JAZZ AT DUSK',paper:'red',bag:0,cloth:2,ink:['#431f32','#973f52','#f7a36c','#ffecd0','#446c6d'],titles:['晚间唱片','旧收音机','咖啡续杯','一卷旧歌'],sub:['转到唱片的背面','调到熟悉的频率','窗外的天色暗了','再听一次副歌'],mark:'日落电台',layout:[1,2,1,2],saying:'唱片、收音机、咖啡杯与磁带，复古红配小格纹。'},
 {name:'春日花信',en:'FLOWER POST',paper:'warm',bag:1,cloth:2,ink:['#263f37','#598166','#ee7867','#fff3d6','#f2be56'],titles:['初绽','一束晴天','花园来客','晚安花店'],sub:['一朵开给今天','抱着春天回家','在花瓣上歇一歇','把灯留给晚归的人'],mark:'春日花信',layout:[2,1,3,0],saying:'虞美人、花束、蝴蝶与花店，收进同一封春日来信。'},
 {name:'雪岭慢车',en:'ALPINE LINE',paper:'night',bag:2,cloth:1,ink:['#18334b','#407991','#d65338','#fff7de','#f4ae42'],titles:['晨光雪峰','穿林而过','山腰缆车','候车小屋'],sub:['天亮前抵达','松针拂过车窗','晃到另一座山','热茶还在冒气'],mark:'雪岭慢车',layout:[1,3,0,2],saying:'从山脚的暖灯，到落在雪峰上的第一缕晨光。'}
];
const sketchArchive=new Map();
function drawEdition(index,face,edge=740,medal=false){
 const code=[index,face,edge,medal].join('/');
 if(sketchArchive.has(code))return sketchArchive.get(code);
 const art=document.createElement('canvas');art.width=art.height=edge;
 const c=art.getContext('2d');c.scale(edge/600,edge/600);c.lineCap='round';c.lineJoin='round';
 const p=prints[index],[A,B,C,D,E]=p.ink,T=2*Math.PI;
 function draw(fill,stroke,w=1){if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}}
 function rect(x,y,w,h,col,r=0,stroke,width=2){c.beginPath();c.roundRect(x,y,w,h,r);draw(col,stroke,width)}
 function oval(x,y,rx,ry,col,stroke,w=2,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,T);draw(col,stroke,w)}
 function circle(x,y,r,col,stroke,w=2){oval(x,y,r,r,col,stroke,w)}
 function curve(shape,fill,stroke,w=2){const path=new Path2D(shape);if(fill){c.fillStyle=fill;c.fill(path)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(path)}}
 function line(x,y,u,v,col,w=3){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);draw(null,col,w)}
 function around(x,y,angle,fn){c.save();c.translate(x,y);c.rotate(angle);fn();c.restore()}
 function spark(x,y,r,col){c.beginPath();for(let i=0;i<8;i++){const a=i*T/8,l=r*(i%2?.22:1);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();draw(col)}
 function leaf(x,y,r,theta,fill){around(x,y,theta,()=>{c.scale(r/100,r/100);curve('M 0 0 Q 82 -72 123 0 Q 73 58 0 0',fill);curve('M 0 0 Q 52 -7 103 0',null,D+'ab',3)})}
 let z=index*1278+face*433+1372;
 function rnd(){z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}
 const background=[[A,B,A,'#19284b'],[D,'#e8d7a5',D,A],[D,A,C,'#f5c684'],[D,'#d5e2d9',A,D],[A,B,A,A],[D,C,E,A],[A,D,C,B],[B,D,A,B]][index][face];
 rect(0,0,600,600,background);
 if(!medal){
  rect(25,25,550,550,null,23,(background===D?A:D)+'72',3);rect(33,33,534,534,null,17,(background===D?A:D)+'4a',1);
 }
 if(index===0){
  const sky=face===1?C:D;circle(face===0?418:169,face===2?193:160,face===1?88:56,sky);
  if(face===3){circle(187,144,51,background);for(let i=0;i<45;i++)spark(rnd()*600,rnd()*380,2+rnd()*9,C)}
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(0,600);for(let i=0;i<=600;i+=4)c.lineTo(i,359+59*j+18*Math.sin(i/75+j+face)+12*Math.cos(i/41+j*2));c.lineTo(600,600);draw([B,'#205174','#122d43'][j],D,3)
  }
  for(let j=0;j<36;j++){let x=rnd()*600,y=401+rnd()*163;line(x,y,x+14+rnd()*76,y,D+'81',2)}
  if(face===0){
   curve('M 140 427 L 193 388 L 245 366 L 304 371 L 346 354 L 467 438Z',A);
   curve('M 235 381 L 268 169 L 328 169 L 361 381Z',D);
   for(let y of [204,301])curve('M '+(268-(y-169)*.156)+' '+y+' l '+(60+(y-169)*.312)+' 0 l 8 45 l -'+(74+(y-169)*.312)+' 0 Z',E);
   rect(250,160,98,18,A,4,D,4);rect(268,103,62,55,C,4,A,5);curve('M249 105L296 67L349 105Z',E);
   curve('M 277 125 L -40 41 L -30 210 Z',D+'35');line(296,77,296,56,D);rect(287,343,25,38,A,4);
   for(let j=0;j<3;j++){let x=110+j*47,y=236-(j%2)*30;curve('M'+x+' '+y+' q 13 -7 20 5 q 8 -12 21 -12',null,D,4)}
  }else if(face===1){
   line(291,108,291,395,A,7);curve('M 274 128 L 274 350 L 101 350 Z',D);curve('M 309 170 L 458 355 L 309 355 Z',E);
   curve('M 96 382 Q 309 399 498 370 L 446 431 L 152 433Z',A);line(153,405,426,402,C,7)
  }else if(face===2){
   around(310,292,-.31,()=>{oval(0,0,139,73,C);curve('M -114 -9 L -193 -67 Q -175 -6 -194 71 L -113 14Z',E);circle(82,-11,14,A);circle(86,-16,5,D);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){c.beginPath();c.arc(-88+36*j,-34+32*i,17,-1.32,1.32);draw(null,D,4)}});
   for(let j=0;j<5;j++)circle(452+j*19,210-j*26,13-j,null,D,2.3)
  }else{
   curve('M 124 400 C 240 176 378 317 398 221 Q 437 300 535 344 Q 390 298 401 390 Q 300 338 124 400Z',B);
   spark(317,230,68,D);spark(426,170,33,C)
  }
 }else if(index===1){
  const light=face===3?D:A;
  for(let i=0;i<14;i++){const x=rnd()*600,y=100+rnd()*430;spark(x,y,5+rnd()*9,face===3?D:E)}
  const sprig=(xx,yy,r,rot)=>{
   around(xx,yy,rot,()=>{c.scale(r,r);curve('M 0 0 Q -32 -87 0 -210',null,light,4);
   for(let j=0;j<6;j++)for(let side of [-1,1])leaf(-13+side*5,-24-j*28,46-j*3,side===1?-.62:-2.55,j%2?B:light);
   if(face===3||face===2)for(let j=0;j<7;j++)circle(Math.sin(j*2.52)*33,-168-j*5,14,j%2?E:C,light,1)})
  };
  if(face<2){
   sprig(202,492,.91,-.45);sprig(415,490,.72,.52);
   function cap(x,y,m,r,col){around(x,y,r,()=>{c.scale(m,m);curve('M-36 18 Q-25 107 -57 174 Q 0 203 63 174 Q 24 92 35 14Z',D,A,6);
   curve('M-158 0 C-145 -93 -72 -146 0 -149 C91 -153 151 -86 158 0 Q0 72 -158 0Z',col,A,7);
   oval(0,7,156,28,'#edc785',A,5);
   for(let i=0;i<14;i++){let w=-125+i*19;line(w,1,w*.23,19,A+'7e',3)}
   for(const [dx,dy,r]of [[-70,-50,19],[-24,-103,25],[74,-59,28],[9,-45,13],[-114,-25,9],[24,-124,10]])circle(dx,dy,r,D);
   curve('M -34 86 Q -30 126 -40 161',null,E,5)
   })}
   if(!face)cap(310,282,1.1,-.12,C);else{cap(370,266,.88,.15,E);cap(192,339,.65,-.23,C)}
  }else{sprig(224,482,1.17,-.39);sprig(368,485,1.36,.46);sprig(298,480,1.84,.08);line(254,439,353,442,E,14)}
 }else if(index===2){
  const orange=(x,y,r)=>{
   circle(x,y,r,C,A,4);circle(x,y,.86*r,D);
   for(let i=0;i<9;i++){c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.8,i*T/9+.04,(i+1)*T/9-.04);c.closePath();draw(i%2?'#f59a33':'#ea6b26')}
   circle(x,y,r*.10,D);for(let i=0;i<36;i++){const a=i*T/36;circle(x+Math.cos(a)*r*.93,y+Math.sin(a)*r*.93,1.8,D)}
  };
  if(face===0){leaf(289,167,113,-2.5,A);leaf(341,151,77,-.69,E);orange(301,321,164)}
  if(face===1){curve('M 208 155 L 409 155 L 373 484 L 243 484Z',E,D,9);curve('M224 239L392 239L367 471L251 471Z',C);line(339,286,392,89,D,11);orange(230,191,78);
   for(let j=0;j<19;j++)circle(266+rnd()*83,261+rnd()*188,rnd()*10+2,D+'b0')}
  if(face===2){leaf(353,185,107,-.67,A);leaf(293,188,130,-2.69,E);circle(285,302,161,B,D,7);
   for(let j=0;j<4;j++){c.beginPath();c.ellipse(284,302,36+j*31,153,0,-1.38,1.38);draw(null,C,4)}oval(281,166,29,12,A)}
  if(face===3){around(302,264,.33,()=>{rect(-17,80,34,148,'#af6642',15);rect(-92,-145,184,285,C,70,D,6);
    for(let q=-1;q<=1;q++)rect(q*44-10,-95,20,176,B,10);orange(28,82,64)})}
  for(let j=0;j<15;j++){const a=T*j/15;circle(300+202*Math.cos(a),300+209*Math.sin(a),5+j%5,null,face===1?D:A,2)}
 }else if(index===3){
  const dark=face===2?D:A;
  function flower(x,y,r,num,fg){
   for(let j=0;j<num;j++)around(x,y,j*T/num,()=>{
    oval(0,-r*.52,r*.24,r*.53,fg,face===2?A:D,2);
    line(0,-r*.24,0,-r*.76,face===2?B:D,2)
   });
   circle(x,y,r*.24,E);circle(x,y,r*.09,D)
  }
  for(let i=0;i<24;i++)around(300,300,i*T/24,()=>{line(0,-264,0,-242,dark,3);oval(0,-236,6,12,B)});
  if(face===0){curve('M 120 470 Q 326 420 394 121',null,A,8);leaf(268,378,84,-.06,B);leaf(312,314,115,-2.72,A);flower(375,172,75,6,A);flower(234,296,53,6,B);flower(407,314,42,5,B)}
  if(face===1){curve('M 285 366 Q 254 270 173 178 M 304 334 Q 336 232 372 117',null,A,5);flower(189,177,70,5,B);flower(380,160,58,8,A);leaf(300,268,90,-.45,B);
   curve('M 242 256 L 375 256 Q 327 298 378 347 Q 453 410 365 489 L 228 489 Q 153 389 235 345 Q 284 290 242 256 Z',A);rect(231,246,155,19,B,8);flower(299,399,53,8,C)}
  if(face===2){flower(300,300,182,8,D);flower(300,300,108,8,B);flower(300,300,59,8,D)}
  if(face===3){curve('M295 483Q297 318 308 243',null,A,8);leaf(297,450,127,-.42,B);leaf(294,408,124,-2.61,A);for(let j=-2;j<3;j++)around(300,330,j*.36,()=>oval(0,-109,40,105,j%2?B:C,A,3))}
  circle(300,300,268,null,dark,4)
 }else if(index===4){
  for(let i=0;i<58;i++)spark(40+rnd()*520,40+rnd()*520,3+10*rnd(),i%3?D:E);
  for(let i=0;i<3;i++)oval(300,300,198+i*18,198+i*18,null,D+'87',1.7);
  if(face===0){
   circle(295,297,124,C,D,4);around(295,297,-.41,()=>{for(let i=0;i<6;i++){c.beginPath();c.ellipse(0,0,197+i*9,35+i*8,0,-.2,Math.PI+.18);draw(null,i%2?D:E,i%2?6:4)}})
  }else if(face===1){
    circle(280,290,139,D);circle(345,232,137,B);spark(326,289,74,D);spark(409,248,25,E);
  }else if(face===2){for(let i=0;i<28;i++)around(300,300,i*T/28,()=>line(0,-166,0,-184,C,4));spark(300,300,154,D);around(300,300,.785,()=>spark(0,0,106,C));circle(300,300,46,A,D,5);circle(300,300,27,C)}
  else{for(let i=0;i<4;i++)oval(300,300,72+i*39,72+i*39,null,E,4);circle(300,300,49,D);circle(182,184,34,C);circle(355,203,23,E);circle(444,319,26,B,D,2)}
 }else if(index===6){
  const bloom=(x,y,r,color)=>around(x,y,-.2,()=>{
   for(let k=0;k<6;k++)around(0,0,k*T/6,()=>oval(0,-r*.49,r*.37,r*.57,color));
   circle(0,0,r*.29,E,A,3);
   for(let k=0;k<9;k++)circle(r*.18*Math.cos(k*T/9),r*.18*Math.sin(k*T/9),r*.03,A);
  });
  if(face===0){
   circle(300,300,218,null,E,2);
   curve('M305 528Q350 388 266 225',null,B,16);
   leaf(306,455,118,-2.35,B);leaf(314,412,112,-.83,B);
   bloom(268,222,134,C);bloom(413,330,59,D);
  }else if(face===1){
   for(let i=0;i<12;i++)leaf(300,380,175,-2.35+i*.14,B);
   curve('M125 248L295 514L463 235L314 320Z',A);
   bloom(203,249,83,C);bloom(304,182,86,E);bloom(393,242,72,C);bloom(300,286,66,D);
   line(254,418,352,413,E,13);
  }else if(face===2){
   for(const side of [-1,1])around(300,277,0,()=>{
    c.scale(side,1);
    curve('M0 0C255-354 281 50 85 39C246 118 77 258 0 70Z',A);
    oval(123,-48,53,36,E);oval(77,93,34,39,D);circle(125,-49,21,C);
    curve('M0 -15Q20 -93 55 -89',null,A,6);
   });oval(300,303,17,75,B);bloom(300,472,48,D);
  }else{
   rect(126,209,348,249,D,9);rect(251,280,98,178,A,6);circle(326,374,6,E);
   for(let i=0;i<9;i++)rect(111+i*42,155,42,104,i%2?D:C,13);
   for(const x of [188,412]){rect(x-43,286,86,94,B,5);bloom(x,369,38,C);rect(x-35,394,70,54,E,7)}
   line(113,460,487,460,A,9);
  }
 }else if(index===7){
  circle(390,176,72,E);
  curve('M0 370L203 110L331 273L427 180L600 374V600H0Z',A);
  curve('M123 212L203 110L307 242L226 205L194 240L180 194Z',D);
  curve('M0 416Q170 300 600 416V600H0Z',D);
  const pine=(x,y,r)=>around(x,y,0,()=>{
   c.scale(r,r);line(0,0,0,-100,A,9);
   for(let k=0;k<3;k++)curve('M-38 '+(-20-30*k)+'l38 -68 38 68Z',k===1?B:A);
  });
  for(const x of [97,161,440,498])pine(x,415+x%33,.65+x%7/10);
  if(face===0){pine(265,488,1.35);pine(358,489,.85)}
  if(face===1){
   line(60,422,540,422,A,10);
   for(let i=0;i<2;i++){const x=99+i*207;rect(x,307,199,99,C,18,D,5);
    for(let j=0;j<4;j++)rect(x+14+j*45,323,35,40,D,5);
    for(let j=0;j<2;j++)circle(x+43+j*113,405,15,A)}
  }
  if(face===2){
   line(0,281,600,75,D,6);line(330,168,330,263,E,12);
   rect(219,252,222,155,C,38,D,6);
   for(let j=0;j<3;j++)rect(237+j*65,271,55,72,B,9,D,4);
   line(255,374,405,374,D,6);
  }
  if(face===3){
   rect(185,317,229,134,C,4);rect(342,215,40,80,A,2);
   curve('M143 330L300 215L456 330Z',A,D,14);
   rect(275,349,54,102,A,2);
   for(const x of [205,350]){rect(x,351,44,48,E,2);line(x+22,351,x+22,399,A,4)}
   for(let k=0;k<4;k++)circle(361+k*14,198-k*21,9+k*2,D+'99');
  }
  for(let i=0;i<65;i++)circle(rnd()*600,rnd()*600,1+rnd()*3,D+'aa');
 }else{
  for(let x=0;x<670;x+=54)line(x-96,0,x+100,600,face===0?C+'47':D+'21',22);
  if(face===0){circle(285,308,179,A);for(let i=0;i<6;i++)circle(285,308,96+i*14,null,'#974e55',3);circle(285,308,70,C);circle(285,308,14,D);line(438,127,367,327,E,13);circle(438,127,22,C);rect(347,318,32,45,D,6);spark(163,189,44,D)}
  if(face===1){line(219,273,390,84,A,6);rect(119,185,367,228,B,27,A,9);circle(225,300,75,D,A,4);for(let i=-2;i<3;i++)line(190,300+20*i,263,300+20*i,E,7);rect(325,245,119,34,D,4);circle(357,334,23,C,D,4);circle(414,334,23,C,D,4)}
  if(face===2){oval(297,407,192,56,C);oval(301,403,153,34,A);circle(426,307,58,null,D,25);curve('M168 237 L417 237 Q408 396 336 407 L240 407 Q172 392 168 237',D);oval(293,238,123,39,B,D,9);oval(293,238,91,25,A);
    for(let j=0;j<3;j++)curve('M'+(228+61*j)+' 153 q -25 -24 0 -56',null,D,9)}
  if(face===3){around(300,300,-.11,()=>{rect(-176,-114,352,228,C,21,D,7);rect(-144,-87,288,115,D,13);for(let x of [-72,72])circle(x,-29,32,A,E,10);curve('M-100 107L-60 64L60 64L100 107Z',B);line(-22,-30,22,-30,E,5)})}
 }
 c.save();c.globalCompositeOperation='source-over';
 for(let i=0;i<(medal?320:1900);i++){c.fillStyle=i%2?'#ffffff21':'#1c1a2016';c.fillRect(rnd()*598,rnd()*598,rnd()*2+1,rnd()*3+1)}
 if(medal){circle(300,300,271,null,D+'99',3);circle(300,300,255,null,D+'5c',1.4)}
 c.restore();
 if(sketchArchive.size>40)sketchArchive.delete(sketchArchive.keys().next().value);
 sketchArchive.set(code,art);return art
}
window.HZZEditions=Object.freeze({prints,drawEdition});
})();

/* Individually composed screen-print illustrations. No fonts, photos or remote requests. */
const sceneCache=new Map();
let _printGrainTile;
function getPrintGrainTile(){
 if(_printGrainTile)return _printGrainTile;
 const s=256,tile=document.createElement('canvas');
 tile.width=tile.height=s;
 const g=tile.getContext('2d'),im=g.createImageData(s,s),d=im.data;
 let seed=973;
 for(let i=0;i<d.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const r1=seed/4294967296;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const r2=seed/4294967296;
  const v=128+Math.round((r1+r2-1)*96);
  d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;
 }
 g.putImageData(im,0,0);
 return _printGrainTile=tile;
}
function printScene(set,n,size=920){
 const key=set+':'+n+':'+size;
 if(sceneCache.has(key))return sceneCache.get(key);
 const a=document.createElement('canvas');a.width=a.height=size;
 const g=a.getContext('2d'),P=Math.PI,C=Math.cos,S=Math.sin;
 g.scale(size/800,size/800);g.lineCap='round';g.lineJoin='round';
 let seed=973+set*1051+n*31;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function polar(x,y,r,t){return[x+r*C(t),y+r*S(t)]}
 function grad(c,y=0,h=800){const b=g.createLinearGradient(0,y,0,y+h);c.forEach((k,i)=>b.addColorStop(i/(c.length-1),k));return b}
 function put(x,y,s,r,action){g.save();g.translate(x,y);g.scale(s,s);g.rotate(r);action();g.restore()}
 function oval(c,x,y,w,h=w,r=0,stroke=0){g.beginPath();g.ellipse(x,y,w,h,r,0,2*P);if(stroke){g.strokeStyle=c;g.lineWidth=stroke;g.stroke()}else{g.fillStyle=c;g.fill()}}
 function line(c,w,...pts){g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 function poly(c,...pts){g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fillStyle=c;g.fill()}
 function path(c,p,s=0){const pp=new Path2D(p);if(s){g.strokeStyle=c;g.lineWidth=s;g.stroke(pp)}else{g.fillStyle=c;g.fill(pp)}}
 function hills(y,c,s=1){
  const pts=[-2,810];let u=rand()*5;
  for(let x=-2;x<818;x+=13){pts.push(x,y+(52*S(.009*x+u)+20*C(x*.033+u)+5*rand())*s)}
  poly(c,...pts,828,810)
 }
 function bird(x,y,z,col='#283c45'){put(x,y,z,0,()=>path(col,'M-44 4 Q-16 -6 0 15 Q11 -8 45 -12 Q19 0 1 22 Q-15 6 -44 4Z'))}
 function cloud(x,y,s,col){put(x,y,s,0,()=>{for(let i=-3;i<4;i++)oval(col,39*i,-rand()*10,36+rand()*21,14+rand()*25);line(col,6,-127,9,168,9)})}
 function stars(count,bot){
  for(let i=0;i<count;i++){const x=rand()*800,y=rand()*bot,r=rand()*3+.7;oval('#ffe8b0',x,y,r);if(i%12===0){line('#fff2d4',1.8,x-2*r,y,x+2*r,y);line('#fff2d4',1.8,x,y-3*r,x,y+3*r)}}
 }
 function pine(x,y,h,c){
  put(x,y,h/100,0,()=>{rect(c,-2,-100,4,100);for(let i=0;i<5;i++){let w=9+i*3.7,u=-104+16*i;poly(c,0,u,w,u+31,0,u+27,-w,u+31)}})
 }
 function water(y,main,light){
  rect(main,0,y,800,800-y)
  for(let i=0;i<210;i++){let x=rand()*814-12,v=rand()*(800-y)+y;rect(light,x,v,8+rand()*97,1+rand()*3)}
 }
 function boat(x,y,s,col,sail=false){
  put(x,y,s,0,()=>{oval('#18232735',0,17,109,9);poly(col,-114,-15,134,-18,95,12,-78,11);line('#ffdaad',4,-107,-11,127,-15);
   if(sail){line('#313d38',5,0,-192,0,-19);poly('#faf1cc',-91,-34,-9,-183,-9,-34);poly('#e6af67',9,-164,99,-34,9,-34)}
   else{path('#865537','M-70 -17 Q-47 -87 34 -24L38 -15Z');line('#342d28',6,37,-64,114,16);oval('#392e25',50,-52,12);poly('#e4bc78',24,-53,47,-70,71,-53)}})
 }
 function hut(x,y,s,col,roof='#38434b'){
  put(x,y,s,0,()=>{rect(col,-80,-94,160,95);poly(roof,-106,-89,-38,-147,52,-147,100,-89);poly(col,5,-90,51,-138,91,-90);rect('#523e31',36,-63,28,63);rect('#294248',-60,-65,55,39);rect('#f7c277',-55,-60,44,30);line(roof,4,-31,-60,-31,-30);line(roof,4,-94,-91,94,-91)})
 }
 function leaf(x,y,r,z,col,v='#f7eab899'){put(x,y,z,r,()=>{path(col,'M0 0 Q-79 -38 -15 -140 Q38 -72 0 0Z');path(v,'M-1 -3Q-22 -79 -15 -126',2)})}
 function flower(x,y,z,col='#e9895c',pollen='#664522',num=7){
  put(x,y,z,rand(),()=>{for(let i=0;i<num;i++){const a=i*2*P/num;oval(col,29*C(a),29*S(a),34,17,a)}oval(pollen,0,0,17);for(let i=0;i<10;i++)oval('#fae2a9',rand()*18-9,rand()*18-9,1.6)})
 }
 function mug(x,y,z,r,col,tea='#71402c'){
  put(x,y,z,r,()=>{oval('#603b2855',0,99,140,38);oval('#fcdfaa',0,83,145,41);oval('#ad714a',0,83,109,29,0,5);oval(col,80,-6,56,48,0,17);path(col,'M-98 -66Q-90 88 -25 90L27 90Q93 85 98 -66Z');oval('#ffedca',0,-64,98,39);oval(tea,0,-61,86,30);path('#f5cb86','M-59 -65Q-32 -81 -4 -70Q38 -57 55 -68',4);path('#ffffff8c','M-71 -28Q-68 32 -40 44',8)})
 }
 function glint(x,y,r,c){poly(c,x-r,y,x-r*.18,y-r*.19,x,y-r*1.45,x+r*.16,y-r*.18,x+r,y,x+r*.18,y+r*.17,x,y+r*1.45,x-r*.17,y+r*.2)}
 if(set===0){
  rect(grad(['#9fbab3','#ece7cf','#afc1b4']),0,0,800,800);
  for(let j=0;j<3;j++)hills(205+85*j,['#aabbb1','#7e9d97','#507d74'][j],.54+j*.2);
  for(let i=0;i<5;i++)cloud(rand()*790,248+rand()*141,.3+rand()*.6,'#eaebd8ac');
  if(n===0){
   for(let j=-1;j<6;j++)hut(j*180,493,.76+rand()*.55,j%2?'#f3e5c9':'#dde0cb');
   water(492,grad(['#618983','#a2a78a'],491,380),'#e7eac436');
   boat(470,636,1.1,'#303e39');bird(448,131,.67);bird(367,182,.34);
   for(let i=0;i<17;i++){const x=i*14;line('#2e5554',5,x-16,-12,x+43,136+rand()*175)}
  }else if(n===1){
   rect('#e5dac0',0,112,800,700);
   for(let i=-1;i<9;i++){const p=i*110;rect('#324948',p,172,77,431);for(let j=0;j<6;j++)rect('#617267',p+7+12*j,186,6,384)}
   for(let i=-1;i<8;i++)rect('#837a65',-10,607+i*37,920,33);
   rect('#394644',0,51,810,125);for(let i=-1;i<16;i++){rect('#263332',i*59,-20,54,165);oval('#505e57',i*59+26,145,25)}
   put(395,398,1.45,-.13,()=>{line('#70462b',7,0,-38,0,187);for(let j=0;j<28;j++)poly(j%2?'#c14433':'#dc6242',0,0,...polar(0,0,183,j*P/14),...polar(0,0,183,(j+1)*P/14));oval('#ece7c8',0,0,183,183,0,4);oval('#ae3325',0,0,147,147,0,3);oval('#532e24',0,0,12)});
  }else if(n===2){
   water(315,grad(['#70aba3','#244e54'],315,485),'#fff5ad35');
   for(let i=0;i<110;i++)rect('#daf1d357',rand()*800,321+rand()*85,rand()*120,5);
   path('#344b43','M-10 315Q391 20 810 340L810 560 712 550Q387 76 91 518L-10 573Z');
   path('#938675','M-10 315Q391 20 810 340L810 520Q394 -27 -10 527Z');
   for(let i=-1;i<20;i++){let x=44*i;let y=166+(x-397)**2*.00099;line('#454938',8,x,y-46,x,y+17)}
   path('#393d35','M0 286Q401 -19 800 300',9);
   boat(394,564,1.08,'#493b33');oval('#c46342',519,154,36,16);line('#3c3531',10,519,153,514,192);
   for(let x of [100,219,660])oval('#ebd9978a',x,672+rand()*50,45,11,0,3)
  }else{
   for(let i=0;i<5;i++)hut(i*215,470,1.05,'#e8e0c7');
   water(468,'#496d67','#c2d5ba53');
   rect('#694d39',0,554,800,246);for(let i=0;i<5;i++)rect('#4c3f2f',0,554+i*62,800,3);
   rect('#3f342a',0,0,84,801);rect('#3f342a',718,0,84,801);rect('#392e27',0,0,804,62);
   mug(408,555,1.32,.04,'#d1d6c1','#a38440');path('#fcfce094','M374 427 Q428 396 368 337 T391 220',6);
   for(let i=0;i<6;i++)leaf(617+i*19,708,-.84+i*.2,.86,'#465c38')
  }
  for(let i=0;i<132;i++){const x=rand()*800,y=rand()*530;line('#edf0d45d',1.5,x,y,x-7,y+33)}
 }else if(set===1){
  rect(grad([['#202438','#805579','#eba87d'],['#132037','#3c6c8c','#e3ccb1'],['#0b1b34','#195276','#66978b'],['#102345','#54527b','#f5b27c']][n]),0,0,800,800);
  stars(210,490);
  if(n===0){
   oval('#ffe2a7',463,309,113);hills(422,'#55506c',1);hills(500,'#353a56',1.8);hills(610,'#162d41',1);
   for(let i=-3;i<17;i++)pine(i*53,752,100+rand()*180,'#102738');
   bird(250,260,.45,'#ffce8d');bird(294,240,.31,'#ffce8d')
  }else if(n===1){
   line('#c9d9ff87',3,117,193,310,163,396,309,587,264,605,412,452,527,236,443,191,313,117,193);
   for(const [x,y] of [[117,193],[310,163],[396,309],[587,264],[605,412],[452,527],[236,443],[191,313]])glint(x,y,rand()*15+12,'#fbdea7')
   hills(632,'#173954',1.3);pine(115,845,418,'#142738');pine(704,860,304,'#142738')
  }else if(n===2){
   for(let j=0;j<480;j++){
    const x=rand()*930-40;oval('#ecf2d556',x,590-.73*x+(rand()+rand()+rand()-1.5)*143,rand()*3)
   }
   line('#fff3c7',5,606,156,316,368);glint(316,368,13,'#ffffd0')
   hills(523,'#1b4052',.63);hills(611,'#122e42',.63)
   poly('#ef9844',157,665,345,448,500,661);poly('#ffd364',345,448,500,661,606,637,489,451);poly('#7c4227',260,664,350,488,406,661);
   line('#fff2b9',5,179,649,345,448,499,658);
   pine(641,713,383,'#0c2639');pine(734,736,321,'#0c2639')
  }else{
   oval('#ffe9bf',523,180,84);oval('#2c3956',553,149,82);
   hills(464,'#473e59',1.28);hills(515,'#293250',1);
   water(555,grad(['#906a7e','#152b48'],545,255),'#a4b9c855')
   for(let i=0;i<56;i++){const y=rand()*265;rect('#ffdc8d8a',514+rand()*(46+y*.21)-46,y+550,rand()*(67+y*.17),3)}
   pine(106,839,473,'#101d34');pine(696,815,353,'#0c233c')
  }
 }else if(set===2){
  const cream='#fff3d5',navy='#154661',orange='#c74629';
  rect(grad(['#5fbbcd','#c6e4d5','#f9ce91']),0,0,800,800);
  cloud(123,164,1.33,cream);cloud(520,275,.9,cream);water(412,'#277998','#77cdda73');
  if(n===0){
   hills(660,'#e5b968',.88);
   poly('#486559',-100,546,317,484,549,592,914,620,903,767,-40,755)
   put(344,558,1,0,()=>{
    poly(cream,-74,6,-40,-301,40,-301,76,6);poly(orange,-61,-92,-57,-161,57,-161,63,-92);
    rect(navy,-53,-378,106,84);rect('#fbd078',-38,-364,76,46);poly(orange,-82,-377,0,-435,86,-377);rect(navy,-71,-309,142,18);rect(navy,-15,-59,29,61);line(navy,4,0,-449,0,-415);
   });hut(503,573,.59,cream,orange);bird(583,193,.85);bird(676,118,.39)
  }else if(n===1){
   boat(491,556,1.54,navy,true);boat(105,484,.62,navy,true);
   for(let j=0;j<3;j++)bird(221+j*90,213-j*36,.8-j*.12,navy)
   for(let i=0;i<5;i++)path('#91d0c1','M-23 '+(643+i*48)+' q50 -40 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0',8)
  }else if(n===2){
   rect('#ebc88c',0,0,800,800);rect('#0e6173',0,0,800,274);
   for(let i=0;i<39;i++){const x=rand()*900;oval('#fff4d8',x,196+69*Math.sin(x*.008),73,37)}
   for(let i=0;i<300;i++)oval('#b26d4054',rand()*812,315+rand()*483,rand()*2.4);
   put(389,478,1,.22,()=>{for(let i=-6;i<=6;i++)put(0,137,1,i*.161,()=>{oval(i%2?'#c55331':'#ed8a47',0,-141,50,151);line('#ffdfa1',5,0,-282,0,-40)});oval('#fff0c8',0,123,62,35)});
   for(let i=0;i<6;i++)oval('#fff5d6',rand()*760,617+rand()*160,4+rand()*17,6,rand()*3)
  }else{
   rect(grad(['#e47145','#ffc179']),0,0,800,440);oval('#fff1b2',463,359,136);water(429,'#227687','#88bbad73')
   for(let i=0;i<67;i++)rect('#ffda795b',344+rand()*175,431+rand()*369,rand()*135,4);
   for(let j=0;j<3;j++)bird(294+j*90,252-j*36,.73-j*.13,navy)
   poly(navy,0,666,512,635,542,681,0,782);rect(navy,102,565,24,235);rect(navy,385,558,25,230);line(navy,9,118,575,270,609,397,570)
  }
 }else if(set===3){
  const brick='#ad512d',warm='#f8da93',dark='#593022';
  rect('#edb979',0,0,800,800);for(let j=0;j<16;j++){line('#be703c65',3,0,j*57,805,j*57)}
  const baguette=(x,y,z,t)=>put(x,y,z,t,()=>{
   oval('#683c2060',16,16,86,260);oval('#a8471d',0,0,89,266);oval('#d77d29',0,-9,84,248);
   for(let i=-2;i<=2;i++){oval('#f4b454',-5,i*75,30,70,.95);oval('#fce0a0',-8,i*75,18,58,.95)}
   for(let k=0;k<87;k++)oval('#f4bc67',rand()*109-54,rand()*317-164,2+rand()*3)
  })
  if(!n){
   rect('#e59c57',0,0,800,800);rect('#4e695e',55,200,699,567);rect('#2b403d',81,223,416,438);rect('#312c23',526,226,199,551)
   rect('#e4bc7c',110,248,360,352);rect('#94b2a1',548,246,157,348)
   for(let i=0;i<7;i++)baguette(141+i*49,480,.35,.25*Math.cos(i))
   for(let j=0;j<10;j++){const col=j%2?brick:'#ffebbe';rect(col,80*j,0,80,174);oval(col,80*j+40,177,40)}
   rect(dark,261,226,238,84);for(let j=0;j<3;j++)baguette(337+j*39,269,.106,.57)
   rect(brick,0,684,805,133);rect(dark,0,737,800,14)
  }else if(n===1){
   put(400,400,1,-.35,()=>{rect('#fff6d9',-258,-390,503,816);for(let j=-12;j<13;j++)line('#bf734760',2,-251,j*33,244,j*33)})
   baguette(328,397,1.28,-.42);baguette(526,415,1.1,.19)
   for(let i=0;i<96;i++)oval('#ffebba',107+rand()*495,666+rand()*97,2+rand()*4)
  }else if(n===2){
   rect('#3e735f',0,0,800,800);for(let i=0;i<24;i++){rect('#97b69558',i*39,0,13,900);rect('#97b6953f',0,i*39,900,13)}
   oval('#faedc7',364,399,282);oval('#dc9051',364,399,254,254,0,5)
   put(379,406,1,.21,()=>{path('#a54725','M-143 178 L-149 -48 Q-178 -188 3 -187 Q194 -199 144 -38 L143 174Z');path('#f2b85e','M-119 150L-129 -55 Q-143 -167 3 -163 Q168 -177 124 -34L119 148Z');rect('#ffdf95',-94,-30,179,106);for(let j=0;j<4;j++)oval('#ffe6a4',rand()*147-74,rand()*222-121,7)})
   for(let x of [552,617,660])oval('#904026',x,203+rand()*90,37)
  }else{
   rect('#546b54',0,0,800,454);rect('#efcd8d',95,0,661,386);rect('#557c68',458,0,27,422);rect('#557c68',95,238,663,33);mug(428,530,1.59,.035,'#f3dfb4');baguette(152,548,.57,.21)
   path('#fff6de9d','M341 350Q379 319 350 275T365 195M443 362 Q479 339 433 297T459 216',8)
  }
 }else if(set===4){
  const clay='#b55232',sage='#497453',pine='#1d5142';
  rect(grad(['#95b9a1','#fde5b8']),0,0,800,800);
  for(let x of [80,547])rect('#fff4c15a',x,0,20,800);rect('#4f7053',0,632,800,190)
  const pot=(x,y,s,c)=>put(x,y,s,0,()=>{poly(c,-102,0,102,0,74,154,-74,154);rect('#ea9960',-113,-17,226,42);oval('#683926',0,-12,105,21);rect('#fac59362',-68,35,14,95)})
  if(n===0){
   for(let i=0;i<3;i++){let x=151+i*231,scale=[.79,1.16,.82][i];pot(x,560,scale,clay);for(let j=-3;j<4;j++)leaf(x,530,.34*j,(1.27+rand()*.98)*scale,j%2?sage:pine)}
  }else if(n===1){
   const base='#d5deac';rect(base,0,0,800,800)
   for(let i=-3;i<4;i++){const a=i*1.05;leaf(384,509,a,3.4+rand(),i%2?sage:pine)}
   for(let i=0;i<16;i++){let x=135+rand()*514,y=147+rand()*463;oval('#e6ffeb7d',x,y,rand()*19+8);oval('#fffefa',x-6,y-6,4)}
  }else if(n===2){
   pot(377,560,1.19,clay)
   for(let i=0;i<6;i++){let x=136+i*94,y=170+rand()*205;line(pine,8,378,552,x,y);leaf(367,500,(i-3)*.58,1.7+(i%2)*.3,sage);flower(x,y,.96+rand()*.43,i%2?'#e86c32':'#fff6de')}
  }else{
   rect('#df943e',0,0,800,800);oval('#ffdfa1',390,297,213);for(let x=0;x<=4;x++)rect('#5e4d35',x*240-35,0,17,800);
   rect('#8b502c',0,628,800,210);rect('#513d29',0,534,800,18)
   for(let x of [167,670]){pot(x,534,.88,'#914632');for(let j=0;j<7;j++)leaf(x,521,(j-3)*.5,1.4+rand(),j%2?sage:pine)}
   mug(397,580,1.03,0,'#ddd9ac')
  }
 }else if(set===6){
  const dark='#392934',red='#b7472c',gold='#ffb442',cream='#fff0c7',teal='#326258';
  rect(grad(['#dc8747','#ffcb7a']),0,0,800,800);
  function bowl(x,y,r){oval(dark,x,y+r*.56,r*.89,r*.31);oval(cream,x,y,r,r*.84);oval(red,x,y,r*.84,r*.69,0,5);oval('#e9c991',x,y,r*.68,r*.55)}
  function dumpling(x,y,r){put(x,y,1,r,()=>{
   path('#b26d39','M-57 26Q-8-84 57 26Q0 54-57 26Z');
   path(cream,'M-57 19Q-8-90 57 19Q0 45-57 19Z');
   for(let j=-2;j<=2;j++)line('#dfb475',4,j*13,-15+Math.abs(j)*7,j*16,9);
  })}
  if(n===0||n===3){
   rect(n?dark:red,0,0,800,800);
   rect(teal,60,80,680,464);rect(grad(n?['#202638','#54415b']:['#734e63','#ffbd75']),78,98,644,426);
   for(let j=0;j<11;j++){
    let x=78+j*59,y=330+rand()*111;rect('#353847',x,y,55,530-y);
    for(let k=0;k<3;k++)if(rand()>.25)rect(gold,x+10,y+12+k*29,13,16)
   }
   for(const x of [227,560])rect(teal,x,97,14,440);
   rect(teal,78,271,644,13);
   oval('#ffe49535',400,318,230,220);
   line(dark,7,400,0,400,131);oval(gold,400,207,49);
   path(n?red:dark,'M225 207Q243 94 400 117Q557 94 575 207Z');oval(cream,400,207,175,16);
   for(let x of [195,598]){rect(dark,x-89,461,178,185);rect(red,x-70,482,140,118)}
   oval('#7c3b2c',400,710,535,143);oval('#f3aa53',400,676,535,143);
   if(!n){bowl(190,643,77);bowl(607,643,77);oval(cream,400,630,115,66);for(let j=-1;j<=1;j++)dumpling(400+j*61,630,j*.5)}
   else{bowl(418,639,62);line(red,9,500,575,590,681);line(red,9,513,570,601,675);rect(dark,0,0,90,800);rect(dark,690,0,110,800)}
  }else{
   for(let j=0;j<12;j++)line('#b3533338',4,0,j*74,800,j*74-60);
   if(n===1){
    put(364,427,1,-.17,()=>{rect('#a45b36',-285,-246,570,492);rect('#efbc73',-277,-238,554,456);
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)dumpling(j*151,k*122,(rand()-.5)*.7)});
    for(let j=0;j<4;j++)line(teal,15,440+j*23,10,725+j*12,283);
    for(let x of [667,690])line(dark,10,x,400,x+31,769)
   }else{
    bowl(390,395,294);oval(red,390,395,228,185);
    for(let j=0;j<9;j++){let a=TWO(j);dumpling(390+155*C(a),395+119*S(a),a+P/2)}
    for(let j=0;j<16;j++)oval(teal,395+rand()*108-54,395+rand()*90-45,16,6,rand()*P);
    for(let x of [680,705])line(dark,11,x,230,x+40,680);
    function TWO(j){return j*2*P/9}
   }
  }
 }else if(set===7){
  const ink='#183e46',cat='#d97938',light='#ffe9bb',pink='#cc705f',mat='#44817a';
  rect(grad(['#82b3ac','#ffe8b1']),0,0,800,800);
  if(n===0){
   oval(light,580,190,95);cloud(214,184,.94,'#f7efd6');hills(465,'#648980');hills(539,mat);
   rect(ink,63,0,22,625);rect(ink,705,0,22,625);rect(ink,0,320,800,18);rect(ink,0,609,800,191);
   bird(441,203,1.4,ink);bird(358,255,.8,ink);
   oval(cat,358,797,195,239);poly(cat,172,576,182,373,315,479,406,479,531,368,542,578);
   oval(cat,356,558,186,146);oval(light,356,687,128,28);
   for(let x of [302,355,408])oval('#ab4b29',x,478,14,46)
  }else if(n===1){
   for(let i=-5;i<6;i++)line('#f5ebbd77',34,100*i,0,100*i+540,800);
   put(396,390,1,.28,()=>{rect(cat,-133,72,266,520);oval(light,0,50,176,162);
    for(let j=0;j<4;j++){let x=(j-1.5)*84,y=-67+Math.abs(x)*.39;oval(light,x,y,60,92);oval(pink,x,y,31,47)}
    oval(pink,0,54,57,48);oval(pink,-39,85,47,39);oval(pink,39,85,47,39)})
  }else{
   rect(ink,0,0,800,800);oval(mat,400,398,357,357);oval('#31695f',400,430,301,260);
   if(n===2){
    oval(cat,395,394,254,214,-.3);oval(light,390,414,148,129);
    poly(cat,391,415,394,262,474,339,546,335,620,262,631,421);
    oval(cat,511,426,121,102);oval(light,509,466,77,45);
    for(let x of [459,553])path(ink,'M'+(x-19)+' 421q19 19 38 0',7);
    poly(ink,497,450,520,450,508,462);
    path('#ad4c28','M185 389Q137 631 451 587',79);
    path(cat,'M185 388Q137 614 447 578',63);
    for(let x of [343,388,433])line('#a94d29',14,x,198,x+17,241)
   }else{
    path('#e2b064','M-20 403Q219 135 346 381T581 515Q750 343 827 455',9);
    oval('#1e514b',388,518,142,48);oval('#f6bd63',369,416,115);
    for(let j=-3;j<=3;j++)oval('#b55839',368+j*10,415,54,106,.54+j*.14,4);
    for(let j=0;j<7;j++)line('#ffe799',6,275+j*10,380-j*8,400+j*10,510-j*10)
   }
  }
 }else{
  rect(grad(['#6a8ca8','#d8d0c4','#f9debd']),0,0,800,800);oval('#fde2a8',475,239,103)
  const snow='#fff6e5',deep='#2e4a62';
  for(let i=0;i<4;i++){
   const x=i*250-93,y=rand()*154+178;
   poly('#8da2b6',x-237,y+395,x,y,x+310,y+380);poly('#b6c4d1',x,y,x+89,y+207,x+55,y+157,x+240,y+403,x+333,y+377);
   poly(snow,x-86,y+144,x,y,x+125,y+153,x+33,y+92,x+18,y+121,x-3,y+64)
  }
  hills(545,'#c7d5dc');hills(650,snow,.67);
  if(!n){
   for(let i=0;i<10;i++)pine(i*100,610+rand()*87,120+rand()*187,deep)
   poly('#9d3022',-20,453,811,342,811,535,-20,643);poly('#ffefce',-5,460,810,350,810,384,-5,490);
   for(let j=0;j<7;j++)put(j*135,540-j*18.3,1,-.136,()=>{rect('#364251',-10,-35,105,78);rect('#f3bc7a',-2,-26,89,60);line(deep,4,41,-32,41,38)})
   line(deep,19,-4,661,808,549);line('#6a4738',4,-10,172,810,59);rect('#5a4639',653,51,14,568)
  }else if(n===1){
   for(let i=0;i<36;i++){let x=rand()*824,y=538+rand()*166,h=80+rand()*240;pine(x,y,h,i%2?'#476277':deep);pine(x-10,y-h*.14,h*.79,'#e1ebec')}
   for(let j=0;j<10;j++)oval('#a0b5c3',360+70*C(j*.4)+(j%2?26:-26),618+j*22,10+j*.4,17,.4)
  }else if(n===2){
   for(let j=0;j<6;j++)pine(142+133*j,551,194+rand()*162,deep)
   hut(388,636,1.82,'#b35e3c','#4b4c50');line(snow,16,196,462,318,357,492,357,575,473)
   rect('#634135',277,309,45,94);path('#f9f5dbbb','M290 282Q248 237 355 196 T431 103',19);pine(117,760,392,deep)
  }else{
   rect('#2f5374ce',0,0,800,800);stars(115,365);hills(624,'#97b5ca',.56);
   for(let j=0;j<26;j++){let x=rand()*845,y=503+rand()*123;hut(x,y,.22+rand()*.54,deep,'#c9deef')}
   for(let i=0;i<10;i++)pine(i*100,830,100+rand()*207,'#152b49')
   line('#fbe7ae',6,328,227,496,199);glint(496,199,21,snow)
  }
  for(let i=0;i<124;i++)oval('#fffefa99',rand()*800,rand()*800,rand()*3+.5)
 }
 const pat=g.createPattern(getPrintGrainTile(),'repeat');
 if(pat){
  const ox=-(((set*67+n*43)%256+256)%256),oy=-(((set*113+n*89)%256+256)%256);
  g.save();
  g.setTransform(1,0,0,1,ox,oy);
  g.globalCompositeOperation='overlay';
  g.globalAlpha=.28;
  g.fillStyle=pat;
  g.fillRect(-ox,-oy,size,size);
  g.restore();
 }
 if(sceneCache.size>=48)sceneCache.delete(sceneCache.keys().next().value);
 sceneCache.set(key,a);
 return a;
}

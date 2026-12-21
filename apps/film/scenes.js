// Original poster illustrations generated locally. No photo or font services.
let _sceneryGrainTile;
function getSceneryGrainTile() {
  if (_sceneryGrainTile) return _sceneryGrainTile;
  const s = 256;
  const tile = document.createElement('canvas');
  tile.width = tile.height = s;
  const g = tile.getContext('2d');
  const img = g.createImageData(s, s);
  const d = img.data;
  let seed = 3712;
  const next = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < d.length; i += 4) {
    const v = 128 + Math.round((next() + next() - 1) * 96);
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return (_sceneryGrainTile = tile);
}
function scenery(index) {
  const art=document.createElement('canvas');
  const w=art.width=[950,660,660,800,960,700,850,950,730][index];
  const h=art.height=[680,860,860,800,720,880,760,640,840][index];
  const c=art.getContext('2d');
  let seed=3712+index;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function fill(color,x=0,y=0,a=w,b=h){c.fillStyle=color;c.fillRect(x,y,a,b)}
  function disk(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  function shape(color,...pts){c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()}
  function gradient(start,end,...colors){
    const g=c.createLinearGradient(0,start,0,end);
    colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x));return g;
  }
  function mountains(y,amp,col){
    const pts=[0,h],off=rnd()*80;
    for(let x=0;x<=w+6;x+=6) pts.push(x,y+amp*(Math.sin(x/127+off)*.52+Math.sin(x/51+off)*.33+Math.sin(x/16+off)*.11+rnd()*.07));
    shape(col,...pts,w,h);
  }
  function birds(x,y,n){
    c.strokeStyle='#21373e';c.lineWidth=2.2;
    for(let i=0;i<n;i++){
      const bx=x+i*37,by=y+rnd()*53;
      c.beginPath();c.moveTo(bx-13,by-3);c.quadraticCurveTo(bx-5,by-5,bx,by+3);c.quadraticCurveTo(bx+5,by-6,bx+14,by-7);c.stroke();
    }
  }
  const type=index%4;
  if(type===0||type===3){
    const day=type===0,sx=w*(day?.68:.44),sy=h*.38,bottom=h*.54;
    fill(day?gradient(0,bottom,'#28759b','#94cddb','#ffe7be'):gradient(0,bottom,'#735e88','#da8086','#ffb580','#ffe5a0'));
    disk(sx,sy,day?54:80,day?'#fff0bf':'#fff3c4');
    mountains(bottom-22,43,day?'#5c9297':'#b47477');
    mountains(bottom-5,24,day?'#396575':'#854f61');
    fill(day?gradient(bottom,h,'#5aafb2','#047887','#13516b'):gradient(bottom,h,'#fa9d75','#c96365','#5c4d68'),0,bottom);
    for(let i=0;i<1700;i++){
      const y=bottom+rnd()*(h-bottom),x=rnd()*w;
      const bright=Math.abs(sx-x)<(y-bottom)*.24+35&&rnd()>.22;
      fill(bright?'#ffefd1b0':'#f9eddc35',x,y,(rnd()*39+2)*((y-bottom)/h+.45),rnd()*3);
    }
    if(day){
      const x=w*.39,y=h*.72;
      shape('#122e45',x-56,y,x+57,y,x+35,y+15,x-39,y+15);
      shape('#fff2d1',x+1,y-135,x-52,y-7,x,y-8);
      shape('#ce5236',x+6,y-103,x+7,y-6,x+50,y-6);
      fill('#262f30',x,y-140,3,143);
      shape('#164950',0,h,0,h*.66,w*.19,h*.86,w*.44,h);birds(w*.24,h*.24,4);
    } else{
      shape('#292d49',0,h*.78,w*.17,h*.89,w*.51,h,0,h);
      shape('#343452',w,h*.74,w*.73,h*.85,w*.55,h,w,h);birds(w*.59,h*.21,4);
    }
  } else if(type===1){
    fill(gradient(0,h*.7,'#3e6f87','#c9d9cd','#ffe1bb'));
    disk(w*.31,h*.31,57,'#fff3cc');
    const xx=w*.55,y=h*.28;
    shape('#a8a7a2',-190,h*.64,xx,y,w+100,h*.64);
    shape('#516b7a',xx,y,xx+75,y+110,xx+66,y+179,w,h*.65,150,h*.61);
    shape('#f7e8cf',xx,y,xx-170,y+135,xx-82,y+93,xx-84,y+119,xx-8,y+58,xx+4,y+96,xx+42,y+91,xx+120,y+163,xx+103,y+110);
    mountains(h*.51,49,'#5e8584');mountains(h*.61,65,'#306368');mountains(h*.73,43,'#174248');
    for(let i=0;i<500;i++){
      const x=rnd()*w,y=h*(.6+rnd()*.52),s=(y/h-.54)*200;
      const col=y>h*.83?'#102e35':y>h*.73?'#17383d':'#215057';
      shape(col,x-s*.3,y,x,y-s*1.4,x+s*.3,y);fill(col,x-2,y-1,4,s*.34);
    }
    birds(w*.16,h*.36,3);
  } else {
    fill(gradient(0,h*.52,'#256983','#7ac2c3','#f6dcad'));
    for(let i=0;i<100;i++){
      const x=rnd()*.37*w+w*.36;
      disk(x,h*.33+Math.sin(x/42)*25+rnd()*23,rnd()*28,'#fff4dcc4');
    }
    mountains(h*.5,25,'#538586');mountains(h*.55,36,'#366665');
    shape('#ceaa52',0,h*.61,w*.5,h*.53,w,h*.63,w,h,0,h);
    for(let i=0;i<6;i++){
      const x=w*(.23+i*.09),y=h*.57-rnd()*44;
      fill(i%2?'#e2c791':'#fdf4d8',x,y,59,45);
      shape('#ad4936',x-7,y+3,x+23,y-24,x+67,y+3);fill('#574640',x+9,y+19,12,20);
    }
    mountains(h*.68,47,'#748345');
    for(let i=0;i<2700;i++){
      const x=rnd()*w,y=h*(.67+rnd()*.35),s=(y/h-.64)*24;
      const color=['#f6c161','#ed9852','#e3b445','#ebd273','#ac6d28','#f0d699'][Math.floor(rnd()*6)];
      fill('#74672590',x,y,s/4,s*6);disk(x,y,s*rnd()+1,color);
    }
    shape('#f3d59b',w*.38,h,w*.62,h*.77,w*.48,h*.68,w*.53,h*.68,w*.73,h*.77,w*.69,h);
    birds(w*.17,h*.19,4);
  }
  if(index>3)fill(['#efa35130','#5254bf27','#f3a3ab2a','#1963bd28','#9c517f3d'][index-4]);
  const pat=c.createPattern(getSceneryGrainTile(),'repeat');
  if(pat){
    const ox=-((index*73)%256),oy=-((index*137)%256);
    c.save();
    c.globalCompositeOperation='overlay';
    c.globalAlpha=.14;
    c.translate(ox,oy);
    c.fillStyle=pat;
    c.fillRect(-ox,-oy,w,h);
    c.restore();
  }
  return art;
}

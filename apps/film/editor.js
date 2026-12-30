'use strict';
const $=id=>document.getElementById(id);
const canvas=$('poster'), pen=canvas.getContext('2d'), W=1200,H=1600;
const presets=[
  {name:'暗房胶卷',paper:'#1c282b',ink:'#f2e9d4',accent:'#efb066'},
  {name:'牛皮纸袋',paper:'#d7b47b',ink:'#382e26',accent:'#783d27'},
  {name:'美术馆',paper:'#faf8ee',ink:'#252526',accent:'#71392c'},
  {name:'航程票根',paper:'#e8f1eb',ink:'#16435b',accent:'#b14125'}
];
const tones=[['原色','none'],['暖阳','sepia(.35) saturate(1.18) contrast(.96)'],['海风','hue-rotate(15deg) saturate(.80) contrast(1.05)'],['银盐','grayscale(1) contrast(1.17)']];
let count=4,layout=0,tone=0,inDemo=true,selected=0,draft=[],slots=[],busy=false,resultUrl;
const samples=[],photos=[];
let storyCode=-1,storyLine=0;
function storyName(defaultTitle){
 return storyCode>=0?($('story-heading').value.trim()||filmStories[storyCode].style):defaultTitle;
}
const font='"PingFang SC","Microsoft YaHei",sans-serif';
const mono='Consolas, "Courier New", monospace';
function item(image){return {image,scale:1,x:.5,y:.5}}
function demo(i){
  if (!samples[i])samples[i]=item(scenery(i));
  return {...samples[i]};
}
function ensureSamples(){if(inDemo)for(let i=0;i<count;i++)photos[i]??=demo(i)}
let filmReady=false,thumbsRendered=false;
function ensureFilmReady(){
  if(filmReady)return;
  filmReady=true;
  if(!photos.some(Boolean))ensureSamples();
  if(!slots.length)refresh();
}
function msg(text){
  const t=$('toast');
  t.textContent=text;t.classList.remove('toast-hidden');
  clearTimeout(msg.timeout);msg.timeout=setTimeout(()=>t.classList.add('toast-hidden'),3300);
}
function mark(group,value){Array.from($(group).children).forEach(b=>b.setAttribute('aria-pressed',String(+b.value===value)))}
function button(group,val,name,onclick){
  const b=document.createElement('button');b.type='button';b.value=val;
  b.textContent=name;b.onclick=onclick;$(group).append(b);return b;
}
function thumbnail(b,w,h){
  const t=document.createElement('canvas');t.width=w;t.height=h;
  t.setAttribute('aria-hidden','true');b.prepend(t);return t.getContext('2d');
}
const layoutThumbs=[],toneThumbs=[];
for(const n of [4,6,9])button('counts',n,n+' 张',()=>{ensureFilmReady();count=n;ensureSamples();refresh()});
presets.forEach((p,i)=>{
  const b=button('layouts',i,p.name,()=>{ensureFilmReady();layout=i;refresh()});
  layoutThumbs.push([p,i,thumbnail(b,150,108)]);
});
tones.forEach(([name],i)=>{
  const b=button('filters',i,name,()=>{ensureFilmReady();tone=i;draw()});
  toneThumbs.push([i,thumbnail(b,172,88)]);
});
function renderThumbnails(){
  if(thumbsRendered)return;
  thumbsRendered=true;
  const previewPhotos=[0,1,2,3].map(demo);
  layoutThumbs.forEach(([p,i,c])=>{
    c.fillStyle=p.paper;c.fillRect(0,0,150,108);
    const box=(x,y,w,h,k)=>{c.fillStyle=i===1?'#fbf1d8':p.ink;c.fillRect(x-2,y-2,w+4,h+4);drawImage(c,previewPhotos[k],x,y,w,h,0)};
    if(i===2){box(9,12,73,84,0);box(93,12,47,36,1);box(93,60,47,36,2)}
    else if(i===3){
      c.fillStyle=p.ink;c.fillRect(0,0,150,16);
      for(let j=0;j<3;j++)box(6+j*49,26,39,51,j);
      for(let j=0;j<20;j++)c.fillRect(7+j*3,88,1+j%2,12);
    }else{
      for(let j=0;j<4;j++)box(23+j%2*55,10+Math.floor(j/2)*48,49,40,j);
      if(i===0){c.fillStyle='#f3e9d2';for(let j=0;j<8;j++)for(const x of [6,137])c.fillRect(x,5+j*13,7,7)}
      else {c.fillStyle='#fdf2cead';c.fillRect(54,4,39,10);c.fillRect(54,94,39,10)}
    }
  });
  toneThumbs.forEach(([i,c])=>drawImage(c,previewPhotos[3],0,0,172,88,i));
}
function initCanvases(){
  renderThumbnails();
  ensureFilmReady();
}
function rect(color,x,y,w,h){pen.fillStyle=color;pen.fillRect(x,y,w,h)}
function label(text,x,y,max,color,size,face=font,weight=500,align='left'){
  pen.fillStyle=color;pen.textAlign=align;pen.textBaseline='middle';
  pen.font=weight+' '+size+'px '+face;
  const wide=pen.measureText(text).width;
  if(wide>max)pen.font=weight+' '+Math.floor(size*max/wide)+'px '+face;
  pen.fillText(text,x,y,max);
}
function grid(k,n){
  const cols=n===9?3:2,rows=n/cols;
  const [pad,top,end,gap,vgap]=[[96,222,1300,24,43],[89,245,1309,45,53],[74,218,1285,32,52],[73,267,1250,22,22]][k];
  let w=(W-pad*2-gap*(cols-1))/cols,h=(end-top-vgap*(rows-1))/rows;
  const list=[];
  if(k===2){
    // One large focal work on a gallery wall. Other prints sit in columns beside it.
    const small=n===4?1:n===6?1:2,levels=n===4?3:n===6?5:4;
    const large=n===4?702:n===6?755:520;
    list.push({x:pad,y:top,w:large,h:end-top});
    w=(W-pad*2-large-gap*small)/small;h=(end-top-vgap*(levels-1))/levels;
    for(let i=0;i<n-1;i++)list.push({x:pad+large+gap+(i%small)*(w+gap),y:top+Math.floor(i/small)*(h+vgap),w,h});
    return list;
  }
  for(let i=0;i<n;i++)list.push({x:pad+(i%cols)*(w+gap),y:top+Math.floor(i/cols)*(h+vgap),w,h});
  return list;
}
// A keyed strip keeps keyboard focus and avoids repainting whenever captions change.
function syncStrip(){
  const strip=$('contact-sheet');
  strip.dataset.count=count;
  while(strip.children.length>count)strip.lastChild.remove();
  for(let i=0;i<count;i++){
    const photo=photos[i];
    let tile=strip.children[i];
    if(!tile){
      tile=document.createElement('button');
      tile.type='button';
      tile.innerHTML='<canvas width="152" height="152" aria-hidden="true"></canvas><span>'+String(i+1).padStart(2,'0')+'</span>';
      tile.onclick=()=>openEdit(i);
      strip.append(tile);
    }
    tile.disabled=busy;
    if(tile.photo===photo&&tile.tone===tone&&tile.crop===[photo?.x,photo?.y,photo?.scale].join())continue;
    tile.photo=photo;tile.tone=tone;tile.crop=[photo?.x,photo?.y,photo?.scale].join();
    tile.classList.toggle('vacant',!photo);
    tile.setAttribute('aria-label',(photo?'编辑':'补选')+'第 '+String(i+1).padStart(2,'0')+' 张');
    const ctx=tile.firstChild.getContext('2d');
    ctx.clearRect(0,0,152,152);
    if(photo)drawImage(ctx,photo,0,0,152,152,tone);
  }
}
function missing(){ensureFilmReady();return slots.reduce((n,_,i)=>n+!photos[i],0)}
function refresh(){
  if(photos.some(Boolean))filmReady=true;
  slots=grid(layout,count);
  $('route').hidden=layout!==3;
  mark('counts',count);mark('layouts',layout);
  $('targets').replaceChildren();
  slots.forEach(({x,y,w,h},i)=>{
    const b=button('targets',i,'',()=>openEdit(i));
    b.dataset.frame=String(i+1).padStart(2,'0');
    b.setAttribute('aria-label','编辑第 '+(i+1)+' 张照片');
    Object.assign(b.style,{left:x/W*100+'%',top:y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%'});
  });
  draw();
}
function drawImage(c,photo,x,y,w,h,t){
  const img=photo.image,z=Math.max(w/img.width,h/img.height)*photo.scale;
  const sw=w/z,sh=h/z,sx=(img.width-sw)*photo.x,sy=(img.height-sh)*photo.y;
  c.save();
  const nativeFilter='filter' in c;
  if(nativeFilter)c.filter=tones[t][1];
  c.drawImage(img,sx,sy,sw,sh,x,y,w,h);
  c.restore();
  if(t&&!nativeFilter){
    // Keep the exported look distinct on older Canvas implementations.
    const pixels=c.getImageData(x,y,w,h),d=pixels.data;
    for(let n=0;n<d.length;n+=4){
      const r=d[n],g=d[n+1],b=d[n+2],l=.213*r+.715*g+.072*b;
      if(t===3)d[n]=d[n+1]=d[n+2]=(l-128)*1.17+128;
      if(t===1){d[n]=r*1.04+14;d[n+1]=g*.94+12;d[n+2]=b*.84+8}
      if(t===2){d[n]=r*.74+l*.18;d[n+1]=g*.85+l*.15+5;d[n+2]=b*.88+l*.15+7}
    }
    c.putImageData(pixels,x,y);
  }
}
let kraftGrain;
function getKraftGrain(){
  if(kraftGrain)return kraftGrain;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');
  let v=8374;
  for(let i=0;i<12500;i++){v=(Math.imul(1664525,v)+1013904223)>>>0;g.fillStyle=i%2?'#81340a19':'#fff4dd44';g.fillRect(v%W,(v>>>12)%H,3+v%8,1.3)}
  return kraftGrain=c;
}
function draw(){
  if(!slots.length){ensureFilmReady();return}
  mark('filters',tone);
  $('frame-total').textContent=presets[layout].name+'    /    '+String(count).padStart(2,'0')+' 张';
  document.body.dataset.paper=String(layout);
  const {paper,ink,accent}=presets[layout];
  rect(paper,0,0,W,H);
  const year=$('year').value.trim()||'━━';
  const tags=[0,1,2].map(i=>$('tag'+i).value.trim()).filter(Boolean).join('    /    ');
  const end=$('closing').value.trim();
  const code=String(count).padStart(2,'0')+' FRAMES';
  if(layout===0){
    for(let i=0;i<34;i++)for(const x of [21,1145]){
      pen.beginPath();if(pen.roundRect)pen.roundRect(x,22+i*46,34,23,4);else pen.rect(x,22+i*46,34,23);pen.fillStyle='#e1dfcf';pen.fill();
    }
    label(year,88,115,410,ink,129,mono,700);
    label(storyName('拾 光 档 案'),1104,85,399,ink,51,font,600,'right');
    for(let j=0;j<5;j++)rect(['#ce6e38','#e6b05c','#f4db8b','#688b83','#376459'][j],508+j*29,76,23,63);
    rect('#fff3cb77',694,75,2,64);
    label('35 mm   /   '+code,1104,150,580,accent,31,mono,400,'right');
    rect('#b9ac8866',96,191,1008,1.5);
  } else if(layout===1){
    pen.drawImage(getKraftGrain(),0,0);
    rect('#6a502c',0,182,W,3);rect('#efd5a4',0,185,W,2);
    label(storyName('年度影像档案'),75,94,670,ink,67,font,700);
    pen.strokeStyle=accent;pen.lineWidth=4;pen.strokeRect(831,44,290,96);
    label(year,976,93,268,accent,72,mono,700,'center');
  } else if(layout===2){
    label(storyName('这一年的展览'),72,101,782,ink,83,'SimSun,serif',600);
    label(year,1129,105,333,accent,95,mono,500,'right');rect(ink,74,180,1052,2);
  } else{
    rect(ink,0,0,W,108);label(storyName('回忆登机牌'),70,52,560,paper,46,font,700);
    label(year+'   /   '+code,1130,55,538,paper,39,mono,600,'right');
    label($('from').value.trim()||'出发',72,181,440,ink,62,font,650);
    label('⟶',600,179,123,accent,85,font,500,'center');
    label($('to').value.trim()||'抵达',1128,181,440,ink,62,font,650,'right');
    for(let i=0;i<48;i++)rect('#437480',i*25,1309,13,2);
    for(const x of [0,W]){pen.beginPath();pen.arc(x,1309,32,0,Math.PI*2);pen.fillStyle='#fff';pen.fill()}
  }
  slots.forEach(({x,y,w,h},i)=>{
    if(layout===1){
      rect('#46321947',x-10,y-9,w+31,h+32);rect('#fff6df',x-14,y-14,w+28,h+28);
      rect('#fff1c59c',x+w/2-60,y-29,120,23);
    }
    const targetBtn=$('targets').children[i];
    if(targetBtn){
      targetBtn.classList.toggle('is-empty',!photos[i]);
      targetBtn.setAttribute('aria-label',(photos[i]?'编辑第 ':'放入第 ')+(i+1)+' 张照片');
    }
    if(photos[i]) drawImage(pen,photos[i],x,y,w,h,tone);
    else{
      const dark=layout===0;
      rect(dark?'#263437':'#f2ece0',x,y,w,h);
      pen.save();
      pen.strokeStyle=dark?'#e3ae6455':'#8f372245';
      pen.lineWidth=2;
      pen.setLineDash([10,8]);
      pen.strokeRect(x+14,y+14,w-28,h-28);
      pen.setLineDash([]);
      const m=Math.min(24,w*.12,h*.12);
      pen.strokeStyle=dark?'#efb066cc':accent;
      pen.lineWidth=3;
      for(const [cx,cy,dx,dy] of [[x+14,y+14,1,1],[x+w-14,y+14,-1,1],[x+14,y+h-14,1,-1],[x+w-14,y+h-14,-1,-1]]){
        pen.beginPath();pen.moveTo(cx,cy+dy*m);pen.lineTo(cx,cy);pen.lineTo(cx+dx*m,cy);pen.stroke();
      }
      pen.strokeStyle=dark?'#f2e9d430':'#382e2624';
      pen.lineWidth=1.5;
      pen.beginPath();pen.moveTo(x+w/2-18,y+h/2-28);pen.lineTo(x+w/2+18,y+h/2-28);pen.moveTo(x+w/2,y+h/2-46);pen.lineTo(x+w/2,y+h/2-10);pen.stroke();
      pen.restore();
      label('FRAME '+String(i+1).padStart(2,'0'),x+w/2,y+h/2-28,w*.76,dark?'#e3ae64':accent,22,mono,600,'center');
      label('＋ 放入底片',x+w/2,y+h/2+24,w*.8,ink,32,font,600,'center');
    }
    if(layout===0){
      const g=pen.createLinearGradient(x,y,x+w,y+h);
      g.addColorStop(0,'#080d0e30');g.addColorStop(.3,'#ffedbc03');g.addColorStop(1,'#29120f19');
      rect(g,x,y,w,h);
      if(photos[i]){
       pen.strokeStyle='#c9aa7647';pen.lineWidth=2;pen.strokeRect(x+2,y+2,w-4,h-4);
       label('◆   '+String(i+1).padStart(2,'0')+' A',x+w,y+h+19,w*.45,'#f3be77',18,mono,400,'right');
      }
    }
    if(layout===0||layout===2)label((layout===0?'▶    ':'No. ')+String(i+1).padStart(2,'0'),x,y+h+19,w,accent,22,mono,550);
  });
  if(layout===3){
    for(let i=0;i<58;i++)rect(ink,867+i*4.5,1366,1.5+(i*13%3),86);
    label(tags,70,1394,744,accent,43,font,600);
    label(end,70,1510,1060,ink,40);
  }else{
    label(tags,600,1406,990,accent,45,font,600,'center');
    label(end,600,1505,1010,ink,41,font,500,'center');
  }
  const need=missing();
  if(storyCode>=0){
   const meta=filmStories[storyCode];
   const y=layout===3?1264:1345;
   if(layout!==3||count===4){
    const x=layout===0?94:66;
    rect(ink,x,y-13,7,26);
    label('VOL. '+String(storyCode+1).padStart(2,'0')+'     '+meta.name,x+23,y,433,ink,23,mono,500);
    label(String(count).padStart(2,'0')+'  /  '+tones[tone][0],W-x,y,340,ink,23,mono,500,'right');
   }
  }
  syncStrip();
  $('status').textContent=inDemo?'原创样片':need?'还差 '+need+' 张':'已选 '+count+' 张';
  $('pick').lastElementChild.textContent=inDemo?'换成我的照片':need?'补选照片':'重新选图';
}
let redrawId;
['year','tag0','tag1','tag2','closing','from','to'].forEach((k,i)=>{
  $(k).value=[new Date().getFullYear(),'远方','晴天','慢慢走','那些在路上的日子，后来都成了光。','海边','山间'][i];
  $(k).oninput=()=>{if(k==='year')$(k).value=$(k).value.replace(/\D/g,'');cancelAnimationFrame(redrawId);redrawId=requestAnimationFrame(draw)};
});
mark('counts',count);mark('layouts',layout);mark('filters',tone);
$('frame-total').textContent=presets[layout].name+'    /    '+String(count).padStart(2,'0')+' 张';
document.body.dataset.paper=String(layout);
const scheduleCanvases=()=>requestAnimationFrame(initCanvases);
if(document.readyState==='complete')scheduleCanvases();
else document.addEventListener('DOMContentLoaded',scheduleCanvases,{once:true});
async function decode(f){
  if(f.size>35*1024*1024||!/^image\/(jpeg|png|webp|avif|gif|heic|heif|bmp)$/i.test(f.type))throw new Error('format');
  const url=URL.createObjectURL(f);
  try{
    const pic=new Image();pic.src=url;await pic.decode();
    const a=document.createElement('canvas');
    const scale=Math.min(1,1800/Math.max(pic.naturalWidth,pic.naturalHeight));
    a.width=Math.max(1,Math.round(pic.naturalWidth*scale));a.height=Math.max(1,Math.round(pic.naturalHeight*scale));
    a.getContext('2d').drawImage(pic,0,0,a.width,a.height);return item(a);
  }finally{URL.revokeObjectURL(url)}
}
function lock(b){
  busy=b;
  for(const el of document.querySelectorAll('#layouts button,#filters button'))el.disabled=b;
  for(const id of ['pick','save','replace','done','prev','next','cancel','reset-crop','zoom','crop-undo','crop-redo','pan-up','pan-down','pan-left','pan-right'])$(id).disabled=b;
  for(const el of document.querySelectorAll('#counts button,#targets button,#contact-sheet button'))el.disabled=b;
  if($('edit').open&&!b)preview();
}
$('pick').onclick=()=>{ensureFilmReady();$('batch').click()};
$('batch').onchange=async(e)=>{
  ensureFilmReady();
  const files=[...e.target.files];e.target.value='';
  if(!files.length||busy)return;
  const add=!inDemo&&missing()>0;
  const indices=slots.map((_,i)=>i).filter(i=>!add||!photos[i]);
  if(!add&&!inDemo&&!confirm('将替换当前页的照片和裁切设置。已保存的底片不受影响。继续吗？'))return;
  lock(true);$('notice').textContent='正在读取本机照片…';
  try{
    const ready=[];
    for(const f of files.slice(0,indices.length))ready.push(await decode(f));
    if(!add)photos.length=0;
    if(!add)window.dispatchEvent(new Event("film:new"));inDemo=false;ready.forEach((photo,i)=>photos[indices[i]]=photo);refresh();
    if(files.length>indices.length)msg('本次使用前 '+indices.length+' 张，多出的照片未导入。');
  }catch{msg('读取失败，已保留原图。请选用 35 MB 以内的 JPEG、PNG 或 WebP。')}
  finally{lock(false);$('notice').textContent='只在当前浏览器处理。下次继续排版前，请主动保存草稿。'}
};
function openEdit(i){
  if(busy)return;
  ensureFilmReady();
  selected=i;draft=photos.map(p=>p&&{...p});
  if(!draft[i]){$('single').click();return}
  clearSteps();$('edit').showModal();preview();
}
const cut=$('crop'),ctx=cut.getContext('2d');
const cropBack=[],cropForward=[];
let zoomStart=null;
function frameState(){
  return {selected,changed:draft.changed,frames:draft.map(p=>p&&{...p})};
}
function clearSteps(){
  cancelPreview();
  cropBack.length=cropForward.length=0;zoomStart=null;drag=null;
}
function updateSteps(){
  $('crop-undo').disabled=busy||!cropBack.length;
  $('crop-redo').disabled=busy||!cropForward.length;
}
function noteChange(before){
  if(!before)return;
  const prev=before.frames[before.selected],cur=draft[selected];
  if(before.selected===selected&&prev.image===cur.image&&prev.scale===cur.scale&&prev.x===cur.x&&prev.y===cur.y)return;
  cropBack.push(before);
  if(cropBack.length>12)cropBack.shift();
  cropForward.length=0;updateSteps();
}
function stepCrop(from,to){
  if(!from.length||busy||drag)return;
  to.push(frameState());
  const snapshot=from.pop();
  selected=snapshot.selected;draft=snapshot.frames;draft.changed=snapshot.changed;zoomStart=null;preview();
}
$('crop-undo').onclick=()=>stepCrop(cropBack,cropForward);
$('crop-redo').onclick=()=>stepCrop(cropForward,cropBack);
$('grid-toggle').onclick=()=>{
  const on=cut.parentElement.classList.toggle('thirds');
  $('grid-toggle').setAttribute('aria-pressed',String(on));
};
const panButtons=[
  ['pan-up',0,1,'pan-down'],
  ['pan-down',0,-1,'pan-up'],
  ['pan-left',1,0,'pan-right'],
  ['pan-right',-1,0,'pan-left']
];
function panOverflow(cur){
  const scale=Math.max(cut.width/cur.image.width,cut.height/cur.image.height)*cur.scale;
  return {
    x:cur.image.width*scale>cut.width+.01,
    y:cur.image.height*scale>cut.height+.01
  };
}
function nudgeCrop(dx,dy,step){
  const cur=draft[selected];
  if(!cur||busy||drag)return;
  const over=panOverflow(cur),before=frameState();
  if(dx&&over.x)cur.x=Math.min(1,Math.max(0,cur.x+dx*step));
  if(dy&&over.y)cur.y=Math.min(1,Math.max(0,cur.y+dy*step));
  if(cur.x<1e-6)cur.x=0;else if(cur.x>1-1e-6)cur.x=1;
  if(cur.y<1e-6)cur.y=0;else if(cur.y>1-1e-6)cur.y=1;
  noteChange(before);preview();
}
function syncPanButtons(cur){
  const active=document.activeElement;
  const over=panOverflow(cur);
  let activeOpp=null;
  for(const [id,dx,dy,oppId] of panButtons){
    const btn=$(id);
    const atEdge=(dx>0&&cur.x>=1-1e-6)||(dx<0&&cur.x<=1e-6)||(dy>0&&cur.y>=1-1e-6)||(dy<0&&cur.y<=1e-6);
    const noAxis=(dx!==0&&!over.x)||(dy!==0&&!over.y);
    btn.disabled=busy||noAxis||atEdge;
    if(btn===active)activeOpp=oppId;
  }
  if(activeOpp&&active.disabled&&!busy){
    const opp=$(activeOpp);
    if(!opp.disabled)opp.focus();
    else if(!$('reset-crop').disabled)$('reset-crop').focus();
    else if(!$('done').disabled)$('done').focus();
  }
}
for(const [id,dx,dy] of panButtons){
  $(id).onclick=e=>nudgeCrop(dx,dy,e.shiftKey ? .1 : .05);
}
cut.onkeydown=e=>{
  const direction={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(!direction||busy||drag)return;
  e.preventDefault();
  nudgeCrop(direction[0],direction[1],e.shiftKey ? .1 : .01);
};
let previewRafId=0;
function cancelPreview(){
  if(!previewRafId)return;
  cancelAnimationFrame(previewRafId);
  previewRafId=0;
}
function schedulePreview(){
  if(previewRafId)return;
  previewRafId=requestAnimationFrame(()=>{previewRafId=0;preview()});
}
function preview(){
  cancelPreview();
  const slot=slots[selected],cur=draft[selected];
  if(!slot||!cur)return;
  const {w,h}=slot;
  const k=Math.min(780/w,820/h);
  const targetWidth=Math.round(w*k),targetHeight=Math.round(h*k);
  if(cut.width!==targetWidth||cut.height!==targetHeight){cut.width=targetWidth;cut.height=targetHeight}
  else ctx.clearRect(0,0,cut.width,cut.height);
  drawImage(ctx,cur,0,0,cut.width,cut.height,tone);
  $('zoom').value=cur.scale;
  $('zoom-val').textContent=cur.scale.toFixed(2)+'×';
  cut.parentElement.style.setProperty('--aspect',cut.width/cut.height);
  updateSteps();
  $('reset-crop').disabled=busy||(cur.scale===1&&cur.x===.5&&cur.y===.5);
  syncPanButtons(cur);
  $('frameTitle').textContent='第 '+(selected+1)+' 张 · 拖动裁切';
  $('prev').disabled=selected===0;$('next').disabled=selected===count-1;
}
function move(dir){
  const to=selected+dir;
  if(to<0||to>=count)return;
  const current=dir<0?$('prev'):$('next'),other=dir<0?$('next'):$('prev');
  const before=frameState();
  [draft[selected],draft[to]]=[draft[to],draft[selected]];selected=to;noteChange(before);preview();
  if(current.disabled)(other.disabled?$('done'):other).focus();
}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('zoom').oninput=e=>{
  zoomStart??=frameState();
  const cur=draft[selected];
  cur.scale=+e.target.value;
  $('zoom-val').textContent=cur.scale.toFixed(2)+'×';
  schedulePreview();
};
$('zoom').onchange=()=>{noteChange(zoomStart);zoomStart=null};
$('reset-crop').onclick=()=>{const cur=draft[selected];if(!cur||busy)return;const before=frameState();cur.scale=1;cur.x=.5;cur.y=.5;noteChange(before);preview()};
let drag;
cut.onpointerdown=e=>{
  if(busy||drag)return;
  cut.setPointerCapture(e.pointerId);
  drag={before:frameState(),pointer:e.pointerId,x:e.clientX,y:e.clientY,start:{...draft[selected]},rect:cut.getBoundingClientRect()};
};
cut.onpointermove=e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  const {start,rect}=drag,s=start.image,r=Math.max(rect.width/s.width,rect.height/s.height)*start.scale;
  const crop=draft[selected],clamp=v=>Math.max(0,Math.min(1,v));
  const prevX=crop.x,prevY=crop.y;
  if(s.width*r-rect.width>.5)crop.x=clamp(start.x-(e.clientX-drag.x)/Math.max(1,s.width*r-rect.width));
  if(s.height*r-rect.height>.5)crop.y=clamp(start.y-(e.clientY-drag.y)/Math.max(1,s.height*r-rect.height));
  if(crop.x!==prevX||crop.y!==prevY)schedulePreview();
};
cut.onpointerup=cut.onpointercancel=cut.onlostpointercapture=e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  noteChange(drag.before);drag=null;
};
$('replace').onclick=()=>$('single').click();
$('single').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||busy)return;
  ensureFilmReady();
  lock(true);
  try{
    const pic=await decode(f);
    if($('edit').open){const before=frameState();draft[selected]=pic;draft.changed=true;noteChange(before);preview()}
    else{photos[selected]=pic;draw()}
  }catch{
    if($('edit').open)$('frameTitle').textContent='未能读取，已保留原图';
    else msg('图片无法读取，请换一张 JPEG 或 PNG。');
  }finally{lock(false)}
};
$('edit').onclick=e=>{if(e.target===$('edit')&&!busy)$('edit').close()};
$('edit').oncancel=e=>{if(busy)e.preventDefault()};
$('edit').onclose=()=>{cancelPreview();draft=[];clearSteps()};
$('cancel').onclick=()=>$('edit').close();
$('done').onclick=()=>{
  photos.splice(0,photos.length,...draft);
  if(draft.changed)inDemo=false;
  $('edit').close();draw();
};
$('save').onclick=()=>{
  if(busy)return;
  ensureFilmReady();
  if(missing()){msg('还有 '+missing()+' 个空位，请补选照片再保存。');return}
  draw();lock(true);
  const name='胶卷档案袋-'+($('year').value||'留影')+'-'+presets[layout].name+'.png';
  canvas.toBlob(blob=>{
    lock(false);if(!blob){msg('导出失败，请重试。');return}
    const share=$('file-share');share.hidden=true;
    if(navigator.share&&navigator.canShare){
     try{
      const file=new File([blob],name,{type:'image/png'});
      if(navigator.canShare({files:[file]})){
       share.hidden=false;
       share.onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')$('result').querySelector('.note').textContent='分享暂不可用，请长按成图或下载 PNG。'}};
      }
     }catch{}
    }
    resultUrl=URL.createObjectURL(blob);$('finished').src=resultUrl;
    $('download').href=resultUrl;$('download').download=name;
    $('result').showModal();
  },'image/png');
};
$('closeResult').onclick=()=>$('result').close();
$('result').onclick=e=>{if(e.target===$('result'))$('result').close()};
$('result').onclose=()=>{URL.revokeObjectURL(resultUrl);$('file-share').onclick=null;$('finished').removeAttribute('src');$('download').removeAttribute('href')};

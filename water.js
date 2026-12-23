/* Small damped wave field, seeded by pointer strokes. Only the lit crests are painted over the existing fan. */
(() => {
 const hero=document.querySelector('.hero'),feature=hero.querySelector('[data-theme=fan]');
 const pond=document.getElementById('surface'),control=document.getElementById('water'),more=document.getElementById('drop');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ctx=pond.getContext('2d',{alpha:true});
 if(!ctx){control.hidden=more.hidden=true;return}
 let w,h,now,prev,frame,intersecting=true,born=0,lastStep=0,lastPoint=0,idle,lastX=0,lastY=0;
 let enabled=!reduced.matches;
 function resize(){
  const r=pond.getBoundingClientRect();if(!r.width)return;
  const side=Math.floor(Math.min(712,r.width*.75)),depth=Math.max(64,Math.round(side*r.height/r.width));
  if(side===w&&depth===h)return;
  w=pond.width=side;h=pond.height=depth;
  now=new Float32Array(w*h);prev=new Float32Array(w*h);
  frame=ctx.createImageData(w,h);
  ctx.clearRect(0,0,w,h);
 }
 function active(){return enabled&&intersecting&&!document.hidden&&feature.classList.contains('current')&&!document.body.classList.contains('watching')}
 function drop(x,y,strength=2.5,r=7){
  if(!active()||!now)return;
  r=Math.max(3,Math.floor(r));x=Math.round(x);y=Math.round(y);
  for(let j=Math.max(1,y-r);j<=Math.min(h-2,y+r);j++){
   for(let i=Math.max(1,x-r);i<=Math.min(w-2,x+r);i++){
    const d=((i-x)*(i-x)+(j-y)*(j-y))/(r*r);
    if(d<1)now[j*w+i]+=strength*(1-d)*(1-d);
   }
  }
  born=performance.now();
  if(!idle)idle=requestAnimationFrame(update);
 }
 function update(ms){
  idle=0;
  if(!active()||ms-born>2800){ctx.clearRect(0,0,w,h);now.fill(0);prev.fill(0);return}
  idle=requestAnimationFrame(update);
  if(ms-lastStep<28)return;
  lastStep=ms;
  for(let p=0;p<2;p++){
   for(let y=1;y<h-1;y++){
    for(let i=y*w+1,stop=i+w-2;i<stop;i++){
     prev[i]=((now[i-1]+now[i+1]+now[i-w]+now[i+w])*.5-prev[i])*.983;
    }
   }
   [prev,now]=[now,prev]
  }
  const pixels=frame.data;
  for(let y=1;y<h-1;y++){
   for(let i=y*w+1,stop=i+w-2;i<stop;i++){
    const dx=now[i-1]-now[i+1],dy=now[i-w]-now[i+w];
    const slope=(dx*.56+dy*.84)*1.4;
    const a=Math.min(200,Math.abs(slope)*430);
    const k=i*4;pixels[k+3]=a;
    if(a<2)continue;
    if(slope>0){pixels[k]=250;pixels[k+1]=218;pixels[k+2]=150}
    else{pixels[k]=6;pixels[k+1]=45;pixels[k+2]=38}
   }
  }
  ctx.putImageData(frame,0,0);
 }
 function point(e){
  if(!active()||e.target.closest('button,a,input'))return;
  const r=pond.getBoundingClientRect();
  const x=(e.clientX-r.left)*w/r.width,y=(e.clientY-r.top)*h/r.height;
  const tap=e.type==='pointerdown';
  if(y<0||x<0||x>w||y>h)return;
  if(!tap&&(performance.now()-lastPoint<43||(Math.abs(x-lastX)+Math.abs(y-lastY)<2)))return;
  drop(x,y,tap?6.8:2.55,tap?10:5);
  lastPoint=performance.now();lastX=x;lastY=y;
 }
 function sync(){
  control.setAttribute('aria-pressed',String(enabled));
  control.textContent=enabled?'水纹已开':'开启水纹';
  control.setAttribute('aria-label',enabled?'水纹已开 · 点击关闭互动水纹':'开启水纹 · 开启互动水纹');
  more.hidden=!enabled;
 }
 function sprinkle(){drop(.68*w,.44*h,6.4,11);setTimeout(()=>drop(.79*w,.54*h,4.2,8),205)}
 hero.addEventListener('pointermove',point,{passive:true});hero.addEventListener('pointerdown',point,{passive:true});
 more.onclick=sprinkle;
 control.onclick=()=>{enabled=!enabled;sync();if(enabled)sprinkle()};
 reduced.addEventListener('change',()=>{enabled=!reduced.matches;sync()});
 new ResizeObserver(resize).observe(pond);
 new IntersectionObserver(entries=>{intersecting=entries[0].isIntersecting}).observe(hero);
 const tools=document.querySelector('.water-tools');
 new MutationObserver(()=>{tools.hidden=!feature.classList.contains('current')}).observe(feature,{attributeFilter:['class']});
 sync();resize();
 if(enabled&&!location.hash)setTimeout(sprinkle,900);
})();

(() => {
 const nativeDecode=typeof HTMLImageElement!=='undefined'&&HTMLImageElement.prototype.decode;
 const hydrateImg=im=>{if(im.dataset.src){im.src=im.dataset.src;im.removeAttribute('data-src')}if(Object.prototype.hasOwnProperty.call(im,'decode'))delete im.decode};
 const io='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const e of entries){
   if(!e.isIntersecting)continue;
   hydrateImg(e.target);
   io.unobserve(e.target);
   const themes=e.target.closest&&e.target.closest('#themes');
   if(themes)themes.querySelectorAll('img[data-src]').forEach(im=>{hydrateImg(im);io.unobserve(im)});
  }
 },{rootMargin:'40px 0px'}):null;
 const observeLazyImages=(root=document)=>{
  const imgs=Array.from(root.querySelectorAll('img[data-src]')).filter(im=>!(im.closest&&im.closest('.mount')));
  if(io)imgs.forEach(im=>{
   if(nativeDecode)im.decode=function(){hydrateImg(this);io.unobserve(this);return nativeDecode.call(this)};
   io.observe(im);
  });
  else imgs.forEach(hydrateImg);
 };
 window.observeLazyImages=observeLazyImages;
 observeLazyImages(document);
 const $=s=>document.querySelector(s),box=$('#lightbox'),img=box.querySelector('img');
 const video=$('video'),moments=[...document.querySelectorAll('.moments button')];
 const captions=window.HuazizaiCaptions?window.HuazizaiCaptions.bind(video):null;
 const still=video.poster;
 let pending=null,lastTrigger=null;
 const setClipStatus=msg=>{
  let el=$('.clip .clip-status');
  if(!msg){if(el)el.remove();return}
  if(!el){el=document.createElement('p');el.className='clip-status';el.setAttribute('role','status');$('.clip').append(el)}
  el.textContent=msg;
 };
 function pointAt(sec){
  video.pause();pending=sec;
  if(video.readyState>=1){
   video.currentTime=sec;
   pending=null;
   setClipStatus('');
   if(captions)captions.sync();
  }else{
   setClipStatus('正在加载短片画面…');
   if(video.networkState!==2)video.load();
  }
 }
 video.addEventListener('loadedmetadata',()=>{
  setClipStatus('');
  const note=$('.clip .unavailable');
  if(note)note.remove();
  if(pending!==null){video.currentTime=pending;pending=null}
  if(captions)captions.sync();
 });
 function mark(){
  let i=0;
  for(let n=0;n<moments.length;n++)if(video.currentTime>=Number(moments[n].dataset.time)-.02)i=n;
  moments.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 }
 moments.forEach(b=>b.onclick=()=>{pointAt(+b.dataset.time);moments.forEach(v=>v.setAttribute('aria-pressed',String(b===v)))});
 video.addEventListener('timeupdate',mark);
 video.addEventListener('error',()=>{
  setClipStatus('');
  video.poster=still;
  if(captions)captions.sync();
  const note=$('.clip .unavailable')||document.createElement('p');
  note.className='unavailable';note.textContent='短片暂未加载，请检查网络或打开加长版。';
  $('.clip').append(note);
 });
 document.querySelectorAll('.enlarge').forEach(button=>{
  const label=button.getAttribute('aria-label');
  if(label&&!label.startsWith('放大查看')){
   button.setAttribute('aria-label',label.startsWith('放大')?'放大查看'+label.slice(2):'放大查看'+label);
  }
  button.onclick=()=>{
   lastTrigger=button;
   video.pause();img.alt=button.querySelector("img").alt;img.src=button.dataset.image;
   box.showModal();
   box.scrollTop=0;box.scrollLeft=0;
  };
 });
 function toggle(){
  img.classList.toggle('zoom');img.setAttribute('aria-pressed',String(img.classList.contains('zoom')));
 }
 img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-pressed','false');
 img.onclick=toggle;
 img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}};
 $('#dismiss').onclick=()=>box.close();
 box.onclose=()=>{img.classList.remove('zoom');img.setAttribute('aria-pressed','false');if(lastTrigger&&lastTrigger.isConnected)lastTrigger.focus();lastTrigger=null};
 box.onclick=e=>{if(e.target===box)box.close()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
 window.addEventListener('pagehide',()=>video.pause());
})();

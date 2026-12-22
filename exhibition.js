(() => {
 const byId=id=>document.getElementById(id);
 const rail=byId('exhibits'),close=byId('artview'),before=byId('earlier'),after=byId('later'),room=byId('showroom');
 const toggle=room.querySelector('.all-samples');
 function adjust(){
  before.disabled=rail.scrollLeft<3;
  after.disabled=rail.scrollLeft>rail.scrollWidth-rail.clientWidth-3;
  room.classList.toggle('end',after.disabled);
 }
 [before,after].forEach((b,i)=>b.onclick=()=>rail.scrollBy({left:(2*i-1)*(rail.clientWidth-rail.firstElementChild.clientWidth*.65),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
 new ResizeObserver(adjust).observe(rail);
 rail.addEventListener('scroll',adjust,{passive:true});
 toggle.onclick=()=>{
  const open=room.classList.toggle('all');
  toggle.setAttribute('aria-expanded',open);toggle.textContent=open?'收起展览':'展开全部';
  if(!open)rail.scrollLeft=0;
  adjust();
 };
 const l=close.querySelector('.see'),a=close.querySelector('.play'),img=close.querySelector('img');
 const themes={
  film:{entry:'?story=3',gallery:'rolls',label:'浏览八卷'},
  photocard:{entry:'?edition=1',gallery:'themes',label:'浏览八套'},
  itabag:{entry:'?edition=5',gallery:'themes',label:'浏览八组'}
 };
 const originals=[...rail.children],prints=[...byId('memory-prints').content.children];
 const resetLabel=rail.getAttribute('aria-label');
 let newest=true;
 function selectRail(memory){
  rail.replaceChildren(...(memory?prints:originals));
  if(window.observeLazyImages)window.observeLazyImages(rail);
  byId('memories').setAttribute('aria-pressed',String(memory));
  byId('salon-title').querySelector('sup').textContent=rail.childElementCount;
  rail.setAttribute('aria-label',memory?'生活手记，'+prints.length+' 张纪念册示例图，可横向滑动':resetLabel);
  rail.scrollLeft=0;adjust()
 }
 byId('memories').onclick=()=>{
  selectRail(true);
  for(const tab of ['classic','recent'])byId(tab).setAttribute('aria-pressed','false')
 };
 function switchSet(flag){
  selectRail(false);newest=flag;
  byId('classic').setAttribute('aria-pressed',String(!flag));byId('recent').setAttribute('aria-pressed',String(flag));
  for(const fig of rail.querySelectorAll('.display')){
   const k=fig.dataset.project,dir='./exhibit/'+(flag?'volumes/':'')+k;
   const sample=fig.querySelector('.sample'),pic=sample.querySelector('img');
   const t=flag?fig.dataset.current:fig.dataset.old;
   sample.dataset.large=dir+'.webp';pic.dataset.src=dir+'-small.webp';pic.removeAttribute('src');pic.alt=t;
   sample.setAttribute('aria-label','放大查看'+t);fig.querySelector('h3').textContent=t;
   fig.querySelector('a').href='./products/'+k+'/'+(flag?'#volume':'');
  }
  if(window.observeLazyImages)window.observeLazyImages(rail);
  rail.scrollLeft=0;adjust()
 }
 byId('classic').onclick=()=>switchSet(false);byId('recent').onclick=()=>switchSet(true);
 if(new URLSearchParams(location.search).get('exhibit')==='memories'){
  byId('memories').click();
  if(!room.classList.contains('all'))toggle.click();
 }
 for(const figNode of [...originals,...prints]){
  const b=figNode.querySelector('.sample');
  b.onclick=()=>{
   const fig=b.parentNode,k=fig.dataset.project;
   img.src=b.dataset.large;img.alt=b.querySelector('img').alt;
   l.removeAttribute('download');
   if(prints.includes(fig)){
    const ext=(b.dataset.large.match(/\.[^.?#]+$/)||['.png'])[0];
    l.href=b.dataset.large;l.download=img.alt+ext;l.textContent='下载样图';
    byId('art-title').textContent=img.alt+' · '+fig.dataset.caption;
    a.href=fig.querySelector('a').href;a.textContent=fig.querySelector('a').textContent.split(' · ')[0]+' ↗';
    close.showModal();return
   }
   l.href=fig.querySelector('a').getAttribute('href');l.textContent='看做法';
   byId('art-title').textContent=img.alt+'　·　'+(newest?fig.dataset.caption:'往期精选');
   a.href='./apps/'+k+'/'+(newest?'#selection':'');a.textContent=(newest?fig.dataset.cta:'打开产品')+' ↗';
   const theme=themes[k];
   if(theme){
    l.href='./products/'+k+'/index.html#'+theme.gallery;l.textContent=theme.label;
    if(newest)a.href='./apps/'+k+'/index.html'+theme.entry;
   }
   close.showModal();
  };
 }
 close.querySelector('button').onclick=()=>close.close();
 close.onclick=e=>{if(e.target===close)close.close()};
})();

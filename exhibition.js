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
 for(const b of rail.querySelectorAll('.sample')){
  b.onclick=()=>{
   const fig=b.parentNode,k=fig.dataset.project;
   img.src=b.dataset.large;img.alt=b.querySelector('img').alt;
   l.href=fig.querySelector('a').getAttribute('href');l.textContent='看做法';
   a.href='./apps/'+k+'/';a.textContent='我也来做 ↗';
   close.showModal();
  };
 }
 close.querySelector('button').onclick=()=>close.close();
 close.onclick=e=>{if(e.target===close)close.close()};
})();

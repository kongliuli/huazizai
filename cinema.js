(() => {
 const films = [
  ['fan','水拓漆扇','动手做','把墨滴进水里。旋转入水，再提扇，看看这一把「春水初生」留下了怎样的纹路。','做一把扇'],
  ['shijing','史镜','看看自己','王安石和特斯拉，为什么会出现在同一张答卷上？十二个日常选择，揭开东西方人物的两面镜子。','开始测试'],
  ['film','胶卷档案袋','动手做','四张旅行照片，从一段胶卷变成一座小小的年度美术馆。','整理照片'],
  ['tongpin','同频 · 互猜一局','一起玩','有人提前订好店，有人想见面再商量。选得不一样的两个人，能不能猜中彼此？','一起答题'],
  ['starwhisper','星语塔罗','看看自己','月亮、星星、太阳，三张牌依次翻开。带着心里的问题，读一段属于自己的提示。','进入牌阵'],
  ['photocard','小卡工作室','动手做','从一封信里抽出风景，装裱、题字，留下一套旅行纪念卡。','制作小卡'],
  ['itabag','电子痛包','动手做','把海边、麦田和雪山变成六枚徽章，排进一只粉色痛包。喜欢的风景也可以随身带。','试搭一版'],
  ['quiz','同频默契 · 好友猜题','一起玩','周六睡到中午，还是早起买咖啡？把手机交给朋友，看看五道题里他能猜中几道。','开始猜题'],
  ['wardrobe','今日穿搭签','早期版本','从通勤穿搭里换掉一小块点缀色，看看整套配色会有什么变化。','打开衣橱'],
  ['stars','星星发牌了','早期版本','留意、松开、试试。翻开三张牌，给今天的自己留几个问题。','翻开今日牌'],
  ['pair','同频一下 · 晚饭局','早期版本','一道菜点几分辣？一张餐桌上的三个小选择，轮流作答，再揭晓两人的答案。','进入双人玩法'],
  ['kline','人生 K 线','早期版本','让六条曲线停在同一年，换个年份再看。用一组示例数据，体验时间轴上的对读。','查看时间线']
 ];
 const el=s=>document.querySelector(s);
 const player=el('#player'),movie=el('#movie'),rail=el('#posters'),theater=el('#cinema');
 const clock=el('#durations'),fallback=el('.film-error'),feedback=el('#clip-feedback');
 const pad=n=>String(n).padStart(2,'0');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const captions=window.HuazizaiCaptions;
 let index=0,duration=15,revision=0,previousURL=null,captionMode='showing';
 const directFilm=()=>location.hash.match(/^#film\/([a-z]+)\/(15|18)$/);
 const cover=id=>'./cinema/'+id+'.webp';
 const link=()=>location.pathname+location.search+'#film/'+films[index][0]+'/'+duration;
 rail.innerHTML=films.map(([id,title],i)=>'<button class="poster" data-reel="'+id+'"><span class="print"><img data-src="'+cover(id)+'" width="432" height="768" loading="lazy" alt=""><span class="poster-play"><span class="play-mark" aria-hidden="true"></span>0:15</span></span><span class="reel-name"><small>'+pad(i+1)+'</small>'+title+'</span><span class="sr-only"> 播放短片</span></button>').join('');
 if(window.observeLazyImages)window.observeLazyImages(rail);
 function arrows(){
  el('#backward').disabled=rail.scrollLeft<4;
  el('#forward').disabled=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-4;
 }
 for(const [name,direction] of [['#backward',-1],['#forward',1]]){
  el(name).onclick=()=>rail.scrollBy({left:direction*(rail.clientWidth-rail.firstElementChild.offsetWidth*.55),behavior:reduce.matches?'instant':'smooth'});
 }
 rail.addEventListener('scroll',arrows,{passive:true});
 new ResizeObserver(arrows).observe(rail);
 el('.all-films').onclick=e=>{
  const open=theater.classList.toggle('unfold');
  e.currentTarget.textContent=open?'收起列表':'展开全部';
  e.currentTarget.setAttribute('aria-expanded',open);
  if(!open)rail.scrollLeft=0;
  arrows();
 };
 function play(seq){
  const attempt=movie.play();
  if(attempt)attempt.catch(e=>{
   if(seq!==revision||!player.open||e.name==='AbortError')return;
   if(e.name==='NotAllowedError')feedback.textContent='点画面中的播放键开始';
   else fallback.hidden=false;
  });
 }
 function show(n,seconds=15,autostart=true){
  index=(n+films.length)%films.length;
  const [id,title,type,desc,cta]=films[index];
  const seq=++revision;
  player.scrollTop=0;
  duration=seconds;
  movie.pause();
  feedback.textContent='';
  fallback.hidden=true;
  el('#now-title').textContent=title;
  el('#reel-position').textContent=pad(index+1)+' / '+films.length;
  el('#reel-type').textContent=type;
  el('#synopsis').textContent=desc;
  el('#try-now').href='./apps/'+id+'/';
  el('#try-now').firstChild.nodeValue=cta+' ';
  el('#up-next').textContent=films[(index+1)%films.length][1];
  clock.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.length)===duration));
  movie.setAttribute('aria-label',title+'，'+duration+' 秒');
  if(captions)captionMode=captions.getMode(movie,captionMode);
  movie.poster=cover(id);
  movie.src='./cinema/'+id+'-'+duration+'.mp4';
  if(captions)captions.attach(movie,{id,duration,base:'./cinema/',mode:captionMode,onModeChange:m=>{captionMode=m}});
  el('#raw').href=movie.src;
  if(!player.open){
   previousURL=directFilm()?location.pathname+location.search+'#cinema':location.href;
   player.showModal();
   document.body.classList.add('watching');
  }
  if(location.protocol!=='file:')history.replaceState(null,'',link());
  if(autostart)play(seq);
 }
 function fromHash(){
  const m=directFilm();
  if(!m){if(player.open)player.close();return}
  const pos=films.findIndex(x=>x[0]===m[1]);
  if(pos>=0)show(pos,Number(m[2]),false);
 }
 document.addEventListener('click',e=>{
  const target=e.target.closest('[data-reel]');
  if(!target)return;
  const pos=films.findIndex(x=>x[0]===target.dataset.reel);
  if(pos>=0)show(pos);
 });
 el('#last-film').onclick=()=>show(index-1,duration);
 el('#next-film').onclick=()=>show(index+1,duration);
 el('#retry').onclick=()=>show(index,duration);
 clock.onclick=e=>{
  const sec=Number(e.target.dataset.length);
  if([15,18].includes(sec)&&sec!==duration)show(index,sec);
 };
 el('#copy-film').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);feedback.textContent='已复制这支短片的链接'}
  catch{
   const field=document.createElement('input');
   field.readOnly=true;field.value=location.href;field.setAttribute('aria-label','选中并复制短片链接');
   feedback.replaceChildren(field);field.select();
  }
 };
 movie.onended=()=>{if(player.open&&el('#continuous').checked)show(index+1,duration)};
 movie.onerror=()=>{if(player.open&&movie.hasAttribute('src')&&movie.error)fallback.hidden=false};
 movie.onplaying=()=>{feedback.textContent='';fallback.hidden=true};
 el('.close-film').onclick=()=>player.close();
 player.onclick=e=>{if(e.target===player)player.close()};
 player.addEventListener('keydown',e=>{
  if(e.target===movie||e.target.tagName==='INPUT'||e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1),duration)}
 });
 player.onclose=()=>{
  revision++;
  if(captions){captionMode=captions.getMode(movie,captionMode);captions.clear(movie)}
  movie.pause();movie.removeAttribute('src');movie.load();
  document.body.classList.remove('watching');
  if(directFilm()&&previousURL&&location.protocol!=='file:')history.replaceState(null,'',previousURL);
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&player.open)movie.pause()});
 window.addEventListener('pagehide',()=>movie.pause());
 window.addEventListener('hashchange',fromHash);
 fromHash();
})();

'use strict';
const q=s=>document.querySelector(s);
const items=[
 ['film','胶卷档案袋','动手做','拿着四格拍摄清单，拍完一卷故事。','film'],
 ['tongpin','同频','一起玩','从夜行电台到厨房合伙，一起猜三题。','cups'],
 ['shijing','史镜','看看自己','从一页作品，读懂两位人物的选择。','history'],
 ['fan','水拓漆扇','动手做','八套漆谱，选一层接着画。','fan'],
 ['itabag','电子痛包','动手做','让星星、汽水和小蘑菇排进包里。','bag'],
 ['photocard','小卡工作室','动手做','四幅画和四行小字，做一套纪念卡。','card'],
 ['wardrobe','今日穿搭签','动手做','四季十六套造型，按场合换颜色。','wear'],
 ['starwhisper','星语塔罗','看看自己','从一个生活难题开始，给自己留一问。','night'],
 ['stars','星星发牌了','看看自己','看一处平常会略过的牌画细节。','day'],
 ['kline','人生 K 线','看看自己','选一件具体的小事，写下这一年。','year']
];
const img=(n,cls='',defer=false)=>'<img loading="lazy" class="'+cls+'" alt="" '+(defer?'data-src':'src')+'="./images/'+n+'">';
const filmArt='<div class="strip">'+[1,0,2,3].map(n=>img('scene-'+n+'-400.webp')).join('')+'</div>';
const artwork={
 film:'<div class="strip">'+[1,0,2,3].map(n=>img('scene-'+n+'-400.webp','',true)).join('')+'</div>',
 cups:img('two.jpg','fill',true),
 history:'<div class="portraits"><img loading="lazy" alt="" data-src="./apps/shijing/portraits/su-shi.jpg"><img loading="lazy" alt="" data-src="./apps/shijing/portraits/marie-curie.jpg"></div>',
 fan:img('lacquer-800.webp','fill',true),
 bag:img('bag.webp','fill',true),
 card:'<div class="polaroid">'+img('scene-2-400.webp','',true)+'<span>风吹过麦田</span></div><div class="polaroid">'+img('scene-0-400.webp','',true)+'<span>寄自海边</span></div>',
 wear:img('knit.webp','garment',true)+'<div class="swatches"><i></i><i></i><i></i></div>',
 night:img('star.webp','arcana',true),
 day:'<div class="reading">'+img('temperance.webp','',true)+img('fool.webp','',true)+img('wheel.webp','',true)+'</div>',
 year:img('years.jpg','fill',true)
};
q('#collection').innerHTML=items.map(([id,name,cat,copy,art])=>'<article class="piece" data-group="'+cat+'"><a href="./apps/'+id+'/"><div class="art '+art+'">'+artwork[art]+'</div><div class="caption"><h3>'+name+'</h3><span aria-hidden="true">↗</span></div><p>'+copy+'</p></a><a class="learn" href="./products/'+id+'/">看做法与成品<span class="sr-only">（'+name+'）</span> <span aria-hidden="true">↗</span></a><button class="piece-play" data-reel="'+id+'"><span class="play-mark" aria-hidden="true"></span>短片<span class="sr-only">（'+name+'）</span></button></article>').join('');
const hydrateImg=im=>{if(im.dataset.src){im.src=im.dataset.src;im.removeAttribute('data-src')}};
const io='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const e of entries){
  if(!e.isIntersecting)continue;
  hydrateImg(e.target);
  io.unobserve(e.target);
  const exhibits=e.target.closest('#exhibits');
  if(exhibits)exhibits.querySelectorAll('img[data-src]').forEach(im=>{hydrateImg(im);io.unobserve(im)});
 }
},{rootMargin:'40px 0px'}):null;
const observeLazyImages=(root=document)=>{
 const imgs=Array.from(root.querySelectorAll('img[data-src]')).filter(im=>!im.closest('.hero'));
 if(io)imgs.forEach(im=>io.observe(im));
 else imgs.forEach(hydrateImg);
};
window.observeLazyImages=observeLazyImages;
observeLazyImages(document);
const groups=Array.from(document.querySelectorAll('.filters button'));
groups.forEach((b,i)=>b.onclick=()=>{
 groups.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 let visible=0;
 q('#collection').classList.toggle('filtered',i!==0);
 for(const a of document.querySelectorAll('.piece')){
  a.hidden=i!==0&&b.textContent!==a.dataset.group;
  if(!a.hidden)visible++;
 }
 q('#works h2 sup').textContent=visible;
 q('.toolbar h2').firstChild.nodeValue=i===0?'经典作品':b.textContent;
});
const covers=[
 ['fan','水拓漆扇','在扇面上轻轻划过，看水纹荡开。再试试亲手调色、入水、提扇。','开始制扇'],
 ['film','胶卷档案袋','用几张照片拼出那一年的故事，写一句话，留给当时的自己。','整理照片'],
 ['tongpin','同频','一个人出题，一个人猜。答完了，聊聊哪道题最让你们意外。','一起答题']
];
let index=0;
function select(n){
 index=(n+3)%3;
 const [path,title,copy,label]=covers[index];
 const features=document.querySelectorAll('.feature');
 features.forEach((el,i)=>el.classList.toggle('current',i===index));
 const activeSlide=features[index];
 if(activeSlide){
  const gf=activeSlide.querySelector('.gallery-film');
  if(gf&&!gf.childElementCount)gf.innerHTML=filmArt;
  activeSlide.querySelectorAll('img[data-src]').forEach(im=>{im.src=im.dataset.src;im.removeAttribute('data-src')});
 }
 document.querySelectorAll('#steps button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
 q('h1').textContent=title;q('.intro p').textContent=copy;
 q('.feature-play').dataset.reel=path;
 const fpExtra=q('.feature-play .sr-only');
 if(fpExtra)fpExtra.textContent='，'+title;
 q('#serial').textContent='0'+(index+1)+' / 03';
 q('#open').firstChild.nodeValue=label+' ';q('#open').href='./apps/'+path+'/';
}
covers.forEach((it,i)=>{let b=document.createElement('button');b.setAttribute('aria-label','推荐 '+it[1]);b.onclick=()=>select(i);q('#steps').appendChild(b)});
select(0);
q('#prev').onclick=()=>select(index-1);q('#next').onclick=()=>select(index+1);
q('#about').onclick=q('#privacy').onclick=()=>q('#note').showModal();
q('#note').addEventListener('click',e=>{const d=q('#note'),r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
q('#random').onclick=()=>{const filtered=q('#collection').classList.contains('filtered');const list=Array.from(document.querySelectorAll(filtered?'.piece:not([hidden]) > a:first-child':'.piece:not([hidden]) > a:first-child, #keepsakes .ks-card, #mini-games .quick-list a, #new-works .quick-list a'));location.href=list[Math.floor(Math.random()*list.length)].href};

q('#random-small').onclick=()=>q('#random').click();

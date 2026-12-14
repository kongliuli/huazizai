'use strict';
const q=s=>document.querySelector(s);
const items=[
 ['film','胶卷档案袋','动手做','为照片换装帧，把几页回忆装成一本纪念册。','film'],
 ['tongpin','同频','一起玩','同屏三道题、好友猜题，或隔空互发口令。','cups'],
 ['shijing','史镜','看看自己','从日常选择里，遇见一东一西两位历史人物。','history'],
 ['fan','水拓漆扇','动手做','在水面滴墨、拨纹，给自己的扇子盖一方印。','fan'],
 ['itabag','电子痛包','动手做','试搭徽章，量尺寸，算一算还要补几枚。','bag'],
 ['photocard','小卡工作室','动手做','为照片换装裱，把四张小卡排进一页 A4。','card'],
 ['wardrobe','今日穿搭签','动手做','把衣服收进衣橱，用颜色和天气搭出今天的一身。','wear'],
 ['starwhisper','星语塔罗','看看自己','带着一个问题，翻开一张或三张牌。','night'],
 ['stars','星星发牌了','看看自己','读一张经典牌画，把每天的心情收进月历。','day'],
 ['kline','人生 K 线','看看自己','把真实经历写在时间线上，选两个年份放在一起读。','year']
];
const img=(n,cls='')=>'<img loading="lazy" class="'+cls+'" alt="" src="./images/'+n+'">';
const filmArt='<div class="strip">'+[1,0,2,3].map(n=>img('scene-'+n+'.webp')).join('')+'</div>';
const artwork={
 film:filmArt,
 cups:img('two.jpg','fill'),
 history:'<div class="portraits"><img loading="lazy" alt="" src="./apps/shijing/portraits/su-shi.jpg"><img loading="lazy" alt="" src="./apps/shijing/portraits/marie-curie.jpg"></div>',
 fan:img('lacquer.webp','fill'),
 bag:img('bag.png','fill'),
 card:'<div class="polaroid">'+img('scene-2.webp')+'<span>风吹过麦田</span></div><div class="polaroid">'+img('scene-0.webp')+'<span>寄自海边</span></div>',
 wear:img('knit.png','garment')+'<div class="swatches"><i></i><i></i><i></i></div>',
 night:img('star.webp','arcana'),
 day:'<div class="reading">'+img('temperance.webp')+img('fool.webp')+img('wheel.webp')+'</div>',
 year:img('years.jpg','fill')
};
q('.gallery-film').innerHTML=filmArt;
q('#collection').innerHTML=items.map(([id,name,cat,copy,art])=>'<article class="piece" data-group="'+cat+'"><a href="./apps/'+id+'/"><div class="art '+art+'">'+artwork[art]+'</div><div class="caption"><h3>'+name+'</h3><span aria-hidden="true">↗</span></div><p>'+copy+'</p></a><a class="learn" href="./products/'+id+'/" aria-label="查看'+name+'专题">看做法与成品 ↗</a><button class="piece-play" data-reel="'+id+'" aria-label="播放'+name+'短片"><span class="play-mark"></span>短片</button></article>').join('');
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
 q('.toolbar h2').firstChild.nodeValue=i===0?'全部作品':b.textContent;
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
 document.querySelectorAll('.feature').forEach((el,i)=>el.classList.toggle('current',i===index));
 document.querySelectorAll('#steps button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
 q('h1').textContent=title;q('.intro p').textContent=copy;
 q('.feature-play').dataset.reel=path;
 q('.feature-play').setAttribute('aria-label','播放'+title+'短片');
 q('#serial').textContent='0'+(index+1)+' / 03';
 q('#open').firstChild.nodeValue=label+' ';q('#open').href='./apps/'+path+'/';
}
covers.forEach((it,i)=>{let b=document.createElement('button');b.setAttribute('aria-label','推荐 '+it[1]);b.onclick=()=>select(i);q('#steps').appendChild(b)});
select(0);
q('#prev').onclick=()=>select(index-1);q('#next').onclick=()=>select(index+1);
q('#about').onclick=q('#privacy').onclick=()=>q('#note').showModal();
q('#note').addEventListener('click',e=>{const d=q('#note'),r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
q('#random').onclick=()=>{const list=Array.from(document.querySelectorAll('.piece:not([hidden]) > a:first-child'));location.href=list[Math.floor(Math.random()*list.length)].href};

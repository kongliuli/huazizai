(() => {
'use strict';
const script=document.currentScript.src,root=document.getElementById('root'),$=(s,c=document)=>c.querySelector(s),all=(s,c=document)=>[...c.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
function watch(update){
 let raf=false;
 const again=()=>{if(!raf){raf=true;requestAnimationFrame(()=>{raf=false;update()})}};
 new MutationObserver(again).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','data-profile-scope']});
 again()
}
function row(container,id,html,before){
 if(!container||$('.edition-'+id,container))return;
 const el=document.createElement('div');el.className='edition edition-'+id;el.innerHTML=html;
 if(before&&before.parentNode===container)container.insertBefore(el,before);else container.appendChild(el);
 return el;
}
const font='Georgia,"Songti SC","SimSun",serif',body='"PingFang SC","Microsoft YaHei",sans-serif';
function art(){
 const c=document.createElement('canvas');c.width=1080;c.height=1440;
 const g=c.getContext('2d');
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const line=(x,y,X,Y,col,n=2)=>{g.beginPath();g.strokeStyle=col;g.lineWidth=n;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
 const circle=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
 const text=(str,x,y,size,col,face=body,weight=400,align='left',max=932)=>{
   g.font=weight+' '+size+'px '+face;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(str,x,y,max)
 };
 const wrap=(str,x,y,w,size,line,col,limit=5,face=body)=>{
   g.font='400 '+size+'px '+face;
   const arr=[];let v='';
   for(const ch of str){if(v&&g.measureText(v+ch).width>w){arr.push(v);v=ch}else v+=ch}
   if(v)arr.push(v);
   if(arr.length>limit)arr[limit-1]=arr[limit-1].slice(0,-1)+'…';
   arr.slice(0,limit).forEach((s,i)=>text(s,x,y+i*line,size,col,face,400,'left',w));
   return y+Math.min(limit,arr.length)*line;
 };
 return {c,g,box,line,text,circle,wrap}
}
function image(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url})}
function preview(c,title,privacy,opener){
 const back=opener||document.activeElement;
 const el=document.createElement('dialog');el.className='edition edition-preview';el.setAttribute('aria-label','专题卡预览');
 const url=c.toDataURL('image/png');
 el.innerHTML=`<header><h2>核对专题卡</h2><button type="button" aria-label="关闭专题卡预览">关闭</button></header><img src="${url}" alt="${esc(title)}"><p>${esc(privacy)} 手机可长按图像保存。</p><a href="${url}" download="${esc(title)}.png">下载专题卡 PNG</a>`;
 document.body.append(el);$('button',el).onclick=()=>el.close();
 el.addEventListener('click',e=>{if(e.target===el)el.close()});
 el.onclose=()=>{el.remove();if(back?.isConnected)back.focus({preventScroll:true})};
 el.showModal()
}
const zh='https://zh.wikisource.org/wiki/',guten=id=>'https://www.gutenberg.org/files/'+id+'/'+id+'-h/'+id+'-h.htm';
const readings=[
 ['走过的路，怎样留给别人？','山川与航海','徐霞客','查尔斯·达尔文',
  ['《游天台山日记》初一日','雨后山路湿滑，徐霞客记下从骑行改成步行的地点。岭名、路面和走法，让后来人有机会复走这段路。',zh+'徐霞客遊記/遊天台山日記#初一日'],
  ['《小猎犬号航海记》第十章','达尔文写抵达火地岛，又写登上邻近高处后看见水流朝不同方向汇入海中。从一个观察点，读者能想象周围的地形。',guten(944)+'#link2HCH0010'],
  '一个把路写成脚步的次序，一个把地形写成观察者的视野。把两页并排，你会在哪一页停下来画地图？',
  '为第一次来的人写一段雨天路线，你会先写什么？',
  ['先标出要换走法的地方','从最近一个路口开始，写出踩到哪种路面时要放慢脚步。最后补一句下雨时不该走哪条路。'],
  ['先找一个看得见的地标','站在路口转一圈。用一高一低两个固定参照物，解释往哪边走才不会绕路。']],
 ['一件东西，多少双手？','工艺与分工','宋应星','亚当·斯密',
  ['《天工开物》乃服第二','在《天工开物》的篇目中，衣服被单列出来。顺着衣料的来路往前想，成衣之前还有哪些看不见的工序？',zh+'天工開物/乃服第二'],
  ['《国富论》第一篇第一章','斯密用制针举例，把一根针拆成一连串由不同人完成的操作。细小的成品成了理解分工的入口。',guten(3300)+'#chap03'],
  '把物料沿途的变化画成横线，再把每次交接的人标在线上。你会发现，材料清单和分工清单不能互相替代。',
  '小组第一次做一本手工册，你接手哪份清单？',
  ['一张纸从哪来','列出纸张、印刷、装订三次变化。给每一项写一个检验成品的小动作。'],
  ['哪双手交给谁','给每道工序指定下一位接手者。试试看，如果少了一个人，哪一步会先停下？']],
 ['替前人补上哪一页？','续写与注释','班昭','阿达·洛芙莱斯',
  ['《后汉书》卷八十四 · 曹世叔妻','《后汉书》记载，班固去世时《汉书》的八表、天文志尚未完成。班昭受命接续这份工作。',zh+'後漢書/卷84#班昭'],
  ['《分析机概论》译者附注 G','洛芙莱斯的附注以伯努利数作为例子，并附上演算步骤表。注释可以把一台机器怎样执行任务讲得更具体。','https://fourmilab.ch/babbage/sketch.html#NoteG'],
  '一份工作尚有空白，另一份文字需要例子。前者先辨明缺页，后者要让读者看懂已有的页。',
  '拿到一份没有写完的交接笔记，你更愿意先补哪里？',
  ['补齐遗漏的栏目','把已知、未完成和无法核实的部分分别标出。先向原作者确认一个不确定的空格。'],
  ['给最难的一段配个例子','选一条新手容易卡住的指令，用一个真实输入走到结果，写明中间应该看见什么。']],
 ['用一页纸留住时间','聚会与自省','王羲之','本杰明·富兰克林',
  ['《兰亭集序》','从暮春的兰亭聚会写到往事转眼成为旧迹，序文把当天的景物和后来阅读的人放在了同一页上。',zh+'蘭亭集序'],
  ['《富兰克林自传》修习美德一节','富兰克林写自己如何制作小册子，把页面分成一周七栏，给每天的观察留一个记号。',guten(148)+'#part2'],
  '同样是给时间一个形状，一页可以留下一个下午，也可以让七天的细小变化并排出现。',
  '如果这一周只能留下一页，你会怎么排？',
  ['只写最难忘的十分钟','还原那十分钟的座位、声音和说话顺序。留一个只有当天在场的人才会认出的细节。'],
  ['画出七个小格子','每天只记一个相同的问题，例如“今早何时看到第一束光”。周末再看哪天不同。']],
 ['开篇先让谁出场？','随笔与小说','清少纳言','简·奥斯汀',
  ['《枕草子》第一段','《枕草子》开篇把四季和一天中不同的时刻相连。让人进入春天的，是天色正在变亮的瞬间。','https://ja.wikisource.org/wiki/枕草子_(Wikisource)/第一段#原文'],
  ['《傲慢与偏见》第一章','小说开头写到一位富有的单身男子租下附近庄园的消息。一个家庭怎样接住这条消息，很快就让几个人物有了区别。',guten(1342)+'#Chapter_I'],
  '一扇窗可以让天光进来，也可以让邻居的消息进来。开头选什么，会改变读者先认识的东西。',
  '写一次搬家，只许用三句话开头。',
  ['用清晨的光线开场','只写窗边的一块颜色怎样从灰变亮。先别说心情，让光线告诉读者时间。'],
  ['让一个人带来消息','把“我搬家了”改成门口两个人的一问一答。让读者从称呼猜出他们的关系。']],
 ['从一户人家写到许多人','诗与戏剧','杜甫','威廉·莎士比亚',
  ['《茅屋为秋风所破歌》','风卷走屋上的茅草，雨又漏进屋里。诗的末尾从自己的住处转向天下寒士的居所。',zh+'茅屋為秋風所破歌'],
  ['《罗密欧与朱丽叶》序诗','开场先交代两家积怨和城市里的冲突，再把读者引向一对年轻人的命运。',guten(1513)+'#sceneI_30.0'],
  '一篇从屋里的雨声走向屋外，一篇从城里的争端走入家门。远景与近景的顺序会改变我们先看到谁。',
  '给一场临时停水的社区故事写第一句。',
  ['先走进一户人家','从水龙头下那个空碗写起，然后说明这一栋楼还有多少人遇到同样的麻烦。'],
  ['先画出整栋楼','先写大家怎样在楼道里互通消息，再写一户没人敲过门的人家。']],
 ['在田里看见什么？','田园诗与绘画','陶渊明','文森特·梵高',
  ['《归园田居》其三','诗中人种豆、除草、归来，田里的劳作从清早延续到带着月色回家的路上。',zh+'歸園田居#其三'],
  ['梵高博物馆馆藏《播种者》','这幅《播种者》作于 1888 年 11 月，地点是阿尔勒。画里，举手播种的人、树和明亮的太阳同时进入视野。','https://www.vangoghmuseum.nl/en/japanese-prints/collection/s0029V1962'],
  '把劳动按清早、白天、夜归写下来，和只画举手的那一刻，分别能保留什么？',
  '替一个每天重复的动作留一份记录。',
  ['沿着一天写','给这件事找三个时间点。分别写下开始时、快做完时、回头看时手里拿着什么。'],
  ['只定格一瞬间','不必画完整的人，先画手与工具的角度。背景留一处能看出时间的光。']],
 ['故事为什么从这里开始？','夜游与迷途','苏轼','但丁·阿利吉耶里',
  ['《前赤壁赋》','江上夜游，苏子和客人的一问一答把眼前的水与月带进对时间的思考里。',zh+'前赤壁賦'],
  ['《神曲》地狱篇第一歌','开篇的叙述者发觉自己迷失在一片幽暗树林里。读者和他一起，先要弄清怎样走出眼前的困境。',guten(8800)+'#cantoI.1'],
  '一边从眼前风景生出问题，一边先让读者置身难题之中。两种开头，都让下一步有了去处。',
  '想写一次迷路，你会把第一个镜头放在哪里？',
  ['从同行者的问题开始','写下同行者最先问的一句话。下一句必须出现一处让你改主意的景物。'],
  ['从方向消失开始','把地图收起来。用一句话形容你怎么意识到走错了，再写第一次停下的原因。']]
];
const db=async path=>{const r=await fetch(new URL(path,script));if(!r.ok)throw Error();return r.json()};
const loadIndex=()=>{const pkg=window.__MIRROR_PACKAGE__?.table?.['/data/figures/index.json'];if(pkg)return Promise.resolve(pkg);return window.__SHIJING_CATALOG__?.getFiguresIndex?window.__SHIJING_CATALOG__.getFiguresIndex():db('data/figures/index.json')};
const loadCredits=()=>{const pkg=window.__MIRROR_PACKAGE__?.table?.['/portraits/credits.json'];if(pkg)return Promise.resolve(pkg);return window.__SHIJING_CATALOG__?.getPortraitCredits?window.__SHIJING_CATALOG__.getPortraitCredits():db('portraits/credits.json')};
let index={},credits={},creditsLoaded=false;
const ensureCredits=()=>creditsLoaded?Promise.resolve(credits):loadCredits().then(c=>{if(Array.isArray(c?.entries)){credits=Object.fromEntries(c.entries.map(v=>[v.id,v]));creditsLoaded=true}return credits}).catch(()=>credits);
const creditsMarkup=people=>people.map(r=>{const c=credits[r.id];return c?`<p>${esc(r.name)} · ${esc(c.artist||'作者不详')} · <a target="_blank" rel="noopener noreferrer" href="${esc(c.sourceUrl||'#')}">来源</a> · <a href="${esc(c.licenseUrl||'#')}" target="_blank" rel="noopener noreferrer">${esc(c.license||'')}</a></p>`:`<p>${esc(r.name)} · 馆藏素材</p>`}).join('');
const el=document.createElement('dialog');el.className='edition dialogue-pair';el.setAttribute('aria-label','东西对读');document.body.append(el);
let issue=0,branch=-1,session=0,trigger=null,reopening=false;
const photo=r=>new URL(r.portraitUrl.replace(/^\//,''),script).href;
function panel(i){
 session++;issue=i;branch=-1;
 const [title,label,left,right,s1,s2,take,question,a,b]=readings[i];
 const people=[left,right].map(n=>index[n]);
 el.innerHTML=`<header><button type="button" data-turn="-1" aria-label="上一篇对读">‹ 上篇</button><h2>东西对读 · ${i+1}/8</h2><button data-read-exit>关闭</button></header>
 <section class="pair-heading"><p>${label}　/　作品对读</p><h2>${title}</h2>
 <div class="two-windows">${people.map((r,k)=>`<article><button data-sj-book="${r.id}"><img src="${esc(photo(r))}" alt=""><strong>${esc(r.name)}</strong><small>进入人物志　↗</small></button></article>`).join('')}</div></section>
 <div class="pair-inner"><label>选一组作品<select aria-label="对读选篇" data-issue>${readings.map((v,x)=>`<option value="${x}" ${x===i?'selected':''}>${x+1}. ${v[0]}</option>`).join('')}</select></label>
 <div class="pair-excerpts">${[s1,s2].map(([work,desc,url],k)=>`<article><h3>${work}</h3><p>${desc}</p><a href="${url}" target="_blank" rel="noopener noreferrer">查阅原文或馆藏 ↗</a></article>`).join('')}</div>
 <aside><b>把两页放在一起</b><p>${take}</p></aside>
 <div class="reading-question"><h3>${question}</h3><small>原创讨论题 · 不推测人物会如何作答</small>
 <div class="pair-choice">${[a,b].map((row,k)=>`<button type="button" data-arg="${k}" aria-pressed="false">${row[0]}</button>`).join('')}</div><p role="status" data-follow>选择一个角度，试着把它写成一句话。</p></div>
 <div class="pair-end"><button data-pair-card disabled>生成我的对读卡</button><button data-turn="1">下一篇 →</button></div>
 <details data-pair-credits><summary>画像来源与许可</summary>${creditsMarkup(people)}</details></div>`;
 if(!creditsLoaded){ensureCredits().then(()=>{if(el.open&&issue===i){const box=$('[data-pair-credits]',el);if(box)box.innerHTML='<summary>画像来源与许可</summary>'+creditsMarkup(people)}})}
 const openReader=$('.museum-reader[open]');
 if(openReader)openReader.close();
 if(openReader&&el.open){reopening=true;el.close();reopening=false}
 if(!el.open)el.showModal();
 el.scrollTop=0
}
async function card(){
 const seq=++session;
 const [title,label,left,right,s1,s2,take,question,a,b]=readings[issue];
 const people=[left,right].map(n=>index[n]);
 const [,pics]=await Promise.all([ensureCredits(),Promise.all(people.map(r=>image(photo(r))))]);
 if(seq!==session||!el.open||branch<0)return;
 const {g,c,line,circle,box,text,wrap}=art();
 const green='#153c32',sheet='#fbf5e6',gold='#dcc391',accent='#9f4432',faint='#625e50';
 box(0,0,1080,1440,sheet);box(0,0,1080,683,green);
 text('史  镜    /    东西对读',63,74,41,sheet,font,600);text(String(issue+1).padStart(2,'0')+'  ·  '+label,1017,74,27,gold,body,500,'right');
 line(65,132,1015,132,'#aa966b',1.4);
 text(title,540,213,62,sheet,font,600,'center',931);
 people.forEach((r,k)=>{
    const x=k?773:307,im=pics[k];
    g.save();g.beginPath();g.moveTo(x-141,580);g.lineTo(x-141,420);g.arc(x,420,141,Math.PI,Math.PI*2);g.lineTo(x+141,580);g.closePath();g.clip();
    const sc=Math.max(282/im.width,301/im.height);
    g.drawImage(im,x-im.width*sc/2,279-(im.height*sc-301)*.18,im.width*sc,im.height*sc);g.restore();
    text(r.name,x,632,39,sheet,font,500,'center',457)
 });
 circle(540,422,31,accent);text('读',540,421,32,sheet,font,600,'center');
 wrap(take,67,751,945,34,51,green,3,font);
 line(66,888,1014,888,'#c3ab80');
 text('换你落笔   /   原创讨论',68,938,26,accent,body,600);
 text(question,68,1001,40,green,font,600,'left',930);
 text([a,b][branch][0],68,1071,34,accent,body,600);
 wrap([a,b][branch][1],68,1126,941,29,44,faint,3);
 line(67,1240,1013,1240,'#c3ab80');
 people.forEach((r,k)=>{
   const v=credits[r.id];if(!v)return;
   text(r.name+' · '+(v.kindLabel||'画像')+' · '+(v.artist||'作者不详').replace('Unknown author Unknown author','作者不详')+' · '+(v.license||''),68,1271+65*k,19,faint,body,400,'left',936);
   text('commons.wikimedia.org/?curid='+(v.commonsPageId||'')+'　·　'+(v.licenseUrl||''),68,1299+65*k,18,faint,body,400,'left',936);
 });
 text(people.some(r=>credits[r.id]?.license?.includes('BY-SA'))?'图像裁切与本卡编排遵循图片原许可 CC BY-SA 3.0。':'图片为馆藏素材节选。作品出处见「史镜 · 东西对读」。',68,1410,19,faint);
 preview(c,'史镜-东西对读-'+label,'仅含人物、作品导读与所选讨论角度。',$('[data-pair-card]',el))
}
el.addEventListener('click',e=>{if(e.target===el)el.close()});
el.addEventListener('close',()=>{if(reopening)return;if(trigger?.isConnected)trigger.focus({preventScroll:true})});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-open-collection')){if(!el.open)trigger=b;panel(Number(b.dataset.openCollection)||0)}
 else if(!el.contains(b))return;
 else if(b.hasAttribute('data-read-exit'))el.close();
 else if(b.dataset.turn)panel((issue+Number(b.dataset.turn)+8)%8);
 else if(b.dataset.arg!==undefined){
   branch=Number(b.dataset.arg);session++;
   all('[data-arg]',el).forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
   $('[data-follow]',el).textContent=readings[issue][8+branch][1];
   $('[data-pair-card]',el).disabled=false;
 }else if(b.hasAttribute('data-pair-card'))card().catch(()=>{$('[data-follow]',el).textContent='画像还未加载，请稍后重试。'})
});
el.addEventListener('change',e=>{if(e.target.matches('[data-issue]'))panel(Number(e.target.value))});
loadIndex().then(f=>{
 index=Object.fromEntries(f.figures.map(r=>[r.name,r]));
 watch(()=>{
  const parent=$('.home-intro')?.parentElement;
  row(parent,'salon',`<button data-open-collection="0"><span><small>史镜 · 八组东西对读</small><b>走过的路，怎样留给别人？</b><em>徐霞客记山路，达尔文看海岸。</em></span><span class="portraits">${readings[0].slice(2,4).map(n=>`<img src="${esc(photo(index[n]))}" alt="">`).join('')}</span></button>`,$('.home-intro')?.nextElementSibling);
  const h=$('.museum-reader .reader-image h2');
  if(h){
    const i=readings.findIndex(v=>v.slice(2,4).includes(h.textContent));
    if(i>=0)row($('.reader-page'),'paired',`<button type="button" data-open-collection="${i}">从这位人物进入对读 · ${readings[i][0]} ↗</button>`);
  }
 })
});

})();

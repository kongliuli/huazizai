const names=['毛孩子成就局','它有多爱你','毛孩子平行世界','毛孩子故事馆']
const styles=['赛场球星卡 · 收集勋章','蜜桃信笺 · 默契问答','星际电影 · 切换身份','午后绘本 · 翻页试读']
const ids=['a','b','c','d'], $=s=>document.querySelector(s)
let pick=-1, earned=new Set(), answers=[], world=0,page=0
try{pick=ids.indexOf(localStorage.getItem('petGalleryChoice'))}catch{}
function btn(label,call,on=false){return `<button class="${on?'on':''}" onclick="${call}">${label}</button>`}
function choose(i){
 pick=pick===i?-1:i
 try{localStorage.setItem('petGalleryChoice',ids[pick]||'')}catch{}
 render()
}
const offers=[
 ['¥6　典藏勋章包','三款珐琅徽章与一张颁奖海报。'],
 ['¥12　大橘的长信','按相处片段创作的信件和一张纪念卡。'],
 ['¥18　三个世界套装','三幅不同身份的个性化肖像。'],
 ['¥19.9　完整电子绘本','十二页故事和可打印的 PDF。']]
function offer(i){
 $('dialog h2').textContent=offers[i][0]
 $('dialog p').textContent=offers[i][1]+' 这是商品预览，不会扣款或生成订单。'
 $('dialog').showModal()
}
function achievement(){
 const items=[['听见开罐就冲刺','开罐短跑冠军'],['半夜在走廊飞奔','夜间拉力车手'],['接住空中飞盘','飞盘捕手']]
 return ['芝士的奖章墙　'+earned.size+' / 3',earned.size===3?'今日大满贯！':'它干过哪件事？','点亮一枚奖章，给它一个正式的头衔。',items.map(([q,t],i)=>btn(earned.has(i)?'★ '+t:q,'earned.add('+i+');render()',earned.has(i))).join('')+(earned.size?btn('重新颁奖','earned.clear();render()'):'')]
}
function bond(){
 const qs=[['你回到家，它在哪里？','在门口蹭我的裤腿','在沙发上抬眼看我'],['你坐下时，它会怎么做？','直接窝到我腿上','在旁边找个位置'],['睡前最后一件事呢？','来踩一踩我的被子','在床尾团成一圈']]
 const n=answers.length
 if(n===3)return ['给你的信　/　趣味创作',answers.reduce((a,b)=>a+b)<2?'贴贴搭档':'安静的同桌',
 '亲爱的你，'+['我用脑袋蹭掉你裤脚上沾的风。','钥匙一响，我就在沙发上偷偷看你了。'][answers[0]]+['你一坐下，我的专座就回来了。','你坐左边，我坐右边，刚好。'][answers[1]]+['今晚也让我把被子踩软一点吧。','床尾那一小块月光，记得留给我。'][answers[2]]+'　—— 大橘',btn('再写一次','answers=[];render()')]
 return ['相处片段　'+(n+1)+' / 3',qs[n][0],'选最像大橘的一幕，读一封它写给你的信。',qs[n].slice(1).map((t,i)=>btn(t,'answers.push('+i+');render()')).join('')]
}
function galaxy(){
 const roles=['月背领航员','星云调色师','深海星勘探员']
 return ['夜泊号　/　平行档案 0'+(world+1),roles[world],['第一次绕过月球背面，它发现了一个巨大的猫抓板。','它把尾巴蘸进晚霞，给银河补了一点紫。','在一颗全是海水的星球上，它听见了鲸鱼的呼噜声。'][world],roles.map((x,i)=>btn(x,'world='+i+';render()',i===world)).join('')]
}
function story(){
 const pages=[['借住一晚的猫','那天雨很大。门口蹲着一团湿漉漉的黑影，胸前别着一小块白，像一封还没拆的信。'],['一条蓝毛巾','我拿毛巾裹住它，说好只住一晚。它打了个喷嚏，伸出一只爪子，轻轻按住我的手。'],['第七百个早晨','今天醒来，枕头又只剩一半。那条蓝毛巾还在窗台，晒着太阳。我们谁也没再提过搬家的事。']]
 return ['《炭团住下来》　试读 '+(page+1)+' / 3',...pages[page],(page?btn('上一页','page--;render()'):'')+btn(page===2?'从头读':'翻到下一页','page=(page+1)%3;render()',true)]
}

const slogans=['ROOKIE  /  07','Dear you,','ORBIT  01','炭团住下来']
function poster(i,cover=false){
 const k=ids[i],n=cover?0:[earned.size,answers.length,world,page][i]
 const src=[['corgi'],['orange','paw','shy','love'],['moon','nebula','ocean'],['book','sleep','home']][i][i===0?0:n]
 const label=[['07','★','★★','★★★'][n],['♡','♡','♡','♥'][n],['LUNA','IRIS','TIDE'][n],['壹','贰','叁'][n]][i]
 return `<div class="poster ${k} scene${n}"><i></i><strong>${label}</strong><img src="media/${src}.png" alt="${['柯基芝士','大橘','暹罗猫夜泊','黑白猫炭团'][i]}" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${portrait(i,n)}</span><em>${cover?slogans[i]:[['CHEESE   /   07','MOST VALUABLE PUP','DOUBLE STAR','ALL STAR'][n],'from Orange',['01  /  MOON','02  /  NEBULA','03  /  OCEAN'][n],'炭团住下来'][i]}</em></div>`
}
function render(){
 const i=ids.indexOf(location.hash.slice(1))
 document.body.className=ids[i]||'gallery'
 document.title=(names[i]||'毛孩子产品')+' · 化自在'
 $('nav').innerHTML=ids.map((k,j)=>`<a href="#${k}" aria-label="${names[j]}" class="${i===j?'on':''}">${k.toUpperCase()}</a>`).join('')
 $('footer').innerHTML=`<small>本地设计样稿　/　无真实交易</small>`+(i<0?(pick<0?'选一款喜欢的画风': '你的首选　'+names[pick]):'<a href="#home">← 返回审美选款</a>')
 if(i<0){
 $('section').innerHTML='<h1>毛孩子的四个小世界</h1><p>给芝士颁奖，拆开大橘的来信，或是跟着夜泊和炭团去远方。</p><div class="grid">'+ids.map((k,j)=>`<article><a href="#${k}">${poster(j,true)}<b>${k.toUpperCase()}　${names[j]}</b><small>${styles[j]}</small></a>${btn(pick===j?'♥ 我的首选':'♡ 选这款','choose('+j+')',pick===j)}</article>`).join('')+'</div>'
 return
 }
 const [meta,title,desc,actions]=[achievement,bond,galaxy,story][i]()
 const ready=[earned.size>0,answers.length===3,true,true][i]
 const gift=ready?btn(["制作荣誉卡","收藏这封信","制作电影海报","收藏这一页"][i],"makePrint("+i+")",true):""
 const copy=`<div class="copy"><small>${meta}</small><h2>${title}</h2><p>${desc}</p><div class="actions">${actions}</div><div class="gifts">${gift}<button class="offer" onclick="offer(${i})">预览　${offers[i][0]}　↗</button></div></div>`
 $('section').innerHTML=`<div class="stage"><h1>${names[i]}</h1>${poster(i)}${copy}</div>`
}
onhashchange=()=>{render();scrollTo(0,0)}
render()

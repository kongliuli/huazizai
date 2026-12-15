'use strict';
const tools=new Map(), $id=id=>document.getElementById(id);
function register(id,render){if(tools.has(id))throw Error('重复工具 '+id);tools.set(id,render)}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function read(id,fallback){try{return JSON.parse(localStorage.getItem('hzz:'+id))??fallback}catch{return fallback}}
function save(id,data){try{localStorage.setItem('hzz:'+id,JSON.stringify(data));return true}catch{alert('本机存储不可用或已满，请另存此次结果。');return false}}
function poster(title,lines){
 const c=document.createElement('canvas'),ctx=c.getContext('2d'),rows=[];
 ctx.font='36px "Microsoft YaHei",sans-serif';
 for(const s of [lines].flat().join('\n').split('\n')){
   let t='';
   for(const ch of s){if(ctx.measureText(t+ch).width>920){rows.push(t);t=''}t+=ch;if(rows.length>245)return alert('图片过长，请分段导出。')}
   rows.push(t);if(rows.length>245)return alert('图片过长，请分段导出。')
 }
 c.width=1080;c.height=280+rows.length*58;
 ctx.fillStyle='#f4faf6';ctx.fillRect(0,0,c.width,c.height);
 ctx.fillStyle='#12463f';ctx.fillRect(0,0,c.width,155);
 ctx.fillStyle='#fff';ctx.font='bold 50px "Microsoft YaHei",sans-serif';ctx.fillText(String(title),72,98,930);
 ctx.fillStyle='#193c33';ctx.font='36px "Microsoft YaHei",sans-serif';
 rows.forEach((r,i)=>ctx.fillText(r,76,232+i*58));
 c.toBlob(blob=>{if(!blob)return alert('图片导出失败');const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=title+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)})
}
const groups=[
 ['生意与账目',[1,2,3,4,8,9,10,19,29],'#dcf3d9','#23654c','M4 8h16v13H4zM3 8l2-5h14l2 5M9 21v-7h6v7M4 8q2 5 5 0 3 5 6 0 3 5 5 0'],
 ['生活与家庭',[7,11,12,13,17,21,23,24,30],'#ffebcf','#995521','M3 11l9-8 9 8M5 10v11h14V10M9 21v-7h6v7'],
 ['学习与办公',[5,14,15,16,25,28],'#e7e6ff','#6252a0','M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14'],
 ['运动与出行',[6,18,20,22],'#d6eff9','#216182','M12 2a10 10 0 1 0 .1 0M17 7l-3 7-7 3 3-7z'],
 ['图片与文件',[26,27],'#ffe2df','#94443e','M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1v1h-1z']
];
const descriptions='算出保本销量和预计盈亏|逐项计价，生成客户报价图|从每炉用料算到单件售价|按参与人分摊，列出转账明细|选字遮盖，打印练习与答案|轮流上场，平衡出场次数|按班次循环查看未来 30 天|核对工时、实收和差额|按项目核对缺项与价差|比较直接买和凑单的花费|生成开封与到期日期标签|整理口粮、作息和照护事项|用现有食材安排三餐|整理错题，分开打印答案|用四个步骤梳理真实经历|按自己的语速估算时长|按组排桌，检查剩余座位|分开核算随身与托运行李|计入运费和抽佣反算售价|比较实重与体积重|按物品查箱号，生成标签|逐局记分，支持撤销|根据每周用量估算补货日|按日期整理尝试记录|分配阅读、作答和检查时间|按尺寸和文件大小导出照片|整理图片顺序与页面方向|从纪要中整理分工与期限|对比两种还款方案的估算|按个人计划记录每天杯数'.split('|');
function boot(){
 let selection='全部',pins=read('pins',[]),active=0,cleanup;
 const q=$id('query'),nav=$id('filters'),catalog=$id('catalog'),pin=$id('pin');
 function toggle(i){pins=pins.includes(i)?pins.filter(n=>n!==i):[i,...pins];save('pins',pins);draw()}
 function item(i){
 const [,,bg,fg,path]=groups.find(g=>g[1].includes(i)),star=pins.includes(i);
 return '<div class="item"><a href="#'+i+'"><svg class="icon" style="background:'+bg+';color:'+fg+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg><div><b>'+titles[i-1]+'</b><span>'+descriptions[i-1]+'</span></div></a><button aria-label="收藏'+titles[i-1]+'" aria-pressed="'+star+'" class="star '+(star?'on':'')+'" data-id="'+i+'">'+(star?'★':'☆')+'</button></div>'
 }
 function draw(){
 pin.textContent=pins.includes(active)?'★ 已收藏':'☆ 收藏';
 nav.innerHTML=['全部',...groups.map(g=>g[0]),'收藏','最近'].map(n=>'<button aria-pressed="'+(selection===n)+'">'+n+'</button>').join('');
 let html='';
 for(const [name,ids] of [...groups,['收藏',pins],['最近',read('recent',[])]]){
 if(selection==='全部'?['收藏','最近'].includes(name):name!==selection)continue;
 const matches=ids.filter(i=>(titles[i-1]+descriptions[i-1]).includes(q.value.trim()));
 if(matches.length)html+='<h2>'+name+'<small>'+matches.length+'</small></h2><div class="shelf">'+matches.map(item).join('')+'</div>'
 }
 catalog.innerHTML=html||'<p>这里还没有工具。试试切换分类，或搜索其他关键词。</p>'
 }
 q.oninput=()=>{selection='全部';draw()};nav.onclick=e=>{if(e.target.tagName==='BUTTON'){selection=e.target.textContent;draw()}};
 catalog.onclick=e=>{if(e.target.dataset.id)toggle(+e.target.dataset.id)};pin.onclick=()=>toggle(active);
 let lastY=0;
 function route(){
 if(typeof cleanup==='function')cleanup();cleanup=null;
 if(!active)lastY=scrollY;
 active=Number(location.hash.slice(1));if(!tools.has(active))active=0;
 const root=document.createElement('section');root.id='tool';$id('tool').replaceWith(root);
 $id('home').hidden=!!active;$id('detail').hidden=!active;
 document.title=active?titles[active-1]+' · 化自在':'化自在 · 随身工具箱';
 if(active){$id('title').textContent=titles[active-1];save('recent',[active,...read('recent',[]).filter(i=>i!==active)].slice(0,10));cleanup=tools.get(active)(root)}
 draw();scrollTo(0,active?0:lastY)
 }
 addEventListener('hashchange',route);route();
}
$id('clearData').onclick=()=>{
 if(!confirm('清除这个工具箱在当前浏览器保存的全部记录、收藏和历史？此操作不可恢复。'))return;
 for(const key of Object.keys(localStorage))if(key.startsWith('hzz:'))localStorage.removeItem(key);
 location.reload();
};

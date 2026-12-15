'use strict';
const tools=HZZ.registry(), $id=id=>document.getElementById(id);
function register(id,render){tools.register(id,render)}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
// Feature identifiers stay independent from the existing on-disk keys.
const recordKeys={
 2:'quotes-v1',4:'group-v1',...Object.fromEntries([7,8,9,10,11,13,18].map(i=>[i,'form-'+i])),
 ...Object.fromEntries([21,22,23,24,25,28,30].map(i=>[i,'hz'+i]))
};
const features=new Map([['pins','tools.pins'],['recent','tools.recent'],
 ...Object.entries(recordKeys).map(([i,key])=>[key,'tools.'+i])]);
const blocked=new Set();
function backend(key){
 if(!features.has(key))throw Error('记录未注册');
 return HZZ.storage(features.get(key));
}
function storageLabel(key){return backend(key).label}
function notifyStorage(message){
 const el=$id('storageStatus');
 el.textContent=message;el.hidden=false;
}
function read(key,fallback){
 try {
  const raw=backend(key).getItem('hzz:'+key);
  if(raw===null)return fallback;
  const value=JSON.parse(raw);
  if(fallback!==null && (!value || typeof value!=='object' || Array.isArray(value)!==Array.isArray(fallback)))throw Error();
  return value??fallback;
 }catch{
  blocked.add(key);notifyStorage('有记录无法读取，已暂停写入该项，原记录未覆盖。');return fallback
 }
}
function save(key,data){
 if(blocked.has(key)){notifyStorage('这项记录无法读取，未覆盖原内容。');return false}
 try{backend(key).setItem('hzz:'+key,JSON.stringify(data));return true}
 catch{notifyStorage(key==='recent'?'未能更新最近使用，仍可继续使用工具。':'记录未保存，请保留当前页面并另存结果。');return false}
}
function showScope(active){
 const keys=['pins','recent',recordKeys[active]].filter(Boolean);
 const names=['收藏','最近使用','当前工具记录'];
 const temporary=keys.flatMap((key,i)=>backend(key).mode==='memory'?[names[i]]:[]);
 const el=$id('storageScope');
 el.hidden=!temporary.length;
 el.textContent=temporary.length?temporary.join('、')+'仅在本页保留，刷新或关闭后消失。':'';
}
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
 c.toBlob(blob=>{
  try{if(!blob)throw Error();HZZ.download(blob,title+'.png')}
  catch{alert('图片导出失败，请检查设备是否允许下载。')}
 })
}
const groups=[
 ['生意与账目',[1,2,3,4,8,9,10,19,29],'#dcf3d9','#23654c'],
 ['生活与家庭',[7,11,12,13,17,21,23,24,30],'#ffebcf','#995521'],
 ['学习与办公',[5,14,15,16,25,28],'#e7e6ff','#6252a0'],
 ['运动与出行',[6,18,20,22],'#d6eff9','#216182'],
 ['图片与文件',[26,27],'#ffe2df','#94443e']
];
const descriptions='算出保本销量和预计盈亏|逐项计价，生成客户报价图|从每炉用料算到单件售价|按参与人分摊，列出转账明细|选字遮盖，打印练习与答案|轮流上场，平衡出场次数|排 1 至 90 天班表，查最长连休|核对工时、实收和差额|按项目核对缺项与价差|比较直接买和凑单的花费|生成开封与到期日期标签|整理口粮、作息和照护事项|用现有食材安排三餐|整理错题，分开打印答案|用四个步骤梳理真实经历|按自己的语速估算时长|按组排桌，检查剩余座位|分开核算随身与托运行李|计入运费和抽佣反算售价|比较实重与体积重|按物品查箱号，生成标签|逐局记分，支持撤销|根据每周用量估算补货日|按日期整理尝试记录|分配阅读、作答和检查时间|按尺寸和文件大小导出照片|整理图片顺序与页面方向|从纪要中整理分工与期限|对比两种还款方案的估算|按个人计划记录每天杯数'.split('|');
const aliases=[
 '摆摊 成本 盈亏 利润','报价单 客户 接单 设计费','蛋糕 甜点 配方','AA 聚餐 平摊 记账','填空 默写 记忆 复习','羽球 分组 排班',
 '倒班 排班 班表','工资 薪水 时薪','装潢 预算','凑单 折扣 优惠券','保质期 过期 日期','猫 狗 喂养',
 '剩菜 菜谱 食谱','复习 刷题 打印','求职 STAR 简历','朗读 视频 文案 字数','婚礼 座位 宾客','旅行 飞机 超重',
 '利润 折扣 佣金','快递 物流 运费 抛重','收纳 打包 找东西','比分 运动 记分','购物 采购 库存','饮食 辅食',
 '倒计时 模考','证件照 压缩 图片 KB 像素','PDF 合并 排序 扫描','待办 纪要 任务','房贷 月供 贷款 利息','喝水 计划'
];
const paths=[
 'M3 9h18l-2-6H5L3 9q2 5 6 0 3 5 6 0 4 5 6 0M5 12v9h14v-9M10 21v-6h4v6',
 'M5 3h14v18l-4-2-3 2-3-2-4 2zM9 7l3 3 3-3m-6 4h6m-6 3h6m-3-4v7',
 'M3 20h18M5 20l-2-9h18l-2 9M5 11a4 4 0 0 1 3-6q4-6 8 0a4 4 0 0 1 3 6M9 14l1 3m5-3-1 3',
 'M3 7h17l-4-4m5 14H4l4 4M3 7l4 4m14 6-4-4',
 'M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14',
 'M3 5h18v14H3zM3 9h18M3 15h18M12 5v14M6 9v6m12-6v6',
 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
 'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
 'M3 11l9-8 9 8M5 10v11h14V10M8 14h8m-8 3h5',
 'M4 20L20 4M7 4a3 3 0 1 0 .01 0M17 14a3 3 0 1 0 .01 0',
 'M3 3h9l10 10-9 9L3 12zM8 7a1 1 0 1 0 .01 0',
 'M5 17Q12 4 19 17Q20 22 12 20Q4 22 5 17M4 8v2m5-6v2m6-2v2m5 2v2',
 'M3 12h18q-1 8-9 8t-9-8M9 20h6M7 9Q4 7 7 5m5 4q-3-3 0-6m5 6q-3-2 0-4',
 'M6 3h12v18H6zM9 8h6m-6 4h4m-4 4h3M15 16l2 2 5-6',
 'M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6',
 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8',
 'M12 6a6 6 0 1 0 .01 0M10 2h4m-4 20h4M2 10v4m20-4v4',
 'M4 7h16v13H4zM9 7V3h6v4M7 20v2m10-2v2M8 11v5m8-5v5',
 'M2 4h3l3 12h11l3-9H6M9 20h1m7 0h1M11 11h6',
 'M2 5h12v12H2zM14 9h4l4 5v3h-8M7 17a2 2 0 1 0 .01 0M18 17a2 2 0 1 0 .01 0',
 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5v4',
 'M2 5h20v14H2zM12 5v14M6 10l1-1v6M16 10h3l-3 5h3',
 'M9 5h11M9 12h11M9 19h11M2 5l2 2 3-4M2 12l2 2 3-4M2 19h4',
 'M5 3v6q3 4 6 0V3M8 3v18M18 21V3q-5 5-4 11h4',
 'M12 5a8 8 0 1 0 .01 0M9 2h6m-3 0v3m0 8 4-4m2-2 2-2',
 'M4 2h16v20H4zM12 6a3 3 0 1 0 .01 0M7 18q5-9 10 0',
 'M8 2h12v16H8zM4 6v16h12M11 7h6m-6 4h6',
 'M5 5h14v16H5zM9 3h6v4H9zM8 13l3 3 5-6',
 'M3 3v18h18M6 7l6 6 3-3 6 6m-5 0h5v-5',
 'M4 3h16l-2 18H6zM5 10q4-3 7 0t7 0'
];
function icon(i){
 const [,,bg,fg]=groups.find(g=>g[1].includes(i));
 return `<svg class="icon" aria-hidden="true" style="background:${bg};color:${fg}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i-1]}"/></svg>`;
}
function boot(){
 const idsFor=key=>{
  const ids=read(key,[]);
  return Array.isArray(ids)?[...new Set(ids.filter(i=>tools.has(i)))]:[];
 };
 let selection='全部',pins=idsFor('pins'),active=0;
 const q=$id('query'),nav=$id('filters'),catalog=$id('catalog'),pin=$id('pin');
 function toggle(i){
  const next=pins.includes(i)?pins.filter(n=>n!==i):[i,...pins];
  if(save('pins',next)){pins=next;draw()}
 }
 function item(i){
  const star=pins.includes(i);
  return `<div class="item"><a href="#${i}">${icon(i)}<div><b>${titles[i-1]}</b><span>${descriptions[i-1]}</span></div></a><button aria-label="收藏${titles[i-1]}" aria-pressed="${star}" class="star ${star?'on':''}" data-id="${i}">${star?'★':'☆'}</button></div>`;
 }
 for(const name of ['全部',...groups.map(g=>g[0]),'收藏','最近']){
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>{selection=name;draw()};
  nav.append(button);
 }
 function draw(){
  pin.textContent=pins.includes(active)?'★ 已收藏':'☆ 收藏';
  pin.setAttribute('aria-pressed',String(pins.includes(active)));
  for(const b of nav.children)b.setAttribute('aria-pressed',String(selection===b.textContent));
  const words=q.value.trim().normalize('NFKC').toLowerCase().split(/\s+/);
  let html='',total=0;
  for(const [name,ids] of [...groups,['收藏',pins],['最近',idsFor('recent')]]){
   if(selection==='全部'?['收藏','最近'].includes(name):name!==selection)continue;
   const matches=ids.filter(i=>{
    const info=[titles[i-1],descriptions[i-1],aliases[i-1],groups.find(g=>g[1].includes(i))[0]].join(' ').toLowerCase();
    return words.every(word=>info.includes(word));
   });
   total+=matches.length;
   if(matches.length)html+='<h2>'+name+'<small>'+matches.length+'</small></h2><div class="shelf">'+matches.map(item).join('')+'</div>';
  }
  $id('summary').hidden=!words[0] && selection==='全部';
  $id('count').textContent=selection+' · '+total+' 款工具';
  const hint=words[0]?'没有匹配的工具，试试更短的关键词。':selection==='收藏'?'点工具旁的星标，就能在这里找到它。':'打开过的工具会显示在这里，最多保留 10 款。';
  catalog.innerHTML=html||'<p class="empty">'+hint+'</p>';
 }
 $id('resetFilter').onclick=()=>{selection='全部';q.value='';draw();q.focus()};
 q.oninput=draw;
 q.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&catalog.querySelectorAll('.item').length===1)catalog.querySelector('.item a').click()
 };
 catalog.onclick=e=>{
  const i=e.target.dataset.id;
  if(!i)return;
  toggle(+i);
  (catalog.querySelector('[data-id="'+i+'"]')||nav.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
 };
 pin.onclick=()=>toggle(active);
 let lastY=0;
 function route(){
 tools.leave();
 if(!active)lastY=scrollY;
 active=Number(location.hash.slice(1));if(!tools.has(active))active=0;
 const root=document.createElement('section');root.id='tool';$id('tool').replaceWith(root);
 $id('home').hidden=!!active;$id('detail').hidden=!active;
 document.title=active?titles[active-1]+' · 化自在':'化自在 · 随身工具箱';
 if(active){
  $id('title').textContent=titles[active-1];
  $id('badge').innerHTML=icon(active);
  $id('intro').textContent=descriptions[active-1];
  const ids=groups.find(g=>g[1].includes(active))[1],index=ids.indexOf(active);
  const next=[...ids.slice(index+1),...ids.slice(0,index)].slice(0,3);
  $id('related').innerHTML='<h2>相关工具</h2>'+next.map(i=>'<a href="#'+i+'">'+icon(i)+titles[i-1]+'</a>').join('');
  save('recent',[active,...idsFor('recent').filter(i=>i!==active)].slice(0,10));
  tools.open(active,root);
  $id('title').focus({preventScroll:true});
 }
 showScope(active);draw();scrollTo(0,active?0:lastY)
 }
 addEventListener('hashchange',route);route();
}
$id('clearData').onclick=()=>{
 if(!confirm('清除当前配置下的工具箱记录、收藏和历史？此操作不可恢复。'))return;
 let failures=0;
 for(const key of features.keys()){
  try{backend(key).removeItem('hzz:'+key)}catch{failures++}
 }
 if(failures){notifyStorage('部分记录未能清除，请检查存储权限后重试。');return}
 location.reload();
};

(()=>{
 const modal=document.querySelector('#finder')
 const field=modal.querySelector('input'),list=modal.querySelector('.find-list')
 const tabs=Array.from(modal.querySelectorAll('.find-filters button'))
 const more=[
  ['food','吃货图鉴','生活纪念册','收集百道美食，比较两个人的口味。'],
  ['year','年度总结','生活纪念册','八个回答，写一封寄给未来的信。'],
  ['book','家庭回忆录','生活纪念册','整理家人的照片和故事。'],
  ['pet','毛孩子成就','生活纪念册','记录猫狗和其他宠物的成长。'],
  ['quiz','同频默契','一起玩','好友猜题，看看你有多了解对方。'],
  ['pair','同频一下','一起玩','在两台设备上交换答题口令。']
 ]
 const works=[...items,...more].map(([id,title,category,description])=>({
  title,category,description,href:'./apps/'+id+'/',type:1,
  image:'./exhibit/'+(['pair','quiz'].includes(id)?'tongpin':id)+'-small.'+(['book','pet','food','year'].includes(id)?'jpg':'webp'),
  aliases:({fan:'水拓 漆扇 非遗',film:'相册 胶片 照片 摄影',shijing:'历史 人物 性格 测试',wardrobe:'天气 色彩 衣橱',stars:'塔罗 牌',photocard:'照片 打印 套卡',kline:'人生K线 经历 复盘'})[id]||''
 }))
 const entries=[...works,...toolCatalog.map(t=>({...t,type:2,category:'工具',href:'./tools/index.html#'+t.id}))]
 const fold=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
 let group=0
 function draw(){
  const words=field.value.trim().split(/\s+/).map(fold)
  const found=entries.filter(row=>(!group||row.type===group)&&words.every(w=>
    [row.title,row.description,row.category,row.aliases].some(v=>fold(v).includes(w))))
  found.sort((a,b)=>Number(fold(b.title).includes(words[0]))-Number(fold(a.title).includes(words[0])))
  list.replaceChildren()
  modal.querySelector('p').textContent=found.length?'共 '+found.length+' 项'+(words[0]?'':' · 试试“证件照”“分账”或“历史”'):'没有匹配项，请缩短关键词或切换分类。'
  for(const row of found){
   const link=document.createElement('a'),span=document.createElement('span'),name=document.createElement('strong'),desc=document.createElement('small')
   link.href=row.href;name.textContent=row.title;desc.textContent=row.description
   if(row.image){
    const img=new Image();img.alt='';img.src=row.image;img.loading='lazy';link.append(img)
   }else{
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
    svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 24 24')
    path.setAttribute('stroke','currentColor');path.setAttribute('fill','none');path.setAttribute('stroke-width','1.6');path.setAttribute('d',row.path)
    svg.append(path);link.append(svg)
   }
   span.append(name,desc);link.append(span);list.append(link)
  }
  list.scrollTop=0
 }
 tabs.forEach((tab,i)=>tab.onclick=()=>{
  group=i;tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(i===j)));draw()
 })
 document.querySelector('#find-open').onclick=()=>{draw();modal.showModal();field.focus();field.select()}
 modal.querySelector('.find-head button').onclick=()=>modal.close()
 field.oninput=draw
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&list.children.length===1)list.firstChild.click()}
})()

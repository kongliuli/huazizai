(()=>{
 const modal=document.querySelector('#finder')
 const field=modal.querySelector('input'),list=modal.querySelector('.find-list')
 const tabs=Array.from(modal.querySelectorAll('.find-filters button'))
 const more=[
  ['food','吃货图鉴','生活纪念册','收集百道风味，记一餐，做美食月报。'],
  ['year','年度总结','生活纪念册','制作年度回忆卡、跨年对照和未来信。'],
  ['book','家庭回忆录','生活纪念册','记录长辈口述，编排人物小传和家庭影集。'],
  ['pet','毛孩子成就','生活纪念册','记录猫狗和其他宠物的成长。'],
  ['quiz','同频默契','一起玩','好友猜题，看看你有多了解对方。'],
  ['pair','同频一下','一起玩','在两台设备上交换答题口令。'],
  ['boss-coming','老板来了','互动小游戏','下午 5:48 工位伪装大作战，12 秒内藏好摸鱼证据。'],
  ['battery-8','你的手机电量还能撑多久','互动小游戏','深夜 23:18 只剩 8% 电量，在通勤夜归中做出低电量生存抉择。'],
  ['madness-quota','今天发疯额度','互动小游戏','20 秒情绪球释放小游戏，连点、蓄力、拖拽与快滑清空今日额度。'],
  ['chat-stories','群聊互动剧','互动小游戏','五套聊天分支故事统一选集，支持单剧直达、结局图鉴与结果卡导出。'],
  ['tidy-up','随手归位','互动小游戏','2D 治愈收纳十关挑战，含分层遮挡、3 格托盘、前置槽位、垃圾桶、叠放与镜像配对。'],
  ['outfit-microscope','穿搭显微镜','动手做','放大穿搭细节、一衣多穿 2/3 套场景对比与本地取色调色盘，一键导出编辑部风高清海报。'],
  ['squishy','脆皮捏捏工坊','动手做','3D 脆皮捏捏乐解压工坊，支持四态碎壳、冷热温度手感、DIY 淋蜡与双耳 ASMR 音效。']
 ]
 const icons={
  'boss-coming':'M4 5h16v11H4zM2 19h20M9 16v3m6-3v3',
  'battery-8':'M3 8h15v8H3zM18 10h2v4h-2M6 12h4',
  'madness-quota':'M13 3L5 14h6l-1 7 9-11h-6z',
  'chat-stories':'M4 6h16v10H8l-4 3zM8 10h8M8 13h5',
  'tidy-up':'M3 4h18v16H3zM3 10h18M9 10v10M15 10v10',
  'outfit-microscope':'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm4.5 10.5L20 20M11 8v6M8 11h6',
  'squishy':'M5 15c0-4.4 3.1-8 7-8s7 3.6 7 8c0 2.6-2.4 4-7 4s-7-1.4-7-4zM9 11l3 2 2-3M12 13l2 3'
 }
 const works=[...items,...more].map(([id,title,category,description])=>({
  title,category,description,href:'./apps/'+id+'/',type:1,
  ...(icons[id]?{path:icons[id]}:{image:'./exhibit/'+(['pair','quiz'].includes(id)?'tongpin':id)+'-small.'+(['book','pet','food','year'].includes(id)?'jpg':'webp')}),
  aliases:({
   food:'美食手账 美食日记 美食收藏 想再吃 店铺搜索 口味分析 口味码 菜单码 双人菜单 两个人的口味 一餐一记 单餐卡 照片墙 早餐 早市烟火 夜宵 深夜食堂 地方小吃 主题收藏册 童年零食 风味勋章',
   year:'年度回顾 年终总结 年度手记 电子年刊 年度关键词 跨年对比 两年的我 写给明年的自己 给未来的信 信笺 批量回忆卡',
   book:'家书 家庭故事卡 家庭照片墙 老照片 家庭纪念册 家庭时间轴 家庭年表 口述史 大字访谈 父母 外婆 爷爷 人物档案 家庭接力 家庭相册 家族史',
   pet:'宠物 爪印 猫咪 小狗 狗狗 喵星人 汪星人 毛孩子 纪念册 pet cat dog',
   tongpin:'双人 情侣 异地 好友 默契 猜题 同屏 答题 互动 朋友 tongpin',
   quiz:'双人 情侣 好友 默契 猜题 问答 测默契 朋友 quiz',
   pair:'双人 情侣 异地 好友 默契 口令 异地同玩 两台设备 pair',
   starwhisper:'塔罗 占卜 抽牌 运势 牌阵 提问 手记 starwhisper tarot',
   itabag:'吧唧 徽章 痛布 蝴蝶结 挂件 试搭 自动排版 容量 补购预算 星夜展台 落日海岸',
   fan:'水拓 漆扇 非遗',film:'相册 胶片 照片 摄影 底片 四格照片 胶卷纪念册 胶卷相机',shijing:'历史 人物 性格 测试',wardrobe:'天气 色彩 衣橱 自由换装 穿搭收藏 搭配收藏 七日计划 七日胶囊衣橱 一周穿搭 周计划',stars:'塔罗 牌',photocard:'照片 打印 套卡 小卡工作室 四格小卡 单张小卡',kline:'人生K线 经历 复盘',
   'boss-coming':'工位 伪装 摸鱼 打工人 职场 办公 倒计时 小游戏 boss coming office stealth',
   'battery-8':'手机 电量 低电量 8% 深夜 通勤 生存 省电 抉择 结局 小游戏 battery low power survival',
   'madness-quota':'发疯 额度 情绪 情绪球 解压 宣泄 20秒 释放 连点 蓄力 拖拽 小游戏 madness quota mood stress',
   'chat-stories':'群聊 互动剧 聊天 分支 剧情 故事 剧本 选集 结局图鉴 结果卡 chat stories interactive fiction',
   'tidy-up':'随手归位 收纳 整理 强迫症 治愈 贴纸 桌面 化妆包 冰箱 叠放 镜像 小游戏 tidy up organize sort',
   'outfit-microscope':'穿搭 显微镜 细节放大 局部放大 光学放大镜 配饰标注 一衣多穿 胶囊衣橱 场景对比 调色盘 取色 吸管 配色海报 繁荣主张 织物 肌理 chuandaxianweijing cdxwj chuanda xianweijing outfit microscope loupe capsule palette',
   'squishy':'捏捏乐 脆皮 解压 DIY 淋蜡 ASMR 捏捏 团子 白桃 烤红薯 菠萝包 甜甜圈 史莱姆 软泥 剥壳 3D 碎壳 温度 托盘 squishy crispy wax workshop'})[id]||''
 }))
 const entries=[...works,...toolCatalog.map(t=>({...t,type:2,category:'工具',href:'./tools/index.html#'+t.id}))]
 const destinations=[
  ['wardrobe','free','自由换装','自由换装'],
  ['wardrobe','saved','搭配收藏','穿搭收藏 搭配收藏'],
  ['wardrobe','week','七日胶囊衣橱','七日计划 七日胶囊衣橱 胶囊衣橱 一周穿搭 周计划'],
  ['book','bio','人物小传','人物小传 人物档案'],
  ['book','interview','大字访谈','大字访谈 访谈 口述史'],
  ['book','timeline','家庭年表','家庭年表 家庭时间轴'],
  ['book','gallery','家庭照片墙','家庭照片墙 家庭影集'],
  ['food','month','美食月报','美食月报 月报'],
  ['food','again','想再吃','想再吃 店铺搜索'],
  ['food','journal','美食手账','美食手账 美食日记 记一餐'],
  ['food','books','主题收藏册','主题收藏册'],
  ...['童年零食','地方小吃','早市烟火','深夜食堂'].map((name,i)=>['food','books-'+i,name,name]),
  ['year','letter','写给明年的自己','未来信 写给明年的自己 给未来的信 信笺'],
  ['year','annual','电子年刊','电子年刊 年刊 年度回忆卡 批量回忆卡']
 ]
 const suggestions=document.createElement('div')
 suggestions.className='find-suggestions'
 suggestions.setAttribute('role','group')
 suggestions.setAttribute('aria-label','快捷搜索')
 modal.querySelector('.find-filters').after(suggestions)
 const fold=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
 let group=0
 function draw(){
  const words=field.value.trim().split(/\s+/).map(fold)
  const found=entries.filter(row=>(!group||row.type===group)&&words.every(w=>
    [row.title,row.description,row.category,row.aliases].some(v=>fold(v).includes(w))))
  found.sort((a,b)=>Number(fold(b.title).includes(words[0]))-Number(fold(a.title).includes(words[0])))
  suggestions.replaceChildren()
  if(!words[0]||!found.length){
   const terms=group===2?['证件照','分账','报价','计时']:group===1?['人物小传','美食月报','未来信','徽章']:['人物小传','美食月报','未来信','证件照','分账']
   for(const term of terms){
    const chip=document.createElement('button')
    chip.type='button';chip.textContent=term
    chip.onclick=()=>{field.value=term;draw();field.focus()}
    suggestions.append(chip)
   }
  }
  list.replaceChildren()
  modal.querySelector('p').textContent=found.length?'共 '+found.length+' 项':'没有匹配项，请缩短关键词或切换分类。'
  for(const row of found){
   const link=document.createElement('a'),span=document.createElement('span'),name=document.createElement('strong'),desc=document.createElement('small')
   const target=destinations.find(([id,,,terms])=>row.href==='./apps/'+id+'/'&&terms.split(' ').includes(words.join('')))
   link.href=row.href+(target&&location.protocol==='file:'?'index.html':'')+(target?'#go-'+target[1]:'')
   name.textContent=row.title
   desc.textContent=target?'直达 · '+target[2]:row.description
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

// 夜泊号的每条支线独立留档，可重选，不覆盖已经抵达的结局。
;(() => {
  const routes = [
    {
      place:'月背', role:'月背领航员', mark:'LUNA', coord:'38.4 万公里',
      prompt:'夜泊在月球背面发现一串小爪印。尽头是一只旧收音机，里面传来你叫它回家吃饭的声音。',
      choices:[
        ['循着声音回家','归航领路猫','它把爪印连成回家的航线。飞船落在窗台那一刻，你刚好撕开罐头的拉环。'],
        ['给月亮留个口信','月光播音员','夜泊按下录音键，留了一串呼噜。以后每逢满月，你把耳朵贴近窗玻璃就能听见。']
      ]
    },
    {
      place:'星云', role:'星云调色师', mark:'IRIS', coord:'光谱 405 nm',
      prompt:'一场流星雨冲淡了晚霞。夜泊的尾巴尖还藏着最后一滴颜料，它想给你画一件礼物。',
      choices:[
        ['画一场橘色的雨','落日收藏家','它抖了抖尾巴，橘色的小雨落满整条街。你鞋尖上的那一滴，正好照亮回家的路。'],
        ['画一条紫色小径','星河引梦师','它踩着颜料从枕边走到银河。你睡着后，沿着紫色脚印，在梦里追上了它。']
      ]
    },
    {
      place:'深海', role:'深海星勘探员', mark:'TIDE', coord:'海面下 920 m',
      prompt:'夜泊听到海底有一头小鲸在学猫叫。小鲸说，它只在故事里见过猫，想知道猫咪怎样说晚安。',
      choices:[
        ['隔着舷窗慢慢眨眼','潮汐译语员','小鲸也眨了眨眼睛。那天夜里，海面上的灯塔一盏接一盏地向你道了晚安。'],
        ['一起唱首呼噜曲','蓝鲸合唱家','低低的呼噜和绵长的鲸歌叠在一起。浪花把歌带到岸边，你听着它第一次睡得那么香。']
      ]
    }
  ]

  const space={id:'space',tag:'幻想',name:'星际远航',mark:'ORBIT',skin:'space',art:'moon',routes}
  petThemes.unshift(space)
  let active=space, category='全部'
  const total=t=>t.routes.reduce((a,r)=>a+r.choices.length,0)
  function state(t){
    const key=t===space?'petOrbit.v1':'petWorld.'+t.id
    let saved={}
    try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
    return {key,log:new Set((Array.isArray(saved.log)?saved.log:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<total(t))),
      selected:t.routes.map((_,i)=>[0,1].includes(saved.selected?.[i])?saved.selected[i]:-1)}
  }
  const records=new Map(petThemes.map(t=>[t,state(t)]))
  const resumeKey='petWorld.resume.v1'
  let last={}
  try{last=JSON.parse(localStorage.getItem(resumeKey))||{}}catch{}
  const notes={
    space:'在月背捡到一封来自地球的问候',wuxia:'披一身月色，追一段江湖奇缘',
    court:'跟随小小的爪印，看宫墙内的春天',wilds:'翻开山海图，与奇兽结伴而行',
    canal:'沿水巷慢慢走，收一纸江南春色',bakery:'在面包香里开张，给街坊添点甜',
    railtrip:'坐一班慢车，看看窗外的远方',campus:'放学铃响，校园里的冒险刚开始',
    garageband:'去屋顶唱一首属于自己的歌',spell:'骑上会打喷嚏的扫帚去送信',
    clue:'从失踪的牛角包查起，解开雾巷奇案',clockwork:'拨动发条，让停摆的钟楼再次报时'
  }
  function scene(t){
    const saved=last.scenes?.[t.id]
    if(Number.isInteger(saved)&&t.routes[saved])return saved
    const {log}=records.get(t)
    return Math.max(0,t.routes.findIndex((_,i)=>!log.has(i*2)||!log.has(i*2+1)))
  }
  function remember(t,n){
    last={id:t.id,scenes:{...last.scenes,[t.id]:n}}
    try{localStorage.setItem(resumeKey,JSON.stringify(last))}catch{}
  }
  window.petCatalog??={}
  window.petCatalog.c=()=>petThemes.map(t=>({
    id:t.id,title:t.name,note:notes[t.id]||t.routes.map(r=>r.place).join(' · '),
    art:t.art,progress:records.get(t).log.size+'/'+total(t)
  }))
  function nextStop(t){
    const peers=petThemes.filter(p=>p.tag===t.tag)
    const index=peers.indexOf(t)
    const others=peers.slice(index+1).concat(peers.slice(0,index))
    const next=others.find(p=>records.get(p).log.size<total(p))||others[0]
    if(!next)return ''
    return `<a class="sister" href="#c/${next.id}"><small>${t.tag} · 下一站</small><b>${next.name}　→</b></a>`
  }
  window.tripRecord=t=>records.get(t)
  const current=()=>active.routes[world].choices[records.get(active).selected[world]]
  window.orbitTitle=()=>current()?.[1]||active.routes[world].role
  window.currentTheme=()=>active
  window.orbitGo=(i,n)=>{
    world=i
    const {key,selected,log}=records.get(active)
    if(n!==undefined){
      selected[i]=n
      if(n>=0)log.add(i*2+n)
      try{localStorage.setItem(key,JSON.stringify({selected,log:[...log]}))}catch{}
    }
    history.replaceState(null,'','#c/'+active.id+'/'+i)
    render()
  }
  let query='', suggested=''
  const norm=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase()
  window.themeFilter=tag=>{category=tag;render()}
  window.filterWorlds=value=>{
    query=value
    const results=document.querySelector('.hall .covers')
    results.innerHTML=hallCards()
    document.querySelector('.hall .matchCount').textContent=matchCount()
    fillCovers()
  }
  window.clearWorlds=()=>{
    category='全部'
    query=''
    render()
    document.querySelector('#worldSearch').focus()
  }
  window.randomWorld=()=>{
    const options=[]
    for(const t of petThemes){
      const {log}=records.get(t)
      for(let j=0;j<total(t);j++)if(!log.has(j))options.push([t,j])
    }
    if(!options.length){query='';return themeFilter('身份收藏册')}
    const [t,j]=options[Math.floor(Math.random()*options.length)]
    active=t
    suggested=t.id+'/'+j
    const n=Math.floor(j/2)
    history.pushState(null,'','#c/'+t.id+'/'+n)
    orbitGo(n,-1)
    scrollTo(0,0)
  }
  window.openCollected=(id,j)=>{
    active=petThemes.find(t=>t.id===id)
    history.pushState(null,'','#c/'+id+'/'+Math.floor(j/2))
    orbitGo(Math.floor(j/2),j%2)
    scrollTo(0,0)
  }
  const cover=(t,n,title,sub)=>`<canvas width="540" height="720" data-theme="${t.id}" data-scene="${n}" data-title="${title}" data-sub="${sub}" aria-label="${title}"></canvas>`
  let count=0
  const matchCount=()=>count+(category==='身份收藏册'?' 个身份':' 个主题')
  function hallCards(){
    const q=norm(query)
    const matches=s=>norm(s).includes(q)
    count=0
    const cards=petThemes.map(t=>{
      const {log}=records.get(t)
      const themeMatch=matches(t.name)||matches(t.mark)
      const routeMatch=r=>matches(r.place)||matches(r.role)
      const saved=[...log].reverse().filter(j=>{
        const r=t.routes[Math.floor(j/2)]
        return themeMatch||routeMatch(r)||matches(r.choices[j%2][1])
      })
      if(category==='身份收藏册')return saved.map(j=>{
        count++
        const n=Math.floor(j/2),route=t.routes[n],role=route.choices[j%2][1]
        return `<button class="savedRole" onclick="openCollected('${t.id}',${j})">${cover(t,n,role,t.name)}<b>${role}</b><small>${t.name} · ${route.place}</small></button>`
      }).join('')
      if(!(category==='全部'||category===t.tag||category==='探索中'&&log.size>0&&log.size<total(t)||category==='已集齐'&&log.size===total(t)))return ''
      const match=t.routes.findIndex(routeMatch)
      if(!themeMatch&&match<0&&!saved.length)return ''
      count++
      if(!themeMatch&&match<0){
        const j=saved[0],n=Math.floor(j/2),role=t.routes[n].choices[j%2][1]
        return `<button class="savedRole" onclick="openCollected('${t.id}',${j})">${cover(t,n,role,t.name)}<b>${role}</b><small>${t.name} · ${t.routes[n].place}</small></button>`
      }
      const n=themeMatch?scene(t):match
      return `<a href="#c/${t.id}/${n}">${cover(t,n,t.name,t.routes.map(r=>r.place).join('   ·   '))}<div><b>${t.name}</b><small>${log.size} / ${total(t)}</small></div><progress max="${total(t)}" value="${log.size}"></progress></a>`
    }).join('')
    const hint=q?'没有匹配项。试试场景名，或搜已获得的称号。':category==='身份收藏册'?'还没有收藏，完成一次选择就能点亮第一个身份。':'这个分类暂时空着，换个题材看看吧。'
    return cards||`<div class="noWorld"><p>${hint}</p><button onclick="clearWorlds()">查看全部主题</button></div>`
  }
  function hall(){
    suggested=''
    const filters=['全部','东方','生活','幻想','探索中','已集齐','身份收藏册']
    const tally=petThemes.reduce((a,t)=>a+records.get(t).log.size,0)
    const max=petThemes.reduce((a,t)=>a+total(t),0)
    const cards=hallCards()
    const previous=petThemes.find(p=>p.id===last.id)
    const resume=previous?`<div class="waypoints"><a href="#c/${previous.id}"><small>继续上次的旅程</small><b>${previous.name} · ${previous.routes[scene(previous)].place}　→</b></a>${nextStop(previous)}</div>`:''
    const random=tally===max?'<button onclick="randomWorld()">全部集齐 · 查看收藏</button>':'<button onclick="randomWorld()">全馆随机 · 未收集路线 ↗</button>'
    const escaped=query.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
    return `<div class="hall"><small>毛孩子平行世界　 /　 已收藏 ${tally} 个身份</small><h1>今天，去哪一个世界？</h1><p>${petThemes.length} 个主题，${max} 种身份。选一张海报，走进它的故事。</p><a href="#c/personality" class="personaLink"><b>测一测 · 它的异时空身份</b><span>单只猫狗　/　12 题起　→</span></a>${resume}<div class="worldSearch"><input id="worldSearch" type="search" autocomplete="off" aria-label="搜索主题、场景或已获得称号" placeholder="搜主题、场景或已获得称号" value="${escaped}" oninput="filterWorlds(this.value)">${random}</div><div class="filters">${filters.map(tag=>btn(tag,"themeFilter('"+tag+"')",tag===category)).join('')}<small class="matchCount" role="status">${matchCount()}</small></div><div class="covers">${cards}</div></div>`
  }
  window.petViews.c=()=>{
    const [,id,index]=location.hash.split('/')
    if(id==="personality")return personalityView()
    active=petThemes.find(t=>t.id===id)
    if(!active)return hall()
    world=['0','1','2'].includes(index)?Number(index):scene(active)
    remember(active,world)
    const {log}=records.get(active),routes=active.routes,route=routes[world],end=current()
    const tally=i=>Number(log.has(i*2))+Number(log.has(i*2+1))
    const next=[1,2].map(k=>(world+k)%3).find(i=>tally(i)<2)??(world+1)%3
    const branches=route.choices.map(([action],j)=>`<button onclick="orbitGo(${world},${j})"><b>${j?'B':'A'}</b>${action}<span>${log.has(world*2+j)?'✓':suggested===active.id+'/'+(world*2+j)?'推荐':'↗'}</span></button>`).join('')
    const trail=routes.map((r,i)=>`<button aria-pressed="${world===i}" onclick="orbitGo(${i})"><span>${r.mark}</span>${r.place}<small>${tally(i)}/2</small></button>`).join('')
    const [bg,fg,accent]=palettes[active.skin]
    return `<div class="orbit collection" style="--mist:${bg};--beam:${fg};--accent:${accent}">
      <div class="flight"><a href="#c">← 主题馆</a><h1>${active.name}</h1><span>身份 ${log.size} / ${total(active)}</span></div>
      <div class="trail">${trail}</div>
      <div class="stage">
        ${cover(active,world,orbitTitle(),active.name+'   /   '+route.place)}
        <div class="orbit-copy" aria-live="polite">
          <div class="signal">${end?'收集成功':'故事现场'}　/　${route.coord}</div>
          <h2>${orbitTitle()}</h2><p>${end?end[2]:route.prompt}</p>
          ${end?`<div class="paths"><button onclick="orbitGo(${world},-1)">↺　重选路线</button><button onclick="orbitGo(${next})">去${routes[next].place} →</button></div>`:`<div class="fork">${branches}</div>`}
          <div class="gifts">${btn('制作主题海报','makePrint(2)',true)}<button class="offer" onclick="offer(2)">预览主题套装 ↗</button></div>
          ${end?nextStop(active):''}
        </div>
      </div></div>`
  }
})()

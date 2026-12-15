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
  const key='petOrbit.v1'
  let selected=[-1,-1,-1], log=new Set()
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    if(saved && Array.isArray(saved.log) && Array.isArray(saved.selected)){
      log=new Set(saved.log.filter(id=>Number.isInteger(id)&&id>=0&&id<6))
      selected=selected.map((_,i)=>[0,1].includes(saved.selected[i])?saved.selected[i]:-1)
    }
  }catch{}
  const current=()=>routes[world].choices[selected[world]]
  window.orbitTitle=()=>current()?.[1]||routes[world].role
  window.orbitGo=(i,n)=>{
    world=i
    if(n!==undefined){
      selected[i]=n
      if(n>=0) log.add(i*2+n)
      try{localStorage.setItem(key,JSON.stringify({log:[...log],selected}))}catch{}
    }
    render()
  }
  window.petViews.c=()=>{
    const route=routes[world], end=current()
    const tally=i=>Number(log.has(i*2))+Number(log.has(i*2+1))
    const next=[1,2].map(k=>(world+k)%3).find(i=>tally(i)<2)??(world+1)%3
    const branches=route.choices.map(([action,title],j)=>
      `<button onclick="orbitGo(${world},${j})"><b>${j?'B':'A'}</b>${action}<span>${log.has(world*2+j)?'✓':'↗'}</span></button>`).join('')
    const trail=routes.map((r,i)=>
      `<button aria-pressed="${world===i}" onclick="orbitGo(${i})"><i></i><span>${r.mark}</span>${r.place}<small>${tally(i)} / 2</small></button>`).join('')
    return `<div class="orbit trip${world}">
      <div class="flight"><h1>毛孩子平行世界</h1><span>夜泊号　·　${log.size===6?'全航线达成':'结局 '+log.size+' / 6'}</span></div>
      <div class="trail" role="group" aria-label="切换目的地">${trail}</div>
      <div class="stage">
        ${poster(2)}
        <div class="orbit-copy" aria-live="polite">
          <div class="signal">${end?'收到回信':'航行日志'}　/　${route.coord}</div>
          <h2>${orbitTitle()}</h2>
          <p>${end?end[2]:route.prompt}</p>
          ${end?`<div class="paths"><button onclick="orbitGo(${world},-1)">↺　重选路线</button><button onclick="orbitGo(${next})">飞往${routes[next].place}　→</button></div>`:`<div class="fork">${branches}</div>`}
          <div class="gifts">${btn('制作电影海报','makePrint(2)',true)}<button class="offer" onclick="offer(2)">预览三世界套装　↗</button></div>
        </div>
      </div>
    </div>`
  }
})()

(() => {
 const groups = ['运动场','小饭堂','陪伴组']
 const events = [
  ['听见开罐就冲刺','开罐短跑冠军','门一响，四只脚都踩上了起跑线。'],
  ['半夜在走廊飞奔','夜间拉力车手','凌晨两点，客厅弯道又刷新了圈速。'],
  ['接住空中飞盘','飞盘捕手','跃起、咬住、落地，观众全体起立！'],
  ['精准挑出碗里的菜','蔬菜鉴定师','一颗豌豆也没能逃过它的检查。'],
  ['准点守在饭碗旁','报时小队长','钟可以慢，晚饭可得准点。'],
  ['偷偷舔空酸奶盖','光盘行动家','最后一滴也有了好归宿。'],
  ['蹲在门口等我回家','最佳接站员','钥匙还没插进锁，欢迎仪式已经开场。'],
  ['睡觉时紧贴着我','贴贴暖炉','一团毛茸茸，把冬天挤到了床外。'],
  ['在我难过时伸出爪','安慰专家','它什么都没说，手心却暖了起来。']
 ]
 window.medalTitles = events.map(e => e[1])
 const storage = 'pet.medals.v1'
 let team=0, current, confirming=false
 try {
  const saved=JSON.parse(localStorage.getItem(storage))
  if(Array.isArray(saved)) saved.forEach(i=>{if(Number.isInteger(i)&&events[i])earned.add(i)})
 } catch{}
 current=[...earned].pop()
 if(current!==undefined) team=Math.floor(current/3)
 const count=t=>[0,1,2].filter(j=>earned.has(3*t+j)).length
 const nextTeam=()=>[1,2,3].map(k=>(team+k)%3).find(t=>count(t)<3)
 const redraw=()=>{
  try{localStorage.setItem(storage,JSON.stringify([...earned]))}catch{}
  render()
 }
 window.medalDesk={
  tab(t){team=t;confirming=false;render()},
  mark(i){
   confirming=false
   if(earned.has(i))earned.delete(i)
   else earned.add(i)
   current=[...earned].pop()
   redraw()
  },
  pin(i){earned.delete(i);earned.add(i);current=i;confirming=false;redraw()},
  reset(yes){
   if(yes){earned.clear();current=undefined;team=0;confirming=false;redraw()}
   else{confirming=!confirming;render()}
  }
 }
 const icon = [
  'M14 1L3 14h7l-1 9 12-14h-8z',
  'M9 3a10 10 0 1 0 12 12A9 9 0 0 1 9 3z',
  'M12 1l3 7 8 1-6 6 1 8-6-4-7 4 2-8-6-6 8-1z',
  'M1 20C3 4 11 6 22 1c0 15-5 23-18 21l12-13z',
  'M3 6a11 11 0 1 0 18 0L12 15V4z',
  'M1 10h22c-1 7-4 11-11 11S2 17 1 10M9 7l2-6h3l-2 6z',
  'M1 12L12 1l11 11h-3v10h-6v-7h-4v7H4V12z',
  'M12 22C-12 4 8-2 12 8 17-2 36 4 12 22z',
  'M12 0l4 8 8 4-8 4-4 8-4-8-8-4 8-4z'
 ]
 function badge(i){
  const done=earned.has(i)
  return `<button class="a-medal" aria-pressed="${done}" onclick="medalDesk.mark(${i})">
    <span class="a-coin"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${icon[i]}"/></svg></span>
    <span><b>${done?events[i][1]:events[i][0]}</b><small>${done?'已颁发 · 点击撤回':'第 0'+(i+1)+' 号勋章'}</small></span><strong>${done?'✓':'＋'}</strong>
  </button>`
 }
 window.petViews.a=()=>{
  const n=earned.size, recent=[...earned].slice(-3)
  const rank=['新秀报到','闪耀新星','全明星','传奇选手'][Math.floor(n/3)]
  const next=nextTeam()
  return `<div class="stage a-arena">
   <div class="a-athlete">${poster(0)}<div class="a-score"><span>芝士　/　${rank}</span><b>0${n} <small>/ 09</small></b></div>
    <div class="a-dots" aria-hidden="true">${events.map((_,i)=>`<i class="${earned.has(i)?'lit':''}"></i>`).join('')}</div>
   </div>
   <div class="a-board">
    <small class="a-league">★　PAW LEAGUE　 /　 SEASON 01</small>
    <h1>毛孩子成就局</h1>
    <p role="status">${n===9?'九枚集齐，芝士登上全明星名人堂！':current===undefined?'选出它做过的小事，给它颁发第一枚勋章。':events[current][2]}</p>
    <div class="a-tabs">${groups.map((g,t)=>`<button aria-pressed="${team===t}" onclick="medalDesk.tab(${t})">${g} <small>${count(t)}/3</small></button>`).join('')}</div>
    <div class="a-list">${[0,1,2].map(j=>badge(team*3+j)).join('')}</div>
    ${count(team)===3&&next!==undefined?`<button class="a-next" onclick="medalDesk.tab(${next})">本组集齐！去${groups[next]} →</button>`:''}
    ${n?`<div class="a-shelf"><small>卡面展示最近三枚 · 点称号加入卡面</small>${[...earned].map(i=>`<button aria-pressed="${recent.includes(i)}" onclick="medalDesk.pin(${i})">${events[i][1]}</button>`).join('')}</div>`:''}
    <div class="gifts">${n?btn('制作荣誉卡','makePrint(0)',true):''}<button class="offer" onclick="offer(0)">预览　${offers[0][0]}　↗</button>
    ${n?confirming?'<button onclick="medalDesk.reset(true)">确认清空</button><button onclick="medalDesk.reset(false)">取消</button>':'<button class="a-clear" onclick="medalDesk.reset(false)">重新颁奖</button>':''}</div>
   </div>
  </div>`
 }
})()

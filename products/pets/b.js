// 三个生活片段，两种口吻。第二个片段从第一幕接着讲。
;(() => {
 const arrival = [
  ['守在玄关，绕着我走','你一进门，我就蹭掉你裤脚上的风。','鞋带检查完毕，今天也准你回家！'],
  ['在沙发上，耳朵动了动','我认得你上楼的脚步，耳朵比我先打了招呼。','别看我没起身，两只耳朵都去接你了。'],
  ['先跑到饭碗边等我','厨房里响起你的声音，家里就暖起来了。','今晚的菜单，我想和你一起研究。']
 ]
 const together = [
  ['换好鞋，它往哪儿去？',[
   ['一路跟到房间','你走几步，我就跟几步，不急。','从玄关到卧室，护送任务完成。'],
   ['躺在脚边，露出肚皮','最柔软的地方，我只肯让你看。','地毯上那块小肚皮，今天限摸三秒。'],
   ['叼着玩具回来','我把最喜欢的那只小鱼留给你了。','小鱼已就位，陪玩的人请出列。']
  ]],
  ['你在沙发上坐下以后呢？',[
   ['它挪过来，枕住我的手','枕着你的手，我听见了安心的声音。','借你的手当枕头，租金是一声呼噜。'],
   ['它给我腾出一点地方','沙发有一半，永远替你留着。','沙发分你一半，靠垫还得归我。'],
   ['它跳上窗台看晚霞','那片橘色的云，我们一起看了好久。','窗外那块大橘子，又被天吃掉了。']
  ]],
  ['等你把晚饭放好，它会怎么做？',[
   ['先抬头看看我','我想等你也坐下，才算一起吃饭。','先看你一眼，确认主厨也准时吃饭。'],
   ['吃两口，又蹭蹭我的脚','每一次蹭你的脚，都是一声谢谢。','给主厨的五星好评，已经蹭在袜子上了。'],
   ['埋头吃得呼噜响','你在身边，我连吃饭都能哼起歌。','今晚只顾埋头干饭，忘了给你留一粒。']
  ]]
 ]
 const night = [
  ['钻进被窝挤着睡','夜里冷的话，我再往你身边靠一点。','暖被窝的活归我，你只管睡。'],
  ['在床尾团成一圈','床尾的月光，今晚也请留给我。','床尾那块月亮，已经被我预订啦。'],
  ['睡在门外的小窝里','隔着半扇门，我也听得见你的晚安。','我去门外值夜班，顺便打个盹。']
 ]
 let playful=false
 const lines=()=>[arrival,together[answers[0]??0][1],night]
 const themes=['一路同行','沙发同桌','晚饭搭子']
 window.letterText=()=> (playful?'报告，亲爱的室友！':'亲爱的你，')+
  answers.map((choice,i)=>lines()[i][choice][playful?2:1]).join('')
 function update(){
  render()
  document.querySelector('.mail h2')?.focus({preventScroll:true})
 }
 window.mailStep=(choice)=>{
  if(choice==='tone')playful=!playful
  else if(choice==='back')answers.pop()
  else if(choice==='reset'){answers.length=0;playful=false}
  else if(answers.length<3)answers.push(choice)
  update()
 }
 window.petViews.b=()=>{
  const n=answers.length,done=n===3
  const title=['开门那一刻，它在哪里？',together[answers[0]??0][0],'关了灯，它睡在哪里？',themes[answers[0]]][n]
  const phase=['归家','相伴','晚安','来信'][n]
  const stops=['归家','相伴','晚安'].map((label,i)=>`<span class="${i<n?'past':i===n?'now':''}">${i<n?'✓':'0'+(i+1)} ${label}</span>`).join('')
  const body=done?`
    <div class="letter"><p>${window.letterText()}</p><p>—— 大橘</p></div>
    <div class="gifts">${btn('收藏这封信','makePrint(1)',true)}${btn(playful?'换成温柔口吻':'换成俏皮口吻',"mailStep('tone')")}</div>
    <button class="offer" onclick="offer(1)">预览　${offers[1][0]}　↗</button>
   `:`
    <div class="actions">${lines()[n].map(([label],i)=>btn(label,'mailStep('+i+')')).join('')}</div>
   `
  return `<div class="stage mail">
    <div class="mail-head"><small>橘子邮局　 /　 ${done?'已送达':'第 0'+(n+1)+' 站'}</small>
     <h1>它有多爱你</h1><p>${done?'用你选的三个片段，写一封想象中的来信。':'选出最像它的三个瞬间，收一封大橘的信。'}</p></div>
    <aside>${poster(1)}<div class="postmark" aria-hidden="true">大橘邮戳<b>✦ ${phase} ✦</b>私 人 信 件</div></aside>
    <div class="mail-body"><div class="stops">${stops}</div>
     <h2 tabindex="-1">${title}</h2>${body}
     <div class="mail-edit">${n?btn('← 上一幕',"mailStep('back')"):''}${done?btn('重新写信',"mailStep('reset')"):''}</div>
    </div></div>`
 }
})()

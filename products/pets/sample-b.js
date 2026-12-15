;(() => {
 const stories=[
  {
   name:'橘子邮局', heading:'每天都等的那一刻', en:'Home, sweet home',
   quote:['回家这段路，最后几步有我。','沙发的另一半，一直留给你。','厨房亮起灯，家就有了香气。'],
   soft:['白天，阳光从窗台爬到地板上。我跟着挪了三回窝，最后一回，刚好挪到你常坐的地方。','醒来时你已经坐在身旁，胳膊悬在半空。原来怕碰醒我，你一直没敢把手放下来。','下次就搁在我背上吧。你一下一下摸着我，我也能一点一点睡回去。'],
   fun:['有件事要汇报。你出门以后，家里那块太阳又偷偷溜走了。我追了一整个下午。','追到沙发底下时，我发现了三根发圈、一粒纽扣，还有半年前离家出走的玩具鱼。','鱼归我，其他归你。劳务费就摸摸下巴吧，今晚结清，明天我还接这份差事。']
  },{
   name:'一年一封', heading:'分你一半的愿望', en:'One more candle',
   quote:['第一声早安，留给今天的你。','新一岁，愿你常常晒到太阳。','礼物再大，也装不下我的喜欢。'],
   soft:['你从饼干盒里摸出一张旧照片。照片里，我四只爪子加在一起，还没你的手掌大。','那时你说，快快长大呀。等我长到能把你的膝头坐满，你又说，慢一点，慢一点。','那就从今晚开始吧。蛋糕一小口一小口地吃，等到最后一口，我们再照一张。'],
   fun:['我研究过去年的照片，发现蛋糕上的小火苗又多了一簇。原来你也会偷偷长大。','我把礼物藏在了一个特别安全的地方。安全到我想了半天，也记不起究竟是哪儿。','先送你一张不限次数的抱抱券。等哪天翻出礼物，就算你一年过了两次生日。']
  },{
   name:'归途电报', heading:'从门外到身边', en:'Welcome home',
   quote:['电梯一响，我就把耳朵竖起来。','有你的味道，哪里都能睡个好觉。','从窗边到怀里，只差一声开门。'],
   soft:['你走以后，我常去玄关坐着。有一回送报纸的人来了，脚步声跟你像极了。','可是他没在门口停一下，像你那样，把钥匙轻轻转两圈，隔着门先喊一声大橘。','下次去远方，能不能把那一声录下来？想你的时候，我就把耳朵贴过去。'],
   fun:['你不在的这几天，我负责看家。检查过了，沙发很软，桌子很高，家里的钟走得特别慢。','顺便通知你，床的使用范围已重新划分。我睡了好几遍，中间那块果然最舒服。','看在你终于回来的份上，我决定把中间让出来。条件很简单，让我靠着你就行。']
  },{
   name:'暖阳家书', heading:'把日子过得慢一点', en:'Side by side',
   quote:['你的膝头，是我最爱的读报角。','一片新叶，够我们聊一个早晨。','你唱的老歌，我都记得调子。'],
   soft:['你翻出一本旧相册，给我看一张黑白照片。照片里几个小孩围着一只花猫。','你让我猜哪个是你。我一眼就认出来了。你们笑起来，左边的脸颊都有一个小小的窝。','下回把相册摊在膝头吧。那些我没赶上的春天，你慢慢讲，我挨着你慢慢听。'],
   fun:['你说我们两个加起来，已经很有年纪了。我掰着爪子算了半天，四只爪都没算明白。','后来想出个好办法。往后咱们按一起晒过多少回太阳来算，从今天开始记。','第一笔就写在挂历上吧。你画一个圆，我在旁边按个爪，谁也不许偷偷少算。']
  }
 ]
 // 留念卡的图章呼应第二幕，未写附言时的留白由第三幕补上。
 const stamps=[
  [['小跟班','晒肚皮','玩具鱼'],['小枕头','留半席','看晚霞'],['等开饭','蹭袜子','呼噜声']],
  ['烛光','合唱','合影'],['飞奔','行李','眨眼'],['梳毛','童年','午睡']
 ]
 const wishes=[
  ['今晚的位置，替我留一小角。','床尾有我，还有月亮。','隔着半扇门，晚安也听得清。'],
  ['把下个午后空出来吧。','记得带一段远方的故事回来。','许你一整年的安稳好觉。'],
  ['我们坐到天黑再开灯。','再玩一局，好不好？','借我半个枕头，就今晚。'],
  ['明年，也坐在一起拍张照。','第一朵花开时，咱们一起看。','明天的太阳，也分你一半。']
 ]
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 window.samples.b=()=>{
  const id=Number(location.hash.match(/^#b\/([0123])$/)?.[1]??0)
  const story=stories[id],theme=window.petCatalog.b()[id]
  const letter=window.letterText(),note=escape(window.mailPostscript().trim())
  const playful=/^(报告，|寿星请注意|欢迎回到本星球|老搭档，)/.test(letter)
  const [intro,middle,ending]=playful?story.fun:story.soft
  const [first=0,second=0,last=0]=answers
  const quote=story.quote[first]
  const stamp=(id===0?stamps[id][first]:stamps[id])[second]
  const keepsake=wishes[id][last]
  const drawing=window.petArt?.[theme.art]
  const cat=drawing?`<img src="${drawing}" alt="大橘">`:portrait(1,3)
  function page(index,title,description,content){
   return {title,description,html:`<div class="sampleLetter leaf${id} part${index}">
    <div class="postline">${story.name}<span>${theme.title}　/　0${index}</span></div>${content}
    <div class="postfoot">大橘寄出　·　${playful?'俏皮':'温柔'}版 <span>✦　${story.en}</span></div>
   </div>`}
  }
  return [
   page(1,'长信上篇',theme.title+' · 三个相处片段',`
    <div class="posthead">${story.heading}</div>
    <div class="postbody">${escape(letter)}<br>${intro}</div>`),
   page(2,'长信下篇',note?'写进信尾的专属附言':'大橘还有几句悄悄话',`
    <div class="postbody">${middle}<br>${ending}</div>
    <div class="signature">—— 大橘</div>
    <div class="postnote">${note?'附言':'小约定'}　<bdi>${note||keepsake}</bdi></div>`),
   page(3,'专属纪念卡',theme.title+' · 留一张给你',`
    <div class="postportrait">${cat}</div><div class="poststamp">${stamp}</div>
    <div class="postquote">${quote}</div>
    <div class="postcaption"><bdi>${note||keepsake}</bdi></div>`)
  ]
 }
})()

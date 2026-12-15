;(() => {
 const stories=[
  {
   name:'橘子邮局', heading:'每天都等的那一刻', en:'Home, sweet home',
   quote:['回家这段路，最后几步有我。','沙发的另一半，一直留给你。','厨房亮起灯，家就有了香气。'],
   soft:['你偶尔会问，我自己在家做什么。其实大半天，我都在跟着那块太阳挪地方。','有天我睡过了头，你已经悄悄坐在身边。我一睁眼，手心大的阳光，刚好落在你手上。','以后回来晚了也别踮着脚。听见你把钥匙放进小碟子，我才能放心睡个好觉。'],
   fun:['有件事要汇报。你出门以后，家里那块太阳又偷偷溜走了。我追了一整个下午。','追到沙发底下时，我发现了三根发圈、一粒纽扣，还有半年前离家出走的玩具鱼。','鱼归我，其他归你。劳务费就摸摸下巴吧，今晚结清，明天我还接这份差事。']
  },{
   name:'一年一封', heading:'分你一半的愿望', en:'One more candle',
   quote:['第一声早安，留给今天的你。','新一岁，愿你常常晒到太阳。','礼物再大，也装不下我的喜欢。'],
   soft:['每年今天，你总要翻一翻旧照片。照片里的我还很小，你一只手就能把我托起来。','那时你说，快快长大呀。等我长到能把你的膝头坐满，你又说，慢一点，慢一点。','那就从今晚开始吧。吃慢一点，故事讲长一点，生日这一天，我们再多过一小会儿。'],
   fun:['我研究过去年的照片，发现蛋糕上的小火苗又多了一簇。原来你也会偷偷长大。','我把礼物藏在了一个特别安全的地方。安全到我想了半天，也记不起究竟是哪儿。','先送你一张不限次数的抱抱券。等哪天翻出礼物，就算你一年过了两次生日。']
  },{
   name:'归途电报', heading:'从门外到身边', en:'Welcome home',
   quote:['电梯一响，我就把耳朵竖起来。','有你的味道，哪里都能睡个好觉。','从窗边到怀里，只差一声开门。'],
   soft:['这几天，家里的钟走得格外慢。我在客厅和卧室之间来回走，想把空下来的地方填满。','后来门开了，楼道的光照进来。你还是像往常一样，进门第一件事，轻轻叫我的名字。','听到第二个字，我就认出来了。下次去远方，也给我寄一句这样的声音吧。'],
   fun:['你不在的这几天，我负责看家。检查过了，沙发很软，桌子很高，家里的钟走得特别慢。','顺便通知你，床的使用范围已重新划分。我睡了好几遍，中间那块果然最舒服。','看在你终于回来的份上，我决定把中间让出来。条件很简单，让我靠着你就行。']
  },{
   name:'暖阳家书', heading:'把日子过得慢一点', en:'Side by side',
   quote:['你的膝头，是我最爱的读报角。','一片新叶，够我们聊一个早晨。','你唱的老歌，我都记得调子。'],
   soft:['上回翻相册，你指着一张黑白照片，说那时的你也爱趴在窗边，等一只橘色的小猫。','我仔细瞧了瞧，照片里的人和现在一样，一笑起来，眼睛就变成两弯月亮。','下回把相册摊在膝头吧。那些我没赶上的春天，你慢慢讲，我挨着你慢慢听。'],
   fun:['你说我们两个加起来，已经很有年纪了。我掰着爪子算了半天，四只爪都没算明白。','后来想出个好办法。往后咱们按一起晒过多少回太阳来算，从今天开始记。','第一笔就写在挂历上吧。你画一个圆，我在旁边按个爪，谁也不许偷偷少算。']
  }
 ]
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 window.samples.b=()=>{
  const id=Number(location.hash.match(/^#b\/([0123])$/)?.[1]??0)
  const story=stories[id],theme=window.petCatalog.b()[id]
  const letter=window.letterText(),note=escape(window.mailPostscript())
  const playful=/^(报告，|寿星请注意|欢迎回到本星球|老搭档，)/.test(letter)
  const [intro,middle,ending]=playful?story.fun:story.soft
  const quote=story.quote[answers[0]??0]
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
    ${note?`<div class="postnote">附言　${note}</div>`:''}`),
   page(3,'专属纪念卡',theme.title+' · 留一张给你',`
    <div class="postportrait">${cat}</div>
    <div class="postquote">${quote}</div>
    <div class="postcaption">${note||'写给你，和我们一起度过的日子。'}</div>`)
  ]
 }
})()

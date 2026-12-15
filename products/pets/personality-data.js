// 猫狗十六型 · 原创试测稿 0.1。编辑表的 1、0 始终对应原选项，与展示位置无关。
;(() => {
 const questions={
  cat:[
   {"id": "C01", "axis": 0, "text": "你在沙发上坐稳了，它过来休息时常选哪儿？", "one": "挨着你的腿", "zero": "隔一个坐垫"},
   {"id": "C02", "axis": 0, "text": "你在桌前忙了好一会儿，它也在房间里，通常在哪儿？", "one": "椅边或膝头", "zero": "旁边的架子或窗台"},
   {"id": "C03", "axis": 0, "text": "午睡醒来，发现你也在床上，它还想再躺会儿。", "one": "往你身边挪", "zero": "在自己的那块地方摊开"},
   {"id": "C04", "axis": 0, "text": "你和它一起晒太阳，两边都有暖和的位置。", "one": "靠着你晒", "zero": "自己占一片光"},
   {"id": "C05", "axis": 0, "text": "你在地毯上看书，它也来趴着。", "one": "挨着你的胳膊", "zero": "在看得见你的地方趴下"},
   {"id": "C06", "axis": 1, "text": "地上多了个打开的干净纸箱，它注意到了。", "one": "凑到箱口闻一圈", "zero": "隔一段距离端详"},
   {"id": "C07", "axis": 1, "text": "椅子换了个位置，它第一次经过。", "one": "走近检查椅脚", "zero": "先在原来的路线上看看"},
   {"id": "C08", "axis": 1, "text": "你带回来一只陌生的帆布包，放在地上。", "one": "上前闻包角", "zero": "先盯着包看一会儿"},
   {"id": "C09", "axis": 1, "text": "地上铺了块新垫子，它看见了。", "one": "过去踩踩或闻闻", "zero": "停在边上观察"},
   {"id": "C10", "axis": 1, "text": "熟悉的房间里多了一条猫隧道。", "one": "先去探探入口", "zero": "先在远处看两个洞口"},
   {"id": "C11", "axis": 2, "text": "玩逗猫棒时，哪种场面持续得更久？", "one": "满屋追着跑", "zero": "守在一个点伸爪截击"},
   {"id": "C12", "axis": 2, "text": "它自己玩小球的时候呢？", "one": "边拨边追过半个房间", "zero": "趴着在两爪间拨弄"},
   {"id": "C13", "axis": 2, "text": "它清醒又放松的那段时间，常见哪一幕？", "one": "在几处高低平台间来回跑", "zero": "趴在一处看窗外动静"},
   {"id": "C14", "axis": 2, "text": "玩捉迷藏时，玩具从靠垫另一头露出来了。", "one": "绕过去扑", "zero": "守在这头等它再出现"},
   {"id": "C15", "axis": 2, "text": "它在纸箱边玩得起劲时，通常怎么动？", "one": "跳进跳出好几趟", "zero": "窝在里面扒拉箱沿"},
   {"id": "C16", "axis": 3, "text": "你还没拿出逗猫棒，一局游戏一般怎么开始？", "one": "它先去玩具旁招呼你", "zero": "你先拿起来，它才加入"},
   {"id": "C17", "axis": 3, "text": "你俩都醒了，早上的第一次互动通常是谁开的头？", "one": "它先来蹭或叫你", "zero": "你先打招呼，它才回应"},
   {"id": "C18", "axis": 3, "text": "一轮摸摸结束，你把手收回来，下一轮呢？", "one": "它先拿脑袋顶你的手", "zero": "你再伸手，它才靠过来"},
   {"id": "C19", "axis": 3, "text": "你坐着看手机，平时你俩怎么开始互动？", "one": "它先挡住屏幕或碰你", "zero": "你放下手机叫它，它才来"},
   {"id": "C20", "axis": 3, "text": "你回家放好东西，第一声招呼通常来自谁？", "one": "它先走来迎你或叫一声", "zero": "你先叫名字，它才回应"}
  ],
  dog:[
   {"id": "D01", "axis": 0, "text": "晚上一起看电视，它最常趴在哪儿？", "one": "贴着你的脚或腿", "zero": "同屋自己的垫子上"},
   {"id": "D02", "axis": 0, "text": "你在书桌前坐了好一阵，它也进来休息。", "one": "把下巴搁在你脚边", "zero": "挑个能看到你的位置"},
   {"id": "D03", "axis": 0, "text": "散步回来，等它平静下来，你也坐下了。", "one": "靠着你歇脚", "zero": "自己摊在另一边"},
   {"id": "D04", "axis": 0, "text": "你在野餐垫上坐着，它也准备躺下。", "one": "身子挨着你", "zero": "在垫子另一角"},
   {"id": "D05", "axis": 0, "text": "睡前它能自由选位置时，通常离你多远？", "one": "在你伸手就能够着的地方", "zero": "在房间另一头"},
   {"id": "D06", "axis": 1, "text": "散步路边多了个静止的花盆，它已经看见了。", "one": "走近闻闻", "zero": "先隔着几步看看"},
   {"id": "D07", "axis": 1, "text": "客厅里多了一只空行李箱。", "one": "凑近检查轮子", "zero": "在旁边观察一阵"},
   {"id": "D08", "axis": 1, "text": "熟悉的草地上多了一件没见过的玩具。", "one": "过去闻一闻", "zero": "先在原地看一会儿"},
   {"id": "D09", "axis": 1, "text": "它第一次看见新狗窝，通常怎么做？", "one": "凑到窝边检查", "zero": "先从远处打量"},
   {"id": "D10", "axis": 1, "text": "常走的小路旁新摆了张长椅，它注意到了。", "one": "先去闻椅脚", "zero": "先停下来看看"},
   {"id": "D11", "axis": 2, "text": "在熟悉又能自由活动的围栏场地，它常怎么消遣？", "one": "跑上几圈", "zero": "慢慢闻完一小片草"},
   {"id": "D12", "axis": 2, "text": "它自己玩球时，最常见的动作是？", "one": "推远再追上去", "zero": "趴着用爪子按住玩"},
   {"id": "D13", "axis": 2, "text": "一场它喜欢的游戏里，哪种玩法能留住它？", "one": "来回追着玩具跑", "zero": "原地找出藏好的玩具"},
   {"id": "D14", "axis": 2, "text": "傍晚在家，它醒着又有空时常做什么？", "one": "叼着玩具到处跑", "zero": "趴着慢慢啃玩具"},
   {"id": "D15", "axis": 2, "text": "散步途中有一段可以按它的节奏走。", "one": "迈开步子连续走一段", "zero": "走两步就停下来细闻"},
   {"id": "D16", "axis": 3, "text": "家里第一局玩具游戏是怎么开始的？", "one": "它先把玩具送到你面前", "zero": "你拿起玩具，它才加入"},
   {"id": "D17", "axis": 3, "text": "你们早上都醒了，谁先打招呼？", "one": "它先来碰你或看着你摇尾巴", "zero": "你叫它，它才回应"},
   {"id": "D18", "axis": 3, "text": "你暂停挠下巴，下一轮互动通常怎么开始？", "one": "它主动把头送到手边", "zero": "你再次伸手，它才凑近"},
   {"id": "D19", "axis": 3, "text": "你忙完坐下，谁先提出一起玩？", "one": "它先向你做出邀玩的动作", "zero": "你招招手，它才进入状态"},
   {"id": "D20", "axis": 3, "text": "你回到家，彼此都看见了，谁先有动作？", "one": "它先迎过来", "zero": "你先叫它，它才走过来"}
  ]
 }
 const details={
  cat:[
   {"text": "找不到它时，你第一个会看哪里？", "options": ["窗帘后", "床尾", "纸箱里", "书桌下"]},
   {"text": "它最舍不得让你收起什么？", "options": ["旧纸箱", "小鱼抱枕", "绒球", "旧毛毯"]},
   {"text": "你闭眼都能想象出它的哪个动作？", "options": ["两爪踩奶", "揣手趴", "歪头探看", "四脚朝天"]},
   {"text": "哪个小细节让你一眼认出它？", "options": ["白袜子", "鼻尖小点", "尾巴有圈", "下巴一撮白"]}
  ],
  dog:[
   {"text": "它在家的固定据点在哪里？", "options": ["玄关", "沙发角", "阳台", "书桌下"]},
   {"text": "它最爱把哪样东西带在身边？", "options": ["网球", "缺耳朵的布偶", "旧拖鞋", "小毯子"]},
   {"text": "你最熟悉它的哪个动作？", "options": ["歪头听", "前腿趴低邀玩", "下巴搁地", "趴成一张饼"]},
   {"text": "哪个小细节让你一眼认出它？", "options": ["一只耳朵折着", "胸前白毛", "眉毛两点", "尾尖白"]}
  ]
 }
 const roles=[
   {"name": "贴身探险队长", "line": "新地图我先跑，你得跟上。", "code": "1111", "theme": "space", "place": "月背", "role": "月背领航员", "scene": "把发亮的爪印连成航线，跑几步就回头等你"},
   {"name": "随行小旋风", "line": "你一招手，我就陪你跑遍新领地。", "code": "1110", "theme": "spell", "place": "风塔", "role": "见习驭风师", "scene": "听到熟悉的呼唤，贴着你的衣角跃上风道"},
   {"name": "怀里来的鉴定师", "line": "新东西我闻过了，回来找你盖个章。", "code": "1101", "theme": "clue", "place": "面包店", "role": "气味调查员", "scene": "靠在你的袖边，伸爪指认一片发光的面包屑"},
   {"name": "膝边见习侦探", "line": "你叫我去看看，我闻完还坐你旁边。", "code": "1100", "theme": "canal", "place": "乌篷船", "role": "水巷乘客", "scene": "听你招呼才从膝旁探出头，看河灯漂过船舷"},
   {"name": "客厅陪练员", "line": "外面先等等，咱俩在老地方再跑一圈。", "code": "1011", "theme": "garageband", "place": "屋顶舞台", "role": "巡演队长", "scene": "沿熟悉的屋脊绕回你身边，用脚步打出开场拍"},
   {"name": "熟路小跟班", "line": "只要你开跑，老路线我能陪十趟。", "code": "1010", "theme": "railtrip", "place": "始发站", "role": "随行向导", "scene": "等你抬手示意，沿着站台白线陪你小跑"},
   {"name": "靠枕征用官", "line": "新靠垫先放放，你的胳膊我预订了。", "code": "1001", "theme": "clockwork", "place": "工坊", "role": "机械造梦师", "scene": "用脑袋把你的手顶回软垫，发条小星星又转了起来"},
   {"name": "袖口暖手宝", "line": "等你把手伸过来，我就靠过去。", "code": "1000", "theme": "court", "place": "长明殿", "role": "守灯侍从", "scene": "听你唤它才贴近袖口，灯影安静地落在爪尖"},
   {"name": "远征发起人", "line": "快来看我发现了什么！看完我还要去下一站。", "code": "0111", "theme": "wilds", "place": "归墟湾", "role": "潮间拾星者", "scene": "沿着潮线追逐碎星，在远处回头招呼你"},
   {"name": "自由巡游员", "line": "你发个出发信号，我自己选路线。", "code": "0110", "theme": "wuxia", "place": "听雨客栈", "role": "檐上飞客", "scene": "听到你从窗内呼唤，才踩着雨点跃过屋檐"},
   {"name": "开箱监理", "line": "箱子我查过了，过来听我汇报。", "code": "0101", "theme": "clue", "place": "剧场", "role": "后台探员", "scene": "独自拨开陌生幕布，隔着舞台向你示意新发现"},
   {"name": "角落收藏家", "line": "你带我认识新地方，我自己挑个角落慢慢看。", "code": "0100", "theme": "spell", "place": "书阁", "role": "咒语保管员", "scene": "你翻开书后，它才从另一张椅子上探头研究浮起的符号"},
   {"name": "定点发车员", "line": "先来老地方找我，今天的追逐赛该开始了。", "code": "0011", "theme": "clockwork", "place": "车站", "role": "蒸汽车长", "scene": "在惯常发车的位置催你上车，自己先沿月台冲出去"},
   {"name": "客厅替补飞毛腿", "line": "平时各坐各的，你一喊我就上场。", "code": "0010", "theme": "campus", "place": "操场", "role": "候补队员", "scene": "听到熟悉的口令，从场边一跃冲进跑道"},
   {"name": "隔座点名官", "line": "我会主动叫你。坐我对面就好。", "code": "0001", "theme": "bakery", "place": "橱窗", "role": "当班店长", "scene": "隔着熟悉的玻璃柜台，主动拍铃提醒你来取餐"},
   {"name": "窗边老住客", "line": "你叫我，我会抬头。这个位置我就不让了。", "code": "0000", "theme": "canal", "place": "临河书铺", "role": "旧书看守", "scene": "听到你喊名字，只在老窗台上抬了一下头"}
 ]

 function direction({one,zero}){
  if(one+zero<2||one===zero)return '*'
  return one>zero?'1':'0'
 }
 function score(species,answers=[]){
  const pool=questions[species]
  if(!Array.isArray(pool))throw new RangeError('请选择猫或狗')
  const axes=Array.from({length:4},()=>({one:0,zero:0}))
  const used=new Set(), votes=[]
  for(const answer of answers){
   const question=pool.find(q=>q.id===answer.id)
   if(!question||used.has(answer.id)||![0,1,'same','skip'].includes(answer.value))continue
   used.add(question.id)
   if(answer.value==='skip'||answer.value==='same')continue
   const side=answer.value===1?'one':'zero'
   axes[question.axis][side]++
   votes.push({question,option:question[side],star:answer.star===true})
  }
  const code=axes.map(direction).join('')
  const compatible=roles.filter(r=>axes.every((_,axis)=>code[axis]==='*'||r.code[axis]===code[axis]))
  // 先取每轴前三题，按同一轮的 0、1、2、3 轴轮转。备用题只给尚无多数的轴。
  let next=null
  for(let round=0;round<3&&!next;round++){
   for(let axis=0;axis<4;axis++){
    const q=pool[5*axis+round]
    if(!used.has(q.id)){next=q;break}
   }
  }
  if(!next)next=pool.find((q,i)=>i%5>=3&&code[q.axis]==='*'&&!used.has(q.id))||null
  const evidence=[], quoted=new Set()
  for(const {question:q,option} of votes.sort((a,b)=>Number(b.star)-Number(a.star))){
   if(quoted.has(q.axis))continue
   evidence.push(q.text+' → '+option)
   quoted.add(q.axis)
   if(evidence.length===2)break
  }
  return {next,code,compatible,evidence,axes}
 }
 window.petQuiz={questions,details,roles,score}
})()

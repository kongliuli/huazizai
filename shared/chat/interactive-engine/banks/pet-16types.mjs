// 宠物十六型（猫狗分离 18 题七档 + 6 维 + 完整 16 猫 + 16 狗角色与平行世界故事）
// 无损迁移自 parallel-world-19798ed (tales.js / dogs.js / traits.js) 与 personality-data.js
// License: Original (Project Asset)

const TRAIT_DEFS = [
  {
    id: 'distance', name: '陪伴距离', role: 'primary', leftLabel: '自在独处', rightLabel: '贴身陪伴', leftCode: '0', rightCode: '1',
    tips: {
      left: '在你常坐的地方附近给它留个窝，让它看得见你，也能自己待着。',
      right: '看书时给它留个身边的位置。它靠过来就陪一会儿，起身时让它自由离开。',
      balanced: '沙发边和窗边各留一个舒服的位置，让它自己选今天想离你多近。',
      near: '沙发边和窗边各留一个舒服的位置，让它自己选今天想离你多近。',
      insufficient: '下次坐下休息，看看它会挨着你，还是找个能看见你的角落。'
    }
  },
  {
    id: 'explore', name: '探索方式', role: 'primary', leftLabel: '先看一看', rightLabel: '主动探索', leftCode: '0', rightCode: '1',
    tips: {
      left: '新玩具先放在它看得见的地方，等它自己靠近，别直接送到鼻子前。',
      right: '把新玩具藏一半在纸盒里，陪它玩一轮寻宝。',
      balanced: '先把新玩具放在地上。它靠近时再轻轻挪动，看看它愿不愿意追。',
      near: '先把新玩具放在地上。它靠近时再轻轻挪动，看看它愿不愿意追。',
      insufficient: '下次家里添了新东西，给它一点时间，看看它会先观察还是先靠近。'
    }
  },
  {
    id: 'pace', name: '活动节奏', role: 'primary', leftLabel: '悠闲安静', rightLabel: '活力十足', leftCode: '0', rightCode: '1',
    tips: {
      left: '试试坐在它身边慢慢滚球。它停下来时，就一起歇一会儿。',
      right: '把追球游戏分成几小轮，每轮结束都留点时间让它喘口气。',
      balanced: '先玩一轮追球，再停下来等它。它主动回来找你，就再玩一轮。',
      near: '先玩一轮追球，再停下来等它。它主动回来找你，就再玩一轮。',
      insufficient: '下次陪它玩，留意它玩了多久开始主动停下休息。'
    }
  },
  {
    id: 'interact', name: '互动习惯', role: 'primary', leftLabel: '等你邀请', rightLabel: '主动邀约', leftCode: '0', rightCode: '1',
    tips: {
      left: '每天挑个空闲时刻叫叫它，拿出玩具，等它决定要不要加入。',
      right: '它来找你时先回应一下。忙完手里的事，记得主动回去陪它玩。',
      balanced: '有时你先拿玩具，有时等它来找你，轮流当游戏的发起人。',
      near: '有时你先拿玩具，有时等它来找你，轮流当游戏的发起人。',
      insufficient: '这几天留意一下，每次游戏是谁先发出邀请的。'
    }
  },
  {
    id: 'change', name: '面对变化', role: 'advisory', leftLabel: '偏爱熟悉', rightLabel: '随遇而安', leftCode: '0', rightCode: '1',
    tips: {
      left: '换新窝时先把旧窝留在旁边，等它自己愿意过去再收起来。',
      right: '偶尔换个地方藏玩具，给它一点新鲜感，同时留着熟悉的休息角。',
      balanced: '试新玩法时用它熟悉的玩具，一次只换一样东西。',
      near: '试新玩法时用它熟悉的玩具，一次只换一样东西。',
      insufficient: '下次挪动坐垫后，看看它会跟着坐垫走，还是回到老地方。'
    }
  },
  {
    id: 'express', name: '表达方式', role: 'advisory', leftLabel: '无声示意', rightLabel: '出声交流', leftCode: '0', rightCode: '1',
    tips: {
      left: '它反复看你又看向别处时，顺着它的视线看看它想让你注意什么。',
      right: '它叫你时轻声回应一下，再看看它往哪儿走，别急着拿零食。',
      balanced: '它看你或叫你时，先停几秒，看看它接下来会把你带到哪里。',
      near: '它看你或叫你时，先停几秒，看看它接下来会把你带到哪里。',
      insufficient: '下次它想让你开门时，留意它先看你、碰你，还是叫你。'
    }
  }
];

const RAW_ITEMS = [
  ['distance', 1, '你坐在沙发上休息时，它喜欢挨着你趴下。', '你坐下休息时，它喜欢贴着你的腿趴下。'],
  ['explore', 1, '地上多了个打开的纸箱，它很快就会探头进去闻闻。', '你带回一个陌生的包，它很快就会凑上来闻一圈。'],
  ['pace', -1, '即使玩具就在旁边，它也常常更愿意趴着看窗外。', '散步回来后，比起继续玩球，它更愿意趴在门边晒太阳。'],
  ['interact', 1, '你忙自己的事时，它会主动过来蹭你，想让你陪它玩。', '你忙自己的事时，它会叼着玩具过来，邀请你一起玩。'],
  ['change', 1, '把它常睡的垫子挪个位置，它照样很快就能睡着。', '带着熟悉的毯子去新地方，它很快就能趴下休息。'],
  ['express', -1, '快到饭点时，它常常安静地守在饭碗旁，用眼神提醒你。', '想出门时，它常静静地坐在门口，来回看你和牵引绳。'],
  ['distance', -1, '即使你身边还有空位，它也常选一个能看见你的地方自己睡。', '即使你身边还有空位，它也常自己躺到几步外的地板上。'],
  ['explore', -1, '家里添了件新家具，它通常会先隔一段距离观察。', '散步时遇到路边新摆的东西，它会先停下来远远看一会儿。'],
  ['pace', 1, '玩起来时，它喜欢满屋追着小球或逗猫棒跑。', '玩起来时，它喜欢来回跑着追球，跑上好几趟也不嫌累。'],
  ['interact', -1, '大多数时候，要等你先拿起玩具，它才会加入游戏。', '通常要等你先拿起球，它才会凑过来和你玩。'],
  ['change', -1, '家里的摆设一变，它往往要过好一阵才恢复平时的状态。', '换一条散步路线，它要走上好一会儿才放松下来。'],
  ['express', 1, '隔着一扇关上的门，它想找你时会先叫几声。', '隔着门听到你回家的脚步，它会先叫几声。'],
  ['distance', 1, '你在桌前坐久了，它会靠到你手边，或跳到你腿上。', '你在桌前坐久了，它会把下巴搁在你脚上或膝盖上。'],
  ['explore', 1, '第一次见到新玩具，它就愿意伸爪碰一碰。', '第一次见到新玩具，它就愿意上前用鼻子碰一碰。'],
  ['pace', 1, '每天总有那么一阵，它会突然兴奋地在家里跑上几圈。', '到了平时散步的时间，它会兴奋地在门口来回跑动。'],
  ['interact', 1, '你停下抚摸时，它会把脑袋顶过来，让你再摸一会儿。', '你停下挠耳朵时，它会拱拱你的手，邀请你继续。'],
  ['change', 1, '偶尔换个时间陪它玩，它也能很快玩得投入。', '临时换到另一片草地，它也能很快玩得开心。'],
  ['express', 1, '你叫它的小名，它常常会喵一声回应你。', '你和它说话时，它常用哼哼声或短短的叫声回应你。']
];

const CAT_OUTCOMES = [
  { code: '0000', title: '星夜守望者', nickname: '窗边老住客', place: '星际灯塔', theme: 'space', tagline: '你慢慢飞，我留着灯。', observe: '你喊它的小名，它只抬一下眼。过了一会儿你换了房间，才发现它也换了个能看见你的地方。', story: '银河尽头，最后一座灯塔每晚只为一颗星转动。昨夜那颗星晚归了两小时，塔里的小家伙也晚睡了两小时。', prop: '弧形塔窗外，一束暖金灯光照向一颗归航的蓝星' },
  { code: '0001', title: '当班店长', nickname: '隔座点名官', place: '橱窗', theme: 'bakery', tagline: '趁热，今天是橘子味的。', observe: '它隔着半间屋子叫你，等你看过去，又心满意足地坐下了。', story: '橱窗里的铜铃每天只响一次。你下班经过时，柜台上就多了一袋还热着的晚霞。', prop: '纸袋口溢出橘色晚霞' },
  { code: '0010', title: '候补队员', nickname: '客厅替补飞毛腿', place: '操场', theme: 'campus', tagline: '你喊一声，我就上场。', observe: '你们平常各占沙发一头。可只要你拍拍腿，它就从垫子上弹了起来。', story: '它在场边坐了整整一个秋天。直到你喊它的名字，满操场的梧桐叶才跟着起跑。', prop: '金色落叶在跑道上旋成一圈' },
  { code: '0011', title: '蒸汽车长', nickname: '定点发车员', place: '车站', theme: 'clockwork', tagline: '下一站，沙发谷！', observe: '每次玩追逐，它总先跑到那个老地方，扭头等你来追。', story: '这趟小火车绕客厅一周，途经茶几山和沙发谷。车长发明了唯一的时刻表，等你笑了就开车。', prop: '远山形似柔软的沙发靠背' },
  { code: '0100', title: '咒语保管员', nickname: '角落收藏家', place: '书阁', theme: 'spell', tagline: '还记得我们梦到哪儿了吗？', observe: '新东西摆出来，它先找个好角度坐下。等你打开，才把脑袋探过去。', story: '书阁里有一本打不开的书。你打了个哈欠，它才肯翻开第一页，放出昨晚没做完的梦。', prop: '书页上升起一艘半透明的小帆船' },
  { code: '0101', title: '后台探员', nickname: '开箱监理', place: '剧场', theme: 'clue', tagline: '嘘，给你先看一眼。', observe: '纸箱还没拆完，它已经绕到背面。你要是没注意，它还会特意叫你。', story: '今晚开演前，它从幕布后发现了一场藏好的春天。于是提前掀起一角，只够你一个人偷看。', prop: '幕缝透出一枝初开的桃花' },
  { code: '0110', title: '檐上飞客', nickname: '自由巡游员', place: '听雨客栈', theme: 'wuxia', tagline: '再叫一声，我就知道往哪走了。', observe: '门一开，它就想去看看拐角。听见你喊，它才放心地迈出下一步。', story: '客栈的屋檐通往四面八方。每听见你叫它一声，雨里便多出一条可以落脚的小路。', prop: '悬空雨滴排成一条银色小径' },
  { code: '0111', title: '潮间拾星者', nickname: '远征发起人', place: '归墟湾', theme: 'wilds', tagline: '这一颗，像你。', observe: '它跑得远，发现好玩的又一定要回头，看看你有没有跟上。', story: '退潮后，整片海滩都是掉下来的星星。它挑了半夜，终于找到一颗和你笑起来时一样亮的。', prop: '一颗海蓝星星投下心形倒影' },
  { code: '1000', title: '守灯侍从', nickname: '袖口暖手宝', place: '长明殿', theme: 'court', tagline: '睡吧，灯归我管。', observe: '它在你手边安静地等。你一伸手，它就把暖烘烘的下巴搁上来。', story: '长明殿里有千盏灯，它只管最小的一盏。每次你半夜醒来，那点光刚好照到床边的拖鞋。', prop: '一盏小宫灯投下温暖的琥珀光' },
  { code: '1001', title: '机械造梦师', nickname: '靠枕征用官', place: '工坊', theme: 'clockwork', tagline: '原来开关在你手心。', observe: '你刚把手挪开一点，它就用脑袋把你的手顶回原位。', story: '工坊里那台造梦机又停了。它试遍所有旋钮，最后把你的手放回枕边，满屋星星又转了起来。', prop: '黄铜齿轮间亮起一串星灯' },
  { code: '1010', title: '随行向导', nickname: '熟路小跟班', place: '始发站', theme: 'railtrip', tagline: '老路线，今天也一起走。', observe: '同一条路走了好多遍，只要你一起身，它还是高兴得像第一次出发。', story: '始发站只有一条白线，从家门口一直画到很远的雾里。它每天陪你走一遍，把雾踩成云。', prop: '站台白线尽头浮着棉花云' },
  { code: '1011', title: '巡演队长', nickname: '客厅陪练员', place: '屋顶舞台', theme: 'garageband', tagline: '一、二、三，轮到你啦！', observe: '它绕着你跑了一圈又一圈。你停下来，它还会凑过来催下一轮。', story: '屋顶巡演从你家这片瓦开始。它踩了三下鼓点，停下来等你拍手，第四拍一直留给你。', prop: '三圈金色音波沿屋瓦扩散' },
  { code: '1100', title: '水巷乘客', nickname: '膝边见习侦探', place: '乌篷船', theme: 'canal', tagline: '那盏小荷花，留给你。', observe: '你拆开一个新包裹，它靠着你探头闻闻，闻完又往你身边挤了挤。', story: '乌篷船经过第一座桥时，它躲在你身边数河灯。到了第七座桥，它已经替你挑好了许愿的那盏。', prop: '一盏荷花灯靠在船舷边' },
  { code: '1101', title: '气味调查员', nickname: '怀里来的鉴定师', place: '面包店', theme: 'clue', tagline: '找到了，今天的第一缕阳光。', observe: '它每次闻到新味道，都要凑到你身边，好像等你确认它的发现。', story: '面包店丢了一小块清晨。它沿着发光的碎屑一路闻，发现太阳正躲在你最爱的牛角包里。', prop: '牛角包的酥皮缝隙透出晨光' },
  { code: '1110', title: '见习驭风师', nickname: '随行小旋风', place: '风塔', theme: 'spell', tagline: '风到了，就等你啦。', observe: '它紧挨着你，脚下却早就等不及了。只差你说一声走。', story: '风塔顶上，第一阵风来得很早。它把风按在爪下，等你醒了，才一起跳进金色的早晨。', prop: '金色气流卷起一片小羽毛' },
  { code: '1111', title: '月背领航员', nickname: '贴身探险队长', place: '月背', theme: 'space', tagline: '我走慢点，你跟着光。', observe: '它抢先跑到前面，才跑几步，又回头确认你还在身后。', story: '月背没有路标。它每走几步就回头一次，爪印一枚接一枚地亮起来，替你铺好了一条回家的银河。', prop: '蓝白爪印尽头亮着一扇小窗' }
];

const DOG_OUTCOMES = [
  { code: '0000', title: '河畔守书犬', nickname: '窗边小哨兵', place: '临河书铺', theme: 'canal', tagline: '我记得你的脚步声。', observe: '你读书时，它把下巴搁在前腿上。门外脚步再多，它也只为你抬头。', story: '河边书铺的门铃坏了很多年。只要那条尾巴轻轻敲响地板，店主就知道，最惦记的客人回来了。', prop: '旧书里夹着一枚爪印书签' },
  { code: '0001', title: '晨光面包师', nickname: '饭点提醒员', place: '橱窗', theme: 'bakery', tagline: '这一只，给你留的。', observe: '饭碗响了一声，它便从厨房门口探出头，等你看见它。', story: '天刚亮，它就替面包店按响小铜铃。别人买走了所有的面包，最香的那一只却藏在你的纸袋里。', prop: '柜台上有一只爪印小餐包' },
  { code: '0010', title: '草坪守门员', nickname: '草地替补', place: '操场', theme: 'campus', tagline: '再踢一脚就回家。', observe: '球滚到脚边，它先看看你。等你一声招呼，它才冲出去。', story: '操场上最后一场球赛踢到了黄昏。它把滚远的太阳拦下来，等你一起收工。', prop: '布球映出落日的颜色' },
  { code: '0011', title: '汽笛报时员', nickname: '散步领队', place: '车站', theme: 'clockwork', tagline: '走吧，路灯都亮了。', observe: '一到散步时间，它就跑到门口，回头看你的鞋穿好没有。', story: '每天傍晚，小车站都会响起两声短笛。第一声催你穿鞋，第二声把整条街的路灯叫醒。', prop: '月台边的路灯依次亮起' },
  { code: '0100', title: '森林译梦犬', nickname: '闻香学徒', place: '书阁', theme: 'spell', tagline: '这一页，有家的味道。', observe: '新包裹到了，它先安静地闻一圈，再找个地方慢慢琢磨。', story: '书阁里有一本用气味写成的游记。它读到草地那一页，悄悄把你们散步的小路也添了进去。', prop: '书页间冒出一小片青草' },
  { code: '0101', title: '道具寻踪犬', nickname: '寻宝小能手', place: '剧场', theme: 'clue', tagline: '看，我把月亮找回来了。', observe: '它从沙发底下找出失踪的玩具，衔到门口，等你表扬。', story: '开演前，剧团弄丢了月亮。它循着银粉一路闻过去，在幕布后找到了那张会发光的面具。', prop: '银色面具泛着月光' },
  { code: '0110', title: '雨巷信使', nickname: '小路探险家', place: '听雨客栈', theme: 'wuxia', tagline: '有一封秋天的信给你。', observe: '你一说出门，它就挑了条没走过的小路，一边闻一边跑。', story: '客栈收到一封被雨打湿的信，地址只剩一缕桂花香。它踩着水花跑过三条巷子，正好停在你门前。', prop: '一封缀着桂花的信' },
  { code: '0111', title: '浪花巡逻员', nickname: '海边撒欢王', place: '归墟湾', theme: 'wilds', tagline: '怕黑就叫我。', observe: '它跑到水边，又甩着耳朵跑回来，非要你也看看。', story: '每天退潮时，它都要把海岸线跑上一遍。今天它在浪花里捡到一颗星，决定带回去给你当夜灯。', prop: '潮水边一枚星形贝壳' },
  { code: '1000', title: '长明殿护卫', nickname: '脚边暖炉', place: '长明殿', theme: 'court', tagline: '我在这儿，你安心睡。', observe: '你坐下以后，它就往你的脚边一靠，慢慢闭上眼睛。', story: '长明殿的大门一整夜都有人值守。轮到它的那一班，它把最软的毯子拖到你脚下。', prop: '宫灯旁铺着一条软毯' },
  { code: '1001', title: '美梦修理犬', nickname: '掌心按摩师', place: '工坊', theme: 'clockwork', tagline: '今天的梦，修好啦。', observe: '你的手刚停下来，它就把鼻尖塞进掌心，再轻轻顶一下。', story: '工坊收到一只停摆的梦。它用湿鼻尖碰了碰开关，梦里那片可以尽情奔跑的草地又回来了。', prop: '小齿轮映着绿色草地' },
  { code: '1010', title: '晨班陪跑员', nickname: '并肩慢跑员', place: '始发站', theme: 'railtrip', tagline: '照你的速度来。', observe: '你一迈步，它也跟着调整脚步，始终和你隔着半步。', story: '清晨第一班列车开得格外慢。它要陪你跑过整座站台，才肯让雾里的汽笛响起来。', prop: '站台上两串并排的脚印' },
  { code: '1011', title: '屋顶鼓手', nickname: '绕圈发起人', place: '屋顶舞台', theme: 'garageband', tagline: '准备好跟我一起摇摆了吗？', observe: '它兴奋时爱围着你转，一圈结束，又拿鼻尖碰你的手。', story: '屋顶音乐会上，它的爪子敲小鼓，尾巴打拍子。全城都在等你拍一下手，好让演出开始。', prop: '串灯随鼓点闪烁' },
  { code: '1100', title: '水巷听风犬', nickname: '膝边观察员', place: '乌篷船', theme: 'canal', tagline: '靠近点，听见了吗？', observe: '遇到新鲜事，它爱把下巴搭在你膝头，和你朝同一个方向看。', story: '小船穿过拱桥，它的耳朵先听见了远方的风。风里藏着你小时候最爱听的歌。', prop: '河灯间浮着细小音符' },
  { code: '1101', title: '香气寻路犬', nickname: '零食侦探', place: '面包店', theme: 'clue', tagline: '我闻到早饭啦！', observe: '你藏好零食，它总能循着味道找到，还要回来碰一下你的手。', story: '今天的面包店被晨雾包围了。它沿着黄油的香气找到门口，又折回来接你吃早餐。', prop: '金色香气穿过薄雾' },
  { code: '1110', title: '云梯领跑犬', nickname: '迎风小跟班', place: '风塔', theme: 'spell', tagline: '一起去云上打个滚吧。', observe: '你说一声走，它的耳朵就跟着脚步飞了起来。', story: '风塔有一架通往天空的楼梯。它跑上第一级，又停住等你，因为最上面那朵云刚好够两个躺。', prop: '云梯尽头一朵软云' },
  { code: '1111', title: '月球搜寻犬', nickname: '回头等你的领队', place: '月背', theme: 'space', tagline: '跟紧我，我们回家。', observe: '它总爱跑在前头，每隔几步就停下来，看看你有没有跟上。', story: '月球上没有路牌，它却记得你走过的每一步。今晚它沿着银色爪印，带你找到回家的飞船。', prop: '远处一艘亮灯的小飞船' }
];

export function createPet16Schema(species = 'cat', options = {}) {
  const isDog = species === 'dog';
  const mode = options?.mode === 'quick' ? 'quick' : 'deep';
  const allItems = RAW_ITEMS.map(([axis, sign, catText, dogText], i) => ({
    id: `${isDog ? 'dog' : 'cat'}${i}`,
    axis,
    prompt: isDog ? dogText : catText,
    weights: { [axis]: sign }
  }));

  // 快测模式：从 4 个核心主维度各选 2 题（共 8 题），30 秒出本命十六型身份
  const selectedItems =
    mode === 'quick'
      ? allItems.filter((it) => ['distance', 'explore', 'pace', 'interact'].includes(it.axis)).slice(0, 8)
      : allItems;

  return {
    id: `pet-16types-${isDog ? 'dog' : 'cat'}${mode === 'quick' ? '-quick' : ''}`,
    version: '2.1',
    title: isDog ? '毛孩子十六型（狗狗版）' : '毛孩子十六型（猫咪版）',
    license: 'Original (Project Asset)',
    scorer: 'bipolar_code',
    scale: {
      min: -3,
      max: 3,
      labels: ['很不像它', '不像它', '不太像它', '一半一半', '有点像它', '像它', '很像它']
    },
    minValidPerAxis: 2,
    fallback: isDog
      ? { distance: 'right', explore: 'right', pace: 'left', interact: 'left' }
      : { distance: 'left', explore: 'left', pace: 'left', interact: 'left' },
    axes: TRAIT_DEFS,
    items: selectedItems.map(({ id, prompt, weights }) => ({ id, prompt, weights })),
    outcomes: isDog ? DOG_OUTCOMES : CAT_OUTCOMES
  };
}

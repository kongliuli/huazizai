// 产品 2「它是不是爱你」专用双模式宠物依恋四象限题库（6 题极速版 + 12 题深度版，猫狗分叉）
// License: Original (Commercial-Friendly)

const RAW_LOVE_ITEMS = [
  // 前 6 题：极速版核心日常瞬间（覆盖亲密主动 closeness 与 情绪依赖 attachment 各 3 题）
  {
    id: 'love1', tier: 'quick', weights: { closeness: 1 },
    cat: '你推开家门那一刻，它会守在玄关或立刻走过来蹭你的裤脚。',
    dog: '你推开家门那一刻，它会立刻迎到玄关绕着你转或叼来小物件。',
    signalTitle: '玄关迎接礼',
    signalDecode: '对它来说，你开门的声音是一天里最值得期待的钟声。'
  },
  {
    id: 'love2', tier: 'quick', weights: { attachment: 1 },
    cat: '你在家里换个房间做事，过一会儿总能发现它也默默跟了过来。',
    dog: '你在家里走动时，它常常像小影子一样跟着你换房间。',
    signalTitle: '跨房间追踪',
    signalDecode: '不一定非要你抱，但把你留在视线里，它才觉得整个家安稳了。'
  },
  {
    id: 'love3', tier: 'quick', weights: { closeness: 1 },
    cat: '它愿意在你面前露出柔软的小肚皮，或者放心地把背对着你睡。',
    dog: '它喜欢翻出肚皮求摸，或者把整个身体重量靠在你腿边打盹。',
    signalTitle: '最高级信任姿势',
    signalDecode: '把最脆弱的地方交给你，是毛孩子世界里最直白的“我信你”。'
  },
  {
    id: 'love4', tier: 'quick', weights: { attachment: 1 },
    cat: '晚上关灯后，它偏爱睡在能挨着你、或者一抬头就能看见你的位置。',
    dog: '晚上睡觉时，它总想贴着床边或钻进被窝，听着你的呼吸入睡。',
    signalTitle: '夜间守卫位',
    signalDecode: '黑夜对动物最需要警惕，而它选择把放哨和做梦的时间都留给你。'
  },
  {
    id: 'love5', tier: 'quick', weights: { closeness: -1 },
    cat: '就算很喜欢你，它也常常只要摸两下就自己跳开，保持一点体面距离。',
    dog: '比起一直粘在怀里，它更喜欢和你隔半步并肩坐着，各自自在。',
    signalTitle: '礼貌留白感',
    signalDecode: '克制不等于不爱，它只是用更安静、不打扰的方式陪着你。'
  },
  {
    id: 'love6', tier: 'quick', weights: { attachment: -1 },
    cat: '你出门一整天回来，它通常表现得很淡定，不急不躁地按自己节奏生活。',
    dog: '你独自出门办事时，它在家里也能安稳睡觉玩玩具，不会过度焦躁。',
    signalTitle: '笃定安全感',
    signalDecode: '它心里非常确定“你一定会回来”，这份底气是你给它的礼物。'
  },
  // 后 6 题：深度版追加关系场景（各轴再加 3 题，完整 12 题）
  {
    id: 'love7', tier: 'full', weights: { closeness: 1 },
    cat: '你喊它小名或看着它时，它会慢慢眨眼、轻晃尾巴，或用小奶音回你。',
    dog: '你和它说话时，它会歪着脑袋认真听，眼里亮晶晶地看着你。',
    signalTitle: '专属对话频道',
    signalDecode: '慢眨眼和歪头杀都是它给你的“我听见啦，我也喜欢你”。'
  },
  {
    id: 'love8', tier: 'full', weights: { attachment: 1 },
    cat: '你情绪低落、生病或叹气时，它反而会比平时更安静地靠到你手边。',
    dog: '你难过或疲惫瘫在沙发上时，它会轻轻把下巴搭在你膝盖上陪着你。',
    signalTitle: '情绪雷达感应',
    signalDecode: '它听不懂你为什么难过，但它用体温告诉你“没关系，我在”。'
  },
  {
    id: 'love9', tier: 'full', weights: { closeness: 1 },
    cat: '它会把喜欢的玩具叼到你脚边，或者在你工作时一屁股坐到键盘上。',
    dog: '它会把最心爱的玩具塞进你手里，或者用湿鼻尖轻轻顶你的掌心。',
    signalTitle: '分享心头好',
    signalDecode: '在它的世界里，最好的宝贝和最重要的注意力，都想第一时间分你一半。'
  },
  {
    id: 'love10', tier: 'full', weights: { attachment: 1 },
    cat: '看到你开始收拾行李箱或换上出门的衣服，它会钻进箱子或守在门口。',
    dog: '看到你拿行李箱或钥匙，它的耳朵会立刻垂下来，紧紧盯着你的动静。',
    signalTitle: '舍不得暗号',
    signalDecode: '它早就能读懂“出门”的前奏，藏在箱子里的其实是舍不得。'
  },
  {
    id: 'love11', tier: 'full', weights: { closeness: -1 },
    cat: '有陌生客人来家里时，它宁愿躲在角落观察，等家里安静了才回来找你。',
    dog: '在热闹场合里，它更习惯先观察周围环境，等确认安全再回到你身边。',
    signalTitle: '慢热边界感',
    signalDecode: '它把对外界的防备留给别人，只把松弛和柔软留给熟悉的家。'
  },
  {
    id: 'love12', tier: 'full', weights: { attachment: -1 },
    cat: '只要吃饱喝足，它能自己晒一下午太阳，不会频繁喵喵叫着求关注。',
    dog: '散步和互动满足后，它会自觉回小窝休息，把安静的时间还给你。',
    signalTitle: '温柔分寸感',
    signalDecode: '成熟又懂事的陪伴，是爱得踏实，也懂得给彼此留一口呼吸的空间。'
  }
];

const LOVE_OUTCOMES = [
  {
    code: 'HH',
    title: '贴身小暖炉',
    badge: '明目张胆偏爱你',
    loveIndex: 98,
    tagline: '它的全世界很大，但地图中心永远写着你的名字。',
    summary: '它属于高亲密、高依恋的炽热型小宝贝。爱意从不藏着掖着——蹭你、等你、睡你枕边、用视线追着你，都是它每天按时打卡的表白。',
    tips: [
      '每天留出 10 分钟“不看手机的专属时间”，哪怕只是摸摸头，它都能开心一整晚。',
      '出门前给它留一件带你有味道的旧衣服，能让它等你的时间安心很多。',
      '它来打断你工作时，先轻声回应一句，再温柔安抚，它会更安心地等你忙完。'
    ]
  },
  {
    code: 'HL',
    title: '松弛小太阳',
    badge: '爱得坦荡又笃定',
    loveIndex: 94,
    tagline: '你在身边时满心欢喜，你出门时也相信你会准时回家。',
    summary: '这是最健康、最有安全感的依恋状态！它乐于亲近、享受互动，同时情绪非常稳定，说明你给了它足够温暖、可预测的爱。',
    tips: [
      '继续保持规律的喂食和互动节奏，这正是它安全感的来源。',
      '偶尔带点新鲜小玩具或换条散步路线，它非常乐意和你一起探索新体验。',
      '别忘了多夸夸它——自信的小家伙特别吃你温柔的鼓励。'
    ]
  },
  {
    code: 'LH',
    title: '嘴硬守护者',
    badge: '偷偷暗恋你很久啦',
    loveIndex: 91,
    tagline: '表面矜持高冷，其实偷偷把你放进了“重点保护名单”。',
    summary: '它看起来不太爱黏人，但内心非常在意你的动向。换房间默默跟着、隔着半米守着你、你难过时悄悄凑近，都是它独有的克制浪漫。',
    tips: [
      '尊重它“摸两下就够了”的信号，不强行久抱，反而会让它越来越主动靠近你。',
      '在它远远看你时，试着对它慢慢眨眼或轻声喊小名，这是它最喜欢的隔空拥抱。',
      '在你的书桌或沙发旁给它留一个专属小垫子，让它能以舒服的距离守着你。'
    ]
  },
  {
    code: 'LL',
    title: '独立星伴侣',
    badge: '君子之交的温柔默契',
    loveIndex: 88,
    tagline: '各自闪闪发光，却总在回头的瞬间默契相逢。',
    summary: '它像一位体面又独立的老朋友，拥有自己的小世界和节奏。它不靠黏腻证明感情，而是在安静同屋、彼此不打扰的日常里，把你当成最信任的室友。',
    tips: [
      '比起高强度逗弄，它更享受和你一起晒太阳、安静待在同一间屋子里的氛围。',
      '用零食或它最爱的互动游戏做“定时小约会”，慢慢加深专属你们的仪式感。',
      '读懂它细微的信任信号（比如在你面前放松打盹），那是它最高规格的告白。'
    ]
  }
];

/**
 * 创建宠物版「它是不是爱你」依恋四象限评测 Schema
 * @param {'cat'|'dog'} species
 * @param {'quick'|'full'} mode quick=6题极速版, full=12题深度版
 */
export function createPetLoveSchema(species = 'cat', mode = 'quick') {
  const isDog = species === 'dog';
  const isFull = mode === 'full';
  const selected = isFull ? RAW_LOVE_ITEMS : RAW_LOVE_ITEMS.filter((item) => item.tier === 'quick');
  return {
    id: `pet-love-${isDog ? 'dog' : 'cat'}-${isFull ? 'full' : 'quick'}`,
    version: '1.0',
    title: isFull ? '它是不是爱你 · 深度依恋解码（12题）' : '它是不是爱你 · 极速解码（6题）',
    license: 'Original (Commercial-Friendly)',
    scorer: 'quadrant_2d',
    scale: {
      min: 1,
      max: 5,
      labels: ['不太像它', '偶尔这样', '一半一半', '经常这样', '完全就是它']
    },
    axes: [
      { id: 'closeness', name: '亲密主动度', leftLabel: '克制留白', rightLabel: '热情贴贴', threshold: 50 },
      { id: 'attachment', name: '情绪依赖度', leftLabel: '笃定自在', rightLabel: '时刻牵挂', threshold: 50 }
    ],
    items: selected.map((item) => ({
      id: item.id,
      tier: item.tier,
      prompt: isDog ? item.dog : item.cat,
      weights: item.weights,
      signalTitle: item.signalTitle,
      signalDecode: item.signalDecode
    })),
    outcomes: LOVE_OUTCOMES
  };
}

export function extractLoveSignals(schema, answers, limit = 3) {
  const scored = [];
  for (const item of schema.items) {
    const raw = answers?.[item.id];
    if (typeof raw !== 'number') continue;
    const positiveAxis = Object.values(item.weights)[0] >= 0;
    const strength = positiveAxis ? raw : (schema.scale.max + schema.scale.min - raw);
    scored.push({
      id: item.id,
      title: item.signalTitle,
      decode: item.signalDecode,
      strength
    });
  }
  scored.sort((a, b) => b.strength - a.strength);
  return scored.slice(0, limit);
}

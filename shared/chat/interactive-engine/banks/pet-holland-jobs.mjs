// 宠物人类职场测试（基于霍兰德 RIASEC 六维向量匹配，猫狗分叉 8 题 + 8 个高反差职场身份）
// License: Original (Project Asset)

const AXES = [
  {
    id: 'R', name: '动手实操', leftLabel: '动口不动手', rightLabel: '拆家执行力',
    tips: {
      high: '给它准备可以翻找、刨抓或藏零食的益智玩具，它最享受亲爪搞定一件事。',
      mid: '偶尔换个新纸箱或藏食垫，它就会立刻进入巡检状态。',
      low: '它更偏爱用眼神指挥你，别逼它做太费体力的复杂动作。'
    }
  },
  {
    id: 'I', name: '暗中观察', leftLabel: '随性直觉', rightLabel: '逻辑审计',
    tips: {
      high: '家里每多一件新东西，先留两分钟让这位“审计官”从头到尾闻个明白。',
      mid: '它既有好奇心又懂分寸，新玩具放地上等它自己验货最合适。',
      low: '它是行动派，与其干看，不如直接陪它跑两圈。'
    }
  },
  {
    id: 'A', name: '艺术戏精', leftLabel: '务实干饭', rightLabel: '氛围影帝',
    tips: {
      high: '它很吃仪式感与夸奖，拍照或穿小披风时多给点情绪价值和冻干。',
      mid: '阳光好的窗台和柔软的毯子，最容易激发它的松弛感。',
      low: '它不爱虚头巴脑的摆拍，真金白银的罐头最能收买它。'
    }
  },
  {
    id: 'S', name: '情绪陪伴', leftLabel: '高冷独行', rightLabel: '贴心暖炉',
    tips: {
      high: '它天生会察言观色，你加班累了只要叫一声，它就会悄悄靠过来。',
      mid: '保持“看得见你、又能自由走开”的距离，它最安心。',
      low: '尊重它的独处边界，它其实是在暗处默默守着你。'
    }
  },
  {
    id: 'E', name: '话事气场', leftLabel: '佛系随缘', rightLabel: '全屋话事人',
    tips: {
      high: '别跟它硬碰硬，用“先给选择再给奖励”的方式，它会很配合这位老板。',
      mid: '该撒娇时撒娇、该立规矩时有主见，是很好沟通的搭档。',
      low: '它脾气温和，平时多给一点耐心和鼓励。'
    }
  },
  {
    id: 'C', name: '准点秩序', leftLabel: '自由散漫', rightLabel: '生物钟大师',
    tips: {
      high: '固定饭点与睡前互动会让它安全感爆棚，它比你的闹钟还准。',
      mid: '大体规律、偶尔有小惊喜，最符合它的节奏。',
      low: '它喜欢随性生活，临时换个玩法也能很快适应。'
    }
  }
];

const RAW_ITEMS = [
  ['R', 1, 'C', 0.5, '快递箱刚落地，它第一时间冲上去验货并占领纸箱。', '快递或新包裹进门，它立刻凑上来逐寸嗅探巡检。'],
  ['I', 1, 'C', 0.5, '你敲键盘加班时，它爱蹲在屏幕旁一动不动盯代码。', '你坐书桌前忙碌时，它静静趴在脚边盯着你的每个动作。'],
  ['E', 1, 'C', 1, '还没到饭点，它就准时坐碗边用眼神催你赶紧开工。', '还没到出门或吃饭时间，它就准时守在门口盯着你催促。'],
  ['S', 1, 'A', 0.5, '你叹气或心情不好时，它会悄悄靠过来蹭你或挨着趴下。', '你情绪低落时，它会把下巴轻轻搭在你膝盖上陪着你。'],
  ['A', 1, 'E', 0.5, '家里来客人或举起手机时，它自带镜头感摆出优雅姿势。', '出门散步或举起手机时，它总能成为全场最吸睛的焦点。'],
  ['R', 1, 'E', 0.5, '每天固定时段巡视全屋角落，像物业队长查岗一样认真。', '散步时每个草坪和转角都要亲自巡逻标记一遍。'],
  ['I', 1, 'A', 0.5, '听见一点细微动静，它会先歪头分析半天再决定动不动。', '遇到陌生声音，它会先立起耳朵仔细判断方向再行动。'],
  ['S', 1, 'R', 0.5, '厨房一开火或拆零食袋，它比任何人都快闪现到你脚边。', '只要厨房传来切菜或开袋声，它立刻端坐脚边当试吃官。']
];

const OUTCOMES = [
  {
    code: 'dev',
    apiCode: '0100',
    title: '深夜全栈架构师',
    department: '凌晨三点蹦迪研发部',
    salary: '月薪 3000 罐头 + 无限冻干期权',
    coverAsset: './assets/clockwork.png',
    tagline: '这个 Bug 别改了，先摸我一下。',
    observe: '你一坐到电脑前，它就精准踩在回车键上，用肉垫帮你重构了半页代码。',
    story: '在平行世界的科技园里，它是唯一敢在深夜发版前把键盘当枕头的架构师。每当屏幕亮到凌晨，它都会用呼噜声替你降频，提醒你该关机回家了。',
    costume: 'wearing a cozy plaid flannel shirt, round thin-framed glasses perched gently on its nose, tiny company lanyard badge, sitting at a warm-lit late-night developer desk with glowing dual monitors and a ceramic coffee mug',
    scene: 'cinematic warm desk lamp glow, cozy tech studio loft at midnight, bokeh city lights outside window',
    vector: { R: 70, I: 95, A: 40, S: 45, E: 50, C: 75 }
  },
  {
    code: 'ceo',
    apiCode: '0001',
    title: '华尔街金融霸总',
    department: '罐头资本战略委员会',
    salary: '年薪 50 万条猫条 + 落地窗午睡权',
    coverAsset: './assets/court.jpg',
    tagline: '三分钟内，我要看到新罐头的财报。',
    observe: '它从不主动求抱，但只要往沙发正中间一坐，整间屋子的气场就自动归它管。',
    story: '平行世界的陆家嘴顶层办公室里，它穿着定制条纹西装俯瞰霓虹。签完一亿小鱼干的收购案后，它吩咐助理：把最软的那张羊绒毯铺在窗边。',
    costume: 'wearing a tailored charcoal pinstripe suit, crisp white collar, silk burgundy tie, golden-rim monocle or classy glasses, sitting confidently in a leather executive chair',
    scene: 'luxury high-rise corner office at golden dusk, panoramic city skyline, mahogany desk with brass lamp',
    vector: { R: 45, I: 70, A: 65, S: 35, E: 98, C: 85 }
  },
  {
    code: 'chef',
    apiCode: '1001',
    title: '米其林中华小厨神',
    department: '深夜食堂主厨席',
    salary: '包吃包住 + 第一口试吃特权',
    coverAsset: './assets/bakery.png',
    tagline: '火候刚刚好，这一口留给你。',
    observe: '无论你在客厅哪个角落，只要厨房菜板响一声，它三秒内必准时出现在脚边监工。',
    story: '平行世界的巷口有一家只亮暖灯的小馆子。这位小厨神戴着挺括的高厨师帽，每天天不亮就替你煨好一锅热汤，只等你下班推门。',
    costume: 'wearing a crisp white double-breasted chef coat, red neckerchief, puffy white chef toque hat, holding a tiny wooden spoon beside steaming gourmet dishes',
    scene: 'warm Michelin bistro open kitchen, glowing copper pans, soft golden steam and cozy wooden counter',
    vector: { R: 88, I: 55, A: 72, S: 85, E: 60, C: 65 }
  },
  {
    code: 'captain',
    apiCode: '1111',
    title: '五星云端机长',
    department: '云海远航飞行大队',
    salary: '全球免票 + 头等舱晒太阳席',
    coverAsset: './assets/space.jpg',
    tagline: '系好安全带，下一站去晒太阳。',
    observe: '家里最高、视野最好的地方永远归它所有，它总像在驾驶舱里俯瞰整片领空。',
    story: '平行世界的万米云海之上，它戴着金穗大檐帽稳稳掌舵。每次穿过颠簸气流，广播里都会传来它沉稳的呼噜声：别怕，今天一定准点降落在晴天。',
    costume: 'wearing a sharp navy-blue airline captain uniform with gold epaulettes, crisp white shirt, black tie, captain peaked cap, aviator sunglasses resting on collar',
    scene: 'golden hour sunlit airplane cockpit overlooking fluffy pink sunset clouds, warm cinematic rim light',
    vector: { R: 85, I: 72, A: 55, S: 60, E: 90, C: 92 }
  },
  {
    code: 'doctor',
    apiCode: '1000',
    title: '温柔情绪主治医',
    department: '人类心情疗愈科',
    salary: '每日 100 次挠下巴 + 暖被窝津贴',
    coverAsset: './assets/railtrip.png',
    tagline: '诊断结果：缺觉，建议立刻抱我。',
    observe: '你每次加班晚归或悄悄叹气，它总能第一时间准确踩在你的心口或脚边开出疗愈处方。',
    story: '在平行世界的阳光诊室里，它是挂号最难的温柔名医。不用听诊器也知道你今天受了委屈，它的唯一处方就是把毛茸茸的脑袋塞进你掌心。',
    costume: 'wearing a neat white doctor lab coat over a soft pastel sweater, miniature silver stethoscope around neck, tiny clinic ID badge',
    scene: 'sunlit cozy healing clinic with green potted plants, warm wooden shelves and soft morning window light',
    vector: { R: 50, I: 80, A: 55, S: 98, E: 50, C: 80 }
  },
  {
    code: 'barista',
    apiCode: '1100',
    title: '独立手冲咖啡主理人',
    department: '街角慢生活吧台',
    salary: '阳光窗位 + 每日拉花赞助',
    coverAsset: './assets/canal.png',
    tagline: '别急着赶路，先喝杯热的。',
    observe: '它最擅长在阳光斜射的午后把自己团成一团，用松弛感把全屋的焦虑瞬间按了暂停键。',
    story: '平行世界的梧桐街角有间不挂营业时间的咖啡馆。系着牛仔围裙的主理人每天只做两件事：闻刚磨好的豆香，以及等那个熟悉的你推门进来。',
    costume: 'wearing a vintage washed denim barista apron with leather straps over a cream knit sweater, standing behind a rustic wooden espresso bar with pour-over kettle and latte art cup',
    scene: 'sun-drenched artisan cafe interior, warm Edison bulbs, dried flowers, film grain warmth',
    vector: { R: 62, I: 55, A: 95, S: 82, E: 55, C: 50 }
  },
  {
    code: 'director',
    apiCode: '0111',
    title: '4A 灵感艺术总监',
    department: '全屋美学挑剔组',
    salary: '高颜值窝垫 + 专属打光师',
    coverAsset: './assets/garageband.png',
    tagline: '这个配色不错，但还缺我入镜。',
    observe: '你刚铺好新床单或摆好花瓶，它总要亲自走上去坐定，用颜值完成最后一道审美验收。',
    story: '平行世界的复古画室里，它戴着羊毛贝雷帽在色卡间挑挑拣拣。所有惊艳全城的封面大片，其实灵感都来自它每天等你回家时望向门口的那束光。',
    costume: 'wearing a chic French wool beret, silk patterned neck scarf, tailored camel studio jacket, surrounded by paintbrushes, color swatches and sunlit studio canvases',
    scene: 'artistic Parisian loft studio, soft north window light, warm gallery aesthetics',
    vector: { R: 55, I: 72, A: 98, S: 60, E: 82, C: 42 }
  },
  {
    code: 'patrol',
    apiCode: '0110',
    title: '社区巡逻大队长',
    department: '全屋安全巡检大队',
    salary: '全楼层通行证 + 窗台哨岗津贴',
    coverAsset: './assets/campus.png',
    tagline: '报告，今天客厅一切正常！',
    observe: '门外一有脚步声它就立刻竖起耳朵，每晚睡前都要把每个房间巡查一遍才肯收工。',
    story: '在平行世界的花园社区里，它是穿着反光小马甲、别着迷你对讲机的金牌大队长。风吹草动都逃不过它的眼睛，因为守护你回家是它的头等大事。',
    costume: 'wearing a smart neighborhood patrol vest with reflective stripes, tiny walkie-talkie clipped to collar, neat patrol cap, standing proudly along a sunlit tree-lined path',
    scene: 'golden afternoon neighborhood garden lane, dappled sunlight through trees, warm nostalgic film tone',
    vector: { R: 96, I: 68, A: 40, S: 75, E: 85, C: 88 }
  }
];

export function createPetHollandSchema(species = 'cat') {
  const isDog = species === 'dog';
  return {
    id: `pet-holland-jobs-${isDog ? 'dog' : 'cat'}`,
    version: '1.0',
    title: isDog ? '宠物人类职场（狗狗版）' : '宠物人类职场（猫咪版）',
    license: 'Original (Project Asset)',
    scorer: 'vector_match',
    scale: {
      min: 1,
      max: 4,
      labels: ['完全不是', '偶尔会', '经常这样', '本人实录']
    },
    topK: 2,
    axes: AXES,
    items: RAW_ITEMS.map(([a1, w1, a2, w2, catText, dogText], i) => ({
      id: `job_${isDog ? 'dog' : 'cat'}_${i}`,
      prompt: isDog ? dogText : catText,
      weights: { [a1]: w1, [a2]: w2 }
    })),
    outcomes: OUTCOMES
  };
}

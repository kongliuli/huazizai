// 宠物奇幻/老钱/国风阵营快测（6 题生活情境 + 6 大爆款美学换装阵营）
// License: Original (Project Asset)

const AXES = [
  { id: 'mystic', name: '神秘灵气', leftLabel: '人间烟火', rightLabel: '魔法灵韵' },
  { id: 'noble', name: '优雅矜持', leftLabel: '随性洒脱', rightLabel: '贵族仪态' },
  { id: 'chivalry', name: '江湖侠气', leftLabel: '宅家软萌', rightLabel: '御风巡游' },
  { id: 'warmth', name: '温润治愈', leftLabel: '清冷疏离', rightLabel: '暖光相伴' }
];

const RAW_ITEMS = [
  ['mystic', 1, 'warmth', 0.5, '夜深人静时，它常常盯着空气或窗外星光若有所思。', '夜晚散步时，它对月光、树影和远处的声音格外敏锐。'],
  ['noble', 1, 'warmth', -0.3, '吃饭喝水都很讲究，坐姿端正得像家里真的有座庄园。', '走起路来昂首挺胸，毛发一顺就像参加舞会的小绅士。'],
  ['chivalry', 1, 'mystic', 0.4, '高处的柜顶或窗沿是它的江湖，身手利落从不拖泥带水。', '一到开阔草地就迎风狂奔，自带大侠踏风而行的气场。'],
  ['warmth', 1, 'noble', 0.5, '只要你在沙发上盖好毯子，它就会优雅地团过来当暖手宝。', '只要你坐下休息，它就温顺地靠在脚边陪你发呆。'],
  ['mystic', 1, 'chivalry', 0.5, '遇到新奇的小物件，它像发现秘宝一样充满仪式感地试探。', '每次出门走新路，它都像带着藏宝图一样领着你探险。'],
  ['noble', 1, 'chivalry', -0.4, '平时自带“别乱碰本宫”的傲娇感，但私下又偷偷粘着你。', '在外人面前矜持稳重，回到家才露出软乎乎的小尾巴。']
];

const OUTCOMES = [
  {
    code: 'star-mage',
    apiCode: '0100',
    title: '星光学院·首席小巫师',
    faction: '魔法学院 · 占星塔',
    coverAsset: './assets/spell.png',
    tagline: '咒语我背熟了，第一句是让你开心。',
    observe: '它总爱在夜里悄悄看着你，像在替你守护某个只有它知道的小秘密。',
    story: '午夜钟声敲响时，星光学院的尖顶亮起淡金微光。身披深蓝星纹巫师袍的小家伙挥了挥魔杖，把你白天的疲惫全都变成了飘在空中的萤火虫。',
    costume: 'wearing a midnight-blue velvet wizard robe embroidered with delicate golden stars and moons, matching pointed wizard hat, tiny glowing wooden wand and floating golden sparkles',
    scene: 'magical ancient astronomy tower library, floating candles, warm starlight through arched gothic window',
    vector: { mystic: 96, noble: 70, chivalry: 45, warmth: 72 }
  },
  {
    code: 'herb-mage',
    apiCode: '1110',
    title: '月光温室·草药小炼金师',
    faction: '魔法学院 · 秘境花房',
    coverAsset: './assets/wilds.png',
    tagline: '这瓶星露，专门治你熬夜。',
    observe: '家里但凡有一盆绿植或一小束干花，它都要凑过去仔细闻上好久。',
    story: '在被藤蔓与月光包裹的玻璃温室里，系着墨绿学院披风的小炼金师正守着一只发光药瓶。它说里面装的是明天早晨的好天气。',
    costume: 'wearing an emerald-green academy cape with brass clasp, miniature satchel with glowing crystal potion vials and tiny fern leaves',
    scene: 'enchanted moonlit botanical conservatory, glowing fireflies, lush misty ferns and warm lantern light',
    vector: { mystic: 88, noble: 45, chivalry: 65, warmth: 92 }
  },
  {
    code: 'old-money',
    apiCode: '1000',
    title: '英伦庄园·老钱世家继承人',
    faction: '复古贵族 · 琥珀庄园',
    coverAsset: './assets/clue.png',
    tagline: '下午茶凉了，但壁炉还为你留着。',
    observe: '它哪怕只是趴在旧沙发上打盹，也自带一种“本少爷家里有矿”的松弛贵气。',
    story: '秋雨敲打着英伦庄园的格子窗，壁炉里的松木噼啪作响。穿着驼色羊绒大衣的小继承人把最软的扶手椅留给了你，还顺爪推来一杯热红茶。',
    costume: 'wearing a bespoke camel cashmere trench coat, silk cravat and tiny pearl brooch, seated gracefully on a vintage velvet armchair',
    scene: 'aristocratic British manor library, glowing fireplace, oil paintings and warm golden autumn window light',
    vector: { mystic: 42, noble: 98, chivalry: 35, warmth: 75 }
  },
  {
    code: 'oil-muse',
    apiCode: '0001',
    title: '左岸沙龙·复古油画名伶',
    faction: '复古贵族 · 黄金年代',
    coverAsset: './assets/persona16.png',
    tagline: '画框装不下我，但你的相册可以。',
    observe: '窗边一有斜阳照进来，它往那儿一坐就是一幅不用修图的古典名画。',
    story: '十九世纪的巴黎左岸画室里，老画家为它调了整整一下午的暖金色。画成那天，它轻轻歪过头，眼神里只装着画布外看着它的你。',
    costume: 'wearing a delicate vintage lace ruff collar, velvet ribbon and antique gold locket, poised like a classic European royal oil portrait',
    scene: 'Rembrandt chiaroscuro warm golden studio lighting, rich painterly canvas texture, timeless museum elegance',
    vector: { mystic: 55, noble: 92, chivalry: 30, warmth: 55 }
  },
  {
    code: 'wuxia-hero',
    apiCode: '0110',
    title: '听雨客栈·青衫江湖侠客',
    faction: '新中式国风 · 踏雪江湖',
    coverAsset: './assets/wuxia.png',
    tagline: '江湖路远，但回家有我护着。',
    observe: '平时神龙见首不见尾，可只要屋里有点风吹草动，它总是第一个挺身巡查。',
    story: '细雨打湿了客栈的青瓦飞檐，戴着竹编斗笠的小侠客收剑入鞘。世人皆说它浪迹天涯，只有它自己知道，这一身轻功全是为了早点奔回你身边。',
    costume: 'wearing a flowing ink-cyan traditional Chinese wuxia cloak, woven bamboo rain hat tilted slightly, embroidered waist sash and jade pendant',
    scene: 'poetic misty Chinese courtyard rooftop in light rain, warm glowing red paper lanterns, cinematic Jianghu atmosphere',
    vector: { mystic: 62, noble: 52, chivalry: 98, warmth: 60 }
  },
  {
    code: 'palace-royal',
    apiCode: '1010',
    title: '红墙春晓·紫禁御前小主',
    faction: '新中式国风 · 长明宫阙',
    coverAsset: './assets/court.jpg',
    tagline: '红墙雪落，快进殿暖手吧。',
    observe: '自带端庄又娇憨的宫廷气质，只要轻轻叫一声小名，就赏脸赏你一个慢眨眼。',
    story: '朱红宫墙外海棠初开，身着织金立领唐装的小主子正蹲在石栏上晒太阳。千百年宫阙风月，都不及你下班推门喊它那一声温柔。',
    costume: 'wearing an exquisite crimson-and-gold brocade traditional Chinese Tang dynasty royal vest with embroidered cloud motifs and warm jade tassel',
    scene: 'sunlit Forbidden City vermilion palace wall, drifting spring crabapple petals, soft golden imperial morning light',
    vector: { mystic: 52, noble: 90, chivalry: 65, warmth: 88 }
  }
];

export function createPetFactionsSchema(species = 'cat') {
  const isDog = species === 'dog';
  return {
    id: `pet-style-factions-${isDog ? 'dog' : 'cat'}`,
    version: '1.0',
    title: isDog ? '奇幻与国风阵营（狗狗版）' : '奇幻与国风阵营（猫咪版）',
    license: 'Original (Project Asset)',
    scorer: 'vector_match',
    scale: {
      min: 1,
      max: 4,
      labels: ['不太像它', '偶尔这样', '挺像它的', '就是本尊']
    },
    topK: 2,
    axes: AXES,
    items: RAW_ITEMS.map(([a1, w1, a2, w2, catText, dogText], i) => ({
      id: `fac_${isDog ? 'dog' : 'cat'}_${i}`,
      prompt: isDog ? dogText : catText,
      weights: { [a1]: w1, [a2]: w2 }
    })),
    outcomes: OUTCOMES
  };
}

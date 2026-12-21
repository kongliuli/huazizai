// 原创中文十六型性格谱（五维双极：4主轴 + 1自信/审慎修饰轴）
// License: Original / Commercial-Friendly (不涉及 MBTI 注册商标与 OEJTS 非商用条款)
export const HUMAN_16TYPES_ZH = {
  id: 'human-16types-zh-20',
  version: '1.0',
  title: '十六型性格谱（五维双极精简版）',
  license: 'Original (Commercial-Friendly)',
  scorer: 'bipolar_code',
  scale: {
    min: -3,
    max: 3,
    labels: ['很不符合', '不太符合', '略不符合', '一半一半', '略微符合', '比较符合', '非常符合']
  },
  minValidPerAxis: 2,
  fallback: { energy: 'left', perceive: 'right', judge: 'right', lifestyle: 'left', identity: 'left' },
  axes: [
    {
      id: 'energy', name: '能量流向', role: 'primary',
      leftLabel: '内省蓄能', rightLabel: '外向共振', leftCode: 'I', rightCode: 'E',
      tips: { left: '独处和深度对话能帮你迅速回血。', right: '与人交流和现场互动最能点燃你的状态。', balanced: '社交与独处之间你保持着舒服的弹性。' }
    },
    {
      id: 'perceive', name: '信息偏好', role: 'primary',
      leftLabel: '实感观察', rightLabel: '直觉联想', leftCode: 'S', rightCode: 'N',
      tips: { left: '你擅长捕捉眼前细节和可验证的事实。', right: '你天然关注趋势、隐喻与背后的可能性。', balanced: '既能看清脚下细节，也能抬头看远景。' }
    },
    {
      id: 'judge', name: '决策重心', role: 'primary',
      leftLabel: '逻辑权衡', rightLabel: '价值共情', leftCode: 'T', rightCode: 'F',
      tips: { left: '你习惯先理清因果与原则，再做决定。', right: '你在做决定时很在意人的感受与长期和谐。', balanced: '你能在理性分析与人情温度间取中。' }
    },
    {
      id: 'lifestyle', name: '行动节奏', role: 'primary',
      leftLabel: '计划掌控', rightLabel: '灵活探索', leftCode: 'J', rightCode: 'P',
      tips: { left: '提前定好框架和节点会让你格外安心。', right: '留出即兴空间和备选路线能让你发挥更好。', balanced: '大事有规划，小事能随遇而安。' }
    },
    {
      id: 'identity', name: '内在姿态', role: 'modifier',
      leftLabel: '笃定从容', rightLabel: '敏锐精进', leftCode: 'A', rightCode: 'T',
      tips: { left: '面对波动时你较少内耗，更容易稳步向前。', right: '你对细节和自我成长要求高，适度放过自己会更轻盈。', balanced: '既保持自我觉察，又能稳住心态。' }
    }
  ],
  items: [
    { id: 'h1', prompt: '忙碌一周后，我更想和朋友聚一聚而不是独自待着。', weights: { energy: 1 } },
    { id: 'h2', prompt: '在一场新聚会里，我通常需要安静观察一会儿才会开口。', weights: { energy: -1 } },
    { id: 'h3', prompt: '和别人边聊边碰撞，往往比自己闷头想更容易出主意。', weights: { energy: 1 } },
    { id: 'h4', prompt: '连续社交几个小时后，我会明显想找个安静角落独处。', weights: { energy: -1 } },
    { id: 'h5', prompt: '比起宏大设想，我更相信亲眼见过、验证过的经验。', weights: { perceive: -1 } },
    { id: 'h6', prompt: '听别人讲一件事时，我脑海里常会自动延伸出好几种可能。', weights: { perceive: 1 } },
    { id: 'h7', prompt: '我习惯按具体步骤把事做实，不太喜欢空泛的概念讨论。', weights: { perceive: -1 } },
    { id: 'h8', prompt: '比起“现在是什么样”，我更常思考“未来会变成什么样”。', weights: { perceive: 1 } },
    { id: 'h9', prompt: '做重要决定时，我会优先看客观利弊而非个人好恶。', weights: { judge: -1 } },
    { id: 'h10', prompt: '如果一个方案很合理但会让人难受，我会犹豫要不要调整。', weights: { judge: 1 } },
    { id: 'h11', prompt: '朋友向我倾诉时，我第一反应通常是帮他分析问题出在哪。', weights: { judge: -1 } },
    { id: 'h12', prompt: '团队氛围是否融洽，对我来说和任务结果一样重要。', weights: { judge: 1 } },
    { id: 'h13', prompt: '出门旅行前，我喜欢先把交通、住宿和路线都定妥。', weights: { lifestyle: -1 } },
    { id: 'h14', prompt: '计划临时被打乱时，我反而觉得可能会遇到意外惊喜。', weights: { lifestyle: 1 } },
    { id: 'h15', prompt: '把待办一项项划掉，会让我获得很强的踏实感。', weights: { lifestyle: -1 } },
    { id: 'h16', prompt: '不到真正截止前，我总喜欢给方案留着继续改动的余地。', weights: { lifestyle: 1 } },
    { id: 'h17', prompt: '事情做完后，我很少反复纠结“刚才要是换个说法就好了”。', weights: { identity: -1 } },
    { id: 'h18', prompt: '即使别人夸我做得不错，我心里还是会盯住那些不够完美的地方。', weights: { identity: 1 } },
    { id: 'h19', prompt: '遇到突发状况时，我通常能很快相信自己可以处理好。', weights: { identity: -1 } },
    { id: 'h20', prompt: '他人的评价或眼神变化，比较容易牵动我的情绪。', weights: { identity: 1 } }
  ],
  outcomes: [
    { code: 'INTJ', title: '远景策画师', tagline: '冷静洞察与系统建构者' },
    { code: 'INTP', title: '深思解构者', tagline: '追问底层逻辑的思想实验家' },
    { code: 'ENTJ', title: '破局领航者', tagline: '果断推进与全局统筹者' },
    { code: 'ENTP', title: '灵感辩手', tagline: '热衷新视角与跨界破框' },
    { code: 'INFJ', title: '微光引路人', tagline: '兼具深邃直觉与温柔信念' },
    { code: 'INFP', title: '诗意造梦者', tagline: '忠于内心价值的共情观察家' },
    { code: 'ENFJ', title: '暖阳凝聚者', tagline: '擅长看见并点亮身边的人' },
    { code: 'ENFP', title: '星火漫游者', tagline: '热情洋溢的创意连接者' },
    { code: 'ISTJ', title: '秩序守护者', tagline: '言出必行、踏实可靠的基石' },
    { code: 'ISFJ', title: '细水守望者', tagline: '记住微小细节的温柔照料者' },
    { code: 'ESTJ', title: '执行枢纽', tagline: '清晰高效、把蓝图落地的实干家' },
    { code: 'ESFJ', title: '温暖东道主', tagline: '细致周到的关系维护者' },
    { code: 'ISTP', title: '冷静巧匠', tagline: '在动手与实测中解决难题' },
    { code: 'ISFP', title: '感官漫步者', tagline: '敏锐捕捉当下美感的自由灵魂' },
    { code: 'ESTP', title: '现场破风手', tagline: '行动果敢、在变化中如鱼得水' },
    { code: 'ESFP', title: '欢愉点燃者', tagline: '把日常过成庆典的能量源泉' }
  ]
};

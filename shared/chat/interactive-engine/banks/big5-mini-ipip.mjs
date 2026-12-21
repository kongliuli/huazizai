// Mini-IPIP 20-Item Big Five Inventory (Donnellan et al., 2006)
// Source: International Personality Item Pool (IPIP) - Public Domain (free for commercial & non-commercial use)
export const BIG5_MINI_IPIP = {
  id: 'big5-mini-ipip-20',
  version: '1.0',
  title: '大五人格精简测评（Mini-IPIP 20题）',
  license: 'Public Domain (IPIP / Donnellan et al., 2006)',
  scorer: 'vector_match',
  scale: { min: 1, max: 5, labels: ['非常不符合', '不太符合', '一般', '比较符合', '非常符合'] },
  topK: 3,
  axes: [
    {
      id: 'E', name: '外向性', leftLabel: '沉静内敛', rightLabel: '热情外放',
      tips: {
        high: '你在人群和互动中容易获得能量，适合把想法说出来推进合作。',
        mid: '你能在独处与社交之间灵活切换，按场合调节节奏。',
        low: '你在安静环境和一对一深聊中更有电量，保护独处时间很重要。'
      }
    },
    {
      id: 'A', name: '宜人性', leftLabel: '直言独立', rightLabel: '温和共情',
      tips: {
        high: '你敏锐体察他人情绪，善于润滑关系，但也别忘了照顾自己的边界。',
        mid: '你兼顾同理心与原则，既能合作也能在关键处坚持立场。',
        low: '你更看重事实与效率，沟通时多加一句共情过渡会更顺畅。'
      }
    },
    {
      id: 'C', name: '尽责性', leftLabel: '随性灵活', rightLabel: '条理自律',
      tips: {
        high: '你擅长规划和收尾，把目标拆成清单能带来极高的掌控感。',
        mid: '你在关键事项上有条理，在日常琐事上保持适度松弛。',
        low: '你不爱被繁琐流程束缚，用极简截止时间代替复杂计划更有效。'
      }
    },
    {
      id: 'N', name: '情绪敏锐度', leftLabel: '稳定松弛', rightLabel: '细腻敏感',
      tips: {
        high: '你对环境变化和情绪波动感知敏锐，规律作息与情绪出口能帮你稳住节奏。',
        mid: '面对压力会有波动，但通常能较快自我调节回到平衡。',
        low: '你在高压和变动中依然保持镇定，是团队里可靠的稳定器。'
      }
    },
    {
      id: 'O', name: '开放性', leftLabel: '务实稳健', rightLabel: '好奇想象',
      tips: {
        high: '你对新概念、创意与抽象问题充满好奇，跨界探索最能激发灵感。',
        mid: '你既欣赏新鲜创意，也看重想法能否落地见效。',
        low: '你偏好清晰具体的经验与方案，擅长把事情踏实做稳。'
      }
    }
  ],
  items: [
    { id: 'ipip1', prompt: '在聚会中，我常常是活跃气氛的人。', weights: { E: 1 } },
    { id: 'ipip2', prompt: '我很容易体谅别人的感受。', weights: { A: 1 } },
    { id: 'ipip3', prompt: '杂事和待办我通常会立刻处理完。', weights: { C: 1 } },
    { id: 'ipip4', prompt: '我的情绪起伏比较频繁。', weights: { N: 1 } },
    { id: 'ipip5', prompt: '我拥有丰富而鲜活的想象力。', weights: { O: 1 } },
    { id: 'ipip6', prompt: '平时我不太爱说太多话。', weights: { E: -1 } },
    { id: 'ipip7', prompt: '我对别人的烦恼不太感兴趣。', weights: { A: -1 } },
    { id: 'ipip8', prompt: '我经常忘记把东西放回原来的位置。', weights: { C: -1 } },
    { id: 'ipip9', prompt: '大多数时候我都感到很放松。', weights: { N: -1 } },
    { id: 'ipip10', prompt: '我对抽象的概念不太感兴趣。', weights: { O: -1 } },
    { id: 'ipip11', prompt: '在聚会上我会和很多不同的人聊天。', weights: { E: 1 } },
    { id: 'ipip12', prompt: '我能敏锐感受到他人的情绪变化。', weights: { A: 1 } },
    { id: 'ipip13', prompt: '我喜欢井井有条的秩序感。', weights: { C: 1 } },
    { id: 'ipip14', prompt: '我比较容易感到心烦或沮丧。', weights: { N: 1 } },
    { id: 'ipip15', prompt: '理解过于抽象的理论对我来说有点费力。', weights: { O: -1 } },
    { id: 'ipip16', prompt: '在人群中我更习惯待在角落或背景里。', weights: { E: -1 } },
    { id: 'ipip17', prompt: '我其实不太关心别人在做什么。', weights: { A: -1 } },
    { id: 'ipip18', prompt: '我有时会把事情弄得一团糟。', weights: { C: -1 } },
    { id: 'ipip19', prompt: '我很少感到低落或忧郁。', weights: { N: -1 } },
    { id: 'ipip20', prompt: '我觉得自己不太擅长天马行空地想象。', weights: { O: -1 } }
  ],
  outcomes: [
    { code: 'explorer', title: '灵感漫游者', tagline: '高开放 · 爱想象与跨界尝试', vector: { E: 65, A: 60, C: 45, N: 45, O: 85 } },
    { code: 'architect', title: '秩序筑梦师', tagline: '高尽责 · 理性规划与稳步推进', vector: { E: 40, A: 50, C: 85, N: 35, O: 65 } },
    { code: 'harmonizer', title: '温柔共鸣者', tagline: '高宜人 · 敏锐体贴与关系粘合剂', vector: { E: 55, A: 85, C: 60, N: 55, O: 55 } },
    { code: 'spark', title: '热场行动派', tagline: '高外向 · 能量外放与快速破冰', vector: { E: 88, A: 70, C: 55, N: 35, O: 70 } },
    { code: 'anchor', title: '沉静定海针', tagline: '低波动 · 冷静稳健的长期主义者', vector: { E: 35, A: 55, C: 75, N: 20, O: 45 } }
  ]
};

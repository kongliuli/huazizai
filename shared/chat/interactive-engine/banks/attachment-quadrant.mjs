// 原创依恋四象限测评（12 题七档：依恋焦虑 × 亲密回避）
// License: Original (Commercial-Friendly，结构参考经典二维依恋理论)
export const ATTACHMENT_QUADRANT_12 = {
  id: 'attachment-quadrant-12',
  version: '1.0',
  title: '亲密关系与陪伴依恋四象限（12题）',
  license: 'Original (Commercial-Friendly)',
  scorer: 'quadrant_2d',
  scale: { min: 1, max: 7, labels: ['完全不符合', '很不符合', '不太符合', '一般', '有点符合', '比较符合', '非常符合'] },
  axes: [
    { id: 'avoidance', name: '独立回避', leftLabel: '乐于亲近', rightLabel: '偏爱留白', threshold: 50 },
    { id: 'anxiety', name: '确认敏感', leftLabel: '内心笃定', rightLabel: '渴望确认', threshold: 50 }
  ],
  items: [
    { id: 'att1', prompt: '我很容易向亲近的人敞开心扉，分享脆弱的一面。', weights: { avoidance: -1 } },
    { id: 'att2', prompt: '当关系变得非常紧密时，我会下意识想退后一步透透气。', weights: { avoidance: 1 } },
    { id: 'att3', prompt: '遇到困难时，我更习惯自己扛着而不是向身边人求助。', weights: { avoidance: 1 } },
    { id: 'att4', prompt: '我觉得依赖一个值得信任的人是一件让人安心的事。', weights: { avoidance: -1 } },
    { id: 'att5', prompt: '太过黏腻的互动会让我觉得失去了自己的空间。', weights: { avoidance: 1 } },
    { id: 'att6', prompt: '我享受和重要的人互相倾诉日常琐事。', weights: { avoidance: -1 } },
    { id: 'att7', prompt: '如果对方很久没回复消息，我容易反复猜测是不是哪里出了问题。', weights: { anxiety: 1 } },
    { id: 'att8', prompt: '我很少担心亲近的人会突然疏远或离开我。', weights: { anxiety: -1 } },
    { id: 'att9', prompt: '我常常需要对方用明确的话语或行动来确认我在他心里的分量。', weights: { anxiety: 1 } },
    { id: 'att10', prompt: '即使暂时各忙各的，我也相信彼此的感情很稳固。', weights: { anxiety: -1 } },
    { id: 'att11', prompt: '对方语气稍微变冷淡，我的情绪就会立刻紧绷起来。', weights: { anxiety: 1 } },
    { id: 'att12', prompt: '在关系里，我大多数时候都能保持平和与安全感。', weights: { anxiety: -1 } }
  ],
  outcomes: [
    { code: 'LL', title: '安全港湾型', tagline: '既能亲密相拥，也能各自安好', tips: ['继续保持坦诚沟通，你的稳定感是关系里最好的底色。'] },
    { code: 'LH', title: '热烈求证型', tagline: '用心极深，渴望清晰回应', tips: ['情绪上头时先给自己留 10 分钟缓冲，直接说出具体需求比猜测更有效。'] },
    { code: 'HL', title: '清风独立型', tagline: '珍视边界，习惯自我消化', tips: ['在舒服的范围内练习分享一件小事，让关心你的人有机会走近。'] },
    { code: 'HH', title: '刺猬守望型', tagline: '一边渴望靠近，一边害怕受伤', tips: ['允许关系循序渐进，从小而确定的信任承诺开始建立安全感。'] }
  ]
};

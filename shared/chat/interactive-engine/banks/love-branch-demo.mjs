// 互动剧情分支树示例（3 步有向无环图，对应「它有多爱你」与剧情测试场景）
// License: Original (Project Asset)
export const LOVE_BRANCH_DEMO = {
  id: 'love-branch-demo',
  version: '1.0',
  title: '它的小心思 · 互动分支测试',
  license: 'Original (Project Asset)',
  scorer: 'branch_tree',
  maxDepth: 3,
  startItemId: 'step1',
  items: [
    {
      id: 'step1',
      prompt: '你刚推开家门，它第一时间做了什么？',
      options: [
        { value: 'rush', label: '一路小跑冲过来蹭你的脚踝', nextItemId: 'step2_warm' },
        { value: 'watch', label: '在远处静静看着，等你先叫它', nextItemId: 'step2_calm' }
      ]
    },
    {
      id: 'step2_warm',
      prompt: '你坐下换鞋时，它又把什么叼到了你面前？',
      options: [
        { value: 'toy', label: '它最爱的那只旧玩具', nextItemId: 'step3_final' },
        { value: 'lean', label: '什么都没叼，直接把头靠在你膝上', nextItemId: 'step3_final' }
      ]
    },
    {
      id: 'step2_calm',
      prompt: '你走过去摸摸它，它的反应是？',
      options: [
        { value: 'purr', label: '微微眯起眼睛，发出满足的呼噜/哼哼声', nextItemId: 'step3_final' },
        { value: 'follow', label: '起身慢悠悠跟在你身后去客厅', nextItemId: 'step3_final' }
      ]
    },
    {
      id: 'step3_final',
      prompt: '夜里准备休息时，它选了哪里睡？',
      options: [
        { value: 'bed', label: '紧挨着你的枕头或脚边', outcomeCode: 'close_guardian' },
        { value: 'door', label: '能看见你的床尾或房门口', outcomeCode: 'quiet_sentinel' }
      ]
    }
  ],
  outcomes: [
    { code: 'close_guardian', title: '贴身小暖炉', tagline: '把你的呼吸声当作最安心的摇篮曲' },
    { code: 'quiet_sentinel', title: '静默守夜人', tagline: '不打扰你的梦，但整晚都把你放在视线里' }
  ]
};

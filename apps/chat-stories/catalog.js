export const STORY_CATALOG = [
  { id: 'office-rectify', title: '大厂牛马整顿职场', file: 'office-rectify.json', description: '周五临时加活，怎样把工作和边界都说清楚？', source: 'office-rectify' },
  { id: 'client-revision-hell', title: '乙方改稿地狱：感觉不对再调一版', file: 'client-revision-hell.json', description: '客户说“再松弛一点”，这版到底要改到什么时候？' },
  { id: 'friend-aa-bill', title: '聚餐AA刺客：4328.65元怎么算', file: 'friend-aa-bill.json', description: '一顿饭的账单发到群里，怎样算得明白也说得体面？' },
  { id: 'newyear-family-group', title: '过年家族群：工资多少对象哪找', file: 'newyear-family-group.json', description: '家族群的关心太热烈，怎样把问题挡在边界之外？' },
  { id: 'roommate-chaos', title: '合租崩坏夜：狗上我床了还不开窗', file: 'roommate-chaos.json', description: '合租生活不断越界，怎样让室友听见你的规则？' },
];

export const getStoryMeta = (id) => STORY_CATALOG.find((story) => story.id === id) || null;

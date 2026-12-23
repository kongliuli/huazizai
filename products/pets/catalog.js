// Lightweight decoupled #home catalog metadata and strictly read-only progress counters.
;(() => {
 const groupsA = [
  ['运动场', '奔跑、起跳、接飞盘，记录它最快的一刻。', 'corgi'],
  ['小饭堂', '从准点开饭到一粒不剩，给小吃货颁奖。', 'orange'],
  ['陪伴组', '把它靠过来的每一刻，收藏成一枚小心意。', 'love'],
  ['探险队', '跟着鼻尖和脚印，发现家门口的秘密。', 'gaze'],
  ['梦工坊', '晒太阳、说梦话，今天也要睡个好觉。', 'curl'],
  ['剧场秀', '纸箱是舞台，家里的小演员该谢幕了。', 'awake']
 ]

 const papersB = [
  ['日常小情书', '选出最像它的三个瞬间，收一封大橘的信。', 'orange'],
  ['生日快乐呀', '过生日的这天，它会替你许下什么愿望？', 'paw'],
  ['好久不见', '把一次久别重逢，写成一封抵达家门的信。', 'love'],
  ['慢慢变老', '替大橘写给家里的长辈，记下老搭档的好日子。', 'orange']
 ]

 const themesC = [
  { id: 'space', title: '星际远航', note: '在月背捡到一封来自地球的问候', art: 'moon', tag: '幻想', mark: 'ORBIT', skin: 'space', place: '月背', bg: '#10183f', fg: '#a3dcff' },
  { id: 'wuxia', title: '江湖夜行', note: '披一身月色，追一段江湖奇缘', art: 'moon', tag: '东方', mark: 'WUXIA', skin: 'ink', place: '听雨客栈', bg: '#e7e2d1', fg: '#1b3838' },
  { id: 'court', title: '宫墙春晓', note: '跟随小小的爪印，看宫墙内的春天', art: 'orange', tag: '东方', mark: 'COURT', skin: 'palace', place: '御花园', bg: '#982e24', fg: '#ffd998' },
  { id: 'wilds', title: '山海奇游', note: '翻开山海图，与奇兽结伴而行', art: 'nebula', tag: '东方', mark: 'MYTH', skin: 'myth', place: '扶桑枝', bg: '#20344a', fg: '#f4d595' },
  { id: 'canal', title: '江南慢笺', note: '沿水巷慢慢走，收一纸江南春色', art: 'love', tag: '东方', mark: 'CANAL', skin: 'river', place: '青石巷', bg: '#d0e6d9', fg: '#194d50' },
  { id: 'bakery', title: '巷口面包房', note: '在面包香里开张，给街坊添点甜', art: 'orange', tag: '生活', mark: 'BAKERY', skin: 'cafe', place: '后厨', bg: '#ffebcd', fg: '#763728' },
  { id: 'railtrip', title: '慢车旅行社', note: '坐一班慢车，看看窗外的远方', art: 'corgi', tag: '生活', mark: 'RAILWAY', skin: 'travel', place: '始发站', bg: '#0b6e92', fg: '#fff0ba' },
  { id: 'campus', title: '放学后学园', note: '放学铃响，校园里的冒险刚开始', art: 'paw', tag: '生活', mark: 'CAMPUS', skin: 'school', place: '自习室', bg: '#15493d', fg: '#fef5d5' },
  { id: 'garageband', title: '屋顶小乐队', note: '去屋顶唱一首属于自己的歌', art: 'moon', tag: '生活', mark: 'LIVE', skin: 'rock', place: '排练房', bg: '#f35330', fg: '#100e1a' },
  { id: 'spell', title: '月光魔法班', note: '骑上会打喷嚏的扫帚去送信', art: 'nebula', tag: '幻想', mark: 'SPELL', skin: 'magic', place: '风塔', bg: '#31154f', fg: '#ffdb82' },
  { id: 'clue', title: '雾巷侦探社', note: '从失踪的牛角包查起，解开雾巷奇案', art: 'moon', tag: '幻想', mark: 'CLUE', skin: 'noir', place: '面包店', bg: '#171819', fg: '#ffe6af' },
  { id: 'clockwork', title: '发条机械城', note: '拨动发条，让停摆的钟楼再次报时', art: 'corgi', tag: '幻想', mark: 'GEAR', skin: 'gear', place: '钟楼', bg: '#45372e', fg: '#ffdb92' }
 ]

 const booksD = [
  ['炭团住下来', '雨夜来客 · 收养日记', 'book'],
  ['芝士的末班巴士', '海岸公路 · 旅行冒险', 'corgi'],
  ['大橘的深夜厨房', '奶油与星光 · 睡前童话', 'orange']
 ]

 function readJson(key) {
  try {
   const raw = localStorage.getItem(key)
   if (raw === null || raw === '') return null
   return JSON.parse(raw)
  } catch {
   return null
  }
 }

 function catalogA() {
  const saved = readJson('pet.medals.v1')
  const earned = new Set()
  if (Array.isArray(saved)) {
   for (const i of saved) {
    if (Number.isInteger(i) && i >= 0 && i < 18) earned.add(i)
   }
  }
  return groupsA.map(([title, note, art], i) => {
   const count = [0, 1, 2].filter(j => earned.has(3 * i + j)).length
   return { id: String(i), title, note, art, progress: count + '/3' }
  })
 }

 function catalogB() {
  return papersB.map(([title, note, art], i) => {
   const data = readJson('petLetterV6.' + i)
   const len = Array.isArray(data?.answers) && data.answers.length <= 3 && data.answers.every(v => [0, 1, 2].includes(v))
    ? data.answers.length
    : 0
   return { id: String(i), title, note, art, progress: len + '/3' }
  })
 }

 function catalogC() {
  return themesC.map(t => {
   const key = t.id === 'space' ? 'petOrbit.v1' : 'petWorld.' + t.id
   const saved = readJson(key)
   const log = new Set()
   if (saved !== null && typeof saved === 'object' && !Array.isArray(saved) && Array.isArray(saved.log)) {
    for (const n of saved.log) {
     if (Number.isInteger(n) && n >= 0 && n < 6) log.add(n)
    }
   }
   return { id: t.id, title: t.title, note: t.note, art: t.art, progress: log.size + '/6' }
  })
 }

 function catalogD() {
  return booksD.map(([title, note, art], i) => {
   const key = (i ? 'petBookV6.' + i : 'petBookV4') + '.auto'
   const m = readJson(key)
   const valid = m && [0, 1].includes(m.route) && Number.isInteger(m.page) && m.page >= 0 && m.page < 6
   return { id: String(i), title, note, art, progress: ((valid ? m.page : -1) + 1) + '/6' }
  })
 }

 const homeThemes = themesC.map(t => ({
  id: t.id,
  name: t.title,
  tag: t.tag,
  mark: t.mark,
  art: t.art,
  skin: t.skin,
  bg: t.bg,
  fg: t.fg,
  routes: [{ place: t.place }]
 }))
 homeThemes._isHomeStub = true

 if (!window.petThemes || !window.petThemes.length) {
  window.petThemes = homeThemes
 }

 window.petHomeCatalog = {
  a: catalogA,
  b: catalogB,
  c: catalogC,
  d: catalogD,
  themes: homeThemes
 }

 window.petCatalog = window.petCatalog || {}
 for (const k of ['a', 'b', 'c', 'd']) {
  if (!window.petCatalog[k]) window.petCatalog[k] = window.petHomeCatalog[k]
 }
})()

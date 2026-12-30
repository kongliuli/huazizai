/**
 * 《随手归位》核心逻辑模块（纯 ES Module，可离线独立运行与 Node 单元测试）
 * 包含 10 个手工设计关卡、2D 分层遮挡判定、3 格暂存托盘、前置槽位解锁、
 * 垃圾桶、严格叠放顺序、严格左右镜像配对、倒计时、死锁检测、辅助道具与安全存储。
 */

export const TRAY_CAPACITY = 3;
export const STORAGE_KEY = 'huazizai.tidyUp.v1';

/**
 * 2D 边界框重叠判定（使用微小内边距避免视觉上紧邻的物品误判遮挡）
 */
export function boxesOverlap(a, b, pad = 1.1) {
  const ax1 = a.x + pad;
  const ay1 = a.y + pad;
  const ax2 = a.x + a.w - pad;
  const ay2 = a.y + a.h - pad;
  const bx1 = b.x + pad;
  const by1 = b.y + pad;
  const bx2 = b.x + b.w - pad;
  const by2 = b.y + b.h - pad;
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
}

/**
 * 快捷构造函数：物品与槽位
 */
function item(id, name, matchKey, art, x, y, w, h, layer, opts = {}) {
  return {
    id,
    name,
    matchKey,
    art,
    x,
    y,
    w,
    h,
    layer,
    rot: opts.rot ?? 0,
    isTrash: Boolean(opts.isTrash),
    color: opts.color || '',
    hintTag: opts.hintTag || '',
  };
}

function slot(id, label, matchKey, art, opts = {}) {
  return {
    id,
    label,
    matchKey,
    art,
    requiresSlot: opts.requiresSlot || null,
    group: opts.group || 'main',
    stackIndex: opts.stackIndex ?? 0,
    sizeClass: opts.sizeClass || 'md',
    mirror: opts.mirror || '',
    color: opts.color || '',
  };
}

/**
 * 10 个手工打造关卡（从第 2 关起难度陡升）
 */
export const LEVELS = [
  // =========================================================================
  // 第 1 关：清晨书桌（8 件，1–2 层，丝滑新手引导）
  // =========================================================================
  {
    id: 1,
    slug: 'morning-desk',
    title: '清晨书桌',
    subtitle: '把散落的文具归回桌面收纳格，先拿压在最上面的物件',
    theme: 'desk',
    maxLayer: 2,
    timeLimit: 0,
    hasTrash: false,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['分层遮挡', '3格暂存托盘'],
    slots: [
      slot('s1-notebook', '手账本', 'notebook', 'notebook'),
      slot('s1-pen', '钢笔', 'pen', 'pen'),
      slot('s1-mug', '马克杯', 'mug', 'mug'),
      slot('s1-glasses', '眼镜', 'glasses', 'glasses'),
      slot('s1-sticky', '便利贴', 'sticky', 'sticky'),
      slot('s1-clip', '长尾夹', 'clip', 'clip'),
      slot('s1-eraser', '橡皮擦', 'eraser', 'eraser'),
      slot('s1-ruler', '直尺', 'ruler', 'ruler'),
    ],
    items: [
      // Layer 1 (底层 4 件)
      item('i1-notebook', '手账本', 'notebook', 'notebook', 12, 16, 22, 28, 1, { rot: -4 }),
      item('i1-mug', '马克杯', 'mug', 'mug', 42, 14, 18, 24, 1, { rot: 3 }),
      item('i1-ruler', '直尺', 'ruler', 'ruler', 64, 52, 26, 12, 1, { rot: -8 }),
      item('i1-sticky', '便利贴', 'sticky', 'sticky', 18, 56, 18, 20, 1, { rot: 5 }),
      // Layer 2 (上层 4 件，部分轻压底层)
      item('i1-pen', '钢笔', 'pen', 'pen', 20, 26, 22, 10, 2, { rot: 14 }),
      item('i1-glasses', '眼镜', 'glasses', 'glasses', 48, 26, 22, 14, 2, { rot: -6 }),
      item('i1-eraser', '橡皮擦', 'eraser', 'eraser', 26, 62, 14, 12, 2, { rot: 10 }),
      item('i1-clip', '长尾夹', 'clip', 'clip', 70, 50, 14, 14, 2, { rot: -12 }),
    ],
  },

  // =========================================================================
  // 第 2 关：凌乱化妆包（14 件，3 层，难度陡升：相似口红/眉笔干扰 + 粉饼镜盒前置解锁 3 个内槽）
  // =========================================================================
  {
    id: 2,
    slug: 'makeup-pouch',
    title: '凌乱化妆包',
    subtitle: '先放回「镜盒底座」解锁 3 个内嵌槽位；留意细微不同的口红与眉笔！',
    theme: 'vanity',
    maxLayer: 3,
    timeLimit: 0,
    hasTrash: false,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['前置解锁槽位', '相似色号干扰', '3层叠压'],
    slots: [
      slot('s2-mirror', '镜盒底座', 'mirror-case', 'mirror-case', { group: 'prereq', sizeClass: 'lg' }),
      slot('s2-powder', '蜜粉饼', 'powder', 'powder', { requiresSlot: 's2-mirror', group: 'inner' }),
      slot('s2-blush', '腮红盘', 'blush', 'blush', { requiresSlot: 's2-mirror', group: 'inner' }),
      slot('s2-puff', '棉花粉扑', 'puff', 'puff', { requiresSlot: 's2-mirror', group: 'inner' }),
      slot('s2-lip-rose', '豆沙口红', 'lip-rose', 'lipstick', { color: '#d45d79' }),
      slot('s2-lip-berry', '莓果唇釉', 'lip-berry', 'lipgloss', { color: '#8f2d56' }),
      slot('s2-lip-coral', '珊瑚唇膏', 'lip-coral', 'lipbalm', { color: '#e87a5d' }),
      slot('s2-brow-thin', '极细眉笔', 'brow-thin', 'brow-thin'),
      slot('s2-brow-brush', '双头眉刷', 'brow-brush', 'brow-brush'),
      slot('s2-liner', '眼线液笔', 'eyeliner', 'eyeliner'),
      slot('s2-curler', '睫毛夹', 'curler', 'curler'),
      slot('s2-perfume', '小样香水', 'perfume', 'perfume'),
      slot('s2-clip', '无痕发夹', 'hairclip', 'hairclip'),
      slot('s2-comb', '气垫梳', 'comb', 'comb'),
    ],
    items: [
      // Layer 1 (底层 5 件)
      item('i2-mirror', '镜盒底座', 'mirror-case', 'mirror-case', 36, 30, 26, 26, 1, { rot: -3 }),
      item('i2-comb', '气垫梳', 'comb', 'comb', 10, 18, 18, 30, 1, { rot: 8 }),
      item('i2-perfume', '小样香水', 'perfume', 'perfume', 72, 16, 16, 24, 1, { rot: -5 }),
      item('i2-blush', '腮红盘', 'blush', 'blush', 14, 58, 18, 18, 1, { rot: 4 }),
      item('i2-powder', '蜜粉饼', 'powder', 'powder', 66, 56, 18, 18, 1, { rot: -6 }),
      // Layer 2 (中层 5 件)
      item('i2-puff', '棉花粉扑', 'puff', 'puff', 42, 36, 16, 16, 2, { rot: 6 }),
      item('i2-lip-rose', '豆沙口红', 'lip-rose', 'lipstick', 18, 28, 10, 20, 2, { rot: -14, color: '#d45d79' }),
      item('i2-lip-berry', '莓果唇釉', 'lip-berry', 'lipgloss', 70, 28, 10, 20, 2, { rot: 12, color: '#8f2d56' }),
      item('i2-curler', '睫毛夹', 'curler', 'curler', 20, 62, 16, 16, 2, { rot: -9 }),
      item('i2-lip-coral', '珊瑚唇膏', 'lip-coral', 'lipbalm', 62, 62, 10, 18, 2, { rot: 10, color: '#e87a5d' }),
      // Layer 3 (顶层 4 件)
      item('i2-brow-thin', '极细眉笔', 'brow-thin', 'brow-thin', 34, 34, 24, 7, 3, { rot: 16 }),
      item('i2-brow-brush', '双头眉刷', 'brow-brush', 'brow-brush', 44, 46, 24, 8, 3, { rot: -12 }),
      item('i2-liner', '眼线液笔', 'eyeliner', 'eyeliner', 14, 42, 22, 7, 3, { rot: 9 }),
      item('i2-clip', '无痕发夹', 'hairclip', 'hairclip', 68, 42, 16, 10, 3, { rot: -15 }),
    ],
  },

  // =========================================================================
  // 第 3 关：便利店补货台（16 件，3 层，引入垃圾桶：揉皱小票/包装袋 + 4 款相似易拉罐）
  // =========================================================================
  {
    id: 3,
    slug: 'konbini-shelf',
    title: '便利店补货台',
    subtitle: '把揉皱小票与空包装扔进垃圾桶，4 款口味易拉罐按罐型与色标精准归位',
    theme: 'store',
    maxLayer: 3,
    timeLimit: 0,
    hasTrash: true,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['垃圾桶分类', '4款相似易拉罐', '3层叠压'],
    slots: [
      slot('s3-can-cola', '经典可乐罐', 'can-cola', 'can-cola', { color: '#c83e37' }),
      slot('s3-can-zero', '无糖黑罐', 'can-zero', 'can-zero', { color: '#2b2d34' }),
      slot('s3-can-lemon', '青柠苏打罐', 'can-lemon', 'can-lemon', { color: '#5fa34d' }),
      slot('s3-can-peach', '白桃气泡罐', 'can-peach', 'can-peach', { color: '#e88da3' }),
      slot('s3-onigiri', '金枪鱼饭团', 'onigiri', 'onigiri'),
      slot('s3-sandwich', '鸡蛋三明治', 'sandwich', 'sandwich'),
      slot('s3-milk', '鲜奶盒', 'milk-carton', 'milk-carton'),
      slot('s3-ramen', '杯面', 'cup-noodle', 'cup-noodle'),
      slot('s3-chips', '薯片袋', 'chips', 'chips'),
      slot('s3-pocky', '饼干盒', 'biscuit', 'biscuit'),
      slot('s3-tea', '乌龙茶瓶', 'tea-bottle', 'tea-bottle'),
      slot('s3-gum', '薄荷糖盒', 'mint-box', 'mint-box'),
    ],
    items: [
      // Layer 1 (底层 6 件)
      item('i3-ramen', '杯面', 'cup-noodle', 'cup-noodle', 10, 14, 18, 22, 1, { rot: -4 }),
      item('i3-milk', '鲜奶盒', 'milk-carton', 'milk-carton', 34, 14, 16, 24, 1, { rot: 3 }),
      item('i3-tea', '乌龙茶瓶', 'tea-bottle', 'tea-bottle', 58, 12, 14, 26, 1, { rot: -5 }),
      item('i3-chips', '薯片袋', 'chips', 'chips', 76, 16, 18, 24, 1, { rot: 6 }),
      item('i3-sandwich', '鸡蛋三明治', 'sandwich', 'sandwich', 16, 54, 20, 20, 1, { rot: 5 }),
      item('i3-pocky', '饼干盒', 'biscuit', 'biscuit', 64, 54, 18, 24, 1, { rot: -7 }),
      // Layer 2 (中层 6 件：含 4 款相似罐)
      item('i3-can-cola', '经典可乐罐', 'can-cola', 'can-cola', 18, 26, 13, 20, 2, { rot: 8, color: '#c83e37' }),
      item('i3-can-zero', '无糖黑罐', 'can-zero', 'can-zero', 38, 28, 13, 20, 2, { rot: -6, color: '#2b2d34' }),
      item('i3-can-lemon', '青柠苏打罐', 'can-lemon', 'can-lemon', 56, 30, 13, 20, 2, { rot: 5, color: '#5fa34d' }),
      item('i3-can-peach', '白桃气泡罐', 'can-peach', 'can-peach', 74, 30, 13, 20, 2, { rot: -9, color: '#e88da3' }),
      item('i3-onigiri', '金枪鱼饭团', 'onigiri', 'onigiri', 38, 58, 18, 18, 2, { rot: -3 }),
      item('i3-gum', '薄荷糖盒', 'mint-box', 'mint-box', 68, 60, 14, 12, 2, { rot: 12 }),
      // Layer 3 (顶层 4 件垃圾，压在货品上)
      item('i3-trash-receipt1', '揉皱小票', 'trash', 'trash-receipt', 22, 34, 14, 14, 3, { isTrash: true, rot: 15 }),
      item('i3-trash-wrap1', '拆开的糖纸', 'trash', 'trash-wrapper', 44, 36, 15, 13, 3, { isTrash: true, rot: -18 }),
      item('i3-trash-receipt2', '废收据条', 'trash', 'trash-receipt', 62, 38, 14, 14, 3, { isTrash: true, rot: 22 }),
      item('i3-trash-wrap2', '空吸管袋', 'trash', 'trash-wrapper', 34, 62, 16, 12, 3, { isTrash: true, rot: -11 }),
    ],
  },

  // =========================================================================
  // 第 4 关：工位数据线地狱（18 件，4 层，键盘/鼠标垫重度遮挡 + 微型 USB/接收器干扰）
  // =========================================================================
  {
    id: 4,
    slug: 'cable-hell',
    title: '工位数据线地狱',
    subtitle: '键盘与鼠标垫底下压着一堆细小配件，小心分辨 Type-C、USB-A 与无线接收器',
    theme: 'tech',
    maxLayer: 4,
    timeLimit: 0,
    hasTrash: false,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['4层重度遮挡', '微型接口干扰'],
    slots: [
      slot('s4-keyboard', '机械键盘', 'keyboard', 'keyboard', { sizeClass: 'lg' }),
      slot('s4-mousepad', '大号鼠标垫', 'mousepad', 'mousepad', { sizeClass: 'lg' }),
      slot('s4-mouse', '无线鼠标', 'mouse', 'mouse'),
      slot('s4-headset', '头戴耳机', 'headset', 'headset'),
      slot('s4-hub', '扩展坞', 'usb-hub', 'usb-hub'),
      slot('s4-ssd', '移动硬盘', 'ssd', 'ssd'),
      slot('s4-cable-c', 'Type-C 线', 'cable-c', 'cable-c'),
      slot('s4-cable-l', '闪电快充线', 'cable-l', 'cable-l'),
      slot('s4-cable-hdmi', 'HDMI 视频线', 'cable-hdmi', 'cable-hdmi'),
      slot('s4-dongle-a', '2.4G 接收器', 'dongle-24g', 'dongle-24g'),
      slot('s4-dongle-u', '金属 U 盘', 'usb-drive', 'usb-drive'),
      slot('s4-sd', 'SD 存储卡', 'sd-card', 'sd-card'),
      slot('s4-adapter', '氮化镓插头', 'charger', 'charger'),
      slot('s4-earbuds', '降噪耳机盒', 'earbuds', 'earbuds'),
      slot('s4-stand', '手机支架', 'phone-stand', 'phone-stand'),
      slot('s4-watch', '手表充电饼', 'watch-puck', 'watch-puck'),
      slot('s4-cap', '备用键帽', 'keycap', 'keycap'),
      slot('s4-velcro', '理线魔术贴', 'velcro', 'velcro'),
    ],
    items: [
      // Layer 1 (最底层 6 件：微型配件藏在大件下)
      item('i4-dongle-a', '2.4G 接收器', 'dongle-24g', 'dongle-24g', 20, 28, 10, 12, 1, { rot: 6 }),
      item('i4-dongle-u', '金属 U 盘', 'usb-drive', 'usb-drive', 36, 30, 11, 14, 1, { rot: -10 }),
      item('i4-sd', 'SD 存储卡', 'sd-card', 'sd-card', 58, 28, 11, 13, 1, { rot: 8 }),
      item('i4-cap', '备用键帽', 'keycap', 'keycap', 72, 32, 11, 11, 1, { rot: -5 }),
      item('i4-velcro', '理线魔术贴', 'velcro', 'velcro', 26, 62, 14, 10, 1, { rot: 12 }),
      item('i4-watch', '手表充电饼', 'watch-puck', 'watch-puck', 62, 62, 14, 14, 1, { rot: -6 }),
      // Layer 2 (第 2 层 5 件：大号鼠标垫、扩展坞、硬盘、线材)
      item('i4-mousepad', '大号鼠标垫', 'mousepad', 'mousepad', 52, 22, 34, 28, 2, { rot: 2 }),
      item('i4-hub', '扩展坞', 'usb-hub', 'usb-hub', 14, 54, 22, 14, 2, { rot: -4 }),
      item('i4-ssd', '移动硬盘', 'ssd', 'ssd', 56, 56, 20, 16, 2, { rot: 5 }),
      item('i4-cable-c', 'Type-C 线', 'cable-c', 'cable-c', 16, 22, 18, 18, 2, { rot: -8 }),
      item('i4-cable-l', '闪电快充线', 'cable-l', 'cable-l', 34, 24, 18, 18, 2, { rot: 11 }),
      // Layer 3 (第 3 层 4 件：机械键盘重压左侧 + 耳机/插头)
      item('i4-keyboard', '机械键盘', 'keyboard', 'keyboard', 12, 24, 38, 18, 3, { rot: -3 }),
      item('i4-headset', '头戴耳机', 'headset', 'headset', 60, 20, 24, 24, 3, { rot: 7 }),
      item('i4-adapter', '氮化镓插头', 'charger', 'charger', 20, 56, 15, 16, 3, { rot: -9 }),
      item('i4-cable-hdmi', 'HDMI 视频线', 'cable-hdmi', 'cable-hdmi', 58, 54, 20, 18, 3, { rot: 6 }),
      // Layer 4 (最顶层 3 件)
      item('i4-mouse', '无线鼠标', 'mouse', 'mouse', 64, 28, 15, 20, 4, { rot: -8 }),
      item('i4-earbuds', '降噪耳机盒', 'earbuds', 'earbuds', 24, 28, 15, 14, 4, { rot: 10 }),
      item('i4-stand', '手机支架', 'phone-stand', 'phone-stand', 38, 54, 16, 18, 4, { rot: -5 }),
    ],
  },

  // =========================================================================
  // 第 5 关：周末野餐篮（20 件，4 层，野餐垫前置解锁餐食/餐盘槽 + 垃圾周转）
  // =========================================================================
  {
    id: 5,
    slug: 'picnic-basket',
    title: '周末野餐篮',
    subtitle: '先铺好「格纹野餐垫」解锁 4 个餐食位，同时腾出托盘清走果皮与包装纸',
    theme: 'picnic',
    maxLayer: 4,
    timeLimit: 0,
    hasTrash: true,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['野餐垫前置解锁', '垃圾周转', '4层叠压'],
    slots: [
      slot('s5-mat', '格纹野餐垫', 'picnic-mat', 'picnic-mat', { group: 'prereq', sizeClass: 'lg' }),
      slot('s5-plate', '木纹餐盘', 'wood-plate', 'wood-plate', { requiresSlot: 's5-mat', group: 'inner' }),
      slot('s5-croissant', '牛角可颂', 'croissant', 'croissant', { requiresSlot: 's5-mat', group: 'inner' }),
      slot('s5-berry', '草莓盒', 'strawberry', 'strawberry', { requiresSlot: 's5-mat', group: 'inner' }),
      slot('s5-juice', '橙汁瓶', 'juice-bottle', 'juice-bottle', { requiresSlot: 's5-mat', group: 'inner' }),
      slot('s5-thermos', '保温壶', 'thermos', 'thermos'),
      slot('s5-cup-a', '珐琅杯', 'enamel-cup', 'enamel-cup'),
      slot('s5-fork', '餐叉', 'fork', 'fork'),
      slot('s5-knife', '黄油刀', 'butter-knife', 'butter-knife'),
      slot('s5-napkin', '亚麻餐巾', 'napkin', 'napkin'),
      slot('s5-jam', '果酱罐', 'jam-jar', 'jam-jar'),
      slot('s5-camera', '胶片相机', 'film-camera', 'film-camera'),
      slot('s5-hat', '草编遮阳帽', 'sun-hat', 'sun-hat'),
      slot('s5-sunglass', '复古墨镜', 'sunglasses', 'sunglasses'),
      slot('s5-speaker', '迷你音箱', 'speaker', 'speaker'),
      slot('s5-apple', '红苹果', 'apple', 'apple'),
    ],
    items: [
      // Layer 1 (底层 5 件：野餐垫藏在深层，逼玩家先清上层并管理托盘)
      item('i5-mat', '格纹野餐垫', 'picnic-mat', 'picnic-mat', 34, 24, 30, 28, 1, { rot: -2 }),
      item('i5-thermos', '保温壶', 'thermos', 'thermos', 10, 16, 15, 26, 1, { rot: 5 }),
      item('i5-camera', '胶片相机', 'film-camera', 'film-camera', 72, 18, 20, 16, 1, { rot: -6 }),
      item('i5-napkin', '亚麻餐巾', 'napkin', 'napkin', 12, 56, 20, 18, 1, { rot: 4 }),
      item('i5-speaker', '迷你音箱', 'speaker', 'speaker', 70, 56, 18, 16, 1, { rot: -5 }),
      // Layer 2 (第 2 层 6 件)
      item('i5-plate', '木纹餐盘', 'wood-plate', 'wood-plate', 38, 28, 20, 20, 2, { rot: 3 }),
      item('i5-croissant', '牛角可颂', 'croissant', 'croissant', 14, 26, 18, 14, 2, { rot: -10 }),
      item('i5-berry', '草莓盒', 'strawberry', 'strawberry', 68, 26, 18, 16, 2, { rot: 7 }),
      item('i5-juice', '橙汁瓶', 'juice-bottle', 'juice-bottle', 18, 58, 13, 22, 2, { rot: -4 }),
      item('i5-jam', '果酱罐', 'jam-jar', 'jam-jar', 44, 58, 15, 16, 2, { rot: 6 }),
      item('i5-cup-a', '珐琅杯', 'enamel-cup', 'enamel-cup', 66, 58, 16, 16, 2, { rot: -8 }),
      // Layer 3 (第 3 层 5 件)
      item('i5-hat', '草编遮阳帽', 'sun-hat', 'sun-hat', 36, 24, 24, 20, 3, { rot: 8 }),
      item('i5-fork', '餐叉', 'fork', 'fork', 14, 34, 18, 8, 3, { rot: 14 }),
      item('i5-knife', '黄油刀', 'butter-knife', 'butter-knife', 66, 36, 18, 8, 3, { rot: -12 }),
      item('i5-apple', '红苹果', 'apple', 'apple', 44, 54, 15, 15, 3, { rot: 5 }),
      item('i5-trash-peel1', '橘子皮纸团', 'trash', 'trash-peel', 22, 62, 14, 13, 3, { isTrash: true, rot: 18 }),
      // Layer 4 (第 4 层 4 件：墨镜 + 3 个垃圾压顶)
      item('i5-sunglass', '复古墨镜', 'sunglasses', 'sunglasses', 40, 28, 20, 11, 4, { rot: -7 }),
      item('i5-trash-wrap1', '油纸袋', 'trash', 'trash-wrapper', 16, 28, 15, 14, 4, { isTrash: true, rot: -15 }),
      item('i5-trash-wrap2', '空果冻壳', 'trash', 'trash-wrapper', 70, 30, 14, 13, 4, { isTrash: true, rot: 12 }),
      item('i5-trash-peel2', '餐巾废纸', 'trash', 'trash-receipt', 46, 58, 14, 13, 4, { isTrash: true, rot: -20 }),
    ],
  },

  // =========================================================================
  // 第 6 关：凌晨冰箱保鲜层（22 件，4 层，90s 倒计时 + 蛋盒前置 + 瓶身高度精准匹配）
  // =========================================================================
  {
    id: 6,
    slug: 'midnight-fridge',
    title: '凌晨冰箱保鲜层',
    subtitle: '90 秒限时补货！先放「蛋盒托盘」解锁 3 枚鸡蛋槽，并按高/中/矮匹配瓶子高度',
    theme: 'fridge',
    maxLayer: 4,
    timeLimit: 90,
    hasTrash: false,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['90s 倒计时', '蛋盒前置解锁', '瓶高精准匹配'],
    slots: [
      slot('s6-egg-tray', '鸡蛋托盒', 'egg-carton', 'egg-carton', { group: 'prereq', sizeClass: 'lg' }),
      slot('s6-egg-1', '鸡蛋 A', 'egg', 'egg', { requiresSlot: 's6-egg-tray', group: 'inner' }),
      slot('s6-egg-2', '鸡蛋 B', 'egg', 'egg', { requiresSlot: 's6-egg-tray', group: 'inner' }),
      slot('s6-egg-3', '鸡蛋 C', 'egg', 'egg', { requiresSlot: 's6-egg-tray', group: 'inner' }),
      slot('s6-bottle-tall', '高瓶气泡水', 'bottle-tall', 'bottle-tall', { sizeClass: 'tall' }),
      slot('s6-bottle-mid', '中瓶冷萃', 'bottle-mid', 'bottle-mid', { sizeClass: 'mid' }),
      slot('s6-bottle-short', '矮瓶酸奶', 'bottle-short', 'bottle-short', { sizeClass: 'short' }),
      slot('s6-milk', '鲜奶盒', 'milk-carton', 'milk-carton'),
      slot('s6-butter', '黄油块', 'butter', 'butter'),
      slot('s6-cheese', '三角芝士', 'cheese', 'cheese'),
      slot('s6-yogurt', '果粒酸奶杯', 'yogurt-cup', 'yogurt-cup'),
      slot('s6-tofu', '内酯豆腐', 'tofu', 'tofu'),
      slot('s6-broccoli', '西兰花', 'broccoli', 'broccoli'),
      slot('s6-carrot', '胡萝卜', 'carrot', 'carrot'),
      slot('s6-tomato', '小番茄盒', 'tomato-box', 'tomato-box'),
      slot('s6-lemon', '黄柠檬', 'lemon', 'lemon'),
      slot('s6-avocado', '牛油果', 'avocado', 'avocado'),
      slot('s6-pudding', '焦糖布丁', 'pudding', 'pudding'),
      slot('s6-jam', '蓝莓酱', 'jam-jar', 'jam-jar'),
      slot('s6-kimchi', '泡菜罐', 'kimchi-jar', 'kimchi-jar'),
      slot('s6-icepack', '冰袋', 'icepack', 'icepack'),
      slot('s6-sauce', '沙拉酱', 'sauce-squeeze', 'sauce-squeeze'),
    ],
    items: [
      // Layer 1 (底层 6 件)
      item('i6-egg-tray', '鸡蛋托盒', 'egg-carton', 'egg-carton', 34, 24, 28, 22, 1, { rot: -2 }),
      item('i6-bottle-tall', '高瓶气泡水', 'bottle-tall', 'bottle-tall', 10, 14, 12, 30, 1, { rot: 4 }),
      item('i6-milk', '鲜奶盒', 'milk-carton', 'milk-carton', 74, 14, 16, 24, 1, { rot: -4 }),
      item('i6-tofu', '内酯豆腐', 'tofu', 'tofu', 12, 56, 18, 16, 1, { rot: 3 }),
      item('i6-tomato', '小番茄盒', 'tomato-box', 'tomato-box', 40, 56, 20, 18, 1, { rot: -5 }),
      item('i6-kimchi', '泡菜罐', 'kimchi-jar', 'kimchi-jar', 70, 54, 18, 20, 1, { rot: 6 }),
      // Layer 2 (第 2 层 6 件)
      item('i6-bottle-mid', '中瓶冷萃', 'bottle-mid', 'bottle-mid', 16, 24, 12, 24, 2, { rot: -6 }),
      item('i6-bottle-short', '矮瓶酸奶', 'bottle-short', 'bottle-short', 70, 26, 12, 18, 2, { rot: 8 }),
      item('i6-butter', '黄油块', 'butter', 'butter', 36, 30, 16, 12, 2, { rot: 5 }),
      item('i6-broccoli', '西兰花', 'broccoli', 'broccoli', 18, 56, 16, 16, 2, { rot: -7 }),
      item('i6-carrot', '胡萝卜', 'carrot', 'carrot', 44, 58, 20, 12, 2, { rot: 10 }),
      item('i6-icepack', '冰袋', 'icepack', 'icepack', 68, 58, 18, 14, 2, { rot: -4 }),
      // Layer 3 (第 3 层 6 件)
      item('i6-egg-1', '鸡蛋', 'egg', 'egg', 38, 26, 11, 14, 3, { rot: 8 }),
      item('i6-egg-2', '鸡蛋', 'egg', 'egg', 50, 28, 11, 14, 3, { rot: -10 }),
      item('i6-cheese', '三角芝士', 'cheese', 'cheese', 16, 30, 16, 14, 3, { rot: 6 }),
      item('i6-yogurt', '果粒酸奶杯', 'yogurt-cup', 'yogurt-cup', 68, 30, 15, 16, 3, { rot: -8 }),
      item('i6-avocado', '牛油果', 'avocado', 'avocado', 22, 58, 14, 16, 3, { rot: 12 }),
      item('i6-sauce', '沙拉酱', 'sauce-squeeze', 'sauce-squeeze', 64, 56, 14, 20, 3, { rot: -6 }),
      // Layer 4 (第 4 层 4 件)
      item('i6-egg-3', '鸡蛋', 'egg', 'egg', 44, 56, 11, 14, 4, { rot: -5 }),
      item('i6-lemon', '黄柠檬', 'lemon', 'lemon', 20, 34, 14, 12, 4, { rot: 14 }),
      item('i6-pudding', '焦糖布丁', 'pudding', 'pudding', 68, 34, 15, 14, 4, { rot: 5 }),
      item('i6-jam', '蓝莓酱', 'jam-jar', 'jam-jar', 46, 28, 15, 16, 4, { rot: -9 }),
    ],
  },

  // =========================================================================
  // 第 7 关：手账贴纸大乱斗（24 件，5 层深叠 + 相似胶带/印章 + 离型底纸垃圾）
  // =========================================================================
  {
    id: 7,
    slug: 'journal-stickers',
    title: '手账贴纸大乱斗',
    subtitle: '5 层超高贴纸堆！区分花色纸胶带与印章轮廓，顺手扔掉撕剩的离型底纸',
    theme: 'craft',
    maxLayer: 5,
    timeLimit: 0,
    hasTrash: true,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['5层深叠', '相似胶带/印章', '离型底纸垃圾'],
    slots: [
      slot('s7-tape-stripe', '条纹胶带', 'tape-stripe', 'tape-stripe', { color: '#4f7cac' }),
      slot('s7-tape-dot', '波点胶带', 'tape-dot', 'tape-dot', { color: '#e07a5f' }),
      slot('s7-tape-check', '格纹胶带', 'tape-check', 'tape-check', { color: '#6b9080' }),
      slot('s7-stamp-cat', '猫爪印章', 'stamp-cat', 'stamp-cat'),
      slot('s7-stamp-star', '星星印章', 'stamp-star', 'stamp-star'),
      slot('s7-stamp-date', '日期印章', 'stamp-date', 'stamp-date'),
      slot('s7-inkpad', '复古印泥', 'inkpad', 'inkpad'),
      slot('s7-scissors', '手账剪刀', 'scissors', 'scissors'),
      slot('s7-tweezer', '弯头镊子', 'tweezer', 'tweezer'),
      slot('s7-cutter', '点点胶', 'glue-tape', 'glue-tape'),
      slot('s7-brush-a', '樱粉彩笔', 'marker-pink', 'marker', { color: '#e5989b' }),
      slot('s7-brush-b', '薄荷彩笔', 'marker-mint', 'marker', { color: '#52b788' }),
      slot('s7-sticker-bear', '小熊贴纸', 'sticker-bear', 'sticker-bear'),
      slot('s7-sticker-cloud', '云朵贴纸', 'sticker-cloud', 'sticker-cloud'),
      slot('s7-sticker-flower', '雏菊贴纸', 'sticker-flower', 'sticker-flower'),
      slot('s7-wax', '火漆印章', 'wax-seal', 'wax-seal'),
      slot('s7-clip-gold', '黄铜书签夹', 'brass-clip', 'brass-clip'),
      slot('s7-envelope', '牛皮纸信封', 'envelope', 'envelope'),
      slot('s7-postage', '邮票贴纸', 'postage', 'postage'),
      slot('s7-notebook', '活页本芯', 'notebook', 'notebook'),
    ],
    items: [
      // Layer 1 (底层 5 件)
      item('i7-notebook', '活页本芯', 'notebook', 'notebook', 34, 24, 26, 28, 1, { rot: -3 }),
      item('i7-envelope', '牛皮纸信封', 'envelope', 'envelope', 10, 20, 22, 18, 1, { rot: 6 }),
      item('i7-inkpad', '复古印泥', 'inkpad', 'inkpad', 70, 18, 18, 18, 1, { rot: -5 }),
      item('i7-scissors', '手账剪刀', 'scissors', 'scissors', 12, 56, 22, 16, 1, { rot: -10 }),
      item('i7-cutter', '点点胶', 'glue-tape', 'glue-tape', 68, 56, 18, 14, 1, { rot: 7 }),
      // Layer 2 (第 2 层 5 件)
      item('i7-tape-stripe', '条纹胶带', 'tape-stripe', 'tape-stripe', 36, 28, 16, 16, 2, { rot: 5, color: '#4f7cac' }),
      item('i7-tape-dot', '波点胶带', 'tape-dot', 'tape-dot', 14, 26, 16, 16, 2, { rot: -8, color: '#e07a5f' }),
      item('i7-tape-check', '格纹胶带', 'tape-check', 'tape-check', 68, 26, 16, 16, 2, { rot: 9, color: '#6b9080' }),
      item('i7-stamp-cat', '猫爪印章', 'stamp-cat', 'stamp-cat', 18, 56, 16, 16, 2, { rot: 4 }),
      item('i7-stamp-star', '星星印章', 'stamp-star', 'stamp-star', 66, 56, 16, 16, 2, { rot: -6 }),
      // Layer 3 (第 3 层 5 件)
      item('i7-stamp-date', '日期印章', 'stamp-date', 'stamp-date', 40, 32, 16, 16, 3, { rot: -7 }),
      item('i7-brush-a', '樱粉彩笔', 'marker-pink', 'marker', 16, 30, 22, 8, 3, { rot: 12, color: '#e5989b' }),
      item('i7-brush-b', '薄荷彩笔', 'marker-mint', 'marker', 62, 30, 22, 8, 3, { rot: -11, color: '#52b788' }),
      item('i7-wax', '火漆印章', 'wax-seal', 'wax-seal', 22, 58, 14, 18, 3, { rot: -4 }),
      item('i7-tweezer', '弯头镊子', 'tweezer', 'tweezer', 62, 60, 20, 9, 3, { rot: 15 }),
      // Layer 4 (第 4 层 5 件)
      item('i7-sticker-bear', '小熊贴纸', 'sticker-bear', 'sticker-bear', 42, 30, 15, 16, 4, { rot: 8 }),
      item('i7-sticker-cloud', '云朵贴纸', 'sticker-cloud', 'sticker-cloud', 18, 32, 16, 12, 4, { rot: -6 }),
      item('i7-sticker-flower', '雏菊贴纸', 'sticker-flower', 'sticker-flower', 66, 32, 15, 15, 4, { rot: 11 }),
      item('i7-postage', '邮票贴纸', 'postage', 'postage', 40, 56, 15, 16, 4, { rot: -5 }),
      item('i7-clip-gold', '黄铜书签夹', 'brass-clip', 'brass-clip', 66, 58, 14, 14, 4, { rot: 9 }),
      // Layer 5 (第 5 层顶层 4 件：离型底纸垃圾压在最高层)
      item('i7-trash-back1', '废弃离型纸', 'trash', 'trash-backing', 42, 32, 16, 14, 5, { isTrash: true, rot: -14 }),
      item('i7-trash-back2', '撕剩贴纸边', 'trash', 'trash-backing', 20, 34, 15, 13, 5, { isTrash: true, rot: 16 }),
      item('i7-trash-back3', '胶带离型纸', 'trash', 'trash-backing', 66, 34, 15, 13, 5, { isTrash: true, rot: -18 }),
      item('i7-trash-back4', '碎纸屑条', 'trash', 'trash-receipt', 42, 58, 15, 13, 5, { isTrash: true, rot: 12 }),
    ],
  },

  // =========================================================================
  // 第 8 关：猫主子打翻的玄关（24 件，5 层，严格左右镜像拖鞋/卡片配对 + 快递盒遮挡 + 禁用提示）
  // =========================================================================
  {
    id: 8,
    slug: 'cat-entryway',
    title: '猫主子打翻的玄关',
    subtitle: '本关禁用提示！看清拖鞋与门禁卡的「左 / 右」镜像朝向，拆开快递盒堆归位',
    theme: 'entryway',
    maxLayer: 5,
    timeLimit: 0,
    hasTrash: false,
    noHint: true,
    assists: { returnMax: 1, hintMax: 0 },
    mechanics: ['严格左右镜像配对', '快递盒深叠', '禁用提示'],
    slots: [
      slot('s8-slipper-l', '居家拖鞋(左)', 'slipper-home-l', 'slipper-l', { mirror: 'L', color: '#d98a6c' }),
      slot('s8-slipper-r', '居家拖鞋(右)', 'slipper-home-r', 'slipper-r', { mirror: 'R', color: '#d98a6c' }),
      slot('s8-guest-l', '客用拖鞋(左)', 'slipper-guest-l', 'slipper-l', { mirror: 'L', color: '#6b8e9b' }),
      slot('s8-guest-r', '客用拖鞋(右)', 'slipper-guest-r', 'slipper-r', { mirror: 'R', color: '#6b8e9b' }),
      slot('s8-card-l', '门禁卡(左缺口)', 'card-l', 'card-l', { mirror: 'L' }),
      slot('s8-card-r', '公交卡(右缺口)', 'card-r', 'card-r', { mirror: 'R' }),
      slot('s8-glove-l', '针织手套(左)', 'glove-l', 'glove-l', { mirror: 'L' }),
      slot('s8-glove-r', '针织手套(右)', 'glove-r', 'glove-r', { mirror: 'R' }),
      slot('s8-parcel-lg', '大快递盒', 'parcel-lg', 'parcel-lg', { sizeClass: 'lg' }),
      slot('s8-parcel-sm', '小快递盒', 'parcel-sm', 'parcel-sm'),
      slot('s8-keys', '钥匙串', 'keys', 'keys'),
      slot('s8-umbrella', '折叠伞', 'umbrella', 'umbrella'),
      slot('s8-shoehorn', '鞋拔子', 'shoehorn', 'shoehorn'),
      slot('s8-lint', '粘毛滚筒', 'lint-roller', 'lint-roller'),
      slot('s8-leash', '牵引绳', 'leash', 'leash'),
      slot('s8-bell', '逗猫铃铛', 'cat-toy', 'cat-toy'),
      slot('s8-spray', '酒精喷雾', 'spray', 'spray'),
      slot('s8-mask', '口罩盒', 'mask-box', 'mask-box'),
      slot('s8-totebag', '帆布袋', 'totebag', 'totebag'),
      slot('s8-cap', '棒球帽', 'baseball-cap', 'baseball-cap'),
      slot('s8-glasses', '防风镜', 'glasses', 'glasses'),
      slot('s8-coin', '零钱包', 'coin-pouch', 'coin-pouch'),
      slot('s8-knife', '拆箱美工刀', 'box-cutter', 'box-cutter'),
      slot('s8-tag', '猫咪名牌', 'cat-tag', 'cat-tag'),
    ],
    items: [
      // Layer 1 (底层 5 件)
      item('i8-slipper-l', '居家拖鞋(左)', 'slipper-home-l', 'slipper-l', 14, 22, 16, 24, 1, { rot: -8, color: '#d98a6c' }),
      item('i8-slipper-r', '居家拖鞋(右)', 'slipper-home-r', 'slipper-r', 40, 22, 16, 24, 1, { rot: 10, color: '#d98a6c' }),
      item('i8-totebag', '帆布袋', 'totebag', 'totebag', 68, 20, 20, 24, 1, { rot: -5 }),
      item('i8-umbrella', '折叠伞', 'umbrella', 'umbrella', 12, 58, 24, 12, 1, { rot: 6 }),
      item('i8-mask', '口罩盒', 'mask-box', 'mask-box', 64, 56, 22, 16, 1, { rot: -4 }),
      // Layer 2 (第 2 层 5 件)
      item('i8-guest-l', '客用拖鞋(左)', 'slipper-guest-l', 'slipper-l', 16, 26, 16, 24, 2, { rot: 6, color: '#6b8e9b' }),
      item('i8-guest-r', '客用拖鞋(右)', 'slipper-guest-r', 'slipper-r', 42, 26, 16, 24, 2, { rot: -7, color: '#6b8e9b' }),
      item('i8-shoehorn', '鞋拔子', 'shoehorn', 'shoehorn', 68, 26, 12, 26, 2, { rot: 12 }),
      item('i8-lint', '粘毛滚筒', 'lint-roller', 'lint-roller', 18, 56, 18, 18, 2, { rot: -9 }),
      item('i8-leash', '牵引绳', 'leash', 'leash', 64, 58, 20, 16, 2, { rot: 8 }),
      // Layer 3 (第 3 层 5 件：大快递盒重压中间)
      item('i8-parcel-lg', '大快递盒', 'parcel-lg', 'parcel-lg', 34, 22, 28, 24, 3, { rot: -3 }),
      item('i8-glove-l', '针织手套(左)', 'glove-l', 'glove-l', 14, 30, 15, 18, 3, { rot: -12 }),
      item('i8-glove-r', '针织手套(右)', 'glove-r', 'glove-r', 68, 28, 15, 18, 3, { rot: 11 }),
      item('i8-spray', '酒精喷雾', 'spray', 'spray', 22, 58, 13, 20, 3, { rot: 5 }),
      item('i8-cap', '棒球帽', 'baseball-cap', 'baseball-cap', 62, 56, 20, 16, 3, { rot: -6 }),
      // Layer 4 (第 4 层 5 件)
      item('i8-parcel-sm', '小快递盒', 'parcel-sm', 'parcel-sm', 40, 26, 20, 18, 4, { rot: 6 }),
      item('i8-card-l', '门禁卡(左缺口)', 'card-l', 'card-l', 16, 34, 16, 11, 4, { rot: 9 }),
      item('i8-card-r', '公交卡(右缺口)', 'card-r', 'card-r', 66, 32, 16, 11, 4, { rot: -10 }),
      item('i8-keys', '钥匙串', 'keys', 'keys', 24, 60, 16, 14, 4, { rot: -14 }),
      item('i8-coin', '零钱包', 'coin-pouch', 'coin-pouch', 64, 58, 16, 14, 4, { rot: 7 }),
      // Layer 5 (第 5 层 4 件：猫玩具/美工刀压在最上面)
      item('i8-bell', '逗猫铃铛', 'cat-toy', 'cat-toy', 44, 28, 14, 14, 5, { rot: 15 }),
      item('i8-knife', '拆箱美工刀', 'box-cutter', 'box-cutter', 18, 36, 18, 8, 5, { rot: -8 }),
      item('i8-glasses', '防风镜', 'glasses', 'glasses', 64, 34, 20, 12, 5, { rot: 6 }),
      item('i8-tag', '猫咪名牌', 'cat-tag', 'cat-tag', 46, 58, 14, 14, 5, { rot: -11 }),
    ],
  },

  // =========================================================================
  // 第 9 关：深夜厨房水槽台（26 件，5 层，严格大->中->小碗叠放顺序 + 80s 倒计时）
  // =========================================================================
  {
    id: 9,
    slug: 'midnight-kitchen',
    title: '深夜厨房水槽台',
    subtitle: '80 秒限时沥水收纳！汤碗与餐盘均须严格按「大 → 中 → 小」依次叠放',
    theme: 'kitchen',
    maxLayer: 5,
    timeLimit: 80,
    hasTrash: false,
    noHint: false,
    assists: { returnMax: 1, hintMax: 1 },
    mechanics: ['严格大→中→小叠放', '80s 倒计时', '5层叠压'],
    slots: [
      // 叠放组 1：大碗 -> 中碗 -> 小碗
      slot('s9-bowl-lg', '大号汤碗(底层)', 'bowl-lg', 'bowl-lg', { group: 'stack-bowl', stackIndex: 1, sizeClass: 'lg' }),
      slot('s9-bowl-md', '中号饭碗(中层)', 'bowl-md', 'bowl-md', { requiresSlot: 's9-bowl-lg', group: 'stack-bowl', stackIndex: 2, sizeClass: 'md' }),
      slot('s9-bowl-sm', '小号蘸料碗(顶层)', 'bowl-sm', 'bowl-sm', { requiresSlot: 's9-bowl-md', group: 'stack-bowl', stackIndex: 3, sizeClass: 'sm' }),
      // 叠放组 2：大盘 -> 中盘 -> 小碟
      slot('s9-plate-lg', '大号主菜盘(底层)', 'plate-lg', 'plate-lg', { group: 'stack-plate', stackIndex: 1, sizeClass: 'lg' }),
      slot('s9-plate-md', '中号甜品盘(中层)', 'plate-md', 'plate-md', { requiresSlot: 's9-plate-lg', group: 'stack-plate', stackIndex: 2, sizeClass: 'md' }),
      slot('s9-plate-sm', '小号酱油碟(顶层)', 'plate-sm', 'plate-sm', { requiresSlot: 's9-plate-md', group: 'stack-plate', stackIndex: 3, sizeClass: 'sm' }),
      // 其余厨具 20 件
      slot('s9-pan', '平底煎锅', 'pan', 'pan'),
      slot('s9-pot', '奶锅', 'milk-pot', 'milk-pot'),
      slot('s9-ladle', '不锈钢汤勺', 'ladle', 'ladle'),
      slot('s9-spatula', '硅胶锅铲', 'spatula', 'spatula'),
      slot('s9-whisk', '打蛋器', 'whisk', 'whisk'),
      slot('s9-chopsticks', '木筷一对', 'chopsticks', 'chopsticks'),
      slot('s9-spoon', '陶瓷调羹', 'spoon', 'spoon'),
      slot('s9-fork', '不锈钢叉', 'fork', 'fork'),
      slot('s9-knife', '水果刀', 'butter-knife', 'butter-knife'),
      slot('s9-peeler', '削皮器', 'peeler', 'peeler'),
      slot('s9-sponge', '洗碗海绵', 'sponge', 'sponge'),
      slot('s9-soap', '洗洁精瓶', 'dish-soap', 'dish-soap'),
      slot('s9-mug', '玻璃水杯', 'glass-cup', 'glass-cup'),
      slot('s9-teacup', '陶瓷茶杯', 'enamel-cup', 'enamel-cup'),
      slot('s9-board', '迷你砧板', 'cutting-board', 'cutting-board'),
      slot('s9-timer', '厨房计时器', 'kitchen-timer', 'kitchen-timer'),
      slot('s9-salt', '盐罐', 'salt-shaker', 'salt-shaker'),
      slot('s9-pepper', '胡椒研磨瓶', 'pepper-mill', 'pepper-mill'),
      slot('s9-mitt', '隔热手套', 'oven-mitt', 'oven-mitt'),
      slot('s9-towel', '擦碗巾', 'napkin', 'napkin'),
    ],
    items: [
      // Layer 1 (底层 6 件：大碗和大盘在底层，需要合理腾挪)
      item('i9-bowl-lg', '大号汤碗', 'bowl-lg', 'bowl-lg', 14, 18, 22, 20, 1, { rot: -3 }),
      item('i9-plate-lg', '大号主菜盘', 'plate-lg', 'plate-lg', 42, 16, 24, 24, 1, { rot: 4 }),
      item('i9-pan', '平底煎锅', 'pan', 'pan', 70, 18, 22, 26, 1, { rot: -6 }),
      item('i9-board', '迷你砧板', 'cutting-board', 'cutting-board', 12, 54, 24, 20, 1, { rot: 5 }),
      item('i9-pot', '奶锅', 'milk-pot', 'milk-pot', 44, 54, 22, 20, 1, { rot: -4 }),
      item('i9-towel', '擦碗巾', 'napkin', 'napkin', 70, 56, 20, 18, 1, { rot: 7 }),
      // Layer 2 (第 2 层 6 件)
      item('i9-bowl-md', '中号饭碗', 'bowl-md', 'bowl-md', 16, 22, 18, 16, 2, { rot: 6 }),
      item('i9-plate-md', '中号甜品盘', 'plate-md', 'plate-md', 44, 20, 20, 20, 2, { rot: -5 }),
      item('i9-soap', '洗洁精瓶', 'dish-soap', 'dish-soap', 72, 22, 14, 22, 2, { rot: 4 }),
      item('i9-mitt', '隔热手套', 'oven-mitt', 'oven-mitt', 16, 56, 18, 18, 2, { rot: -8 }),
      item('i9-mug', '玻璃水杯', 'glass-cup', 'glass-cup', 46, 56, 14, 18, 2, { rot: 5 }),
      item('i9-teacup', '陶瓷茶杯', 'enamel-cup', 'enamel-cup', 72, 58, 16, 16, 2, { rot: -6 }),
      // Layer 3 (第 3 层 5 件)
      item('i9-ladle', '不锈钢汤勺', 'ladle', 'ladle', 16, 24, 22, 11, 3, { rot: 12 }),
      item('i9-spatula', '硅胶锅铲', 'spatula', 'spatula', 44, 24, 22, 11, 3, { rot: -10 }),
      item('i9-whisk', '打蛋器', 'whisk', 'whisk', 70, 28, 18, 12, 3, { rot: 14 }),
      item('i9-salt', '盐罐', 'salt-shaker', 'salt-shaker', 20, 58, 12, 16, 3, { rot: -5 }),
      item('i9-pepper', '胡椒研磨瓶', 'pepper-mill', 'pepper-mill', 48, 56, 12, 20, 3, { rot: 7 }),
      // Layer 4 (第 4 层 5 件)
      item('i9-bowl-sm', '小号蘸料碗', 'bowl-sm', 'bowl-sm', 18, 26, 14, 12, 4, { rot: -7 }),
      item('i9-plate-sm', '小号酱油碟', 'plate-sm', 'plate-sm', 48, 26, 14, 14, 4, { rot: 8 }),
      item('i9-chopsticks', '木筷一对', 'chopsticks', 'chopsticks', 68, 32, 20, 7, 4, { rot: -15 }),
      item('i9-sponge', '洗碗海绵', 'sponge', 'sponge', 20, 60, 15, 12, 4, { rot: 10 }),
      item('i9-timer', '厨房计时器', 'kitchen-timer', 'kitchen-timer', 72, 60, 15, 15, 4, { rot: -8 }),
      // Layer 5 (第 5 层 4 件)
      item('i9-spoon', '陶瓷调羹', 'spoon', 'spoon', 18, 28, 16, 8, 5, { rot: 16 }),
      item('i9-fork', '不锈钢叉', 'fork', 'fork', 48, 28, 16, 8, 5, { rot: -12 }),
      item('i9-knife', '水果刀', 'butter-knife', 'butter-knife', 70, 34, 18, 8, 5, { rot: 9 }),
      item('i9-peeler', '削皮器', 'peeler', 'peeler', 48, 60, 16, 9, 5, { rot: -14 }),
    ],
  },

  // =========================================================================
  // 第 10 关：搬家终极百宝箱（30 件，5 层，75s 倒计时 + 全机制融合 + 禁用提示 + 强迫症之神证书）
  // =========================================================================
  {
    id: 10,
    slug: 'moving-masterbox',
    title: '搬家终极百宝箱',
    subtitle: '75 秒终极考验！无提示、全机制合体：收纳底座解锁 + 大中小箱叠放 + 左右镜像 + 废纸清理',
    theme: 'moving',
    maxLayer: 5,
    timeLimit: 75,
    hasTrash: true,
    noHint: true,
    assists: { returnMax: 1, hintMax: 0 },
    mechanics: ['75s 限时', '全机制融合', '禁用提示', '强迫症之神证书'],
    slots: [
      // 前置底座解锁 3 个内格
      slot('s10-tray-base', '百宝内衬盘', 'organizer-base', 'mirror-case', { group: 'prereq', sizeClass: 'lg' }),
      slot('s10-keys', '新家钥匙', 'keys', 'keys', { requiresSlot: 's10-tray-base', group: 'inner' }),
      slot('s10-sd', '备份存储卡', 'sd-card', 'sd-card', { requiresSlot: 's10-tray-base', group: 'inner' }),
      slot('s10-wax', '纪念火漆章', 'wax-seal', 'wax-seal', { requiresSlot: 's10-tray-base', group: 'inner' }),
      // 严格大->中->小叠放
      slot('s10-bowl-lg', '大号瓷碗(底层)', 'bowl-lg', 'bowl-lg', { group: 'stack-bowl', stackIndex: 1, sizeClass: 'lg' }),
      slot('s10-bowl-md', '中号瓷碗(中层)', 'bowl-md', 'bowl-md', { requiresSlot: 's10-bowl-lg', group: 'stack-bowl', stackIndex: 2, sizeClass: 'md' }),
      slot('s10-bowl-sm', '小号瓷碗(顶层)', 'bowl-sm', 'bowl-sm', { requiresSlot: 's10-bowl-md', group: 'stack-bowl', stackIndex: 3, sizeClass: 'sm' }),
      // 严格左右镜像配对
      slot('s10-slipper-l', '新居拖鞋(左)', 'slipper-home-l', 'slipper-l', { mirror: 'L', color: '#d98a6c' }),
      slot('s10-slipper-r', '新居拖鞋(右)', 'slipper-home-r', 'slipper-r', { mirror: 'R', color: '#d98a6c' }),
      slot('s10-card-l', '物业卡(左)', 'card-l', 'card-l', { mirror: 'L' }),
      slot('s10-card-r', '电梯卡(右)', 'card-r', 'card-r', { mirror: 'R' }),
      // 瓶高匹配
      slot('s10-bottle-tall', '高瓶香薰', 'bottle-tall', 'bottle-tall', { sizeClass: 'tall' }),
      slot('s10-bottle-short', '矮瓶精油', 'bottle-short', 'bottle-short', { sizeClass: 'short' }),
      // 其余 13 件杂物（总计 26 槽 + 4 垃圾 = 30 件）
      slot('s10-notebook', '搬家清单本', 'notebook', 'notebook'),
      slot('s10-camera', '拍立得相机', 'film-camera', 'film-camera'),
      slot('s10-headset', '降噪耳机', 'headset', 'headset'),
      slot('s10-mug', '心爱马克杯', 'mug', 'mug'),
      slot('s10-glasses', '眼镜盒', 'glasses', 'glasses'),
      slot('s10-tape', '封箱胶带', 'tape-check', 'tape-check', { color: '#c48f5a' }),
      slot('s10-cutter', '美工刀', 'box-cutter', 'box-cutter'),
      slot('s10-scissors', '剪刀', 'scissors', 'scissors'),
      slot('s10-charger', '快充插头', 'charger', 'charger'),
      slot('s10-cable', '数据线', 'cable-c', 'cable-c'),
      slot('s10-perfume', '香水瓶', 'perfume', 'perfume'),
      slot('s10-timer', '小闹钟', 'kitchen-timer', 'kitchen-timer'),
      slot('s10-cat-tag', '猫咪挂牌', 'cat-tag', 'cat-tag'),
    ],
    items: [
      // Layer 1 (底层 6 件)
      item('i10-tray-base', '百宝内衬盘', 'organizer-base', 'mirror-case', 36, 20, 26, 24, 1, { rot: -2 }),
      item('i10-bowl-lg', '大号瓷碗', 'bowl-lg', 'bowl-lg', 10, 16, 20, 18, 1, { rot: 4 }),
      item('i10-headset', '降噪耳机', 'headset', 'headset', 70, 16, 22, 22, 1, { rot: -5 }),
      item('i10-notebook', '搬家清单本', 'notebook', 'notebook', 10, 54, 22, 24, 1, { rot: -4 }),
      item('i10-camera', '拍立得相机', 'film-camera', 'film-camera', 40, 56, 20, 18, 1, { rot: 5 }),
      item('i10-slipper-l', '新居拖鞋(左)', 'slipper-home-l', 'slipper-l', 72, 52, 16, 24, 1, { rot: -7, color: '#d98a6c' }),
      // Layer 2 (第 2 层 6 件)
      item('i10-bowl-md', '中号瓷碗', 'bowl-md', 'bowl-md', 12, 20, 17, 15, 2, { rot: -6 }),
      item('i10-slipper-r', '新居拖鞋(右)', 'slipper-home-r', 'slipper-r', 38, 22, 16, 24, 2, { rot: 8, color: '#d98a6c' }),
      item('i10-bottle-tall', '高瓶香薰', 'bottle-tall', 'bottle-tall', 72, 18, 12, 28, 2, { rot: 5 }),
      item('i10-mug', '心爱马克杯', 'mug', 'mug', 14, 56, 17, 20, 2, { rot: 6 }),
      item('i10-perfume', '香水瓶', 'perfume', 'perfume', 42, 58, 15, 20, 2, { rot: -8 }),
      item('i10-tape', '封箱胶带', 'tape-check', 'tape-check', 70, 58, 16, 16, 2, { rot: 9, color: '#c48f5a' }),
      // Layer 3 (第 3 层 6 件)
      item('i10-bowl-sm', '小号瓷碗', 'bowl-sm', 'bowl-sm', 14, 22, 13, 12, 3, { rot: 7 }),
      item('i10-card-l', '物业卡(左)', 'card-l', 'card-l', 40, 26, 16, 11, 3, { rot: -9 }),
      item('i10-card-r', '电梯卡(右)', 'card-r', 'card-r', 70, 24, 16, 11, 3, { rot: 10 }),
      item('i10-cable', '数据线', 'cable-c', 'cable-c', 16, 58, 17, 16, 3, { rot: -10 }),
      item('i10-charger', '快充插头', 'charger', 'charger', 44, 60, 15, 16, 3, { rot: 6 }),
      item('i10-bottle-short', '矮瓶精油', 'bottle-short', 'bottle-short', 72, 58, 12, 17, 3, { rot: -6 }),
      // Layer 4 (第 4 层 6 件)
      item('i10-keys', '新家钥匙', 'keys', 'keys', 14, 24, 15, 13, 4, { rot: -12 }),
      item('i10-sd', '备份存储卡', 'sd-card', 'sd-card', 42, 28, 12, 13, 4, { rot: 8 }),
      item('i10-wax', '纪念火漆章', 'wax-seal', 'wax-seal', 72, 26, 14, 17, 4, { rot: -7 }),
      item('i10-scissors', '剪刀', 'scissors', 'scissors', 16, 60, 20, 14, 4, { rot: 11 }),
      item('i10-glasses', '眼镜盒', 'glasses', 'glasses', 42, 60, 19, 12, 4, { rot: -5 }),
      item('i10-timer', '小闹钟', 'kitchen-timer', 'kitchen-timer', 70, 60, 15, 15, 4, { rot: 9 }),
      // Layer 5 (第 5 层 6 件：2 物件 + 4 垃圾压顶)
      item('i10-cutter', '美工刀', 'box-cutter', 'box-cutter', 14, 26, 18, 8, 5, { rot: 14 }),
      item('i10-cat-tag', '猫咪挂牌', 'cat-tag', 'cat-tag', 72, 28, 14, 14, 5, { rot: -11 }),
      item('i10-trash-1', '废弃封箱条', 'trash', 'trash-backing', 40, 28, 16, 13, 5, { isTrash: true, rot: 16 }),
      item('i10-trash-2', '旧快递单', 'trash', 'trash-receipt', 18, 60, 15, 13, 5, { isTrash: true, rot: -15 }),
      item('i10-trash-3', '碎泡沫纸', 'trash', 'trash-wrapper', 44, 60, 15, 13, 5, { isTrash: true, rot: 18 }),
      item('i10-trash-4', '废胶带团', 'trash', 'trash-wrapper', 70, 60, 15, 13, 5, { isTrash: true, rot: -12 }),
    ],
  },
];

export function getLevelById(levelId) {
  return LEVELS.find((lv) => lv.id === Number(levelId)) || LEVELS[0];
}

/**
 * 创建单关游戏状态
 */
export function createLevelState(levelId) {
  const level = getLevelById(levelId);
  const deskItems = level.items.map((it) => ({ ...it }));
  const slots = level.slots.map((sl) => ({
    ...sl,
    filledItemId: null,
  }));

  return {
    levelId: level.id,
    status: 'playing', // 'playing' | 'won' | 'deadlock' | 'timeout'
    deskItems,
    tray: [], // Array of item objects (max 3)
    selectedTrayIndex: -1,
    slots,
    trashedIds: [],
    steps: 0,
    elapsedSec: 0,
    timeLeftSec: level.timeLimit > 0 ? level.timeLimit : null,
    returnLeft: level.assists.returnMax,
    hintLeft: level.noHint ? 0 : level.assists.hintMax,
    activeHint: null, // { type: 'pick'|'place'|'trash', itemId?, slotId?, trayIndex? }
    lastEvent: null,
  };
}

/**
 * 计算当前桌面上压住某件物品的上层物品 ID 列表
 */
export function getBlockingItemIds(state, itemId) {
  const target = state.deskItems.find((it) => it.id === itemId);
  if (!target) return [];
  const blockers = [];
  for (const other of state.deskItems) {
    if (other.id === target.id) continue;
    if (other.layer > target.layer && boxesOverlap(target, other)) {
      blockers.push(other.id);
    }
  }
  return blockers;
}

export function isItemUnlocked(state, itemId) {
  return getBlockingItemIds(state, itemId).length === 0;
}

export function computeOcclusionMap(state) {
  const map = new Map();
  for (const it of state.deskItems) {
    const blockers = getBlockingItemIds(state, it.id);
    map.set(it.id, {
      unlocked: blockers.length === 0,
      blockers,
    });
  }
  return map;
}

/**
 * 判断某个收纳槽位当前是否已解锁（无前置依赖，或前置槽位已放入）
 */
export function isSlotUnlocked(state, slotId) {
  const sl = state.slots.find((s) => s.id === slotId);
  if (!sl) return false;
  if (!sl.requiresSlot) return true;
  const req = state.slots.find((s) => s.id === sl.requiresSlot);
  return Boolean(req && req.filledItemId);
}

/**
 * 判断某件物品当前能否立即放入某个已解锁空槽，或扔进垃圾桶
 */
export function canItemBeHandledNow(state, itemObj) {
  if (!itemObj) return false;
  const level = getLevelById(state.levelId);
  if (itemObj.isTrash) {
    return Boolean(level.hasTrash);
  }
  return state.slots.some(
    (sl) => !sl.filledItemId && isSlotUnlocked(state, sl.id) && sl.matchKey === itemObj.matchKey,
  );
}

/**
 * 检测是否触发死锁：托盘已满（3/3），且托盘内没有任何物品可放入当前已解锁槽位或垃圾桶
 */
export function checkDeadlock(state) {
  if (state.status !== 'playing') return false;
  if (state.tray.length < TRAY_CAPACITY) return false;
  return !state.tray.some((it) => canItemBeHandledNow(state, it));
}

function checkWin(state) {
  const allSlotsFilled = state.slots.every((sl) => Boolean(sl.filledItemId));
  return allSlotsFilled && state.deskItems.length === 0 && state.tray.length === 0;
}

/**
 * 从桌面拾取物品放入托盘
 */
export function pickItem(state, itemId) {
  if (state.status !== 'playing') {
    return { ok: false, reason: 'not-playing', state };
  }
  const idx = state.deskItems.findIndex((it) => it.id === itemId);
  if (idx === -1) {
    return { ok: false, reason: 'not-found', state };
  }
  if (!isItemUnlocked(state, itemId)) {
    return { ok: false, reason: 'occluded', state };
  }
  if (state.tray.length >= TRAY_CAPACITY) {
    return { ok: false, reason: 'tray-full', state };
  }

  const picked = state.deskItems[idx];
  const nextDesk = [...state.deskItems.slice(0, idx), ...state.deskItems.slice(idx + 1)];
  const nextTray = [...state.tray, picked];
  const nextState = {
    ...state,
    deskItems: nextDesk,
    tray: nextTray,
    selectedTrayIndex: nextTray.length - 1,
    steps: state.steps + 1,
    activeHint: null,
    lastEvent: { type: 'pick', itemId: picked.id },
  };

  if (checkDeadlock(nextState)) {
    nextState.status = 'deadlock';
    nextState.lastEvent = { type: 'deadlock', itemId: picked.id };
  }

  return { ok: true, reason: nextState.status === 'deadlock' ? 'deadlock' : 'picked', item: picked, state: nextState };
}

/**
 * 选中托盘中的物品
 */
export function selectTrayIndex(state, index) {
  if (state.status !== 'playing') return { ok: false, reason: 'not-playing', state };
  if (index < 0 || index >= state.tray.length) return { ok: false, reason: 'invalid-index', state };
  return {
    ok: true,
    reason: 'selected',
    state: {
      ...state,
      selectedTrayIndex: index,
    },
  };
}

/**
 * 将托盘中的物品放入指定收纳槽
 * 若 trayIndex 未传入，则优先使用当前选中项；若当前选中项不匹配，则自动寻找托盘中匹配该槽位的物品。
 */
export function placeTrayItemToSlot(state, slotId, explicitTrayIndex = null) {
  if (state.status !== 'playing') {
    return { ok: false, reason: 'not-playing', state };
  }
  const slotIdx = state.slots.findIndex((s) => s.id === slotId);
  if (slotIdx === -1) {
    return { ok: false, reason: 'slot-not-found', state };
  }
  const targetSlot = state.slots[slotIdx];
  if (targetSlot.filledItemId) {
    return { ok: false, reason: 'slot-filled', state };
  }
  if (!isSlotUnlocked(state, slotId)) {
    return { ok: false, reason: 'slot-locked', state };
  }

  let trayIdx = -1;
  if (explicitTrayIndex !== null && explicitTrayIndex !== undefined) {
    trayIdx = explicitTrayIndex;
  } else if (
    state.selectedTrayIndex >= 0
    && state.selectedTrayIndex < state.tray.length
    && !state.tray[state.selectedTrayIndex].isTrash
    && state.tray[state.selectedTrayIndex].matchKey === targetSlot.matchKey
  ) {
    trayIdx = state.selectedTrayIndex;
  } else {
    trayIdx = state.tray.findIndex((it) => !it.isTrash && it.matchKey === targetSlot.matchKey);
  }

  if (trayIdx < 0 || trayIdx >= state.tray.length) {
    return { ok: false, reason: 'mismatch', state };
  }

  const trayItem = state.tray[trayIdx];
  if (trayItem.isTrash || trayItem.matchKey !== targetSlot.matchKey) {
    return { ok: false, reason: 'mismatch', state };
  }

  const nextSlots = state.slots.map((sl, i) => (
    i === slotIdx ? { ...sl, filledItemId: trayItem.id } : sl
  ));
  const nextTray = [...state.tray.slice(0, trayIdx), ...state.tray.slice(trayIdx + 1)];
  const nextSelected = nextTray.length > 0 ? Math.min(state.selectedTrayIndex, nextTray.length - 1) : -1;

  // 检查是否解锁了新的前置/叠放子槽位
  const unlockedChildren = nextSlots
    .filter((sl) => sl.requiresSlot === targetSlot.id)
    .map((sl) => sl.id);

  const nextState = {
    ...state,
    slots: nextSlots,
    tray: nextTray,
    selectedTrayIndex: nextSelected < 0 && nextTray.length > 0 ? 0 : nextSelected,
    steps: state.steps + 1,
    activeHint: null,
    lastEvent: {
      type: unlockedChildren.length > 0 ? 'unlock' : 'place',
      itemId: trayItem.id,
      slotId: targetSlot.id,
      unlockedChildren,
    },
  };

  if (checkWin(nextState)) {
    nextState.status = 'won';
    nextState.lastEvent = { type: 'win', itemId: trayItem.id, slotId: targetSlot.id };
  } else if (checkDeadlock(nextState)) {
    nextState.status = 'deadlock';
    nextState.lastEvent = { type: 'deadlock' };
  }

  return {
    ok: true,
    reason: nextState.status === 'won' ? 'won' : (unlockedChildren.length > 0 ? 'unlocked' : 'placed'),
    unlockedChildren,
    state: nextState,
  };
}

/**
 * 将托盘中的垃圾丢进垃圾桶
 */
export function trashTrayItem(state, explicitTrayIndex = null) {
  if (state.status !== 'playing') {
    return { ok: false, reason: 'not-playing', state };
  }
  const level = getLevelById(state.levelId);
  if (!level.hasTrash) {
    return { ok: false, reason: 'no-trash-bin', state };
  }

  let trayIdx = -1;
  if (explicitTrayIndex !== null && explicitTrayIndex !== undefined) {
    trayIdx = explicitTrayIndex;
  } else if (
    state.selectedTrayIndex >= 0
    && state.selectedTrayIndex < state.tray.length
    && state.tray[state.selectedTrayIndex].isTrash
  ) {
    trayIdx = state.selectedTrayIndex;
  } else {
    trayIdx = state.tray.findIndex((it) => it.isTrash);
  }

  if (trayIdx < 0 || trayIdx >= state.tray.length || !state.tray[trayIdx].isTrash) {
    return { ok: false, reason: 'not-trash', state };
  }

  const discarded = state.tray[trayIdx];
  const nextTray = [...state.tray.slice(0, trayIdx), ...state.tray.slice(trayIdx + 1)];
  const nextSelected = nextTray.length > 0 ? Math.min(Math.max(0, state.selectedTrayIndex), nextTray.length - 1) : -1;

  const nextState = {
    ...state,
    tray: nextTray,
    selectedTrayIndex: nextSelected,
    trashedIds: [...state.trashedIds, discarded.id],
    steps: state.steps + 1,
    activeHint: null,
    lastEvent: { type: 'trash', itemId: discarded.id },
  };

  if (checkWin(nextState)) {
    nextState.status = 'won';
    nextState.lastEvent = { type: 'win', itemId: discarded.id };
  }

  return { ok: true, reason: nextState.status === 'won' ? 'won' : 'trashed', item: discarded, state: nextState };
}

/**
 * 辅助道具 1：「放回桌面」（每关限 1 次，可在 playing 或 deadlock 时把托盘中选中/末尾物品放回桌面）
 */
export function useReturnAssist(state, explicitTrayIndex = null) {
  if (state.status !== 'playing' && state.status !== 'deadlock') {
    return { ok: false, reason: 'not-active', state };
  }
  if (state.returnLeft <= 0) {
    return { ok: false, reason: 'no-return-left', state };
  }
  if (state.tray.length === 0) {
    return { ok: false, reason: 'tray-empty', state };
  }

  const idx = (explicitTrayIndex !== null && explicitTrayIndex !== undefined && explicitTrayIndex >= 0 && explicitTrayIndex < state.tray.length)
    ? explicitTrayIndex
    : (state.selectedTrayIndex >= 0 && state.selectedTrayIndex < state.tray.length ? state.selectedTrayIndex : state.tray.length - 1);

  const returned = state.tray[idx];
  const nextTray = [...state.tray.slice(0, idx), ...state.tray.slice(idx + 1)];
  const nextDesk = [...state.deskItems, returned];

  const nextState = {
    ...state,
    status: 'playing',
    deskItems: nextDesk,
    tray: nextTray,
    selectedTrayIndex: nextTray.length > 0 ? Math.min(idx, nextTray.length - 1) : -1,
    returnLeft: state.returnLeft - 1,
    activeHint: null,
    lastEvent: { type: 'return', itemId: returned.id },
  };

  return { ok: true, reason: 'returned', item: returned, state: nextState };
}

/**
 * 辅助道具 2：「提示高亮」（第 8、10 关禁用；优先提示托盘可归位/可丢弃项，否则提示桌面可立即归位的解锁物品）
 */
export function useHintAssist(state) {
  if (state.status !== 'playing') {
    return { ok: false, reason: 'not-playing', state };
  }
  const level = getLevelById(state.levelId);
  if (level.noHint) {
    return { ok: false, reason: 'hint-disabled', state };
  }
  if (state.hintLeft <= 0) {
    return { ok: false, reason: 'no-hint-left', state };
  }

  // 1. 托盘里已有可放置或可丢弃的物品
  for (let i = 0; i < state.tray.length; i += 1) {
    const it = state.tray[i];
    if (it.isTrash && level.hasTrash) {
      const hint = { type: 'trash', trayIndex: i, itemId: it.id };
      return {
        ok: true,
        reason: 'hint',
        hint,
        state: { ...state, hintLeft: state.hintLeft - 1, selectedTrayIndex: i, activeHint: hint },
      };
    }
    const matchSlot = state.slots.find(
      (sl) => !sl.filledItemId && isSlotUnlocked(state, sl.id) && sl.matchKey === it.matchKey,
    );
    if (matchSlot) {
      const hint = { type: 'place', trayIndex: i, itemId: it.id, slotId: matchSlot.id };
      return {
        ok: true,
        reason: 'hint',
        hint,
        state: { ...state, hintLeft: state.hintLeft - 1, selectedTrayIndex: i, activeHint: hint },
      };
    }
  }

  // 2. 桌面上已解锁且能立刻归位/丢弃的物品
  const unlockedDesk = state.deskItems.filter((it) => isItemUnlocked(state, it.id));
  const immediatePick = unlockedDesk.find((it) => canItemBeHandledNow(state, it)) || unlockedDesk[0];
  if (!immediatePick) {
    return { ok: false, reason: 'no-target', state };
  }

  const hint = { type: 'pick', itemId: immediatePick.id };
  return {
    ok: true,
    reason: 'hint',
    hint,
    state: { ...state, hintLeft: state.hintLeft - 1, activeHint: hint },
  };
}

/**
 * 推进计时器（deltaSec 秒）
 */
export function tickTimer(state, deltaSec) {
  if (state.status !== 'playing') return state;
  const dt = Math.max(0, Number(deltaSec) || 0);
  const nextElapsed = state.elapsedSec + dt;
  if (state.timeLeftSec === null) {
    return { ...state, elapsedSec: nextElapsed };
  }
  const nextLeft = Math.max(0, state.timeLeftSec - dt);
  if (nextLeft <= 0) {
    return {
      ...state,
      elapsedSec: nextElapsed,
      timeLeftSec: 0,
      status: 'timeout',
      lastEvent: { type: 'timeout' },
    };
  }
  return {
    ...state,
    elapsedSec: nextElapsed,
    timeLeftSec: nextLeft,
  };
}

// ============================================================================
// 安全本地存储（支持损坏 JSON 写锁保护、配额错误 QuotaExceededError 与受限环境降级）
// ============================================================================

const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  completedLevels: [],
  bestSteps: {}, // { [levelId]: number }
  bestTime: {},  // { [levelId]: number }
  muted: false,
};

let memoryFallback = cloneProgress(DEFAULT_PROGRESS);
let storageGuard = createStorageGuard();

function cloneProgress(p) {
  return {
    unlockedLevel: p.unlockedLevel,
    completedLevels: [...p.completedLevels],
    bestSteps: { ...p.bestSteps },
    bestTime: { ...p.bestTime },
    muted: Boolean(p.muted),
  };
}

export function createStorageGuard() {
  return {
    status: 'ok', // 'ok' | 'corrupt' | 'quota' | 'restricted'
    locked: false,
    corruptRaw: null,
    message: '',
  };
}

export function getStorageGuard() {
  return { ...storageGuard };
}

export function resetStorageGuardState() {
  storageGuard = createStorageGuard();
  memoryFallback = cloneProgress(DEFAULT_PROGRESS);
  return getStorageGuard();
}

export function isQuotaExceededError(err) {
  if (!err) return false;
  const name = String(err.name || '');
  const msg = String(err.message || '');
  return (
    name === 'QuotaExceededError'
    || name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || err.code === 22
    || err.code === 1014
    || /quota/i.test(msg)
  );
}

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) {
    return { storage: explicitStorage, error: null };
  }
  try {
    const st = typeof window !== 'undefined' ? window.localStorage : globalThis.localStorage;
    return { storage: st || null, error: null };
  } catch (err) {
    return { storage: null, error: err };
  }
}

function validateProgress(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  if (parsed.unlockedLevel !== undefined && (typeof parsed.unlockedLevel !== 'number' || !Number.isFinite(parsed.unlockedLevel))) {
    return null;
  }
  if (parsed.completedLevels !== undefined && !Array.isArray(parsed.completedLevels)) {
    return null;
  }
  if (parsed.bestSteps !== undefined && (typeof parsed.bestSteps !== 'object' || parsed.bestSteps === null || Array.isArray(parsed.bestSteps))) {
    return null;
  }
  if (parsed.bestTime !== undefined && (typeof parsed.bestTime !== 'object' || parsed.bestTime === null || Array.isArray(parsed.bestTime))) {
    return null;
  }
  if (parsed.muted !== undefined && typeof parsed.muted !== 'boolean') {
    return null;
  }

  const completed = Array.isArray(parsed.completedLevels)
    ? [...new Set(parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= LEVELS.length))]
    : [];

  const bestSteps = {};
  if (parsed.bestSteps) {
    for (const [k, v] of Object.entries(parsed.bestSteps)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) bestSteps[k] = Math.round(v);
    }
  }

  const bestTime = {};
  if (parsed.bestTime) {
    for (const [k, v] of Object.entries(parsed.bestTime)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) bestTime[k] = Math.round(v * 10) / 10;
    }
  }

  return {
    unlockedLevel: Math.max(1, Math.min(LEVELS.length, Math.floor(parsed.unlockedLevel || 1))),
    completedLevels: completed.sort((a, b) => a - b),
    bestSteps,
    bestTime,
    muted: Boolean(parsed.muted),
  };
}

export function loadProgress(explicitStorage) {
  if (storageGuard.locked) {
    return cloneProgress(memoryFallback);
  }
  const { storage, error } = resolveStorage(explicitStorage);
  if (error || !storage || typeof storage.getItem !== 'function') {
    storageGuard.status = 'restricted';
    storageGuard.message = '当前浏览器处于受限存储模式，进度暂存于内存，刷新后不会保留。';
    return cloneProgress(memoryFallback);
  }

  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (err) {
    storageGuard.status = isQuotaExceededError(err) ? 'quota' : 'restricted';
    storageGuard.message = storageGuard.status === 'quota'
      ? '本地存储空间不足，暂无法读取存档。'
      : '当前浏览器禁止访问本地存储，进度暂存于内存。';
    return cloneProgress(memoryFallback);
  }

  if (raw === null || raw === undefined || raw === '') {
    if (storageGuard.status === 'restricted') {
      storageGuard.status = 'ok';
      storageGuard.message = '';
    }
    return cloneProgress(memoryFallback);
  }

  try {
    const parsed = JSON.parse(raw);
    const valid = validateProgress(parsed);
    if (!valid) throw new Error('Invalid schema');
    memoryFallback = cloneProgress(valid);
    if (storageGuard.status === 'restricted') {
      storageGuard.status = 'ok';
      storageGuard.message = '';
    }
    return valid;
  } catch {
    storageGuard.status = 'corrupt';
    storageGuard.locked = true;
    storageGuard.corruptRaw = String(raw);
    storageGuard.message = `检测到本地存档（${STORAGE_KEY}）格式损坏，已暂停自动写入以免覆盖原数据；你可以正常游玩，或点击“重置损坏存档”恢复保存。`;
    return cloneProgress(memoryFallback);
  }
}

export function saveProgress(progress, explicitStorage) {
  const safe = validateProgress(progress) || cloneProgress(DEFAULT_PROGRESS);
  memoryFallback = cloneProgress(safe);

  if (storageGuard.locked) {
    return { ok: false, reason: 'corrupt-locked', progress: safe, guard: getStorageGuard() };
  }

  const { storage, error } = resolveStorage(explicitStorage);
  if (error || !storage || typeof storage.setItem !== 'function') {
    storageGuard.status = 'restricted';
    storageGuard.message = '当前浏览器处于受限存储模式，本次进度仅保存在内存中。';
    return { ok: false, reason: 'restricted', progress: safe, guard: getStorageGuard() };
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(safe));
    if (storageGuard.status === 'quota' || storageGuard.status === 'restricted') {
      storageGuard.status = 'ok';
      storageGuard.message = '';
    }
    return { ok: true, reason: 'saved', progress: safe, guard: getStorageGuard() };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      storageGuard.status = 'quota';
      storageGuard.message = '浏览器本地存储空间已满，本次记录未能写入（可继续游玩，建议清理空间后重试）。';
      return { ok: false, reason: 'quota', progress: safe, guard: getStorageGuard(), error: err };
    }
    storageGuard.status = 'restricted';
    storageGuard.message = '本地存储写入受限，本次记录暂存于内存中。';
    return { ok: false, reason: 'restricted', progress: safe, guard: getStorageGuard(), error: err };
  }
}

export function resetCorruptStorage(explicitStorage) {
  const { storage } = resolveStorage(explicitStorage);
  if (storage && typeof storage.removeItem === 'function') {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // 忽略受限环境删除异常
    }
  }
  storageGuard = createStorageGuard();
  memoryFallback = cloneProgress(DEFAULT_PROGRESS);
  return getStorageGuard();
}

export function recordLevelClear(levelId, steps, elapsedSec, explicitStorage) {
  const current = loadProgress(explicitStorage);
  const key = String(levelId);
  const prevBestSteps = current.bestSteps[key];
  const prevBestTime = current.bestTime[key];
  const roundedTime = Math.round(Math.max(0, Number(elapsedSec) || 0) * 10) / 10;

  const next = {
    ...current,
    unlockedLevel: Math.min(LEVELS.length, Math.max(current.unlockedLevel, levelId + 1)),
    completedLevels: [...new Set([...current.completedLevels, levelId])].sort((a, b) => a - b),
    bestSteps: {
      ...current.bestSteps,
      [key]: prevBestSteps ? Math.min(prevBestSteps, steps) : steps,
    },
    bestTime: {
      ...current.bestTime,
      [key]: prevBestTime !== undefined ? Math.min(prevBestTime, roundedTime) : roundedTime,
    },
  };
  return saveProgress(next, explicitStorage);
}

export function setMutedPreference(muted, explicitStorage) {
  const current = loadProgress(explicitStorage);
  return saveProgress({ ...current, muted: Boolean(muted) }, explicitStorage);
}

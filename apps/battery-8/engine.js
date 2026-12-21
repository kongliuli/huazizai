/**
 * 《你的手机电量还能撑多久》纯本地规则引擎
 * 无 DOM 依赖，支持浏览器 ES Module 与 Node.js 单元测试。
 */

export const INITIAL_BATTERY = 8;
export const MAH_PER_PERCENT = 45; // 1% ≈ 45 mAh (4500 mAh 电池)

export const STAGES = [
  {
    id: 'office-elevator',
    stepIndex: 0,
    time: '23:18',
    location: '写字楼电梯口',
    stopsLeft: 6,
    distanceText: '距家 6 站 · 4.2 km',
    signal: 4,
    tempText: '12°C · 室内余温',
    headline: '刚出公司门，电量已经只剩 8%',
    scene:
      '加班到十一点多，电梯门刚合上，锁屏接连弹了 9 条未读。老板发来一句“明早方案再核一下”，屏幕亮度还停在刺眼的 90%。',
    twistTag: '亮度陷阱 · 老板红点',
    incomingToast: {
      app: '工作群',
      title: '部门老板',
      body: '明早九点方案再核一下，收到回个话。',
    },
    choices: [
      {
        id: 's1-lpm',
        actionTag: '省电保命',
        label: '开启省电模式 + 压低亮度',
        sub: '先保命，红点明天上班再面对',
        drain: 0,
        lowPowerDrain: 0,
        enablesLowPower: true,
        weird: 0,
        social: -1,
        sanity: 1,
        heavyApp: false,
        flag: 'enabledLpmEarly',
        reaction: '屏幕瞬间暗了两个度，电池图标变成焦糖黄。你深吸一口气：只要我不点开，老板就找不到我。',
        toast: '已开启超级省电模式 · 后台同步已冻结',
      },
      {
        id: 's1-reply',
        actionTag: '回消息',
        label: '秒回消息：收到，明早发您',
        sub: '职场体面不能丢，顺手调低亮度',
        drain: 1,
        lowPowerDrain: 1,
        weird: 0,
        social: 2,
        sanity: -1,
        heavyApp: false,
        flag: 'repliedBoss',
        reaction: '你用这辈子最快的手速敲完“收到！明天一早发您”，发出去的瞬间，电量也礼貌地掉了一格。',
        toast: '消息已送达 · 电量 -1%',
      },
      {
        id: 's1-video',
        actionTag: '刷短视频',
        label: '刷短视频缓口气（就看三条）',
        sub: '加完班不刷两分钟根本走不动道',
        drain: 2,
        lowPowerDrain: 2,
        weird: 1,
        social: -1,
        sanity: 2,
        heavyApp: true,
        flag: 'watchedShortVideo',
        reaction: '你说好只看三条解压，结果算法精准推送了 4K 深夜铁板烧，音画拉满，电池发出轻微叹息。',
        toast: '高耗电应用运行中 · 短视频飙升至 60fps',
      },
    ],
  },
  {
    id: 'subway-gate',
    stepIndex: 1,
    time: '23:24',
    location: '末班地铁进站口',
    stopsLeft: 5,
    distanceText: '距家 5 站 · 3.6 km',
    signal: 3,
    tempText: '9°C · 站厅穿堂风',
    headline: '闸机前排了三个人，乘车码正在转圈',
    scene:
      '末班车还有两分钟进站。你打开乘车码页面疯狂转圈，旁边一位没流量的大哥探头问：“小伙子，能借个热点买张票不？”',
    twistTag: '乘车码卡顿 · 借热点危机',
    incomingToast: {
      app: '交通卡',
      title: '乘车码加载缓慢',
      body: '当前网络波动，请保持屏幕常亮重试。',
    },
    choices: [
      {
        id: 's2-qr',
        actionTag: '极限过闸',
        label: '切飞行再秒开，死磕乘车码',
        sub: '婉拒热点，争分夺秒赶末班车',
        drain: 1,
        lowPowerDrain: 1,
        weird: 0,
        social: 0,
        sanity: 1,
        heavyApp: false,
        flag: 'qrGateClutch',
        reaction: '“滴——”一声清脆过闸！你在车门关上前一秒挤进末班车，后背出了一层细汗。',
        toast: '刷码成功 · 末班车已上车',
      },
      {
        id: 's2-hotspot',
        actionTag: '开热点',
        label: '开热点救场给大哥买票',
        sub: '日行一善，哪怕自己电量告急',
        drain: 2,
        lowPowerDrain: 2,
        weird: 2,
        social: 2,
        sanity: 0,
        heavyApp: true,
        flag: 'openedHotspot',
        reaction: '你咬牙开了个人热点。大哥连上买完票，顺手还刷了两条朋友圈才断开，手机后盖已经能暖手了。',
        toast: '个人热点：1 台设备已连接 · 功耗飙升',
      },
      {
        id: 's2-video',
        actionTag: '刷短视频',
        label: '等车空档刷条 4K 猫片',
        sub: '反正都要等 90 秒，看猫治百病',
        drain: 2,
        lowPowerDrain: 2,
        weird: 2,
        social: 0,
        sanity: 1,
        heavyApp: true,
        flag: 'watchedCatVideo',
        reaction: '你在红格边缘点开了高清布偶猫踩奶视频，心里很治愈，手机主板很绝望。',
        toast: '警告：视频解码占用 GPU 峰值功耗',
      },
    ],
  },
  {
    id: 'subway-tunnel',
    stepIndex: 2,
    time: '23:31',
    location: '地铁隧道中段',
    stopsLeft: 4,
    distanceText: '距家 4 站 · 2.7 km',
    signal: 1,
    tempText: '16°C · 暖气车厢',
    headline: '隧道无信号，手机发烫搜网，眼皮打架',
    scene:
      '列车钻进深隧道，信号掉成 1 格还不停重连。朋友连发四条 59 秒语音问周末去哪吃，紧接着语音电话也弹了出来。',
    twistTag: '弱网搜网耗电 · 困意袭来',
    incomingToast: {
      app: '语音来电',
      title: '饭搭子 · 语音通话',
      body: '“快接！有个惊天大瓜必须现在讲！”',
    },
    choices: [
      {
        id: 's3-sleep',
        actionTag: '继续睡觉',
        label: '切飞行模式，闭眼继续睡觉',
        sub: '断网止损，靠直觉听报站',
        drain: 0,
        lowPowerDrain: 0,
        weird: 0,
        social: -1,
        sanity: 2,
        heavyApp: false,
        flag: 'sleptThrough',
        reaction: '飞行模式一开，世界瞬间安静。你靠在扶手上睡了六分钟，睁眼刚好快到换乘站，电量纹丝不动。',
        toast: '飞行模式已开启 · 射频模块休眠',
      },
      {
        id: 's3-reply',
        actionTag: '回消息',
        label: '等出隧道火速回消息',
        sub: '打字说明“手机快没电，明天聊”',
        drain: 1,
        lowPowerDrain: 1,
        weird: 0,
        social: 2,
        sanity: 0,
        heavyApp: false,
        flag: 'repliedFriend',
        reaction: '信号刚恢复两格，你狂敲一句“只剩一口气了明天细说”，基站和手指一起发烫。',
        toast: '5G 重连完成 · 消息已发送',
      },
      {
        id: 's3-call',
        actionTag: '接电话',
        label: '接电话在隧道里听八卦',
        sub: '大瓜不能过夜，断断续续也要听',
        drain: 2,
        lowPowerDrain: 2,
        weird: 1,
        social: 2,
        sanity: 1,
        heavyApp: true,
        flag: 'answeredCall',
        reaction: '你在隧道里喊了三分钟“喂？听得见吗？”，最后只听清半个瓜，全车厢却都知道你朋友要辞职了。',
        toast: '弱网语音通话 · 发射功率拉满',
      },
    ],
  },
  {
    id: 'transfer-corridor',
    stepIndex: 3,
    time: '23:39',
    location: '露天换乘长通道',
    stopsLeft: 3,
    distanceText: '距家 3 站 · 1.6 km',
    signal: 2,
    tempText: '3°C · 寒风压降',
    headline: '寒风灌进通道，老电池触发低温抖动',
    scene:
      '室外温度骤降到 3°C，电量数字开始发虚。通道角落蹲着一只极其圆润的橘猫，与此同时家人打来电话问你快到哪了。',
    twistTag: '低温掉电警告 · 深夜偶遇橘猫',
    incomingToast: {
      app: '系统电池',
      title: '低温性能提醒',
      body: '环境温度偏低，锂电池可能提前触发关机保护。',
    },
    choices: [
      {
        id: 's4-warm',
        actionTag: '物理保温',
        label: '熄屏揣进羽绒服内袋保暖',
        sub: '体温护机，先走出冷风通道再说',
        drain: 1,
        lowPowerDrain: 0,
        weird: 0,
        social: -1,
        sanity: 1,
        heavyApp: false,
        flag: 'warmedInPocket',
        reaction: '你把手机贴着毛衣塞进内袋物理回温。虽然手冻得通红，但电池电压稳住了。',
        toast: '屏幕休眠 · 电池温度回升中',
      },
      {
        id: 's4-call',
        actionTag: '接电话',
        label: '秒接电话报平安（15 秒挂断）',
        sub: '让家里安心，说完马上锁屏',
        drain: 2,
        lowPowerDrain: 1,
        weird: 0,
        social: 2,
        sanity: 1,
        heavyApp: false,
        flag: 'answeredFamilyCall',
        reaction: '你说了句“快出站了别等我”，挂断后听筒还留着一点温度，比暖宝宝管用。',
        toast: '通话结束 00:15 · 心情值回升',
      },
      {
        id: 's4-cat',
        actionTag: '离谱拍照',
        label: '开闪光灯连拍三张通道橘猫',
        sub: '这么圆的夜巡猫，不拍对不起自己',
        drain: 2,
        lowPowerDrain: 2,
        weird: 2,
        social: 1,
        sanity: 2,
        heavyApp: true,
        flag: 'flashedCat',
        reaction: '咔嚓咔嚓咔嚓！闪光灯亮瞎了整条通道，橘猫一脸嫌弃地走开了，你的电池也差点跟着走。',
        toast: '相机 + 闪光灯瞬时峰值放电！',
      },
    ],
  },
  {
    id: 'rainy-exit',
    stepIndex: 4,
    time: '23:45',
    location: '地铁出站口 · 小雨',
    stopsLeft: 1,
    distanceText: '距家 800 m · 步行 9 分钟',
    signal: 3,
    tempText: '4°C · 细雨湿滑',
    headline: '常走的小路施工封了，雨滴砸在屏幕上',
    scene:
      '出站迎面一阵小雨，平时抄近道的小巷拉起了施工围挡。绕行路线黑漆漆一片，雨点砸在屏幕上还差点误触点开广告。',
    twistTag: '绕路迷航 · 雨滴误触',
    incomingToast: {
      app: '导航提醒',
      title: '前方道路施工绕行',
      body: '建议开启实时步行导航，预计多走 350 米。',
    },
    choices: [
      {
        id: 's5-blind',
        actionTag: '凭记忆走',
        label: '果断熄屏，凭路灯和记忆盲走',
        sub: '大不了多绕两步，绝不开 GPS',
        drain: 1,
        lowPowerDrain: 0,
        weird: 0,
        social: 0,
        sanity: -1,
        heavyApp: false,
        flag: 'walkedByMemory',
        reaction: '你擦干屏幕锁进兜里，顺着 24 小时便利店的招牌摸清了方向，省下了一大截定位耗电。',
        toast: 'GPS 未启用 · 依靠人类直觉导航',
      },
      {
        id: 's5-nav',
        actionTag: '打开导航',
        label: '打开导航看一眼绕行路线',
        sub: '雨夜不迷路，记住路口就关掉',
        drain: 2,
        lowPowerDrain: 1,
        weird: 0,
        social: 0,
        sanity: 2,
        heavyApp: true,
        flag: 'usedNav',
        reaction: '高精定位箭头转了两圈终于指明方向，屏幕亮度和 GPS 一起把电量又往下拽了一截。',
        toast: '高精度 GPS + 电子罗盘已启动',
      },
      {
        id: 's5-snack',
        actionTag: '刷短视频',
        label: '边淋雨边刷附近夜宵探店视频',
        sub: '都这么惨了，得看看楼下烧烤摊开不开',
        drain: 2,
        lowPowerDrain: 2,
        weird: 2,
        social: 0,
        sanity: 1,
        heavyApp: true,
        flag: 'watchedFoodVideo',
        reaction: '雨滴在屏幕上疯狂点赞，你顶着红格电量确认了楼下炒粉摊收摊了——纯属精神内耗。',
        toast: '高耗电提醒：雨夜流媒体播放中',
      },
    ],
  },
  {
    id: 'home-gate',
    stepIndex: 5,
    time: '23:51',
    location: '小区单元门 · 最后 50 米',
    stopsLeft: 0,
    distanceText: '距家门 50 m · 最后一关',
    signal: 4,
    tempText: '5°C · 单元门灯下',
    headline: '单元门禁只认手机扫码，屏幕暗到扫不出',
    scene:
      '终于站在楼下！可小区智能门禁偏偏只认手机二维码，刚才压低的屏幕亮度在夜色里像一块黑砖，必须瞬间拉亮扫码。',
    twistTag: '终极 Boss · 门禁亮屏扫码',
    incomingToast: {
      app: '智慧门禁',
      title: '请调高屏幕亮度',
      body: '二维码识别失败，请将屏幕亮度调至 60% 以上。',
    },
    choices: [
      {
        id: 's6-scan',
        actionTag: '极限扫码',
        label: '0.8 秒拉满亮度扫码 + 秒锁屏',
        sub: '快到系统来不及结算耗电，直接冲进电梯',
        drain: 1,
        lowPowerDrain: 1,
        weird: 0,
        social: 0,
        sanity: 2,
        heavyApp: false,
        flag: 'clutchDoorScan',
        reaction: '“欢迎回家！”门锁弹开的瞬间你反手按灭电源键，冲进电梯那一刻像刚拆完炸弹。',
        toast: '门禁验证通过 · 电梯抵达 1 楼',
      },
      {
        id: 's6-report',
        actionTag: '回消息',
        label: '扫码进门顺手给群里报备到家',
        sub: '顺带把电梯门拍给朋友报平安',
        drain: 2,
        lowPowerDrain: 1,
        weird: 0,
        social: 2,
        sanity: 1,
        heavyApp: false,
        flag: 'reportedSafeHome',
        reaction: '门开了，消息发出去了，“活着到楼下了”六个字带着最后一丝余温抵达聊天框。',
        toast: '消息已发送 · 正在进入家门 Wi-Fi',
      },
      {
        id: 's6-post',
        actionTag: '开热点',
        label: '进门前开热点传图发深夜朋友圈',
        sub: '今晚这波极限续航必须留念',
        drain: 2,
        lowPowerDrain: 2,
        weird: 2,
        social: 1,
        sanity: 1,
        heavyApp: true,
        flag: 'postedAtGate',
        reaction: '明明再走三十秒就有家里 Wi-Fi，你偏要在电梯口顶着红电把深夜感悟发了出去。',
        toast: '蜂窝上传 + 热点并发 · 电量剧烈波动',
      },
    ],
  },
];

export const ENDINGS = {
  master: {
    id: 'master',
    title: '电量管理大师',
    badge: 'S 级控电',
    accent: '#22c55e',
    tagline: '别人 8% 已经开始写遗书，你到家插上充电线还有富余。',
    verdict:
      '省电模式、飞行断网、物理保温一套连招行云流水。你把每一毫安都算进了骨子里，手机厂商的续航实验室应该请你当首席顾问。',
    shareQuote: '8% 电量出发，深夜安全到家还能从容插上充电器，这就是电量管理大师的松弛感。',
  },
  clutch_1: {
    id: 'clutch_1',
    title: '还剩 1% 也能活',
    badge: '极限 1% 奇迹',
    accent: '#ff3b5c',
    tagline: '玄学 1% 撑完了最漫长的 50 米，门开那一秒手都在抖。',
    verdict:
      '科学无法解释最后 1% 到底藏了多少电子，但你靠着当代通勤人的求生本能把它拉长成了永恒。插上充电线的那一刻，比中彩票还踏实。',
    shareQuote: '8% 出门，1% 压线刷开家门！谁懂最后那 1% 电量比前 99% 还耐用的含金量？',
  },
  weird_usage: {
    id: 'weird_usage',
    title: '你把电用在了最奇怪的地方',
    badge: '离谱耗电王',
    accent: '#c084fc',
    tagline: '命都可以不要，但热点、猫片和深夜朋友圈一个不能落。',
    verdict:
      '明明只剩一口气，你却拿宝贵的毫安去开热点、拍橘猫、刷夜宵视频。虽然最后跌跌撞撞活着进了家门，但手机电池已经决定连夜提交离职申请。',
    shareQuote: '只剩 8% 电还敢开热点、拍橘猫、刷短视频……我是真把电用在了最奇怪的地方。',
  },
  blackout: {
    id: 'blackout',
    title: '手机比你先撑不住',
    badge: '0% 黑屏阵亡',
    accent: '#ef4444',
    tagline: '屏幕闪过一圈微弱的菊花，彻底黑成了一面深夜反光镜。',
    verdict:
      '在彻底失去联系的那一秒，你清晰地从黑屏里看到了自己疲惫又好笑的倒影。没有导航、没有乘车码、没有门禁码——恭喜解锁 2005 年纯手工回家体验。',
    shareQuote: '8% 电量挑战失败！手机在半路彻底黑屏，留我一个人在夜风里练习原始人回家。',
  },
  red_zone_survivor: {
    id: 'red_zone_survivor',
    title: '红格冲线幸存者',
    badge: 'A 级稳妥到家',
    accent: '#f59e0b',
    tagline: '一路踩着红格惊险过关，既没失联也没阵亡。',
    verdict:
      '你在体面社交与保命省电之间走出了微妙的平衡木。虽然一路看着电量往下掉心跳加速，但最终还是带着 2%–3% 的余粮稳稳进了家门。',
    shareQuote: '8% 电量深夜通勤，踩着红格稳稳冲线到家！当代打工人的人机协同极限。',
  },
};

export function createInitialState() {
  return {
    battery: INITIAL_BATTERY,
    mah: INITIAL_BATTERY * MAH_PER_PERCENT,
    step: 0,
    lowPowerMode: false,
    weirdScore: 0,
    socialScore: 0,
    sanityScore: 0,
    flags: [],
    history: [],
    status: 'playing',
    endingId: null,
    lastEvent: null,
  };
}

export function getPowerZone(battery) {
  if (battery <= 0) return 'dead';
  if (battery <= 2) return 'critical';
  if (battery <= 5) return 'danger';
  return 'warn';
}

export function getEffectiveDrain(state, choice) {
  if (state.lowPowerMode && typeof choice.lowPowerDrain === 'number') {
    return choice.lowPowerDrain;
  }
  return choice.drain;
}

export function getCurrentStage(state) {
  if (state.status !== 'playing') return null;
  return STAGES[state.step] || null;
}

export function evaluateEnding(state) {
  if (state.battery <= 0) return ENDINGS.blackout;
  if (state.weirdScore >= 3) return ENDINGS.weird_usage;
  if (state.battery === 1) return ENDINGS.clutch_1;
  if (state.battery >= 4) return ENDINGS.master;
  return ENDINGS.red_zone_survivor;
}

export function applyChoice(state, choiceId) {
  if (state.status !== 'playing') {
    return state;
  }

  const stage = STAGES[state.step];
  if (!stage) {
    return state;
  }

  const choice = stage.choices.find((c) => c.id === choiceId);
  if (!choice) {
    throw new Error(`Unknown choiceId "${choiceId}" for stage "${stage.id}"`);
  }

  const effectiveDrain = getEffectiveDrain(state, choice);
  const batteryBefore = state.battery;
  const batteryAfter = Math.max(0, batteryBefore - effectiveDrain);
  const nextLowPower = state.lowPowerMode || Boolean(choice.enablesLowPower);
  const nextWeird = state.weirdScore + (choice.weird || 0);
  const nextSocial = state.socialScore + (choice.social || 0);
  const nextSanity = state.sanityScore + (choice.sanity || 0);
  const nextFlags = choice.flag && !state.flags.includes(choice.flag)
    ? [...state.flags, choice.flag]
    : [...state.flags];

  const logEntry = {
    step: state.step,
    time: stage.time,
    location: stage.location,
    choiceId: choice.id,
    actionTag: choice.actionTag,
    choiceLabel: choice.label,
    drain: effectiveDrain,
    mahDrain: effectiveDrain * MAH_PER_PERCENT,
    batteryBefore,
    batteryAfter,
    reaction: choice.reaction,
    toast: choice.toast,
    heavyApp: Boolean(choice.heavyApp),
    weird: choice.weird || 0,
  };

  const nextStep = state.step + 1;
  const hitZero = batteryAfter <= 0;
  const finishedAll = nextStep >= STAGES.length;
  const isEnded = hitZero || finishedAll;

  const nextState = {
    battery: batteryAfter,
    mah: batteryAfter * MAH_PER_PERCENT,
    step: isEnded ? (hitZero ? state.step : STAGES.length) : nextStep,
    lowPowerMode: nextLowPower,
    weirdScore: nextWeird,
    socialScore: nextSocial,
    sanityScore: nextSanity,
    flags: nextFlags,
    history: [...state.history, logEntry],
    status: isEnded ? 'ended' : 'playing',
    endingId: null,
    lastEvent: logEntry,
  };

  if (isEnded) {
    const ending = evaluateEnding(nextState);
    nextState.endingId = ending.id;
  }

  return nextState;
}

export function buildShareSummary(state) {
  const ending = ENDINGS[state.endingId] || evaluateEnding(state);
  const stopsCleared = state.battery <= 0
    ? `${state.history.length}/${STAGES.length} 站（中途黑屏）`
    : `${STAGES.length}/${STAGES.length} 站（安全到家）`;
  const keyActions = state.history
    .map((item) => `${item.time} ${item.actionTag}(-${item.drain}%)`)
    .join(' → ');

  return [
    `【《你的手机电量还能撑多久》夜归战绩】`,
    `结局：${ending.title}（${ending.badge}）`,
    `剩余电量：${state.battery}%（${state.mah} mAh）｜路段：${stopsCleared}`,
    `耗电轨迹：${keyActions}`,
    `点评：${ending.shareQuote}`,
  ].join('\n');
}

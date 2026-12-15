const toolCatalog=[
  {
    "id": 1,
    "title": "摆摊回本计算器",
    "description": "算出保本销量和预计盈亏",
    "aliases": "摆摊 成本 盈亏 利润",
    "path": "M3 9h18l-2-6H5L3 9q2 5 6 0 3 5 6 0 4 5 6 0M5 12v9h14v-9M10 21v-6h4v6",
    "key": null
  },
  {
    "id": 2,
    "title": "自由职业报价器",
    "description": "逐项计价，生成客户报价图",
    "aliases": "报价单 客户 接单 设计费",
    "path": "M5 3h14v18l-4-2-3 2-3-2-4 2zM9 7l3 3 3-3m-6 4h6m-6 3h6m-3-4v7",
    "key": "quotes-v1"
  },
  {
    "id": 3,
    "title": "烘焙接单成本",
    "description": "从每炉用料算到单件售价",
    "aliases": "蛋糕 甜点 配方",
    "path": "M3 20h18M5 20l-2-9h18l-2 9M5 11a4 4 0 0 1 3-6q4-6 8 0a4 4 0 0 1 3 6M9 14l1 3m5-3-1 3",
    "key": null
  },
  {
    "id": 4,
    "title": "多人旅行分账",
    "description": "按参与人分摊，列出转账明细",
    "aliases": "AA 聚餐 平摊 记账",
    "path": "M3 7h17l-4-4m5 14H4l4 4M3 7l4 4m14 6-4-4",
    "key": "group-v1"
  },
  {
    "id": 5,
    "title": "背书挖空纸",
    "description": "选字遮盖，打印练习与答案",
    "aliases": "填空 默写 记忆 复习",
    "path": "M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14",
    "key": null
  },
  {
    "id": 6,
    "title": "羽毛球轮转排场",
    "description": "轮流上场，平衡出场次数",
    "aliases": "羽球 分组 排班",
    "path": "M3 5h18v14H3zM3 9h18M3 15h18M12 5v14M6 9v6m12-6v6",
    "key": null
  },
  {
    "id": 7,
    "title": "轮班族休息日历",
    "description": "排 1 至 90 天班表，查最长连休",
    "aliases": "倒班 排班 班表",
    "path": "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5",
    "key": "form-7"
  },
  {
    "id": 8,
    "title": "小时工核薪单",
    "description": "核对工时、实收和差额",
    "aliases": "工资 薪水 时薪",
    "path": "M12 2a10 10 0 1 0 .01 0M12 6v6l4 2",
    "key": "form-8"
  },
  {
    "id": 9,
    "title": "装修报价比对",
    "description": "按项目核对缺项与价差",
    "aliases": "装潢 预算",
    "path": "M3 11l9-8 9 8M5 10v11h14V10M8 14h8m-8 3h5",
    "key": "form-9"
  },
  {
    "id": 10,
    "title": "满减反算器",
    "description": "比较直接买和凑单的花费",
    "aliases": "凑单 折扣 优惠券",
    "path": "M4 20L20 4M7 4a3 3 0 1 0 .01 0M17 14a3 3 0 1 0 .01 0",
    "key": "form-10"
  },
  {
    "id": 11,
    "title": "开封日期贴",
    "description": "生成开封与到期日期标签",
    "aliases": "保质期 过期 日期",
    "path": "M3 3h9l10 10-9 9L3 12zM8 7a1 1 0 1 0 .01 0",
    "key": "form-11"
  },
  {
    "id": 12,
    "title": "宠物寄养交接卡",
    "description": "整理口粮、作息和照护事项",
    "aliases": "猫 狗 喂养",
    "path": "M5 17Q12 4 19 17Q20 22 12 20Q4 22 5 17M4 8v2m5-6v2m6-2v2m5 2v2",
    "key": null
  },
  {
    "id": 13,
    "title": "冰箱清菜计划",
    "description": "用现有食材安排三餐",
    "aliases": "剩菜 菜谱 食谱",
    "path": "M3 12h18q-1 8-9 8t-9-8M9 20h6M7 9Q4 7 7 5m5 4q-3-3 0-6m5 6q-3-2 0-4",
    "key": "form-13"
  },
  {
    "id": 14,
    "title": "错题重练纸",
    "description": "整理错题，分开打印答案",
    "aliases": "复习 刷题 打印",
    "path": "M6 3h12v18H6zM9 8h6m-6 4h4m-4 4h3M15 16l2 2 5-6",
    "key": null
  },
  {
    "id": 15,
    "title": "面试事例练习卡",
    "description": "用四个步骤梳理真实经历",
    "aliases": "求职 STAR 简历",
    "path": "M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6",
    "key": null
  },
  {
    "id": 16,
    "title": "口播时长校准",
    "description": "按自己的语速估算时长",
    "aliases": "朗读 视频 文案 字数",
    "path": "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8",
    "key": null
  },
  {
    "id": 17,
    "title": "婚宴排桌助手",
    "description": "按组排桌，检查剩余座位",
    "aliases": "婚礼 座位 宾客",
    "path": "M12 6a6 6 0 1 0 .01 0M10 2h4m-4 20h4M2 10v4m20-4v4",
    "key": null
  },
  {
    "id": 18,
    "title": "行李限重规划",
    "description": "分开核算随身与托运行李",
    "aliases": "旅行 飞机 超重",
    "path": "M4 7h16v13H4zM9 7V3h6v4M7 20v2m10-2v2M8 11v5m8-5v5",
    "key": "form-18"
  },
  {
    "id": 19,
    "title": "电商促销底价",
    "description": "计入运费和抽佣反算售价",
    "aliases": "利润 折扣 佣金",
    "path": "M2 4h3l3 12h11l3-9H6M9 20h1m7 0h1M11 11h6",
    "key": null
  },
  {
    "id": 20,
    "title": "寄件体积重估算",
    "description": "比较实重与体积重",
    "aliases": "快递 物流 运费 抛重",
    "path": "M2 5h12v12H2zM14 9h4l4 5v3h-8M7 17a2 2 0 1 0 .01 0M18 17a2 2 0 1 0 .01 0",
    "key": null
  },
  {
    "id": 21,
    "title": "搬家箱号索引",
    "description": "按物品查箱号，生成标签",
    "aliases": "收纳 打包 找东西",
    "path": "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5v4",
    "key": "hz21"
  },
  {
    "id": 22,
    "title": "球局计分板",
    "description": "逐局记分，支持撤销",
    "aliases": "比分 运动 记分",
    "path": "M2 5h20v14H2zM12 5v14M6 10l1-1v6M16 10h3l-3 5h3",
    "key": "hz22"
  },
  {
    "id": 23,
    "title": "家庭补货清单",
    "description": "根据每周用量估算补货日",
    "aliases": "购物 采购 库存",
    "path": "M9 5h11M9 12h11M9 19h11M2 5l2 2 3-4M2 12l2 2 3-4M2 19h4",
    "key": "hz23"
  },
  {
    "id": 24,
    "title": "家庭食材尝试记录",
    "description": "按日期整理尝试记录",
    "aliases": "饮食 辅食",
    "path": "M5 3v6q3 4 6 0V3M8 3v18M18 21V3q-5 5-4 11h4",
    "key": "hz24"
  },
  {
    "id": 25,
    "title": "考试分段计时",
    "description": "分配阅读、作答和检查时间",
    "aliases": "倒计时 模考",
    "path": "M12 5a8 8 0 1 0 .01 0M9 2h6m-3 0v3m0 8 4-4m2-2 2-2",
    "key": "hz25"
  },
  {
    "id": 26,
    "title": "报名照体积达标",
    "description": "按尺寸和文件大小导出照片",
    "aliases": "证件照 压缩 图片 KB 像素",
    "path": "M4 2h16v20H4zM12 6a3 3 0 1 0 .01 0M7 18q5-9 10 0",
    "key": null
  },
  {
    "id": 27,
    "title": "文件页序助手",
    "description": "整理图片顺序与页面方向",
    "aliases": "PDF 合并 排序 扫描",
    "path": "M8 2h12v16H8zM4 6v16h12M11 7h6m-6 4h6",
    "key": null
  },
  {
    "id": 28,
    "title": "会议行动清单",
    "description": "从纪要中整理分工与期限",
    "aliases": "待办 纪要 任务",
    "path": "M5 5h14v16H5zM9 3h6v4H9zM8 13l3 3 5-6",
    "key": "hz28"
  },
  {
    "id": 29,
    "title": "提前还款情境表",
    "description": "对比两种还款方案的估算",
    "aliases": "房贷 月供 贷款 利息",
    "path": "M3 3v18h18M6 7l6 6 3-3 6 6m-5 0h5v-5",
    "key": null
  },
  {
    "id": 30,
    "title": "桌面饮水打卡纸",
    "description": "按个人计划记录每天杯数",
    "aliases": "喝水 计划",
    "path": "M4 3h16l-2 18H6zM5 10q4-3 7 0t7 0",
    "key": "hz30"
  }
];

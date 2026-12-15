# 化自在小工具开发与验收

2026-12-14 · 离线网页版第一版 · 原清单 30 项

[打开单文件工具箱](./化自在工具箱.html) · [源码目录](./)

## 使用与范围

直接用 Edge 或 Chrome 打开单文件版。无需安装、账号和服务器。首页按用途检索，点星号收藏。可用文件地址后加 #1 到 #30 直达对应工具。默认值用于演示，使用前换成自己的数据。表格内的验收要点是检查项，实测范围见下文。

本版覆盖最小功能。高级功能假设、付费、跨端同步、微信与抖音原生小程序均未实施。会议按文本规则拆分，负责人和时间需手动确认。文件页序支持图片输入，打印时可选另存 PDF。还款情境为固定假设的演算。清菜计划使用内置菜例，食材记录不做医学判断。

收藏、最近打开和部分工具数据使用当前浏览器本地存储，未加密。换浏览器、移动文件或清除浏览数据可能看不到旧记录。私人备注随报价版本保存在本机，导出客户图仅绘制公开字段。请保留同一入口，重要结果另存，公用电脑使用后可点页脚清除本机记录。

## 实现索引

按原开发清单顺序编号。a.js 负责 01–06，b.js 负责 07–18，c.js 负责 19–30。app.js 提供路由、收藏、记录和图片排版，catalog.js 保存标题。修改后在源码目录执行 node build.mjs 重新生成单文件。

|编号|工具|最小功能|验收要点|
|---|---|---|---|
|01|摆摊回本计算器|填固定成本、单价、单份成本和预计销量，计算保本份数|单价不高于变动成本时提示无法靠增加销量回本|
|02|自由职业报价器|输入交付项、数量和修改次数，输出客户报价图|客户图隐藏底价与内部备注，逐行校对合计|
|03|烘焙接单成本|把原料采购规格换算成每炉成本，加入包装和人工|克与千克换算，体积转质量需用户填依据|
|04|多人旅行分账|每笔勾选付款人与受益人，输出谁给谁多少钱|分摊到分，退款、垫付和部分参与者守恒|
|05|背书挖空纸|粘贴自有文字，点词遮盖，生成练习及答案两页|重复词单独定位，保留标点与换行|
|06|羽毛球轮转排场|填人数、场地数与轮次，生成对阵表|同轮不得重复出场，显示每人上场与轮空次数|
|07|轮班族休息日历|选首班日期和班次循环，生成未来30天休息表|跨月、夜班归属、调班不破坏原循环|
|08|小时工核薪单|逐日填工时与约定单价，汇总应收与实收差额|跨夜拆分、休息扣时、不同费率分列|
|09|装修报价比对|把两份报价按面积与项目对齐，标出缺项和差额|不同单位不直接比价，缺项不得当零元|
|10|满减反算器|输入商品、门槛和优惠，比较凑与不凑的实际支出|排除不参加商品，避免把多花钱标成省钱|
|11|开封日期贴|输入开封日和开封后期限，导出带日期标签|同时保留包装标注日期，明确按自然日计算规则|
|12|宠物寄养交接卡|填写日常作息、口粮和照护事项，生成交接页|联系方式默认隐藏，交接事项可勾选|
|13|冰箱清菜计划|选剩余食材和人数，生成三餐清单与缺料清单|优先使用现有食材，不推断食品是否安全|
|14|错题重练纸|手动录题、遮答案、生成可打印练习页|题号与答案稳定对应，裁掉个人信息|
|15|面试事例练习卡|填岗位与事例，按情境、任务、行动、结果组织回答|不虚构履历，删除私人单位名称后分享|
|16|口播时长校准|贴文案，计时试读一段，用本人语速估算总时长|数字、停顿、混合语言允许手调|
|17|婚宴排桌助手|按小组人数、桌容量试排，生成桌号表|同组尽量不拆，未安排人数单列，分享用昵称|
|18|行李限重规划|选人数、天数和限重，累计物品重量|托运和随身分开，限额由用户填|
|19|电商促销底价|填进货、包装、运费和抽佣比例，反算保本售价|抽佣基数可改，退款与补贴单列|
|20|寄件体积重估算|填长宽高、实重和用户提供的计费系数，比较计费重|尺寸单位、进位规则与承运商费率必须注明|
|21|搬家箱号索引|输入箱号、房间和物品，搜索并生成标签|重名归类、离线可读、导出前隐藏贵重物品|
|22|球局计分板|选局数与昵称，逐局计分并回退|误触可撤销，重新进入恢复进度|
|23|家庭补货清单|填库存与每周用量，估算何时补货|用量为零时不推算，单位分组|
|24|家庭食材尝试记录|记录已尝试食材、日期和家长备注|不判定过敏、不自动给出医学或喂养建议|
|25|考试分段计时|预设阅读、作答、检查三段时间，显示剩余量|退后台再进按真实时间恢复|
|26|报名照体积达标|选择目标文件大小与像素，导出前显示是否达标|先核实容器图片编码与本地保存，保留原图|
|27|文件页序助手|手选图片排顺序，预览页码和横竖方向|先验证文件导出能力与内存上限|
|28|会议行动清单|先用用户粘贴的文字提取任务、负责人和期限|未指定负责人时留空，逐条确认|
|29|提前还款情境表|输入剩余本金、年利率和期限，比较两种还款情境|列出假设和银行差异，不作决策承诺|
|30|桌面饮水打卡纸|填个人计划和杯量，手动记录与回看|不建议统一摄入量，不依赖后台推送|

## MIT 源码参考

实现采用自行编写的 HTML、CSS 和 JavaScript。无外部包、字体、网络请求或第三方源码。下表列出可回查的 MIT 参考实现，未打包。以后引入代码前须核对具体版本与依赖，保留版权与许可文本。许可不明确、多段声明及其他许可证项目未列入。

|参考仓|对应功能|固定版本|许可|
|---|---|---|---|
|[MikeMcl/decimal.js](https://github.com/MikeMcl/decimal.js)|金额精度|[源码](https://github.com/MikeMcl/decimal.js/blob/b11041a9c9086bec36be6004c979866f00a773e1/decimal.js)|[MIT](https://github.com/MikeMcl/decimal.js/blob/b11041a9c9086bec36be6004c979866f00a773e1/LICENCE.md)|
|[al1abb/invoify](https://github.com/al1abb/invoify)|报价附加项|[源码](https://github.com/al1abb/invoify/blob/3859b3cbae28ca4ec559db5ef87e41b798740340/app/components/invoice/form/Charges.tsx)|[MIT](https://github.com/al1abb/invoify/blob/3859b3cbae28ca4ec559db5ef87e41b798740340/LICENSE)|
|[spliit-app/spliit](https://github.com/spliit-app/spliit)|分账余额|[源码](https://github.com/spliit-app/spliit/blob/f293974bb3f0da063c1ced76a4abeb48eddee1e3/src/lib/balances.ts)|[MIT](https://github.com/spliit-app/spliit/blob/f293974bb3f0da063c1ced76a4abeb48eddee1e3/LICENSE)|
|[julkue/mark.js](https://github.com/julkue/mark.js)|按区间挖空|[源码](https://github.com/julkue/mark.js/blob/7f7e9820514e2268918c2259b58aec3bd5f437f6/src/lib/mark.js)|[MIT](https://github.com/julkue/mark.js/blob/7f7e9820514e2268918c2259b58aec3bd5f437f6/LICENSE)|
|[Swapratim/Badminton](https://github.com/Swapratim/Badminton)|双打轮换|[源码](https://github.com/Swapratim/Badminton/blob/868a256df042758227199cc14d4e4f17db0f5a3f/public/scheduler.js)|[MIT](https://github.com/Swapratim/Badminton/blob/868a256df042758227199cc14d4e4f17db0f5a3f/LICENSE)|
|[albert-gonzalez/easytimer.js](https://github.com/albert-gonzalez/easytimer.js)|计时|[源码](https://github.com/albert-gonzalez/easytimer.js/blob/7cc09eee8106fca60914c82bbfdc059d4bef5617/src/easytimer/easytimer.js)|[MIT](https://github.com/albert-gonzalez/easytimer.js/blob/7cc09eee8106fca60914c82bbfdc059d4bef5617/LICENSE.md)|
|[jakesgordon/javascript-state-machine](https://github.com/jakesgordon/javascript-state-machine)|计分撤销|[源码](https://github.com/jakesgordon/javascript-state-machine/blob/2ae84bbbaad13103be43b3e0a24c077002e2301a/src/plugin/history.js)|[MIT](https://github.com/jakesgordon/javascript-state-machine/blob/2ae84bbbaad13103be43b3e0a24c077002e2301a/LICENSE)|
|[Donaldcwl/browser-image-compression](https://github.com/Donaldcwl/browser-image-compression)|图片体积|[源码](https://github.com/Donaldcwl/browser-image-compression/blob/d933bc8e483a9853ed2b57338e035e8c45e40dc7/lib/image-compression.js)|[MIT](https://github.com/Donaldcwl/browser-image-compression/blob/d933bc8e483a9853ed2b57338e035e8c45e40dc7/LICENSE)|
|[Hopding/pdf-lib](https://github.com/Hopding/pdf-lib)|PDF 页序|[源码](https://github.com/Hopding/pdf-lib/blob/93dd36e85aa659a3bca09867d2d8fac172501fbe/src/api/PDFDocument.ts)|[MIT](https://github.com/Hopding/pdf-lib/blob/93dd36e85aa659a3bca09867d2d8fac172501fbe/LICENSE.md)|
|[wanasit/chrono](https://github.com/wanasit/chrono)|中文期限|[源码](https://github.com/wanasit/chrono/blob/59d0b2b3004a26340ef75a27ac73c6c7b9bd8d87/src/locales/zh/hans/parsers/ZHHansDeadlineFormatParser.ts)|[MIT](https://github.com/wanasit/chrono/blob/59d0b2b3004a26340ef75a27ac73c6c7b9bd8d87/LICENSE.txt)|
|[parallax/jsPDF](https://github.com/parallax/jsPDF)|打印换行|[源码](https://github.com/parallax/jsPDF/blob/20d32998267745aa5336e299baa65d4f45916fb5/src/modules/split_text_to_size.js)|[MIT](https://github.com/parallax/jsPDF/blob/20d32998267745aa5336e299baa65d4f45916fb5/LICENSE)|

## 验证记录

- Node 语法检查和单文件构建通过。使用本机 Edge 隔离会话打开单文件，30 项均能进入。375 像素视口逐页检查，未发现页面横向溢出。搜索“报价”得到两项，收藏刷新后保留。
- 首批样例核对了保本量 26 份、报价 650 改为 550、每炉 24 元、分账 10 和 70 元、按字挖空和 8 人轮转。首批部分逻辑先用隔离测试运行，未逐项覆盖全部异常输入。
- 07–18 分别提交示例表单。下载报价 PNG 作为输入，再编码下载 JPEG。两张图片调整次序后打印为两页，挖空练习与答案打印为两页。打印通过浏览器生成 PDF 验证，未连接实体打印机。
- 测试搬家、补货及食材记录刷新恢复，计分刷新撤销，分段计时刷新暂停与继续，会议无负责人时留空，饮水添加及撤销。
- 浏览器测试工具独立运行，不随项目分发。未完成手机实机、所有输入边界、长时间后台计时、极限图片和完整业务验收。

## 2026-12-15 更新

- 目录支持常用词搜索、组合筛选、详情页相关工具和独立 HTML 下载。单文件不包含浏览器中的个人记录。
- 生意与账目新增利润目标、报价差额、整炉实收、分账撤销、工时冲突提示、可比项汇总、凑单区间和还款情境对比。
- 生活与家庭增加连休统计、到期倒计时、寄养晚数、食材余量提示、婚宴加桌估算、三款清单编辑以及饮水计划进度。
- 学习与办公增加间隔挖空、选题打印、回答统计、目标口播字数、分段计时恢复和会议保存失败提示。
- 运动与出行增加轮空名单、逐人超重提示、同批计费重合计及计分重做。图片与文件增加留白底色选择及移除页面撤销。
- 分组验证各工具的新增功能。整合后在 Edge 320 和 1280 像素下分别打开网页版、单文件版全部 30 项，核对页面标题、相关链接和横向溢出，另测搜索、收藏和最近记录。未做手机实机验收。

## 公共打印与分页

02、05、07～18、28 共 15 款使用独立打印排版。02 只打印公开报价，05 默认仅练习，勾选后答案另起一页，14 生成时选择是否附答案，28 只输出已核对且有任务文字的行动。使用浏览器打印时请关闭浏览器自行添加的页眉页脚。修改输入后请重新生成结果。

在仓库根目录运行 `python tools/print_test.py`，需 Edge、Python Playwright 和 PyMuPDF。测试在断网浏览器中检查网页和单文件的 PDF 文本、答案分页、36 份模板打印区域及还原行为，测试样张写入系统临时目录。不含实体打印机验证。

## 分账与报价验证

分账默认均摊，可改成逐人填写金额，合计须与支付或退款总额相符。旧版已存的记录均按用户数据保留，不自动识别并删除同金额的示例。保存失败时保留表单和原结算，跨页面写入前比对已读取版本，不能替代多窗口事务锁。

运行 `python tools/ledger_test.py` 验证 10.01 元三人均摊、按金额退款、删除撤销、写入失败、旧页面冲突、报价 5 分的半额分期和零固定成本持平场景。

## 小店经营场景

用 `node shared/delivery.mjs build shared/example-costs.json costs-demo` 打包 01、02、03、04、10、19、20。运行 `python tools/costs_test.py costs-demo/tools.html` 比较网页、完整离线和组合交付。烘焙备料可填第五列库存，只抵扣下一单整包采购，不改变本炉耗用成本。满减按一次优惠比较最多 30 件候选商品，重复单价代表多件。促销价使用按比例计佣、汇总后舍入模型，不包含平台另行收取的费用。运费按相同包裹逐件进位，承运系数、首续重及费率由使用者填写。

## 排班、核薪、装修与还款

运行 `node shared/delivery.mjs build shared/example-shift.json shift-demo` 和 `python tools/shift_test.py shift-demo/tools.html` 复测网页、单文件和组合包。轮班以自然日生成全天日历事件，未来重新导入时请核对日历客户端的重复事件处理。核薪按班次取整到分，跨夜余差记入次日。装修比价先按各自数量列总价，另列同项目同单位的对齐金额。还款比较按固定利率等额本息模拟，费用仅计用户填写的一次性金额，不含其他合同条款。日历文件结构已检查，未测试手机日历导入。

## 学习与办公复审

运行 `node shared/delivery.mjs build shared/example-practice.json practice-demo` 和 `python tools/practice_test.py practice-demo/tools.html`。检查网页、完整离线版、组合包和六个单款包。覆盖背书自测隐藏原文、错题分组 PDF 及答案页、面试脱敏和追问、分段口播估时、模拟时钟前进与页面可见性恢复、暂停后刷新、写入失败、会议多行字段及版本号保留。未做真实手机长时间后台计时验证。

## 家庭生活复审

执行 `node shared/delivery.mjs build shared/example-home.json home-demo` 和 `python tools/home_test.py home-demo/tools.html`。覆盖 11、12、13、21、23、24、30 的闰日与跨年日期、寄养交接及隐私 PDF、优先与排除食材、库存调整、撤销最近一次删除、写入失败与饮水补记。删除撤销只在当前工具页面保留，切换或刷新后失效。三餐筛选基于内置菜例和名称匹配，无法判断实际库存量、过敏风险或食材状态。

## 出行与活动复审

运行 `node shared/delivery.mjs build shared/example-events.json events-demo` 和 `python tools/events_test.py events-demo/tools.html`。覆盖双打轮转和锁轮退赛、宴席整组重排、行李克级转移建议、领先两分和写入失败、透明图转 JPEG 与无法达标提示、多图排序旋转和 PDF 页数。婚宴在首轮未排完时最多对 60 组尝试 30000 次搜索，达到上限不代表无解。行李按单件重量提供同类转移示例，不更改原清单。JPEG 质量值为编码器请求值，仍须核对实际成品和报名方要求。

## 成品图片

报价图突出合计和各行小计，分账图单独列出转账方案和成员余额。错题工具勾选答案后可以单独下载答案图，练习图保持无答案。运行 `python tools/poster_test.py` 验证两种版本的 PNG 可读性、文字边界、报价隐私和答案隔离。

### 备料、箱贴和赛程图片

烘焙图分开列出需采购和库存足够的食材。搬家标签只取箱号、房间和公开清单。羽毛球图按轮列出时间、对阵、轮空及出场统计。短内容直接下载，长内容逐张预览并按页码保存，超过 80 张时请分批导出。运行 python tools/poster_test.py 验证网页与独立工具箱，包含 30 轮分页完整性和最后一页 PNG 下载。

### 寄养、开封、婚宴及会议成品

开封日期贴支持 1 至 24 份同款双列打印，寄养交接图分日展示核对状态，婚宴图优先列出未安排组，会议图片只列已核对的非空任务。执行 python tools/document_test.py 验证网页与完整单文件的下载图、隐私字段及 24 张标签的 PDF 文本数量。实体纸张的分页受打印机设置影响。

### 比分、补货、经营和面试图片

球局按当前已保存的局数及分数生成实时图或赛果。补货只导出当前筛选范围，数量按两周用量减录入库存估算。出摊图展示三档销量，条长表示份数。面试图使用已遮盖指定名称的回答，导出前仍须自行检查其他身份信息。执行 python tools/result_test.py 验证实际下载、决胜分撤销、筛选和脱敏。

### 月历与进度图片

07 按周一开头绘制月历，跨月按实际查看天数分区，长班名用编号对照。08 分日显示跨夜薪资、工时和应收实收。18 逐人区分随身和托运限额，超重以文字和红色条标记。30 按选定日期向前取七天，使用各日已记录目标；未记录与未达成分开。执行 python tools/charts_test.py 检查网页、完整离线与四个单款包的 PNG 输出、闰日、跨年分页、跨夜金额及历史记录。

### 成本与比较成品

09 区分原始总价、对齐价和缺项；10 拆开当前加购与备选组合；13 单列采购和现有用量；16 仅展示时长及字数；19 列明固定或按售价计佣；20 展示实际与体积重以及逐件进位；29 分开利息和扣费后总支出。执行 python tools/comparison_test.py 在网页、完整离线版、逐款独立包验证下载 PNG、关键数字及口播原文排除。

# 其他迁出项目并入 `kongliuli/huazizai` 规划

更新日期：2026-12-21

## 目标

把已经迁出的、适合进入化自在产品体系的项目纳入同一个仓库，保留来源、运行边界和独立发布能力。迁移分为“可运行产品”“可复用底座”“原生工程归档”三类，避免把历史快照、构建产物和未验收项目混在首页发布目录。

## 当前盘点

| 来源 | 当前状态 | 目标目录 | 处理 |
|---|---|---|---|
| 10 个核心作品 | 已在 `apps/`、`products/`、首页展陈 | 保持现状 | 不重复迁移 |
| 4 个纪念册 | `apps/book|food|pet|year` 已在库，展示页共用 `products/pets` | `products/pets` 后续可拆展示页 | 单独提交展示页时再做 |
| `pair`、`quiz` | 已在 `apps/`，暂无独立产品页 | `products/tongpin` 或独立展示页 | 先做信息架构，不阻塞 |
| 职场群聊样板 | 已独立研究、Codex Site 已公开 | `games/chat-stories/office-rectify` | 本轮纳入源码与剧本，暂不接首页 |
| 四套新群聊剧本 | 在 Google Drive，未入仓库 | `games/chat-stories/stories` | 本轮纳入 JSON 与校验器 |
| 公共聊天底座 | 在 Google Drive，未入仓库 | `shared/chat/{interactive-engine,artifact-exporter,host-bridge,sound-fx}` | 本轮纳入可复用源代码 |
| `WeChat-1B-2A` 原生工程 | 本地多版本、约 208 MB，未发布 | `archive/wechat-1b-2a` 精选交付版 | 不复制全部历史快照，先建立清单与独立版本策略 |
| `Toolhub` | 约 666 MB，独立 Git，职责与化自在工具箱重叠 | 不直接并入 | 先做重复能力对照，避免双份工具和大文件进入主站 |

## 目录规划

```text
huazizai/
├─ apps/                         # 可直接访问的独立网页应用
├─ products/                     # 作品介绍与展示页
├─ tools/                        # 30 款生活工具
├─ pocket/                       # 离线资源包管理
├─ games/
│  └─ chat-stories/
│     ├─ stories/                # JSON 剧本，不直接等于已发布页面
│     ├─ office-rectify/         # 现有职场剧播放壳和样板剧本
│     ├─ validation/             # 剧本结构校验
│     └─ README.md               # 接入说明与状态
├─ shared/
│  └─ chat/
│     ├─ interactive-engine/
│     ├─ artifact-exporter/
│     ├─ host-bridge/
│     └─ sound-fx/
├─ archive/                      # 已迁出但暂不进入主站发布链的精选归档
└─ docs/migrations/              # 来源、边界、提交与验收记录
```

`games/chat-stories` 是剧本源资产层。第 3 批已经新增 `apps/chat-stories` 统一播放页，但尚未把它加入首页展陈，先通过独立 URL 验收。

## 分批提交

1. **聊天互动剧资产与公共底座**。四套 JSON、校验器、职场群播放壳和四个公共模块。状态为本地工作树待验证后提交。
2. **迁移规划与来源记录**。本文件和 `games/chat-stories/README.md`，与第一批一起提交，之后仍可拆成独立提交审阅。
3. **通用选集播放页**。已完成选集页、单剧路由、剧本元信息，图鉴和结果卡按剧本隔离，不修改已公开职场群站点。
4. **手机与离线验收**。已完成五套剧本的 390×844 移动布局、直达、切换、重开、图鉴和结果卡下载验收。五套剧本全部结局的全量路线验收仍需单独补一轮。
5. **产品入口**。第 3、4 批通过后再增加首页或 `/products/` 链接。
6. **原生工程精选归档**。从 `WeChat-1B-2A` 选择最终验证版和必要测试。`v8`～`v23` 历史快照、重复 ZIP、截图批次和未验收副本继续留在原位置或单独归档仓库。

## 事实、判断与未验证项

- **事实**：当前主仓库已有 16 个 `/apps/` 应用、11 个 `/products/` 展示页、30 款工具、`pocket/`、短片影院和首页展陈。
- **事实**：四套新剧本结构校验已通过，公共引擎跑通 83 条路线、20 个结局。
- **判断**：聊天互动剧应作为 `games/` 源资产管理，统一播放壳成熟后再进入 `apps/`。
- **判断**：`WeChat-1B-2A` 与 `Toolhub` 不宜把全部历史和构建产物直接合并进主站。
- **未验证**：四套新剧本的真人阅读节奏、微信真机表现、公开分发接受度。

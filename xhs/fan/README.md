# 水拓漆扇 2.0.0 小红书送审版

2026-12-15 · 原工具 6afb11919ad3610015aa3bf2 · 原名水拓漆扇。原包因相册调用位置未通过平台预检。修订版在真实点击回调中直接请求保存，禁止脚本触发。四组模拟复测通过后已上传送审，回查 2.0.0 审核中，线上 1.1.0。

## 来源与构建

化自在仓库 codex/xhs-fan-2.0 分支，基于 eba3c4b。apps/fan 保持网页版本不变。xhs/fan 的 game.js 与 index.html 从用户指定的水拓漆扇-8c00d0b 独立副本移植，保留新版纸纹、取景、手拓和留样。远端没有核实到该冻结提交。容器接口与旧存档按 1.1.0 的 07-lacquer-fan 交付包对照实现。mini_tool.json 沿用旧版 false，需在真实设备核查运行负荷。

在本目录使用 PowerShell 7 和 Node 运行以下命令。送审归档文件名为 07-lacquer-fan-2.0.0-review.zip。已提交，无需重复送审。

    ./build.ps1 -Destination ./dist

根目录仅含 index.html、app.js、mini_tool.json。源目录中的 index.html 依赖合并脚本，请打开构建后的入口。普通浏览器仅可预览制作，扇匣和水纹保存在本次会话内，保存相册和带图评论需要小红书容器。评论只请求打开编辑器，取消或失败时不自动保存或代发。

## 验收

本次交付 ZIP 的 SHA-256 为 74D34E37852AB74CB0DA706C4FA52374BACAA3B476C9F091C9C4C941F55C4689。重新压缩的时间戳可能改变包摘要。四次离线 Edge 测试从该 ZIP 解压后的入口启动。需要 playwright-core 与 Edge，命令中的入口可换为已解压的 index.html。

    node smoke.cjs ./dist/07-lacquer-fan-2.0.0/index.html ./dist/baseline --host --baseline
    node smoke.cjs ./dist/07-lacquer-fan-2.0.0/index.html ./dist/reopen --host
    node smoke.cjs ./dist/07-lacquer-fan-2.0.0/index.html ./dist/compact --host --compact
    node smoke.cjs ./dist/07-lacquer-fan-2.0.0/index.html ./dist/manual --host --manual

- 390×844 金桂夜航团扇通过，1080×1440 PNG 与冻结版同路线文件哈希一致。
- 旧扇匣模拟记录可见，新增作品保留旧条目。留样写入并用模拟数据重新载入页面后可恢复。
- 360×720 折扇旋转入水、迎光、题写春雨及装裱导出通过。
- 手拓两段指针拖动、收扇与一纹三作 1440×1920 PNG 通过。
- 各组均覆盖模拟拒绝相册权限后重试、评论路由失败后重试、同一成品图传递。未使用真实账号。人工拖动采用鼠标模拟，按钮采用触控模拟。

## 上线前

在工作台核对原 AppID、2.0.0 版本可用性、相册权限和性能申报。先用候选包生成预览，在 Android、iOS 各走一次理纹、补染、迎光、相册拒绝与重试、评论编辑器取消、重开留样、连续三次制作，并在有旧数据的升级环境验证扇匣。留意旧 WebView 对弹窗、现代 CSS 和 JS 的兼容性。出现遮挡、黑屏、假成功、原记录丢失时暂停送审。

扇匣继续使用 lacquer_fan_box_v2，最近 8 张缩略图，满额新作会替换最早条目。水纹最多 8 份，独立存储，满额需主动删除。读写失败不清空历史数据。升级前建议保留原 1.1.0 包并另存重要成品。

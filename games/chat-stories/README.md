# 群聊互动剧源资产

这里保存互动剧的剧本、现有播放壳和公共底座源代码。它们暂时不自动出现在化自在首页，也不代表已经完成新剧本的移动端验收或公开发布。

## 内容

- `stories/` 四套新剧本 JSON
- `office-rectify/` 《大厂牛马整顿职场》播放壳和样板剧本
- `validation/validate_scripts.mjs` 剧本结构、路线和结局可达性检查
- `../../shared/chat/` 四个可复用模块

## 本地校验

```powershell
node games/chat-stories/validation/validate_scripts.mjs
```

当前四套剧本已通过结构校验。后续统一播放页应做到剧本标题、统计数值、图鉴存储键、分享卡文件名和切换中断状态彼此隔离。

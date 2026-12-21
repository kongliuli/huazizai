# 群聊互动剧统一播放页

入口：`/apps/chat-stories/`

支持五套剧本的统一选集和单剧直达：

```text
/apps/chat-stories/?story=office-rectify
/apps/chat-stories/?story=client-revision-hell
/apps/chat-stories/?story=friend-aa-bill
/apps/chat-stories/?story=newyear-family-group
/apps/chat-stories/?story=roommate-chaos
```

每套剧本使用独立的本机收藏键 `unlocked_endings:<story-id>`，结局图鉴不会互相覆盖。结果卡下载文件名包含剧本 ID，例如 `friend-aa-bill-result.png`。

本页复用 `shared/chat` 的剧情状态机、宿主桥接、音效和海报导出能力。剧本文件仍保存在 `games/chat-stories`，便于内容和播放壳分开维护。

# 化自在

[打开作品集](https://kongliuli.github.io/huazizai/)　

浏览器里的十件小作品。无需注册，可以在手机上画一把扇、排几张照片、和朋友轮流答题。

| 作品 | 入口 |
| --- | --- |
| 水拓漆扇 | [滴墨制扇](https://kongliuli.github.io/huazizai/apps/fan/) |
| 电子痛包 | [排布徽章](https://kongliuli.github.io/huazizai/apps/itabag/) |
| 胶卷档案袋 | [制作照片档案](https://kongliuli.github.io/huazizai/apps/film/) |
| 星语塔罗 | [带着问题抽牌](https://kongliuli.github.io/huazizai/apps/starwhisper/) |
| 小卡工作室 | [装裱一张照片](https://kongliuli.github.io/huazizai/apps/photocard/) |
| 史镜 | [历史人物性格测试](https://kongliuli.github.io/huazizai/apps/shijing/) |
| 同频 | [同屏三题](https://kongliuli.github.io/huazizai/apps/tongpin/) · [好友猜题](https://kongliuli.github.io/huazizai/apps/quiz/) · [异地同玩](https://kongliuli.github.io/huazizai/apps/pair/) |
| 今日穿搭签 | [整理衣橱](https://kongliuli.github.io/huazizai/apps/wardrobe/) |
| 星星发牌了 | [牌画与日记](https://kongliuli.github.io/huazizai/apps/stars/) |
| 人生 K 线 | [记录年份](https://kongliuli.github.io/huazizai/apps/kline/) |

## 在电脑上运行

整个仓库是可部署的静态网页。可在仓库根目录运行以下命令，再打开 [本地首页](http://127.0.0.1:8765/)。

    python -m http.server 8765 --bind 127.0.0.1

首页使用相对地址，作品独立运行。浏览器会在本机处理照片、答卷和记录。不同平台版本的进度不互通。清除网页存储会丢失本地记录，请自行保存想留下的成品。自愿查询城市天气会访问 [Open-Meteo](https://open-meteo.com/)。同频的邀请链接包含参与所需的信息，仅适合私发。

## 图片说明

[史镜的逐图署名和许可](apps/shijing/portraits/credits.json)与[经典塔罗图版的逐张出处](apps/stars/credits.json)随网页一起保存。星语塔罗也使用 Pamela Colman Smith 绘制的 1909 年经典牌画。针织衫封面根据[大都会艺术博物馆开放馆藏](https://commons.wikimedia.org/wiki/File:Sweater_MET_14.134.18_F.jpg)制作。不同作品的素材适用各自的许可条件。

性格测试、牌意和走势仅供娱乐与自我观察。

# 生活纪念册

从仓库根目录执行 node keepsakes/build.mjs（Node 26 已验证），用共享 TypeScript、内容表和 HTML 模板重建 apps 下的四个独立页面。运行 python keepsakes/test.py 需要 Python Playwright 和 Edge。测试使用临时浏览器与临时下载目录。

## 2026-12-14 设计依据

下面的产品描述来自官网。对应的体验取舍是本项目的设计假设，尚无真实转化数据。

| 参考 | 用户如何参与 | 本版取舍与验证方向 |
| --- | --- | --- |
| [TasteAtlas](https://shop.tasteatlas.com/pages/about-us) | 从地方菜、食材和餐馆了解饮食文化 | 固定百道，统计五类数量。观察朋友能否独立交换口味码，数量相同无法推断吃过同一道菜。 |
| [YearCompass](https://www.yearcompass.com/gb/) | 免费手册回顾过去、计划未来 | 8 题分别给出回忆提示，支持跳题与跨年回看。实测首次完成时间是否在三分钟内。 |
| [11pets](https://www.11pets.com/en/feature) | 持续维护健康与喂食记录 | 纪念日选填，相遇当天算第一天，只呈现勾选的快乐经历。观察是否愿意添加照片。 |
| [Storyworth](https://welcome.storyworth.com/what-is-storyworth) | 每周接收问题，故事与照片可汇编成书 | 让子女按年代现场提问，用接力文件异步补写。测试两位家人能否独立完成一次往返。 |
| [Remento](https://www.remento.co/our-books) | 口述整理成书，扫码听原声 | 保留署名文字，海报不印家庭故事。原声授权、长期存储与实体交付另行验证。 |

当前无后台、埋点或支付。文字和选择使用浏览器本地存储，换路径或浏览器不保证可迁移。照片在切换年度或刷新时释放。家庭接力文件为明文，只发给信任的家人。

## 单文件离线版

在仓库根目录运行以下命令。输出目录相对于执行命令的位置解析，重复执行会更新同名 HTML。

    node keepsakes/build.mjs --standalone ./offline
    python keepsakes/test.py ./offline

每个文件可单独复制，内嵌封面并省去站点导航、图标和公共脚本。测试在 Edge 断网模式下逐页操作，检查额外资源请求、刷新恢复、海报尺寸和封面区域。省略构建参数时仍生成站内版。

吃货图鉴另有 F1 菜单码，能还原具体菜目。只分享分类数量时请使用五维口味码。双人回归可运行 python keepsakes/test_dinner.py。

年度总结现在提供“回看过往年度”折叠区。只要某一年至少填写一段回答，就会显示该年份、完成数量和年度关键词，可直接切换回看。年份仍保存在浏览器本机，不会上传。
毛孩子成就支持 24 枚固定爪印和 8 枚专属爪印。专属内容直接印在海报上，分享前可移除。运行 python keepsakes/test_pet_custom.py 检查满选、照片和导出。
家庭访谈提供五个年代共 15 个开场问题，选中具体记忆后可轮流追问人物、现场与想说的话。地点可选，随讲述人和正文写入接力文件。含地点的长故事可能超过旧版的 520 字校验，请双方使用新版。运行 python keepsakes/test_family_interview.py 验证双向接力。
家庭纪念册从已保存故事中勾选收录内容，默认全选。导出静态 HTML，或从浏览器打印为 A4 PDF。讲述人、地点、家庭名会出现在文件里。运行 python keepsakes/test_memoir.py 需要 Playwright、Edge 和 PyMuPDF，验证离线导出、选择范围及跨页正文。
年度总结支持编排电子年刊：可选择回答和照片，提供暖白手记与午夜画报两种版式，导出独立 HTML 或打印为 PDF。未勾选内容不会进入文件。运行 python keepsakes/test_annual.py 验证断网重开、图片选择和分页。
宠物档案按本机浏览器保存，旧版记录会作为第一份档案保留。选择新档案时会移除临时照片和未加入的文字。运行 python keepsakes/test_profiles.py 验证旧存档、刷新和切换中的图片隔离。
四页均有备份与恢复入口。JSON 备份包含本页已保存记录，不含临时照片、未提交草稿或朋友菜单。导入先做类型、范围和长度校验，再显示摘要，确认后替换；恢复前记录保存在本机。运行 python keepsakes/test_backup.py 验证四页迁移、误导入、取消、覆盖恢复和模拟存储失败。
宠物成长时间线按日期排序，随宠物档案备份，旧备份自动使用空时间线。时间线不显示在爪印海报中。运行 python keepsakes/test_milestones.py 检查独立档案、排序、撤销与备份兼容性。
宠物成长纪念册按当前档案编排，名字、相遇日期、临时照片、时间线和爪印均默认不选。保存的 HTML 内嵌已选照片及成册当天的相伴天数。运行 python keepsakes/test_album.py 检查双档案隐私、断网阅读和 PDF 分页。
吃货图鉴提供四本主题收藏册：童年零食、地方小吃、早市烟火、深夜食堂，各 24 款，1、8、16、24 款解锁不同称号。主题数据跟随备份，不影响百道进度或 F1 菜单码。旧备份恢复时主题记录为空。运行 python keepsakes/test_collections.py 验证收藏、分享和恢复。
在 920px 及以下优先显示填写区和底部生成按钮。运行 python keepsakes/test_mobile.py 验证 320、360、375、768 和 1280px 的布局及预览入口。
风味勋章馆根据当前勾选计算共 11 枚勋章：五个分类各以 10 道为门槛，另有四本主题满册（童年零食、地方小吃、早市烟火、深夜食堂，各 24 款）、每类至少 5 道和百味全收集。运行 python keepsakes/test_medals.py 验证变更、重载和导出。
年度封面可在问答完成前单独制作，默认使用内嵌图，自拟标题与裁切仅用于当前 PNG。运行 python keepsakes/test_cover.py 验证照片隔离、裁切和跨年清空。
在家庭纪念册编排页为每则故事添加或替换一张 JPG、PNG 或 WebP，题注最多 60 字。长边缩至最多 1280 像素后存为 JPEG。完整明文备份含配图与题注，接力文件仅含文字记录。浏览器存储有限，请另存原图。运行 python keepsakes/test_story_photos.py 验证双图选编、隐私、迁移和写入失败保护。

## 全部测试脚本索引（33 个）

以下为当前 `keepsakes/` 目录下的全部 `test*.py` 脚本（站内版直接运行，需传入独立版目录的脚本可先执行 `node keepsakes/build.mjs --standalone ./offline`）：

- 基础与回归：`keepsakes/test.py`、`keepsakes/test_backup.py`、`keepsakes/test_batch_regressions.py`、`keepsakes/test_corrupt_storage.py`、`keepsakes/test_direct.py`、`keepsakes/test_mobile.py`、`keepsakes/test_perf_sync.py`、`keepsakes/test_poster.py`
- 吃货图鉴：`keepsakes/test_collections.py`、`keepsakes/test_dinner.py`、`keepsakes/test_meals.py`、`keepsakes/test_medals.py`、`keepsakes/test_month.py`
- 年度总结：`keepsakes/test_annual.py`、`keepsakes/test_cover.py`、`keepsakes/test_letters.py`、`keepsakes/test_year_history.py`
- 毛孩子成就：`keepsakes/test_album.py`、`keepsakes/test_milestones.py`、`keepsakes/test_pet_custom.py`、`keepsakes/test_profiles.py`
- 家庭回忆录：`keepsakes/test_binding.py`、`keepsakes/test_bio.py`、`keepsakes/test_family_interview.py`、`keepsakes/test_interview.py`、`keepsakes/test_memoir.py`、`keepsakes/test_projects.py`、`keepsakes/test_story_cards.py`、`keepsakes/test_story_edit.py`、`keepsakes/test_story_photos.py`、`keepsakes/test_timeline.py`、`keepsakes/test_volume.py`、`keepsakes/test_wall.py`

# 化自在协作约定

- GitHub 仅用于源码、审阅、合并和 Pages 发布。保留从 `main` 根目录发布的 Pages 及 `.nojekyll`。未经用户明确要求，不新增或恢复 `.github/workflows` 中的构建、测试或定时任务。
- PR 以 `main` 为目标。先在本机运行 `python -X utf8 scripts/verify_local.py`，核对改动范围和无关删除。没有运行的检查要明确列出。等待审阅者合并，不因没有云端 CI 自行判定通过。
- 合入后由审阅者核对合并提交、删除对应已合并分支、快进拉取主线并验证 Pages。区分本地测试、线上部署和真实设备验收。

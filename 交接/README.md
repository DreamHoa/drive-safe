# 中断后怎么接着做

给新的主会话看。用户只要说“接着做”，就按下面做：

1. 看 `进度.md`：总体做到哪一步，用户最近的意见。
2. 看各子代理最后做到哪里。每个子代理的自动提交都以它的名字开头：

   ```bash
   for a in world cars sim game dangers ph fleet; do echo "== $a"; git log -3 --format='%h %ad %s' --date=iso --grep="^\[$a\]"; done
   ```

   具体改了什么：`git log -p --grep='^\[sim\]'`。
3. 对每个没做完的子代理，看两个文件：
   - `交接/任务书/名字.md`：主会话给它的全部要求。
   - `交接/记录/名字.md`：它自己写的进度，包括已做完、正在做、下一步、试过不行的办法。
4. 重新派子代理（opus，强度 high），把这两个文件交给它，让它从“下一步”接着做。先跑一遍对应测试，确认半成品能用。

## 分工

| 名字 | 做什么 | 文件 |
|---|---|---|
| world | 画面、后视镜、车内、国家切换 | `site/js/world.js`、`test/mirrors.*` |
| cars | 车辆模型 | `site/js/models.js`、`site/models/`、`build/`（`ph/` 除外）、`test/cars.*` |
| sim | 车流、危险、车的物理 | `site/js/{sim,traffic,events,ego}.js`、`test/{fair,cover,driver,sim.test}.mjs` |
| game | 操作、界面、声音、讲解 | `site/js/{game,sound}.js`、`site/index.html`、`test/play.cjs` |
| dangers | 新增 21 种情况 | `site/js/{events-more,props}.js`、`test/{more,props}.*` |
| ph | 菲律宾道路和景物 | `site/js/ph.js`、`site/models/ph/`、`site/tex/ph/`、`build/ph/`、`test/ph.*` |
| fleet | 2026 年真实车型调查 | `build/fleet.md` |

## 云端机器会丢什么

机器被收回后，仓库以外的东西都会没有。

- `交接/草稿/名字/`：各子代理的临时脚本，自动复制过来的。
- Blender 要重装：`python3.13 -m venv bv && bv/bin/pip install bpy==5.3.1`（Python 版本以 `bpy` 要求为准）。
- 下载的原始模型不进仓库，要按 `build/newcars.json`、`build/fleet.md` 里的来源重新下载。
- 自动存档脚本：`交接/autosave.sh`，由主会话在后台运行，大约每 5 分钟把每个子代理的改动分别提交并推送一次。新的主会话要重新启动它。

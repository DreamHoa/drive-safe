# 中断后怎么接着做

给新的主会话看。用户只要说“接着做”，就按下面做：

1. 看 `进度.md`：总体做到哪一步，用户最近的意见。
2. 看每个子代理停在哪里。计划里打勾的步骤已经完成并提交，第一个没打勾的就是要接着做的：

   ```bash
   git fetch origin
   for a in world cars sim game dangers ph fleet; do echo "== $a"; grep -nE '^- \[.\]' 交接/计划/$a.md; git log -3 --format='%h %ad %s' --date=iso origin/claude/nice-davinci-xbtrms-$a; done
   ```

   计划文件以工作区 `交接/计划/` 为准；那里没有时从专属分支取：`git checkout origin/claude/nice-davinci-xbtrms-名字 -- 交接/计划/名字.md`。先确认机器有浏览器（`test/play.cjs` 能跑）再派看画面的子代理。
3. 对每个没做完的子代理，重新派一个（opus，强度 high），叫它先读这三份，**不要重新做计划，也不要重做打了勾的步骤**，直接从第一个没打勾的步骤接着做：
   - `交接/任务书/名字.md`：主会话给它的全部要求。
   - `交接/计划/名字.md`：设计和编号步骤，做完一步勾一步，并写上结果。
   - `交接/记录/名字.md`：现在的状态，试过不行的办法，和别的子代理的约定。
4. 如果正做到一半，看 `git log --grep='^\[名字\]'` 里最后的自动存档，那是没做完那一步的半成品。先跑一遍对应测试再继续。

## 分支

- `claude/nice-davinci-xbtrms`：总分支，所有人的最新文件都在这里，游戏从这里运行。大约每 5 分钟自动存档一次，半成品也会存。
- `claude/nice-davinci-xbtrms-名字`：每个子代理的专属分支。每做完计划里的一步，就用 `bash 交接/step.sh 名字 "3/8 做了什么"` 提交并推送一次，一次提交就是一个完成的步骤。

## 计划文件的格式

```
# 名字 的计划
## 设计        做法、关键决定和原因，新人看完不用再想一遍
## 步骤
- [x] 1. 做什么 — 完成标准 — 结果（数字、截图路径）
- [ ] 2. 做什么 — 完成标准
      正在做：做到哪、下一个动作
```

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

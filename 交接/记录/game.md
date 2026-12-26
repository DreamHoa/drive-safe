# 游戏流程、界面、声音（game.js、index.html、sound.js、test/play.cjs）

更新于 2026-12-26，任务 A5 接线和 A7 第一部分。文件随时可以打开运行。

## 1. 已完成

- 输入 `game.js`：`fromKeys`、`fromTouch`、`fromPad`、`fromWheel` 每种设备一个来源，格式相同，由 `input()` 合并，正在用的那个来源控制车。空格或 0.3 秒内连按两下刹车是急刹（`hard`）。Q/E 转头写 `world.headTarget`（±1.15）。H 喇叭，C 定速，M 后视镜，Esc 暂停。
- 触屏：左手方向条 `t-steer`，右手 `t-brk`、`t-gas`（手指滑得越远刹得越重），`t-ll`、`t-lr` 看左看右，`b-horn`。
- 方向盘只留了接口：`store.wheels[gamepad.id]` 存轴的对应关系，格式写在 `fromWheel` 上方的注释里。还没有设置界面。
- 靠左行驶：模拟不变，`sd()` 翻转方向、转头、声音左右；`lr()` 把文字里的左右互换；左侧时信息栏移到右上角。
- 流程：`go(env, look, how)`，how 是 start、on、again。第一个危险不早于 6.5 秒（`GRACE`）。`journey()` 换路、换天气都等 `S.ev` 为空。撞车后不重置换路计时。
- 撞车说明：`note()` 每秒记 10 次，`explain(r)` 写原因和做法，`frontEvent` 判断刹车早晚，`timeline` 列出时间线。没做错的情况标 `mild`，标题用黄色。
- `toast(r)`：后方来车不算反应时间，急刹会提示。`finish()` 成绩同样不把后方来车算进反应中位数。
- 频率选项：频繁、密集。旧存档里的无效值自动回到默认。前三次开车有三行提示。
- `sound.js` 全部重写：发动机、换挡、路噪、风、雨、尖叫、ABS、刮擦、最近 6 辆车的方位和多普勒、别人的喇叭、警笛（`actor.siren`）、压坑 `bump`、溅水（`S.spray`）、撞车 `crash`。`manners()` 决定别人何时按喇叭。
- `test/play.cjs`：keys、crash、event、left、end、phone 各部分最近一次都通过。

## 2. 正在做

- 按 `交接/计划/game.md` 做到第 8 步：重跑全部测试，只差 event 和 phone 两部分。

## 3. 接下来

1. 全部部分完整跑一遍（改完 `go()` 之后还没有重跑过其他部分）。
2. 看截图：手机横屏的撞车说明（刚把反应时间移到标题右边）。
3. 向主会话交最后报告。
4. 以后：方向盘设置界面、回放（A7 后半）、按国家选地点。

## 4. 试过的和决定

- 触屏的“看左”“看右”原来压住后视镜，改放在后视镜上方（横屏用 43vh、48vh）。
- 贴身并线时模拟会判为追尾（`hit.rear`），`explain` 里的 `sweep` 把它改说成变道碰撞。
- `latestBrake` 为 null 时：超速、跟太近、需要让开，各有说法；其余才写“这次不怪你”。
- 页面有严格 CSP，playwright 的 `waitForFunction` 传字符串会报错，要用 `evaluate` 轮询。
- 提示文字放在车头上方偏下，不挡路面；中间不放别的东西。
- 端口 8133 可能被别的子代理占用，测试会自动用下一个。

## 5. 和其他子代理的约定

- 给 sim：`step` 的输入多了 `horn`、`look`（模拟坐标），可用可不用。
- 已请 sim 改两处，没有回复，未确认是否已改：追尾后后车直接穿过玩家（应共用动量）；`S.hit` 之后不再检查护栏，车会滑出护栏。
- world：靠 `world.setSide` 是否存在来决定是否显示“靠右/靠左”。
- 新车型或新物体：`THING` 里没有名字时，长于 2.5 米叫“前车”，否则叫“障碍物”。

## 6. 测试命令

- `NODE_PATH=$(npm root -g) node test/play.cjs <截图文件夹> [keys,crash,event,trip,left,end,phone]`，全部约 10 分钟，建议分两次跑。
- 环境变量：`MIN=20` 改 trip 的分钟数，`TELL=1` 打印每种撞车说明，`SITE=` 换网站目录，`PORT=` 换端口。
- 声音检查（不出声，算左右响度、频率、多普勒）：`交接/草稿/game/snd.cjs`。真实听感和帧率在云端无法判断。

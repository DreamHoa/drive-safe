# 模拟部分（sim）进度记录

负责文件：site/js/sim.js、traffic.js、events.js、ego.js，test/fair.mjs、cover.mjs、driver.mjs、sim.test.mjs。别的文件不改。

## 1. 已完成
- 导演 `stage(S)`（sim.js）：两次危险之间，悄悄把车流往最少出现的几种情况引。各情况的 `stage` 函数在 events.js：`wantLeader`（旁车并到前面 / 前车慢下来）、`wantTruck`（远处出现货车）、`ease`（临时改某车的期望车速 v0，到点自动恢复，原值在 a.v1）。
- `clearLane`：危险放在前方时，车道上的车先让开；180 米外（`seen(S)`）的才允许直接移除。乡村用 `swerver`/`swerve`：前车最后一刻绕开遗撒物。
- `patience`：我的 23 种情况准备好后 14 秒不触发就取消，不再空等。
- `startle`：横穿的人、动物停住，直到车快撞不到他为止（走神的人会撞上，专心的人刹得住）。
- 车流恢复：跟车模型取“两者中更限制的一个”，刹停后起步更快，堵死的车可以请旁车让位（`beg`/`yield`），逆行车会靠边（`ghost`）。
- 后车看到前车急刹（`dec`）会同样重刹；有车正往自己车道来时提前反应。
- 车种按道路权重表 `MIX`、`FAST`（traffic.js），新车型：在 SIZE 加尺寸、在 MIX 加权重。old90 约 1%（乡村 4%），ev 约四分之一。120 米内不出现同款同色。
- 撞车后两车一起移动，不再互相穿过；撞后护栏仍挡得住。
- ego.js：湿滑侧滑可以救回（双手自动反打一点，ESP 稍强）。
- 按喇叭（`inp.horn`）：压过来的货车会回正，想加塞的车会放弃。
- test/sim.test.mjs 全部重写，分 5 部分：car behind rush traffic kinds。

## 2. 正在做
- 后方 150–180 km/h 快车（`overtakers` 里的 `quick`）：平时要经常出现，刚改成挑最空的车道、前面的车会让路，正在测（目标每分钟 ≥1.5 辆在 120 米内超过 145 km/h）。
- 旁边并行车（`pace`）：让不看就变道的事故率从 19% 升到 35–55%。

## 3. 接下来
1. 跑 rush、behind，调到合格。
2. traffic：城市有车停 116 秒不动、城市均速 28（带新增情况时），查原因；高速有车停 94 秒。
3. kinds、fair（core）、cover（core，max 和 hell）全跑一遍，填最终表格。
4. 抽查撞车样本逐帧看是否是司机的错（草稿 cr.mjs）。

## 4. 数据和结论
- 0–100 7.4 秒，100–0 干 42.8 米、雨 64.7 米，180–0 136 米，变道 1.7–2.0 秒（按键 0.95 秒）。
- 后车 0.45 秒车距急刹：60/60 被追尾；1.7 秒 0/60；雨天 2 秒 0/60；0.35g 轻刹 0/60。看过再变道 0/160。
- 均速（专心，带危险）：高速 78–86，城市 38–41，乡村 47–51 km/h。无危险时高速 101。
- 单独一种情况：平均每 12–40 秒一次；专心撞车率大多 0。
- 司机脚本变道前必须看 5 秒内有没有快车到（`clear`），否则被追尾是脚本的错。
- 踩坑：`ease` 必须按原始车速 `own(a)` 算，否则越压越慢；events-more.js 的 `coax` 也改 v0（原值在 vk），两者互相避让。
- 从 test 里直接 import events-more.js 前必须先 import sim.js（循环引用）。

## 5. 和别人的约定
- events-more（dangers）：`always(S,dt)` 在 director 之后、stepEgo 之前调用；y=2 的 'block' 是“车流停在这里”的标记，collide 忽略 y>1.3。
- game：inp.horn、inp.look；actor.siren。S.hit.push、撞后共速。
- 新车型名字待定（可能 evsuv、sedan18、suv20），到时加进 SIZE 和 MIX。

## 6. 命令
- node test/sim.test.mjs [car|behind|rush|traffic|kinds]
- node test/fair.mjs [hwy|city|rural|all] [次数] [core|more|id,id]
- node test/cover.mjs hwy 10 [max|hell] [core]
- 草稿：tl.mjs（时间线，CORE=1 只用我的情况）、cr.mjs（列出撞车并可逐帧看：node cr.mjs hwy rush day 1 种子）、slow.mjs（时间浪费在哪）、base.mjs（无危险基线）、hb.mjs（谁在急刹）。

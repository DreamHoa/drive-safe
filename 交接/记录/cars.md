# cars（车模型）交接记录
更新：2026-12-27

## 1 现在的状态
四辆新车都在游戏里：`ev`=evgt、`evsuv`、`sedanL`=psedan、`suv`=csuv（四辆里一辆还用旧 suv）。旧 ev 已删，old90 只当稀有车。
车流里的尺寸和比例（`traffic.js` 的 SIZE、MIX、FAST）已改，`node test/sim.test.mjs traffic` 全过。

## 2 怎么做一辆车
1. `build/carkit.py`：读源模型、切块、磨圆粗网格（pn）、贴灯条（ribbon）、司机、烘焙明暗（bake_ao，整车一个网格烘）和车底影。
2. 每辆车一个脚本：`build/evgt.py`、`build/psedan.py`、`build/suvs.py`（evsuv 和 csuv 两辆，同一作者，部件名一样）；座椅仪表台由 `build/seats.py` 从轿车里取。参数写在各文件第一行，末尾加 `look` 只出预览图。
3. `PKG=<装了 npm 包的目录> node build/carpack.mjs <工作目录> <车名>`：三级精度、打包，写进 `site/models/` 和 `cars.json`。
4. 普通部件（轮胎、塑料、内饰）合成一种材质 `mix`，颜色和粗糙度写在顶点里（`carmat.js` 的 `mixMat`）；明暗在 `_ao`。`coverr` 熏黑尾灯罩，`coverl` 红色尾灯罩，`cover` 透明灯罩。
5. 拍照：`node test/cars.cjs 8131 out.png '[[[["evsuv",0,7]],"day",{"f":24}]]'`。

源文件：Objaverse，uid 见 `build/fleet.md` 2.1，下载用 `交接/草稿/fleet/dl.py`。工作目录：/tmp/claude-0/s/030704002320/scratchpad/cars（src 源文件，w 烘焙结果，mk.sh 一次重做几辆）。

## 3 注意
- 车标常常藏在车漆那层里（尾门浮雕），要按位置逐块查。
- Wikimedia 和 Openverse 都限流，真实照片一次只能取很少。

---
（以下是更早的记录）
- 车牌每辆不同：36 块一轮（`carmat.js` 的 plateMat）。
- 远处模型 62 米外才用，约 5000 面，轮子是圆筒（`carpack.mjs` 的 drum）。

## 4 最近改的
- 油车轿车车尾重做完（车牌上移到后备箱盖、亮条、黑下饰板、雷达点、刹车时灯罩发亮 meta.glow、轮胎重做）。
- 旧 sedan.glb、suv.glb 删掉：sedan 的表面朝向数据是坏的，深色车看着像迷彩；suv 太像玩具。`sedan` 现在是 sedan2、sedan3 和缩到 0.95 的新轿车各占三分之一，`suv` 全用 csuv。
- 别的国家的车：`models.js` 的 LOCAL（车型名 → 做车的函数），菲律宾营运车黄牌写 meta.hire。
- 夜里近处的车全变白是 world.js 车灯压亮那行造成的，已把试好的写法发给 world。
- 全部步骤做完。拍真实页面里的车流：工作目录 cars/page.cjs。

## 4b 车辆清单 fleet.json（主会话新要求）
- `site/models/fleet.json` 是唯一写车的地方，`site/js/fleet.js` 读它（网页和 node 都行），`traffic.js`、`models.js` 都从那里取。旧的 cars.json 已删。说明在 `交接/换素材.md`，检查用 `node test/fleet.test.mjs`。
- 改前改后同一个种子的车流完全一样（中国、菲律宾各三种路，各六趟）。缺文件、坏文件都试过，会换别的车顶上。

## 5 没做到的
- 12-27 04:00 整页测试的“看回放”和车流测试的平均车速没过，是弯道那边（ego.js、road.js）正在改；只带车辆清单的改动时两项都过。
- 真实照片只比了两张（黄昏排队、雨天），夜里没有照片可比。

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

## 1 已完成
- 第一轮样车 `site/models/ev.glb`、`old90.glb`（脚本 `build/ev.py`、`build/old90.py`、`build/carlib.py`，打包 `build/newcars.mjs` + `build/newcars.json`）。**用户没通过**：ev 不像真车；old90 像真车但太旧，只当稀有车。
- `site/js/models.js`：`wornPaint`（把脏污贴图盖在车漆上）、`CARFILES`/`build()` 里的 ev 和 old90、props.js 钩子。
- 测试页 `test/cars.html`、`test/cars.cjs`（游戏引擎里拍车的近照）。

## 2 正在做（文件都处于可用状态）
第二轮，目标“截图像路上照片”，分两步：
1. 所有车共用的外观标准（`models.js`）：真实车漆（金属颗粒、清漆、橘皮）、能看进车内又有反光的玻璃、每辆不同的脏污、绿牌/蓝牌、灯光位置、接触阴影、三级精度。还没写。
2. 四辆车：新能源轿跑、新能源 SUV、2016–2020 油车轿车、2017–2022 紧凑 SUV。等 fleet 确认来源是否合法再动手。

## 3 下一步顺序
models.js 外观标准 → 四辆车逐一做（Blender 脚本放 build/）→ 和真实路拍对比至少三轮 → SIZE 数值交给主代理。

## 4 试过的、结论
- 候选源模型都看过图，几何够好（Objaverse，许可字段都写 CC BY 4.0，但上传者是不是真作者还没核实）：
  - 轿跑 5ef9b845aaf44203b6d04e2c677e444f “Tesla 2018 Model 3”，Ameer Studio (uchiha.321abc)；材质名像游戏模组，来源可疑
  - SUV c0a86cac582d4b33aba0fb1b1912d970 “Tesla Model Y 2021”，763468712，243 万面
  - 油车 26b14a10024e4a3ca5f27af75b0d6d88 “Nissan Sylphy ev 2018”，Davidson (a0930582398)；备选 55aa80115ee04aa79c802f3baf454326 “Chevrolet Malibu Premier 2022”，Type_S
  - 紧凑 SUV 0ca0354c7b2a41bbb84c835ff046e8e5 “Mazda CX-5”，tnnv；备选 0a11d748fd8f4b3f9bc879aed8d6d208 “VW Tiguan 2021”，Hyap (source5525)
- 上传者 David_Holiday 的车多半是从游戏里扒的，不用。
- Wikimedia Commons 图片接口限流，要一张张慢慢取。

## 5 约定
- 已问 fleet：核实上面候选的来源，等回复。
- 要和 world（ad7f4b4c1be975fc9）谈：每条路的环境反射图、近光灯过曝、`lod()` 传距离以便加中间精度。

## 6 命令
- Blender：scratchpad `bv/bin/python`（pip 装 bpy 5.3.1）。没有就重建：`python3 -m venv bv && bv/bin/pip install bpy`。
- 下载源模型：Objaverse，`https://huggingface.co/datasets/allenai/objaverse`，用 `object-paths.json.gz` 按 uid 查路径（草稿 `交接/草稿/cars/dl.py`）。
  - ev 源：95f32d0d23bf4db48b1b28843385685f，Antonis_zks，CC BY 4.0；old90 源：5c17c582ef9549798f694b660feea42a，Daniel Zhabotinsky，CC BY 4.0
- 重建：`bv/bin/python -I build/ev.py -- <源.glb> <工作目录>`，`build/old90.py` 同样；再 `PKG=<装了 @gltf-transform/core、extensions、functions、meshoptimizer、sharp 的目录> node build/newcars.mjs <工作目录> [ev|old90]`
- 拍照：先在 8132 端口开静态服务（`python3 -m http.server 8132`，在仓库根目录），再 `NODE_PATH=/opt/node22/lib/node_modules node test/cars.cjs 8132 out.png '[[[["ev",0,7,{"rot":-0.5,"c":3097170}]],"day",{"f":36,"p":-0.1}]]' 2 1`

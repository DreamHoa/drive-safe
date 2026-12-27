# ph：菲律宾三种道路（最后更新：12-26 15:05 UTC）

文件：`site/js/ph.js`、`site/models/ph/`、**`site/img/ph/`**（贴图在 img，不在 tex）、`build/ph/`、`test/ph.html`、`test/ph.cjs`。

## 1. 已完成
- `site/js/ph.js` 能跑，三种路都能看：`build(env, world)`，乡村 / 城市 / 高速。接口写在文件开头。
- 模型 `ph.glb`（7 栋街屋 c1–c7、5 栋乡下房 r1–r5、3 座高楼 t1–t3、路边物件 props：电杆、路灯、护栏、天桥、门架、广告塔、候车亭、村口拱门、围墙、铁门、摊车等，约 1 万三角形，222 KB）。
- 贴图 `<名>.webp`（透明通道＝可换漆色的范围）、`<名>_e.webp`（夜里亮灯）、`shop.webp`（招牌）、`road.webp`（路牌）、`leaves.webp`（椰子叶、香蕉叶、竹、稻、灌木、三角梅）。
- 椰子树、香蕉、竹、灌木、稻由 ph.js 用叶子贴图拼成，近处细、远处简。
- 电线：始终朝向眼睛的细带子，远处变淡不闪。

## 2. 正在做
- 现在 site 里的贴图是**低质量烘焙（SPP=2，有噪点）**。最终质量烘焙在临时目录 `ph/work2` 跑（final.sh、final2.sh）；跑完用 post.py、pack.mjs 覆盖 site。机器没了就用 `build/ph/make.sh` 重来，约 45 分钟。
- 正在按截图调颜色和椰子树形状。

## 3. 下一步
看 交接/计划/ph.md 第一个没打勾的步骤。
### 12 月 27 日更新
- 房子贴图不再一栋一张：`post.py`（EXT=.png）→ `atlas.py` 拼成 city.webp、rural.webp 和 atlas.json，ph.js 读模型时把贴图坐标换过去。
- `trees.py` + `leaves_post.py`：芒果树、雨树的叶枝和树皮，不再用项目原来的橡树、白蜡。`veh.py`：路边停着的吉普尼、三轮车、摩托、小摊、岗亭。
- 天空和光线直接用 world.js 的照片天空，ph.js 的 LOOK 是空的。
- 城市路牌 60（和 game 说好了：高速 100、城市 60、省道 60）。城市右边人行道 x 5.4–7.6 米留空给行人，摊位只放左边。
- 街边的树要修窄（`t.tree` 最后一个参数 slim），否则挡住后视镜和右前方。
- make.sh 3 线程约 20 分钟。

### 01:39 以后
- ph.js 已正式用上新房子图、停着的车、自己的树；草稿目录里的 ed*.py 都已并进去，不用再管。
- 夜里：墙面的街灯光、窗灯冷暖都在 `baked()` 里；强度在 `plantsNear` 的 `k.glow` 和 `emissiveIntensity`。路灯光晕用 world 的 `m.halo`，白天不画。
- world.js 会先隐藏看不见的路段，ph.js 的 `details` 只能再关、不能打开（踩过坑，多画了三分之一）。
- 叶子颜色 world.js 的 leafy 已减淡，ph.js 里的 `dull` 只剩很少一点。
- 看清楚的截图：`PORT=8137 DPR=2 node test/ph.cjs <目录> city,rural`。8135 端口可能被别人占用。
- 全部 13 步做完。以后要改进的：城市公交车尾是中文线路牌、车流里没有会动的吉普尼和三轮车（属于车模和车流）；路灯光晕边缘偏硬（world.js）；店铺里的冰柜是纯色方块；雨天绘制次数最高约 415。

## 4. 决定和踩过的坑
- 两种不同的路段 A、B 交替，所以 240/420 米的路段实际 480/840 米才重复。
- glb 的贴图要 `flipY=false`；招牌、叶子贴图是默认方向。
- 路边物件合成每段一两个网格（之前逐种实例化，绘制次数多 60）。
- 电线不受光照（MeshBasic），受光时在暗墙前会发白。
- 单独看建筑的 look.py 太慢，直接看游戏画面。
- 烘焙时细节要在低模表面前 0.10 米以内，否则变黑或花。
- 维基共享资源的照片只拿来看，**没有**进项目。不用任何真实品牌；招牌都是编的。
- 菲律宾靠右行，招牌没有做镜像，side 用 'R'。

## 5. 和别的子代理的约定
- world（ad7f4b4c1be975fc9）在 world.js 里做国家切换：`world.loadCountry('ph', tick)` 后 `setScene(env, look, side, 'ph')`。它用 ph.js 的 `FILES / load / build / free`，以及 `userData.place / sync / draw`。ph.js 不改 World 的方法。
- world 要用 `growNear(env + '@ph', 2 * P, z)`；`draw` 钩子在相机矩阵更新之后调用。
- test/ph.html 里有个临时替身，world.js 有 `loadCountry` 后自动改用真的。

## 6. 命令
- 截图：`node test/ph.cjs <输出目录> [场景名,…|all] [old]`；自定义场景用环境变量 `SCENES`（JSON）。端口 8135，跑完自己关。`old` 看原来的中国道路。
- 全部重建：`bash build/ph/make.sh <工作目录> <带 bpy 的 python> <含 @gltf-transform、meshoptimizer 的 node_modules>`。
- 只重做一个：`PHTEX=…/tex PHOUT=…/raw SPP=14 python -B city.py c3`，再跑 make.sh 最后三行。
- 下载：`python3 -I build/ph/get.py <目录>`。30 套表面贴图来自 Poly Haven（polyhaven.com，CC0，名单在 get.py）；11 种字体来自 Google Fonts（SIL OFL，只用来画招牌图，字体文件不进项目）。其余全部自己做。

## 7. 看画面这一轮（12-27 下午）
**店铺里面**：`build/ph/shops.py` 用 PIL 直接画进 `city.webp` 的空角和 `rural.webp` 的小店窗口（要用 `atlas.py` 刚拼好的图，重复跑会多压一次；`make.sh` 已接好）。`places/ph/refit.js` 在读完模型后改贴图坐标、去掉旧色块、加进冰柜等方盒子；哪间房放什么都在它的表 `SHOPS` 里。贴图透明通道 20 = “店里”，夜里按店面随机亮七成（`surfaces.js`）；门外的东西用 128，不发光。
**稻田**：近处的田加了一层草叶（`street.js` 的 `t.crop`），远处靠着色器的行距；收过的田是稻草色。加了晾衣绳 `t.washing`。
**右边人行道**：c7 那栋（桌子、塑料凳、轮胎摆在门外）右侧往后退 1.5 米，给行人留路。
**看图**：`交接/草稿/ph/jeep.cjs` 用真的车流：`city:day:5,rural:day:77` 看吉普尼上下客，环境变量 `REAL` 看平常车流。

### 别人的地方看到的毛病
- things：下车的人和行人里有穿黑西装打领带的，菲律宾街上和乡下很少见；头发上有白点（像破洞）。要短袖、短裤、拖鞋。
- sim：右侧人行道的行人范围 `walk: [3.8, 4.9]` 贴着路沿，会穿过停在路沿边的摩托（中心 4.1）、电杆（3.8）、树（4.0）。建议改成 `[4.35, 4.8]`。
- sim：`ph-plots.js` 的 `DEEP.house` 写 5 米，画面里带实墙的宅子墙在离车道中心 4.4 米，模拟以为能多看 0.6 米；竹篱笆的看得穿。改成 4.4 更保险，改了要重跑公平测试。其余各种宅地和画面差 0.2 米以内，或模拟更保守。市区：右 5（画面 5.1）、左 6.2（画面 6.35），对得上。这一轮没有移动过挡视线的墙和树，只把 c7 退后（看得更远，不会更难）。
- 摩托和三轮（停着的）近看还是方块感，等新模型（14c、14d）。
- things / cars：三轮车每辆 29 个零件、平板货车 34 个（别的车 9–19 个），市区一屏五到七辆三轮，要合并成几个，能省约三成绘制。
- 路口小路上停的吉普尼和三轮都挪到车道外、路的远侧（z = -4.2 / -4.4），不挡闯红灯的车也不挡视线；路口墙的数字不用改。
- 雨天只提亮深色的树冠（`dull` 的 `lift`），香蕉、椰子树干不再跟着变亮。

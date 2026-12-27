# world（画面：world.js、cabin.js）记录　更新 2026-12-27 03:35 UTC

文件归属：`site/js/world.js`、`site/js/cabin.js`、`site/js/reflect.js`、`site/img`（ph 目录除外）、`test/mirrors.html/.cjs`；`models.js` 里只有 `u.lights`。不碰 sim/game/index/sound。

## 1 现在的状态
- 做到哪一步看 `交接/计划/world.md` 的勾。合并 codex 后的 world.js 上已有：真实环境反射、换国家、旧版两盏真实车灯、真实天空、无裂纹沥青、密林、16 种店面、楼房玻璃倒影、夜里街面暖光和路灯光晕、颠簸时画面抖动（S.bump）。
- 还可以做：S.spray 溅水（可选）；远处田野颜色偏平；开门进场的第一帧要拍反射照片，绘制 2300–3500 次。

## 2 新图片的来源和许可（全部 CC0 或自绘）
- `asphalt.webp`、`asphalt_n.webp`：Poly Haven 的 asphalt_pit_lane，CC0。法线图用 `flat.py` 拉平过，不能直接用原图，否则夜里车灯照的路面有横条纹。
- `sky_day / sky_overcast / sky_rain / sky_dusk.webp`：Poly Haven 天空照片 kloofendal_48d_partly_cloudy_puresky、kloofendal_overcast_puresky、mud_road_puresky、belfast_sunset_puresky，CC0（雨和黄昏由 `sky3.py` 生成）。太阳在照片正中；像素 = 根号(亮度/4)。
- `grass.webp`：原有的 Poly Haven 草地图调了颜色。`f_*.webp`：原有立面图，透明通道标出玻璃。
- `shop.webp`、`shop_n.webp`：`shops.py` 自绘的 16 种店面和它们的夜景；店名都是通用叫法，没有品牌。字体 Noto Sans SC、站酷系列、马善政（SIL OFL），字体文件不放进项目。
- 脚本都在 `交接/草稿/world/`：shops.py、fac.py（只能对没有透明通道的原图运行一次）、tex1.py、flat.py、sky2.py、sky3.py、hdr.py；测试画面表 scenes.json，t.sh 出图，rs.cjs 查后视镜改尺寸，sw.cjs 查来回换国家。
- 体积：site/img（不含 ph）9.05 MB → 约 7.7 MB。树的远景图不再下载，开场时现画。

## 3 试过的和数字
- 绘制次数（同一方法，进场第一帧除外）：白天高速 349–392 → 343–392，雨天高速 395–411 → 390–406，城市白天 366–420 → 368–428，城市夜 384–427 → 380–428，基本不变；三角形：高速 168 万 → 76 万，城市 90 万 → 109–112 万。更早记的 452、492 是把进场第一帧也算进去的另一种量法，不能直接比。
- 驾驶舱能看到的地方只有画面最下 200/900 像素；仪表台前缘在 y=700。眼睛在 (-0.36, 1.235, 1.04)。
- 雾天和夜里天空发黑：反射混合的向量没设初值会算出坏数，已修。
- Wikimedia、Unsplash、Flickr 拒绝下载；参考照片只看，不放进项目。

- **车灯（用户定的，别再改成合成光型）**：两盏聚光灯 x ±0.62、高 0.72、强度 78、角度 0.62、指向前方 36 米，完全跟车身转。只另加了近处浅色竖直面压亮度、标线反光。用户说合成的光型"假"。
- 城市路灯：着色器里的 STREET，只在国内城市开。黄昏太阳很低时远树也投影子（平时不投）。
- 第 11 步后绘制次数（进场第一帧除外）：黄昏 405–454，雨 402–431，高速夜 386–411，城市夜 431–444；之前是 362–420、390–406、363–412、380–428，黄昏和城市夜多了几十次。真实显卡上的帧数没测过。
- 来回换国家：几何体 95→108→112、贴图 86→97→99，越涨越少。

## 4 和别的代理的约定
- ph：用 w.leafy(mat, through, bumps)、w.surface、w.tufts、w.m.*、w.fx、w.mesh、w.small；LOOK 里天空用 pic，hor 要等于照片地平线的颜色；新增 w.m.halo 路灯光晕。
- cars：lod 第三个参数是 dz；车自己带车底阴影。licenses.txt 归 cars，致谢面板归 game，两边都已发了文字。
- dangers：旧灯光时的可见距离确认过；第 11 步改了车灯、雨雾（0.005→0.0078）和黄昏长影，已请它重查，结果看它的记录。

## 5 怎么看图
- 8131 端口的服务器开着时：`WxH=1600x900 NODE_PATH=/opt/node-tools/node_modules node test/mirrors.cjs 输出目录 day,citynight,near`（要两倍清晰度加 `DPR=2`）。
- 改 world.js 用 `交接/草稿/world/ed.py`（先过 node --check 再覆盖，因为别人也在用）。

## 6 弯道看图（12 月 27 日，新机器有浏览器；旧文件名见 `并行开发.md` 第一节）
- 怎么出图：`交接/草稿/world/look.cjs 目录 scenes.json [名字]`（先在仓库根目录开 `python3 -m http.server 8141`，用 `交接/slot.sh` 排队）；`mk.mjs` 生成画面表：`s` 是位置，`top` 俯视，`rep` 是回放“从上面看”用的同一个机位。急弯位置：高速 10560，乡村 2050，城市 2285（右）、6625（左），菲律宾省道 670。`sw.cjs` 查来回换国家。
- 树、草、牌子（所有 InstancedMesh）在着色器里以自己的根部为准整体转，不再逐点弯；以后加会跟着路弯的长条东西不要用 InstancedMesh。
- 带 `pin` 且半长小于 8 米的房子，离急弯圆心太近（曲率 × 横向距离 > 0.4）就不画，菲律宾也适用。
- `kit/land.js` 的 `beyond()`：远处的大地面，挂在 `userData.hills` 上，先画、不写深度，所以不会盖住别的东西。菲律宾没有用，需要时一行就能加。
- `kit/surfaces.js` 的 `crops()`：农田分块，只给中国乡村的 `m.field`。
- 回放从上面看（`carG` 不可见）时，`OPEN.x = 1`，视线上的树叶让开。
- 标线每段 1.5 米（`strip`、`dashes` 的默认值），菲律宾用默认值的地方也一起变细。
- 雾浓于 0.0062（雨、雾）时远山和远处楼影不画，原来比天空还亮。
- 给 ph：① 省道水田从上面看，水面和地面交错成横条（`places/ph/rural.js` 第 22 行水面高度是 `FIELD - 0.005`，和地几乎一样高），建议抬高几厘米。② `phM.hill` 雨天、雾天可能也比天空亮，没有看过图。

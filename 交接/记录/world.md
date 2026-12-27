# world（画面：world.js、cabin.js）记录　更新 2026-12-27 01:55 UTC

文件归属：`site/js/world.js`、`site/js/cabin.js`、`site/js/reflect.js`、`site/img`（ph 目录除外）、`test/mirrors.html/.cjs`；`models.js` 里只有 `u.lights`。不碰 sim/game/index/sound。

## 1 现在的状态
- 做到哪一步看 `交接/计划/world.md` 的勾。合并 codex 后的 world.js 上已有：真实环境反射、换国家、近光灯光型、真实天空、无裂纹沥青、密林、16 种店面、楼房玻璃倒影、夜里街面暖光和路灯光晕、颠簸时画面抖动（S.bump）。
- 还可以做：S.spray 溅水（可选）；远处田野颜色偏平；开门进场的第一帧要拍反射照片，绘制 2300–3500 次。

## 2 新图片的来源和许可（全部 CC0 或自绘）
- `asphalt.webp`、`asphalt_n.webp`：Poly Haven 的 asphalt_pit_lane，CC0。法线图用 `flat.py` 拉平过，不能直接用原图，否则夜里车灯照的路面有横条纹。
- `sky_day / sky_overcast / sky_rain / sky_dusk.webp`：Poly Haven 天空照片 kloofendal_48d_partly_cloudy_puresky、kloofendal_overcast_puresky、overcast_soil_puresky、kloppenheim_06_puresky，CC0。太阳在照片正中；像素 = 根号(亮度/4)。
- `grass.webp`：原有的 Poly Haven 草地图调了颜色。`f_*.webp`：原有立面图，透明通道标出玻璃。
- `shop.webp`、`shop_n.webp`：`shops.py` 自绘的 16 种店面和它们的夜景；店名都是通用叫法，没有品牌。字体 Noto Sans SC、站酷系列、马善政（SIL OFL），字体文件不放进项目。
- 脚本都在 `交接/草稿/world/`：shops.py、fac.py（只能对没有透明通道的原图运行一次）、tex1.py、flat.py、sky2.py、hdr.py。
- 体积：site/img（不含 ph）9.05 MB → 约 7.7 MB。树的远景图不再下载，开场时现画。

## 3 试过的和数字
- 绘制次数（同一方法，进场第一帧除外）：白天高速 349–392 → 343–392，雨天高速 395–411 → 390–406，城市白天 366–420 → 368–428，城市夜 384–427 → 380–428，基本不变；三角形：高速 168 万 → 76 万，城市 90 万 → 109–112 万。更早记的 452、492 是把进场第一帧也算进去的另一种量法，不能直接比。
- 驾驶舱能看到的地方只有画面最下 200/900 像素；仪表台前缘在 y=700。眼睛在 (-0.36, 1.235, 1.04)。
- 雾天和夜里天空发黑：反射混合的向量没设初值会算出坏数，已修。
- Wikimedia、Unsplash、Flickr 拒绝下载；参考照片只看，不放进项目。

## 4 和别的代理的约定
- ph：用 w.leafy(mat, through, bumps)、w.surface、w.tufts、w.m.*、w.fx、w.mesh、w.small；LOOK 里天空用 pic，hor 要等于照片地平线的颜色；新增 w.m.halo 路灯光晕。
- cars：lod 第三个参数是 dz；车自己带车底阴影。licenses.txt 归 cars，致谢面板归 game，两边都已发了文字。
- dangers：近光灯可见距离已确认合格。

## 5 怎么看图
- 8131 端口的服务器开着时：`WxH=1600x900 NODE_PATH=/opt/node-tools/node_modules node test/mirrors.cjs 输出目录 day,citynight,near`（要两倍清晰度加 `DPR=2`）。
- 改 world.js 用 `交接/草稿/world/ed.py`（先过 node --check 再覆盖，因为别人也在用）。

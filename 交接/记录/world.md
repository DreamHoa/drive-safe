# world（画面：world.js、cabin.js）记录　更新 2026-12-26 15:10 UTC

文件归属：`site/js/world.js`、`site/js/cabin.js`、`test/mirrors.html/.cjs`；`models.js` 里只有 `u.lights`。不碰 sim/game/index/sound。

## 1 已完成
- 后视镜、转头、点头侧倾、远光闪灯、靠左靠右（world.js：MIRRORS、buildMirrors、sync、draw、render、setSide）。
- 车内 `cabin.js` 的 `buildCabin()`：仪表台（缝线、除霜口、出风口）、仪表（`world.js` 的 `dash()` 每帧写 U：速度、转速、转向灯 `ego.ind`/`ego.hazard`、`ego.abs`）、中控屏、方向盘、雨刮、挡风玻璃上的仪表台倒影、阳光被车顶和立柱挡住（`sunIn`）。白天和城市夜景看过。

## 2 进行中
- 车内：还没看 雨天、靠左 'L'、手机横屏 844x390；仪表后板刚改小，待确认不再露出角。
- 真实反射：`reflect.js` 和 world.js 里的 `skyFor/shoot/lightAt/hall`、`draw(…, kind 3)` 已写入并能加载，还没看效果。改之前的 world.js 在草稿 `old/world.pre-reflect.js`。

## 3 接下来（按顺序）
1. 真实反射：替换 `envFor()`（现在只有天空+灰地面）。方案：在车高 1 米处用 128 像素立方体拍真实道路，每 60 米一个位置，共 3 个循环用，各做一次 PMREM；每帧用一个全屏小 shader 把前后两个位置按“街墙平面”视差修正后混合，写进 `scene.environment`，于是反射会沿车身滑动。进场时一次拍完；天气渐变（drift）时每帧补拍一个面。
2. 照片感：对照真实行车记录仪画面改 3 轮。真实照片的特点：沥青平滑均匀、只有淡淡纵向条纹和车道接缝，没有成片裂纹；远处路面变亮；树是深色浓密的一片，树影落在路上；引擎盖映出天空和树；夜里四周很黑，灯是小亮点。近光灯要有明暗截止线，7 米内浅色车不能过曝。
3. `setScene(env, look, side, country='cn')` 和 `world.loadCountry(c, progress)`，接 `ph.js`。
4. 静图：白天高速、城市夜、雨、靠左、手机横屏，加前后对比；用 SubagentHandback 交短报告。

## 4 试过的和数字
- 驾驶舱能看到的地方只有画面最下 200/900 像素；仪表台前缘在 y=700，仪表罩和中控屏顶不得高过它。
- 画面底边对应每米下降 0.508 米；眼睛在 (-0.36, 1.235, 1.04)。
- Wikimedia、Unsplash、Flickr 拒绝下载（429/401）；参考照片取自 GitHub：`hustvl/YOLOP/inference/images/*.jpg`、`udacity/CarND-*`（只看，不放进项目）。
- 改动前的绘制次数：高速白天平均 452，城市夜 492。

## 5 和别的代理的约定
- ph（ph.js 已就绪）：导出 FILES、load(tick)、build(env, world)、free(world)；userData 有 P,N,back,side,tiles,marks,hills,text,shops,env,place(s),sync(world,S,z),draw(world,cam,kind)。树用 `growNear(env+'@ph', P*2, z)`；draw 要在 cam.updateMatrixWorld() 之后调；菲律宾只用 'R'；释放时我负责 build() 出来的几何。
- adee4b81b468f9ac8（车模型）：灯的光斑位置由它在 vehicle() 里移到灯面上；我做好环境反射后要告诉它，它再看夜间亮度。

## 6 怎么看图
- `python3 -m http.server 8131`（在仓库根目录），然后 `WxH=1600x900 NODE_PATH=/opt/node-tools/node_modules node test/mirrors.cjs 输出目录 day,citynight,near,nearnight`（一张约 10–20 秒）。
- 改 world.js/cabin.js 用草稿里的 `ed.py`（先过 node --check 再覆盖，因为别人也在用）。

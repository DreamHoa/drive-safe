# fleet（真实车型调查 + 模型来源）

更新：2026-12-26 18:40 UTC。产出只有 `build/fleet.md`。

## 完成
- 第 1、2 步：热销榜、Objaverse 索引检索和 7 个网格的作者审查。
- 第 4 步：车龄、颜色、车牌、路面构成、菲律宾保有车辆、日法美，在 build/fleet.md 第三节，每条带来源，分【实】【算】【估】。

## 进行中
- 第 5 步：中国 12 种 + 菲律宾 12 种车队表。

## 做不了（换机器才行）
- 第 3、6 步（渲染候选车模并打分）：Blender 包（bpy）和 18 个已下载的候选丢了，这台机器不许安装、不许下载模型。要在能装 bpy 的机器上重做：按 build/fleet.md 第二节的 uid 重新下载，再渲染。

## 走不通的
- free3d、grabcad、poly.pizza 网络不通（403）。Sketchfab 搜索接口通，但下载要登录账号；Objaverse 只收到 2022-09 为止。
- axalta.com、isuzuphil.com 本机不许访问；网页工具读这些 PDF 只得到乱码。所以中国单独的颜色百分比没拿到。
- carmudi 和 zigwheels 的部分页面、auto.sina.cn、特斯拉说明书页面会拒绝访问，没有绕。

## 答应别人的
- 车模代理要的四辆车（新能源轿车、新能源 SUV、2016–2020 油车、2017–2022 SUV）：尺寸和特征写在第 5 步的表里，模型来源只有第二节的作者审查，没有看图打分。

## 重建方法
- 把 allenai/objaverse 的 metadata/*.json.gz 下载到 md/，跑 idx2.py 得到 all.json，再用 `q.py 正则 最少面数 n|t|d 条数` 查，`meta.py uid前缀` 看作者（脚本在 交接/草稿/fleet/，如果还在）。

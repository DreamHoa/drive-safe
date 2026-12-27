# 菲律宾三种道路：依据、出处、许可

照片只用来看和对照，没有一张收进项目。下面写明每条做法的依据，以及哪些只是从照片上量出来的。

## 道路事实
| 做法 | 依据 |
|---|---|
| 靠右行；高速小车限速 100，最低 60；大客货车 80 | 收费路管理局（TRB）限速问答；维基百科 Speed limits in the Philippines（引 DPWC 1968 年第 1 号令、TRB 2025 年数字） |
| 省道开阔处上限 80，居民区更低：牌子写 60 | RA 4136 第 35 条（同上词条）；DOTr-DPWH-DILG 2018-001 号联合通函让地方政府往下调 |
| 市区“直通街道”40，马尼拉主干道 60：那条双向各两车道的干道，牌子写 60 | RA 4136；MMDA 第 11-003 号规定等（同上词条） |
| 车道宽最低 3.05，常见 3.35 | DPWH 2013 年第 22 号令、2015 年第 116 号令图纸。游戏里用模拟程序原来的 3.3 / 3.5 / 3.75 |
| 标线、标志样式：黄色双实线禁止超车，白色虚线可超，白色边线；警告牌是红边三角 | DPWH 公路安全设计标准第 2 册《道路标志和路面标线手册》2012（2012 年第 41 号令采用）；虚线长短按照片估的 |
| 电杆上密密的电话和网线，挂着成圈的余线 | MMDA 第 24-16 号决议，菲律宾通讯社、《询问者报》2024 年“spaghetti wires”报道；形状照照片做 |
| 路面多是水泥板，接缝灌沥青，坏板用沥青补；省道是沥青面加水泥硬路肩 | 维基共享资源照片：Cuyapo–Guimba Road、Aliaga–Santo Domingo Bypass、España Boulevard |
| 白色水泥方墩立在路边落差处；黄蓝相间的牌柱；村口拱门；候车亭 | 同上，和 Waiting sheds in the Philippines |
| 黑黄路沿、红砖色花坛边、黑黄铁栏杆、人行天桥、黄色网格线 | España Boulevard、Quezon Avenue 照片 |
| 中央水泥护栏、双头路灯、一侧 20 米高的钢杆输电线、铁架广告牌、绿底白字门架 | North / South Luzon Expressway 照片 |
| 杂货铺（sari-sari）：铁栅窗口、成串小包装、铁皮檐、长凳、招牌 | Sari-sari stores 照片 |
| 芒果树（浓密圆顶、近地就分叶）、雨树（扁平伞形）、椰子、香蕉、竹、三角梅 | 上面各条路的照片 |

照片都在维基共享资源（commons.wikimedia.org）的分类里：Aliaga-Santo Domingo Bypass Road，Cuyapo-Guimba Nueva Ecija Road，Streets in Manila，España Boulevard，Quezon Avenue，Utility poles in the Philippines，Sari-sari stores，Waiting sheds in the Philippines，Road signs in the Philippines，North Luzon Expressway (Pulilan segment)，South Luzon Expressway，Skyway Stage 3。

## 用到的东西和许可
- 房子、电杆、天桥、吉普尼、三轮车、摩托、摊位等全部模型：自己用代码做的。
- 表面贴图 30 套：Poly Haven，CC0（名单在 `get.py`）；树皮一张取自项目已有的 `bark_oak.webp`。
- 招牌、路牌：自己画。字体来自 Google Fonts，SIL OFL，只用来画图，字体文件不进项目。店名、路名都是编的或泛称，没有真实品牌。
- 叶子：自己画的模型渲染成图。

## 重做
`bash build/ph/make.sh <工作目录> <带 bpy 的 python> <含 @gltf-transform、meshoptimizer 的 node_modules>`，3 线程约 20 分钟（`PHTHREADS=3`）。
